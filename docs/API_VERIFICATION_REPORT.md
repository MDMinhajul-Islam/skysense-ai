# API verification report

Base path: `/api/v1`  
Interactive schema: `/docs`

## Contract behavior

- Health returns service status; readiness executes a database query.
- Coordinates are restricted to latitude −90…90 and longitude −180…180.
- Forecast days are 1…16; record ranges are at most 366 days.
- Provider transport/429/5xx failures use bounded retry/backoff and return sanitized 502 responses.
- Unsupported provider ranges return 422 instead of fabricating data.
- Guest operations require a canonical UUID in `X-Guest-ID`; account operations accept a signed bearer JWT.
- Record sort fields use an allowlist.
- Exports preserve provider/data-type metadata and use safe attachment filenames.

## Worldwide provider checks

Successful geocoding and timezone results were observed for Dhaka, New York, São Paulo, Reykjavík, Nairobi, Dubai, Tokyo, Singapore, Sydney, Longyearbyen, US postal code 10001, and ambiguous Springfield. A deliberately nonexistent Unicode query returned an empty result rather than an error.

Seven-day forecasts succeeded for coordinates in Dhaka, New York, São Paulo, Reykjavík, Nairobi, Dubai, Tokyo, Singapore, Sydney, Longyearbyen, and McMurdo. Returned timezones included `Asia/Dhaka`, `America/New_York`, `America/Sao_Paulo`, `Atlantic/Reykjavik`, `Africa/Nairobi`, `Asia/Dubai`, `Asia/Tokyo`, `Asia/Singapore`, `Australia/Sydney`, `Arctic/Longyearbyen`, and `Antarctica/McMurdo`.

## Date-routing checks

| Range | Result | Provenance type |
|---|---|---|
| 2025-01-01…2025-01-03 | 3 days | `historical_reanalysis` |
| 2026-12-03…2026-12-05 | 3 days | `forecast_or_recent` |
| 2026-11-28…2026-12-05 | 8 merged days | `historical_and_forecast` |
| 2026-12-20…2026-12-21 | 2 days | `forecast_or_recent` |
| 2026-12-23…2026-12-24 | 422 | Provider horizon exceeded |

## PostgreSQL and export check

A live temporary Dhaka record was created with Open-Meteo data, persisted across a backend container restart, read back with UTC timestamps, updated, and exported as JSON (2,074 bytes), CSV (299), XML (144), Markdown (244), XLSX (5,197), and PDF (2,065). It was then deleted and returned 404. The test record was not retained.

## Failure and security behavior

- Invalid and out-of-bounds coordinates return 422.
- Cross-owner record access returns 404.
- Missing/invalid guest identity returns 400.
- Bad credentials return 401; duplicate registration returns 409.
- Oversized declared request bodies return 413.
- Production startup rejects weak/default secrets and wildcard CORS.
