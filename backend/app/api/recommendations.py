from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.models.book import Book
from app.models.user import User
from app.api.auth import get_current_user
from app.recommendation_engine.hybrid import get_hybrid_recommendations
from app.recommendation_engine.content_based import get_similar_books_by_content
from app.schemas.book import BookSchema

router = APIRouter(prefix="/recommendations", tags=["recommendations"])

@router.get("")
def get_personalized_recommendations(
    limit: int = Query(10, ge=1, le=50),
    w_content: float = Query(0.5, ge=0.0, le=1.0),
    w_collab: float = Query(0.5, ge=0.0, le=1.0),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    """
    Fetch personalized recommendations using the hybrid model.
    Appends natural language explanations detailing WHY each book is recommended.
    """
    # Get recommendations from engine
    rec_records = get_hybrid_recommendations(
        user_id=user.id,
        db=db,
        top_n=limit,
        w_content=w_content,
        w_collab=w_collab
    )
    
    # Enrich recommendation list with complete book details
    enriched_recommendations = []
    
    for rec in rec_records:
        book_id = rec["book_id"]
        book = db.query(Book).filter(Book.id == book_id).first()
        if book:
            # Serialize book
            book_data = BookSchema.from_orm(book)
            enriched_recommendations.append({
                "book": book_data,
                "score": rec["score"],
                "content_score": rec["content_score"],
                "collab_score": rec["collab_score"],
                "explanation": rec["explanation"]
            })
            
    return enriched_recommendations

@router.get("/similar/{book_id}")
def get_similar_books(
    book_id: int,
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db)
):
    """
    Get books similar in content to a selected book.
    """
    # Fetch similar books list from engine
    sim_records = get_similar_books_by_content(book_id=book_id, db=db, top_n=limit)
    
    enriched_sim_books = []
    
    for sim_book_id, score in sim_records:
        book = db.query(Book).filter(Book.id == sim_book_id).first()
        if book:
            book_data = BookSchema.from_orm(book)
            enriched_sim_books.append({
                "book": book_data,
                "score": score
            })
            
    return enriched_sim_books
