from pydantic import BaseModel
from typing import List, Optional

class AuthorSchema(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True

class GenreSchema(BaseModel):
    id: int
    name: str

    class Config:
        from_attributes = True

class BookSchema(BaseModel):
    id: int
    title: str
    description: Optional[str] = ""
    isbn: Optional[str] = ""
    isbn13: Optional[str] = ""
    image_url: Optional[str] = ""
    average_rating: float
    ratings_count: int
    pages: int
    publication_year: int
    publish_date: Optional[str] = ""
    
    # Nested relations
    authors: List[AuthorSchema] = []
    genres: List[GenreSchema] = []

    class Config:
        from_attributes = True

class BookListResponse(BaseModel):
    books: List[BookSchema]
    total: int
    page: int
    size: int
