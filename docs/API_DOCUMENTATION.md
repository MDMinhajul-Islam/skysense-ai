# API documentation

Interactive OpenAPI: `http://localhost:8000/docs`. All product endpoints use `/api/v1`.

| Area | Endpoints |
|---|---|
| System | `GET /health`, `GET /readiness` |
| Weather | `GET /locations/search`, `/locations/reverse`, `/weather/current`, `/weather/forecast`, `/weather/historical`, `/weather/air-quality` |
| Records | `POST/GET /records`, `GET/PUT/DELETE /records/{id}`, `POST /records/bulk-delete`, `GET /records/{id}/export` |
| Identity | `POST /auth/register`, `POST /auth/login`, `GET /profile` |
| Intelligence | `POST /assistant`, `GET /activities/recommendation` |
| Agentic AI | `GET /ai/status`, `POST /ai/respond`, `POST /ai/stream`, `DELETE /ai/runs/{request_id}` |
| Conversations | `POST/GET /conversations`, `GET/DELETE /conversations/{id}` |

Guests send a canonical UUID in `X-Guest-ID`. Accounts send `Authorization: Bearer <JWT>`. Validation errors use FastAPI's structured 422 format; unsupported provider ranges return 422 and provider availability failures return sanitized 502 responses.

`/ai/stream` uses server-sent events named `accepted`, `tool_started`, `tool_completed`, `structured`, `evidence`, `partial`, `complete`, `error` and `cancelled`. Conversation and cancellation operations repeat identity scoping server-side.

