import csv
import io
import json
from datetime import date, timedelta
from uuid import uuid4
from xml.etree import ElementTree

from openpyxl import load_workbook

from app.services.weather import UnsupportedWeatherRange, WeatherProviderError, provider


def guest_headers() -> dict[str, str]:
    return {"X-Guest-ID": str(uuid4())}


async def test_system_contract_and_security_headers(client):
    health = await client.get("/api/v1/health")
    assert health.status_code == 200
    assert health.headers["x-content-type-options"] == "nosniff"
    assert health.headers["x-frame-options"] == "DENY"
    assert "default-src 'none'" in health.headers["content-security-policy"]

    readiness = await client.get("/api/v1/readiness")
    assert readiness.status_code == 200
    assert readiness.json()["database"] == "connected"


async def test_coordinate_and_query_validation(client):
    assert (await client.get("/api/v1/weather/forecast?latitude=91&longitude=0")).status_code == 422
    assert (await client.get("/api/v1/weather/forecast?latitude=0&longitude=-181")).status_code == 422
    assert (await client.get("/api/v1/weather/forecast?latitude=0&longitude=0&days=17")).status_code == 422
    assert (await client.get("/api/v1/locations/search?q=x")).status_code == 422
    assert (
        await client.get(
            "/api/v1/records?sort=title",
            headers=guest_headers(),
        )
    ).status_code == 422

    invalid_location = {
        "location": {"name": "Dhaka\r\nInjected", "latitude": 23.81, "longitude": 90.41},
        "start_date": "2026-01-01",
        "end_date": "2026-01-02",
    }
    assert (
        await client.post("/api/v1/records", json=invalid_location, headers=guest_headers())
    ).status_code == 422
    invalid_location["location"] = {
        "name": "Dhaka",
        "latitude": 23.81,
        "longitude": 90.41,
        "timezone": "not a timezone",
    }
    assert (
        await client.post("/api/v1/records", json=invalid_location, headers=guest_headers())
    ).status_code == 422


async def test_provider_failures_are_consistent(client, monkeypatch):
    async def unavailable(*_args, **_kwargs):
        raise WeatherProviderError("provider unavailable")

    monkeypatch.setattr(provider, "forecast", unavailable)
    forecast = await client.get("/api/v1/weather/forecast?latitude=1&longitude=1")
    assert forecast.status_code == 502
    assistant = await client.post(
        "/api/v1/assistant",
        json={"question": "Should I walk?", "location": {"name": "Test", "latitude": 1, "longitude": 1}},
    )
    assert assistant.status_code == 502
    activity = await client.get("/api/v1/activities/recommendation?latitude=1&longitude=1")
    assert activity.status_code == 502

    async def unsupported(*_args, **_kwargs):
        raise UnsupportedWeatherRange("outside forecast horizon")

    monkeypatch.setattr(provider, "historical", unsupported)
    response = await client.get(
        "/api/v1/weather/historical?latitude=1&longitude=1&start_date=2026-01-01&end_date=2026-01-02"
    )
    assert response.status_code == 422

async def test_update_provider_failure_is_structured(client, fake_provider, monkeypatch):
    headers = guest_headers()
    created = await client.post(
        "/api/v1/records",
        headers=headers,
        json={
            "location": {"name": "Dhaka", "latitude": 23.81, "longitude": 90.41},
            "start_date": "2026-01-01",
            "end_date": "2026-01-02",
        },
    )

    async def unavailable(*_args, **_kwargs):
        raise WeatherProviderError("provider unavailable")

    monkeypatch.setattr(provider, "historical", unavailable)
    updated = await client.put(
        f"/api/v1/records/{created.json()['id']}",
        headers=headers,
        json={"title": "Must fail cleanly"},
    )
    assert updated.status_code == 502
    assert updated.json()["detail"] == "provider unavailable"


async def test_registration_login_and_owner_profile(client):
    registration = await client.post(
        "/api/v1/auth/register",
        json={"email": "Auditor@Example.com", "password": "correct-horse-battery", "display_name": "Auditor"},
    )
    assert registration.status_code == 201
    token = registration.json()["access_token"]
    profile = await client.get("/api/v1/profile", headers={"Authorization": f"Bearer {token}"})
    assert profile.status_code == 200
    assert profile.json()["email"] == "auditor@example.com"
    assert profile.json()["mode"] == "account"

    duplicate = await client.post(
        "/api/v1/auth/register",
        json={"email": "auditor@example.com", "password": "correct-horse-battery", "display_name": "Auditor"},
    )
    assert duplicate.status_code == 409
    assert (
        await client.post(
            "/api/v1/auth/login",
            json={"email": "auditor@example.com", "password": "wrong-password"},
        )
    ).status_code == 401
    login = await client.post(
        "/api/v1/auth/login",
        json={"email": "auditor@example.com", "password": "correct-horse-battery"},
    )
    assert login.status_code == 200


