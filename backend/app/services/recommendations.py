from typing import Any

ACTIVITY_PROFILES = {
    "walking": {"comfortable": (8, 30), "extreme": (-5, 38), "rain": 28, "wind": 40, "uv": 8},
    "running": {"comfortable": (5, 22), "extreme": (-5, 32), "rain": 22, "wind": 35, "uv": 8},
    "cycling": {"comfortable": (10, 28), "extreme": (2, 35), "rain": 38, "wind": 25, "uv": 8},
    "hiking": {"comfortable": (5, 25), "extreme": (-5, 32), "rain": 42, "wind": 30, "uv": 7},
    "general": {"comfortable": (12, 28), "extreme": (5, 35), "rain": 35, "wind": 35, "uv": 8},
}
ACTIVITY_ALIASES = {"walk": "walking", "run": "running", "bike": "cycling", "biking": "cycling"}


def activity_score(current: dict[str, Any], activity: str = "walking") -> dict[str, Any]:
    requested_activity = activity.strip().lower()
    profile_name = ACTIVITY_ALIASES.get(requested_activity, requested_activity)
    if profile_name not in ACTIVITY_PROFILES:
        profile_name = "general"
    profile = ACTIVITY_PROFILES[profile_name]
    score = 100
    favorable: list[str] = []
    unfavorable: list[str] = []
    temp = current.get("temperature_2m")
    rain = current.get("precipitation", 0) or 0
    wind = current.get("wind_speed_10m", 0) or 0
    uv = current.get("uv_index", 0) or 0
    if temp is not None:
        comfortable_low, comfortable_high = profile["comfortable"]
        extreme_low, extreme_high = profile["extreme"]
        if comfortable_low <= temp <= comfortable_high:
            favorable.append("Comfortable temperature")
        elif temp < extreme_low or temp > extreme_high:
            score -= 35
            unfavorable.append("Temperature is outside a comfortable outdoor range")
        else:
            score -= 12
    if rain > 0.5:
        score -= profile["rain"]
        unfavorable.append("Rain is occurring")
    else:
        favorable.append("Little or no current rainfall")
    if wind > profile["wind"]:
        score -= 30
        unfavorable.append("Strong wind")
    elif wind < 20:
        favorable.append("Manageable wind")
    if uv >= profile["uv"]:
        score -= 15
        unfavorable.append("Very high UV exposure")
    score = max(0, min(100, score))
    return {
        "activity": requested_activity,
        "profile": profile_name,
        "score": score,
        "rating": "good" if score >= 70 else "mixed" if score >= 45 else "poor",
        "favorable_factors": favorable,
        "unfavorable_factors": unfavorable,
        "confidence": "medium" if temp is not None else "low",
        "disclaimer": "Activity-specific planning guidance only; not a certified safety assessment.",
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

