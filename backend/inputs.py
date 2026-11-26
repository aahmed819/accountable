from datetime import UTC, date, datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import (
    AfterValidator,
    AwareDatetime,
    BaseModel,
    Field,
    StringConstraints,
    model_validator,
)
from pydantic_core import PydanticCustomError

from backend.schema import MAX_RECORD_ID

Stage = Literal["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
ContactStatus = Literal["Lead", "Qualified", "Customer"]
ActivityType = Literal["note", "call", "email"]
RequiredText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
OptionalText = Annotated[str, StringConstraints(strip_whitespace=True)] | None
RecordId = Annotated[int, Field(strict=True, gt=0, le=MAX_RECORD_ID)]
MAX_SAFE_CENTS = 2**53 - 1
Money = Annotated[
    Decimal, Field(ge=0, decimal_places=2, le=Decimal(MAX_SAFE_CENTS) / 100)
]
Probability = Annotated[int, Field(strict=True, ge=0, le=100)]
EventTime = Annotated[
    AwareDatetime, AfterValidator(lambda value: value.astimezone(UTC))
]


class OrganizationInput(BaseModel):
    name: RequiredText
    website: OptionalText = None
    industry: OptionalText = None
    notes: OptionalText = None


class ContactInput(BaseModel):
    name: RequiredText
    organization_id: RecordId
    status: ContactStatus
    email: OptionalText = None
    phone: OptionalText = None
    job_title: OptionalText = None


class DealInput(BaseModel):
    name: RequiredText
    organization_id: RecordId
    main_contact_id: RecordId | None = None
    stage: Stage
    value: Money
    probability: Probability | None = None
    expected_close_date: date
    actual_close_date: date | None = None


class MoveInput(BaseModel):
    stage: Stage
    next_id: RecordId | None = None


class ActivityInput(BaseModel):
    type: ActivityType
    description: RequiredText
    occurred_at: EventTime
    follow_up_date: date | None = None


class NewActivityInput(ActivityInput):
    occurred_at: EventTime = Field(default_factory=lambda: datetime.now(UTC))
    contact_id: RecordId | None = None
    deal_id: RecordId | None = None

    @model_validator(mode="after")
    def validate_owner(self):
        if (self.contact_id is None) == (self.deal_id is None):
            raise PydanticCustomError(
                "activity_owner", "Choose exactly one activity owner."
            )
        return self


class CompletionInput(BaseModel):
    completed: bool
