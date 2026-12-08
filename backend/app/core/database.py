from collections.abc import AsyncIterator
from typing import Any

from sqlalchemy.engine import URL, make_url
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings


def async_engine_configuration(database_url: str) -> tuple[URL, dict[str, Any]]:
    """Translate PostgreSQL URL options into the asyncpg connection API."""
    url = make_url(database_url)
    options: dict[str, Any] = {"pool_pre_ping": True}

    if url.drivername == "postgresql+asyncpg" and (ssl_mode := url.query.get("sslmode")):
        url = url.difference_update_query(["sslmode"])
        options["connect_args"] = {"ssl": ssl_mode}

    return url, options


database_url, engine_options = async_engine_configuration(settings.database_url)
engine = create_async_engine(database_url, **engine_options)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)


async def get_db() -> AsyncIterator[AsyncSession]:
    async with SessionLocal() as session:
        yield session

