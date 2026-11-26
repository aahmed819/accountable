from fastapi import APIRouter, Response

from backend.activities import activity_entry, set_completion, timeline
from backend.api.common import ReadConnection, WriteConnection
from backend.inputs import ActivityInput, CompletionInput, NewActivityInput
from backend.records import exists, field_error, get_record
from backend.schema import activities, contacts, deals

router = APIRouter()


@router.get("/contacts/{record_id}/timeline")
def contact_timeline(record_id: int, connection: ReadConnection):
    return timeline(connection, "contacts", record_id)


@router.get("/deals/{record_id}/timeline")
def deal_timeline(record_id: int, connection: ReadConnection):
    return timeline(connection, "deals", record_id)


@router.post("/activities", status_code=201)
def create_activity(draft: NewActivityInput, connection: WriteConnection):
    table, field, record_id = (
        (contacts, "contact_id", draft.contact_id)
        if draft.contact_id
        else (
            deals,
            "deal_id",
            draft.deal_id,
        )
    )
    if not exists(connection, table, table.c.id == record_id):
        raise field_error(field, "The activity’s record no longer exists.")
    record_id = connection.execute(
        activities.insert().values(**draft.model_dump()).returning(activities.c.id)
    ).scalar_one()
    return activity_entry(get_record(connection, activities, record_id, "Activity"))


@router.put("/activities/{record_id}")
def edit_activity(record_id: int, draft: ActivityInput, connection: WriteConnection):
    current = get_record(connection, activities, record_id, "Activity")
    values = draft.model_dump()
    if not draft.follow_up_date:
        values["completed_at"] = None
    connection.execute(
        activities.update().where(activities.c.id == record_id).values(**values)
    )
    return activity_entry({**current, **values})


@router.delete("/activities/{record_id}", status_code=204)
def delete_activity(record_id: int, connection: WriteConnection):
    get_record(connection, activities, record_id, "Activity")
    connection.execute(activities.delete().where(activities.c.id == record_id))
    return Response(status_code=204)


@router.put("/activities/{record_id}/completion")
def complete_activity(
    record_id: int, draft: CompletionInput, connection: WriteConnection
):
    return set_completion(connection, record_id, draft.completed)
