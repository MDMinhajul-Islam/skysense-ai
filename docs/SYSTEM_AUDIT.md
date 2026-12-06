# SkySense AI system audit

Audit date: 2026-12-07 (Asia/Dhaka)  
Scope: frontend, API, provider integration, PostgreSQL persistence, exports, deterministic intelligence, 3D/progressive enhancement, security, containers, CI, documentation, and repository hygiene.

## Executive result

SkySense is a functional, source-aware assessment product with a verified production build and Compose stack. The audit corrected provider error handling, historical-range routing, export safety, global unit conversion, mobile navigation, protected downloads, request/security controls, migration packaging, container startup, service-worker lifecycle, dependency vulnerabilities, and test/CI gaps.

The product is suitable for assessment demonstration and continued engineering. It is not represented as commercially certified. Provider licensing, production operations, legal review, independent penetration testing, and broader cross-browser/assistive-technology coverage remain deployment responsibilities.

## Evidence summary

- Backend: 20 tests passed; Ruff clean; 75.40% statement coverage in Python 3.12 production image.
- Frontend: 15 tests passed; ESLint clean; strict TypeScript clean; 62.74% statement coverage; Next.js production build generated 11 application routes plus not-found.
- Supply chain: `pnpm audit --prod` and Python 3.12 `pip-audit` both reported no known vulnerabilities after remediation.
- Containers: PostgreSQL and Redis healthy; Alembic applied; backend healthy; frontend served HTTP 200 after the runtime-entrypoint fix.
- Persistence: a live Open-Meteo-backed record survived a backend restart, was updated, exported in six formats, deleted, and then returned 404.
- Global weather: geocoding and forecasts succeeded for Dhaka, New York, São Paulo, Reykjavík, Nairobi, Dubai, Tokyo, Singapore, Sydney, Longyearbyen, and McMurdo coordinates.
- Browser: eight routes were checked at desktop/tablet/mobile breakpoints; worldwide search and deterministic Copilot response worked; no JavaScript errors were recorded. Firefox/WebKit and screen-reader automation were not available in this run.

## High-impact defects corrected

| Area | Defect | Resolution |
|---|---|---|
| Provider | Retries included non-retryable 4xx and could expose raw request URLs | Retry only transport/429/5xx failures, add bounded backoff, sanitize errors |
| Dates | A range crossing archive and recent data used one incompatible endpoint | Split, fetch concurrently, merge daily fields, preserve truthful combined provenance |
| API | Coordinate bounds and several provider-failure paths were inconsistent | Bounded latitude/longitude and consistent 422/502 mapping |
| Exports | XML escaping, missing-array handling, filename safety, and spreadsheet formulas were incomplete | Escape XML, tolerate sparse fields, sanitize filenames, neutralize formula prefixes |
| Frontend | Record downloads omitted guest/auth headers | Fetch protected blobs through the API client and download with server filenames |
| Units | Imperial mode converted temperatures but not wind or analytics/planner values | Centralized temperature/wind conversion and applied it across product views |
| Mobile | Menu button toggled an invisible desktop sidebar | Added an explicit mobile drawer/backdrop state and close behavior |
| PWA | Cache had no version cleanup and could mask a failed deployment | Versioned cache, same-origin filtering, activation cleanup, network-first requests, immediate worker activation |
| Database | Alembic converted the async URL but lacked a synchronous PostgreSQL driver | Added Psycopg 3 and explicit Alembic dialect conversion |
| Containers | Frontend runtime invoked `pnpm` without Corepack and exited | Run the local Next.js binary directly with Node |
| Security | Default production secret, wildcard CORS, weak guest IDs, and JWT issuer checks were inadequate | Production config validation, UUID guest IDs, issuer/issued-at claims, headers and body limit |
| Dependencies | Backend audit initially reported 75 advisories | Upgraded vulnerable packages and replaced `python-jose`/ECDSA with PyJWT crypto; final audit zero |
| CI | Frontend tests and coverage threshold were absent | Add Vitest coverage and a 70% backend coverage gate |

## Capability truth table

- Complete: live/recent/historical weather, worldwide search, air quality, records CRUD, six exports, guest isolation, account API foundation, responsive product views, activity scoring, deterministic Copilot, 3D globe with 2D fallback, Docker/CI.
- Partial: authentication has API/JWT support but no end-user sign-in UI; PWA is an offline shell, not offline weather; browser verification used the available Chromium-based in-app browser only.
- Not implemented: LLM tool calling, autonomous agents, conversation persistence, Redis caching/rate limiting, favorites API/UI, push notification delivery, optimistic concurrency, automated visual regression, production observability/backups.

## Residual risk priorities

1. Add reverse-proxy/WAF body enforcement and distributed rate limiting; the application limit relies on `Content-Length`.
2. Add refresh-token/session revocation and account deletion/sign-in UI before public accounts.
3. Add Playwright Chromium/Firefox/WebKit, axe, reduced-motion, keyboard, and visual baselines to CI.
4. Add managed PostgreSQL backups with tested restore, metrics/traces/log redaction, alerting, and SLOs.
5. Resolve commercial weather/map licensing and obtain legal/privacy review.

## PM Accelerator context

PM Accelerator describes itself as a product-management career resource and training/coaching service for people entering or advancing in product roles, with programs covering portfolio work, interview practice, referrals, and leadership progression. SkySense is an independent technical-assessment project and is not owned, sponsored, operated, or endorsed by PM Accelerator. Source: [official PM Accelerator FAQ](https://www.pmaccelerator.io/faq).
