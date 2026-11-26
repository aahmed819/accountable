import pytest


def test_startup_creates_database_and_serves_api(tmp_path, make_client):
    database = tmp_path / "local" / "app.sqlite3"

    with make_client(database) as client:
        assert client.get("/api/health").json() == {"status": "ok"}
        assert client.get("/api/missing").status_code == 404
    assert database.is_file()


@pytest.mark.parametrize("host", ["127.0.0.1:8000", "localhost:5173"])
def test_api_accepts_local_hosts(client, host):
    response = client.get("/api/health", headers={"host": host})
    assert response.status_code == 200


@pytest.mark.parametrize("host", ["example.invalid", "localhost.example.invalid"])
def test_api_rejects_untrusted_hosts(client, host):
    headers = {"host": host}
    assert client.get("/api/organizations", headers=headers).status_code == 400
    assert (
        client.post(
            "/api/organizations", headers=headers, json={"name": "Sample organization"}
        ).status_code
        == 400
    )
