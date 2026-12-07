# AI operations

Useful endpoints:

- `GET /api/v1/ai/status` — disclosed mode and capabilities
- `POST /api/v1/ai/respond` — non-streaming structured response
- `POST /api/v1/ai/stream` — typed SSE workflow
- `DELETE /api/v1/ai/runs/{request_id}` — owner-scoped cancellation
- `/api/v1/conversations` — isolated create/list/read/delete memory

Operational logs use the request correlation ID and record mode, provider/model, tool count and durations, failure categories, total latency, token usage, fallback activation and grounding status. Do not enable payload/body logging at the proxy.

Health practice:

1. Keep weather and deterministic responses available when the model provider is down.
2. Alert on provider failure category, grounding rejection, deadline exhaustion and repeated fallback activation.
3. Monitor Redis, PostgreSQL, provider latency and AI concurrency separately.
4. Re-run deterministic evaluation after planner/tool changes.
5. Run live evaluation only in an approved environment with configured credentials.

Commands:

```powershell
Push-Location backend
python -m app.ai.evaluation.runner
python -m app.ai.evaluation.runner --base-url http://localhost:8000/api/v1
pytest -q --cov=app --cov-fail-under=70
Pop-Location
```

The first command never needs paid credentials. The second records actual live endpoint completion, grounding, structured validity and latency; it must not be presented as a model evaluation unless a real model is enabled.
