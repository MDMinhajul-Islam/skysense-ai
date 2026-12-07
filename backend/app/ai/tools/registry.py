import asyncio
import json
import time
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from datetime import date
from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.schemas import ToolExecution
from app.models import WeatherRecord
from app.schemas import Location, RecordRead
from app.services.recommendations import activity_score, activity_windows
from app.services.weather import provider


class ToolResult(BaseModel):
    tool: str
    data: dict[str, Any]
    provenance: dict[str, Any] = Field(default_factory=dict)


class SearchInput(BaseModel):
    query: str = Field(min_length=2, max_length=120)
    count: int = Field(default=8, ge=1, le=10)


class ForecastInput(BaseModel):
    location: Location
    days: int = Field(default=7, ge=1, le=16)


class HistoricalInput(BaseModel):
    location: Location
    start_date: date
    end_date: date


class AirQualityInput(BaseModel):
    location: Location


class CompareInput(BaseModel):
    locations: list[Location] = Field(min_length=2, max_length=5)
    days: int = Field(default=3, ge=1, le=16)


class ActivityInput(BaseModel):
    location: Location
    activity: str = Field(default="walking", min_length=2, max_length=40)


class RecordsInput(BaseModel):
    query: str | None = Field(default=None, max_length=100)
    limit: int = Field(default=10, ge=1, le=25)


class AnalyticsInput(BaseModel):
    location: Location
    days: int = Field(default=7, ge=1, le=16)


class TravelInput(BaseModel):
    locations: list[Location] = Field(min_length=1, max_length=5)
    days: int = Field(default=7, ge=1, le=16)
    activities: list[str] = Field(default_factory=list, max_length=10)


@dataclass(slots=True)
class ToolContext:
    db: AsyncSession
    owner: tuple[UUID | None, str | None]


@dataclass(slots=True)
class ToolDefinition:
    name: str
    description: str
    input_model: type[BaseModel]
    handler: Callable[[BaseModel, ToolContext], Awaitable[ToolResult]]
    authorization: str = "weather_public"

    def llm_schema(self) -> dict[str, Any]:
        return {"type": "function", "function": {"name": self.name, "description": self.description, "parameters": self.input_model.model_json_schema()}}


