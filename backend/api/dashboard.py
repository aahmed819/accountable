from datetime import date

from fastapi import APIRouter, Depends

from backend.api.common import read
from backend.reporting import dashboard, json_report

router = APIRouter()


@router.get("/dashboard")
def dashboard_snapshot(connection=Depends(read)):
    return json_report(dashboard(connection, date.today()))
