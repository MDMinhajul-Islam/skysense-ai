from app.core.database import async_engine_configuration


def test_asyncpg_sslmode_is_passed_as_asyncpg_ssl_argument():
    url, options = async_engine_configuration(
        "postgresql+asyncpg://weather:secret@example.test/skysense?sslmode=require"
    )

    assert "sslmode" not in url.query
    assert options == {"pool_pre_ping": True, "connect_args": {"ssl": "require"}}


def test_sqlite_configuration_is_unchanged():
    url, options = async_engine_configuration("sqlite+aiosqlite:///./test.db")

    assert url.drivername == "sqlite+aiosqlite"
    assert options == {"pool_pre_ping": True}
