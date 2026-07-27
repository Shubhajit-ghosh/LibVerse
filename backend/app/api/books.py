from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc, asc
from typing import List, Optional
from jose import jwt, JWTError

from app.core.database import get_db
from app.core.config import settings
from app.models.book import Book, Genre, Author
from app.models.interaction import Rating, UserBookInteraction, SavedBook, ReadingHistory
from app.models.user import User
from app.schemas.book import BookSchema, BookListResponse, GenreSchema
from app.api.auth import oauth2_scheme

router = APIRouter(prefix="/books", tags=["books"])

def get_current_user_optional(request: Request, db: Session = Depends(get_db)) -> Optional[User]:
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        return None
    token = auth_header.split(" ")[1]
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id_str: str = payload.get("sub")
        if user_id_str is None:
            return None
        user_id = int(user_id_str)
        return db.query(User).filter(User.id == user_id).first()
    except (JWTError, ValueError):
        return None

@router.get("/genres", response_model=List[GenreSchema])
def get_all_genres(db: Session = Depends(get_db)):
    """
    Get all available genres in the system.
    """
    return db.query(Genre).order_by(Genre.name).all()

@router.get("", response_model=BookListResponse)
def get_books(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    search: Optional[str] = Query(None),
    genre: Optional[str] = Query(None),
    sort_by: str = Query("ratings_count", pattern="^(ratings_count|average_rating|title|pages)$"),
    sort_order: str = Query("desc", pattern="^(asc|desc)$"),
    db: Session = Depends(get_db)
):
    """
    Retrieve and paginate books with optional search query, genre filtering, and custom sorting.
    """
    query = db.query(Book)
    
    # 1. Apply search filter (title, authors, description)
    if search:
        search_filter = f"%{search}%"
        query = query.join(Book.authors).filter(
            or_(
                Book.title.like(search_filter),
                Author.name.like(search_filter),
                Book.description.like(search_filter)
            )
        )
        
    # 2. Apply genre filter
    if genre:
        query = query.join(Book.genres).filter(Genre.name == genre.lower())
        
    # 3. Get total count (before pagination)
    total_count = query.distinct().count()
    
    # 4. Apply sorting
    order_col = getattr(Book, sort_by)
    if sort_order == "desc":
        query = query.order_by(desc(order_col))
    else:
        query = query.order_by(asc(order_col))
        
    # 5. Apply pagination
    offset = (page - 1) * size
    books = query.distinct().offset(offset).limit(size).all()
    
    return {
        "books": books,
        "total": total_count,
        "page": page,
        "size": size
    }

@router.get("/{book_id}")
def get_book_details(
    book_id: int, 
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_current_user_optional)
):
    """
    Get comprehensive details for a specific book.
    If authenticated, returns the user's specific interactions (rating, saved, liked, reading status).
    """
    book = db.query(Book).filter(Book.id == book_id).first()
    if not book:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Book not found"
        )
        
    # Serialize relationships
    book_data = {
        "id": book.id,
        "title": book.title,
        "description": book.description,
        "isbn": book.isbn,
        "isbn13": book.isbn13,
        "image_url": book.image_url,
        "average_rating": book.average_rating,
        "ratings_count": book.ratings_count,
        "pages": book.pages,
        "publication_year": book.publication_year,
        "publish_date": book.publish_date,
        "authors": [{"id": a.id, "name": a.name} for a in book.authors],
        "genres": [{"id": g.id, "name": g.name} for g in book.genres]
    }
    
    # User-specific interaction data
    user_state = {
        "user_rating": None,
        "is_saved": False,
        "is_liked": False,
        "reading_status": None,
        "reading_progress": 0
    }
    
    if user:
        # Check rating
        rating_obj = db.query(Rating).filter(
            Rating.user_id == user.id, 
            Rating.book_id == book_id
        ).first()
        if rating_obj:
            user_state["user_rating"] = rating_obj.rating
            
        # Check if saved
        saved_obj = db.query(SavedBook).filter(
            SavedBook.user_id == user.id, 
            SavedBook.book_id == book_id
        ).first()
        user_state["is_saved"] = saved_obj is not None
        
        # Check if liked
        liked_obj = db.query(UserBookInteraction).filter(
            UserBookInteraction.user_id == user.id,
            UserBookInteraction.book_id == book_id,
            UserBookInteraction.interaction_type == "like"
        ).first()
        user_state["is_liked"] = liked_obj is not None
        
        # Check reading history
        reading_obj = db.query(ReadingHistory).filter(
            ReadingHistory.user_id == user.id,
            ReadingHistory.book_id == book_id
        ).first()
        if reading_obj:
            user_state["reading_status"] = reading_obj.status
            user_state["reading_progress"] = reading_obj.progress
            
    return {
        "book": book_data,
        "user_state": user_state
    }
