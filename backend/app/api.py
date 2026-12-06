import csv
import io
import json
import re
from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID
from xml.sax.saxutils import escape, quoteattr

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from openpyxl import Workbook
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from sqlalchemy import delete, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import create_access_token, hash_password, verify_password
from app.dependencies import current_user, identity
from app.models import User, WeatherRecord
from app.schemas import (
    CopilotRequest,
    Location,
    LoginRequest,
    RecordCreate,
    RecordPage,
    RecordRead,
    RecordUpdate,
    RegisterRequest,
    TokenResponse,
)
from app.services.recommendations import activity_score, fallback_answer
from app.services.weather import UnsupportedWeatherRange, WeatherProviderError, provider

router = APIRouter()
Latitude = Annotated[float, Query(ge=-90, le=90)]
Longitude = Annotated[float, Query(ge=-180, le=180)]


def _provider_http_error(exc: WeatherProviderError) -> HTTPException:
    status_code = 422 if isinstance(exc, UnsupportedWeatherRange) else 502
    return HTTPException(status_code=status_code, detail=str(exc))


def _safe_filename(value: str) -> str:
    clean = re.sub(r"[^a-z0-9._-]+", "-", value.lower()).strip("-.")[:80]
    return clean or "weather"


def _daily_value(daily: dict, field: str, index: int) -> object:
    values = daily.get(field)
    return values[index] if isinstance(values, list) and index < len(values) else ""


def _safe_spreadsheet_cell(value: object) -> str:
    text = str(value)
    return f"'{text}" if text.lstrip().startswith(("=", "+", "-", "@")) else text


@router.get("/health", tags=["system"])
async def health() -> dict[str, str]:
    return {"status": "ok", "service": "skysense-api"}


@router.get("/readiness", tags=["system"])
async def readiness(db: AsyncSession = Depends(get_db)) -> dict[str, str]:
    await db.execute(select(1))
    return {"status": "ready", "database": "connected"}


@router.get("/locations/search", response_model=list[Location], tags=["weather"])
async def search_locations(q: str = Query(min_length=2, max_length=120)) -> list[Location]:
    try:
        return await provider.search_locations(q)
    except WeatherProviderError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@router.get("/locations/reverse", response_model=Location, tags=["weather"])
async def reverse_location(latitude: Latitude, longitude: Longitude) -> Location:
    return await provider.reverse_geocode(latitude, longitude)


@router.get("/weather/current", tags=["weather"])
async def current_weather(latitude: Latitude, longitude: Longitude) -> dict:
    return await forecast(latitude, longitude, 7)


@router.get("/weather/forecast", tags=["weather"])
async def forecast(latitude: Latitude, longitude: Longitude, days: int = Query(7, ge=1, le=16)) -> dict:
    try:
        return await provider.forecast(latitude, longitude, days)
    except WeatherProviderError as exc:
        raise _provider_http_error(exc) from exc


@router.get("/weather/historical", tags=["weather"])
async def historical(
    latitude: Latitude, longitude: Longitude, start_date: date, end_date: date,
    timezone: str = "auto",
) -> dict:
    if start_date > end_date or (end_date - start_date).days > 365:
        raise HTTPException(status_code=422, detail="Invalid date range (maximum 366 days)")
    location = Location(name=f"{latitude:.4f}, {longitude:.4f}", latitude=latitude, longitude=longitude, timezone=timezone)
    try:
        return await provider.historical(location, start_date, end_date)
    except WeatherProviderError as exc:
        raise _provider_http_error(exc) from exc


@router.get("/weather/air-quality", tags=["weather"])
async def air_quality(latitude: Latitude, longitude: Longitude) -> dict:
    try:
        return await provider.air_quality(latitude, longitude)
    except WeatherProviderError as exc:
        raise _provider_http_error(exc) from exc


