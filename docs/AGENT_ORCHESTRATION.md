# Agent orchestration

The workflow is implemented in `backend/app/ai/orchestrator.py`:

1. Validate the request, locations, dates and preferences.
2. Load only the requesting identity's conversation history.
3. Resolve natural dates in the primary location timezone.
4. Ask the configured model for tool calls when available; otherwise use the deterministic planner.
5. Reject non-allowlisted calls and validate arguments.
6. Deduplicate calls, enforce `AI_MAX_TOOL_CALLS`, and execute independent calls concurrently.
7. Extract measurement-level evidence from provider results.
8. Build deterministic structured blocks and travel/activity calculations.
9. Optionally ask the model to rewrite only the verified draft.
10. Reject model text containing unsupported measurement-like numbers.
11. Persist isolated user/assistant messages and a bounded summary.
12. Return mode, tools, evidence, usage and limitations.

The workflow never exposes chain-of-thought. User-visible execution data is limited to tool names, statuses, durations, sources and concise explanations.

Failure states are explicit: model failure activates the deterministic fallback; all-tool failure returns an API error; unsupported provider ranges remain 422; deadlines return 504; client disconnect or the cancellation endpoint stops the active task. Active run IDs are bound to the same account or guest identity, preventing cross-user cancellation.

The deterministic planner recognizes current/forecast, historical ranges, multi-location comparison, travel/packing, activity windows, AQI, statistics, charts and authorized saved-record summaries. Model planning can select the same allowlist dynamically but cannot add tools.
