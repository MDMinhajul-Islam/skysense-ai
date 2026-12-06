# Regression test report

Run date: 2026-12-07 (Asia/Dhaka)

## Automated gates

| Gate | Result |
|---|---|
| Backend Ruff | Pass, no findings |
| Backend pytest | 20 passed |
| Backend coverage | 75.40%; configured fail-under 70% |
| Frontend Vitest | 15 passed across 3 files |
| Frontend coverage | 62.74% statements, 53.01% branches, 47.61% functions, 65.78% lines |
| ESLint | Pass, zero warnings |
| TypeScript | Pass, `tsc --noEmit` |
| Next.js build | Pass, 11 application routes plus not-found |
| Node production audit | No known vulnerabilities |
| Python production audit | No known vulnerabilities |

## Backend regression coverage added

- Health/readiness/security headers and request-size rejection.
- Coordinate, date range and sort validation.
- Consistent provider failure responses across weather, records, assistant, and activities.
- Registration, login, duplicate email, wrong password, profile and JWT handling.
- Complete isolated guest CRUD and every export format.
- CSV/XLSX spreadsheet-formula neutralization and XML parsing.
- Retry/backoff, non-retryable 403, invalid JSON, split historical merge and future-range rejection.
- International duplicate-city results.
- Recommendation risk bands, deterministic grounding, limitations, and injection-like prompt handling.

## Browser regression matrix

The available Chromium-based in-app browser exercised landing, dashboard, globe, analytics, planner, records, assistant, and about routes at desktop/tablet/mobile widths. Checks included horizontal overflow, primary landmarks, named buttons/images, worldwide search, location switch, unit toggle, mobile navigation, Copilot response, 3D/fallback semantics, and console logs.

The audit found and fixed a stale-shell deployment failure: the frontend container exited because `pnpm` was unavailable at runtime while the service worker continued rendering cached UI. The image now starts Next directly with Node, and the worker immediately activates versioned cache cleanup. The only observed console warning was a Three.js `Clock` deprecation from the rendering stack.

## Not executed

- Firefox and WebKit engines.
- Automated axe/screen-reader sessions.
- Pixel-diff visual baselines.
- High-volume/load/soak tests and hostile DAST.
- Managed-cloud failover, backup restore, and CDN/proxy behavior.