@router.post("/auth/register", response_model=TokenResponse, status_code=201, tags=["auth"])
async def register(payload: RegisterRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    if await db.scalar(select(User).where(User.email == payload.email.lower())):
        raise HTTPException(status_code=409, detail="Email is already registered")
    user = User(email=payload.email.lower(), password_hash=hash_password(payload.password), display_name=payload.display_name)
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return TokenResponse(access_token=create_access_token(user.id))


@router.post("/auth/login", response_model=TokenResponse, tags=["auth"])
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    user = await db.scalar(select(User).where(User.email == payload.email.lower()))
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    return TokenResponse(access_token=create_access_token(user.id))


@router.get("/profile", tags=["auth"])
async def profile(user: User | None = Depends(current_user)) -> dict:
    if not user:
        return {"mode": "guest"}
    return {"id": str(user.id), "email": user.email, "display_name": user.display_name, "mode": "account"}


def _scope(query, user_id: UUID | None, guest_id: str | None):
    return query.where(WeatherRecord.user_id == user_id) if user_id else query.where(WeatherRecord.guest_id == guest_id)


@router.post("/records", response_model=RecordRead, status_code=201, tags=["records"])
async def create_record(
    payload: RecordCreate, owner: tuple[UUID | None, str | None] = Depends(identity),
    db: AsyncSession = Depends(get_db),
) -> WeatherRecord:
    user_id, guest_id = owner
    try:
        data = await provider.historical(payload.location, payload.start_date, payload.end_date)
    except WeatherProviderError as exc:
        raise _provider_http_error(exc) from exc
    record = WeatherRecord(
        user_id=user_id, guest_id=guest_id, title=payload.title or f"{payload.location.name} weather",
        location_name=payload.location.name, country_code=payload.location.country_code,
        latitude=payload.location.latitude, longitude=payload.location.longitude,
        timezone=data.get("timezone", payload.location.timezone), start_date=payload.start_date,
        end_date=payload.end_date, provider=provider.name,
        data_type=data["provenance"]["data_type"],
        fetched_at=datetime.fromisoformat(data["provenance"]["fetched_at"]), weather_data=data,
        notes=payload.notes,
    )
    db.add(record)
    await db.commit()
    await db.refresh(record)
    return record


@router.get("/records", response_model=RecordPage, tags=["records"])
async def list_records(
    owner: tuple[UUID | None, str | None] = Depends(identity), db: AsyncSession = Depends(get_db),
    page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100),
    search: str | None = Query(default=None, max_length=100),
    sort: Literal["created_at", "-created_at", "updated_at", "-updated_at"] = "-created_at",
) -> RecordPage:
    query = _scope(select(WeatherRecord), *owner)
    count_query = _scope(select(func.count()).select_from(WeatherRecord), *owner)
    if search:
        condition = or_(WeatherRecord.title.ilike(f"%{search}%"), WeatherRecord.location_name.ilike(f"%{search}%"))
        query, count_query = query.where(condition), count_query.where(condition)
    sort_column = WeatherRecord.updated_at if "updated_at" in sort else WeatherRecord.created_at
    query = query.order_by(sort_column.desc() if sort.startswith("-") else sort_column.asc())
    total = await db.scalar(count_query) or 0
    items = list((await db.scalars(query.offset((page - 1) * page_size).limit(page_size))).all())
    return RecordPage(items=[RecordRead.model_validate(item) for item in items], total=total, page=page, page_size=page_size)


async def _record_or_404(record_id: UUID, owner, db: AsyncSession) -> WeatherRecord:
    record = await db.scalar(_scope(select(WeatherRecord).where(WeatherRecord.id == record_id), *owner))
    if not record:
        raise HTTPException(status_code=404, detail="Weather record not found")
    return record


@router.get("/records/{record_id}", response_model=RecordRead, tags=["records"])
async def get_record(record_id: UUID, owner=Depends(identity), db: AsyncSession = Depends(get_db)) -> WeatherRecord:
    return await _record_or_404(record_id, owner, db)


@router.put("/records/{record_id}", response_model=RecordRead, tags=["records"])
async def update_record(
    record_id: UUID, payload: RecordUpdate, owner=Depends(identity), db: AsyncSession = Depends(get_db),
) -> WeatherRecord:
    record = await _record_or_404(record_id, owner, db)
    location = payload.location or Location(
        name=record.location_name, latitude=record.latitude, longitude=record.longitude,
        country_code=record.country_code, timezone=record.timezone,
    )
    start, end = payload.start_date or record.start_date, payload.end_date or record.end_date
    if start > end or (end - start).days > 365:
        raise HTTPException(status_code=422, detail="Invalid date range (maximum 366 days)")
    try:
        data = await provider.historical(location, start, end)
    except WeatherProviderError as exc:
        raise _provider_http_error(exc) from exc
    record.location_name, record.latitude, record.longitude = location.name, location.latitude, location.longitude
    record.country_code, record.timezone = location.country_code, data.get("timezone", location.timezone)
    record.start_date, record.end_date = start, end
    record.title = payload.title if payload.title is not None else record.title
    record.notes = payload.notes if payload.notes is not None else record.notes
    record.weather_data, record.data_type = data, data["provenance"]["data_type"]
    record.fetched_at = datetime.fromisoformat(data["provenance"]["fetched_at"])
    await db.commit()
    await db.refresh(record)
    return record


@router.delete("/records/{record_id}", status_code=204, tags=["records"])
async def delete_record(record_id: UUID, owner=Depends(identity), db: AsyncSession = Depends(get_db)) -> Response:
    record = await _record_or_404(record_id, owner, db)
    await db.delete(record)
    await db.commit()
    return Response(status_code=204)


@router.post("/records/bulk-delete", tags=["records"])
async def bulk_delete(ids: list[UUID], owner=Depends(identity), db: AsyncSession = Depends(get_db)) -> dict:
    query = _scope(delete(WeatherRecord).where(WeatherRecord.id.in_(ids)), *owner)
    result = await db.execute(query)
    await db.commit()
    return {"deleted": result.rowcount or 0}


