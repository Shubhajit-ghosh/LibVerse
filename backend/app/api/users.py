from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime

from app.core.database import get_db
from app.models.book import Book, Genre
from app.models.interaction import Rating, UserBookInteraction, SavedBook, ReadingHistory
from app.models.user import User, UserPreference
from app.api.auth import get_current_user
from app.schemas.user import UserResponse, UserProfileDetails, OnboardingData
from app.schemas.book import BookSchema
from app.recommendation_engine.collaborative import train_collaborative_model

router = APIRouter(prefix="/users", tags=["users"])

@router.get("/me", response_model=UserResponse)
def get_user_me(user: User = Depends(get_current_user)):
    """
    Get current logged in user details.
    """
    return user

@router.get("/me/profile", response_model=UserProfileDetails)
def get_user_profile(
    db: Session = Depends(get_db), 
    user: User = Depends(get_current_user)
):
    """
    Get profile stats (genres, read counts, saves, ratings).
    """
    # Get user favorite genres names
    pref_genres = db.query(Genre.name).join(UserPreference).filter(
        UserPreference.user_id == user.id
    ).all()
    favorite_genres = [g[0] for g in pref_genres]
    
    # Get interaction counts
    read_count = db.query(ReadingHistory).filter(
        ReadingHistory.user_id == user.id,
        ReadingHistory.status == "completed"
    ).count()
    
    saved_count = db.query(SavedBook).filter(SavedBook.user_id == user.id).count()
    
    rated_count = db.query(Rating).filter(Rating.user_id == user.id).count()
    
    return {
        "user": user,
        "favorite_genres": favorite_genres,
        "read_count": read_count,
        "saved_count": saved_count,
        "rated_count": rated_count
    }

@router.post("/me/onboarding", status_code=status.HTTP_200_OK)
def submit_onboarding(
    data: OnboardingData,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """
    Process user onboarding genre and favorite book selections.
    Generates initial ratings/likes to establish the user profile.
    """
    # 1. Clear any existing preferences/onboarding
    db.query(UserPreference).filter(UserPreference.user_id == user.id).delete()
    
    # 2. Add genre preferences (score = 1.0)
    for genre_name in data.favorite_genres:
        genre = db.query(Genre).filter(Genre.name == genre_name.lower()).first()
        if genre:
            pref = UserPreference(
                user_id=user.id,
                genre_id=genre.id,
                preference_score=1.0
            )
            db.add(pref)
            
    # 3. Seed favorite books as 5-star ratings and read interactions
    for book_id in data.favorite_books:
        book = db.query(Book).filter(Book.id == book_id).first()
        if not book:
            continue
            
        # Add 5-star rating (overwrite if exists)
        rating = db.query(Rating).filter(
            Rating.user_id == user.id,
            Rating.book_id == book_id
        ).first()
        
        if rating:
            rating.rating = 5
        else:
            rating = Rating(user_id=user.id, book_id=book_id, rating=5)
            db.add(rating)
            
        # Add read completion
        history = db.query(ReadingHistory).filter(
            ReadingHistory.user_id == user.id,
            ReadingHistory.book_id == book_id
        ).first()
        
        if not history:
            history = ReadingHistory(
                user_id=user.id,
                book_id=book_id,
                status="completed",
                progress=100
            )
            db.add(history)
            
        # Add like interaction
        like_inter = db.query(UserBookInteraction).filter(
            UserBookInteraction.user_id == user.id,
            UserBookInteraction.book_id == book_id,
            UserBookInteraction.interaction_type == "like"
        ).first()
        
        if not like_inter:
            like_inter = UserBookInteraction(
                user_id=user.id,
                book_id=book_id,
                interaction_type="like"
            )
            db.add(like_inter)
            
    db.commit()
    
    # Recalculate book ratings counts/averages for the selected onboarding books
    for book_id in data.favorite_books:
        book = db.query(Book).filter(Book.id == book_id).first()
        if book:
            all_ratings = db.query(Rating.rating).filter(Rating.book_id == book.id).all()
            ratings_list = [r[0] for r in all_ratings]
            book.ratings_count = len(ratings_list)
            book.average_rating = sum(ratings_list) / len(ratings_list) if ratings_list else 0.0
            
    db.commit()
    
    # Re-train collaborative model to reflect this new user in matrix factorization
    train_collaborative_model(db)
    
    return {"message": "Onboarding completed successfully"}

@router.get("/me/saved-books")
def get_user_saved_books(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """
    Get list of books saved by current user.
    """
    saved = db.query(Book).join(SavedBook).filter(SavedBook.user_id == user.id).all()
    return saved

@router.get("/me/ratings")
def get_user_ratings(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """
    Get user's rated books with their rating value.
    """
    ratings = db.query(Book, Rating.rating).join(Rating).filter(Rating.user_id == user.id).all()
    return [{"book": BookSchema.from_orm(item[0]), "user_rating": item[1]} for item in ratings]

@router.get("/me/reading-history")
def get_user_reading_history(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """
    Get user's reading history (reading, completed, dropped).
    """
    history = db.query(Book, ReadingHistory.status, ReadingHistory.progress, ReadingHistory.updated_at).join(
        ReadingHistory
    ).filter(ReadingHistory.user_id == user.id).order_by(ReadingHistory.updated_at.desc()).all()
    
    return [
        {
            "book": BookSchema.from_orm(item[0]), 
            "status": item[1], 
            "progress": item[2], 
            "updated_at": item[3]
        } 
        for item in history
    ]
