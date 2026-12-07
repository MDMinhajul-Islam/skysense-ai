import json
from uuid import uuid4

import httpx
import respx

from app.ai.grounding import validate_numeric_claims
from app.ai.orchestrator import AgentOrchestrator
from app.ai.providers.adapters import GeminiAdapter, OllamaAdapter, OpenAICompatibleAdapter
from app.ai.providers.base import LLMResult, ToolCall
from app.ai.schemas import AIRequest, Evidence
from app.ai.temporal import resolve_dates
from app.ai.tools import ToolContext, ToolRegistry
from app.schemas import Location


def headers() -> dict[str, str]:
    return {"X-Guest-ID": str(uuid4())}


async def test_provider_status_and_conversation_isolation(client):
    first, second = headers(), headers()
    status = await client.get("/api/v1/ai/status")
    assert status.status_code == 200
    assert status.json()["deterministic_fallback"] is True

    created = await client.post("/api/v1/conversations", headers=first, json={"title": "Dhaka plan"})
    assert created.status_code == 201
    conversation_id = created.json()["id"]
    assert (await client.get(f"/api/v1/conversations/{conversation_id}", headers=second)).status_code == 404
    listed = await client.get("/api/v1/conversations", headers=first)
    assert listed.json()[0]["title"] == "Dhaka plan"
    assert (await client.delete(f"/api/v1/conversations/{conversation_id}", headers=first)).status_code == 204
    assert (await client.get(f"/api/v1/conversations/{conversation_id}", headers=first)).status_code == 404


