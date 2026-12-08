# Security policy

## Reporting a vulnerability

Please do not publish exploitable details in a public issue. Use the repository's private **Security → Report a vulnerability** flow when available. Include the affected commit, reproduction steps, impact, and any safe proof of concept.

This independent assessment project does not promise a commercial response SLA. Reports will be reviewed on a best-effort basis; confirmed issues should be fixed before public disclosure.

## Supported version

Security fixes target the current `main` branch. Historical assessment tags are immutable evidence and are not maintained release lines.

## Secrets and data

- Never submit production database, Redis, provider, or model credentials.
- Never include private user data, production exports, or session tokens in issues, logs, screenshots, or pull requests.
- Rotate any credential that may have been exposed; removing it from the latest commit is not sufficient because Git history and caches may retain it.
