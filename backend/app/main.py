import os
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger

from app.core.config import settings
from app.db.session import engine
from app.db.base import Base

# Import all models so Base.metadata picks them up
from app.models import user, api_key, news, draft  # noqa: F401

from app.routers import auth, news as news_router, content, caption, studio, drafts
from app.routers import settings as settings_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

scheduler = AsyncIOScheduler()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create DB tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logger.info("Database tables created/verified.")

    # Ensure upload directory exists
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

    # Start APScheduler — check for due posts every 60 seconds
    from app.services.scheduler_service import check_and_publish_scheduled
    scheduler.add_job(
        check_and_publish_scheduled,
        trigger=IntervalTrigger(seconds=60),
        id="publish_scheduler",
        replace_existing=True,
    )
    scheduler.start()
    logger.info("APScheduler started.")

    yield

    scheduler.shutdown()
    logger.info("APScheduler stopped.")


app = FastAPI(
    title="AI Social Media SaaS API",
    version="1.0.0",
    description="Multi-tenant AI-driven social media management platform",
    lifespan=lifespan,
)

# CORS — must be added before any other middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        settings.FRONTEND_URL,
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# Static file serving for uploads
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Routers
app.include_router(auth.router, prefix="/api")
app.include_router(news_router.router, prefix="/api")
app.include_router(content.router, prefix="/api")
app.include_router(caption.router, prefix="/api")
app.include_router(studio.router, prefix="/api")
app.include_router(drafts.router, prefix="/api")
app.include_router(settings_router.router, prefix="/api")


@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "AI Social Media SaaS"}
