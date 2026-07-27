import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy.orm import Session
from app.models.book import Book, Genre
from app.models.interaction import Rating, UserBookInteraction, SavedBook
from app.models.user import UserPreference
from app.recommendation_engine.feature_engineering import build_tfidf_features

def get_similar_books_by_content(book_id: int, db: Session, top_n: int = 10):
    """
    Given a book_id, return top_n books with similar content characteristics.
    """
    vectorizer, tfidf_matrix, book_id_to_idx, idx_to_book_id = build_tfidf_features(db)
    
    if tfidf_matrix is None or book_id not in book_id_to_idx:
        return []
        
    book_idx = book_id_to_idx[book_id]
    book_vector = tfidf_matrix[book_idx]
    
    # Compute similarity between this book and all books
    sim_scores = cosine_similarity(book_vector, tfidf_matrix).flatten()
    
    # Sort indices in descending order
    similar_indices = np.argsort(sim_scores)[::-1]
    
    results = []
    for idx in similar_indices:
        sim_book_id = idx_to_book_id[idx]
        if sim_book_id == book_id:
            continue  # Skip the query book itself
            
        score = float(sim_scores[idx])
        if score <= 0.0:
            continue  # Only keep positive similarity
            
        results.append((sim_book_id, score))
        if len(results) >= top_n:
            break
            
    return results

def get_user_content_profile(user_id: int, db: Session, tfidf_matrix, book_id_to_idx, custom_ratings=None):
    """
    Build a user content profile vector based on their interaction history.
    """
    if custom_ratings is not None:
        interactions = {}
        for item in custom_ratings:
            if hasattr(item, "book_id") and hasattr(item, "rating"):
                bid, rval = item.book_id, item.rating
            else:
                _, bid, rval = item
            interactions[bid] = (rval - 3.0) / 2.0
    else:
        # 1. Fetch user explicit ratings
        ratings = db.query(Rating).filter(Rating.user_id == user_id).all()
        # 2. Fetch user saves and likes
        likes = db.query(UserBookInteraction).filter(
            UserBookInteraction.user_id == user_id, 
            UserBookInteraction.interaction_type == "like"
        ).all()
        saves = db.query(SavedBook).filter(SavedBook.user_id == user_id).all()
        
        # Assign weights to interactions
        interactions = {}
        
        for r in ratings:
            # Scale ratings (1-5) to weights: 5->2.0, 4->1.0, 3->0.0, 2->-1.0, 1->-2.0
            interactions[r.book_id] = (r.rating - 3.0) / 2.0
            
        for l in likes:
            interactions[l.book_id] = interactions.get(l.book_id, 0.0) + 1.0
            
        for s in saves:
            interactions[s.book_id] = interactions.get(s.book_id, 0.0) + 1.0

    if not interactions:
        return None
        
    # Build weighted profile vector
    profile_vector = np.zeros((1, tfidf_matrix.shape[1]))
    total_weight = 0.0
    
    for book_id, weight in interactions.items():
        if book_id in book_id_to_idx:
            book_idx = book_id_to_idx[book_id]
            profile_vector += tfidf_matrix[book_idx].toarray() * weight
            total_weight += abs(weight)
            
    if total_weight == 0.0:
        return None
        
    profile_vector /= total_weight
    return profile_vector

def get_content_recommendations(
    user_id: int, 
    db: Session, 
    top_n: int = 10, 
    exclude_book_ids: set = None, 
    custom_ratings=None
):
    """
    Recommend books based on content similarity to the user's historical preferences.
    """
    vectorizer, tfidf_matrix, book_id_to_idx, idx_to_book_id = build_tfidf_features(db)
    
    if tfidf_matrix is None:
        return []
        
    user_profile = get_user_content_profile(user_id, db, tfidf_matrix, book_id_to_idx, custom_ratings)
    
    if exclude_book_ids is not None:
        interacted_ids = exclude_book_ids
    else:
        # Gather user's interacted book IDs to exclude them from recommendations
        ratings = db.query(Rating.book_id).filter(Rating.user_id == user_id).all()
        likes = db.query(UserBookInteraction.book_id).filter(
            UserBookInteraction.user_id == user_id, 
            UserBookInteraction.interaction_type == "like"
        ).all()
        saves = db.query(SavedBook.book_id).filter(SavedBook.user_id == user_id).all()
        
        interacted_ids = set([r[0] for r in ratings] + [l[0] for l in likes] + [s[0] for s in saves])
    
    # Cold Start user: No interactions yet
    if user_profile is None:
        # Fallback to onboarding preferences
        pref_genres = db.query(UserPreference).filter(UserPreference.user_id == user_id).all()
        if not pref_genres:
            # Absolute fallback: most popular books overall
            popular_books = db.query(Book).order_by(Book.ratings_count.desc()).limit(top_n).all()
            return [(b.id, 1.0) for b in popular_books]
            
        genre_ids = [p.genre_id for p in pref_genres]
        
        # Get books matching preferred genres, ordered by popularity
        pref_books = db.query(Book).join(Book.genres).filter(
            Book.genres.any(id__in=genre_ids)  # Wait, in SQLAlchemy, how to query nested many-to-many?
        )
        # Let's write it cleaner:
        pref_books = db.query(Book).filter(Book.genres.any(Genre.id.in_(genre_ids))).order_by(
            Book.ratings_count.desc()
        ).limit(top_n).all()
        
        return [(b.id, 1.0) for b in pref_books]
        
    # Calculate similarity between user profile and all books
    sim_scores = cosine_similarity(user_profile, tfidf_matrix).flatten()
    
    # Sort indices
    sorted_indices = np.argsort(sim_scores)[::-1]
    
    recommendations = []
    for idx in sorted_indices:
        book_id = idx_to_book_id[idx]
        if book_id in interacted_ids:
            continue  # Exclude already read/liked/saved books
            
        score = float(sim_scores[idx])
        recommendations.append((book_id, score))
        if len(recommendations) >= top_n:
            break
            
    return recommendations
