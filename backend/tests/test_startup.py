from threading import Event
from types import SimpleNamespace

from fastapi.testclient import TestClient

from backend.launcher import open_when_ready
from backend.main import create_app


def test_startup_creates_database_and_serves_api_and_build(tmp_path):
    database = tmp_path / "local" / "app.sqlite3"
    frontend = tmp_path / "dist"
    assets = frontend / "assets"
    assets.mkdir(parents=True)
    (frontend / "index.html").write_text("<h1>Accountable</h1>")
    (assets / "app.js").write_text("console.log('Accountable')")

    with TestClient(create_app(database, frontend)) as client:
        assert client.get("/api/health").json() == {"status": "ok"}
        assert client.get("/").text == "<h1>Accountable</h1>"
        assert client.get("/deals/42").text == "<h1>Accountable</h1>"
        assert client.get("/assets/app.js").status_code == 200
        assert client.get("/api/missing").status_code == 404
    assert database.is_file()


def test_launcher_opens_browser_when_ready_and_prints_fallback(monkeypatch, capsys):
    opened = []
    url = "http://127.0.0.1:8765"
    monkeypatch.setattr("backend.launcher.webbrowser.open", lambda address: opened.append(address) or False)
    open_when_ready(SimpleNamespace(started=True), url, Event())
    assert opened == [url]
    assert f"Open {url} in your browser." in capsys.readouterr().out
