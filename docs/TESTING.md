# Testing strategy

Backend tests cover system health, Redis limiting/cache provenance, validation, auth, guest isolation, CRUD, exports, provider routing, typed AI tools, model adapters, orchestration, conversation isolation/deletion, SSE, temporal resolution, numerical grounding and deterministic fallback. Provider calls are isolated behind `OpenMeteoProvider` for deterministic HTTP mocking. Frontend tests cover WMO interpretation, units, protected downloads, SSE completion/interruption and structured comparison/activity/evidence rendering; gates also include strict TypeScript, zero-warning ESLint and a production build. CI runs migrations against PostgreSQL plus the deterministic agent evaluation; live provider/model, PostgreSQL restart and browser tests remain separate from deterministic CI.

The final browser matrix covers 1440×900 desktop, 1280×800 laptop, 768×1024 tablet, 390×844 mobile and 320×720 small mobile. Review landing, dashboard, globe/fallback, analytics, planner, Copilot, records and legal/about routes; repeat with persisted reduced motion and without WebGL where practical. Chromium/Edge were available; Firefox/WebKit were not.

Final local results on 2026-12-08: 33 backend tests passed in the Python 3.12 container with the CI-equivalent `REDIS_URL=` test setting; 20 frontend Vitest tests passed; ESLint, strict TypeScript and the Linux production Docker build passed. A test run pointed at the live Redis service produced cross-event-loop fixture failures and is not the accepted CI-equivalent result.

The latest published pre-finalization workflow, [run 48089766408](https://github.com/MDMinhajul-Islam/skysense-ai/actions/runs/48089766408), passed both the backend and frontend jobs for exact commit `2e45a79bf3fd245a228445bd1f28897d0fcd51d5`. The repository-finalization commit must receive its own passing workflow before it replaces that evidence.

CI enforces at least 70% backend coverage and runs frontend coverage. Exact latest outcomes are recorded in `REGRESSION_TEST_REPORT.md`; never infer success from configured commands alone.

