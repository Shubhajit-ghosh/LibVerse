from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import List, Optional

class UserResponse(BaseModel):
    id: int
    username: str
    email: EmailStr
    created_at: datetime

    class Config:
        from_attributes = True

class UserPreferenceSchema(BaseModel):
    genre_name: str
    preference_score: float

class UserProfileDetails(BaseModel):
    user: UserResponse
    favorite_genres: List[str]
    read_count: int
    saved_count: int
    rated_count: int

class OnboardingData(BaseModel):
    favorite_genres: List[str]
    favorite_books: List[int]
