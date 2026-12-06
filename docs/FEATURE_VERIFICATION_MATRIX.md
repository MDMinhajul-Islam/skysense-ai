# Feature verification matrix

Statuses: **Verified**, **Partial**, **Not implemented**.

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
| Planner | Verified | Build, supported-horizon behavior, units | No fabricated long-range forecast |
| 3D atmosphere/globe | Verified with fallback | Route/browser audit; semantic globe image and Leaflet alternative | WebGL availability varies by browser/GPU |
| Record create/read/list/update/delete | Verified | Contract tests and real PostgreSQL restart test | Server-authoritative refresh on update |
| Search/sort/pagination | Verified | API contracts and records workspace | No optimistic concurrency/version field |
| JSON/CSV/XML/Markdown/XLSX/PDF | Verified | Six-format API checks preserve `-7.5`; XLSX stays numeric; XML contains named/unit-bearing measurements | Formula-like strings are neutralized without changing real negative numbers; Unicode filenames use RFC 5987 |
| Guest isolation | Verified | UUID enforcement and cross-guest 404 tests | Browser UUID is not equivalent to account authentication |
| Registration/login/profile API | Verified foundation | Duplicate/wrong-password/profile tests | No account UI or refresh-token lifecycle |
| Activity scoring | Verified | Walking/cycling profile sensitivity, risk-band, bounds and provider-failure tests | Walking, running, cycling and hiking have explicit thresholds; deterministic guidance only |
| Copilot | Verified deterministic fallback | Live response plus grounding/limitation tests | No LLM, tool calling, or memory |
| Responsive layout | Verified available browser | 1440×900, 900×1024, 390×844 | Firefox/WebKit not executed |
| Keyboard/accessibility semantics | Partial | Named controls, landmarks, dialog, live region, no overflow | No screen-reader or axe CI run |
| Offline shell/service worker | Verified implementation | Versioned cache and network-first strategy | Weather/API responses are not claimed offline-live |
| Docker Compose | Verified | Built images, migrations, health checks, HTTP 200 | Production orchestration/HA is out of scope |
| CI | Verified published execution | GitHub Actions run `47715910910`: backend and frontend both succeeded for hardened commit `fb59215` | Backend uses PostgreSQL 17 and performs an Alembic round trip before tests |
| Redis caching/rate limiting | Verified local integration | Connected readiness; first/second forecast false/true cache provenance; Redis cache/rate keys; 429 contract test | Fixed-window limiter fails open during transient Redis errors; production readiness becomes unhealthy when configured Redis is down |
| Favorites | Not implemented | Model/migration only | No API or UI |
| Notifications | Not implemented | UI placeholder only | No background delivery pipeline |
| Account deletion | Not implemented | Source/route audit | No deletion endpoint or frontend flow |
| Multi-destination comparison | Not implemented | Source/route audit | No comparison workflow |
| LLM/agent orchestration | Not implemented | Explicit deterministic mode | Must not be presented as an autonomous AI agent |
