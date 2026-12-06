# Security model

- Argon2 password hashing and signed, expiring JWT access tokens
- Owner-scoped queries for every personal record operation
- Pydantic validation, SQLAlchemy parameterization and bounded date/query inputs
- Restrictive configured CORS, response security headers and request correlation IDs
- Server-only weather/LLM credentials and committed secret exclusions
- Formula-prefix stripping in CSV exports
- External provider text is data, never prompt instructions

Before production: rotate secrets, add refresh-token revocation, CSRF review for any cookie mode, distributed rate limiting, dependency scanning, SAST/DAST, TLS/proxy validation, penetration testing, log redaction audit and privacy/legal review.

