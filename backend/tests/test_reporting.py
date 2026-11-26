from datetime import UTC, date, datetime, timedelta

import pytest

from backend.db import write_transaction
from backend.deals import add_deal, change_stage
from backend.inputs import DealInput
from backend.records import get_record
from backend.reporting import dashboard
from backend.schema import activities, deals
from backend.seed import insert

TODAY = date(2026, 1, 1)
NOW = datetime(2026, 1, 1, 0, 20, tzinfo=UTC)


@pytest.fixture
def report_db(client, organization):
    with write_transaction(client.app.state.engine) as connection:
        connection.execute(activities.delete())
        connection.execute(deals.delete())
        yield connection, organization["id"]


def add(
    connection, organization_id, name, stage="New", value="1", close=TODAY, actual=None
):
    return add_deal(
        connection,
        DealInput(
            name=name,
            organization_id=organization_id,
            stage=stage,
            value=value,
            expected_close_date=close,
            actual_close_date=actual,
        ),
        today=TODAY,
        occurred_at=NOW - timedelta(days=1),
    )


def move(connection, deal_id, stage, when=NOW):
    change_stage(
        connection,
        get_record(connection, deals, deal_id, "Deal"),
        stage,
        TODAY,
        occurred_at=when,
    )


def test_local_today_sorting_and_recent_limit(report_db):
    connection, organization_id = report_db
    due_today = add(connection, organization_id, "Today")
    yesterday = add(
        connection, organization_id, "Yesterday", close=TODAY - timedelta(days=1)
    )
    oldest = add(connection, organization_id, "Oldest", close=TODAY - timedelta(days=6))
    add(connection, organization_id, "Won", "Won", close=TODAY - timedelta(days=9))
    for offset, name in [(2, "Later"), (-1, "Yesterday"), (0, "Today"), (-6, "Oldest")]:
        insert(
            connection,
            activities,
            type="note",
            description=name,
            deal_id=due_today,
            follow_up_date=TODAY + timedelta(days=offset),
            occurred_at=NOW - timedelta(days=3),
        )
    insert(
        connection,
        activities,
        type="note",
        description="Completed",
        deal_id=due_today,
        follow_up_date=TODAY,
        occurred_at=NOW - timedelta(days=3),
        completed_at=NOW,
    )
    for index in range(11):
        insert(
            connection,
            activities,
            type="call",
            description=str(index),
            deal_id=yesterday,
            occurred_at=NOW + timedelta(minutes=index),
        )
    move(connection, oldest, "Proposal", NOW + timedelta(minutes=11))

    report = dashboard(connection, TODAY)
    assert [row["name"] for row in report["late_deals"]] == ["Oldest", "Yesterday"]
    assert [row["description"] for row in report["overdue"]] == ["Oldest", "Yesterday"]
    assert [(row["description"], row["due_today"]) for row in report["upcoming"]] == [
        ("Today", True),
        ("Later", False),
    ]
    assert [row["description"] for row in report["recent_activity"]] == [
        "Moved from New to Proposal",
        *map(str, range(10, 1, -1)),
    ]


def test_month_buckets_year_boundary_and_wins_disappear_on_reopen(report_db):
    connection, organization_id = report_db
    add(
        connection, organization_id, "Too early", "Won", "100", actual=date(2025, 7, 31)
    )
    add(
        connection,
        organization_id,
        "First month",
        "Won",
        "5.99",
        actual=date(2025, 8, 1),
    )
    add(
        connection, organization_id, "Last year", "Won", "15", actual=date(2025, 12, 31)
    )
    reopening = add(
        connection, organization_id, "Current win", "Won", "25", actual=TODAY
    )
    add(connection, organization_id, "Lost", "Lost", "85", actual=TODAY)
    before = dashboard(connection, TODAY)["months"]
    assert [row["month"] for row in before] == [
        date(2025, month, 1) for month in range(8, 13)
    ] + [TODAY]
    assert [(row["count"], row["revenue_cents"]) for row in before] == [
        (1, 599),
        (0, 0),
        (0, 0),
        (0, 0),
        (1, 1500),
        (1, 2500),
    ]
    move(connection, reopening, "New")
    assert dashboard(connection, TODAY)["months"] == [
        *before[:-1],
        {"month": TODAY, "count": 0, "revenue_cents": 0},
    ]


