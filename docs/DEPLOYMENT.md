# Deployment

The assessment deployment uses Vercel (`frontend/`), a Render Docker web service (`backend/`), Neon PostgreSQL, and Upstash Redis. Exact public endpoints and exercised evidence are in [LIVE_DEPLOYMENT.md](LIVE_DEPLOYMENT.md). Never copy production values into this repository.

## Portable Docker deployment

1. Copy `.env.example` to `.env`, use a high-entropy `SECRET_KEY`, and replace development database passwords.
2. Review provider commercial licensing and configure customer endpoints/keys where required.
3. Run `docker compose build` and `docker compose up -d`.
4. Verify `/api/v1/health`, `/api/v1/readiness`, `/docs`, and the browser workflow.
5. Put frontend/backend behind TLS and a reverse proxy; restrict database and Redis to the private network.

Pushes to `main` run `.github/workflows/ci.yml`. The Vercel project auto-deploys the frontend; the Render Blueprint uses `autoDeployTrigger: checksPass`, so a failing repository check does not replace the API. Render startup applies Alembic migrations before Uvicorn binds to `$PORT`.

Back up PostgreSQL with `pg_dump -Fc`; test restoration with `pg_restore` into an isolated database. Back up encryption keys and configuration separately. Define RPO/RTO and automated retention before production.

