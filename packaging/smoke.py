"""Exercise a native package with isolated application data and the built frontend."""

from contextlib import contextmanager
from pathlib import Path
import json
import os
import re
import signal
import socket
import sqlite3
import subprocess
import sys
import tempfile
import time
from urllib.error import URLError
from urllib.request import ProxyHandler, Request, build_opener

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = ROOT / "dist" / "accountable"
EXECUTABLE = PACKAGE / ("accountable.exe" if sys.platform == "win32" else "accountable")
HTTP = build_opener(ProxyHandler({}))


def isolated_profile(root):
    profile = root / "profile"
    home = profile / "home"
    local = profile / "local"
    data = profile / "data"
    for directory in (home, local, data):
        directory.mkdir(parents=True)
    env = {
        **os.environ,
        "HOME": str(home),
        "USERPROFILE": str(home),
        "LOCALAPPDATA": str(local),
        "WIN_PD_OVERRIDE_LOCAL_APPDATA": str(local),
        # A successful browser command records the URL without an interactive desktop.
        "BROWSER": "cmd.exe /C echo %s" if sys.platform == "win32" else "/bin/echo %s",
    }
    if sys.platform == "darwin":
        env.pop("XDG_DATA_HOME", None)
        destination = home / "Library" / "Application Support"
    elif sys.platform == "win32":
        destination = local
    else:
        env["XDG_DATA_HOME"] = str(data)
        destination = data
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        env["ACCOUNTABLE_PORT"] = str(sock.getsockname()[1])
    return env, destination / "Accountable" / "accountable.sqlite3"


def request(url, path, data=None):
    body = json.dumps(data).encode("utf-8") if data is not None else None
    with HTTP.open(Request(url + path, data=body, headers={"Content-Type": "application/json"}), timeout=2) as response:
        return response.read()


@contextmanager
def running(env):
    url = f"http://127.0.0.1:{env['ACCOUNTABLE_PORT']}"
    flags = subprocess.CREATE_NEW_PROCESS_GROUP if sys.platform == "win32" else 0
    with tempfile.TemporaryDirectory(prefix="accountable-launch-log-") as directory:
        log_path = Path(directory) / "launcher.log"
        with log_path.open("wb") as log, subprocess.Popen(
            [EXECUTABLE], env=env, cwd=PACKAGE, stdin=subprocess.DEVNULL,
            stdout=log, stderr=subprocess.STDOUT, creationflags=flags,
        ) as process:
            try:
                for _ in range(100):
                    if process.poll() is not None:
                        raise RuntimeError(f"Launcher exited with code {process.returncode}.")
                    try:
                        if request(url, "/api/health") == b'{"status":"ok"}':
                            break
                    except (OSError, URLError):
                        time.sleep(0.15)
                else:
                    raise RuntimeError("Packaged server did not become ready.")
                for _ in range(50):
                    if url in log_path.read_text(errors="replace").splitlines():
                        break
                    time.sleep(0.1)
                else:
                    raise RuntimeError("The launcher did not pass the local URL to the browser command.")
                yield url
            except Exception:
                print(log_path.read_text(errors="replace"), file=sys.stderr)
                raise
            finally:
                if process.poll() is None:
                    try:
                        process.send_signal(signal.CTRL_BREAK_EVENT if sys.platform == "win32" else signal.SIGINT)
                        process.wait(timeout=5)
                    except (OSError, subprocess.TimeoutExpired):
                        process.kill()
                        process.wait(timeout=5)
        assert f"Accountable will be available at {url}" in log_path.read_text(errors="replace")


def reset(env, confirm):
    return subprocess.run(
        [EXECUTABLE, "--reset-sample-data"], env=env, cwd=PACKAGE,
        input="RESET\n" if confirm else "cancel\n", text=True,
        check=True, capture_output=True, timeout=20,
    ).stdout


def smoke(root):
    env, database = isolated_profile(root)
    with running(env) as url:
        page = request(url, "/").decode()
        assert "Accountable" in page
        assert request(url, "/deals/1").decode() == page
        assets = re.findall(r'(?:src|href)="(/assets/[^"]+)"', page)
        assert any(asset.endswith(".js") for asset in assets)
        assert any(asset.endswith(".css") for asset in assets)
        for asset in assets:
            assert request(url, asset)
        assert request(url, "/fonts/instrument-sans.woff2").startswith(b"wOF2")
        assert any(row["name"] == "Northline Studio" for row in json.loads(request(url, "/api/organizations")))
        assert json.loads(request(url, "/api/dashboard"))["open_count"] > 0
        request(url, "/api/organizations", {"name": "Packaged persistence check"})
        assert database.is_file()
        with sqlite3.connect(database) as connection:
            assert connection.execute("PRAGMA integrity_check").fetchone() == ("ok",)
    with running(env) as url:
        assert b"Packaged persistence check" in request(url, "/api/organizations")
    assert "Reset cancelled." in reset(env, confirm=False)
    with running(env) as url:
        assert b"Packaged persistence check" in request(url, "/api/organizations")
    assert "Sample data restored." in reset(env, confirm=True)
    with running(env) as url:
        organizations = request(url, "/api/organizations")
        assert b"Packaged persistence check" not in organizations
        assert b"Northline Studio" in organizations


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(prefix="accountable-package-") as directory:
        smoke(Path(directory))
    print("Packaged assets, app data, restart, and reset passed.")
