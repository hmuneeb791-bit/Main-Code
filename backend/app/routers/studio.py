from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import get_db
from app.models.user import User
from app.models.api_key import UserAPIKey
from app.models.draft import Draft
from app.schemas.settings import StudioGenerateRequest
from app.core.deps import get_current_user
from app.core.security import decrypt_api_key
from app.services import openai_service
import aiofiles, os, uuid
from app.core.config import settings as app_settings

router = APIRouter(prefix="/studio", tags=["Design Studio"])


def _get_key(api_keys, service: str):
    from app.core.config import settings as app_settings
    from app.core.security import decrypt_api_key
    for k in api_keys:
        if k.service == service:
            try:
                return decrypt_api_key(k.encrypted_key)
            except Exception:
                return None
    fallback_keys = {
        "openai": app_settings.OPENAI_API_KEY,
        "tavily": app_settings.TAVILY_API_KEY,
        "serp": app_settings.SERP_API_KEY,
        "newsapi": app_settings.NEWS_API_KEY,
    }
    return fallback_keys.get(service)


@router.post("/generate")
async def studio_generate(
    body: StudioGenerateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Agent-based creative generation with logo context."""
    result = await db.execute(
        select(UserAPIKey).where(UserAPIKey.user_id == current_user.id)
    )
    openai_key = _get_key(result.scalars().all(), "openai")
    if not openai_key:
        raise HTTPException(400, "OpenAI API key not configured.")

    try:
        output = await openai_service.studio_agent_generate(
            prompt=body.prompt,
            logo_urls=body.logo_urls,
            style=body.style,
            api_key=openai_key,
        )
        return output
    except Exception as e:
        raise HTTPException(500, f"Studio generation failed: {str(e)}")


@router.post("/upload-logo")
async def upload_logos(
    files: List[UploadFile] = File(...),
    current_user: User = Depends(get_current_user),
):
    """Upload up to 5 logo files, returns accessible URLs."""
    if len(files) > 5:
        raise HTTPException(400, "Maximum 5 logos allowed.")

    upload_dir = os.path.join(app_settings.UPLOAD_DIR, str(current_user.id), "logos")
    os.makedirs(upload_dir, exist_ok=True)

    urls = []
    for file in files:
        ext = os.path.splitext(file.filename)[1] if file.filename else ".png"
        filename = f"logo_{uuid.uuid4().hex}{ext}"
        filepath = os.path.join(upload_dir, filename)
        async with aiofiles.open(filepath, "wb") as f:
            content = await file.read()
            await f.write(content)
        urls.append(f"/uploads/{current_user.id}/logos/{filename}")

    return {"logo_urls": urls}


@router.post("/to-draft")
async def studio_to_draft(
    image_url: str,
    caption: Optional[str] = None,
    platform: Optional[str] = "instagram",
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    draft = Draft(
        user_id=current_user.id,
        image_url=image_url,
        caption=caption,
        platform=platform,
        status="draft",
    )
    db.add(draft)
    await db.flush()
    await db.refresh(draft)
    return draft
