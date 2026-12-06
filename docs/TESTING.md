# Testing strategy

Backend tests cover system health, Redis limiting/cache provenance, validation, auth, guest isolation, CRUD, signed values in every export, formula/XML/Unicode safety, provider retry/failure/range routing, worldwide ambiguity, and deterministic intelligence. Provider calls are isolated behind `OpenMeteoProvider` for deterministic HTTP mocking. Frontend unit tests cover WMO interpretation, units and authenticated/guest API downloads; gates also include strict TypeScript, zero-warning ESLint and a production build. CI runs migrations against PostgreSQL; live provider, PostgreSQL restart and browser tests remain separate from deterministic CI.

The browser matrix targets 1440×900 desktop, 900×1024 tablet and 390×844 mobile. Review landing, dashboard, globe/fallback, analytics, planner, Copilot and records; repeat with `prefers-reduced-motion` and without WebGL where practical.

CI enforces at least 70% backend coverage and runs frontend coverage. Exact latest outcomes are recorded in `REGRESSION_TEST_REPORT.md`; never infer success from configured commands alone.

