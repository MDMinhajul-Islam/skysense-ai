# AI cost and resource management

The default deterministic mode has no model-inference charge. Model mode applies configurable limits:

- `LLM_INPUT_TOKEN_BUDGET` and `LLM_OUTPUT_TOKEN_BUDGET`
- `AI_MAX_TOOL_CALLS` and `AI_MAX_ITERATIONS`
- `AI_EXECUTION_TIMEOUT_SECONDS`
- `AI_CONCURRENT_REQUESTS`
- `AI_RATE_LIMIT_REQUESTS` through Redis
- endpoint-specific weather cache TTLs

Conversation history is capped and summarized before provider submission. Duplicate tools are removed, independent calls run concurrently, and weather responses reuse the shared Redis cache. Sensitive conversation content is never placed in the shared weather cache.

Cost estimation is disabled unless both `LLM_INPUT_COST_PER_MILLION` and `LLM_OUTPUT_COST_PER_MILLION` are explicitly configured from a maintained pricing source. SkySense does not hardcode provider prices or claim unlimited/free hosted inference. Usage counts and configured estimates are returned in the structured response and logged without message content.
