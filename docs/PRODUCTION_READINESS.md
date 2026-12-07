# Production readiness

The final assessment design gate passed in the available Chromium-based browser and Edge headless capture. The application is assessment-ready, not commercially certified. Firefox/WebKit, field Core Web Vitals, assistive-technology coverage, account lifecycle UI, favorites UI and operational notifications remain launch work.

| Area | State | Required before commercial launch |
|---|---|---|
| Core assessment flow | Implemented; local and published CI verified | Add multi-engine E2E |
| Agentic AI | Implemented with deterministic, live-weather and mocked-adapter verification | Configure and evaluate an approved real model; add provider-token passthrough if required |
| Weather licensing | Evaluation configuration | Purchase/approve commercial plan or self-hosting |
| Security | Hardened baseline; dependency audits clean; Redis distributed limit | Independent review, pentest, secret rotation, proxy/WAF and load-tested abuse controls |
| Operations | Containerized | Managed DB/Redis, monitoring, paging, runbooks, SLOs |
| Data protection | Isolated conversations with deletion and configured retention | Legal privacy/retention review and account deletion |
| Backups | Procedure documented | Automate and restore-test |
| Legal | Draft templates | Counsel approval and jurisdiction-specific terms |

The local assessment verification gate and published agentic GitHub Actions run `47908696510` pass. Provider licensing, security review, cross-browser/accessibility automation and operational controls remain before commercial launch. SkySense is not represented as commercially certified.

