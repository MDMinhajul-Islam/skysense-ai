# Environment reference

Start from the safe root [.env.example](../.env.example). Values shown there are local examples, not production secrets. The backend reads the root `.env`; manual Next.js development uses `frontend/.env.local`.

## Core API and infrastructure

| Variable | Required | Secret | Consumer | Purpose |
| --- | --- | --- | --- | --- |
| `ENVIRONMENT` | Yes | No | API | `development`, `test`, or `production`; production enables stricter validation. |
| `DATABASE_URL` | Yes | Yes in cloud | API/Alembic | SQLAlchemy async URL. Compose uses PostgreSQL; manual development may use SQLite. |
| `REDIS_URL` | Production recommended | Yes in cloud | API | Redis/Valkey cache and distributed limits; blank enables the development in-process fallback. |
| `SECRET_KEY` | Yes | Yes | API | JWT signing secret; production requires a unique value of at least 32 characters. |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | No | No | API | JWT lifetime; default `1440`. |
| `CORS_ORIGINS` | Yes | No | API | JSON array or comma-separated exact browser origins; wildcard is rejected in production. |

## Weather providers

| Variable | Required | Secret | Consumer | Purpose |
| --- | --- | --- | --- | --- |
| `OPEN_METEO_BASE_URL` | Yes | No | API | Forecast endpoint base URL. |
| `OPEN_METEO_GEOCODING_URL` | Yes | No | API | Geocoding endpoint base URL. |
| `OPEN_METEO_AIR_QUALITY_URL` | Yes | No | API | Air-quality endpoint base URL. |
| `OPEN_METEO_ARCHIVE_URL` | Yes | No | API | Historical archive endpoint base URL. |
| `OPEN_METEO_API_KEY` | No | Yes | API | Customer credential when using a licensed endpoint. |
| `OPEN_METEO_COMMERCIAL` | No | No | API | Declares licensed/commercial configuration; `false` for assessment use. |

## Optional model gateway

| Variable | Required | Secret | Purpose |
| --- | --- | --- | --- |
| `LLM_PROVIDER` | No | No | `disabled` (default), `openai`, `groq`, `gemini`, `openai-compatible`, or supported local adapter. |
| `LLM_API_KEY` | When a hosted provider is enabled | Yes | Primary provider credential. |
| `LLM_MODEL` | When provider is enabled | No | Current tool-capable model identifier. |
| `LLM_BASE_URL` | Provider dependent | Usually no | Explicit primary endpoint; required for compatible/local gateways. |
| `LLM_FALLBACK_PROVIDER` | No | No | Explicit fallback provider; never inferred. |
| `LLM_FALLBACK_API_KEY` | If hosted fallback is enabled | Yes | Fallback credential. |
| `LLM_FALLBACK_MODEL` | If fallback is enabled | No | Fallback model identifier. |
| `LLM_FALLBACK_BASE_URL` | Provider dependent | Usually no | Fallback endpoint. |
| `LLM_TIMEOUT_SECONDS` | No | No | Provider timeout, default `25`. |
| `LLM_MAX_RETRIES` | No | No | Provider retry count, default `1`. |
| `LLM_INPUT_TOKEN_BUDGET` | No | No | Maximum planned input tokens, default `6000`. |
| `LLM_OUTPUT_TOKEN_BUDGET` | No | No | Maximum planned output tokens, default `1200`. |
| `LLM_INPUT_COST_PER_MILLION` | No | No | Optional operator-supplied cost estimate. |
| `LLM_OUTPUT_COST_PER_MILLION` | No | No | Optional operator-supplied cost estimate. |

The deterministic agent remains fully functional with `LLM_PROVIDER=disabled`; no paid account is required.

## Agent, cache, and rate controls

| Variable | Default | Purpose |
| --- | --- | --- |
| `AI_MAX_TOOL_CALLS` | `8` | Maximum tool calls in one agent run. |
| `AI_MAX_ITERATIONS` | `3` | Maximum orchestration iterations. |
| `AI_EXECUTION_TIMEOUT_SECONDS` | `45` | Overall agent deadline. |
| `AI_CONCURRENT_REQUESTS` | `4` | Per-process concurrent agent cap. |
| `AI_RETENTION_DAYS` | `30` | Conversation/run retention target. |
| `AI_RATE_LIMIT_REQUESTS` | `30` | Agent-specific requests per window. |
| `MAX_REQUEST_BYTES` | `1048576` | Request body ceiling. |
| `WEATHER_CACHE_TTL_SECONDS` | `300` | Current/forecast cache lifetime. |
| `ARCHIVE_CACHE_TTL_SECONDS` | `21600` | Historical-response cache lifetime. |
| `GEOCODING_CACHE_TTL_SECONDS` | `86400` | Location-search cache lifetime. |
| `RATE_LIMIT_REQUESTS` | `120` | General requests per window. |
| `AUTH_RATE_LIMIT_REQUESTS` | `20` | Authentication requests per window. |
| `RATE_LIMIT_WINDOW_SECONDS` | `60` | Shared limiter window. |

## Frontend

| Variable | Required | Secret | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Yes | No | API prefix, for example `http://localhost:8000/api/v1`; omit the trailing slash. |
| `NEXT_PUBLIC_SITE_URL` | Recommended | No | Canonical site origin used by metadata. |
| `NEXT_PUBLIC_MAP_TILE_URL` | Yes for map | No | Leaflet-compatible tile template. |
| `NEXT_PUBLIC_MAP_ATTRIBUTION` | Yes for map | No | Provider-required map attribution. |

Everything prefixed `NEXT_PUBLIC_` is bundled for browsers. Never use that prefix for a database URL, Redis URL, signing key, provider key, or model key.
