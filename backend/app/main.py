import hashlib
from uuid import uuid4

import structlog
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.ai.api import router as ai_router
from app.api import router
from app.core.config import settings
from app.core.redis_client import consume_rate_limit

logger = structlog.get_logger()


class RequestContextMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        request_id = request.headers.get("X-Request-ID", str(uuid4()))
        content_length = request.headers.get("content-length")
        if content_length and content_length.isdigit() and int(content_length) > settings.max_request_bytes:
            return JSONResponse(
                status_code=413,
                content={"detail": "Request body is too large", "request_id": request_id},
            )
        rate_result: tuple[int, int] | None = None
        if request.url.path.startswith(settings.api_prefix):
            authorization = request.headers.get("authorization", "")
            guest_id = request.headers.get("x-guest-id", "")
            client_host = request.client.host if request.client else "unknown"
            identity = authorization or guest_id or client_host
            identity_hash = hashlib.sha256(identity.encode("utf-8")).hexdigest()[:24]
            auth_scope = request.url.path.endswith(("/auth/login", "/auth/register"))
            ai_scope = "/ai/" in request.url.path or "/conversations" in request.url.path
            limit = settings.auth_rate_limit_requests if auth_scope else settings.ai_rate_limit_requests if ai_scope else settings.rate_limit_requests
            scope = "auth" if auth_scope else "ai" if ai_scope else "api"
            rate_result = await consume_rate_limit(
                f"skysense:rate:{scope}:{identity_hash}",
                limit,
                settings.rate_limit_window_seconds,
            )
            if rate_result and rate_result[0] > limit:
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Rate limit exceeded", "request_id": request_id},
                    headers={"Retry-After": str(rate_result[1]), "X-RateLimit-Limit": str(limit)},
                )
        try:
            response = await call_next(request)
        except Exception:
            logger.exception("unhandled_error", request_id=request_id, path=request.url.path)
            return JSONResponse(status_code=500, content={"detail": "Unexpected server error", "request_id": request_id})
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        if rate_result:
            response.headers["X-RateLimit-Remaining"] = str(max(0, limit - rate_result[0]))
        if settings.environment.lower() in {"production", "prod"}:
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        return response


app = FastAPI(
    title="SkySense AI API", version="1.0.0",
    description="Weather intelligence API by Md. Minhajul Islam",
)
app.add_middleware(RequestContextMiddleware)
app.add_middleware(
    CORSMiddleware, allow_origins=settings.cors_origins, allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE"], allow_headers=["Authorization", "Content-Type", "X-Guest-ID", "X-Request-ID"],
)
app.include_router(router, prefix=settings.api_prefix)
app.include_router(ai_router, prefix=settings.api_prefix)


@app.get("/", include_in_schema=False)
async def root() -> dict[str, str]:
    return {"name": settings.app_name, "docs": "/docs"}

