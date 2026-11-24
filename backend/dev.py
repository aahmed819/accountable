import os
import sys
from threading import Thread

import uvicorn

from backend.main import app


def serve():
    port = int(os.environ.get("ACCOUNTABLE_API_PORT", "8000"))
    server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=port))

    def stop_on_eof():
        # The npm supervisor closes its pipe even if it exits unexpectedly.
        sys.stdin.read()
        server.should_exit = True

    Thread(target=stop_on_eof, daemon=True).start()
    server.run()


if __name__ == "__main__":
    serve()
