from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from app.db.base import Base


class Draft(Base):
    __tablename__ = "drafts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    image_url = Column(String, nullable=True)
    caption = Column(Text, nullable=True)
    source_url = Column(String, nullable=True)
    platform = Column(String, default="twitter")   # twitter, instagram, facebook, linkedin
    status = Column(String, default="draft")        # draft | scheduled | published | failed
    scheduled_at = Column(DateTime, nullable=True)  # UTC
    external_post_id = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="drafts")
    publish_logs = relationship("PublishLog", back_populates="draft", cascade="all, delete")


class PublishLog(Base):
    __tablename__ = "publish_logs"

    id = Column(Integer, primary_key=True, index=True)
    draft_id = Column(Integer, ForeignKey("drafts.id"), nullable=False)
    published_at = Column(DateTime, nullable=True)
    status = Column(String, default="published")   # published | failed
    error_message = Column(Text, nullable=True)

    draft = relationship("Draft", back_populates="publish_logs")
