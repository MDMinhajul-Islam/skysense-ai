from calendar import monthrange
from datetime import date, timedelta
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError


def _zone(name: str) -> ZoneInfo:
    try:
        return ZoneInfo(name if name not in {"auto", "GMT"} else "UTC")
    except ZoneInfoNotFoundError:
        return ZoneInfo("UTC")


def resolve_dates(question: str, timezone_name: str, supplied_start: date | None, supplied_end: date | None) -> tuple[date, date, str]:
    today = date.today()
    try:
        from datetime import datetime

        today = datetime.now(_zone(timezone_name)).date()
    except (ValueError, OverflowError):
        pass
    if supplied_start:
        return supplied_start, supplied_end or supplied_start, "explicit"
    text = question.casefold()
    if "last month" in text:
        previous_end = today.replace(day=1) - timedelta(days=1)
        return previous_end.replace(day=1), previous_end, "last month"
    if "tomorrow" in text or "kalke" in text:
        target = today + timedelta(days=1)
        return target, target, "tomorrow"
    if "weekend" in text:
        saturday = today + timedelta(days=(5 - today.weekday()) % 7)
        if saturday == today and today.weekday() == 6:
            saturday -= timedelta(days=1)
        return saturday, saturday + timedelta(days=1), "this weekend"
    weekdays = {name: index for index, name in enumerate(("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"))}
    for name, index in weekdays.items():
        if f"next {name}" in text:
            offset = (index - today.weekday()) % 7 or 7
            target = today + timedelta(days=offset)
            return target, target, f"next {name}"
    if any(term in text for term in ("next seven", "next 7", "week ahead", "next week")):
        return today, today + timedelta(days=6), "next seven days"
    if "month" in text and "this" in text:
        return today.replace(day=1), today.replace(day=monthrange(today.year, today.month)[1]), "this month"
    return today, today, "today"
