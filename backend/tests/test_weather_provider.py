from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock

import httpx
import pytest
import respx

from app.schemas import Location
from app.services.weather import OpenMeteoProvider, UnsupportedWeatherRange, WeatherProviderError


@respx.mock
async def test_provider_retries_transient_statuses(monkeypatch):
    provider = OpenMeteoProvider()
    sleep = AsyncMock()
    monkeypatch.setattr("app.services.weather.asyncio.sleep", sleep)
    route = respx.get("https://example.test/weather").mock(
        side_effect=[
            httpx.Response(500),
            httpx.Response(429),
            httpx.Response(200, json={"current": {"temperature_2m": 20}}),
        ]
    )
    result = await provider._get("https://example.test/weather", {"latitude": 1})
    assert result["current"]["temperature_2m"] == 20
    assert route.call_count == 3
    assert sleep.await_count == 2


@respx.mock
async def test_provider_does_not_retry_non_retryable_4xx(monkeypatch):
    provider = OpenMeteoProvider()
    sleep = AsyncMock()
    monkeypatch.setattr("app.services.weather.asyncio.sleep", sleep)
    route = respx.get("https://example.test/weather").mock(return_value=httpx.Response(403))
    with pytest.raises(WeatherProviderError, match="rejected.*403"):
        await provider._get("https://example.test/weather", {})
    assert route.call_count == 1
    sleep.assert_not_awaited()


@respx.mock
async def test_provider_retries_invalid_json(monkeypatch):
    provider = OpenMeteoProvider()
    monkeypatch.setattr("app.services.weather.asyncio.sleep", AsyncMock())
    route = respx.get("https://example.test/weather").mock(
        return_value=httpx.Response(200, content=b"not-json")
    )
    with pytest.raises(WeatherProviderError, match="invalid JSON"):
        await provider._get("https://example.test/weather", {})
    assert route.call_count == 3


async def test_historical_range_is_split_and_merged(monkeypatch):
    provider = OpenMeteoProvider()
    today = datetime.now(timezone.utc).date()
    location = Location(name="Boundary", latitude=0, longitude=0, timezone="UTC")
    calls = []

    async def fake_get(url, params):
        calls.append((url, params))
        if "archive" in url:
            return {
                "timezone": "UTC",
                "daily": {"time": ["archive-day"], "temperature_2m_max": [10]},
                "daily_units": {"temperature_2m_max": "°C"},
            }
        return {
            "timezone": "UTC",
            "daily": {"time": ["recent-day"], "temperature_2m_max": [20]},
            "daily_units": {"temperature_2m_max": "°C"},
        }

    monkeypatch.setattr(provider, "_get", fake_get)
    result = await provider.historical(location, today - timedelta(days=10), today)
    assert len(calls) == 2
    assert result["daily"]["time"] == ["archive-day", "recent-day"]
    assert result["daily"]["temperature_2m_max"] == [10, 20]
    assert result["provenance"]["data_type"] == "historical_and_forecast"


async def test_forecast_uses_cached_provider_payload(monkeypatch):
    provider = OpenMeteoProvider()
    cached_payload = {
        "timezone": "Asia/Tokyo",
        "current": {"temperature_2m": -2.5},
        "daily": {"time": ["2026-01-01"], "temperature_2m_min": [-7.5]},
        "daily_units": {"temperature_2m_min": "°C"},
    }

    async def cache_hit(_key):
        return cached_payload

    async def unexpected_write(*_args, **_kwargs):
        raise AssertionError("cache hit must not be written again")

    monkeypatch.setattr("app.services.weather.cache_get_json", cache_hit)
    monkeypatch.setattr("app.services.weather.cache_set_json", unexpected_write)
    result = await provider.forecast(35.68, 139.69, days=1)
    assert result["current"]["temperature_2m"] == -2.5
    assert result["provenance"]["cached"] is True


async def test_historical_rejects_unsupported_future_range():
    provider = OpenMeteoProvider()
    today = datetime.now(timezone.utc).date()
    location = Location(name="Future", latitude=0, longitude=0)
    with pytest.raises(UnsupportedWeatherRange, match="16 days"):
        await provider.historical(location, today, today + timedelta(days=16))


@respx.mock
async def test_search_preserves_international_names_and_duplicates():
    provider = OpenMeteoProvider()
    respx.get("https://geocoding-api.open-meteo.com/v1/search").mock(
        return_value=httpx.Response(
            200,
            json={
                "results": [
                    {"name": "São Paulo", "latitude": -23.55, "longitude": -46.63, "country": "Brazil", "timezone": "America/Sao_Paulo"},
                    {"name": "São Paulo", "latitude": 39.54, "longitude": -8.0, "country": "Portugal", "timezone": "Europe/Lisbon"},
                ]
            },
        )
    )
    results = await provider.search_locations("São Paulo")
    assert [item.country for item in results] == ["Brazil", "Portugal"]
    assert all(item.name == "São Paulo" for item in results)
