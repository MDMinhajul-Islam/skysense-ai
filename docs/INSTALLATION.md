# Local installation

This guide uses only local, free resources. It never requires access to the public deployment, production database, or an LLM credential.

## Prerequisites

| Tool | Supported version | Purpose |
| --- | --- | --- |
| Git | Current stable | Clone and version control |
| Docker Desktop / Engine | Current stable | Recommended complete stack |
| Docker Compose | v2 (`docker compose`) | Service orchestration |
| Python | 3.12 | Manual backend development |
| Node.js | 24 | Manual frontend development |
| pnpm | 11.25.0 | Frontend package manager |

Docker users need only Git, Docker Engine/Desktop, and Compose. Manual users can enable the pinned package manager with `corepack enable` and `corepack prepare pnpm@11.25.0 --activate`.

## Method A: Docker Compose

### 1. Clone and configure

Linux/macOS:

```sh
git clone https://github.com/MDMinhajul-Islam/skysense-ai.git
cd skysense-ai
cp .env.example .env
secret=$(openssl rand -hex 32)
sed -i.bak "s/replace-with-at-least-32-random-characters/$secret/" .env
```

Windows PowerShell:

```powershell
git clone https://github.com/MDMinhajul-Islam/skysense-ai.git
Set-Location skysense-ai
Copy-Item .env.example .env
$secret = ([guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N'))
(Get-Content .env -Raw).Replace('replace-with-at-least-32-random-characters', $secret) | Set-Content .env
```

The example uses Compose service names (`postgres`, `redis`) and local-only credentials. Do not reuse them for an internet-facing deployment.

### 2. Build, start, and verify

```sh
docker compose config
docker compose up --build -d
docker compose ps
```

The API waits for PostgreSQL and Redis, then runs `alembic upgrade head` automatically. Verify:

```sh
curl http://localhost:8000/api/v1/health
curl http://localhost:8000/api/v1/readiness
```

PowerShell can use:

```powershell
Invoke-RestMethod http://localhost:8000/api/v1/readiness
```

Expected local surfaces:

- Frontend: http://localhost:3000
- Readiness: http://localhost:8000/api/v1/readiness
- Swagger: http://localhost:8000/docs
- OpenAPI JSON: http://localhost:8000/openapi.json

### 3. Operate safely

```sh
docker compose logs -f backend
docker compose restart
docker compose down
```

`docker compose down` retains the named PostgreSQL and Redis volumes. `docker compose down -v` deletes local data and should be used only when that loss is intentional.

To apply a migration explicitly:

```sh
docker compose exec backend alembic upgrade head
docker compose exec backend alembic current
```

## Method B: manual development

The simplest supported manual profile uses SQLite persistence and an in-process cache/rate-limit fallback. PostgreSQL and Redis remain the production and high-fidelity integration targets.

### 1. Root and backend configuration

Create `.env` from `.env.example`, then change:

```dotenv
DATABASE_URL=sqlite+aiosqlite:///./skysense.db
REDIS_URL=
SECRET_KEY=replace-this-with-a-random-value-at-least-32-characters
CORS_ORIGINS=["http://localhost:3000"]
```

Windows PowerShell:

```powershell
py -3.12 -m venv backend\.venv
backend\.venv\Scripts\python -m pip install --upgrade pip
backend\.venv\Scripts\python -m pip install -r backend\requirements.txt
Set-Location backend
.\.venv\Scripts\alembic upgrade head
.\.venv\Scripts\uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Linux/macOS:

```sh
python3.12 -m venv backend/.venv
backend/.venv/bin/python -m pip install --upgrade pip
backend/.venv/bin/python -m pip install -r backend/requirements.txt
cd backend
.venv/bin/alembic upgrade head
.venv/bin/uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Keep that terminal running. For high-fidelity manual development, replace `DATABASE_URL` with a local `postgresql+asyncpg://...` URL and `REDIS_URL` with `redis://localhost:6379/0`, then rerun the migration.

### 2. Frontend configuration and startup

Create `frontend/.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_MAP_TILE_URL=https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png
NEXT_PUBLIC_MAP_ATTRIBUTION=&copy; OpenStreetMap contributors
```

In a second terminal:

```sh
cd frontend
corepack enable
corepack prepare pnpm@11.25.0 --activate
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:3000. Stop either development server with `Ctrl+C`.

## Test a persistent record

Use the UI at `/records`, or use Swagger. Guest requests require a valid UUID header. Choose a past date supported by the provider and select the location from search so its label and coordinates come from the provider. The record should remain after an API restart because SQLite/PostgreSQL stores it outside process memory.

## Run the checks

Backend:

```sh
cd backend
python -m ruff check .
python -m pytest -q --cov=app --cov-fail-under=70
alembic current
```

Frontend:

```sh
cd frontend
pnpm check
pnpm exec vitest run --coverage
```

`pnpm check` includes lint, strict type checking, and the production build.

Docker-only backend equivalent (run from the repository root while Compose is up):

```sh
docker compose run --rm -T -v ./backend/tests:/app/tests:ro -e REDIS_URL= backend \
  python -m pytest -q --cov=app --cov-fail-under=70
docker compose exec -T backend python -m ruff check .
```

The production frontend image already runs `pnpm check` during `docker compose build`. Vitest is a development suite; run `pnpm exec vitest run --coverage` after the manual locked install above.

## Troubleshooting

| Symptom | Resolution |
| --- | --- |
| Port 3000, 5432, 6379, or 8000 is busy | Stop the conflicting process or change the host-side port in `docker-compose.yml`; keep internal service ports unchanged. |
| Docker service is unhealthy | Run `docker compose ps` and `docker compose logs backend postgres redis`; confirm Docker has sufficient memory and `.env` exists. |
| Database connection fails | Compose must use host `postgres`; host-run Python must use `localhost`. Check scheme `postgresql+asyncpg` and run `alembic upgrade head`. |
| Redis is unavailable | Compose must use `redis://redis:6379/0`; host-run Python uses `redis://localhost:6379/0`. Set `REDIS_URL=` only for the supported single-process fallback. |
| Production settings fail at startup | Use a unique `SECRET_KEY` of at least 32 characters and exact, non-wildcard `CORS_ORIGINS`. |
| Migration fails | Confirm the database is ready, inspect `alembic current`, then rerun `alembic upgrade head`. Never delete production migration history. |
| Browser cannot reach the API | Confirm `NEXT_PUBLIC_API_URL` includes `/api/v1`, restart Next.js after changing `.env.local`, and check readiness directly. |
| CORS blocks the frontend | Add the exact frontend origin to `CORS_ORIGINS`; do not use `*` in production. |
| GPS does not resolve | Use HTTPS or localhost, grant browser location permission, and check OS-level location settings. Search remains available as a fallback. |
| Globe/scene is blank or slow | Enable hardware acceleration/WebGL or use the accessible fallback. Reduced-motion mode deliberately limits animation. |
| First live request is slow | Render Free and Neon Free may be waking from idle. Wait for readiness, then retry. |
| Provider returns 429/5xx | Retry after the structured error's suggested interval. Do not fabricate data; verify Open-Meteo status and usage terms. |

For cloud-specific configuration and limits, see [LIVE_DEPLOYMENT.md](LIVE_DEPLOYMENT.md).