async def test_grounded_agent_response_persists_memory(client, fake_provider):
    owner = headers()
    response = await client.post(
        "/api/v1/ai/respond",
        headers=owner,
        json={
            "question": "Kalke Dhaka te bristi hobe?",
            "locations": [{"name": "Dhaka", "latitude": 23.81, "longitude": 90.41, "timezone": "Asia/Dhaka"}],
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["mode"] == "deterministic_fallback"
    assert body["language"] == "banglish"
    assert body["grounding_valid"] is True
    assert body["evidence"]
    assert body["tools"][0]["name"] == "get_forecast"
    conversation = await client.get(f"/api/v1/conversations/{body['conversation_id']}", headers=owner)
    assert [message["role"] for message in conversation.json()["messages"]] == ["user", "assistant"]


async def test_multi_location_comparison_is_structured(client, fake_provider):
    response = await client.post(
        "/api/v1/ai/respond",
        headers=headers(),
        json={
            "question": "Compare Dhaka and Tokyo for the next three days",
            "locations": [
                {"name": "Dhaka", "latitude": 23.81, "longitude": 90.41, "timezone": "Asia/Dhaka"},
                {"name": "Tokyo", "latitude": 35.68, "longitude": 139.69, "timezone": "Asia/Tokyo"},
            ],
        },
    )
    assert response.status_code == 200
    body = response.json()
    comparison = next(block for block in body["blocks"] if block["type"] == "comparison")
    assert [row["location"] for row in comparison["data"]["rows"]] == ["Dhaka", "Tokyo"]
    assert body["tools"][0]["name"] == "compare_locations"


async def test_stream_emits_typed_events(client, fake_provider):
    async with client.stream(
        "POST",
        "/api/v1/ai/stream",
        headers=headers(),
        json={
            "question": "Should I walk tomorrow?",
            "locations": [{"name": "Dhaka", "latitude": 23.81, "longitude": 90.41, "timezone": "Asia/Dhaka"}],
            "activity": "walking",
        },
    ) as response:
        content = (await response.aread()).decode()
    assert response.status_code == 200
    assert "event: accepted" in content
    assert "event: tool_started" in content
    assert "event: structured" in content
    assert "event: evidence" in content
    assert "event: partial" in content
    assert "event: complete" in content


async def test_registry_rejects_non_allowlisted_tool(database):
    from app.core.database import SessionLocal

    async with SessionLocal() as db:
        result, execution = await ToolRegistry().execute(
            "run_shell",
            {"command": "whoami"},
            ToolContext(db=db, owner=(None, str(uuid4()))),
        )
    assert result is None
    assert execution.status == "rejected"


def test_temporal_resolution_and_numeric_grounding():
    tomorrow, end, label = resolve_dates("Kalke ki bristi hobe?", "Asia/Dhaka", None, None)
    assert tomorrow == end and label == "tomorrow"
    evidence = [Evidence(id="e1", location="Dhaka", latitude=23.81, longitude=90.41, provider="fixture", retrieved_at="2026-01-01T00:00:00Z", measurement="temperature_2m", value=24.0, unit="°C", data_type="fixture", cached=False)]
    assert validate_numeric_claims("The retrieved temperature is 24 °C.", evidence)
    assert not validate_numeric_claims("The retrieved temperature is 99 °C.", evidence)
    assert not validate_numeric_claims("The retrieved temperature is 29 °C.", evidence)


@respx.mock
async def test_openai_compatible_adapter_parses_validated_tool_calls():
    route = respx.post("https://llm.example/v1/chat/completions").mock(
        return_value=httpx.Response(
            200,
            json={
                "choices": [{"message": {"content": None, "tool_calls": [{"id": "call-1", "function": {"name": "get_forecast", "arguments": json.dumps({"location": {"name": "Dhaka", "latitude": 23.81, "longitude": 90.41, "timezone": "Asia/Dhaka"}, "days": 3})}}]}, "finish_reason": "tool_calls"}],
                "usage": {"prompt_tokens": 20, "completion_tokens": 8},
            },
        )
    )
    adapter = OpenAICompatibleAdapter("test", "configured-model", "secret", "https://llm.example/v1", 5, 0)
    result = await adapter.complete([{"role": "user", "content": "Compare weather"}], [{"type": "function", "function": {"name": "get_forecast", "description": "Weather", "parameters": {"type": "object"}}}])
    assert route.called
    assert result.tool_calls[0].name == "get_forecast"
    assert result.tool_calls[0].arguments["days"] == 3
    assert result.input_tokens == 20


@respx.mock
async def test_gemini_and_ollama_adapters_parse_tool_calls():
    respx.post(url__regex=r"https://gemini.example/.+").mock(
        return_value=httpx.Response(200, json={"candidates": [{"content": {"parts": [{"functionCall": {"name": "get_air_quality", "args": {"location": {"name": "Dhaka"}}}}]}}], "usageMetadata": {"promptTokenCount": 4, "candidatesTokenCount": 3}})
    )
    gemini = GeminiAdapter("gemini", "configured-gemini", "key", "https://gemini.example", 5, 0)
    gemini_result = await gemini.complete([{"role": "user", "content": "AQI?"}], [{"type": "function", "function": {"name": "get_air_quality", "description": "AQI", "parameters": {"type": "object"}}}])
    assert gemini_result.tool_calls[0].name == "get_air_quality"
    assert gemini_result.input_tokens == 4

    respx.post("http://ollama.example/api/chat").mock(return_value=httpx.Response(200, json={"message": {"content": "", "tool_calls": [{"function": {"name": "get_forecast", "arguments": {"days": 2}}}]}, "prompt_eval_count": 5, "eval_count": 2, "done_reason": "stop"}))
    ollama = OllamaAdapter("ollama", "configured-local", None, "http://ollama.example", 5, 0)
    ollama_result = await ollama.complete([{"role": "user", "content": "Forecast?"}])
    assert ollama_result.tool_calls[0].arguments == {"days": 2}
    assert ollama_result.output_tokens == 2


async def test_orchestrator_rejects_unsupported_llm_numbers(fake_provider):
    from app.core.database import SessionLocal

    adapter = type("Adapter", (), {"name": "fixture-provider", "model": "fixture-model"})()

    class FakeGateway:
        enabled = True

        def __init__(self):
            self.calls = 0

        async def complete(self, _messages, tools=None):
            self.calls += 1
            if tools:
                return LLMResult(tool_calls=[ToolCall(id="1", name="get_forecast", arguments={"location": {"name": "Dhaka", "latitude": 23.81, "longitude": 90.41, "timezone": "Asia/Dhaka"}, "days": 2})]), adapter
            return LLMResult(text="The retrieved temperature is 99 °C."), adapter

    async with SessionLocal() as db:
        response = await AgentOrchestrator(gateway=FakeGateway()).run(
            AIRequest(question="What is the temperature?", locations=[Location(name="Dhaka", latitude=23.81, longitude=90.41, timezone="Asia/Dhaka")]),
            (None, str(uuid4())),
            db,
        )
    assert response.mode == "deterministic_fallback"
    assert response.grounding_valid is False
    assert "99" not in response.answer
