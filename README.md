# SkySense AI

<p align="center">
  <img src="frontend/public/social-preview.svg" alt="SkySense AI — atmospheric intelligence grounded in real weather" width="760">
</p>

**Source-aware weather intelligence for everyday decisions, travel planning, and auditable records.** Built by **Md. Minhajul Islam** for the PM Accelerator Fullstack Engineering Technical Assessment.

[![CI](https://github.com/MDMinhajul-Islam/skysense-ai/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/MDMinhajul-Islam/skysense-ai/actions/workflows/ci.yml)

SkySense combines a responsive Next.js interface with a FastAPI service, Open-Meteo measurements, PostgreSQL persistence, Redis caching, six export formats, and a bounded weather Copilot. The public assessment deployment is live; optional live-LLM execution is not enabled or claimed.

> SkySense AI is an independent assessment project. PM Accelerator does not own, operate, sponsor, or endorse it.

## Quick links

| Resource | Link |
| --- | --- |
| Live application | [skysense-ai-beta.vercel.app](https://skysense-ai-beta.vercel.app) |
| Backend API | [skysense-ai-api.onrender.com](https://skysense-ai-api.onrender.com) |
| Swagger / OpenAPI | [Interactive API documentation](https://skysense-ai-api.onrender.com/docs) |
| Original-voice demo | [Watch on Google Drive](https://drive.google.com/file/d/1Q2fv30KlmTI4gti6AguJuYO_bxdmTW8d/view?usp=sharing) |
| GitHub Actions | [CI workflow](https://github.com/MDMinhajul-Islam/skysense-ai/actions/workflows/ci.yml) |
| Installation | [Local installation guide](docs/INSTALLATION.md) |

Render Free can sleep after inactivity; allow the first API-backed page up to a minute to warm.

## Project preview

These compressed screenshots were captured from the public deployment on 2026-12-08.

| Landing | Weather dashboard |
| --- | --- |
| ![SkySense landing page](docs/screenshots/landing.webp) | ![Current weather dashboard](docs/screenshots/dashboard.webp) |

<details>
<summary><strong>Forecast, globe, records, Copilot, and mobile</strong></summary>

| Forecast analytics | Interactive globe |
| --- | --- |
| ![Seven-day forecast and hourly analytics](docs/screenshots/forecast.webp) | ![Interactive weather globe](docs/screenshots/globe.webp) |

| Weather records | Grounded Copilot |
| --- | --- |
| ![Persistent weather records](docs/screenshots/records.webp) | ![Weather Copilot deterministic mode](docs/screenshots/copilot.webp) |

<p align="center"><img src="docs/screenshots/mobile-dashboard.webp" alt="SkySense mobile weather dashboard" width="390"></p>
</details>

## What is implemented

- Worldwide, Unicode-safe location search; browser geolocation with denial and error handling.
- Current conditions, hourly analytics, seven-day forecasts, air quality, and honest provider/data-type provenance.
- Procedural weather scenes, an interactive WebGL globe, and accessible non-WebGL fallbacks.
- Server-validated historical/recent date ranges and PostgreSQL-backed create, read, update, delete, search, sort, and pagination.
- JSON, CSV, XML, Markdown, XLSX, and PDF exports with type-aware spreadsheet-formula protection and signed-number preservation.
- Isolated guest workspaces plus registration, login, JWT, and profile API foundations.
- Bounded weather-agent tools, persisted conversations, typed server-sent events, cancellation, destination comparison, activity scoring, and evidence-backed answers.
- A clearly disclosed deterministic Copilot fallback when no model credentials are configured; provider adapters exist, but this deployment has no verified live-LLM execution.
- Redis response caching and distributed rate limiting, structured provider errors, responsive light/dark themes, PWA metadata, Docker, migrations, and CI.

See the evidence-backed [feature verification matrix](docs/FEATURE_VERIFICATION_MATRIX.md) for implemented, partial, and intentionally deferred capabilities.

## Technology

| Layer | Technology and responsibility |
| --- | --- |
| Web | Next.js 16.5, React 19.2, TypeScript 5.9, Three.js, Leaflet |
| API | Python 3.12, FastAPI 0.162, Pydantic 2, SQLAlchemy 2, Alembic |
| Data | PostgreSQL 17 for records/conversations; Redis-compatible cache and distributed limits |
| Providers | Open-Meteo weather, archive, geocoding, and air-quality APIs; OpenStreetMap tiles |
| Tooling | pnpm 11.25, Vitest, ESLint, Ruff, pytest, Docker Compose, GitHub Actions |
| Cloud | Vercel frontend, Render API, Neon PostgreSQL, Upstash Redis |

Versions above reflect the committed manifests; lockfiles remain the dependency source of truth.

## Architecture

```mermaid
flowchart LR
  U[Browser / PWA] -->|HTTPS| V[Vercel · Next.js]
  V -->|REST + SSE| R[Render · FastAPI]
  R --> N[(Neon · PostgreSQL)]
  R --> C[(Upstash · Redis)]
  R --> O[Open-Meteo APIs]
  R --> A[Bounded agent orchestrator]
  A --> T[Typed weather tools]
  T --> O
  T --> N
  A -. optional, server configured .-> L[LLM provider adapter]
  G[GitHub Actions] -->|checks main| V
  G -->|checks pass / auto-deploy| R
```

The frontend never receives database, Redis, provider, or model credentials. FastAPI repeats identity and ownership checks server-side.

## Run locally

The supported prerequisites and exact Windows, Linux, Docker, and manual commands are in [docs/INSTALLATION.md](docs/INSTALLATION.md).

### Docker quick start

```sh
git clone https://github.com/MDMinhajul-Islam/skysense-ai.git
cd skysense-ai
cp .env.example .env                    # PowerShell: Copy-Item .env.example .env
docker compose up --build -d
docker compose ps
```

Replace `SECRET_KEY` in `.env` with a random value before starting. Migrations run automatically in the backend container. Open [localhost:3000](http://localhost:3000), verify [readiness](http://localhost:8000/api/v1/readiness), and browse [Swagger](http://localhost:8000/docs).

```sh
docker compose restart                  # safe restart
docker compose down                     # stop; named database volumes remain
```

## Configuration

Copy [.env.example](.env.example); never copy a production environment file. The complete required/optional/secret/service matrix is in [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md).

- `SECRET_KEY`, `DATABASE_URL`, and production `CORS_ORIGINS` are required by the API in production.
- `REDIS_URL` is recommended for shared caching/rate limits; an empty value gives a supported single-process development fallback.
- `LLM_PROVIDER=disabled` is the safe default and keeps the grounded deterministic Copilot fully usable.
- Only `NEXT_PUBLIC_*` values may be exposed to the browser.

## API

All product endpoints are under `/api/v1`; health routes are `/api/v1/health` and `/api/v1/readiness`. Anonymous clients use a UUID in `X-Guest-ID`; accounts use `Authorization: Bearer <token>`.

```sh
curl "http://localhost:8000/api/v1/locations/search?q=Reykjavik"
curl "http://localhost:8000/api/v1/weather/current?latitude=64.1466&longitude=-21.9426"
curl -H "X-Guest-ID: 11111111-1111-4111-8111-111111111111" \
  "http://localhost:8000/api/v1/records?page=1&page_size=20"
```

Representative payloads, auth behavior, exports, and SSE events are documented in [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

## Verification

```sh
cd backend
python -m ruff check .
python -m pytest -q --cov=app --cov-fail-under=70
alembic upgrade head

cd ../frontend
pnpm check
pnpm exec vitest run --coverage
```

`pnpm check` runs ESLint, strict TypeScript, and the production Next.js build. The 2026-12-08 clean-clone run passed 35 backend tests at 73.27% coverage, 20 frontend tests, Ruff, the locked dependency installs, and the Linux production build. The CI badge above reflects the current `main` workflow; exact evidence and scope are in [docs/TESTING.md](docs/TESTING.md) and [docs/REGRESSION_TEST_REPORT.md](docs/REGRESSION_TEST_REPORT.md).

## Deployment and operations

Pushes to `main` run GitHub Actions. Vercel deploys the `frontend/` project automatically; Render deploys the Docker API after repository checks pass. Render starts by applying `alembic upgrade head`. Production secrets remain in platform settings.

See [live deployment evidence](docs/LIVE_DEPLOYMENT.md), the [deployment guide](docs/DEPLOYMENT.md), and [troubleshooting](docs/INSTALLATION.md#troubleshooting).

## Known limits

- Live LLM execution remains unverified and disabled; deterministic mode is visible in the UI and is not represented as a generative model.
- Browser geolocation permission/error handling is implemented, but a successful physical GPS fix was not available in automated verification.
- Free hosting can cold-start, suspend idle compute, enforce quotas, and provides no commercial availability guarantee.
- Notifications, background delivery workers, complete account-management UI, and some optional favorite/multi-destination workflows are not represented as complete.
- WebGL falls back when graphics support is unavailable. Firefox, WebKit, full screen-reader automation, load/soak testing, and hostile DAST remain outside the verified scope.
- Open-Meteo's free endpoint is for non-commercial evaluation with attribution. Commercial use requires reviewing provider/customer terms and map-tile capacity.

## Documentation map

Start with the [documentation index](docs/README.md), [system audit](docs/SYSTEM_AUDIT.md), [security review](docs/SECURITY.md), [AI architecture](docs/AI_ARCHITECTURE.md), and [final submission guide](docs/FINAL_SUBMISSION.md).

## License and attribution

Code is licensed under the [MIT License](LICENSE), copyright © 2026 Md. Minhajul Islam. Weather data is attributed to [Open-Meteo](https://open-meteo.com/); map data is attributed to [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Their separate terms still apply.
