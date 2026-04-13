from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import JSONResponse
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import get_db
from app.models.user import User
from app.models.api_key import UserAPIKey
from app.models.draft import Draft
from app.schemas.settings import VisionCaptionRequest
from app.core.deps import get_current_user
from app.core.security import decrypt_api_key
from app.services import openai_service
import aiofiles
import os
import uuid
from app.core.config import settings as app_settings

router = APIRouter(prefix="/caption", tags=["Caption Master"])


def _get_key(api_keys, service: str):
    for k in api_keys:
        if k.service == service:
            try:
                return decrypt_api_key(k.encrypted_key)
            except Exception:
                return None
    
    # Fallback to global .env keys if the user hasn't added a personal one
    fallback_keys = {
        "openai": app_settings.OPENAI_API_KEY,
        "tavily": app_settings.TAVILY_API_KEY,
        "serp": app_settings.SERP_API_KEY,
        "newsapi": app_settings.NEWS_API_KEY,
    }
    return fallback_keys.get(service)


@router.post("/analyze")
async def analyze_media(
    body: VisionCaptionRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Analyze media URLs with GPT-4o Vision and generate captions."""
    result = await db.execute(
        select(UserAPIKey).where(UserAPIKey.user_id == current_user.id)
    )
    openai_key = _get_key(result.scalars().all(), "openai")
    if not openai_key:
        raise HTTPException(400, "OpenAI API key not configured.")

    if len(body.media_urls) > 10:
        raise HTTPException(400, "Maximum 10 media items allowed.")

    captions = await openai_service.analyze_media_for_caption(
        body.media_urls, body.platform, api_key=openai_key
    )
    return {"captions": captions}


@router.post("/upload")
async def upload_media(
    files: List[UploadFile] = File(...),
    current_user: User = Depends(get_current_user),
):
    """Upload local media files and return their public URLs."""
    if len(files) > 10:
        raise HTTPException(400, "Maximum 10 files allowed.")

    upload_dir = os.path.join(app_settings.UPLOAD_DIR, str(current_user.id))
    os.makedirs(upload_dir, exist_ok=True)

    urls = []
    for file in files:
        ext = os.path.splitext(file.filename)[1] if file.filename else ".bin"
        filename = f"{uuid.uuid4().hex}{ext}"
        filepath = os.path.join(upload_dir, filename)
        async with aiofiles.open(filepath, "wb") as f:
            content = await file.read()
            await f.write(content)
        urls.append(f"/uploads/{current_user.id}/{filename}")

    return {"urls": urls}


@router.post("/to-draft")
async def captions_to_draft(
    image_url: str,
    caption: str,
    platform: Optional[str] = "instagram",
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Push a caption+image combo directly to drafts."""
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
