from functools import lru_cache

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=(".env", "../.env"), extra="ignore")

    app_name: str = "SkySense AI"
    environment: str = "development"
    api_prefix: str = "/api/v1"
    database_url: str = "sqlite+aiosqlite:///./skysense.db"
    redis_url: str | None = None
    secret_key: str = "development-only-secret-key-change-me"
    access_token_expire_minutes: int = 1440
    cors_origins: list[str] = Field(default=["http://localhost:3000"])
    open_meteo_base_url: str = "https://api.open-meteo.com"
    open_meteo_geocoding_url: str = "https://geocoding-api.open-meteo.com"
    open_meteo_air_quality_url: str = "https://air-quality-api.open-meteo.com"
    open_meteo_archive_url: str = "https://archive-api.open-meteo.com"
    open_meteo_api_key: str | None = None
    open_meteo_commercial: bool = False
    llm_provider: str = "disabled"
    llm_api_key: str | None = None
    max_request_bytes: int = 1_048_576

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_origins(cls, value: object) -> object:
        if isinstance(value, str) and not value.startswith("["):
            return [item.strip() for item in value.split(",") if item.strip()]
        return value

    @model_validator(mode="after")
    def validate_production_security(self) -> "Settings":
        if self.environment.lower() in {"production", "prod"}:
            if self.secret_key == "development-only-secret-key-change-me" or len(self.secret_key) < 32:
                raise ValueError("Production SECRET_KEY must be unique and at least 32 characters")
            if "*" in self.cors_origins:
                raise ValueError("Wildcard CORS origins are not allowed in production")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()

