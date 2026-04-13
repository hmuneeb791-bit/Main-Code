from pydantic import BaseModel
from typing import Optional, Dict


class APIKeyUpsert(BaseModel):
    service: str
    key: str


class APIKeysOut(BaseModel):
    keys: Dict[str, str]   # service -> masked key ("sk-...***")


class ProfileUpdate(BaseModel):
    username: Optional[str] = None
    email: Optional[str] = None
    password: Optional[str] = None


class ImageGenerateRequest(BaseModel):
    prompt: str
    style: Optional[str] = "vivid"
    size: Optional[str] = "1024x1024"


class CaptionGenerateRequest(BaseModel):
    topic: str
    article_snippet: Optional[str] = None
    platform: Optional[str] = "instagram"


class FullPostRequest(BaseModel):
    topic: str
    article_snippet: Optional[str] = None
    source_url: Optional[str] = None
    platform: str = "instagram"


class StudioGenerateRequest(BaseModel):
    prompt: str
    logo_urls: Optional[list] = []
    style: Optional[str] = "modern"


class VisionCaptionRequest(BaseModel):
    media_urls: list   # up to 10 URLs
    platform: Optional[str] = "instagram"
