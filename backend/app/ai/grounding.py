import re
from typing import Any

from app.ai.schemas import Evidence
from app.schemas import Location

MEASUREMENT_FIELDS = {
    "temperature_2m",
    "apparent_temperature",
    "relative_humidity_2m",
    "precipitation",
    "wind_speed_10m",
    "visibility",
    "temperature_2m_min",
    "temperature_2m_max",
    "precipitation_sum",
    "precipitation_probability_max",
    "wind_speed_10m_max",
    "uv_index_max",
    "us_aqi",
    "pm10",
    "pm2_5",
}


def evidence_from_weather(location: Location, weather: dict[str, Any], prefix: str) -> list[Evidence]:
    provenance = weather.get("provenance") or {}
    retrieved = str(provenance.get("fetched_at", ""))
    provider = str(provenance.get("provider", "unknown"))
    data_type = str(provenance.get("data_type", "unknown"))
    cached = bool(provenance.get("cached", False))
    result: list[Evidence] = []
    current = weather.get("current") or {}
    current_units = weather.get("current_units") or {}
    timestamp = str(current.get("time", "")) or None
    for field, value in current.items():
        if field in MEASUREMENT_FIELDS and isinstance(value, str | int | float):
            result.append(Evidence(id=f"{prefix}-current-{field}", location=location.name, latitude=location.latitude, longitude=location.longitude, provider=provider, timestamp=timestamp, retrieved_at=retrieved, measurement=field, value=value, unit=str(current_units.get(field, "")), data_type=data_type, cached=cached))
    daily = weather.get("daily") or {}
    units = weather.get("daily_units") or {}
    times = daily.get("time") or []
    for field in MEASUREMENT_FIELDS:
        values = daily.get(field)
        if not isinstance(values, list):
            continue
        for index, value in enumerate(values[:16]):
            if isinstance(value, str | int | float):
                result.append(Evidence(id=f"{prefix}-daily-{field}-{index}", location=location.name, latitude=location.latitude, longitude=location.longitude, provider=provider, timestamp=str(times[index]) if index < len(times) else None, retrieved_at=retrieved, measurement=field, value=value, unit=str(units.get(field, "")), data_type=data_type, cached=cached))
    return result[:120]


def validate_numeric_claims(text: str, evidence: list[Evidence]) -> bool:
    """Reject unsupported measurement-like numbers while allowing dates and simple counts."""
    allowed = {round(float(item.value), 2) for item in evidence if isinstance(item.value, int | float)}
    for match in re.finditer(r"(?<![\w-])-?\d+(?:\.\d+)?", text):
        token = match.group(0)
        end = text[match.end() : match.end() + 5].lower()
        value = float(token)
        if any(abs(value - item) < 0.011 for item in allowed):
            continue
        measurement_like = any(unit in end for unit in ("°", "%", "km", "mph", "aqi", "mm", "m/s"))
        if measurement_like:
            return False
        if value.is_integer() and (0 <= value <= 31 or 1900 <= value <= 2200):
            continue
    return True
