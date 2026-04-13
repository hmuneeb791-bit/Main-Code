from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class Article(BaseModel):
    title: str
    url: str
    source: Optional[str] = None
    published_at: Optional[str] = None
    snippet: Optional[str] = None


class NewsSearchRequest(BaseModel):
    topic: str
    num_results: int = 5


class RadarStartRequest(BaseModel):
    topic: str
    duration_seconds: int = 300   # countdown duration; fetch fires when it hits 0


class NewsResultOut(BaseModel):
    id: int
    topic: str
    articles: List[Article]
    summary: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True
