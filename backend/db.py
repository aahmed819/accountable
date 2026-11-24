from collections.abc import Iterator
from contextlib import contextmanager
import os
from pathlib import Path

from sqlalchemy import Connection, URL, create_engine, event, select

from backend.schema import app_state, metadata

DEV_DATABASE = Path(__file__).resolve().parents[1] / ".data" / "accountable.sqlite3"


def database_path():
    return Path(os.environ.get("ACCOUNTABLE_DB_PATH") or DEV_DATABASE)


def open_database(path):
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(URL.create("sqlite", database=str(path)))

    @event.listens_for(engine, "connect")
    def configure_sqlite(connection, _):
        connection.isolation_level = None
        connection.execute("PRAGMA foreign_keys=ON")

    @event.listens_for(engine, "begin")
    def begin_transaction(connection):
        # SQLite must reserve the write lock before reading positions or relationships.
        connection.exec_driver_sql("BEGIN IMMEDIATE" if connection.get_execution_options().get("write") else "BEGIN")

    return engine


@contextmanager
def write_transaction(engine) -> Iterator[Connection]:
    with engine.connect().execution_options(write=True) as connection, connection.begin():
        yield connection


def initialize(engine):
    from backend.seed import populate_samples

    with write_transaction(engine) as connection:
        metadata.create_all(connection)
        if connection.scalar(select(app_state.c.seeded).where(app_state.c.id == 1)) is None:
            populate_samples(connection)
            connection.execute(app_state.insert().values(id=1, seeded=True))
