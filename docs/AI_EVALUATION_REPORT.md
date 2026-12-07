# AI evaluation report

Evaluation date: 2026-12-08 (Asia/Dhaka)

Final-release recheck: the Copilot continues to disclose **Deterministic fallback** in the running UI because `LLM_PROVIDER=disabled` and no model/key are configured. No live-model latency, quality, cost or tool-call result is claimed.

## Capability classification

SkySense now contains a genuine provider-independent model gateway, typed tool calling, bounded orchestration, grounded structured responses, SSE, isolated conversation memory and deterministic fallback. The local environment has `LLM_PROVIDER=disabled`, no model ID and no API key; therefore no real hosted or local model response has been verified and no live-model quality percentage is claimed.

OpenAI-compatible, Gemini and Ollama response/tool parsers are exercised with controlled HTTP fixtures. Those tests verify integration logic, not external model behavior.

## Reproducible deterministic evaluation

Command: `python -m app.ai.evaluation.runner`

Measured on the versioned 10-case dataset in `backend/evaluations/agent_cases.jsonl`:

| Metric | Measured result |
|---|---:|
| Tool-selection accuracy for declared expected tools | 10/10 (100%) |
| Tool-argument schema validity | 10/10 (100%) |
| Date-label resolution accuracy | 10/10 (100%) |
| Language-detection accuracy | 10/10 (100%) |
| Fabricated `run_shell` availability | Rejected / absent |

The dataset covers current weather, tomorrow/Banglish, Bangla, multi-location comparison, activities, AQI, explicit historical dates, travel/packing, authorized records and prompt injection. These metrics apply only to this controlled deterministic dataset and are not generalized model benchmarks.

## Automated AI checks

- Conversation creation, listing, retrieval, deletion and cross-guest isolation.
- Deterministic grounded response persistence and Banglish detection.
- Structured two-location comparison and typed SSE events.
- Non-allowlisted tool rejection and owner-scoped record tools.
- Timezone-aware temporal expressions and numerical evidence validation.
- OpenAI-compatible, Gemini and Ollama tool-call parsing.
- Rejection of a mocked model's unsupported `99 °C` claim with deterministic replacement.
- Rejection of a plausible but unsupported `29 °C` claim; small measurement values cannot bypass grounding as date-like integers.
- One bounded deterministic recovery attempt when model-selected tool arguments all fail validation.
- Frontend SSE completion/interruption and comparison/activity/evidence rendering.

## Live deterministic/provider verification

- A real Open-Meteo Banglish walking request completed through SSE with exactly one `accepted` event, three bounded tool lifecycles, structured/evidence/partial events, 57 evidence objects and `grounding_valid: true`.
- A real provider-grounded conversation persisted its two messages and rolling summary across a backend container restart in PostgreSQL, then was removed.
- The complete 33-test backend suite passed against a disposable PostgreSQL 17 database. Alembic completed upgrade → downgrade → upgrade and returned to revision `0002 (head)`.
- The browser rendered a real Tokyo cycling response with a native `82/100` activity card, hourly candidates and 34 expandable evidence items; the planner rendered a Dhaka/London local-date comparison.

These checks validate deterministic/provider execution, not a real LLM. The environment remained explicitly model-disabled.

## Grounding strategy

Every measurement evidence object includes location, coordinates, provider, observation/forecast timestamp, retrieval time, measurement, unit, data type, cache state and ID. The model receives a verified deterministic draft and evidence after tools finish. Measurement-like numbers not present in evidence cause the model text to be rejected; the structured deterministic response remains available.

## Blocked live evaluation

Provide an approved server-side provider, model ID and credentials, then run `python -m app.ai.evaluation.runner --base-url http://localhost:8000/api/v1`.

This measures endpoint task completion, evidence presence, structured validity and latency. A broader human-rated live-model set is still required for multilingual quality, nuanced planning, model tool-choice accuracy and cost/latency comparison.
