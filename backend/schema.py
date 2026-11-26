from datetime import UTC

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    UniqueConstraint,
    column,
    func,
)
from sqlalchemy.types import TypeDecorator

STAGE_PROBABILITIES = {
    "New": 5,
    "Qualified": 15,
    "Proposal": 35,
    "Negotiation": 75,
    "Won": 100,
    "Lost": 0,
}
STAGES = tuple(STAGE_PROBABILITIES)
CLOSED_STAGES = ("Won", "Lost")
CONTACT_STATUSES = ("Lead", "Qualified", "Customer")
ACTIVITY_TYPES = ("note", "call", "email")
MAX_RECORD_ID = 2**63 - 1

metadata = MetaData()


class UTCDateTime(TypeDecorator):
    impl = DateTime
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is not None:
            return value.astimezone(UTC).replace(tzinfo=None)
        return None

    def process_result_value(self, value, dialect):
        if value is not None:
            return value.replace(tzinfo=UTC)
        return None


def stage_enum(name):
    return Enum(*STAGES, name=name, create_constraint=True)


def nonblank(field):
    return CheckConstraint(func.length(func.trim(column(field))) > 0)


organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", String),
    nonblank("name"),
    sqlite_autoincrement=True,
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column(
        "organization_id",
        ForeignKey("organizations.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    ),
    Column(
        "status",
        Enum(*CONTACT_STATUSES, name="contact_status", create_constraint=True),
        nullable=False,
    ),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    nonblank("name"),
    sqlite_autoincrement=True,
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column(
        "organization_id",
        ForeignKey("organizations.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    ),
    Column(
        "main_contact_id", ForeignKey("contacts.id", ondelete="SET NULL"), index=True
    ),
    Column("stage", stage_enum("deal_stage"), nullable=False),
    Column("value_cents", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("expected_close_date", Date, nullable=False),
    Column("actual_close_date", Date),
    Column("position", Integer, nullable=False),
    UniqueConstraint("stage", "position"),
    nonblank("name"),
    CheckConstraint(column("value_cents") >= 0),
    CheckConstraint(column("probability").between(0, 100)),
    CheckConstraint(
        column("stage").in_(CLOSED_STAGES) == column("actual_close_date").is_not(None)
    ),
    sqlite_autoincrement=True,
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column(
        "type",
        Enum(*ACTIVITY_TYPES, name="activity_type", create_constraint=True),
        nullable=False,
    ),
    Column("description", String, nullable=False),
    Column("occurred_at", UTCDateTime(), nullable=False),
    Column("contact_id", ForeignKey("contacts.id", ondelete="CASCADE"), index=True),
    Column("deal_id", ForeignKey("deals.id", ondelete="CASCADE"), index=True),
    Column("follow_up_date", Date),
    Column("completed_at", UTCDateTime()),
    nonblank("description"),
    CheckConstraint(column("contact_id").is_(None) != column("deal_id").is_(None)),
    CheckConstraint(
        column("follow_up_date").is_not(None) | column("completed_at").is_(None)
    ),
    sqlite_autoincrement=True,
)

stage_events = Table(
    "stage_events",
    metadata,
    Column("id", Integer, primary_key=True),
    Column(
        "deal_id",
        ForeignKey("deals.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    ),
    Column("from_stage", stage_enum("from_stage")),
    Column("to_stage", stage_enum("to_stage"), nullable=False),
    Column("occurred_at", UTCDateTime(), nullable=False),
    sqlite_autoincrement=True,
)

app_state = Table(
    "app_state",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("seeded", Boolean, nullable=False),
)
