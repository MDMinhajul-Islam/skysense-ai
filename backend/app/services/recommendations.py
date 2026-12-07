from typing import Any

ACTIVITY_PROFILES = {
    "walking": {"comfortable": (8, 30), "extreme": (-5, 38), "rain": 28, "wind": 40, "uv": 8, "humidity": 90, "aqi": 125},
    "running": {"comfortable": (5, 22), "extreme": (-5, 32), "rain": 22, "wind": 35, "uv": 8, "humidity": 82, "aqi": 100},
    "cycling": {"comfortable": (10, 28), "extreme": (2, 35), "rain": 38, "wind": 25, "uv": 8, "humidity": 88, "aqi": 100},
    "hiking": {"comfortable": (5, 25), "extreme": (-5, 32), "rain": 42, "wind": 30, "uv": 7, "humidity": 88, "aqi": 100},
    "picnic": {"comfortable": (14, 29), "extreme": (5, 36), "rain": 50, "wind": 28, "uv": 7, "humidity": 90, "aqi": 125},
    "outdoor_event": {"comfortable": (12, 29), "extreme": (4, 36), "rain": 55, "wind": 25, "uv": 7, "humidity": 90, "aqi": 125},
    "photography": {"comfortable": (5, 30), "extreme": (-5, 38), "rain": 20, "wind": 35, "uv": 9, "humidity": 95, "aqi": 150},
    "travel": {"comfortable": (10, 29), "extreme": (0, 38), "rain": 32, "wind": 35, "uv": 8, "humidity": 92, "aqi": 125},
    "laundry": {"comfortable": (10, 38), "extreme": (0, 45), "rain": 70, "wind": 45, "uv": 11, "humidity": 75, "aqi": 500},
    "commuting": {"comfortable": (5, 32), "extreme": (-5, 40), "rain": 38, "wind": 35, "uv": 9, "humidity": 92, "aqi": 125},
    "general": {"comfortable": (12, 28), "extreme": (5, 35), "rain": 35, "wind": 35, "uv": 8, "humidity": 90, "aqi": 125},
}
ACTIVITY_ALIASES = {"walk": "walking", "run": "running", "bike": "cycling", "biking": "cycling", "event": "outdoor_event", "outdoor event": "outdoor_event", "picnics": "picnic"}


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
    humidity = current.get("relative_humidity_2m")
    rain_probability = current.get("precipitation_probability")
    visibility = current.get("visibility")
    aqi = current.get("us_aqi")
    missing = [
        label
        for key, label in (
            ("temperature_2m", "temperature"),
            ("relative_humidity_2m", "humidity"),
            ("wind_speed_10m", "wind"),
            ("precipitation_probability", "rain probability"),
            ("visibility", "visibility"),
            ("uv_index", "UV index"),
            ("us_aqi", "air quality"),
        )
        if current.get(key) is None
    ]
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
    if humidity is not None and humidity > profile["humidity"]:
        score -= 8
        unfavorable.append("High humidity")
    if rain_probability is not None and rain_probability >= 60 and rain <= 0.5:
        score -= 10
        unfavorable.append("Elevated rain probability")
    if visibility is not None and visibility < 5_000:
        score -= 15
        unfavorable.append("Reduced visibility")
    if aqi is not None and aqi > profile["aqi"]:
        score -= 20
        unfavorable.append("Elevated air pollution")
    score = max(0, min(100, score))
    return {
        "activity": requested_activity,
        "profile": profile_name,
        "score": score,
        "rating": "good" if score >= 70 else "mixed" if score >= 45 else "poor",
        "favorable_factors": favorable,
        "unfavorable_factors": unfavorable,
        "missing_information": missing,
        "confidence": "high" if len(missing) <= 2 else "medium" if temp is not None else "low",
        "scoring_explanation": f"The {profile_name} profile applies explicit temperature, precipitation, wind, UV, humidity, visibility and AQI thresholds when those measurements are available.",
        "suggested_time_windows": [],
        "disclaimer": "Activity-specific planning guidance only; not a certified safety assessment.",
    }


def activity_windows(weather: dict[str, Any], activity: str) -> list[dict[str, Any]]:
    hourly = weather.get("hourly") or {}
    times = hourly.get("time") or []
    candidates = []
    for index, timestamp in enumerate(times[:72]):
        values = {
            "temperature_2m": _at(hourly, "temperature_2m", index),
            "relative_humidity_2m": _at(hourly, "relative_humidity_2m", index),
            "precipitation_probability": _at(hourly, "precipitation_probability", index),
            "wind_speed_10m": _at(hourly, "wind_speed_10m", index),
            "visibility": _at(hourly, "visibility", index),
            "precipitation": 1 if (_at(hourly, "precipitation_probability", index) or 0) >= 70 else 0,
        }
        scored = activity_score(values, activity)
        candidates.append({"time": timestamp, "score": scored["score"], "rating": scored["rating"]})
    return sorted(candidates, key=lambda item: item["score"], reverse=True)[:3]


def _at(hourly: dict[str, Any], field: str, index: int) -> Any:
    values = hourly.get(field)
    return values[index] if isinstance(values, list) and index < len(values) else None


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

