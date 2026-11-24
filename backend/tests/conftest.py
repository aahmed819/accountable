import pytest
from fastapi.testclient import TestClient

from backend.main import create_app


@pytest.fixture
def database(tmp_path):
    return tmp_path / "test.sqlite3"


@pytest.fixture
def client(database):
    with TestClient(create_app(database)) as client:
        yield client


@pytest.fixture
def organization(client):
    return client.get("/api/organizations").json()[0]


@pytest.fixture
def deal_draft(organization):
    return {
        "name": " Sample deal ",
        "organization_id": organization["id"],
        "stage": "New",
        "value": "12.34",
        "expected_close_date": "2030-01-10",
    }
