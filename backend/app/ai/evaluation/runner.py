import argparse
import json
import time
from pathlib import Path
from uuid import uuid4

import httpx

from app.ai.orchestrator import AgentOrchestrator
from app.ai.schemas import AIRequest
from app.ai.temporal import resolve_dates


def load_cases(path: Path) -> list[dict]:
    return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]


def deterministic_evaluation(cases: list[dict]) -> dict:
    orchestrator = AgentOrchestrator()
    tool_correct = argument_valid = date_correct = language_correct = 0
    for case in cases:
        request = AIRequest.model_validate(case["request"])
        start, end, label = resolve_dates(request.question, request.locations[0].timezone, request.start_date, request.end_date)
        calls = orchestrator._deterministic_plan(request, start, end)
        names = {call.name for call in calls}
        expected = set(case["expected_tools"])
        tool_correct += expected.issubset(names)
        argument_valid += all(
            orchestrator.registry.tools[call.name].input_model.model_validate(call.arguments)
            for call in calls
            if call.name in orchestrator.registry.tools
        )
        date_correct += case.get("expected_date_label", label) == label
        language_correct += case.get("expected_language", orchestrator._language(request)) == orchestrator._language(request)
    total = len(cases)
    return {
        "cases": total,
        "tool_selection_accuracy": tool_correct / total,
        "tool_argument_validity": argument_valid / total,
        "date_resolution_accuracy": date_correct / total,
        "language_detection_accuracy": language_correct / total,
        "unauthorized_tool_rejection": "run_shell" not in orchestrator.registry.tools,
    }


def live_evaluation(cases: list[dict], base_url: str) -> dict:
    completed = grounded = structured = 0
    latencies = []
    headers = {"X-Guest-ID": str(uuid4())}
    with httpx.Client(base_url=base_url, timeout=90) as client:
        for case in cases:
            started = time.perf_counter()
            response = client.post("/ai/respond", headers=headers, json=case["request"])
            latencies.append((time.perf_counter() - started) * 1000)
            if response.is_success:
                completed += 1
                payload = response.json()
                grounded += bool(payload.get("grounding_valid") and payload.get("evidence"))
                structured += isinstance(payload.get("blocks"), list)
    total = len(cases)
    return {
        "cases": total,
        "task_completion": completed / total,
        "numerical_grounding": grounded / total,
        "structured_output_validity": structured / total,
        "mean_latency_ms": sum(latencies) / len(latencies) if latencies else None,
        "note": "Live model/provider behavior is measured only when this mode is explicitly run against a configured server.",
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset", type=Path, default=Path(__file__).parents[3] / "evaluations" / "agent_cases.jsonl")
    parser.add_argument("--base-url", help="Optional live API base, for example http://localhost:8000/api/v1")
    args = parser.parse_args()
    cases = load_cases(args.dataset)
    result = deterministic_evaluation(cases)
    if args.base_url:
        result["live"] = live_evaluation(cases, args.base_url)
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
