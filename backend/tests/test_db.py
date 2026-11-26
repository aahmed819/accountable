from concurrent.futures import ThreadPoolExecutor
from threading import Barrier, Event

import pytest
from sqlalchemy import func, inspect, select
from sqlalchemy.exc import IntegrityError

from backend.db import initialize, open_database, write_transaction
from backend.schema import contacts, organizations


def test_concurrent_startup_seeds_the_database_once(database):
    engines = [open_database(database), open_database(database)]
    start = Barrier(len(engines), timeout=5)

    def startup(engine):
        start.wait()
        initialize(engine)

    try:
        with ThreadPoolExecutor(max_workers=len(engines)) as pool:
            list(pool.map(startup, engines))
        with engines[0].begin() as connection:
            names = list(connection.scalars(select(organizations.c.name)))
        assert names.count("Northline Studio") == 1
    finally:
        for engine in engines:
            engine.dispose()


def test_write_transactions_reserve_the_lock_before_reads(client, database):
    primary = client.app.state.engine
    secondary = open_database(database)
    ready = Event()
    entered = Event()

    def count_organizations():
        ready.set()
        with write_transaction(secondary) as connection:
            entered.set()
            return connection.scalar(select(func.count()).select_from(organizations))

    try:
        with ThreadPoolExecutor(max_workers=1) as pool:
            with write_transaction(primary) as connection:
                before = connection.scalar(
                    select(func.count()).select_from(organizations)
                )
                assert before is not None
                later = pool.submit(count_organizations)
                assert ready.wait(5)
                assert not entered.wait(0.1)
                connection.execute(organizations.insert().values(name="First writer"))
            assert later.result(timeout=5) == before + 1
    finally:
        secondary.dispose()


def test_every_connection_rejects_orphan_foreign_keys(client):
    engine = client.app.state.engine
    with engine.begin() as first, engine.begin() as second:
        for connection in (first, second):
            with pytest.raises(IntegrityError, match="FOREIGN KEY constraint failed"):
                connection.execute(
                    contacts.insert().values(
                        name="Orphan", organization_id=999, status="Lead"
                    )
                )
            connection.rollback()


def test_failed_first_seed_rolls_back_schema_and_data(database, monkeypatch):
    engine = open_database(database)

    def fail(connection):
        connection.execute(organizations.insert().values(name="Partial seed"))
        raise RuntimeError("seed interrupted")

    try:
        with monkeypatch.context() as patch:
            patch.setattr("backend.seed.populate_samples", fail)
            with pytest.raises(RuntimeError, match="seed interrupted"):
                initialize(engine)
        with engine.begin() as connection:
            assert inspect(connection).get_table_names() == []
        initialize(engine)
        with engine.begin() as connection:
            names = list(connection.scalars(select(organizations.c.name)))
            assert "Northline Studio" in names
            assert "Partial seed" not in names
    finally:
        engine.dispose()
