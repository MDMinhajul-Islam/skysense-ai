# Regression test report

Run date: 2026-12-07 (Asia/Dhaka)

## Automated gates

| Gate | Result |
|---|---|
| Backend Ruff | Pass, no findings |
| Backend pytest | 24 passed against PostgreSQL 17 |
| Backend coverage | 75.20%; configured fail-under 70% |
| Frontend Vitest | 15 passed across 3 files |
| Frontend coverage | 62.74% statements, 53.01% branches, 47.61% functions, 65.78% lines |
| ESLint | Pass, zero warnings |
| TypeScript | Pass, `tsc --noEmit` |
| Next.js build | Pass, 11 application routes plus not-found |
| Node production audit | No known vulnerabilities |
| Python production audit | No known vulnerabilities |

Published GitHub Actions run `47715910910` completed successfully for commit `fb5921546efbf7bfcb0fdc5dbf8f464a3d637322`; both `backend` and `frontend` jobs passed.

## Backend regression coverage added

- Health/readiness/security headers and request-size rejection.
- Coordinate, date range and sort validation.
- Consistent provider failure responses across weather, records, assistant, and activities.
- Registration, login, duplicate email, wrong password, profile and JWT handling.
- Complete isolated guest CRUD and every export format.
- Numeric negative-temperature preservation in JSON, CSV, XML, Markdown, XLSX and PDF.
- Type-aware CSV/XLSX formula neutralization, numeric XLSX cell typing, meaningful XML measurements, and Unicode download filenames.
- Unicode/control-character location validation and structured update provider failures.
- Redis cache-hit provenance and distributed-limit 429 behavior.
- Retry/backoff, non-retryable 403, invalid JSON, split historical merge and future-range rejection.
- International duplicate-city results.
- Recommendation risk bands, deterministic grounding, limitations, and injection-like prompt handling.
- Activity-specific profile sensitivity for walking, running, cycling and hiking.

## PostgreSQL and Redis integration

- Compose readiness returned `database: connected` and `redis: connected`.
- A disposable PostgreSQL database completed Alembic upgrade → downgrade → upgrade, reported revision `0001`, and contained four public tables before cleanup.
- The complete 24-test backend suite then passed against a separate disposable PostgreSQL 17 database. The async test pool is explicitly disposed per event loop; this fixes a failure that SQLite could not expose.
- A real persisted record remained retrievable after restarting the backend container and was then deleted.
- A live provider forecast reported `cached: false` on its first request and `cached: true` on its second; Redis showed both response-cache and rate-limit keys.

## Browser regression matrix

The available Chromium-based in-app browser exercised landing, dashboard, globe, analytics, planner, records, assistant, and about routes at desktop/tablet/mobile widths. Checks included horizontal overflow, primary landmarks, named buttons/images, worldwide search, location switch, unit toggle, mobile navigation, Copilot response, 3D/fallback semantics, and console logs.

The audit found and fixed a stale-shell deployment failure: the frontend container exited because `pnpm` was unavailable at runtime while the service worker continued rendering cached UI. The image now starts Next directly with Node, and the worker immediately activates versioned cache cleanup. The only observed console warning was a Three.js `Clock` deprecation from the rendering stack.

## Not executed

- Firefox and WebKit engines.
- Automated axe/screen-reader sessions.
- Pixel-diff visual baselines.
- High-volume/load/soak tests and hostile DAST.
- Managed-cloud failover, backup restore, and CDN/proxy behavior.

## Advanced agentic regression addendum — 2026-12-08

- Backend: Ruff clean; 33 tests passed against PostgreSQL 17; the deterministic 10-case agent evaluation scored 10/10 for scoped tool selection, argument validity, date resolution and language detection.
- Database: migration `0002` completed upgrade, full downgrade and re-upgrade; a provider-grounded conversation and rolling summary survived backend restart.
- Frontend: 20 tests across four files passed; ESLint and strict TypeScript passed; the Linux production image ran the full `pnpm check` and generated 12 static routes.
- Runtime: a real Open-Meteo Banglish SSE request emitted one accepted event, bounded forecast/activity/window tools, structured/evidence/partial events, 57 evidence objects and a grounded completion.
- Browser: the available in-app browser rendered deterministic-mode disclosure, a Tokyo `82/100` cycling card with 34 evidence items, responsive mobile/desktop layouts, and a Dhaka/London comparison table. The only console message was the known non-blocking Three.js deprecation warning.
- Blocked: no approved model credentials or local model were present, so no real LLM output was executed or scored.
- Published verification: GitHub Actions run `47908696510` passed both jobs for exact agentic head `c7e5ba1f8076ee3ed14d044c9730567482c3e028`.

## Public deployment addendum — 2026-12-08

- The final deployment-fix commit `2e45a79bf3fd245a228445bd1f28897d0fcd51d5` passed both jobs in [GitHub Actions run 48089766408](https://github.com/MDMinhajul-Islam/skysense-ai/actions/runs/48089766408).
- Public readiness reported PostgreSQL and Redis connected. Guest CRUD persisted in Neon across a later browser session, and a repeated forecast returned Redis cache-hit provenance.
- The public browser exercised Unicode search, current conditions, seven-day forecast, globe, air quality, and all six export downloads over HTTPS.
- GPS denial/error handling was verified; an actual physical-device position fix was not available in the automated browser.
- The deployed Copilot accurately disclosed deterministic fallback mode. No live model execution was claimed or tested.

## Repository-finalization clean-clone addendum — 2026-12-08

- Fresh public clone at `014282e8e8b36e15060bece59f1bb74bcbda268c`; no working-tree dependencies, hidden configuration, or production credentials were reused.
- Docker Compose built Next.js and FastAPI from locked manifests. The Linux frontend image passed ESLint, strict TypeScript, and production prerendering for 15 routes/entries.
- PostgreSQL 17, Redis 8, FastAPI, and Next.js became healthy. Open-Meteo returned real Reykjavík data; a historical record persisted across backend restart at migration `0002` and was deleted afterward.
- Backend: 35 passed, 73.27% coverage, Ruff clean. Frontend: 20 passed; 56.94% statements, 48.93% branches, 34.48% functions, 53.08% lines.
- The Windows working-tree build separately encountered an `EPERM` lock under `.next` after successful compile/type checking. The clean Linux image completed the same production build, so this remains a Windows filesystem/tooling limitation rather than a source failure.
