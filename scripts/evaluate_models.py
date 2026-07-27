import os
import sys
import numpy as np

# Add parent directory to path so we can import from app
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from app.core.database import SessionLocal
from app.recommendation_engine.evaluation import split_user_ratings, calculate_precision_recall_hit, get_popularity_recommendations
from app.recommendation_engine.collaborative import train_collaborative_model, get_collaborative_recommendations
from app.recommendation_engine.content_based import get_content_recommendations
from app.recommendation_engine.hybrid import get_hybrid_recommendations

def run_evaluation():
    db = SessionLocal()
    try:
        print("Starting offline recommendation system evaluation...")
        # 1. Split ratings 80/20
        train_ratings, test_positives = split_user_ratings(db, test_ratio=0.2)
        print(f"Split completed. Training set: {len(train_ratings)} ratings. Test set positive profiles: {len(test_positives)} users.")
        
        # Group train ratings by user to know what they already read in training
        user_train_books = {}
        for uid, bid, _ in train_ratings:
            if uid not in user_train_books:
                user_train_books[uid] = set()
            user_train_books[uid].add(bid)

        # 2. Train SVD on training split only
        print("Training Collaborative Filtering (SVD) on training split...")
        train_collaborative_model(db, n_components=15, custom_ratings=train_ratings)
        
        # 3. Evaluate models
        # Initialize metrics
        models = {
            "Popularity Baseline": {"p@5": [], "p@10": [], "r@5": [], "r@10": [], "hr@10": []},
            "Content-Based": {"p@5": [], "p@10": [], "r@5": [], "r@10": [], "hr@10": []},
            "Collaborative (SVD)": {"p@5": [], "p@10": [], "r@5": [], "r@10": [], "hr@10": []},
            "Hybrid (SVD + Content)": {"p@5": [], "p@10": [], "r@5": [], "r@10": [], "hr@10": []}
        }
        
        eval_users = list(test_positives.keys())
        print(f"Evaluating {len(eval_users)} users who have test interactions...")
        
        for idx, uid in enumerate(eval_users):
            actual = test_positives[uid]
            train_books = user_train_books.get(uid, set())
            user_train_ratings = [r for r in train_ratings if r[0] == uid]
            
            # --- 1. Popularity Baseline ---
            pop_rec = get_popularity_recommendations(uid, db, train_books, top_n=10)
            p5, r5, _ = calculate_precision_recall_hit(actual, pop_rec, k=5)
            p10, r10, hr10 = calculate_precision_recall_hit(actual, pop_rec, k=10)
            models["Popularity Baseline"]["p@5"].append(p5)
            models["Popularity Baseline"]["p@10"].append(p10)
            models["Popularity Baseline"]["r@5"].append(r5)
            models["Popularity Baseline"]["r@10"].append(r10)
            models["Popularity Baseline"]["hr@10"].append(hr10)
            
            # --- 2. Content-Based ---
            cb_rec_tuples = get_content_recommendations(uid, db, top_n=10, exclude_book_ids=train_books, custom_ratings=user_train_ratings)
            cb_rec = [bid for bid, _ in cb_rec_tuples]
            p5, r5, _ = calculate_precision_recall_hit(actual, cb_rec, k=5)
            p10, r10, hr10 = calculate_precision_recall_hit(actual, cb_rec, k=10)
            models["Content-Based"]["p@5"].append(p5)
            models["Content-Based"]["p@10"].append(p10)
            models["Content-Based"]["r@5"].append(r5)
            models["Content-Based"]["r@10"].append(r10)
            models["Content-Based"]["hr@10"].append(hr10)
            
            # --- 3. Collaborative (SVD) ---
            col_rec_tuples = get_collaborative_recommendations(uid, db, top_n=10, exclude_book_ids=train_books)
            col_rec = [bid for bid, _ in col_rec_tuples]
            p5, r5, _ = calculate_precision_recall_hit(actual, col_rec, k=5)
            p10, r10, hr10 = calculate_precision_recall_hit(actual, col_rec, k=10)
            models["Collaborative (SVD)"]["p@5"].append(p5)
            models["Collaborative (SVD)"]["p@10"].append(p10)
            models["Collaborative (SVD)"]["r@5"].append(r5)
            models["Collaborative (SVD)"]["r@10"].append(r10)
            models["Collaborative (SVD)"]["hr@10"].append(hr10)
            
            # --- 4. Hybrid ---
            hyb_rec_dicts = get_hybrid_recommendations(uid, db, top_n=10, w_content=0.5, w_collab=0.5, exclude_book_ids=train_books, custom_ratings=user_train_ratings)
            hyb_rec = [r["book_id"] for r in hyb_rec_dicts]
            p5, r5, _ = calculate_precision_recall_hit(actual, hyb_rec, k=5)
            p10, r10, hr10 = calculate_precision_recall_hit(actual, hyb_rec, k=10)
            models["Hybrid (SVD + Content)"]["p@5"].append(p5)
            models["Hybrid (SVD + Content)"]["p@10"].append(p10)
            models["Hybrid (SVD + Content)"]["r@5"].append(r5)
            models["Hybrid (SVD + Content)"]["r@10"].append(r10)
            models["Hybrid (SVD + Content)"]["hr@10"].append(hr10)

        # Print results
        print("\n" + "="*80)
        print("RECOMMENDATION SYSTEM EVALUATION RESULTS")
        print("="*80)
        print(f"{'Recommendation Model':<28} | {'P@5':<6} | {'P@10':<6} | {'R@5':<6} | {'R@10':<6} | {'HR@10':<6}")
        print("-"*80)
        
        for name, metrics in models.items():
            ap5 = np.mean(metrics["p@5"])
            ap10 = np.mean(metrics["p@10"])
            ar5 = np.mean(metrics["r@5"])
            ar10 = np.mean(metrics["r@10"])
            ahr10 = np.mean(metrics["hr@10"])
            print(f"{name:<28} | {ap5:.4f} | {ap10:.4f} | {ar5:.4f} | {ar10:.4f} | {ahr10:.4f}")
            
        print("="*80)
        print("Interpretation:")
        print("- P@K (Precision at K): Fraction of recommended books in top K that the user liked in the test set.")
        print("- R@K (Recall at K): Fraction of the user's total liked test books that were successfully recommended.")
        print("- HR@10 (Hit Rate at 10): Fraction of users for whom at least one recommended book was a 'hit' in the test set.")
        print("="*80 + "\n")
        
        # Retrain SVD on the COMPLETE dataset so the recommendation engine uses all available ratings for live queries
        print("Re-training SVD Collaborative Filtering on all available ratings for live recommendations...")
        train_collaborative_model(db, n_components=15)
        print("Complete dataset SVD training finished.")
        
    finally:
        db.close()

if __name__ == "__main__":
    run_evaluation()