class ToolRegistry:
    def __init__(self) -> None:
        self.tools: dict[str, ToolDefinition] = {}
        self._register_defaults()

    def register(self, definition: ToolDefinition) -> None:
        if definition.name in self.tools:
            raise ValueError(f"Duplicate tool: {definition.name}")
        self.tools[definition.name] = definition

    def llm_schemas(self) -> list[dict[str, Any]]:
        return [tool.llm_schema() for tool in self.tools.values()]

    async def execute(self, name: str, arguments: dict[str, Any], context: ToolContext, timeout: float = 15) -> tuple[ToolResult | None, ToolExecution]:
        started = time.perf_counter()
        definition = self.tools.get(name)
        if not definition:
            return None, ToolExecution(name=name, status="rejected", duration_ms=0, error="Tool is not allowlisted")
        try:
            validated = definition.input_model.model_validate(arguments)
            result = await asyncio.wait_for(definition.handler(validated, context), timeout=timeout)
            result = ToolResult.model_validate(result)
            return result, ToolExecution(name=name, status="completed", duration_ms=int((time.perf_counter() - started) * 1000))
        except Exception as exc:
            return None, ToolExecution(name=name, status="failed", duration_ms=int((time.perf_counter() - started) * 1000), error=str(exc)[:200])

    def _register_defaults(self) -> None:
        async def search(value: SearchInput, _context: ToolContext) -> ToolResult:
            locations = await provider.search_locations(value.query, value.count)
            return ToolResult(tool="search_locations", data={"locations": [item.model_dump(mode="json") for item in locations]}, provenance={"provider": provider.name})

        async def forecast(value: ForecastInput, _context: ToolContext) -> ToolResult:
            weather = await provider.forecast(value.location.latitude, value.location.longitude, value.days)
            return ToolResult(tool="get_forecast", data={"location": value.location.model_dump(mode="json"), "weather": weather}, provenance=weather.get("provenance", {}))

        async def historical(value: HistoricalInput, _context: ToolContext) -> ToolResult:
            weather = await provider.historical(value.location, value.start_date, value.end_date)
            return ToolResult(tool="get_historical_weather", data={"location": value.location.model_dump(mode="json"), "weather": weather}, provenance=weather.get("provenance", {}))

        async def air(value: AirQualityInput, _context: ToolContext) -> ToolResult:
            weather = await provider.air_quality(value.location.latitude, value.location.longitude)
            return ToolResult(tool="get_air_quality", data={"location": value.location.model_dump(mode="json"), "weather": weather}, provenance=weather.get("provenance", {}))

        async def compare(value: CompareInput, _context: ToolContext) -> ToolResult:
            responses = await asyncio.gather(
                *(provider.forecast(item.latitude, item.longitude, value.days) for item in value.locations),
                return_exceptions=True,
            )
            items = []
            for location, response in zip(value.locations, responses, strict=True):
                if isinstance(response, Exception):
                    items.append({"location": location.model_dump(mode="json"), "error": str(response)[:160]})
                else:
                    items.append({"location": location.model_dump(mode="json"), "weather": response})
            if not any("weather" in item for item in items):
                raise RuntimeError("No comparison location returned weather data")
            return ToolResult(tool="compare_locations", data={"days": value.days, "items": items}, provenance={"provider": provider.name})

        async def activity(value: ActivityInput, _context: ToolContext) -> ToolResult:
            weather, air_quality = await asyncio.gather(
                provider.forecast(value.location.latitude, value.location.longitude, 2),
                provider.air_quality(value.location.latitude, value.location.longitude),
                return_exceptions=True,
            )
            if isinstance(weather, Exception):
                raise weather
            current = dict(weather.get("current") or {})
            daily = weather.get("daily") or {}
            current["uv_index"] = (daily.get("uv_index_max") or [None])[0]
            current["precipitation_probability"] = (daily.get("precipitation_probability_max") or [None])[0]
            if not isinstance(air_quality, Exception):
                current["us_aqi"] = (air_quality.get("current") or {}).get("us_aqi")
            score = activity_score(current, value.activity)
            score["suggested_time_windows"] = activity_windows(weather, value.activity)
            return ToolResult(tool="evaluate_activity", data={"location": value.location.model_dump(mode="json"), "score": score, "weather": weather}, provenance=weather.get("provenance", {}))

        async def records(value: RecordsInput, context: ToolContext) -> ToolResult:
            user_id, guest_id = context.owner
            query = select(WeatherRecord)
            query = query.where(WeatherRecord.user_id == user_id) if user_id else query.where(WeatherRecord.guest_id == guest_id)
            if value.query:
                pattern = f"%{value.query}%"
                query = query.where(or_(WeatherRecord.title.ilike(pattern), WeatherRecord.location_name.ilike(pattern)))
            rows = list((await context.db.scalars(query.order_by(WeatherRecord.updated_at.desc()).limit(value.limit))).all())
            return ToolResult(tool="search_saved_records", data={"records": [RecordRead.model_validate(row).model_dump(mode="json") for row in rows]}, provenance={"source": "authorized PostgreSQL records"})

        async def statistics(value: AnalyticsInput, _context: ToolContext) -> ToolResult:
            weather = await provider.forecast(value.location.latitude, value.location.longitude, value.days)
            daily = weather.get("daily") or {}
            minimums = _numbers(daily.get("temperature_2m_min"))
            maximums = _numbers(daily.get("temperature_2m_max"))
            rain = _numbers(daily.get("precipitation_sum"))
            data = {
                "location": value.location.model_dump(mode="json"),
                "period": daily.get("time", []),
                "temperature_min": min(minimums) if minimums else None,
                "temperature_max": max(maximums) if maximums else None,
                "temperature_mean": round(sum(minimums + maximums) / len(minimums + maximums), 2) if minimums or maximums else None,
                "precipitation_total": round(sum(rain), 2) if rain else None,
                "units": weather.get("daily_units", {}),
                "weather": weather,
            }
            return ToolResult(tool="calculate_weather_statistics", data=data, provenance=weather.get("provenance", {}))

        async def chart(value: AnalyticsInput, _context: ToolContext) -> ToolResult:
            weather = await provider.forecast(value.location.latitude, value.location.longitude, value.days)
            daily = weather.get("daily") or {}
            fields = ["temperature_2m_min", "temperature_2m_max", "precipitation_sum", "precipitation_probability_max", "wind_speed_10m_max"]
            return ToolResult(tool="generate_chart_dataset", data={"location": value.location.model_dump(mode="json"), "x": daily.get("time", []), "series": {field: daily.get(field, []) for field in fields}, "units": weather.get("daily_units", {}), "weather": weather}, provenance=weather.get("provenance", {}))

        async def windows(value: ActivityInput, _context: ToolContext) -> ToolResult:
            weather = await provider.forecast(value.location.latitude, value.location.longitude, 3)
            return ToolResult(tool="find_favorable_weather_windows", data={"location": value.location.model_dump(mode="json"), "activity": value.activity, "windows": activity_windows(weather, value.activity), "weather": weather}, provenance=weather.get("provenance", {}))

        async def travel(value: TravelInput, _context: ToolContext) -> ToolResult:
            responses = await asyncio.gather(*(provider.forecast(item.latitude, item.longitude, value.days) for item in value.locations), return_exceptions=True)
            destinations = []
            for location, weather in zip(value.locations, responses, strict=True):
                if isinstance(weather, Exception):
                    destinations.append({"location": location.model_dump(mode="json"), "error": str(weather)[:160]})
                    continue
                daily = weather.get("daily") or {}
                destinations.append({"location": location.model_dump(mode="json"), "dates": daily.get("time", []), "temperature_min": daily.get("temperature_2m_min", []), "temperature_max": daily.get("temperature_2m_max", []), "rain_probability": daily.get("precipitation_probability_max", []), "weather": weather})
            return ToolResult(tool="plan_weather_trip", data={"destinations": destinations, "activities": value.activities}, provenance={"provider": provider.name})

        async def summarize_records(value: RecordsInput, context: ToolContext) -> ToolResult:
            records_result = await records(value, context)
            records_data = records_result.data["records"]
            summary = [{"id": item["id"], "title": item["title"], "location": item["location_name"], "period": [item["start_date"], item["end_date"]], "provider": item["provider"], "data_type": item["data_type"]} for item in records_data]
            return ToolResult(tool="summarize_saved_records", data={"records": summary, "count": len(summary)}, provenance=records_result.provenance)

        definitions = [
            ToolDefinition("search_locations", "Search and disambiguate worldwide locations.", SearchInput, search),
            ToolDefinition("get_forecast", "Retrieve current, hourly and daily forecast data for one validated location.", ForecastInput, forecast),
            ToolDefinition("get_historical_weather", "Retrieve provider-supported historical or recent weather for a validated date range.", HistoricalInput, historical),
            ToolDefinition("get_air_quality", "Retrieve available AQI and pollutant measurements.", AirQualityInput, air),
            ToolDefinition("compare_locations", "Retrieve equivalent forecast days for two to five locations in their local timezones.", CompareInput, compare),
            ToolDefinition("evaluate_activity", "Calculate deterministic activity suitability from weather and available air-quality factors.", ActivityInput, activity),
            ToolDefinition("search_saved_records", "Read only the requesting account or guest's authorized saved weather records.", RecordsInput, records, "owner_scoped_read_only"),
            ToolDefinition("calculate_weather_statistics", "Calculate deterministic temperature and precipitation statistics from provider forecast fields.", AnalyticsInput, statistics),
            ToolDefinition("generate_chart_dataset", "Create chart-ready daily weather series without inventing missing measurements.", AnalyticsInput, chart),
            ToolDefinition("find_favorable_weather_windows", "Rank available hourly forecast windows with an activity-specific deterministic profile.", ActivityInput, windows),
            ToolDefinition("plan_weather_trip", "Retrieve weather-only destination and itinerary inputs for one to five destinations; never returns transport, hotel or price data.", TravelInput, travel),
            ToolDefinition("summarize_saved_records", "Summarize only the requesting identity's authorized saved records without arbitrary SQL.", RecordsInput, summarize_records, "owner_scoped_read_only"),
        ]
        for definition in definitions:
            self.register(definition)


def deduplication_key(name: str, arguments: dict[str, Any]) -> str:
    return f"{name}:{json.dumps(arguments, sort_keys=True, default=str, separators=(',', ':'))}"


def _numbers(values: Any) -> list[float]:
    return [float(value) for value in values or [] if isinstance(value, int | float)]
