import numpy as np
import pandas as pd
from sklearn.decomposition import TruncatedSVD
from sqlalchemy.orm import Session
from app.models.book import Book
from app.models.interaction import Rating, UserBookInteraction, SavedBook
from app.models.user import User

# Global caches for collaborative filtering
_predicted_matrix = None  # Reconstructed user-item matrix of shape (U, B)
_user_id_to_idx = {}
_idx_to_user_id = {}
_book_id_to_idx = {}
_idx_to_book_id = {}
_global_mean = 3.0

def train_collaborative_model(db: Session, n_components: int = 15, custom_ratings=None):
    """
    Train a Truncated SVD model on user ratings.
    Reconstructs the user-item interaction matrix and caches it.
    """
    global _predicted_matrix, _user_id_to_idx, _idx_to_user_id, _book_id_to_idx, _idx_to_book_id, _global_mean
    
    # 1. Fetch all ratings, users, and books
    if custom_ratings is not None:
        ratings = custom_ratings
    else:
        ratings = db.query(Rating.user_id, Rating.book_id, Rating.rating).all()
        
    if not ratings:
        print("No ratings found in the database to train SVD.")
        return False
        
    all_users = db.query(User.id).all()
    all_books = db.query(Book.id).all()
    
    user_ids = [u[0] for u in all_users]
    book_ids = [b[0] for b in all_books]
    
    # 2. Build index mappings
    _user_id_to_idx = {uid: idx for idx, uid in enumerate(user_ids)}
    _idx_to_user_id = {idx: uid for idx, uid in enumerate(user_ids)}
    _book_id_to_idx = {bid: idx for idx, bid in enumerate(book_ids)}
    _idx_to_book_id = {idx: bid for idx, bid in enumerate(book_ids)}
    
    U = len(user_ids)
    B = len(book_ids)
    
    # 3. Construct user-item rating matrix
    # Compute book averages to fill unrated items (item-mean imputation is standard for SVD)
    ratings_df = pd.DataFrame(ratings, columns=["user_id", "book_id", "rating"])
    _global_mean = float(ratings_df["rating"].mean()) if not ratings_df.empty else 3.0
    
    book_means = ratings_df.groupby("book_id")["rating"].mean().to_dict()
    
    R = np.zeros((U, B))
    # Initialize with book means or global mean
    for bid, bidx in _book_id_to_idx.items():
        R[:, bidx] = book_means.get(bid, _global_mean)
        
    # Overwrite with actual user ratings
    for user_id, book_id, rating in ratings:
        if user_id in _user_id_to_idx and book_id in _book_id_to_idx:
            uidx = _user_id_to_idx[user_id]
            bidx = _book_id_to_idx[book_id]
            R[uidx, bidx] = rating
            
    # Subtract user means to center the matrix (improves SVD representation)
    user_means = R.mean(axis=1, keepdims=True)
    R_centered = R - user_means
    
    # 4. Perform SVD
    # Make sure n_components is less than dimensions
    n_factors = min(n_components, U - 1, B - 1)
    if n_factors < 1:
        n_factors = 1
        
    svd = TruncatedSVD(n_components=n_factors, random_state=42)
    R_reduced = svd.fit_transform(R_centered)
    
    # Reconstruct centered matrix and add back user means
    R_reconstructed = svd.inverse_transform(R_reduced) + user_means
    
    # Clip ratings to valid range 1-5
    _predicted_matrix = np.clip(R_reconstructed, 1.0, 5.0)
    
    print(f"SVD Collaborative Filtering model trained successfully with {n_factors} factors.")
    print(f"Matrix dimensions: {U} users x {B} books. Explained variance: {float(svd.explained_variance_ratio_.sum()):.4f}")
    return True

def get_collaborative_recommendations(user_id: int, db: Session, top_n: int = 10, exclude_book_ids: set = None):
    """
    Get recommendations for a user using SVD predictions.
    """
    global _predicted_matrix, _user_id_to_idx, _idx_to_book_id
    
    # Re-train/load SVD if cache is empty
    if _predicted_matrix is None:
        success = train_collaborative_model(db)
        if not success or _predicted_matrix is None:
            return []
            
    # If the user is new (not in SVD index), they are a cold-start user
    if user_id not in _user_id_to_idx:
        return []
        
    uidx = _user_id_to_idx[user_id]
    user_predictions = _predicted_matrix[uidx]
    
    if exclude_book_ids is not None:
        interacted_ids = exclude_book_ids
    else:
        # Get user's existing ratings and interactions to exclude
        ratings = db.query(Rating.book_id).filter(Rating.user_id == user_id).all()
        likes = db.query(UserBookInteraction.book_id).filter(
            UserBookInteraction.user_id == user_id, 
            UserBookInteraction.interaction_type == "like"
        ).all()
        saves = db.query(SavedBook.book_id).filter(SavedBook.user_id == user_id).all()
        
        interacted_ids = set([r[0] for r in ratings] + [l[0] for l in likes] + [s[0] for s in saves])
    
    # Sort predictions
    sorted_indices = np.argsort(user_predictions)[::-1]
    
    recommendations = []
    for bidx in sorted_indices:
        book_id = _idx_to_book_id[bidx]
        if book_id in interacted_ids:
            continue
            
        # Normalize rating (1-5) to a score between 0 and 1
        predicted_rating = float(user_predictions[bidx])
        normalized_score = (predicted_rating - 1.0) / 4.0
        
        recommendations.append((book_id, normalized_score))
        if len(recommendations) >= top_n:
            break
            
    return recommendations
