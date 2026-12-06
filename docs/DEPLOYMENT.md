# Deployment

## Portable Docker deployment

1. Copy `.env.example` to `.env`, use a high-entropy `SECRET_KEY`, and replace development database passwords.
2. Review provider commercial licensing and configure customer endpoints/keys where required.
3. Run `docker compose build` and `docker compose up -d`.
4. Verify `/api/v1/health`, `/api/v1/readiness`, `/docs`, and the browser workflow.
5. Put frontend/backend behind TLS and a reverse proxy; restrict database and Redis to the private network.

Back up PostgreSQL with `pg_dump -Fc`; test restoration with `pg_restore` into an isolated database. Back up encryption keys and configuration separately. Define RPO/RTO and automated retention before production.

