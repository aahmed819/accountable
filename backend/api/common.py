from fastapi import Request

from backend.db import write_transaction


def read(request: Request):
    with request.app.state.engine.begin() as connection:
        yield connection


def write(request: Request):
    with write_transaction(request.app.state.engine) as connection:
        yield connection
