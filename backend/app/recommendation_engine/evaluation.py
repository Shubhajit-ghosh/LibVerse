import random
import numpy as np
from sqlalchemy.orm import Session
from app.models.book import Book
from app.models.interaction import Rating
from app.models.user import User
from app.recommendation_engine.content_based import get_content_recommendations
from app.recommendation_engine.collaborative import train_collaborative_model, get_collaborative_recommendations
from app.recommendation_engine.hybrid import get_hybrid_recommendations

def calculate_precision_recall_hit(actual_positives, recommended, k):
    """
    Calculate Precision@K, Recall@K, and Hit Rate@K.
    """
    top_k_rec = recommended[:k]
    if not actual_positives:
        return 0.0, 0.0, 0.0
        
    hits = len(set(top_k_rec) & set(actual_positives))
    
    precision = hits / k
    recall = hits / len(actual_positives)
    hit_rate = 1.0 if hits > 0 else 0.0
    
    return precision, recall, hit_rate

def split_user_ratings(db: Session, test_ratio: float = 0.2):
    """
    Perform an 80/20 train/test split on user ratings.
    Returns train_ratings (list of Rating tuples) and test_ratings (dict mapping user_id to list of book_id).
    """
    ratings = db.query(Rating.user_id, Rating.book_id, Rating.rating).all()
    
    # Group ratings by user
    user_ratings = {}
    for uid, bid, rating in ratings:
        if uid not in user_ratings:
            user_ratings[uid] = []
        user_ratings[uid].append((uid, bid, rating))
        
    train_ratings = []
    test_positives = {}  # user_id -> list of book_ids rated >= 4 in test split
    
    random.seed(42)
    
    for uid, u_ratings in user_ratings.items():
        # Only split if user has enough ratings to evaluate (e.g. 5+)
        if len(u_ratings) < 5:
            # Keep all in train
            train_ratings.extend(u_ratings)
            continue
            
        random.shuffle(u_ratings)
        split_idx = int(len(u_ratings) * (1 - test_ratio))
        
        train_part = u_ratings[:split_idx]
        test_part = u_ratings[split_idx:]
        
        train_ratings.extend(train_part)
        
        # Test positives are books rated >= 4 in the test split
        pos_books = [bid for _, bid, rating in test_part if rating >= 4]
        if pos_books:
            test_positives[uid] = pos_books
            
    return train_ratings, test_positives

def get_popularity_recommendations(user_id: int, db: Session, train_book_ids: set, top_n: int = 10):
    """
    Popularity Baseline: Recommends most rated books that user hasn't interacted with in training.
    """
    popular_books = db.query(Book.id).order_by(Book.ratings_count.desc()).all()
    
    recommendations = []
    for (bid,) in popular_books:
        if bid in train_book_ids:
            continue
        recommendations.append(bid)
        if len(recommendations) >= top_n:
            break
    return recommendations
