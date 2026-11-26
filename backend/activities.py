from datetime import UTC, datetime

from sqlalchemy import select

from backend.records import field_error, get_record, rows
from backend.schema import activities, contacts, deals, stage_events


def activity_entry(row):
    return {**row, "event": "activity"}


def stage_entry(row):
    before, after = row["from_stage"], row["to_stage"]
    return {
        **row,
        "event": "stage",
        "description": f"Moved from {before} to {after}"
        if before
        else f"Added in {after}",
    }


def newest_first(entry):
    return entry["occurred_at"], entry["id"], entry["event"]


def timeline(connection, owner, record_id):
    table, label, owner_column = (
        (contacts, "Contact", activities.c.contact_id)
        if owner == "contacts"
        else (
            deals,
            "Deal",
            activities.c.deal_id,
        )
    )
    get_record(connection, table, record_id, label)
    events = [
        activity_entry(row)
        for row in rows(connection, select(activities).where(owner_column == record_id))
    ]
    if owner == "deals":
        events.extend(
            stage_entry(row)
            for row in rows(
                connection,
                select(stage_events).where(stage_events.c.deal_id == record_id),
            )
        )
    return sorted(events, key=newest_first, reverse=True)


def set_completion(connection, activity_id, completed):
    current = get_record(connection, activities, activity_id, "Activity")
    if completed and not current["follow_up_date"]:
        raise field_error(
            "follow_up_date", "Set a follow-up date before marking this task done."
        )
    completed_at = (current["completed_at"] or datetime.now(UTC)) if completed else None
    connection.execute(
        activities.update()
        .where(activities.c.id == activity_id)
        .values(completed_at=completed_at)
    )
    return activity_entry({**current, "completed_at": completed_at})
