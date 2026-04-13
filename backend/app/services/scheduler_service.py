import asyncio
import logging
from datetime import datetime, timezone
from sqlalchemy import select, and_
from app.db.session import AsyncSessionLocal
from app.models.draft import Draft, PublishLog
from app.models.api_key import UserAPIKey
from app.core.security import decrypt_api_key
from app.services import socialpilot_service

logger = logging.getLogger(__name__)


async def check_and_publish_scheduled():
    """
    Called by APScheduler every 60 seconds.
    Finds drafts with status='scheduled' and scheduled_at <= now (UTC),
    publishes them via SocialPilot, and updates their status.
    """
    logger.info("Scheduler: checking for pending scheduled posts...")
    now_utc = datetime.now(timezone.utc).replace(tzinfo=None)

    async with AsyncSessionLocal() as db:
        try:
            result = await db.execute(
                select(Draft).where(
                    and_(
                        Draft.status == "scheduled",
                        Draft.scheduled_at <= now_utc,
                    )
                )
            )
            due_drafts = result.scalars().all()
            logger.info(f"Scheduler: found {len(due_drafts)} due posts.")

            for draft in due_drafts:
                await _publish_draft(db, draft)

            await db.commit()
        except Exception as e:
            logger.error(f"Scheduler error: {e}")
            await db.rollback()


async def _publish_draft(db, draft: Draft):
    """Attempt to publish a single draft via SocialPilot."""
    log = PublishLog(draft_id=draft.id)
    try:
        # Get user's SocialPilot API token
        key_result = await db.execute(
            select(UserAPIKey).where(
                and_(
                    UserAPIKey.user_id == draft.user_id,
                    UserAPIKey.service == "socialpilot",
                )
            )
        )
        key_row = key_result.scalar_one_or_none()
        if not key_row:
            raise ValueError("No SocialPilot API token configured for this user.")

        access_token = decrypt_api_key(key_row.encrypted_key)

        # Get profiles from SocialPilot
        profiles = await socialpilot_service.get_social_pilot_profiles(access_token)
        if not profiles:
            raise ValueError("No SocialPilot profiles connected.")
        
        # SocialPilot might return list of objects or direct strings
        profile_id = str(profiles[0].get("id") or profiles[0].get("profile_id"))
        
        result = await socialpilot_service.publish_now_social_pilot(
            api_token=access_token,
            profile_ids=[profile_id],
            content=draft.caption or "",
            media_urls=[draft.image_url] if draft.image_url else None
        )

        if result.get("status") == "error" or result.get("mocked"):
            # API rejected or connection failed (or sandbox/mock run which we treat as failed for visibility)
            error_detail = result.get("details", "Unknown API error (mocked/sandbox rejection)")
            raise ValueError(f"SocialPilot API rejected/failed: {error_detail}")

        # Update draft with remote ID
        draft.external_post_id = result.get("post_id")
        draft.status = "published"
        log.status = "published"
        log.published_at = datetime.utcnow()
        logger.info(f"Scheduler: draft {draft.id} published successfully with remote ID: {draft.external_post_id}")

    except Exception as e:
        draft.status = "failed"
        log.status = "failed"
        log.error_message = str(e)
        logger.error(f"Scheduler: failed to publish draft {draft.id}: {e}")

    db.add(log)
