# Technical decisions

1. **Modular monolith:** best balance of assessment clarity, transaction integrity and deployability.
2. **Open-Meteo abstraction:** broad feature coverage with no key for assessment, while explicitly preserving commercial licensing boundaries.
3. **JSON provider snapshots:** retain provenance and missing fields without pretending observations are user-editable relational facts.
4. **Guest header identity:** assessment works without registration while keeping guest datasets separated.
5. **Rule-first intelligence:** useful core behavior remains available without a paid LLM and cannot invent measurements.
6. **Next.js 16 Active LTS:** selected against the official support policy; dependency versions are pinned and lockfile-preserved.

