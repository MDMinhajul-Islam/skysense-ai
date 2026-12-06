# Architecture

SkySense is a deliberately modular monolith: a Next.js App Router frontend and a service-oriented FastAPI backend. This keeps deployment and assessment review simple while preserving boundaries around providers, persistence and intelligence.

```mermaid
flowchart TD
  UI[Next.js UI + TanStack Query] --> API[FastAPI REST API]
  API --> AUTH[JWT identity / guest scope]
  API --> WEATHER[Weather provider abstraction]
  API --> REC[Rule-based recommendation service]
  API --> DB[(PostgreSQL via SQLAlchemy)]
  WEATHER --> OM[Open-Meteo forecast / archive / AQ / geocoding]
  API -. cache-ready .-> REDIS[(Redis)]
```

All external payloads are treated as untrusted data and normalized behind typed schemas. Guest requests require an opaque browser-generated ID; registered records are scoped to a validated user token.

