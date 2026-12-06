# Security model

- Argon2 password hashing and signed, expiring, issuer-validated PyJWT access tokens
- Owner-scoped queries for every personal record operation
- Pydantic validation, SQLAlchemy parameterization and bounded date/query inputs
- Restrictive configured CORS, response security headers and request correlation IDs
- Server-only weather/LLM credentials and committed secret exclusions
- Spreadsheet-formula neutralization in CSV/XLSX, XML escaping and safe export filenames
- Canonical UUID guest identifiers, coordinate/sort bounds and production secret/CORS validation
- 1 MiB declared request-body limit and sanitized provider failures with bounded retry/backoff
- Dependency scans currently report no known production vulnerabilities
- External provider text is data, never prompt instructions

Before production: rotate secrets, add refresh-token revocation, CSRF review for any cookie mode, enforce body/rate limits at the proxy, add SAST/DAST, validate TLS/proxy headers, perform penetration testing, audit log redaction and complete privacy/legal review.

