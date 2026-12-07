# AI provider setup

The default installation requires no model credentials:

```env
LLM_PROVIDER=disabled
LLM_MODEL=
LLM_API_KEY=
```

Supported provider values are `openai`, `groq`, `openai-compatible`, `gemini` and `ollama`. Model IDs are intentionally not hardcoded because availability changes. Choose a current tool-capable model from the provider's official model catalog.

OpenAI-compatible example:

```env
LLM_PROVIDER=openai
LLM_MODEL=<configured-current-model-id>
LLM_API_KEY=<server-side-secret>
```

Groq uses its documented OpenAI-compatible endpoint automatically. A custom compatible service requires `LLM_BASE_URL`. Gemini uses `generateContent` with function declarations. Ollama defaults to `http://host.docker.internal:11434`; install and download a suitable local model yourself before enabling it. SkySense never downloads a model automatically.

Explicit failover requires all `LLM_FALLBACK_*` values. Private content is never silently routed to an undeclared fallback. `/api/v1/ai/status` discloses the active provider/model and whether fallback is configured without exposing credentials.

Relevant official references verified during implementation:

- OpenAI Responses/function-calling guidance: <https://platform.openai.com/docs/api-reference/responses>
- Gemini function calling and streaming: <https://ai.google.dev/gemini-api/docs/function-calling>
- Groq local tool calling/OpenAI compatibility: <https://console.groq.com/docs/tool-use/local-tool-calling>
- Ollama chat API: <https://docs.ollama.com/api/chat>

Current local verification status: no provider/model/key is configured, so real-model output has not been claimed. Provider parsers and tool-call handling are covered with controlled HTTP fixtures.
