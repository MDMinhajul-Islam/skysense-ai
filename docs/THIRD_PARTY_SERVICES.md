# Third-party services

- **Open-Meteo** — forecast, archive, geocoding and air-quality data. Attribution required. Public free API is for evaluation/non-commercial use; commercial traffic requires appropriate licensing/customer service or reviewed self-hosting. See https://open-meteo.com/en/pricing.
- **OpenStreetMap tiles/data** — map display via Leaflet. Attribution is displayed. Public tile servers have usage policies and are not a default production CDN; configure an appropriate provider before scale.
- **Optional LLM** — disabled by default. Basic Copilot behavior remains functional through deterministic weather rules.
- **Three.js / React Three Fiber / Drei** — client-only procedural graphics for atmosphere and globe views. No external texture or imagery service is required.
- **Motion** — route, toast and small state transitions; the interface honors the operating system's reduced-motion preference.

