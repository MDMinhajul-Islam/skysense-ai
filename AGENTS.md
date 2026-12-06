# SkySense AI contributor guide

- Keep frontend code in `frontend/` and FastAPI code in `backend/`.
- Weather measurements must come from a provider response or an explicitly marked test fixture. Never invent readings.
- Preserve provider name, model/data type, fetch time, and timezone with persisted weather data.
- Use UTC for database timestamps and location-aware timezones for user presentation.
- Run `pnpm check` in `frontend` and `pytest` in `backend` before handoff.
- Never commit `.env`, credentials, production exports, or user data.

