import argparse
import os
from pathlib import Path
import platform
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def build(frontend, output):
    if not (frontend / "index.html").is_file():
        raise SystemExit("Build the frontend first with npm run build.")
    subprocess.run([
        sys.executable, "-m", "PyInstaller",
        "--noconfirm", "--name", "accountable", "--paths", str(ROOT),
        "--distpath", str(output), "--workpath", str(ROOT / "build"),
        "--specpath", str(ROOT / "build"),
        "--add-data", f"{frontend}:frontend/dist",
        "--hidden-import", "uvicorn.loops.asyncio",
        "--hidden-import", "uvicorn.protocols.http.h11_impl",
        "--hidden-import", "uvicorn.lifespan.on",
        str(ROOT / "packaging" / "entry.py"),
    ], check=True, cwd=ROOT, env={
        **os.environ,
        "PYINSTALLER_CONFIG_DIR": os.environ.get("PYINSTALLER_CONFIG_DIR", str(ROOT / "build" / "cache")),
    })
    target = f"accountable-{platform.system().lower()}-{platform.machine().lower()}"
    archive = shutil.make_archive(
        str(output / target), "zip" if sys.platform == "win32" else "gztar",
        root_dir=output, base_dir="accountable",
    )
    print(f"Package created at {archive}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--frontend", type=Path, default=ROOT / "frontend" / "dist")
    parser.add_argument("--output", type=Path, default=ROOT / "dist")
    args = parser.parse_args()
    build(args.frontend.resolve(), args.output.resolve())
