import os
from collections.abc import Generator
from contextlib import contextmanager
from pathlib import Path
from sqlite3 import SQLITE_DBCONFIG_ENABLE_FKEY

from sqlalchemy import URL, Connection, create_engine, event, false, select
from sqlalchemy.schema import CreateTable

from backend.schema import app_state, metadata

DEV_DATABASE = Path(__file__).resolve().parents[1] / ".data" / "accountable.sqlite3"


def database_path():
    return Path(os.environ.get("ACCOUNTABLE_DB_PATH") or DEV_DATABASE)


def open_database(path):
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(
        URL.create("sqlite", database=str(path)), connect_args={"autocommit": False}
    )

    @event.listens_for(engine, "connect")
    def configure_sqlite(connection, _):
        connection.setconfig(SQLITE_DBCONFIG_ENABLE_FKEY, True)

    return engine


@contextmanager
def write_transaction(engine, *, initialize_schema=False) -> Generator[Connection]:
    with engine.begin() as connection:
        # Acquire SQLite's write lock before reading positions, relationships, or seed state.
        if initialize_schema:
            connection.execute(CreateTable(app_state, if_not_exists=True))
        else:
            connection.execute(
                app_state.update().where(false()).values(seeded=app_state.c.seeded)
            )
        yield connection


def initialize(engine):
    from backend.seed import populate_samples

    with write_transaction(engine, initialize_schema=True) as connection:
        metadata.create_all(connection)
        if (
            connection.scalar(select(app_state.c.seeded).where(app_state.c.id == 1))
            is None
        ):
            populate_samples(connection)
            connection.execute(app_state.insert().values(id=1, seeded=True))
