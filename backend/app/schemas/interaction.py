from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class RatingCreate(BaseModel):
    book_id: int
    rating: int = Field(..., ge=1, le=5)

class RatingResponse(BaseModel):
    id: int
    user_id: int
    book_id: int
    rating: int
    created_at: datetime

    class Config:
        from_attributes = True

class InteractionCreate(BaseModel):
    book_id: int
    interaction_type: str = Field(..., pattern="^(view|like|save|read)$")

class SavedBookResponse(BaseModel):
    id: int
    user_id: int
    book_id: int
    created_at: datetime

    class Config:
        from_attributes = True

class ReadingHistoryCreate(BaseModel):
    book_id: int
    status: str = Field(..., pattern="^(reading|completed|dropped)$")
    progress: int = Field(0, ge=0)

class ReadingHistoryResponse(BaseModel):
    id: int
    user_id: int
    book_id: int
    status: str
    progress: int
    updated_at: datetime

    class Config:
        from_attributes = True
