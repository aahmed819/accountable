from datetime import date

from fastapi import APIRouter, Response
from sqlalchemy import select

from backend.api.common import ReadConnection, WriteConnection
from backend.deals import list_deals
from backend.inputs import ContactInput
from backend.records import exists, field_error, get_record, rows
from backend.schema import contacts, deals, organizations

router = APIRouter(prefix="/contacts")
contact_query = select(contacts, organizations.c.name.label("organization_name")).join(
    organizations
)


def validate_organization(connection, organization_id):
    if not exists(connection, organizations, organizations.c.id == organization_id):
        raise field_error("organization_id", "Choose an existing organization.")


@router.get("")
def all_contacts(connection: ReadConnection):
    return rows(connection, contact_query.order_by(contacts.c.name, contacts.c.id))


@router.get("/{record_id}")
def contact_detail(record_id: int, connection: ReadConnection):
    get_record(connection, contacts, record_id, "Contact")
    contact = rows(connection, contact_query.where(contacts.c.id == record_id))[0]
    return {
        **contact,
        "deals": list_deals(
            connection, date.today(), deals.c.main_contact_id == record_id
        ),
    }


@router.post("", status_code=201)
def create_contact(draft: ContactInput, connection: WriteConnection):
    validate_organization(connection, draft.organization_id)
    record_id = connection.execute(
        contacts.insert().values(**draft.model_dump()).returning(contacts.c.id)
    ).scalar_one()
    return rows(connection, contact_query.where(contacts.c.id == record_id))[0]


@router.put("/{record_id}")
def update_contact(record_id: int, draft: ContactInput, connection: WriteConnection):
    get_record(connection, contacts, record_id, "Contact")
    validate_organization(connection, draft.organization_id)
    if exists(
        connection,
        deals,
        (deals.c.main_contact_id == record_id)
        & (deals.c.organization_id != draft.organization_id),
    ):
        raise field_error(
            "organization_id",
            "Clear or reassign this contact on linked deals before changing organization.",
        )
    connection.execute(
        contacts.update().where(contacts.c.id == record_id).values(**draft.model_dump())
    )
    return rows(connection, contact_query.where(contacts.c.id == record_id))[0]


@router.delete("/{record_id}", status_code=204)
def remove_contact(record_id: int, connection: WriteConnection):
    get_record(connection, contacts, record_id, "Contact")
    connection.execute(contacts.delete().where(contacts.c.id == record_id))
    return Response(status_code=204)
