# SkySense AI system audit

Audit date: 2026-12-07 (Asia/Dhaka)  
Scope: frontend, API, provider integration, PostgreSQL persistence, exports, deterministic intelligence, 3D/progressive enhancement, security, containers, CI, documentation, and repository hygiene.

Final design addendum (2026-12-08): baseline `16d7bdc` is preserved by annotated tag `design-baseline-2026-12-08`. The Atmospheric Intelligence redesign corrected the confirmed mobile overflow, shell/accessibility, Copilot priority, records density, identity/PWA, misleading alert placeholder and SEO gaps while preserving weather/data behavior. Local final verification: 33 backend and 20 frontend tests passed; the Linux production Docker image compiled and prerendered 14 routes.

## Executive result

SkySense is a functional, source-aware assessment product with a verified production build and Compose stack. The audit corrected provider error handling, historical-range routing, export safety, global unit conversion, mobile navigation, protected downloads, request/security controls, migration packaging, container startup, service-worker lifecycle, dependency vulnerabilities, and test/CI gaps.

The product is suitable for assessment demonstration and continued engineering. It is not represented as commercially certified. Provider licensing, production operations, legal review, independent penetration testing, and broader cross-browser/assistive-technology coverage remain deployment responsibilities.

## Evidence summary

- Backend: 24 tests passed against real PostgreSQL; Ruff clean; 75.20% statement coverage in the Python 3.12 production image.
- Frontend baseline at the original audit: 15 tests passed with 62.74% statement coverage. Final design release: 20 tests passed; ESLint and strict TypeScript passed; the production build generated 14 routes including robots and sitemap.
- Supply chain: `pnpm audit --prod` and Python 3.12 `pip-audit` both reported no known vulnerabilities after remediation.
- Containers: PostgreSQL and Redis healthy; Alembic applied; backend healthy; frontend served HTTP 200 after the runtime-entrypoint fix.
- Redis: readiness reported connected; the same provider request changed from uncached to cached; cache and distributed fixed-window rate-limit keys were observed.
- Persistence: a live Open-Meteo-backed record survived a backend restart. A disposable real PostgreSQL database completed Alembic upgrade → downgrade → upgrade and finished at revision `0001` with four public tables.
- Global weather: geocoding and forecasts succeeded for Dhaka, New York, São Paulo, Reykjavík, Nairobi, Dubai, Tokyo, Singapore, Sydney, Longyearbyen, and McMurdo coordinates.
- Browser: eight routes were checked at desktop/tablet/mobile breakpoints; worldwide search and deterministic Copilot response worked; no JavaScript errors were recorded. Firefox/WebKit and screen-reader automation were not available in this run.
- Published repository: commit `fb5921546efbf7bfcb0fdc5dbf8f464a3d637322` triggered GitHub Actions run `47715910910`; both the PostgreSQL-backed backend job and frontend job completed successfully.

## High-impact defects corrected

| Area | Defect | Resolution |
|---|---|---|
| Provider | Retries included non-retryable 4xx and could expose raw request URLs | Retry only transport/429/5xx failures, add bounded backoff, sanitize errors |
| Dates | A range crossing archive and recent data used one incompatible endpoint | Split, fetch concurrently, merge daily fields, preserve truthful combined provenance |
| API | Coordinate bounds and several provider-failure paths were inconsistent | Bounded latitude/longitude and consistent 422/502 mapping |
| Exports | XML lacked weather values; spreadsheet protection could strip numeric minus signs; Unicode filenames were incomplete | Emit typed weather measurements in XML, preserve numeric types/signs, protect only formula-like strings, and send ASCII plus RFC 5987 UTF-8 filenames |
| Frontend | Record downloads omitted guest/auth headers | Fetch protected blobs through the API client and download with server filenames |
| Units | Imperial mode converted temperatures but not wind or analytics/planner values | Centralized temperature/wind conversion and applied it across product views |
| Mobile | Menu button toggled an invisible desktop sidebar | Added an explicit mobile drawer/backdrop state and close behavior |
| PWA | Cache had no version cleanup and could mask a failed deployment | Versioned cache, same-origin filtering, activation cleanup, network-first requests, immediate worker activation |
| Database | Alembic converted the async URL but lacked a synchronous PostgreSQL driver | Added Psycopg 3 and explicit Alembic dialect conversion |
| Containers | Frontend runtime invoked `pnpm` without Corepack and exited | Run the local Next.js binary directly with Node |
| Security | Default production secret, wildcard CORS, weak guest IDs, and JWT issuer checks were inadequate | Production config validation, UUID guest IDs, issuer/issued-at claims, headers and body limit |
| Dependencies | Backend audit initially reported 75 advisories | Upgraded vulnerable packages and replaced `python-jose`/ECDSA with PyJWT crypto; final audit zero |
| CI | Frontend tests and coverage threshold were absent | Add Vitest coverage and a 70% backend coverage gate |
| Redis | Provisioned service was unused | Add provider response caching, distributed fixed-window rate limiting, cache provenance, and readiness checks |
| Recommendations | Activity scoring reused one generic threshold set | Add explicit walking, running, cycling and hiking profiles with a general fallback |

