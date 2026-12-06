import asyncio
import hashlib
import json
from datetime import date, datetime, timedelta, timezone
from typing import Any

import httpx

from app.core.config import settings
from app.core.redis_client import cache_get_json, cache_set_json
from app.schemas import Location


class WeatherProviderError(RuntimeError):
    pass


class UnsupportedWeatherRange(WeatherProviderError):
    pass


CURRENT_FIELDS = ",".join(
    [
        "temperature_2m", "relative_humidity_2m", "apparent_temperature", "is_day",
        "precipitation", "weather_code", "cloud_cover", "surface_pressure",
        "wind_speed_10m", "wind_direction_10m", "wind_gusts_10m",
    ]
)
HOURLY_FIELDS = ",".join(
    ["temperature_2m", "relative_humidity_2m", "precipitation_probability", "weather_code", "wind_speed_10m", "visibility", "dew_point_2m"]
)
DAILY_FIELDS = ",".join(
    ["weather_code", "temperature_2m_max", "temperature_2m_min", "sunrise", "sunset", "uv_index_max", "precipitation_sum", "precipitation_probability_max", "wind_speed_10m_max"]
)


class OpenMeteoProvider:
    name = "Open-Meteo"

    def __init__(self) -> None:
        self.timeout = httpx.Timeout(12.0, connect=5.0)

    async def _get(self, url: str, params: dict[str, Any]) -> dict[str, Any]:
        params = dict(params)
        if settings.open_meteo_api_key:
            params["apikey"] = settings.open_meteo_api_key
        cache_material = json.dumps([url, sorted(params.items())], default=str, separators=(",", ":"))
        cache_key = f"skysense:weather:{hashlib.sha256(cache_material.encode()).hexdigest()}"
        cached = await cache_get_json(cache_key)
        if cached is not None:
            return {**cached, "__skysense_cache_hit__": True}
        last_error: str | None = None
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            for attempt in range(3):
                try:
                    response = await client.get(url, params=params)
                except (httpx.TimeoutException, httpx.TransportError):
                    last_error = "network failure"
                else:
                    if response.status_code not in {429} and response.status_code < 500:
                        try:
                            response.raise_for_status()
                        except httpx.HTTPStatusError as exc:
                            raise WeatherProviderError(
                                f"Weather provider rejected the request ({exc.response.status_code})"
                            ) from exc
                        try:
                            payload = response.json()
                        except ValueError:
                            last_error = "invalid JSON response"
                        else:
                            if not isinstance(payload, dict):
                                last_error = "invalid response shape"
                            elif payload.get("error"):
                                reason = str(payload.get("reason", "Provider request failed"))[:200]
                                raise WeatherProviderError(reason)
                            else:
                                if "geocoding" in url:
                                    ttl = settings.geocoding_cache_ttl_seconds
                                elif "archive" in url:
                                    ttl = settings.archive_cache_ttl_seconds
                                else:
                                    ttl = settings.weather_cache_ttl_seconds
                                await cache_set_json(cache_key, payload, ttl)
                                return payload
                    else:
                        last_error = f"HTTP {response.status_code}"
                if attempt < 2:
                    await asyncio.sleep(0.2 * (2**attempt))
        raise WeatherProviderError(
            f"Weather provider is temporarily unavailable ({last_error or 'unknown failure'})"
        )

    async def search_locations(self, query: str, count: int = 8) -> list[Location]:
        query = query.strip()[:120]
        if len(query) < 2:
            return []
        data = await self._get(
            f"{settings.open_meteo_geocoding_url}/v1/search",
            {"name": query, "count": min(count, 10), "language": "en", "format": "json"},
        )
        return [
            Location(
                name=item["name"], latitude=item["latitude"], longitude=item["longitude"],
                country=item.get("country"), country_code=item.get("country_code"),
                admin1=item.get("admin1"), timezone=item.get("timezone", "UTC"),
            )
            for item in data.get("results", [])
        ]

    async def reverse_geocode(self, latitude: float, longitude: float) -> Location:
        # Open-Meteo geocoding has no public reverse endpoint; use a truthful coordinate label.
        return Location(name=f"{latitude:.4f}, {longitude:.4f}", latitude=latitude, longitude=longitude)

    async def forecast(self, latitude: float, longitude: float, days: int = 7) -> dict[str, Any]:
        data = await self._get(
            f"{settings.open_meteo_base_url}/v1/forecast",
            {
                "latitude": latitude, "longitude": longitude, "current": CURRENT_FIELDS,
                "hourly": HOURLY_FIELDS, "daily": DAILY_FIELDS, "forecast_days": min(days, 16),
                "timezone": "auto",
            },
        )
        return self._envelope(data, "forecast")

    async def historical(self, location: Location, start: date, end: date) -> dict[str, Any]:
        today = datetime.now(timezone.utc).date()
        if end > today + timedelta(days=15):
            raise UnsupportedWeatherRange("Daily forecasts are available at most 16 days ahead")
        archive_end = today - timedelta(days=6)
        recent_start = today - timedelta(days=5)
        common = {
            "latitude": location.latitude,
            "longitude": location.longitude,
            "daily": DAILY_FIELDS,
            "timezone": location.timezone or "auto",
        }

        async def fetch(url: str, range_start: date, range_end: date) -> dict[str, Any]:
            return await self._get(
                url,
                {**common, "start_date": range_start.isoformat(), "end_date": range_end.isoformat()},
            )

        if end <= archive_end:
            data = await fetch(f"{settings.open_meteo_archive_url}/v1/archive", start, end)
            return self._envelope(data, "historical_reanalysis")
        if start >= recent_start:
            data = await fetch(f"{settings.open_meteo_base_url}/v1/forecast", start, end)
            return self._envelope(data, "forecast_or_recent")

        archive, recent = await asyncio.gather(
            fetch(f"{settings.open_meteo_archive_url}/v1/archive", start, archive_end),
            fetch(f"{settings.open_meteo_base_url}/v1/forecast", recent_start, end),
        )
        merged = {**archive}
        merged["__skysense_cache_hit__"] = bool(
            archive.pop("__skysense_cache_hit__", False)
            or recent.pop("__skysense_cache_hit__", False)
        )
        merged["daily_units"] = recent.get("daily_units", archive.get("daily_units", {}))
        merged["daily"] = self._merge_daily(archive.get("daily", {}), recent.get("daily", {}))
        return self._envelope(merged, "historical_and_forecast")

    async def air_quality(self, latitude: float, longitude: float) -> dict[str, Any]:
        data = await self._get(
            f"{settings.open_meteo_air_quality_url}/v1/air-quality",
            {
                "latitude": latitude, "longitude": longitude,
                "current": "us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone",
                "timezone": "auto",
            },
        )
        return self._envelope(data, "air_quality_forecast")

    def _envelope(self, data: dict[str, Any], data_type: str) -> dict[str, Any]:
        data = dict(data)
        cached = bool(data.pop("__skysense_cache_hit__", False))
        return {
            **data,
            "provenance": {
                "provider": self.name,
                "data_type": data_type,
                "fetched_at": datetime.now(timezone.utc).isoformat(),
                "cached": cached,
                "attribution": "Weather data by Open-Meteo.com",
            },
        }

    @staticmethod
    def _merge_daily(archive: dict[str, Any], recent: dict[str, Any]) -> dict[str, Any]:
        fields = set(archive) | set(recent)
        return {
            field: [*(archive.get(field) or []), *(recent.get(field) or [])]
            for field in fields
        }


provider = OpenMeteoProvider()

