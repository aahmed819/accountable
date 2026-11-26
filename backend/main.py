from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse

from backend.api import activities, contacts, dashboard, deals, organizations, pipeline
from backend.db import database_path, initialize, open_database
from backend.records import RecordError


def create_app(db_path=None):
    @asynccontextmanager
    async def lifespan(app):
        engine = open_database(db_path or database_path())
        try:
            initialize(engine)
            app.state.engine = engine
            yield
        finally:
            engine.dispose()

    app = FastAPI(title="Accountable", lifespan=lifespan)
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=["127.0.0.1", "localhost"],
        www_redirect=False,
    )

    @app.exception_handler(RecordError)
    async def record_error(_request: Request, error: RecordError):
        return JSONResponse(
            status_code=error.status,
            content={"code": error.code, "message": str(error), "fields": error.fields},
        )

    @app.exception_handler(RequestValidationError)
    async def validation_error(_request: Request, error: RequestValidationError):
        fields = {}
        for issue in error.errors():
            location = issue["loc"][1:]
            field = str(location[0]) if location else "form"
            fields.setdefault(field, issue["msg"])
        return JSONResponse(
            status_code=422,
            content={
                "code": "validation",
                "message": "Check the highlighted fields.",
                "fields": fields,
            },
        )

    @app.get("/api/health")
    def health():
        return {"status": "ok"}

    for feature in (organizations, contacts, deals, activities, pipeline, dashboard):
        app.include_router(feature.router, prefix="/api")

    return app


app = create_app()
