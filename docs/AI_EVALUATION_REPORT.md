# AI evaluation report

## Capability classification

SkySense's current “AI” layer is a deterministic, weather-grounded recommendation and question-answer fallback. It does not call an LLM, execute arbitrary tools, maintain conversation memory, or behave as an autonomous agent. The UI and documentation now state that boundary explicitly.

## Inputs and grounding

- Copilot fetches a fresh seven-day provider response for the selected coordinate.
- Answers use bounded question text plus current provider fields and return provider provenance.
- Activity guidance uses temperature, precipitation, wind, and UV when available.
- Missing measurements lower confidence rather than being invented.

## Evaluated scenarios

| Scenario | Expected behavior | Result |
|---|---|---|
| Umbrella + active precipitation | Recommend carrying an umbrella | Pass |
| Umbrella + no current precipitation | Advise checking hourly probability | Pass |
| Clothing at cold temperature | Recommend warm layers | Pass |
| Comfortable/dry/calm activity | High, bounded score with favorable factors | Pass |
| Heat/rain/wind/high UV | Penalized, bounded score and explicit factors | Pass |
| Same weather, different activity | Apply walking/cycling-specific wind thresholds | Pass |
| Missing temperature | Low confidence | Pass |
| Generic planning question | Return score/rating, limitations and provenance | Pass |
| Injection-like wording | Treat text as a question; do not execute instructions | Pass |
| Provider failure | Sanitized 502; no invented answer | Pass |

## Safety properties

- Output is labeled planning guidance, not a certified safety assessment.
- Provider failures fail closed.
- No destructive tools are available to the assistant.
- External/provider text is never interpreted as an instruction.
- The rule path is deterministic and testable.

## Limitations and next step

The current system cannot synthesize complex multi-day tradeoffs, cite official hazard alerts, remember preferences, or conduct tool-using planning. Activity profiles are explicit but still heuristic and do not model user fitness, terrain, altitude, health, equipment, or official warnings. If an LLM is introduced, keep the deterministic path as fallback; enforce structured tool schemas, source citations, prompt-injection isolation, output validation, evaluation datasets, cost/latency budgets, and human confirmation for impactful actions.
