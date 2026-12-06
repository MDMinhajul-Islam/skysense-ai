from datetime import date, datetime, timedelta, timezone
from typing import Any

import httpx

from app.core.config import settings
from app.schemas import Location


class WeatherProviderError(RuntimeError):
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
        if settings.open_meteo_api_key:
            params["apikey"] = settings.open_meteo_api_key
        last_error: Exception | None = None
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            for attempt in range(3):
                try:
                    response = await client.get(url, params=params)
                    if response.status_code == 429 or response.status_code >= 500:
                        if attempt < 2:
                            continue
                    response.raise_for_status()
                    payload = response.json()
                    if payload.get("error"):
                        raise WeatherProviderError(payload.get("reason", "Provider request failed"))
                    return payload
                except (httpx.HTTPError, ValueError, WeatherProviderError) as exc:
                    last_error = exc
        raise WeatherProviderError(f"Weather provider unavailable: {last_error}")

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
        if end >= today - timedelta(days=5):
            url = f"{settings.open_meteo_base_url}/v1/forecast"
            data_type = "forecast_or_recent"
        else:
            url = f"{settings.open_meteo_archive_url}/v1/archive"
            data_type = "historical_reanalysis"
        data = await self._get(
            url,
            {
                "latitude": location.latitude, "longitude": location.longitude,
                "start_date": start.isoformat(), "end_date": end.isoformat(),
                "daily": DAILY_FIELDS, "timezone": location.timezone or "auto",
            },
        )
        return self._envelope(data, data_type)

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
        return {
            **data,
            "provenance": {
                "provider": self.name,
                "data_type": data_type,
                "fetched_at": datetime.now(timezone.utc).isoformat(),
                "cached": False,
                "attribution": "Weather data by Open-Meteo.com",
            },
        }


provider = OpenMeteoProvider()

