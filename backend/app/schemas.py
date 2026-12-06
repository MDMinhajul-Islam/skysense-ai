from datetime import date, datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator


class Location(BaseModel):
    name: str
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    country: str | None = None
    country_code: str | None = None
    admin1: str | None = None
    timezone: str = "UTC"


class RecordCreate(BaseModel):
    location: Location
    start_date: date
    end_date: date
    title: str | None = Field(default=None, max_length=120)
    notes: str | None = Field(default=None, max_length=2000)

    @model_validator(mode="after")
    def validate_range(self) -> "RecordCreate":
        if self.start_date > self.end_date:
            raise ValueError("start_date must be on or before end_date")
        if (self.end_date - self.start_date).days > 365:
            raise ValueError("date range cannot exceed 366 days")
        return self


class RecordUpdate(BaseModel):
    location: Location | None = None
    start_date: date | None = None
    end_date: date | None = None
    title: str | None = Field(default=None, max_length=120)
    notes: str | None = Field(default=None, max_length=2000)


class RecordRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    title: str
    location_name: str
    country_code: str | None
    latitude: float
    longitude: float
    timezone: str
    start_date: date
    end_date: date
    status: str
    provider: str
    data_type: str
    fetched_at: datetime
    weather_data: dict[str, Any]
    notes: str | None
    created_at: datetime
    updated_at: datetime


class RecordPage(BaseModel):
    items: list[RecordRead]
    total: int
    page: int
    page_size: int


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)
    display_name: str = Field(min_length=2, max_length=100)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class CopilotRequest(BaseModel):
    question: str = Field(min_length=2, max_length=500)
    location: Location

