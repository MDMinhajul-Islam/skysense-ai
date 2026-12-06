from uuid import UUID

from fastapi import Depends, Header, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import decode_access_token
from app.models import User

bearer = HTTPBearer(auto_error=False)


async def current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: AsyncSession = Depends(get_db),
) -> User | None:
    if not credentials:
        return None
    user_id = decode_access_token(credentials.credentials)
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    user = await db.get(User, user_id)
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Inactive account")
    return user


async def identity(
    user: User | None = Depends(current_user),
    x_guest_id: str | None = Header(default=None, max_length=64),
) -> tuple[UUID | None, str | None]:
    if user:
        return user.id, None
    if not x_guest_id:
        raise HTTPException(status_code=400, detail="X-Guest-ID is required for guest records")
    try:
        guest_id = str(UUID(x_guest_id))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="X-Guest-ID must be a valid UUID") from exc
    return None, guest_id

