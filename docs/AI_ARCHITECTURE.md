# AI architecture

SkySense uses a bounded custom orchestrator inside the existing FastAPI modular monolith. A heavy agent framework was deliberately avoided: the workflow needs a small fixed tool allowlist, strict Pydantic validation, owner-scoped database access, deterministic fallbacks and auditable budgets rather than open-ended autonomy.

```mermaid
flowchart LR
  UI[Next.js Copilot / Planner] -->|JSON or SSE| API[AI API]
  API --> ORCH[Bounded orchestrator]
  ORCH --> GATE[Provider-independent LLM gateway]
  GATE --> OAI[OpenAI-compatible / Groq]
  GATE --> GEM[Gemini]
  GATE --> OLL[Ollama]
  ORCH --> TOOLS[Typed tool registry]
  TOOLS --> WEATHER[Open-Meteo service + Redis]
  TOOLS --> RULES[Deterministic activity engine]
  TOOLS --> DB[(Owner-scoped PostgreSQL)]
  ORCH --> GROUND[Evidence extraction + numeric validation]
  ORCH --> MEMORY[(Conversations + messages)]
```

The gateway uses direct documented HTTP contracts instead of locking the application to a fast-moving SDK. Model identifiers and endpoints are configuration values. The default is `LLM_PROVIDER=disabled`; core weather, records, exports, maps and scoring do not depend on model access.

Every request is bounded by concurrent-request, wall-clock, iteration, token and tool-call limits. Independent calls execute concurrently and duplicate calls are removed. A model may propose allowlisted calls, but Pydantic validates every argument and authorization is enforced again inside database tools.

Application SSE emits accepted, tool-started, tool-completed, structured-content, evidence, partial-text, completion, error and cancellation events. Model-provider token deltas are not currently forwarded directly; final grounded text is chunked after tool completion. This is an explicit limitation rather than a claim of native token passthrough.

Conversation rows store text, structured blocks, a short rolling summary and location names—not API credentials or hidden reasoning. Exact weather evidence is returned to the requester but is not duplicated into conversation memory.
