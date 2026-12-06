# Known issues

- PDF/XLSX output generation is functional; broader visual and large-range fixture coverage remains desirable.
- The frontend record interface currently demonstrates create/list/delete/export; update/refresh is available through the REST API.
- Redis is provisioned but response caching and distributed rate limiting are not wired.
- Reverse geocoding labels raw coordinates because Open-Meteo does not expose a public reverse-geocoding endpoint.
- Notification delivery, background workers, favorites UI, account deletion UI and full multi-destination travel UI remain beyond the verified assessment-critical flow.
- PWA offline mode caches the application shell, not authenticated API responses; stale weather is never labeled live.

