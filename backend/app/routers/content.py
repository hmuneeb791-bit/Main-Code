from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import get_db
from app.models.user import User
from app.models.api_key import UserAPIKey
from app.models.draft import Draft
from app.schemas.settings import ImageGenerateRequest, CaptionGenerateRequest, FullPostRequest
from app.schemas.draft import DraftOut
from app.core.deps import get_current_user
from app.core.security import decrypt_api_key
from app.services import openai_service

router = APIRouter(prefix="/content", tags=["Content"])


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


async def _load_openai_key(db, user_id):
    result = await db.execute(
        select(UserAPIKey).where(UserAPIKey.user_id == user_id)
    )
    return _get_key(result.scalars().all(), "openai")


@router.post("/image")
async def generate_image(
    body: ImageGenerateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    openai_key = await _load_openai_key(db, current_user.id)
    if not openai_key:
        raise HTTPException(400, "OpenAI API key not configured in Settings.")
    try:
        url = await openai_service.generate_image(body.prompt, api_key=openai_key, style=body.style, size=body.size)
        return {"image_url": url}
    except Exception as e:
        raise HTTPException(500, f"Image generation failed: {str(e)}")


@router.post("/caption")
async def generate_caption(
    body: CaptionGenerateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    openai_key = await _load_openai_key(db, current_user.id)
    if not openai_key:
        raise HTTPException(400, "OpenAI API key not configured in Settings.")
    try:
        caption = await openai_service.generate_caption(
            body.topic, body.article_snippet, body.platform, api_key=openai_key
        )
        return {"caption": caption}
    except Exception as e:
        raise HTTPException(500, f"Caption generation failed: {str(e)}")


@router.post("/full-post", response_model=DraftOut)
async def create_full_post(
    body: FullPostRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    openai_key = await _load_openai_key(db, current_user.id)
    if not openai_key:
        raise HTTPException(400, "OpenAI API key not configured in Settings.")

    try:
        image_url = await openai_service.generate_image(
            prompt=f"Social media visual for: {body.topic}",
            api_key=openai_key,
        )
        caption = await openai_service.generate_caption(
            body.topic, body.article_snippet, body.platform, api_key=openai_key
        )
    except Exception as e:
        raise HTTPException(500, f"Full post generation failed: {str(e)}")

    draft = Draft(
        user_id=current_user.id,
        image_url=image_url,
        caption=caption,
        source_url=body.source_url,
        platform=body.platform,
        status="draft",
    )
    db.add(draft)
    await db.flush()
    await db.refresh(draft)
    return draft


from pydantic import BaseModel

class ToDraftRequest(BaseModel):
    image_url: str
    caption: str
    source_url: Optional[str] = None
    platform: Optional[str] = "instagram"

@router.post("/to-draft", response_model=DraftOut)
async def content_to_draft(
    body: ToDraftRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Push a generated content piece (image+caption) to drafts."""
    draft = Draft(
        user_id=current_user.id,
        image_url=body.image_url,
        caption=body.caption,
        source_url=body.source_url,
        platform=body.platform,
        status="draft",
    )
    db.add(draft)
    await db.flush()
    await db.refresh(draft)
    return draft
