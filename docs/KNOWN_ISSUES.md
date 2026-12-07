# Known issues

- Only Chromium-family engines were available for this release review. Firefox and WebKit remain unexecuted.
- Local production HTTP response timing was measured, but Lighthouse and field LCP/INP/CLS were unavailable and are not claimed.
- PWA identity uses scalable standard/maskable SVG icons; platform-specific raster store assets are not included.

- PDF/XLSX output generation is validated structurally, including signed numeric values; broader visual and large-range fixture coverage remains desirable.
- Automated visual-regression baselines and a full assistive-technology matrix are not yet part of CI; keyboard, reduced-motion, responsive and semantic states are implemented for manual review.
- Redis now provides response caching and fixed-window distributed rate limiting. The fixed-window algorithm can allow boundary bursts; production edge/WAF limits and load testing remain necessary.
- Authentication is an API foundation; there is no account sign-in/registration UI, refresh-token revocation, or account-deletion flow.
- The provider-independent model gateway and bounded tool orchestration are implemented, but no real model is configured locally. Live-model tool choice, multilingual quality, latency and cost remain unverified.
- Application SSE streams typed workflow events and chunked final text; native provider token deltas are not yet forwarded through the orchestrator.
- The current Three.js dependency stack logs a non-blocking `THREE.Clock` deprecation warning on the globe route; no rendering failure was observed.
- Favorites have a model/migration but no supported API or UI.
- Record updates do not yet use optimistic concurrency/version tokens.
- Reverse geocoding labels raw coordinates because Open-Meteo does not expose a public reverse-geocoding endpoint.
- Notification delivery, background workers, favorites UI, account UI and account deletion remain beyond the verified assessment-critical flow. The former notification placeholder was removed.
- Natural-language place extraction without selected locations depends on model tool calling; deterministic mode uses the explicitly selected 1–5 locations.
- The procedural globe intentionally uses a stylized graticule rather than licensed satellite textures; exact coordinates and a 2D OpenStreetMap fallback preserve location utility.
- PWA offline mode caches the application shell, not authenticated API responses; stale weather is never labeled live. Cache activation is versioned and immediate after the audit.

