from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import Connection

from backend.db import write_transaction


def read(request: Request):
    with request.app.state.engine.begin() as connection:
        yield connection


def write(request: Request):
    with write_transaction(request.app.state.engine) as connection:
        yield connection


ReadConnection = Annotated[Connection, Depends(read)]
WriteConnection = Annotated[Connection, Depends(write, scope="function")]
