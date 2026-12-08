# Contributing

Thank you for improving SkySense AI. Keep changes focused, evidence-backed, and safe for weather data.

## Development workflow

1. Read [AGENTS.md](AGENTS.md) and [the installation guide](docs/INSTALLATION.md).
2. Create a focused branch from `main`.
3. Keep Next.js code in `frontend/` and FastAPI code in `backend/`.
4. Never invent weather measurements. Preserve provider, data/model type, fetch time, and timezone with persisted weather data.
5. Add or update tests for behavior changes.
6. Run `pnpm check` in `frontend/` and `pytest` in `backend/` before opening a pull request.

Do not commit `.env` files, credentials, production exports, private user data, build caches, virtual environments, or large demo recordings.

## Pull requests

Explain the problem, the scoped solution, verification commands/results, and any remaining limitation. Include before/after screenshots only for visible UI changes. Keep unrelated formatting or refactors out of the same change.

Provider and map integrations must retain required attribution. New production dependencies should include a reason, license check, and operational impact.
