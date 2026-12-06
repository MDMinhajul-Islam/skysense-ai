# Technical decisions

1. **Modular monolith:** best balance of assessment clarity, transaction integrity and deployability.
2. **Open-Meteo abstraction:** broad feature coverage with no key for assessment, while explicitly preserving commercial licensing boundaries.
3. **JSON provider snapshots:** retain provenance and missing fields without pretending observations are user-editable relational facts.
4. **Guest header identity:** assessment works without registration while keeping guest datasets separated.
5. **Rule-first intelligence:** useful core behavior remains available without a paid LLM and cannot invent measurements.
6. **Next.js 16 Active LTS:** selected against the official support policy; dependency versions are pinned and lockfile-preserved.
7. **Progressive 3D enhancement:** React Three Fiber, Drei and Three.js power procedural atmosphere and globe views. Both features are dynamically loaded, capped at 1.5 device-pixel ratio, respect reduced motion, and retain useful HTML/Leaflet fallbacks.
8. **Token-first visual system:** global color, spacing, radius, shadow and motion tokens back a compact set of shared buttons, badges, state panels, toasts and headings. Cyan/teal communicates weather intelligence; orange is reserved for attention states.
9. **Persisted product context:** Zustand persists location, units and sidebar preference so dashboard, analytics, planner and Copilot share one coherent context without coupling API state to presentation state.
10. **Server-authoritative records:** search, sort and pagination remain API-driven. Editing a record intentionally re-fetches archive data rather than mutating provider measurements in the browser.
11. **Split historical routing:** archive and recent/forecast windows are fetched from their valid provider endpoints and merged by daily field; provenance labels the combined result.
12. **PyJWT over python-jose:** removes the legacy ECDSA dependency chain and keeps issuer/expiry validation on a maintained crypto stack.
13. **Node runtime entrypoint:** the production frontend runs the local Next binary directly, avoiding a Corepack/package-manager dependency after image build.
14. **Network-first offline shell:** application documents/assets prefer the network and fall back to a versioned shell cache; API data is never silently treated as live offline data.

