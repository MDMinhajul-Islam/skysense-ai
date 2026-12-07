from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any


class LLMError(RuntimeError):
    def __init__(self, message: str, category: str = "provider_error", retryable: bool = False):
        super().__init__(message)
        self.category = category
        self.retryable = retryable


@dataclass(slots=True)
class ToolCall:
    id: str
    name: str
    arguments: dict[str, Any]


@dataclass(slots=True)
class LLMResult:
    text: str = ""
    tool_calls: list[ToolCall] = field(default_factory=list)
    input_tokens: int | None = None
    output_tokens: int | None = None
    raw_finish_reason: str | None = None


@dataclass(frozen=True, slots=True)
class ProviderCapabilities:
    streaming: bool = True
    tool_calling: bool = True
    structured_outputs: bool = True


class LLMAdapter(ABC):
    name: str
    model: str
    capabilities = ProviderCapabilities()

    @abstractmethod
    async def complete(
        self,
        messages: list[dict[str, str]],
        tools: list[dict[str, Any]] | None = None,
        max_tokens: int = 1_200,
    ) -> LLMResult: ...