## Capability truth table

- Complete: live/recent/historical weather, worldwide search, air quality, records CRUD, six exports, guest isolation, account API foundation, responsive product views, activity-specific scoring, deterministic Copilot, Redis cache/rate-limit integration, 3D globe with 2D fallback, Docker/CI configuration.
- Partial: authentication has API/JWT support but no end-user sign-in UI; PWA is an offline shell, not offline weather; browser verification used the available Chromium-based in-app browser only.
- Baseline-only status (superseded by the agentic addendum below): LLM tool calling, conversation persistence and multi-destination comparison were not yet present. Still not implemented in the final release: favorites UI, push notification delivery, background workers, account deletion UI/API, automated visual regression and production observability/backups.

## Independent finding disposition

All 14 supplied findings were reconciled against source and execution evidence. Confirmed assessment blockers were corrected: type-aware spreadsheet protection, signed-number preservation in all exports, meaningful XML measurements, Unicode-safe downloads, stricter server-side location validation, structured update refresh failures, Redis integration, activity-specific profiles, PostgreSQL migration/restart verification, and expanded tests/CI. The remaining product gaps are recorded without inflation: Copilot is deterministic rather than LLM-powered; account endpoints have no complete frontend account workflow; notification delivery, workers, favorites, deletion UI, and multi-destination comparison are not implemented. The published GitHub Actions run passed for the exact hardened commit.

## Residual risk priorities

1. Add reverse-proxy/WAF body enforcement and a more advanced abuse strategy; the application now has a Redis fixed-window limiter but the body limit still relies on `Content-Length`.
2. Add refresh-token/session revocation and account deletion/sign-in UI before public accounts.
3. Add Playwright Chromium/Firefox/WebKit, axe, reduced-motion, keyboard, and visual baselines to CI.
4. Add managed PostgreSQL backups with tested restore, metrics/traces/log redaction, alerting, and SLOs.
5. Resolve commercial weather/map licensing and obtain legal/privacy review.

## PM Accelerator context

PM Accelerator describes itself as a product-management career resource and training/coaching service for people entering or advancing in product roles, with programs covering portfolio work, interview practice, referrals, and leadership progression. SkySense is an independent technical-assessment project and is not owned, sponsored, operated, or endorsed by PM Accelerator. Source: [official PM Accelerator FAQ](https://www.pmaccelerator.io/faq).

## Advanced agentic upgrade addendum — 2026-12-08

The earlier truth table is superseded for agent capabilities by this verified addendum. SkySense now has a provider-independent LLM gateway, 12 typed allowlisted tools, bounded orchestration, deterministic recovery, numerical grounding, structured SSE, PostgreSQL conversation memory, ten activity profiles, multi-destination comparison and weather-only travel blocks. The deterministic recommendations service remains the credential-free fallback.

Verification evidence: 33 tests passed against disposable PostgreSQL 17; Alembic completed base → `0002` → base → `0002`; a two-message provider-grounded conversation survived backend restart; Redis contained weather-cache and distributed API/AI limit keys; 20 frontend tests passed; the production build stage completed `pnpm check` and generated 12 routes; the 10-case deterministic agent corpus scored 100% on its scoped tool/argument/date/language checks. Live SSE and browser workflows completed against Open-Meteo.

No real model was configured (`LLM_PROVIDER=disabled`, no model ID or key), so live-model behavior, quality, latency and cost remain blocked and are not claimed. OpenAI-compatible/Groq, Gemini and Ollama adapters are contract-tested with controlled HTTP fixtures only.

Published verification: agentic run `47908696510` passed the earlier agent head. Final design implementation commit `2f3815918fb1b7d85ae04678c7604e98881953a8` passed its PostgreSQL-backed backend and frontend jobs in GitHub Actions run `47928119614`.
