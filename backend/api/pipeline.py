from datetime import date

from fastapi import APIRouter

from backend.api.common import ReadConnection, WriteConnection
from backend.deals import move_deal
from backend.inputs import MoveInput
from backend.reporting import json_report, pipeline

router = APIRouter()


@router.get("/pipeline")
def pipeline_snapshot(connection: ReadConnection):
    return json_report(pipeline(connection, date.today()))


@router.post("/deals/{record_id}/move")
def move(record_id: int, draft: MoveInput, connection: WriteConnection):
    today = date.today()
    move_deal(connection, record_id, draft, today)
    return json_report(pipeline(connection, today))