@router.get("/records/{record_id}/export", tags=["exports"])
async def export_record(
    record_id: UUID, format: str = Query("json", pattern="^(json|csv|xml|md|xlsx|pdf)$"),
    owner=Depends(identity), db: AsyncSession = Depends(get_db),
) -> Response:
    record = await _record_or_404(record_id, owner, db)
    payload = RecordRead.model_validate(record).model_dump(mode="json")
    filename = f"skysense-{_safe_filename(record.location_name)}-{record.start_date}"
    if format == "json":
        return Response(json.dumps(payload, indent=2), media_type="application/json", headers={"Content-Disposition": f'attachment; filename="{filename}.json"'})
    daily = record.weather_data.get("daily", {})
    if format == "csv":
        output = io.StringIO()
        fields = list(daily.keys())
        writer = csv.DictWriter(output, fieldnames=fields)
        writer.writeheader()
        for index in range(len(daily.get("time", []))):
            writer.writerow({field: _safe_spreadsheet_cell(_daily_value(daily, field, index)) for field in fields})
        return Response(output.getvalue(), media_type="text/csv", headers={"Content-Disposition": f'attachment; filename="{filename}.csv"'})
    if format == "xlsx":
        workbook = Workbook()
        sheet = workbook.active
        sheet.title = "Weather"
        fields = list(daily.keys())
        sheet.append(fields)
        for index in range(len(daily.get("time", []))):
            sheet.append([
                _safe_spreadsheet_cell(_daily_value(daily, field, index))
                for field in fields
            ])
        sheet.freeze_panes = "A2"
        sheet.auto_filter.ref = sheet.dimensions
        output_bytes = io.BytesIO()
        workbook.save(output_bytes)
        return Response(
            output_bytes.getvalue(),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f'attachment; filename="{filename}.xlsx"'},
        )
    if format == "pdf":
        output_bytes = io.BytesIO()
        pdf = canvas.Canvas(output_bytes, pagesize=A4)
        width, height = A4
        pdf.setTitle(record.title)
        pdf.setFont("Helvetica-Bold", 18)
        pdf.drawString(48, height - 56, record.title[:70])
        pdf.setFont("Helvetica", 10)
        pdf.drawString(48, height - 78, f"{record.start_date} to {record.end_date}")
        pdf.drawString(48, height - 94, f"Provider: {record.provider} · {record.data_type}")
        y = height - 124
        pdf.setFont("Helvetica-Bold", 9)
        pdf.drawString(48, y, "Date")
        pdf.drawString(155, y, "Min °C")
        pdf.drawString(225, y, "Max °C")
        pdf.drawString(300, y, "Precipitation mm")
        pdf.setFont("Helvetica", 9)
        for index, day in enumerate(daily.get("time", [])):
            y -= 16
            if y < 48:
                pdf.showPage()
                y = height - 52
            pdf.drawString(48, y, str(day))
            pdf.drawString(155, y, str(_daily_value(daily, "temperature_2m_min", index)))
            pdf.drawString(225, y, str(_daily_value(daily, "temperature_2m_max", index)))
            pdf.drawString(300, y, str(_daily_value(daily, "precipitation_sum", index)))
        pdf.setFont("Helvetica-Oblique", 8)
        pdf.drawString(48, 30, "Generated by SkySense AI · Planning information, not a safety guarantee")
        pdf.save()
        return Response(
            output_bytes.getvalue(),
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{filename}.pdf"'},
        )
    if format == "xml":
        rows = "".join(f"<day><date>{escape(str(day))}</date></day>" for day in daily.get("time", []))
        body = f'<?xml version="1.0"?><weather-record provider={quoteattr(record.provider)}>{rows}</weather-record>'
        return Response(body, media_type="application/xml", headers={"Content-Disposition": f'attachment; filename="{filename}.xml"'})
    lines = [f"# {record.title}", "", f"- Location: {record.location_name}", f"- Period: {record.start_date} to {record.end_date}", f"- Provider: {record.provider}", "", "| Date | Min °C | Max °C | Precipitation mm |", "|---|---:|---:|---:|"]
    for i, day in enumerate(daily.get("time", [])):
        lines.append(f"| {day} | {_daily_value(daily, 'temperature_2m_min', i)} | {_daily_value(daily, 'temperature_2m_max', i)} | {_daily_value(daily, 'precipitation_sum', i)} |")
    return Response("\n".join(lines), media_type="text/markdown", headers={"Content-Disposition": f'attachment; filename="{filename}.md"'})


@router.post("/assistant", tags=["intelligence"])
async def assistant(payload: CopilotRequest) -> dict:
    try:
        weather = await provider.forecast(payload.location.latitude, payload.location.longitude, 7)
    except WeatherProviderError as exc:
        raise _provider_http_error(exc) from exc
    return fallback_answer(payload.question, weather)


@router.get("/activities/recommendation", tags=["intelligence"])
async def activity(
    latitude: Latitude,
    longitude: Longitude,
    activity: str = Query("walking", min_length=2, max_length=40),
) -> dict:
    try:
        weather = await provider.forecast(latitude, longitude, 1)
    except WeatherProviderError as exc:
        raise _provider_http_error(exc) from exc
    return {**activity_score(weather.get("current", {}), activity), "source": weather.get("provenance")}

