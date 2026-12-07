# AI tool registry

All tools have Pydantic input schemas, a validated `ToolResult` output envelope, a timeout, structured execution status and provenance. Weather values originate from Open-Meteo responses; calculations operate only on retrieved fields.

| Tool | Purpose | Authorization |
|---|---|---|
| `search_locations` | Worldwide search and ambiguity results | Public weather |
| `get_forecast` | Current, hourly and daily forecast | Public weather |
| `get_historical_weather` | Supported historical/recent range | Public weather |
| `get_air_quality` | AQI and pollutant fields | Public weather |
| `compare_locations` | Parallel local-date comparison for 2–5 locations | Public weather |
| `evaluate_activity` | Deterministic suitability and hourly windows | Public weather |
| `calculate_weather_statistics` | Temperature/precipitation statistics | Public weather |
| `generate_chart_dataset` | Chart-ready daily series and units | Public weather |
| `find_favorable_weather_windows` | Ranked hourly activity windows | Public weather |
| `plan_weather_trip` | Weather-only destination/itinerary inputs | Public weather |
| `search_saved_records` | Read authorized records | Owner-scoped read-only |
| `summarize_saved_records` | Minimal authorized record summaries | Owner-scoped read-only |

There is no shell, arbitrary URL, code execution, file access, arbitrary SQL, record mutation or destructive AI tool. Unknown names return `rejected` before execution. Database queries are scoped by validated JWT user ID or canonical guest UUID at execution time.

Location models bound latitude/longitude, normalize Unicode display fields and validate timezone/country-code shapes. Weather tools retain provider, data type, retrieval time, timezone and cache provenance.
