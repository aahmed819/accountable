from backend.db import write_transaction
from backend.schema import deals


def stage(snapshot, name):
    return next(column for column in snapshot["columns"] if column["stage"] == name)


def test_move_empty_between_reorder_and_invalid_rollback(client, deal_draft):
    with write_transaction(client.app.state.engine) as connection:
        connection.execute(deals.delete())
    first = client.post("/api/deals", json=deal_draft).json()
    second = client.post(
        "/api/deals", json={**deal_draft, "name": "Second", "probability": 83}
    ).json()
    third = client.post(
        "/api/deals", json={**deal_draft, "name": "Third", "stage": "Proposal"}
    ).json()
    move_url = f"/api/deals/{second['id']}/move"
    timeline = f"/api/deals/{second['id']}/timeline"
    history_before = client.get(timeline).json()

    reordered = client.post(
        move_url, json={"stage": "New", "next_id": first["id"]}
    ).json()
    assert [row["id"] for row in stage(reordered, "New")["deals"]] == [
        second["id"],
        first["id"],
    ]
    assert stage(reordered, "New")["deals"][0]["probability"] == 83
    assert client.get(timeline).json() == history_before

    before = client.get("/api/pipeline").json()
    bad = client.post(move_url, json={"stage": "Qualified", "next_id": third["id"]})
    assert bad.status_code == 422 and "next_id" in bad.json()["fields"]
    assert client.get("/api/pipeline").json() == before
    assert client.get(timeline).json() == history_before

    empty = client.post(move_url, json={"stage": "Qualified"}).json()
    assert [
        (row["id"], row["position"], row["probability"])
        for row in stage(empty, "Qualified")["deals"]
    ] == [(second["id"], 0, 15)]
    after = client.get(timeline).json()
    assert after[1:] == history_before
    assert after[0]["description"] == "Moved from New to Qualified"
    fourth = client.post(
        "/api/deals", json={**deal_draft, "name": "Fourth", "stage": "Proposal"}
    ).json()
    inserted = client.post(
        move_url, json={"stage": "Proposal", "next_id": fourth["id"]}
    ).json()
    assert [
        (row["id"], row["position"]) for row in stage(inserted, "Proposal")["deals"]
    ] == [
        (third["id"], 0),
        (second["id"], 1),
        (fourth["id"], 2),
    ]
    assert client.get("/api/pipeline").json() == inserted
    assert len(client.get(timeline).json()) == len(history_before) + 2


def test_deal_edit_appends_to_destination(client, deal_draft):
    existing = client.post(
        "/api/deals", json={**deal_draft, "stage": "Qualified"}
    ).json()
    moving = client.post("/api/deals", json=deal_draft).json()
    response = client.put(
        f"/api/deals/{moving['id']}",
        json={**deal_draft, "stage": "Qualified", "probability": 55},
    )
    assert response.json()["probability"] == 15
    ordered = stage(client.get("/api/pipeline").json(), "Qualified")["deals"]
    assert [row["id"] for row in ordered[-2:]] == [existing["id"], moving["id"]]


def test_weighting_rounds_per_deal_and_excludes_closed_deals(client, deal_draft):
    with write_transaction(client.app.state.engine) as connection:
        connection.execute(deals.delete())
    for deal_stage, value, probability in [
        ("New", "0.01", 50),
        ("New", "0.01", 50),
        ("Qualified", "0.01", 49),
        ("Proposal", "1.15", 10),
        ("Won", "99.00", 100),
        ("Lost", "100.00", 50),
    ]:
        assert (
            client.post(
                "/api/deals",
                json={
                    **deal_draft,
                    "stage": deal_stage,
                    "value": value,
                    "probability": probability,
                },
            ).status_code
            == 201
        )
    board = client.get("/api/pipeline").json()
    assert board["open_count"] == 4
    assert board["expected_revenue_cents"] == 14
    assert board["open_value_cents"] == 118
    for key in ["open_count", "open_value_cents", "expected_revenue_cents"]:
        assert sum(column[key] for column in board["columns"]) == board[key]
        assert stage(board, "Won")[key] == stage(board, "Lost")[key] == 0
