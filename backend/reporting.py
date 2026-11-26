from datetime import date

from sqlalchemy import select

from backend.activities import activity_entry, newest_first, stage_entry
from backend.deals import list_deals
from backend.inputs import MAX_SAFE_CENTS
from backend.records import rows
from backend.schema import (
    CLOSED_STAGES,
    STAGES,
    activities,
    contacts,
    deals,
    stage_events,
)


def json_report(value):
    """Keep cents exact when a report total exceeds JavaScript's integer range."""
    if isinstance(value, dict):
        return {
            key: str(item)
            if key.endswith("_cents") and item > MAX_SAFE_CENTS
            else json_report(item)
            for key, item in value.items()
        }
    if isinstance(value, list):
        return [json_report(item) for item in value]
    return value


def sum_totals(totals):
    return {
        "open_count": sum(item["open_count"] for item in totals),
        "open_value_cents": sum(item["open_value_cents"] for item in totals),
        "expected_revenue_cents": sum(
            item["expected_revenue_cents"] for item in totals
        ),
    }


def open_totals(records):
    opened = [deal for deal in records if deal["stage"] not in CLOSED_STAGES]
    return {
        "open_count": len(opened),
        "open_value_cents": sum(deal["value_cents"] for deal in opened),
        "expected_revenue_cents": sum(
            (deal["value_cents"] * deal["probability"] + 50) // 100 for deal in opened
        ),
    }


def pipeline(connection, today):
    grouped = {stage: [] for stage in STAGES}
    for deal in list_deals(connection, today):
        grouped[deal["stage"]].append(deal)
    columns = [
        {"stage": stage, "deals": records, **open_totals(records)}
        for stage, records in grouped.items()
    ]
    return {"columns": columns, **sum_totals(columns)}


def month_start(today, months_ago):
    year, month = divmod(today.year * 12 + today.month - 1 - months_ago, 12)
    return date(year, month + 1, 1)


def monthly_wins(won, today):
    months = {
        month_start(today, offset): {"revenue_cents": 0, "count": 0}
        for offset in range(5, -1, -1)
    }
    for deal in won:
        month = deal["actual_close_date"].replace(day=1)
        if month in months:
            months[month]["revenue_cents"] += deal["value_cents"]
            months[month]["count"] += 1
    return [{"month": month, **values} for month, values in months.items()]


def funnel_values(connection, deal_values):
    values = dict.fromkeys(STAGES[:-1], 0)
    entries = connection.execute(
        select(stage_events.c.deal_id, stage_events.c.to_stage).distinct()
    )
    for deal_id, stage in entries:
        if stage in values:
            values[stage] += deal_values[deal_id]
    return [{"stage": stage, "value_cents": value} for stage, value in values.items()]


owner_activities = select(
    activities,
    contacts.c.name.label("contact_name"),
    deals.c.name.label("deal_name"),
).select_from(
    activities.outerjoin(contacts, activities.c.contact_id == contacts.c.id).outerjoin(
        deals, activities.c.deal_id == deals.c.id
    )
)


def linked_activity(row):
    contact = row["contact_id"] is not None
    return activity_entry(
        {
            **row,
            "owner_kind": "contacts" if contact else "deals",
            "owner_id": row["contact_id"] if contact else row["deal_id"],
            "owner_name": row["contact_name"] if contact else row["deal_name"],
        }
    )


def follow_ups(connection, today):
    query = owner_activities.where(
        activities.c.follow_up_date.is_not(None),
        activities.c.completed_at.is_(None),
    ).order_by(activities.c.follow_up_date, activities.c.id)
    overdue, upcoming = [], []
    for row in rows(connection, query):
        due = row["follow_up_date"]
        entry = {**linked_activity(row), "due_today": due == today}
        if due < today:
            overdue.append(entry)
        else:
            upcoming.append(entry)
    return overdue, upcoming


def recent_activity(connection):
    activity_rows = rows(
        connection,
        owner_activities.order_by(
            activities.c.occurred_at.desc(), activities.c.id.desc()
        ).limit(10),
    )
    stage_rows = rows(
        connection,
        select(
            stage_events,
            deals.c.name.label("owner_name"),
            deals.c.id.label("owner_id"),
        )
        .join(deals)
        .where(stage_events.c.from_stage.is_not(None))
        .order_by(
            stage_events.c.occurred_at.desc(),
            stage_events.c.id.desc(),
        )
        .limit(10),
    )
    events = [linked_activity(row) for row in activity_rows]
    events.extend(stage_entry({**row, "owner_kind": "deals"}) for row in stage_rows)
    return sorted(events, key=newest_first, reverse=True)[:10]


def dashboard(connection, today):
    board = pipeline(connection, today)
    opened = [
        column for column in board["columns"] if column["stage"] not in CLOSED_STAGES
    ]
    records = [deal for column in board["columns"] for deal in column["deals"]]
    overdue, upcoming = follow_ups(connection, today)
    return {
        **sum_totals(opened),
        "today": today,
        "stages": [
            {key: value for key, value in column.items() if key != "deals"}
            for column in opened
        ],
        "late_deals": sorted(
            (deal for deal in records if deal["late"]),
            key=lambda deal: (deal["close_date"], deal["id"]),
        ),
        "overdue": overdue,
        "upcoming": upcoming,
        "recent_activity": recent_activity(connection),
        "months": monthly_wins(
            (deal for deal in records if deal["stage"] == "Won"), today
        ),
        "funnel": funnel_values(
            connection, {deal["id"]: deal["value_cents"] for deal in records}
        ),
    }
