from datetime import date

from fastapi import APIRouter, Response
from sqlalchemy import select

from backend.api.common import ReadConnection, WriteConnection
from backend.deals import list_deals
from backend.inputs import OrganizationInput
from backend.records import RecordError, exists, get_record, rows
from backend.schema import contacts, deals, organizations

router = APIRouter(prefix="/organizations")


@router.get("")
def all_organizations(connection: ReadConnection):
    return rows(
        connection,
        select(organizations).order_by(organizations.c.name, organizations.c.id),
    )


@router.get("/{record_id}")
def organization_detail(record_id: int, connection: ReadConnection):
    organization = get_record(connection, organizations, record_id, "Organization")
    return {
        **organization,
        "contacts": rows(
            connection,
            select(contacts.c.id, contacts.c.name).where(
                contacts.c.organization_id == record_id
            ),
        ),
        "deals": list_deals(
            connection, date.today(), deals.c.organization_id == record_id
        ),
    }


@router.post("", status_code=201)
def create_organization(draft: OrganizationInput, connection: WriteConnection):
    record_id = connection.execute(
        organizations.insert()
        .values(**draft.model_dump())
        .returning(organizations.c.id)
    ).scalar_one()
    return get_record(connection, organizations, record_id, "Organization")


@router.put("/{record_id}")
def update_organization(
    record_id: int, draft: OrganizationInput, connection: WriteConnection
):
    get_record(connection, organizations, record_id, "Organization")
    connection.execute(
        organizations.update()
        .where(organizations.c.id == record_id)
        .values(**draft.model_dump())
    )
    return get_record(connection, organizations, record_id, "Organization")


@router.delete("/{record_id}", status_code=204)
def remove_organization(record_id: int, connection: WriteConnection):
    get_record(connection, organizations, record_id, "Organization")
    if exists(connection, contacts, contacts.c.organization_id == record_id) or exists(
        connection, deals, deals.c.organization_id == record_id
    ):
        raise RecordError(
            "linked_records",
            "Reassign or remove this organization’s contacts and deals before deleting it.",
            status=409,
        )
    connection.execute(organizations.delete().where(organizations.c.id == record_id))
    return Response(status_code=204)