def test_funnel_counts_initial_skipped_and_repeated_stages_and_keeps_lost_entries(
    report_db,
):
    connection, organization_id = report_db
    jumping = add(connection, organization_id, "Jumping", "New", "10")
    direct = add(connection, organization_id, "Started in proposal", "Proposal", "15")
    add(connection, organization_id, "Started lost", "Lost", "500")
    for stage in ("Proposal", "New", "Proposal", "Won", "Lost"):
        move(connection, jumping, stage)
    move(connection, direct, "Negotiation")
    report = dashboard(connection, TODAY)
    assert {row["stage"]: row["value_cents"] for row in report["funnel"]} == {
        "New": 1000,
        "Qualified": 0,
        "Proposal": 2500,
        "Negotiation": 1500,
        "Won": 1000,
    }


def test_board_and_dashboard_agree_and_deletion_removes_historical_figures(
    client, deal_draft
):
    before = client.get("/api/dashboard").json()
    board = client.get("/api/pipeline").json()
    for key in ["open_count", "open_value_cents", "expected_revenue_cents"]:
        assert board[key] == before[key]
    deal = client.post(
        "/api/deals", json={**deal_draft, "stage": "Won", "value": "10.23"}
    ).json()
    follow_up = client.post(
        "/api/activities",
        json={
            "type": "note",
            "description": "Follow up on the win",
            "deal_id": deal["id"],
            "follow_up_date": date.today().isoformat(),
        },
    ).json()
    added = client.get("/api/dashboard").json()
    assert added["months"][-1]["count"] == before["months"][-1]["count"] + 1
    assert (
        added["months"][-1]["revenue_cents"]
        == before["months"][-1]["revenue_cents"] + 1023
    )
    assert (
        added["funnel"][-1]["value_cents"] == before["funnel"][-1]["value_cents"] + 1023
    )
    assert any(row["id"] == follow_up["id"] for row in added["upcoming"])
    assert client.delete(f"/api/deals/{deal['id']}").status_code == 204
    after = client.get("/api/dashboard").json()
    assert after == before


def test_report_endpoints_keep_large_totals_exact_across_moves(client, deal_draft):
    with write_transaction(client.app.state.engine) as connection:
        connection.execute(deals.delete())

    first = client.post(
        "/api/deals",
        json={**deal_draft, "value": "90071992547409.82", "probability": 100},
    )
    second = client.post(
        "/api/deals",
        json={**deal_draft, "value": "90071992547409.91", "probability": 100},
    )
    assert first.status_code == second.status_code == 201
    assert first.json()["value_cents"] == 9007199254740982
    total = "18014398509481973"

    board = client.get("/api/pipeline").json()
    assert board["open_value_cents"] == board["expected_revenue_cents"] == total
    assert board["columns"][0]["open_value_cents"] == total
    assert board["columns"][1]["open_value_cents"] == 0
    report = client.get("/api/dashboard").json()
    assert (
        report["open_value_cents"] == report["stages"][0]["open_value_cents"] == total
    )
    assert report["funnel"][0]["value_cents"] == total

    moved = client.post(
        f"/api/deals/{first.json()['id']}/move", json={"stage": "Negotiation"}
    )
    assert moved.status_code == 200
    assert moved.json()["expected_revenue_cents"] == "15762598695796728"
    assert moved.json()["columns"][3]["expected_revenue_cents"] == 6755399441055737

    for response in (first, second):
        assert (
            client.post(
                f"/api/deals/{response.json()['id']}/move", json={"stage": "Won"}
            ).status_code
            == 200
        )
    report = client.get("/api/dashboard").json()
    assert report["open_value_cents"] == 0
    assert (
        report["months"][-1]["revenue_cents"]
        == report["funnel"][-1]["value_cents"]
        == total
    )
