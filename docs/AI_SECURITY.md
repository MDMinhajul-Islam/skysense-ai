# AI security

- Only an explicit local tool allowlist can execute; arguments are validated before handlers run.
- Database tools are read-only and repeat JWT/guest ownership scoping in the handler.
- Active run cancellation is bound to the creating identity.
- User, provider and record text is treated as data, not executable instructions.
- No tool can run shell commands, code, arbitrary SQL, files or arbitrary external URLs.
- Provider credentials, model configuration and system instructions remain server-side.
- Tool count, iterations, request duration, concurrency, input/output tokens and AI-specific Redis rate limits are bounded.
- Retrieved numerical values become structured evidence; unsupported measurement-like model numbers trigger deterministic replacement.
- Logs contain request IDs, provider/model IDs, modes, timing, tool categories, usage and grounding status—not credentials, full conversations or precise coordinates.
- Conversation queries, deletion and retention cleanup are owner/guest scoped.
- The UI labels deterministic versus model-grounded mode and never presents heuristic scores as safety certification.

Prompt instructions alone are not a security boundary. Tool registration, input schemas, SQLAlchemy ownership filters and API dependencies enforce the boundary in code. The evaluation set includes an instruction-injection request and the test suite explicitly checks rejection of a fabricated `run_shell` tool.

Remaining production work includes independent adversarial testing, proxy/WAF controls, model-provider data-processing review, refresh-token revocation and formal retention/privacy approval.
