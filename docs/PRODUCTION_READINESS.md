# Production readiness

| Area | State | Required before commercial launch |
|---|---|---|
| Core assessment flow | Implemented and locally verified | Complete remote CI and add multi-engine E2E |
| Weather licensing | Evaluation configuration | Purchase/approve commercial plan or self-hosting |
| Security | Hardened baseline; dependency audits clean; Redis distributed limit | Independent review, pentest, secret rotation, proxy/WAF and load-tested abuse controls |
| Operations | Containerized | Managed DB/Redis, monitoring, paging, runbooks, SLOs |
| Data protection | Minimal schema | Legal privacy review, retention and deletion audit |
| Backups | Procedure documented | Automate and restore-test |
| Legal | Draft templates | Counsel approval and jurisdiction-specific terms |

The local assessment verification gate passes. GitHub remote CI, provider licensing, security review, cross-browser/accessibility automation and operational controls remain before commercial launch. SkySense is not represented as commercially certified.

