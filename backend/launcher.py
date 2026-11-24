import argparse
import os
from pathlib import Path
from threading import Event, Thread
import webbrowser

from platformdirs import user_data_path
import uvicorn

from backend.main import create_app
from backend.seed import confirm_reset


def open_when_ready(server, url, stopped):
    while not stopped.wait(0.05):
        if server.started:
            try:
                if webbrowser.open(url):
                    return
            except (OSError, webbrowser.Error):
                pass
            print(f"Open {url} in your browser.", flush=True)
            return


def main():
    parser = argparse.ArgumentParser(description="Run Accountable locally.")
    parser.add_argument("--reset-sample-data", action="store_true", help="Replace the local database with samples after confirmation.")
    args = parser.parse_args()
    database = user_data_path("Accountable", appauthor=False) / "accountable.sqlite3"
    if args.reset_sample_data:
        confirm_reset(database)
        return

    frontend = Path(__file__).resolve().parents[1] / "frontend" / "dist"
    port = int(os.environ.get("ACCOUNTABLE_PORT", "8765"))
    url = f"http://127.0.0.1:{port}"
    server = uvicorn.Server(uvicorn.Config(
        create_app(database, frontend), host="127.0.0.1", port=port,
        loop="asyncio", http="h11", ws="none", log_level="warning",
    ))
    stopped = Event()
    print(f"Accountable will be available at {url}", flush=True)
    Thread(target=open_when_ready, args=(server, url, stopped), daemon=True).start()
    try:
        server.run()
    finally:
        stopped.set()
