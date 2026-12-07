# Architecture

SkySense is a deliberately modular monolith: a Next.js App Router frontend and a service-oriented FastAPI backend. This keeps deployment and assessment review simple while preserving boundaries around providers, persistence and intelligence.

```mermaid
flowchart TD
  UI[Next.js UI + TanStack Query] --> API[FastAPI REST API]
  API --> AUTH[JWT identity / guest scope]
  API --> WEATHER[Weather provider abstraction]
  API --> REC[Rule-based recommendation service]
  API --> AGENT[Bounded AI orchestrator]
  AGENT --> LLM[Configurable model gateway]
  AGENT --> TOOLS[Typed weather tool registry]
  AGENT --> MEMORY[(Conversation memory)]
  TOOLS --> WEATHER
  TOOLS --> REC
  TOOLS --> DB
  API --> DB[(PostgreSQL via SQLAlchemy)]
  WEATHER --> OM[Open-Meteo forecast / archive / AQ / geocoding]
  WEATHER --> REDIS[(Redis response cache)]
  AUTH --> REDIS
  API --> RATE[Fixed-window rate limiter]
  RATE --> REDIS
```

All external payloads are treated as untrusted data and normalized behind typed schemas. Guest requests require an opaque browser-generated ID; registered records are scoped to a validated user token. Redis failures degrade cache/rate enforcement safely, while configured Redis health is exposed by readiness so an orchestrator can stop routing production traffic.