async def test_complete_guest_crud_and_exports(client, fake_provider, weather_payload):
    headers = guest_headers()
    other_guest = guest_headers()
    start = date.today() - timedelta(days=10)
    payload = {
        "title": "Audit range",
        "location": {
            "name": "東京 São Paulo",
            "country_code": "BD",
            "latitude": 23.81,
            "longitude": 90.41,
            "timezone": "Asia/Dhaka",
        },
        "start_date": start.isoformat(),
        "end_date": (start + timedelta(days=1)).isoformat(),
        "notes": "created by contract test",
    }
    created = await client.post("/api/v1/records", json=payload, headers=headers)
    assert created.status_code == 201
    record_id = created.json()["id"]

    listed = await client.get("/api/v1/records?search=Audit", headers=headers)
    assert listed.status_code == 200
    assert listed.json()["total"] == 1
    assert (await client.get(f"/api/v1/records/{record_id}", headers=other_guest)).status_code == 404

    updated = await client.put(
        f"/api/v1/records/{record_id}",
        json={"title": "Refreshed audit range", "notes": "updated"},
        headers=headers,
    )
    assert updated.status_code == 200
    assert updated.json()["title"] == "Refreshed audit range"

    for export_format, media_type in {
        "json": "application/json",
        "csv": "text/csv",
        "xml": "application/xml",
        "md": "text/markdown",
        "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "pdf": "application/pdf",
    }.items():
        exported = await client.get(
            f"/api/v1/records/{record_id}/export?format={export_format}", headers=headers
        )
        assert exported.status_code == 200
        assert media_type in exported.headers["content-type"]
        disposition = exported.headers["content-disposition"]
        assert ".." not in disposition and "\r" not in disposition and "\n" not in disposition
        assert "filename*=UTF-8''" in disposition
        assert "%E6%9D%B1%E4%BA%AC" in disposition
        if export_format == "json":
            exported_json = json.loads(exported.content)
            assert exported_json["id"] == record_id
            assert exported_json["weather_data"]["daily"]["temperature_2m_min"][0] == -7.5
        elif export_format == "csv":
            row = next(csv.DictReader(io.StringIO(exported.text)))
            assert row["temperature_2m_min"] == "-7.5"
        elif export_format == "xml":
            root = ElementTree.fromstring(exported.content)
            minimum = root.find("./day/measurement[@field='temperature_2m_min']")
            assert minimum is not None and minimum.text == "-7.5"
            assert minimum.attrib["unit"] == "°C"
        elif export_format == "xlsx":
            sheet = load_workbook(io.BytesIO(exported.content)).active
            assert sheet.max_row == 3
            minimum_column = [cell.value for cell in sheet[1]].index("temperature_2m_min") + 1
            assert sheet.cell(row=2, column=minimum_column).value == -7.5
            assert sheet.cell(row=2, column=minimum_column).data_type == "n"
        elif export_format == "pdf":
            assert exported.content.startswith(b"%PDF")
            assert b"-7.5" in exported.content
        elif export_format == "md":
            assert "| 2026-01-01 | -7.5 |" in exported.text

    deleted = await client.delete(f"/api/v1/records/{record_id}", headers=headers)
    assert deleted.status_code == 204
    assert (await client.get(f"/api/v1/records/{record_id}", headers=headers)).status_code == 404


async def test_spreadsheet_exports_neutralize_formulas(client, fake_provider, weather_payload):
    weather_payload["daily"]["temperature_2m_min"][0] = "  =2+2"
    headers = guest_headers()
    created = await client.post(
        "/api/v1/records",
        headers=headers,
        json={
            "location": {"name": "Formula test", "latitude": 1, "longitude": 1},
            "start_date": "2026-01-01",
            "end_date": "2026-01-02",
        },
    )
    record_id = created.json()["id"]
    csv_export = await client.get(f"/api/v1/records/{record_id}/export?format=csv", headers=headers)
    assert "'  =2+2" in csv_export.text
    xlsx_export = await client.get(f"/api/v1/records/{record_id}/export?format=xlsx", headers=headers)
    sheet = load_workbook(io.BytesIO(xlsx_export.content)).active
    assert str(sheet.cell(row=2, column=2).value).startswith("'")


async def test_rate_limit_returns_structured_429(client, monkeypatch):
    import app.main as main_module

    async def exhausted(*_args, **_kwargs):
        return 121, 37

    monkeypatch.setattr(main_module, "consume_rate_limit", exhausted)
    response = await client.get("/api/v1/health")
    assert response.status_code == 429
    assert response.json()["detail"] == "Rate limit exceeded"
    assert response.headers["retry-after"] == "37"


async def test_request_size_limit(client):
    response = await client.post(
        "/api/v1/assistant",
        content=b"{}",
        headers={"Content-Length": "1048577", "Content-Type": "application/json"},
    )
    assert response.status_code == 413
