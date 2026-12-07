from app.ai.providers.adapters import GeminiAdapter, OllamaAdapter, OpenAICompatibleAdapter
from app.ai.providers.base import LLMAdapter, LLMError, LLMResult
from app.core.config import settings


class LLMGateway:
    def __init__(self) -> None:
        self.primary = self._adapter(
            settings.llm_provider,
            settings.llm_model,
            settings.llm_api_key,
            settings.llm_base_url,
        )
        self.fallback = self._adapter(
            settings.llm_fallback_provider or "disabled",
            settings.llm_fallback_model,
            settings.llm_fallback_api_key,
            settings.llm_fallback_base_url,
        )

    @staticmethod
    def _adapter(provider: str, model: str | None, api_key: str | None, base_url: str | None) -> LLMAdapter | None:
        if provider == "disabled" or not model:
            return None
        common = (provider, model, api_key, base_url or "", settings.llm_timeout_seconds, settings.llm_max_retries)
        if provider == "openai":
            return OpenAICompatibleAdapter(*common[:3], base_url or "https://api.openai.com/v1", *common[4:])
        if provider == "groq":
            return OpenAICompatibleAdapter(*common[:3], base_url or "https://api.groq.com/openai/v1", *common[4:])
        if provider == "openai-compatible":
            if not base_url:
                raise ValueError("LLM_BASE_URL is required for openai-compatible providers")
            return OpenAICompatibleAdapter(*common)
        if provider == "gemini":
            return GeminiAdapter(*common[:3], base_url or "https://generativelanguage.googleapis.com/v1beta", *common[4:])
        if provider == "ollama":
            return OllamaAdapter(*common[:3], base_url or "http://host.docker.internal:11434", *common[4:])
        raise ValueError(f"Unsupported LLM provider: {provider}")

    @property
    def enabled(self) -> bool:
        return self.primary is not None

    async def complete(self, messages, tools=None) -> tuple[LLMResult, LLMAdapter]:
        if not self.primary:
            raise LLMError("No LLM provider is configured", "disabled")
        try:
            return await self.primary.complete(messages, tools, settings.llm_output_token_budget), self.primary
        except LLMError:
            if not self.fallback:
                raise
            result = await self.fallback.complete(messages, tools, settings.llm_output_token_budget)
            return result, self.fallback
