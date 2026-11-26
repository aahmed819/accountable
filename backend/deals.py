from datetime import UTC, date, datetime

from sqlalchemy import func, select

from backend.inputs import DealInput, MoveInput
from backend.records import field_error, get_record, rows
from backend.schema import (
    CLOSED_STAGES,
    STAGE_PROBABILITIES,
    contacts,
    deals,
    organizations,
    stage_events,
)

deal_query = select(
    deals,
    organizations.c.name.label("organization_name"),
    contacts.c.name.label("main_contact_name"),
).select_from(
    deals.join(organizations).outerjoin(
        contacts, deals.c.main_contact_id == contacts.c.id
    )
)


def deal_summary(row, today):
    return {
        **row,
        "close_date": row["actual_close_date"] or row["expected_close_date"],
        "late": row["stage"] not in CLOSED_STAGES
        and row["expected_close_date"] < today,
    }


def list_deals(connection, today, *criteria):
    return [
        deal_summary(row, today)
        for row in rows(
            connection,
            deal_query.where(*criteria).order_by(deals.c.position, deals.c.id),
        )
    ]


def validate_links(connection, values):
    organization_id = values["organization_id"]
    if not connection.scalar(
        select(organizations.c.id).where(organizations.c.id == organization_id)
    ):
        raise field_error("organization_id", "Choose an existing organization.")
    contact_id = values["main_contact_id"]
    if contact_id is not None:
        owner = connection.scalar(
            select(contacts.c.organization_id).where(contacts.c.id == contact_id)
        )
        if owner != organization_id:
            raise field_error(
                "main_contact_id", "Choose a main contact from this organization."
            )


def next_position(connection, stage):
    maximum = connection.scalar(
        select(func.max(deals.c.position)).where(deals.c.stage == stage)
    )
    return 0 if maximum is None else maximum + 1


def set_order(connection, stage, ids):
    # Park positions below zero before assigning final slots to avoid transient uniqueness conflicts.
    connection.execute(
        deals.update()
        .where(deals.c.stage == stage)
        .values(position=-deals.c.position - 1)
    )
    for position, deal_id in enumerate(ids):
        connection.execute(
            deals.update().where(deals.c.id == deal_id).values(position=position)
        )


def stage_ids(connection, stage, excluding=None):
    query = select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position)
    if excluding is not None:
        query = query.where(deals.c.id != excluding)
    return list(connection.scalars(query))


def record_stage(connection, deal_id, before, after, occurred_at=None):
    connection.execute(
        stage_events.insert().values(
            deal_id=deal_id,
            from_stage=before,
            to_stage=after,
            occurred_at=occurred_at or datetime.now(UTC),
        )
    )


def actual_date(stage, supplied, previous, today):
    return (supplied or previous or today) if stage in CLOSED_STAGES else None


def deal_values(draft):
    return {
        **draft.model_dump(exclude={"value", "probability", "actual_close_date"}),
        "value_cents": int(draft.value * 100),
    }


def add_deal(connection, draft: DealInput, *, today=None, occurred_at=None):
    today = today or date.today()
    values = deal_values(draft)
    validate_links(connection, values)
    result = connection.execute(
        deals.insert().values(
            **values,
            probability=draft.probability
            if draft.probability is not None
            else STAGE_PROBABILITIES[draft.stage],
            actual_close_date=actual_date(
                draft.stage, draft.actual_close_date, None, today
            ),
            position=next_position(connection, draft.stage),
        )
    )
    deal_id = result.inserted_primary_key[0]
    record_stage(connection, deal_id, None, draft.stage, occurred_at)
    return deal_id


def change_stage(
    connection,
    current,
    stage,
    today,
    *,
    next_id=None,
    close_date=None,
    occurred_at=None,
):
    deal_id = current["id"]
    old_stage = current["stage"]
    destination = stage_ids(connection, stage, excluding=deal_id)
    if next_id is not None and next_id not in destination:
        raise field_error(
            "next_id", "Choose a different card in the destination stage."
        )
    destination.insert(
        len(destination) if next_id is None else destination.index(next_id), deal_id
    )
    if stage != old_stage:
        connection.execute(
            deals.update()
            .where(deals.c.id == deal_id)
            .values(
                stage=stage,
                probability=STAGE_PROBABILITIES[stage],
                actual_close_date=actual_date(stage, close_date, None, today),
                position=next_position(connection, stage),
            )
        )
        set_order(connection, old_stage, stage_ids(connection, old_stage))
        record_stage(connection, deal_id, old_stage, stage, occurred_at)
    set_order(connection, stage, destination)


def edit_deal(connection, deal_id, draft: DealInput, today):
    current = get_record(connection, deals, deal_id, "Deal")
    values = deal_values(draft)
    validate_links(connection, values)
    if draft.stage != current["stage"]:
        change_stage(
            connection, current, draft.stage, today, close_date=draft.actual_close_date
        )
    else:
        values["probability"] = (
            draft.probability
            if draft.probability is not None
            else current["probability"]
        )
        values["actual_close_date"] = actual_date(
            draft.stage,
            draft.actual_close_date,
            current["actual_close_date"],
            today,
        )
    connection.execute(deals.update().where(deals.c.id == deal_id).values(**values))


def move_deal(connection, deal_id, move: MoveInput, today):
    current = get_record(connection, deals, deal_id, "Deal")
    change_stage(connection, current, move.stage, today, next_id=move.next_id)


def delete_deal(connection, deal_id):
    current = get_record(connection, deals, deal_id, "Deal")
    connection.execute(deals.delete().where(deals.c.id == deal_id))
    stage = current["stage"]
    set_order(connection, stage, stage_ids(connection, stage))
