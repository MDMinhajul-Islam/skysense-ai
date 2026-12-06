from typing import Any


def activity_score(current: dict[str, Any], activity: str = "walking") -> dict[str, Any]:
    score = 100
    favorable: list[str] = []
    unfavorable: list[str] = []
    temp = current.get("temperature_2m")
    rain = current.get("precipitation", 0) or 0
    wind = current.get("wind_speed_10m", 0) or 0
    uv = current.get("uv_index", 0) or 0
    if temp is not None:
        if 12 <= temp <= 28:
            favorable.append("Comfortable temperature")
        elif temp < 5 or temp > 35:
            score -= 35
            unfavorable.append("Temperature is outside a comfortable outdoor range")
        else:
            score -= 12
    if rain > 0.5:
        score -= 35
        unfavorable.append("Rain is occurring")
    else:
        favorable.append("Little or no current rainfall")
    if wind > 35:
        score -= 30
        unfavorable.append("Strong wind")
    elif wind < 20:
        favorable.append("Manageable wind")
    if uv >= 8:
        score -= 15
        unfavorable.append("Very high UV exposure")
    score = max(0, min(100, score))
    return {
        "activity": activity,
        "score": score,
        "rating": "good" if score >= 70 else "mixed" if score >= 45 else "poor",
        "favorable_factors": favorable,
        "unfavorable_factors": unfavorable,
        "confidence": "medium" if temp is not None else "low",
        "disclaimer": "Planning guidance only; not a certified safety assessment.",
    }


def fallback_answer(question: str, weather: dict[str, Any]) -> dict[str, Any]:
    current = weather.get("current", {})
    lower = question.lower()
    temp = current.get("temperature_2m")
    precipitation = current.get("precipitation", 0) or 0
    if "umbrella" in lower or "rain" in lower:
        answer = (
            "Current data shows precipitation; carrying an umbrella is sensible."
            if precipitation > 0
            else "No current precipitation is reported, but check the hourly rain probability before leaving."
        )
    elif "wear" in lower or "clothes" in lower:
        answer = "Use layers and adjust for wind and rain."
        if temp is not None:
            answer = f"It is {temp}°C now. " + ("Choose light, breathable clothing." if temp >= 24 else "A light layer may be useful." if temp >= 15 else "Wear warm layers.")
    else:
        recommendation = activity_score(current)
        answer = f"Outdoor conditions score {recommendation['score']}/100 ({recommendation['rating']}) based on available current observations."
    return {
        "answer": answer,
        "mode": "deterministic_fallback",
        "source": weather.get("provenance"),
        "limitations": "This response uses available weather fields and does not guarantee safety.",
    }

