from datetime import UTC, date, datetime, timedelta
from pathlib import Path

from backend.db import database_path, open_database, write_transaction
from backend.deals import add_deal, change_stage
from backend.inputs import DealInput, Stage
from backend.records import get_record
from backend.reporting import month_start
from backend.schema import (
    activities,
    app_state,
    contacts,
    deals,
    metadata,
    organizations,
)


def insert(connection, table, **values):
    return connection.execute(table.insert().values(**values)).inserted_primary_key[0]


def populate_samples(connection, *, today=None, now=None):
    today = today or date.today()
    now = now or datetime.now(UTC)

    sample_organizations = [
        (
            "Northline Studio",
            "Architecture",
            "northline.example",
            "Design practice working on two new offices.",
        ),
        (
            "Harbor & Field",
            "Retail",
            "harborfield.example",
            "Independent homewares retailer.",
        ),
        (
            "Morrow Coffee",
            "Food and drink",
            "morrow.example",
            "Regional coffee roaster.",
        ),
        (
            "Vale Fitness",
            "Fitness",
            "valefitness.example",
            "Operates three training studios.",
        ),
        ("Aster Health", "Healthcare", "aster.example", "Outpatient care provider."),
        (
            "Linden Works",
            "Manufacturing",
            "linden.example",
            "Makes furniture for hospitality venues.",
        ),
    ]
    org_ids = [
        insert(
            connection,
            organizations,
            name=name,
            industry=industry,
            website=f"https://{domain}",
            notes=notes,
        )
        for name, industry, domain, notes in sample_organizations
    ]

    sample_contacts = [
        ("Maya Chen", "Qualified", "Operations director"),
        ("Owen Ellis", "Lead", "Buyer"),
        ("Nina Patel", "Customer", "Founder"),
        ("Ellis Morgan", "Qualified", "Studio manager"),
        ("Jordan Bell", "Lead", "Facilities lead"),
        ("Samira Brooks", "Customer", "Commercial director"),
    ]
    contact_ids = [
        insert(
            connection,
            contacts,
            name=name,
            organization_id=org_id,
            status=status,
            job_title=title,
            email=f"{name.split()[0].lower()}@{sample_organizations[index][2]}",
            phone=f"+1 415 555 01{index:02}",
        )
        for index, (org_id, (name, status, title)) in enumerate(
            zip(org_ids, sample_contacts)
        )
    ]

    sample_deals: list[tuple[str, int, int, int, tuple[Stage, ...], int]] = [
        ("Summer product photography", 1, 8500, 28, ("New",), 0),
        ("Clinic reception signage", 4, 6800, 45, ("New",), 0),
        ("Studio launch campaign", 3, 12400, 12, ("New", "Qualified"), 0),
        ("New stockist materials", 2, 9800, 34, ("Qualified",), 0),
        (
            "Northline website refresh",
            0,
            24800,
            -8,
            ("New", "Qualified", "Proposal"),
            0,
        ),
        ("Autumn collection launch", 1, 18500, 62, ("New", "Proposal"), 0),
        ("Linden partner catalogue", 5, 18200, 18, ("Qualified", "Proposal"), 0),
        (
            "Aster patient welcome pack",
            4,
            16400,
            -3,
            ("New", "Proposal", "Negotiation"),
            0,
        ),
        (
            "Wholesale brand rollout",
            2,
            22600,
            7,
            ("New", "Qualified", "Proposal", "Negotiation"),
            0,
        ),
        (
            "Roastery packaging",
            2,
            16300,
            -45,
            ("New", "Proposal", "Negotiation", "Won"),
            0,
        ),
        ("Linden dealer guide", 5, 11800, -80, ("New", "Qualified", "Won"), 1),
        ("Northline project portfolio", 0, 28400, -110, ("New", "Proposal", "Won"), 3),
        ("Harbor spring lookbook", 1, 14200, -135, ("New", "Negotiation", "Won"), 4),
        ("Vale signage", 3, 5600, -60, ("New", "Qualified", "Lost"), 1),
        ("Clinic opening campaign", 4, 9800, -125, ("New", "Proposal", "Lost"), 4),
    ]
    deal_ids = []
    for index, (name, owner, value, days, stages, months_ago) in enumerate(
        sample_deals
    ):
        closed = stages[-1] in ("Won", "Lost")
        close_date = month_start(today, months_ago) if closed else None
        age = (today - close_date).days if close_date is not None else index
        event_time = now - timedelta(days=age, hours=2)
        deal_id = add_deal(
            connection,
            DealInput(
                name=name,
                organization_id=org_ids[owner],
                main_contact_id=contact_ids[owner],
                stage=stages[0],
                value=value,
                expected_close_date=today + timedelta(days=days),
            ),
            today=today,
            occurred_at=event_time - timedelta(days=7 * len(stages)),
        )
        deal_ids.append(deal_id)
        for step, stage in enumerate(stages[1:], start=1):
            current = get_record(connection, deals, deal_id, "Deal")
            change_stage(
                connection,
                current,
                stage,
                today,
                close_date=close_date,
                occurred_at=event_time - timedelta(days=7 * (len(stages) - step - 1)),
            )

    sample_activities = [
        (
            "call",
            "Confirm scope and send revised estimate to Maya.",
            None,
            deal_ids[4],
            -6,
            1,
        ),
        (
            "email",
            "Send the proposed launch dates to Ellis.",
            contact_ids[3],
            None,
            -3,
            2,
        ),
        ("note", "Check who will approve the welcome pack.", None, deal_ids[7], -1, 3),
        ("call", "Confirm the catalogue print quantity.", None, deal_ids[6], 0, 4),
        (
            "email",
            "Share the photography schedule with Owen.",
            contact_ids[1],
            None,
            3,
            6,
        ),
        (
            "note",
            "Nina approved the first packaging proofs.",
            None,
            deal_ids[9],
            None,
            7,
        ),
    ]
    for kind, description, contact_id, deal_id, due, age in sample_activities:
        insert(
            connection,
            activities,
            type=kind,
            description=description,
            contact_id=contact_id,
            deal_id=deal_id,
            follow_up_date=today + timedelta(days=due) if due is not None else None,
            occurred_at=now - timedelta(hours=age),
        )


def reset_samples(engine):
    with write_transaction(engine, initialize_schema=True) as connection:
        metadata.create_all(connection)
        for table in reversed(metadata.sorted_tables):
            connection.execute(table.delete())
        populate_samples(connection)
        connection.execute(app_state.insert().values(id=1, seeded=True))


def confirm_reset(path: Path):
    print(
        f"Replace all organizations, contacts, deals, activities, and history in {path} with sample data?"
    )
    try:
        answer = input("Type RESET to confirm: ")
    except EOFError:
        answer = ""
    if answer != "RESET":
        print("Reset cancelled.")
        return False
    engine = open_database(path)
    try:
        reset_samples(engine)
    finally:
        engine.dispose()
    print("Sample data restored.")
    return True


if __name__ == "__main__":
    confirm_reset(database_path())
