# API documentation

The FastAPI service exposes interactive schemas at [the live Swagger UI](https://skysense-ai-api.onrender.com/docs) and locally at http://localhost:8000/docs. The OpenAPI document is available at `/openapi.json`. Product endpoints use the `/api/v1` prefix.

## Capabilities

| Area | Representative endpoints |
| --- | --- |
| System | `GET /health`, `GET /readiness` |
| Weather | `GET /locations/search`, `/locations/reverse`, `/weather/current`, `/weather/forecast`, `/weather/historical`, `/weather/air-quality` |
| Records | `POST/GET /records`, `GET/PUT/DELETE /records/{id}`, `POST /records/bulk-delete`, `GET /records/{id}/export` |
| Identity | `POST /auth/register`, `POST /auth/login`, `GET /profile` |
| Intelligence | `POST /assistant`, `GET /activities/recommendation` |
| Agentic AI | `GET /ai/status`, `POST /ai/respond`, `POST /ai/stream`, `DELETE /ai/runs/{request_id}` |
| Conversations | `POST/GET /conversations`, `GET/DELETE /conversations/{id}` |

## Weather examples

```sh
curl "http://localhost:8000/api/v1/locations/search?q=S%C3%A3o%20Paulo"
curl "http://localhost:8000/api/v1/weather/current?latitude=23.8103&longitude=90.4125"
curl "http://localhost:8000/api/v1/weather/forecast?latitude=23.8103&longitude=90.4125&days=7"
curl "http://localhost:8000/api/v1/weather/air-quality?latitude=23.8103&longitude=90.4125"
```

Search is the preferred source for the submitted display name, coordinates, country code, and timezone. The API normalizes labels and validates coordinate, country-code, timezone, and date-range shapes server-side. Open-Meteo does not expose public reverse geocoding, so the API cannot independently prove that a client-supplied label belongs to its coordinates; coordinates remain authoritative and UI records use provider search results.

## Guest and account identity

Guest record and conversation endpoints require a canonical UUID in `X-Guest-ID`. The browser generates and stores one per guest workspace. Account clients use `Authorization: Bearer <JWT>`; when a valid token is present, account ownership takes precedence over a guest header.

```sh
GUEST_ID=11111111-1111-4111-8111-111111111111
curl -H "X-Guest-ID: $GUEST_ID" \
  "http://localhost:8000/api/v1/records?page=1&page_size=20"
```

PowerShell:

```powershell
$headers = @{ 'X-Guest-ID' = '11111111-1111-4111-8111-111111111111' }
Invoke-RestMethod http://localhost:8000/api/v1/records -Headers $headers
```

## Create and export a record

Dates must be within a provider-supported range and span no more than 366 days. This example uses a past fixture date only as request shape documentation; choose a currently supported past date when executing it.

```json
{
  "location": {
    "name": "Reykjavík",
    "latitude": 64.1466,
    "longitude": -21.9426,
    "country": "Iceland",
    "country_code": "IS",
    "timezone": "Atlantic/Reykjavik"
  },
  "start_date": "2026-01-10",
  "end_date": "2026-01-12",
  "title": "Reykjavík review",
  "notes": "Local verification record"
}
```

```sh
curl -X POST "http://localhost:8000/api/v1/records" \
  -H "Content-Type: application/json" \
  -H "X-Guest-ID: 11111111-1111-4111-8111-111111111111" \
  --data @record.json

curl -L -H "X-Guest-ID: 11111111-1111-4111-8111-111111111111" \
  "http://localhost:8000/api/v1/records/RECORD_UUID/export?format=csv" \
  --output weather.csv
```

Supported export values are `json`, `csv`, `xml`, `md`, `xlsx`, and `pdf`. Filenames are Unicode-safe. CSV/XLSX text cells are protected from spreadsheet formula execution while legitimate numeric types and negative readings remain numeric.

## Agent streaming

`POST /ai/stream` uses server-sent events named `accepted`, `tool_started`, `tool_completed`, `structured`, `evidence`, `partial`, `complete`, `error`, and `cancelled`. Conversation retrieval/deletion and run cancellation repeat identity scoping server-side.

`GET /ai/status` reports whether an optional model adapter is configured. The default public deployment reports deterministic mode; do not infer model execution from the existence of provider adapters.

## Errors and limits

- Schema and range validation use structured HTTP 422 responses.
- Missing/invalid guest identity uses HTTP 400; invalid account tokens use HTTP 401.
- Provider availability, invalid upstream payloads, and exhausted retries return sanitized structured 502/503 responses instead of raw exceptions.
- Distributed limits return HTTP 429 when Redis is configured.
- `/readiness` returns 503 if required PostgreSQL or configured Redis connectivity is unavailable.
