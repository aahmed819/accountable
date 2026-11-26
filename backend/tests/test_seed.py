from datetime import date

import pytest
from sqlalchemy import select

from backend.db import open_database, write_transaction
from backend.schema import (
    ACTIVITY_TYPES,
    CONTACT_STATUSES,
    STAGES,
    activities,
    metadata,
    organizations,
    stage_events,
)
from backend.seed import confirm_reset, reset_samples


def test_first_start_seed_coverage_and_restart(database, make_client):
    with make_client(database) as client:
        organization_list = client.get("/api/organizations").json()
        assert len({row["industry"] for row in organization_list}) > 2
        assert {row["status"] for row in client.get("/api/contacts").json()} == set(
            CONTACT_STATUSES
        )
        records = client.get("/api/deals").json()
        assert {row["stage"] for row in records} == set(STAGES)
        assert any(row["late"] for row in records)
        assert any(
            not row["late"] and row["actual_close_date"] is None for row in records
        )
        for stage in ("Won", "Lost"):
            assert (
                len(
                    {
                        row["actual_close_date"][:7]
                        for row in records
                        if row["stage"] == stage
                    }
                )
                > 1
            )
        with client.app.state.engine.begin() as connection:
            assert set(connection.scalars(select(activities.c.type))) == set(
                ACTIVITY_TYPES
            )
            due = [
                day
                for day in connection.scalars(select(activities.c.follow_up_date))
                if day
            ]
            assert min(due) < date.today() < max(due)
            assert any(
                connection.scalars(
                    select(stage_events.c.id).where(
                        stage_events.c.from_stage.is_not(None)
                    )
                )
            )
        client.post("/api/organizations", json={"name": "Saved across restarts"})
    with make_client(database) as client:
        assert (
            len(client.get("/api/organizations").json()) == len(organization_list) + 1
        )
        assert client.get("/api/deals").json() == records


def test_an_intentionally_empty_database_stays_empty(database, make_client):
    with (
        make_client(database) as client,
        write_transaction(client.app.state.engine) as connection,
    ):
        for table in reversed(metadata.sorted_tables):
            if table.name != "app_state":
                connection.execute(table.delete())
    with make_client(database) as client:
        assert client.get("/api/organizations").json() == []
        assert client.get("/api/deals").json() == []


def test_reset_requires_confirmation_and_restores_samples(
    database, make_client, monkeypatch
):
    with make_client(database) as client:
        extra = client.post(
            "/api/organizations", json={"name": "Discarded after confirmation"}
        ).json()
    monkeypatch.setattr("builtins.input", lambda _: "no")
    assert not confirm_reset(database)
    with make_client(database) as client:
        assert client.get(f"/api/organizations/{extra['id']}").status_code == 200
    monkeypatch.setattr("builtins.input", lambda _: "RESET")
    assert confirm_reset(database)
    with make_client(database) as client:
        assert client.get(f"/api/organizations/{extra['id']}").status_code == 404
        assert "Northline Studio" in [
            row["name"] for row in client.get("/api/organizations").json()
        ]


def test_reset_rolls_back_if_population_fails(client, database, monkeypatch):
    before = client.get("/api/deals").json()

    def fail(connection):
        connection.execute(organizations.insert().values(name="Partial seed"))
        raise RuntimeError("seed interrupted")

    monkeypatch.setattr("backend.seed.populate_samples", fail)
    engine = open_database(database)
    try:
        with pytest.raises(RuntimeError):
            reset_samples(engine)
    finally:
        engine.dispose()
    assert client.get("/api/deals").json() == before
    assert "Partial seed" not in [
        row["name"] for row in client.get("/api/organizations").json()
    ]
