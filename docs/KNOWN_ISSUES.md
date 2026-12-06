# Known issues

- PDF/XLSX output generation is functional; broader visual and large-range fixture coverage remains desirable.
- Automated visual-regression baselines and a full assistive-technology matrix are not yet part of CI; keyboard, reduced-motion, responsive and semantic states are implemented for manual review.
- Redis is provisioned but response caching and distributed rate limiting are not wired.
- Reverse geocoding labels raw coordinates because Open-Meteo does not expose a public reverse-geocoding endpoint.
- Notification delivery, background workers, favorites UI, account deletion UI and multi-destination comparison remain beyond the verified assessment-critical flow.
- The procedural globe intentionally uses a stylized graticule rather than licensed satellite textures; exact coordinates and a 2D OpenStreetMap fallback preserve location utility.
- PWA offline mode caches the application shell, not authenticated API responses; stale weather is never labeled live.

