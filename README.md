# SkySense AI

**Weather Intelligence for Smarter Decisions** — developed by **Md. Minhajul Islam** for the PM Accelerator AI Engineer Intern technical assessment.

SkySense is a responsive Next.js + FastAPI weather intelligence platform. It retrieves real weather data from Open-Meteo, presents current conditions and forecasts, persists weather ranges in PostgreSQL, and provides grounded planning guidance without requiring a paid LLM.

The final assessment release introduces the original **Atmospheric Intelligence** identity, a source-first editorial landing page, refined dashboard and application shell, persistent light/dark/system and reduced-motion preferences, mobile-first Copilot/Records workflows, consistent PWA identity, and public-page SEO assets. See the [design audit](docs/DESIGN_AUDIT.md), [brand guide](docs/BRAND_GUIDELINES.md) and [final submission guide](docs/FINAL_SUBMISSION.md).

> SkySense AI is an independent assessment project. PM Accelerator does not own, operate, sponsor, or endorse it.

## Live assessment deployment

- **Weather application:** https://skysense-ai-beta.vercel.app
- **Backend API:** https://skysense-ai-api.onrender.com
- **Swagger API documentation:** https://skysense-ai-api.onrender.com/docs

The assessment deployment uses Vercel Hobby, Render Free, Neon Free PostgreSQL, and Upstash Redis Free. Render can spin down after inactivity, so the first API request may have a cold-start delay.

## Core features

- Debounced, disambiguated city search and browser GPS with denial handling
- Adaptive procedural 3D weather scenes, interactive 3D globe and a resilient 2D map fallback
- Current conditions, seven-day forecast, 72-hour analytics and source-aware summaries
- Historical/recent date routing with honest data-type provenance
- PostgreSQL-backed record creation, search, sort, pagination, detail, refresh, delete and export workflows
- Guest isolation plus registration/login JWT foundation
- JSON, CSV, XML, Markdown, Excel and PDF exports with spreadsheet-injection protection
- Open-Meteo air quality integration and Leaflet/OpenStreetMap map
- Provider-independent LLM gateway for OpenAI-compatible, Groq, Gemini and optional Ollama endpoints
- Bounded tool-calling agent with measurement evidence, numerical grounding checks and deterministic fallback
- PostgreSQL conversation memory, typed SSE, cancellation, multi-location comparison and weather-only travel planning
- Ten deterministic activity profiles with confidence, missing data and favorable hourly windows
- Premium dark/light responsive shell, reduced-motion support, keyboard focus states, PWA manifest and offline shell
- FastAPI OpenAPI docs, Alembic migration, Docker Compose, health checks and CI

## Quick start with Docker

```powershell
Copy-Item .env.example .env
# Replace SECRET_KEY in .env for anything beyond local review.
docker compose up --build
```

Open http://localhost:3000 and API docs at http://localhost:8000/docs.

## Local development (Windows PowerShell)

```powershell
Copy-Item .env.example .env
py -3.12 -m venv backend\.venv
backend\.venv\Scripts\python -m pip install -r backend\requirements.txt
Push-Location backend; .\.venv\Scripts\alembic upgrade head; .\.venv\Scripts\uvicorn app.main:app --reload; Pop-Location
Push-Location frontend; pnpm install; pnpm dev; Pop-Location
```

For local SQLite development, set `DATABASE_URL=sqlite+aiosqlite:///./skysense.db`. PostgreSQL is the production and Compose target.

## Verification

```powershell
Push-Location backend; .\.venv\Scripts\python -m pytest -q --cov=app --cov-fail-under=70; .\.venv\Scripts\ruff check .; Pop-Location
Push-Location frontend; pnpm exec vitest run --coverage; pnpm lint; pnpm typecheck; pnpm build; Pop-Location
docker compose config
```

Live provider smoke test (not deterministic; requires internet):

```powershell
Invoke-RestMethod 'https://api.open-meteo.com/v1/forecast?latitude=23.81&longitude=90.41&current=temperature_2m'
```

## Environment variables

See [.env.example](.env.example). Server-only secrets are `SECRET_KEY`, `OPEN_METEO_API_KEY`, `LLM_API_KEY`, database and Redis credentials. Only values prefixed with `NEXT_PUBLIC_` reach browsers.

The default `LLM_PROVIDER=disabled` mode is fully usable and never needs a paid AI service. To enable a model, configure a provider, a current tool-capable model ID and its server-side credentials. Explicit fallback routing uses separate `LLM_FALLBACK_*` variables; SkySense never silently sends private content to an undeclared provider. See [AI provider setup](docs/AI_PROVIDER_SETUP.md).

The public Open-Meteo API is intended for evaluation/non-commercial use with attribution. Before commercial launch, configure a licensed customer endpoint/API key or review self-hosting. OpenStreetMap tile infrastructure must also be replaced or approved for expected production traffic.

## Architecture

```mermaid
flowchart LR
  B[Browser / PWA] --> N[Next.js 16]
  N --> F[FastAPI /api/v1]
  F --> P[(PostgreSQL)]
  F --> R[(Redis cache)]
  F --> O[Open-Meteo APIs]
  F --> A[Bounded agent + typed tools]
  A --> L[Optional configured LLM]
  A --> P
  A --> R
  N --> M[Configurable map tiles]
```

Detailed design, API, security, testing, deployment, assessment mapping, and demo instructions are in [`docs/`](docs/).

Start with the evidence-backed [system audit](docs/SYSTEM_AUDIT.md), [AI architecture](docs/AI_ARCHITECTURE.md), [agent orchestration](docs/AGENT_ORCHESTRATION.md), [tool registry](docs/AI_TOOL_REGISTRY.md), [provider setup](docs/AI_PROVIDER_SETUP.md), [feature matrix](docs/FEATURE_VERIFICATION_MATRIX.md), and [AI evaluation](docs/AI_EVALUATION_REPORT.md).

## Known limits

- Commercial provider agreements, production secrets, monitoring, backups, security penetration testing and legal review remain deployment-owner responsibilities.
- Excel and PDF exporters are implemented; visual PDF/XLSX fixture verification should be expanded before high-volume production use.
- Threshold notification delivery and background workers are documented production extensions, not represented as complete.
- WebGL experiences progressively fall back to static atmosphere and Leaflet map views when graphics support is unavailable.
- No real model was configured during the Advanced Agentic AI implementation. Deterministic and mocked adapter evidence must not be confused with live-model quality verification.

## License

MIT. Weather data carries separate provider attribution and licensing terms.

