from datetime import date, timedelta

from app.schemas import RecordCreate
from app.services.recommendations import activity_score


async def test_health(client):
    response = await client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

def test_date_range_rejected():
    today = date.today()
    try:
        RecordCreate(location={"name": "Dhaka", "latitude": 23.81, "longitude": 90.41}, start_date=today, end_date=today - timedelta(days=1))
    except ValueError as exc:
        assert "start_date" in str(exc)
    else:
        raise AssertionError("Invalid date range was accepted")

def test_activity_score_is_bounded():
    result = activity_score({"temperature_2m": 45, "precipitation": 5, "wind_speed_10m": 70})
    assert 0 <= result["score"] <= 100
    assert result["rating"] == "poor"

async def test_guest_records_require_guest_id(client):
    response = await client.get("/api/v1/records")
    assert response.status_code == 400

    response = await client.get("/api/v1/records", headers={"X-Guest-ID": "guessable"})
    assert response.status_code == 400

