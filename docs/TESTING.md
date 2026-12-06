# Testing strategy

Backend tests cover health, date-range validation, guest isolation and recommendation bounds. Provider calls are isolated behind `OpenMeteoProvider` for deterministic HTTP mocking. Frontend unit tests cover the WMO weather-code interpretation used across cards and 3D scene selection; gates also include strict TypeScript, zero-warning ESLint and a production build. Live provider and browser smoke tests are deliberately separate.

The browser matrix targets 1440×900 desktop, 900×1024 tablet and 390×844 mobile. Review landing, dashboard, globe/fallback, analytics, planner, Copilot and records; repeat with `prefers-reduced-motion` and without WebGL where practical.

Exact latest outcomes are recorded in `DEVELOPMENT_PROGRESS.md`; never infer success from configured commands alone.

