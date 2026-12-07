# Feature verification matrix

Statuses: **Verified**, **Partial**, **Not implemented**.

Final design-release note: the rendered application was rechecked at 1440, 1280, 768, 390 and 320px. The shell now provides real theme/unit/reduced-motion preferences and removes the notification placeholder. Account and favorites foundations were not expanded because safe session/authorization work is P1; notification delivery is P2.

| Product area | Status | Verification evidence | Notes |
|---|---|---|---|
| Landing/about/legal pages | Verified | Production build and route audit | Legal copy remains a review template |
| City/region/postal search | Verified | 13 live queries, including Unicode, postal code, duplicates, and no-result | Provider returns ranked disambiguated results |
| Browser GPS | Partial | Control and denial handling implemented | Permission prompt not accepted during automated audit |
| Current weather | Verified | Live Dhaka/Tokyo and worldwide forecast responses | Open-Meteo provenance displayed |
| Seven-day forecast | Verified | API, dashboard, chart and worldwide coordinate checks | Provider horizon capped honestly |
| Historical/recent/mixed ranges | Verified | Archive, recent, split/merged, supported future, rejected future | Data type distinguishes each source mode |
| Air quality | Verified | API contract and live dashboard | Informational, not a health guarantee |
| Analytics | Verified | Build, responsive route audit, shared unit conversion | Automated chart component coverage remains limited |
| Planner | Verified implementation | Supported-horizon behavior, units and multi-destination table | No fabricated long-range forecast or non-weather travel claims |
| 3D atmosphere/globe | Verified with fallback | Route/browser audit; semantic globe image and Leaflet alternative | WebGL availability varies by browser/GPU |
| Record create/read/list/update/delete | Verified | Contract tests and real PostgreSQL restart test | Server-authoritative refresh on update |
| Search/sort/pagination | Verified | API contracts and records workspace | No optimistic concurrency/version field |
| JSON/CSV/XML/Markdown/XLSX/PDF | Verified | Six-format API checks preserve `-7.5`; XLSX stays numeric; XML contains named/unit-bearing measurements | Formula-like strings are neutralized without changing real negative numbers; Unicode filenames use RFC 5987 |
| Guest isolation | Verified | UUID enforcement and cross-guest 404 tests | Browser UUID is not equivalent to account authentication |
| Registration/login/profile API | Verified foundation | Duplicate/wrong-password/profile tests | No account UI or refresh-token lifecycle |
| Activity scoring | Verified | Profile sensitivity, bounded scoring and provider-failure tests | Ten explicit profiles, missing-data confidence and hourly candidate windows; planning heuristic only |
| Copilot deterministic mode | Verified | Grounded response, evidence, fallback and multilingual cases | Works without model credentials |
| LLM gateway | Implemented; live verification blocked | Mocked OpenAI-compatible, Gemini and Ollama tool-call contracts | No local provider/model/key is configured; no real model output claimed |
| Bounded agent orchestration | Verified deterministic + mocked model | Allowlist, Pydantic arguments, parallel execution, deduplication, budgets, grounded-number rejection | Custom orchestrator; no unbounded loop or hidden reasoning exposure |
| Conversation memory | Verified | PostgreSQL models/migration; create/list/read/delete and cross-guest tests; provider-grounded messages and summary survived backend restart | 30-day configurable retention; no account management UI |
| Structured SSE | Verified automated + live provider | Typed workflow events, client parser, interrupted-stream failure; live Banglish workflow emitted one accepted event and grounded completion | Provider token deltas are not directly forwarded |
| Multilingual | Partial | Bangla/Banglish detection and deterministic prefix; model path preserves requested language | Rich multilingual generation requires a configured capable model |
| Responsive layout | Verified available browser | Rendered route review and stored evidence at 1440, 1280, 768, 390 and 320px | Chromium/Edge available; Firefox/WebKit unavailable |
| Keyboard/accessibility semantics | Partial | Named controls, landmarks, dialog, live region, no overflow | No screen-reader or axe CI run |
| Offline shell/service worker | Verified implementation | Versioned cache and network-first strategy | Weather/API responses are not claimed offline-live |
| Docker Compose | Verified | Built images, migrations, health checks, HTTP 200 | Production orchestration/HA is out of scope |
| CI | Verified published execution | GitHub Actions run `47908696510`: backend and frontend both succeeded for agentic commit `c7e5ba1` | Backend uses PostgreSQL 17, performs an Alembic round trip, runs 33 tests plus the agent evaluation; frontend runs lint, strict types, 20-test coverage and production build |
| Redis caching/rate limiting | Verified local integration | Connected readiness; first/second forecast false/true cache provenance; Redis cache/rate keys; 429 contract test | Fixed-window limiter fails open during transient Redis errors; production readiness becomes unhealthy when configured Redis is down |
| Favorites | Not implemented | Model/migration only | No API or UI |
| Notifications | Not implemented | Misleading UI placeholder removed | No background delivery pipeline or external delivery claim |
| Brand/PWA identity | Verified | Original SVG horizon mark, favicon, maskable icon and manifest | SVG-first; raster store assets remain a commercial follow-up |
| Preferences | Verified guest behavior | Persisted system/light/dark theme, metric/imperial units and reduced motion | No server-synced account preferences |
| SEO public surfaces | Verified build | Metadata, social preview, JSON-LD, sitemap and robots exclusions | Production origin must set `NEXT_PUBLIC_SITE_URL` |
| Account deletion | Not implemented | Source/route audit | No deletion endpoint or frontend flow |
| Multi-destination comparison | Verified implementation | Parallel 2–5 location tool, structured comparison and Copilot/Planner UI | Rankings require explicit user criteria |
| Travel intelligence | Verified deterministic implementation | Weather-only destination, itinerary and packing blocks | Does not provide schedules, prices, lodging or availability |
