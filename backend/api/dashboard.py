from datetime import date

from fastapi import APIRouter, Depends

from backend.api.common import read
from backend.reporting import dashboard

router = APIRouter()


@router.get("/dashboard")
def dashboard_snapshot(connection=Depends(read)):
    return dashboard(connection, date.today())
