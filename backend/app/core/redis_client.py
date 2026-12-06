import json
from typing import Any

from redis.asyncio import Redis
from redis.exceptions import RedisError

from app.core.config import settings

_client: Redis | None = None


def redis_configured() -> bool:
    return bool(settings.redis_url)


def _redis() -> Redis | None:
    global _client
    if not settings.redis_url:
        return None
    if _client is None:
        _client = Redis.from_url(
            settings.redis_url,
            encoding="utf-8",
            decode_responses=True,
            socket_connect_timeout=0.5,
            socket_timeout=0.5,
        )
    return _client


async def redis_ping() -> bool:
    client = _redis()
    if client is None:
        return False
    try:
        return bool(await client.ping())
    except RedisError:
        return False


async def cache_get_json(key: str) -> dict[str, Any] | None:
    client = _redis()
    if client is None:
        return None
    try:
        raw = await client.get(key)
        value = json.loads(raw) if raw else None
        return value if isinstance(value, dict) else None
    except (RedisError, ValueError, TypeError):
        return None


async def cache_set_json(key: str, value: dict[str, Any], ttl_seconds: int) -> None:
    client = _redis()
    if client is None:
        return
    try:
        await client.set(key, json.dumps(value, separators=(",", ":")), ex=ttl_seconds)
    except (RedisError, TypeError):
        return


async def consume_rate_limit(key: str, limit: int, window_seconds: int) -> tuple[int, int] | None:
    """Return current request count and retry seconds, or None when Redis is unavailable."""
    client = _redis()
    if client is None:
        return None
    script = """
    local count = redis.call('INCR', KEYS[1])
    if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
    local ttl = redis.call('TTL', KEYS[1])
    return {count, ttl}
    """
    try:
        result = await client.eval(script, 1, key, window_seconds)
        count, ttl = int(result[0]), max(1, int(result[1]))
        return count, ttl
    except (RedisError, TypeError, ValueError, IndexError):
        return None
