from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime

from app.core.database import get_db
from app.models.book import Book
from app.models.interaction import Rating, UserBookInteraction, SavedBook, ReadingHistory
from app.models.user import User
from app.api.auth import get_current_user
from app.schemas.interaction import RatingCreate, RatingResponse, InteractionCreate, SavedBookResponse, ReadingHistoryCreate, ReadingHistoryResponse

router = APIRouter(tags=["interactions"])

@router.post("/ratings", response_model=RatingResponse)
def submit_rating(
    rating_in: RatingCreate, 
    db: Session = Depends(get_db), 
    user: User = Depends(get_current_user)
):
    """
    Submit or update a book rating (1-5 stars).
    Recalculates and updates the book's average rating and ratings count.
    """
    book = db.query(Book).filter(Book.id == rating_in.book_id).first()
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")
        
    # Check if user already rated this book
    rating = db.query(Rating).filter(
        Rating.user_id == user.id, 
        Rating.book_id == rating_in.book_id
    ).first()
    
    if rating:
        rating.rating = rating_in.rating
        rating.created_at = datetime.utcnow()
    else:
        rating = Rating(
            user_id=user.id,
            book_id=rating_in.book_id,
            rating=rating_in.rating
        )
        db.add(rating)
        
    db.flush()  # Push changes to get the rating in calculations
    
    # Recalculate book average rating and ratings count
    all_ratings = db.query(Rating.rating).filter(Rating.book_id == book.id).all()
    ratings_list = [r[0] for r in all_ratings]
    book.ratings_count = len(ratings_list)
    book.average_rating = sum(ratings_list) / len(ratings_list) if ratings_list else 0.0
    
    # Also record an implicit interaction read event
    interaction = UserBookInteraction(
        user_id=user.id,
        book_id=rating_in.book_id,
        interaction_type="read"
    )
    db.add(interaction)
    
    db.commit()
    db.refresh(rating)
    return rating

@router.post("/interactions", status_code=status.HTTP_204_NO_CONTENT)
def record_interaction(
    interaction_in: InteractionCreate, 
    db: Session = Depends(get_db), 
    user: User = Depends(get_current_user)
):
    """
    Record an implicit user interaction (view, like, save, read) for recommendation engine signals.
    """
    book = db.query(Book).filter(Book.id == interaction_in.book_id).first()
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")
        
    # Simply add interaction
    interaction = UserBookInteraction(
        user_id=user.id,
        book_id=interaction_in.book_id,
        interaction_type=interaction_in.interaction_type
    )
    db.add(interaction)
    db.commit()
    return

@router.post("/saved-books")
def toggle_save_book(
    body: dict, 
    db: Session = Depends(get_db), 
    user: User = Depends(get_current_user)
):
    """
    Toggle saving a book to the user's saved list.
    """
    book_id = body.get("book_id")
    if not book_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="book_id is required")
        
    book = db.query(Book).filter(Book.id == book_id).first()
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")
        
    saved = db.query(SavedBook).filter(
        SavedBook.user_id == user.id, 
        SavedBook.book_id == book_id
    ).first()
    
    if saved:
        db.delete(saved)
        db.commit()
        return {"saved": False, "message": "Book removed from saved list"}
    else:
        saved = SavedBook(user_id=user.id, book_id=book_id)
        db.add(saved)
        
        # Log save interaction
        interaction = UserBookInteraction(
            user_id=user.id,
            book_id=book_id,
            interaction_type="save"
        )
        db.add(interaction)
        
        db.commit()
        return {"saved": True, "message": "Book added to saved list"}

@router.post("/reading-history", response_model=ReadingHistoryResponse)
def update_reading_history(
    history_in: ReadingHistoryCreate, 
    db: Session = Depends(get_db), 
    user: User = Depends(get_current_user)
):
    """
    Track user reading status ('reading', 'completed', 'dropped') and page progress.
    """
    book = db.query(Book).filter(Book.id == history_in.book_id).first()
    if not book:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Book not found")
        
    history = db.query(ReadingHistory).filter(
        ReadingHistory.user_id == user.id, 
        ReadingHistory.book_id == history_in.book_id
    ).first()
    
    if history:
        history.status = history_in.status
        history.progress = history_in.progress
        history.updated_at = datetime.utcnow()
    else:
        history = ReadingHistory(
            user_id=user.id,
            book_id=history_in.book_id,
            status=history_in.status,
            progress=history_in.progress
        )
        db.add(history)
        
    # Also log implicit interaction read event
    interaction = UserBookInteraction(
        user_id=user.id,
        book_id=history_in.book_id,
        interaction_type="read"
    )
    db.add(interaction)
    
    db.commit()
    db.refresh(history)
    return history
