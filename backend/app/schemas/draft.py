from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class DraftCreate(BaseModel):
    image_url: Optional[str] = None
    caption: Optional[str] = None
    source_url: Optional[str] = None
    platform: str = "twitter"


class DraftUpdate(BaseModel):
    image_url: Optional[str] = None
    caption: Optional[str] = None
    source_url: Optional[str] = None
    platform: Optional[str] = None
    status: Optional[str] = None


class ScheduleRequest(BaseModel):
    scheduled_at: datetime   # Sent as UTC ISO string from frontend
    platform: Optional[str] = None


class AIScheduleRequest(BaseModel):
    draft_id: int
    caption: Optional[str] = None


class PublishLogOut(BaseModel):
    id: int
    draft_id: int
    published_at: Optional[datetime]
    status: str
    error_message: Optional[str]

    class Config:
        from_attributes = True


class DraftOut(BaseModel):
    id: int
    image_url: Optional[str]
    caption: Optional[str]
    source_url: Optional[str]
    platform: str
    status: str
    scheduled_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class DraftStats(BaseModel):
    scheduled: int
    published: int
    failed: int
    draft: int
