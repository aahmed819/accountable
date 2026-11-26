from datetime import date

from fastapi import APIRouter

from backend.api.common import ReadConnection
from backend.reporting import dashboard, json_report

router = APIRouter()


@router.get("/dashboard")
def dashboard_snapshot(connection: ReadConnection):
    return json_report(dashboard(connection, date.today()))
