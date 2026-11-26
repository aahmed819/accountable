from datetime import UTC, date, datetime, timedelta

import pytest
from sqlalchemy import select

from backend.schema import activities


def test_activity_requires_exactly_one_owner_and_a_nonblank_description(client):
    contact = client.get("/api/contacts").json()[0]["id"]
    deal = client.get("/api/deals").json()[0]["id"]
    draft = {"type": "call", "description": "A call"}
    for owner in ({}, {"contact_id": contact, "deal_id": deal}):
        response = client.post("/api/activities", json={**draft, **owner})
        assert response.status_code == 422
        assert response.json()["fields"]["form"] == "Choose exactly one activity owner."
    response = client.post("/api/activities", json={**draft, "contact_id": 99999})
    assert response.json()["fields"]["contact_id"]
    for field, value in (
        ("description", " \n "),
        ("type", "meeting"),
        ("occurred_at", "2026-04-01T00:30:00"),
    ):
        response = client.post(
            "/api/activities", json={**draft, "contact_id": contact, field: value}
        )
        assert response.status_code == 422
        assert response.json()["fields"][field]


def test_trimmed_activity_and_utc_storage_with_independent_local_date(client):
    contact = client.get("/api/contacts").json()[0]["id"]
    response = client.post(
        "/api/activities",
        json={
            "type": "email",
            "description": "  Send the sample.  ",
            "contact_id": contact,
            "occurred_at": "2026-04-01T00:30:00+02:00",
            "follow_up_date": "2026-04-01",
        },
    )
    assert response.status_code == 201
    activity = response.json()
    assert activity["description"] == "Send the sample."
    with client.app.state.engine.begin() as connection:
        row = (
            connection.execute(
                select(activities).where(activities.c.id == activity["id"])
            )
            .mappings()
            .one()
        )
    assert row["occurred_at"] == datetime(2026, 3, 31, 22, 30, tzinfo=UTC)
    assert row["follow_up_date"] == date(2026, 4, 1)
    assert datetime.fromisoformat(activity["occurred_at"]) == row["occurred_at"]


@pytest.mark.parametrize("owner", ["contact", "deal"])
def test_timeline_activity_completion_edit_and_deletion(client, owner):
    records = f"/api/{owner}s"
    record_id = client.get(records).json()[0]["id"]
    earlier = datetime.now(UTC) - timedelta(seconds=1)
    draft = {
        "type": "note",
        "description": "First note",
        "follow_up_date": "2030-01-01",
    }
    activity = client.post(
        "/api/activities", json={**draft, f"{owner}_id": record_id}
    ).json()
    occurred_at = datetime.fromisoformat(activity["occurred_at"])
    assert earlier <= occurred_at <= datetime.now(UTC)
    path = f"/api/activities/{activity['id']}"
    done = client.put(f"{path}/completion", json={"completed": True}).json()
    assert done["completed_at"]
    assert (
        client.put(f"{path}/completion", json={"completed": True}).json()[
            "completed_at"
        ]
        == done["completed_at"]
    )
    timeline = f"{records}/{record_id}/timeline"
    assert client.get(timeline).json()[0]["completed_at"] == done["completed_at"]
    response = client.put(
        path,
        json={**draft, "occurred_at": activity["occurred_at"], "follow_up_date": None},
    )
    assert response.json()["completed_at"] is None
    assert client.put(f"{path}/completion", json={"completed": True}).status_code == 422
    result = client.put(
        path,
        json={**draft, "description": "Edited", "occurred_at": activity["occurred_at"]},
    ).json()
    assert result["completed_at"] is None and result["follow_up_date"] == "2030-01-01"
    assert client.get(timeline).json()[0]["description"] == "Edited"
    assert client.delete(path).status_code == 204
    assert all(row["description"] != "Edited" for row in client.get(timeline).json())


def test_contact_and_deal_deletion_cascade_activities_and_history(client, deal_draft):
    contact = client.post(
        "/api/contacts",
        json={
            "name": "Temporary",
            "status": "Lead",
            "organization_id": deal_draft["organization_id"],
        },
    ).json()
    deal = client.post(
        "/api/deals", json={**deal_draft, "main_contact_id": contact["id"]}
    ).json()
    for owner, record in (("contact", contact), ("deal", deal)):
        activity = client.post(
            "/api/activities",
            json={
                "type": "call",
                "description": "A pending call",
                f"{owner}_id": record["id"],
                "follow_up_date": "2030-01-01",
            },
        ).json()
        assert client.delete(f"/api/{owner}s/{record['id']}").status_code == 204
        assert client.delete(f"/api/activities/{activity['id']}").status_code == 404
        assert client.get(f"/api/{owner}s/{record['id']}/timeline").status_code == 404
