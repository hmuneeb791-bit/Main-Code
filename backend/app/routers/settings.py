from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, delete
from app.db.session import get_db
from app.models.user import User
from app.models.api_key import UserAPIKey
from app.schemas.settings import APIKeyUpsert, ProfileUpdate
from app.core.deps import get_current_user
from app.core.security import encrypt_api_key, decrypt_api_key, hash_password

router = APIRouter(prefix="/settings", tags=["Settings"])

SERVICES = ["socialpilot", "openai", "tavily", "newsapi", "serp"]


@router.get("/keys")
async def get_api_keys(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(UserAPIKey).where(UserAPIKey.user_id == current_user.id)
    )
    rows = result.scalars().all()
    masked = {}
    for row in rows:
        try:
            raw = decrypt_api_key(row.encrypted_key)
            # Mask: show first 4 chars + *** + last 4
            if len(raw) > 8:
                masked[row.service] = raw[:4] + "***" + raw[-4:]
            else:
                masked[row.service] = "***"
        except Exception:
            masked[row.service] = "***"
    return {"keys": masked}


@router.put("/keys")
async def upsert_api_key(
    body: APIKeyUpsert,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if body.service not in SERVICES:
        raise HTTPException(400, f"Unknown service. Allowed: {SERVICES}")

    result = await db.execute(
        select(UserAPIKey).where(
            and_(UserAPIKey.user_id == current_user.id, UserAPIKey.service == body.service)
        )
    )
    existing = result.scalar_one_or_none()
    encrypted = encrypt_api_key(body.key)

    if existing:
        existing.encrypted_key = encrypted
    else:
        new_key = UserAPIKey(
            user_id=current_user.id,
            service=body.service,
            encrypted_key=encrypted,
        )
        db.add(new_key)

    return {"message": f"{body.service} API key saved successfully."}


@router.delete("/keys/{service}")
async def delete_api_key(
    service: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await db.execute(
        delete(UserAPIKey).where(
            and_(UserAPIKey.user_id == current_user.id, UserAPIKey.service == service)
        )
    )
    return {"message": f"{service} key removed."}


@router.put("/profile")
async def update_profile(
    body: ProfileUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if body.username:
        current_user.username = body.username
    if body.email:
        current_user.email = body.email
    if body.password:
        current_user.hashed_password = hash_password(body.password)

    await db.flush()
    await db.refresh(current_user)
    return {
        "id": current_user.id,
        "email": current_user.email,
        "username": current_user.username,
    }


@router.delete("/account")
async def delete_account(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await db.delete(current_user)
    return {"message": "Account deleted successfully."}
