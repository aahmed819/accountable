from datetime import date

import pytest

from backend.schema import STAGE_PROBABILITIES


def test_organization_crud_trimming_and_stale_url(client):
    response = client.post(
        "/api/organizations", json={"name": "  Landfall  ", "notes": "  Planning  "}
    )
    assert response.status_code == 201
    organization = response.json()
    assert organization["name"] == "Landfall"
    assert organization["notes"] == "Planning"
    path = f"/api/organizations/{organization['id']}"
    assert client.put(path, json={"name": "   "}).json()["fields"]["name"]
    assert client.get(path).json()["name"] == "Landfall"
    assert (
        client.put(path, json={"name": "Landfall Retail"}).json()["name"]
        == "Landfall Retail"
    )
    assert client.delete(path).status_code == 204
    missing = client.get(path)
    assert missing.status_code == 404
    assert missing.json() == {
        "code": "not_found",
        "message": "Organization no longer exists.",
        "fields": {},
    }


@pytest.mark.parametrize("record_id", [0, 2**63 - 1, 2**63])
def test_unavailable_record_ids_return_not_found(client, record_id):
    path = f"/api/organizations/{record_id}"
    for response in [
        client.get(path),
        client.put(path, json={"name": "Update"}),
        client.delete(path),
    ]:
        assert response.status_code == 404
        assert response.json()["code"] == "not_found"


def test_contact_status_and_relationship_error(client, organization):
    draft = {
        "name": " Taylor ",
        "status": "Unknown",
        "organization_id": organization["id"],
    }
    assert client.post("/api/contacts", json=draft).json()["fields"]["status"]
    draft.update(status="Customer", organization_id=9999)
    result = client.post("/api/contacts", json=draft)
    assert result.status_code == 422 and result.json()["code"] == "relationship"
    assert result.json()["fields"]["organization_id"]
    result = client.post("/api/contacts", json={**draft, "organization_id": 2**63})
    assert result.status_code == 422 and result.json()["code"] == "validation"
    assert result.json()["fields"]["organization_id"]
    draft["organization_id"] = organization["id"]
    assert client.post("/api/contacts", json=draft).json()["name"] == "Taylor"


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("value", "1.001"),
        ("value", "-0.01"),
        ("value", "NaN"),
        ("probability", -1),
        ("probability", 101),
        ("probability", 25.5),
        ("probability", True),
        ("stage", "Closed"),
        ("name", "\t  "),
        ("expected_close_date", "bad date"),
        ("organization_id", 2**63),
        ("main_contact_id", 2**63),
    ],
)
def test_deal_field_validation(client, deal_draft, field, value):
    response = client.post("/api/deals", json={**deal_draft, field: value})
    assert response.status_code == 422
    assert field in response.json()["fields"]


@pytest.mark.parametrize(("stage", "default"), STAGE_PROBABILITIES.items())
def test_every_stage_probability_and_date_defaults(client, deal_draft, stage, default):
    deal = client.post("/api/deals", json={**deal_draft, "stage": stage}).json()
    assert (deal["name"], deal["value_cents"], deal["probability"]) == (
        "Sample deal",
        1234,
        default,
    )
    assert deal["actual_close_date"] == (
        date.today().isoformat() if stage in ("Won", "Lost") else None
    )


def test_close_override_and_reopen_preserve_expected_date(client, deal_draft):
    deal = client.post("/api/deals", json={**deal_draft, "probability": 29}).json()
    assert deal["probability"] == 29
    path = f"/api/deals/{deal['id']}"
    won = client.put(
        path,
        json={
            **deal_draft,
            "stage": "Won",
            "probability": 29,
            "actual_close_date": "2025-12-31",
        },
    ).json()
    assert won["probability"] == 100
    assert won["actual_close_date"] == won["close_date"] == "2025-12-31"
    assert won["expected_close_date"] == deal_draft["expected_close_date"]
    edited = client.put(
        path, json={**deal_draft, "stage": "Won", "probability": 99}
    ).json()
    assert edited["probability"] == 99 and edited["actual_close_date"] == "2025-12-31"
    reopened = client.put(
        path,
        json={**deal_draft, "stage": "Qualified", "actual_close_date": "2025-12-31"},
    ).json()
    assert reopened["probability"] == 15
    assert reopened["actual_close_date"] is None
    assert reopened["close_date"] == deal_draft["expected_close_date"]


def test_organization_block_contact_unlink_and_compatible_edits(
    client, organization, deal_draft
):
    origin = organization["id"]
    other = client.post(
        "/api/organizations", json={"name": "Independent test organization"}
    ).json()["id"]
    contact_draft = {"name": "Taylor", "organization_id": origin, "status": "Lead"}
    contact = client.post("/api/contacts", json=contact_draft).json()
    contact_path = f"/api/contacts/{contact['id']}"
    deal_draft["main_contact_id"] = contact["id"]
    incompatible = client.post(
        "/api/deals", json={**deal_draft, "organization_id": other}
    )
    assert (
        incompatible.status_code == 422
        and "main_contact_id" in incompatible.json()["fields"]
    )
    deal = client.post("/api/deals", json=deal_draft).json()
    deal_path = f"/api/deals/{deal['id']}"
    assert client.get(contact_path).json()["deals"][0]["id"] == deal["id"]
    blocked = client.delete(f"/api/organizations/{origin}")
    assert blocked.status_code == 409 and blocked.json()["code"] == "linked_records"
    assert "Reassign or remove" in blocked.json()["message"]
    assert (
        "organization_id"
        in client.put(
            contact_path, json={**contact_draft, "organization_id": other}
        ).json()["fields"]
    )
    assert (
        "main_contact_id"
        in client.put(deal_path, json={**deal_draft, "organization_id": other}).json()[
            "fields"
        ]
    )
    assert client.delete(contact_path).status_code == 204
    assert client.get(deal_path).json()["main_contact_id"] is None
    assert (
        client.put(
            deal_path,
            json={**deal_draft, "organization_id": other, "main_contact_id": None},
        ).status_code
        == 200
    )
    assert client.delete(f"/api/organizations/{other}").status_code == 409
    assert client.delete(deal_path).status_code == 204
    assert client.delete(f"/api/organizations/{other}").status_code == 204
