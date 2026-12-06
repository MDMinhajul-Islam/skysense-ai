import os

os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///./test_skysense.db")
os.environ.setdefault("REDIS_URL", "")

import pytest
from httpx import ASGITransport, AsyncClient

from app.core.database import engine
from app.main import app
from app.models import Base
from app.services.weather import provider


@pytest.fixture(autouse=True)
async def database():
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)
    yield
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.drop_all)
    # asyncpg connections are bound to the current event loop. Dispose the
    # function-scoped pool before pytest-asyncio advances to the next loop.
    await engine.dispose()


@pytest.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as value:
        yield value


@pytest.fixture
def weather_payload():
    return {
        "latitude": 23.81,
        "longitude": 90.41,
        "timezone": "Asia/Dhaka",
        "current": {
            "temperature_2m": 24.0,
            "precipitation": 0.0,
            "wind_speed_10m": 8.0,
            "weather_code": 1,
        },
        "daily": {
            "time": ["2026-01-01", "2026-01-02"],
            "temperature_2m_min": [-7.5, -6.0],
            "temperature_2m_max": [25.0, 26.0],
            "precipitation_sum": [0.0, 1.2],
        },
        "daily_units": {
            "time": "iso8601",
            "temperature_2m_min": "°C",
            "temperature_2m_max": "°C",
            "precipitation_sum": "mm",
        },
        "provenance": {
            "provider": "Open-Meteo",
            "data_type": "historical_reanalysis",
            "fetched_at": "2026-01-03T00:00:00+00:00",
            "cached": False,
            "attribution": "Weather data by Open-Meteo.com",
        },
    }


@pytest.fixture
def fake_provider(monkeypatch, weather_payload):
    async def forecast(*_args, **_kwargs):
        return weather_payload

    async def historical(*_args, **_kwargs):
        return weather_payload

    async def air_quality(*_args, **_kwargs):
        return {**weather_payload, "current": {"us_aqi": 42}}

    async def search_locations(_query, count=8):
        return [
            {"name": "Dhaka", "latitude": 23.81, "longitude": 90.41, "timezone": "Asia/Dhaka"}
        ][:count]

    monkeypatch.setattr(provider, "forecast", forecast)
    monkeypatch.setattr(provider, "historical", historical)
    monkeypatch.setattr(provider, "air_quality", air_quality)
    monkeypatch.setattr(provider, "search_locations", search_locations)
    return provider

