import asyncio
import json
from typing import Any

import httpx

from app.ai.providers.base import LLMAdapter, LLMError, LLMResult, ToolCall


def _classify(exc: httpx.HTTPError) -> LLMError:
    if isinstance(exc, httpx.TimeoutException):
        return LLMError("The configured model timed out", "timeout", True)
    if isinstance(exc, httpx.HTTPStatusError):
        status = exc.response.status_code
        if status in {401, 403}:
            return LLMError("The configured model credentials were rejected", "authentication")
        if status == 429:
            return LLMError("The configured model rate limit was reached", "rate_limit", True)
        return LLMError(f"The configured model returned HTTP {status}", "http_error", status >= 500)
    return LLMError("The configured model could not be reached", "network", True)


class HTTPAdapter(LLMAdapter):
    def __init__(self, name: str, model: str, api_key: str | None, base_url: str, timeout: float, retries: int):
        self.name, self.model, self.api_key, self.base_url = name, model, api_key, base_url.rstrip("/")
        self.timeout, self.retries = timeout, retries

    async def _post(self, url: str, **kwargs) -> dict[str, Any]:
        last: LLMError | None = None
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            for attempt in range(self.retries + 1):
                try:
                    response = await client.post(url, **kwargs)
                    response.raise_for_status()
                    payload = response.json()
                    if not isinstance(payload, dict):
                        raise LLMError("The model returned an invalid response", "invalid_response")
                    return payload
                except httpx.HTTPError as exc:
                    last = _classify(exc)
                    if not last.retryable or attempt >= self.retries:
                        raise last from exc
                    await asyncio.sleep(0.25 * (2**attempt))
                except ValueError as exc:
                    raise LLMError("The model returned invalid JSON", "invalid_response") from exc
        raise last or LLMError("The model request failed")


class OpenAICompatibleAdapter(HTTPAdapter):
    async def complete(self, messages, tools=None, max_tokens=1_200) -> LLMResult:
        headers = {"Content-Type": "application/json"}
        if self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"
        body: dict[str, Any] = {"model": self.model, "messages": messages, "max_tokens": max_tokens}
        if tools:
            body.update({"tools": tools, "tool_choice": "auto", "parallel_tool_calls": True})
        payload = await self._post(f"{self.base_url}/chat/completions", headers=headers, json=body)
        try:
            choice = payload["choices"][0]
            message = choice["message"]
        except (KeyError, IndexError, TypeError) as exc:
            raise LLMError("The model response had no message", "invalid_response") from exc
        calls = []
        for call in message.get("tool_calls") or []:
            try:
                calls.append(
                    ToolCall(
                        id=str(call.get("id", "tool-call")),
                        name=call["function"]["name"],
                        arguments=json.loads(call["function"].get("arguments") or "{}"),
                    )
                )
            except (KeyError, TypeError, ValueError) as exc:
                raise LLMError("The model returned malformed tool arguments", "invalid_tool_call") from exc
        usage = payload.get("usage") or {}
        return LLMResult(
            text=message.get("content") or "",
            tool_calls=calls,
            input_tokens=usage.get("prompt_tokens"),
            output_tokens=usage.get("completion_tokens"),
            raw_finish_reason=choice.get("finish_reason"),
        )


class GeminiAdapter(HTTPAdapter):
    async def complete(self, messages, tools=None, max_tokens=1_200) -> LLMResult:
        system = "\n".join(message["content"] for message in messages if message["role"] == "system")
        contents = [
            {"role": "model" if message["role"] == "assistant" else "user", "parts": [{"text": message["content"]}]}
            for message in messages
            if message["role"] != "system"
        ]
        body: dict[str, Any] = {
            "contents": contents,
            "systemInstruction": {"parts": [{"text": system}]},
            "generationConfig": {"maxOutputTokens": max_tokens},
        }
        if tools:
            body["tools"] = [{"functionDeclarations": [item["function"] for item in tools]}]
        url = f"{self.base_url}/models/{self.model}:generateContent?key={self.api_key}"
        payload = await self._post(url, json=body)
        try:
            parts = payload["candidates"][0]["content"]["parts"]
        except (KeyError, IndexError, TypeError) as exc:
            raise LLMError("Gemini returned no candidate", "invalid_response") from exc
        text = "".join(part.get("text", "") for part in parts)
        calls = [
            ToolCall(id=f"gemini-{index}", name=part["functionCall"]["name"], arguments=part["functionCall"].get("args", {}))
            for index, part in enumerate(parts)
            if "functionCall" in part
        ]
        usage = payload.get("usageMetadata") or {}
        return LLMResult(text=text, tool_calls=calls, input_tokens=usage.get("promptTokenCount"), output_tokens=usage.get("candidatesTokenCount"))


class OllamaAdapter(HTTPAdapter):
    async def complete(self, messages, tools=None, max_tokens=1_200) -> LLMResult:
        body: dict[str, Any] = {"model": self.model, "messages": messages, "stream": False, "options": {"num_predict": max_tokens}}
        if tools:
            body["tools"] = tools
        payload = await self._post(f"{self.base_url}/api/chat", json=body)
        message = payload.get("message") or {}
        calls = []
        for index, call in enumerate(message.get("tool_calls") or []):
            function = call.get("function") or {}
            arguments = function.get("arguments") or {}
            if isinstance(arguments, str):
                arguments = json.loads(arguments)
            calls.append(ToolCall(id=f"ollama-{index}", name=function.get("name", ""), arguments=arguments))
        return LLMResult(
            text=message.get("content") or "",
            tool_calls=calls,
            input_tokens=payload.get("prompt_eval_count"),
            output_tokens=payload.get("eval_count"),
            raw_finish_reason=payload.get("done_reason"),
        )
