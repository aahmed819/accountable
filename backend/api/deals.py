from datetime import date

from fastapi import APIRouter, Depends, Response

from backend.api.common import read, write
from backend.deals import add_deal, delete_deal, edit_deal, list_deals
from backend.inputs import DealInput
from backend.records import get_record
from backend.schema import deals

router = APIRouter(prefix="/deals")


def detailed_deal(connection, record_id):
    get_record(connection, deals, record_id, "Deal")
    return list_deals(connection, date.today(), deals.c.id == record_id)[0]


@router.get("")
def all_deals(connection=Depends(read)):
    return list_deals(connection, date.today())


@router.get("/{record_id}")
def deal_detail(record_id: int, connection=Depends(read)):
    return detailed_deal(connection, record_id)


@router.post("", status_code=201)
def create_deal(draft: DealInput, connection=Depends(write, scope="function")):
    record_id = add_deal(connection, draft)
    return detailed_deal(connection, record_id)


@router.put("/{record_id}")
def update_deal(record_id: int, draft: DealInput, connection=Depends(write, scope="function")):
    edit_deal(connection, record_id, draft, date.today())
    return detailed_deal(connection, record_id)


@router.delete("/{record_id}", status_code=204)
def remove_deal(record_id: int, connection=Depends(write, scope="function")):
    delete_deal(connection, record_id)
    return Response(status_code=204)
