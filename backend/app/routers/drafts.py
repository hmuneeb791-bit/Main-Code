from fastapi import APIRouter, Depends, HTTPException
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from datetime import datetime, timezone
from app.db.session import get_db
from app.models.user import User
from app.models.api_key import UserAPIKey
from app.models.draft import Draft, PublishLog
from app.schemas.draft import DraftCreate, DraftUpdate, DraftOut, ScheduleRequest, PublishLogOut, DraftStats
from sqlalchemy import select, and_, func
from app.core.deps import get_current_user
from app.core.security import decrypt_api_key
from app.services import socialpilot_service, openai_service

router = APIRouter(prefix="/drafts", tags=["Drafts"])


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
        "socialpilot": app_settings.BUFFER_ACCESS_TOKEN, # Mapping based on earlier config
    }
    return fallback_keys.get(service)


@router.get("", response_model=List[DraftOut])
async def list_drafts(
    status: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Draft).where(Draft.user_id == current_user.id)
    if status:
        query = query.where(Draft.status == status)
    query = query.order_by(Draft.created_at.desc())
    result = await db.execute(query)
    return result.scalars().all()


@router.get("/stats", response_model=DraftStats)
async def get_draft_stats(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get counts of drafts by status for the current user.
    """
    # Using a single query with group_by for efficiency
    query = (
        select(Draft.status, func.count(Draft.id))
        .where(Draft.user_id == current_user.id)
        .group_by(Draft.status)
    )
    result = await db.execute(query)
    rows = result.all()
    
    stats = {"scheduled": 0, "published": 0, "failed": 0, "draft": 0}
    for status, count in rows:
        if status in stats:
            stats[status] = count
            
    return stats


@router.post("", response_model=DraftOut, status_code=201)
async def create_draft(
    body: DraftCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    draft = Draft(user_id=current_user.id, **body.model_dump())
    db.add(draft)
    await db.flush()
    await db.refresh(draft)
    return draft


@router.get("/{draft_id}", response_model=DraftOut)
async def get_draft(
    draft_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Draft).where(and_(Draft.id == draft_id, Draft.user_id == current_user.id))
    )
    draft = result.scalar_one_or_none()
    if not draft:
        raise HTTPException(404, "Draft not found")
    return draft


@router.patch("/{draft_id}", response_model=DraftOut)
async def update_draft(
    draft_id: int,
    body: DraftUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Draft).where(and_(Draft.id == draft_id, Draft.user_id == current_user.id))
    )
    draft = result.scalar_one_or_none()
    if not draft:
        raise HTTPException(404, "Draft not found")

    for field, value in body.model_dump(exclude_none=True).items():
        setattr(draft, field, value)
    draft.updated_at = datetime.utcnow()
    await db.flush()
    await db.refresh(draft)
    return draft


@router.delete("/{draft_id}", status_code=204)
async def delete_draft(
    draft_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Draft).where(and_(Draft.id == draft_id, Draft.user_id == current_user.id))
    )
    draft = result.scalar_one_or_none()
    if not draft:
        raise HTTPException(404, "Draft not found")
    await db.delete(draft)


@router.post("/{draft_id}/publish")
async def publish_now(
    draft_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Draft).where(and_(Draft.id == draft_id, Draft.user_id == current_user.id))
    )
    draft = result.scalar_one_or_none()
    if not draft:
        raise HTTPException(404, "Draft not found")

    key_result = await db.execute(
        select(UserAPIKey).where(UserAPIKey.user_id == current_user.id)
    )
    social_pilot_token = _get_key(key_result.scalars().all(), "socialpilot")
    if not social_pilot_token:
        raise HTTPException(400, "SocialPilot API token not configured in Settings.")

    log = PublishLog(draft_id=draft.id)
    try:
        profiles = await socialpilot_service.get_social_pilot_profiles(social_pilot_token)
        if not profiles:
            raise ValueError("No SocialPilot profiles connected.")
        
        # SocialPilot profile ID field
        profile_id = str(profiles[0].get("id") or profiles[0].get("profile_id"))

        result = await socialpilot_service.publish_now_social_pilot(
            api_token=social_pilot_token,
            profile_ids=[profile_id],
            content=draft.caption or "",
            media_urls=[draft.image_url] if draft.image_url else None
        )
        if result.get("mocked"):
            error_detail = result.get("original_error", "API sandbox rejection — post was NOT sent to the platform.")
            raise ValueError(f"SocialPilot API rejected the post: {error_detail}")
        draft.status = "published"
        log.status = "published"
        log.published_at = datetime.utcnow()
        db.add(log)
        await db.commit()
        return {"message": "Published successfully via SocialPilot"}
    except Exception as e:
        draft.status = "failed"
        log.status = "failed"
        log.error_message = str(e)
        db.add(log)
        await db.commit()
        
        # Unpack HTTPException if it is one to prevent '503: detail' string dumps
        err_msg = e.detail if hasattr(e, "detail") else str(e)
        raise HTTPException(status_code=500, detail=f"SocialPilot publishing failed: {err_msg}")


@router.post("/{draft_id}/schedule")
async def schedule_draft(
    draft_id: int,
    body: ScheduleRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Draft).where(and_(Draft.id == draft_id, Draft.user_id == current_user.id))
    )
    draft = result.scalar_one_or_none()
    if not draft:
        raise HTTPException(404, "Draft not found")

    # Store as UTC (frontend must send UTC)
    scheduled_utc = body.scheduled_at.replace(tzinfo=None)
    draft.scheduled_at = scheduled_utc
    draft.status = "scheduled"
    if body.platform:
        draft.platform = body.platform
    draft.updated_at = datetime.utcnow()
    await db.flush()
    await db.refresh(draft)
    return draft


@router.post("/{draft_id}/ai-schedule")
async def ai_schedule(
    draft_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Draft).where(and_(Draft.id == draft_id, Draft.user_id == current_user.id))
    )
    draft = result.scalar_one_or_none()
    if not draft:
        raise HTTPException(404, "Draft not found")

    key_result = await db.execute(
        select(UserAPIKey).where(UserAPIKey.user_id == current_user.id)
    )
    openai_key = _get_key(key_result.scalars().all(), "openai")
    if not openai_key:
        raise HTTPException(400, "OpenAI API key not configured.")

    try:
        optimal_time_str = await openai_service.ai_optimal_schedule(
            draft.caption, draft.platform, api_key=openai_key
        )
        # Parse the ISO string
        from datetime import datetime
        optimal_time = datetime.fromisoformat(optimal_time_str.replace("Z", "+00:00")).replace(tzinfo=None)
        draft.scheduled_at = optimal_time
        draft.status = "scheduled"
        draft.updated_at = datetime.utcnow()
        return {"scheduled_at_utc": optimal_time.isoformat(), "message": "AI optimal time set"}
    except Exception as e:
        raise HTTPException(500, f"AI scheduling failed: {str(e)}")


@router.post("/{draft_id}/repost")
async def repost_draft(
    draft_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Draft).where(and_(Draft.id == draft_id, Draft.user_id == current_user.id))
    )
    original = result.scalar_one_or_none()
    if not original:
        raise HTTPException(404, "Draft not found")

    new_draft = Draft(
        user_id=current_user.id,
        image_url=original.image_url,
        caption=original.caption,
        source_url=original.source_url,
        platform=original.platform,
        status="draft",
    )
    db.add(new_draft)
    await db.flush()
    await db.refresh(new_draft)
    return new_draft


@router.get("/logs/history", response_model=List[PublishLogOut])
async def publish_history(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(PublishLog)
        .join(Draft)
        .where(Draft.user_id == current_user.id)
        .order_by(PublishLog.published_at.desc())
        .limit(50)
    )
    return result.scalars().all()
