import pytest
from fastapi.testclient import TestClient

from backend.main import create_app


@pytest.fixture
def database(tmp_path):
    return tmp_path / "test.sqlite3"


@pytest.fixture
def make_client():
    def open_client(database):
        return TestClient(create_app(database), base_url="http://127.0.0.1")

    return open_client


@pytest.fixture
def client(database, make_client):
    with make_client(database) as client:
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
