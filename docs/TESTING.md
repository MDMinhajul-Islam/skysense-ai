# Testing strategy

Backend tests cover health, date-range validation, guest isolation and recommendation bounds. Provider calls are isolated behind `OpenMeteoProvider` for deterministic HTTP mocking. Frontend gates are strict TypeScript, ESLint and production build. Live provider smoke tests are deliberately separate.

Exact latest outcomes are recorded in `DEVELOPMENT_PROGRESS.md`; never infer success from configured commands alone.

