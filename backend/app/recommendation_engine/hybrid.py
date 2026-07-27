from sqlalchemy.orm import Session
from app.models.book import Book, Genre
from app.models.interaction import Rating, UserBookInteraction, SavedBook
from app.models.user import UserPreference
from app.recommendation_engine.content_based import get_user_content_profile, build_tfidf_features
from app.recommendation_engine.collaborative import get_collaborative_recommendations, _user_id_to_idx, _predicted_matrix, _book_id_to_idx, _idx_to_book_id
from app.recommendation_engine.explanations import get_recommendation_explanation
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np

def get_hybrid_recommendations(
    user_id: int, 
    db: Session, 
    top_n: int = 10, 
    w_content: float = 0.5, 
    w_collab: float = 0.5,
    exclude_book_ids: set = None,
    custom_ratings=None
):
    """
    Generate hybrid recommendations for a user.
    Fuses content-based cosine similarity and SVD collaborative filtering.
    """
    # 1. Fetch user interactions to exclude them
    if exclude_book_ids is not None:
        interacted_ids = exclude_book_ids
    else:
        ratings = db.query(Rating.book_id).filter(Rating.user_id == user_id).all()
        likes = db.query(UserBookInteraction.book_id).filter(
            UserBookInteraction.user_id == user_id, 
            UserBookInteraction.interaction_type == "like"
        ).all()
        saves = db.query(SavedBook.book_id).filter(SavedBook.user_id == user_id).all()
        
        interacted_ids = set([r[0] for r in ratings] + [l[0] for l in likes] + [s[0] for s in saves])
    
    # 2. Get content similarity scores for all books
    vectorizer, tfidf_matrix, book_id_to_idx, idx_to_book_id = build_tfidf_features(db)
    
    user_profile = get_user_content_profile(user_id, db, tfidf_matrix, book_id_to_idx, custom_ratings)
    
    has_content_profile = user_profile is not None
    
    # Initialize all scores to 0
    all_books = db.query(Book).all()
    book_ids = [b.id for b in all_books]
    
    content_scores = {bid: 0.0 for bid in book_ids}
    collab_scores = {bid: 0.0 for bid in book_ids}
    
    # Calculate content similarity scores for all books
    if has_content_profile and tfidf_matrix is not None:
        sim_scores = cosine_similarity(user_profile, tfidf_matrix).flatten()
        for idx, score in enumerate(sim_scores):
            bid = idx_to_book_id[idx]
            content_scores[bid] = float(score)
            
    # 3. Get collaborative SVD predictions for all books
    is_collab_available = False
    if _predicted_matrix is not None and user_id in _user_id_to_idx:
        is_collab_available = True
        uidx = _user_id_to_idx[user_id]
        user_preds = _predicted_matrix[uidx]
        
        for bid, bidx in _book_id_to_idx.items():
            # Scale SVD predicted rating (1-5) to [0, 1]
            collab_scores[bid] = float((user_preds[bidx] - 1.0) / 4.0)

    # 4. Handle Cold Start
    # If the user has no content profile and is not in collaborative SVD, they are brand new
    if not has_content_profile and not is_collab_available:
        # Onboarding preferred genres
        pref_genres = db.query(UserPreference).filter(UserPreference.user_id == user_id).all()
        if pref_genres:
            genre_ids = [p.genre_id for p in pref_genres]
            pref_books = db.query(Book).filter(Book.genres.any(Genre.id.in_(genre_ids))).order_by(
                Book.ratings_count.desc()
            ).limit(top_n).all()
            
            results = []
            for b in pref_books:
                explanation = get_recommendation_explanation(user_id, b.id, db, "onboarding")
                results.append({
                    "book_id": b.id,
                    "score": 1.0,
                    "content_score": 0.0,
                    "collab_score": 0.0,
                    "explanation": explanation
                })
            return results
        else:
            # Complete fallback: most popular books overall
            popular_books = db.query(Book).order_by(Book.ratings_count.desc()).limit(top_n).all()
            results = []
            for b in popular_books:
                results.append({
                    "book_id": b.id,
                    "score": 1.0,
                    "content_score": 0.0,
                    "collab_score": 0.0,
                    "explanation": "Trending book on LibVerse"
                })
            return results
            
    # Adjust weights if only one source is available
    final_w_content = w_content
    final_w_collab = w_collab
    
    if not has_content_profile:
        final_w_content = 0.0
        final_w_collab = 1.0
    elif not is_collab_available:
        final_w_content = 1.0
        final_w_collab = 0.0
        
    # Normalize weights so they sum to 1.0
    total_w = final_w_content + final_w_collab
    if total_w > 0:
        final_w_content /= total_w
        final_w_collab /= total_w
    else:
        final_w_content = 0.5
        final_w_collab = 0.5

    # 5. Calculate Hybrid Scores
    hybrid_records = []
    for bid in book_ids:
        if bid in interacted_ids:
            continue
            
        c_score = content_scores[bid]
        col_score = collab_scores[bid]
        
        h_score = (final_w_content * c_score) + (final_w_collab * col_score)
        
        hybrid_records.append({
            "book_id": bid,
            "score": h_score,
            "content_score": c_score,
            "collab_score": col_score
        })
        
    # Sort by hybrid score in descending order
    hybrid_records = sorted(hybrid_records, key=lambda x: x["score"], reverse=True)
    top_records = hybrid_records[:top_n]
    
    # 6. Inject Explanations
    for rec in top_records:
        rec["explanation"] = get_recommendation_explanation(
            user_id, 
            rec["book_id"], 
            db, 
            "hybrid",
            content_score=rec["content_score"],
            collab_score=rec["collab_score"]
        )
        
    return top_records
