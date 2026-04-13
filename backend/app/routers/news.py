from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import get_db
from app.models.user import User
from app.models.api_key import UserAPIKey
from app.models.news import NewsResult
from app.schemas.news import NewsSearchRequest, NewsResultOut
from app.core.deps import get_current_user
from app.core.security import decrypt_api_key
from app.services import news_service
import json

router = APIRouter(prefix="/news", tags=["News"])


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


@router.post("/search", response_model=NewsResultOut)
async def search_news(
    body: NewsSearchRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Load user API keys
    result = await db.execute(
        select(UserAPIKey).where(UserAPIKey.user_id == current_user.id)
    )
    api_keys = result.scalars().all()

    tavily_key = _get_key(api_keys, "tavily")
    newsapi_key = _get_key(api_keys, "newsapi")
    serp_key = _get_key(api_keys, "serp")
    openai_key = _get_key(api_keys, "openai")

    if not any([tavily_key, newsapi_key, serp_key]):
        raise HTTPException(
            status_code=400,
            detail="No news API keys configured. Please add Tavily, NewsAPI, or SERP keys in Settings.",
        )

    data = await news_service.fetch_news(
        topic=body.topic,
        num_results=body.num_results,
        tavily_key=tavily_key,
        newsapi_key=newsapi_key,
        serp_key=serp_key,
        openai_key=openai_key,
    )

    news_record = NewsResult(
        user_id=current_user.id,
        topic=body.topic,
        articles=data["articles"],
        summary=data["summary"],
    )
    db.add(news_record)
    await db.flush()
    await db.refresh(news_record)
    return news_record


@router.get("/history", response_model=list[NewsResultOut])
async def news_history(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(NewsResult)
        .where(NewsResult.user_id == current_user.id)
        .order_by(NewsResult.created_at.desc())
        .limit(20)
    )
    return result.scalars().all()
