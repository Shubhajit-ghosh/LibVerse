import os
import requests
import pandas as pd
import numpy as np
import random
from datetime import datetime, timedelta

# Create directories
os.makedirs("data/raw", exist_ok=True)
os.makedirs("data/processed", exist_ok=True)

RAW_DATA_PATH = "data/raw/books_enriched.csv"
PROCESSED_BOOKS_PATH = "data/processed/books.csv"
PROCESSED_RATINGS_PATH = "data/processed/ratings.csv"
PROCESSED_INTERACTIONS_PATH = "data/processed/interactions.csv"

def download_dataset():
    url = "https://raw.githubusercontent.com/malcolmosh/goodbooks-10k-extended/master/books_enriched.csv"
    if not os.path.exists(RAW_DATA_PATH):
        print(f"Downloading dataset from {url}...")
        response = requests.get(url)
        response.raise_for_status()
        with open(RAW_DATA_PATH, "wb") as f:
            f.write(response.content)
        print("Download complete.")
    else:
        print("Raw dataset already exists locally.")

def clean_data():
    print("Cleaning and preprocessing book metadata...")
    df = pd.read_csv(RAW_DATA_PATH)
    
    # Keep records with valid descriptions and genres
    df = df.dropna(subset=["description", "genres"])
    df = df[df["description"].str.strip().str.len() > 10]
    
    # Rename columns for clarity
    df = df.rename(columns={
        "book_id": "id",
        "publishDate": "publish_date",
        "original_publication_year": "publication_year"
    })
    
    # Sort by ratings count to keep popular books and limit to top 2000
    df = df.sort_values(by="ratings_count", ascending=False)
    df_subset = df.head(2000).copy()
    
    # Ensure publication_year is an integer
    df_subset["publication_year"] = pd.to_numeric(df_subset["publication_year"], errors="coerce").fillna(2000).astype(int)
    
    # Ensure pages is integer
    df_subset["pages"] = pd.to_numeric(df_subset["pages"], errors="coerce").fillna(250).astype(int)
    
    # Fill missing values
    df_subset["isbn"] = df_subset["isbn"].fillna("")
    df_subset["isbn13"] = df_subset["isbn13"].fillna("")
    df_subset["image_url"] = df_subset["image_url"].fillna("https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=200")
    df_subset["publish_date"] = df_subset["publish_date"].fillna("2000-01-01")
    
    # Parse and clean genres column
    # The genres column is often formatted like: "['fiction', 'fantasy', 'classics']" or "fiction, fantasy"
    def parse_genres(genre_str):
        if not isinstance(genre_str, str):
            return "[]"
        # Remove brackets, quotes and split
        genre_str = genre_str.replace("[", "").replace("]", "").replace("'", "").replace("\"", "")
        genres = [g.strip().lower() for g in genre_str.split(",") if g.strip()]
        # Keep only top popular genres to avoid clutter
        valid_genres = {
            "fiction", "fantasy", "science-fiction", "sci-fi", "mystery", "thriller", 
            "romance", "historical-fiction", "biography", "history", "young-adult", 
            "classics", "poetry", "non-fiction", "business", "self-help", "philosophy", 
            "horror", "adventure"
        }
        # Normalize sci-fi
        cleaned = []
        for g in genres:
            if g == "sci-fi":
                cleaned.append("science-fiction")
            elif g in valid_genres:
                cleaned.append(g)
        
        # If no valid genres found, default to fiction
        if not cleaned:
            cleaned = ["fiction"]
        return list(set(cleaned))

    df_subset["genres_list"] = df_subset["genres"].apply(parse_genres)
    
    # Convert list back to string for storage in CSV
    df_subset["genres_clean"] = df_subset["genres_list"].apply(lambda x: ",".join(x))
    
    # Select clean columns
    clean_cols = [
        "id", "title", "authors", "description", "isbn", "isbn13", 
        "image_url", "average_rating", "ratings_count", "pages", 
        "publication_year", "publish_date", "genres_clean"
    ]
    df_processed = df_subset[clean_cols]
    df_processed.to_csv(PROCESSED_BOOKS_PATH, index=False)
    print(f"Saved {len(df_processed)} clean books to {PROCESSED_BOOKS_PATH}")
    return df_processed

def generate_synthetic_interactions(books_df):
    print("Generating genre-aligned synthetic user ratings and interactions...")
    np.random.seed(42)
    random.seed(42)
    
    # Define user personas with preferred genres
    personas = {
        "Sci-Fi & Fantasy Enthusiast": ["science-fiction", "fantasy", "adventure"],
        "Mystery & Thriller Detective": ["mystery", "thriller", "horror"],
        "Romance & Young Adult Fan": ["romance", "young-adult", "fiction"],
        "History & Biography Scholar": ["history", "biography", "non-fiction", "historical-fiction"],
        "Business & Self-Help Professional": ["business", "self-help", "non-fiction", "philosophy"],
        "Classic Literature Devotee": ["classics", "fiction", "poetry", "philosophy"]
    }
    
    num_users = 200
    user_records = []
    rating_records = []
    interaction_records = []
    
    # Pre-map books to genres for fast lookup
    book_genre_map = {}
    for idx, row in books_df.iterrows():
        book_id = int(row["id"])
        genres = [g.strip() for g in row["genres_clean"].split(",") if g.strip()]
        book_genre_map[book_id] = genres

    book_ids = books_df["id"].tolist()
    
    # Generate users and their profiles
    for user_id in range(1, num_users + 1):
        persona_name = random.choice(list(personas.keys()))
        fav_genres = personas[persona_name]
        
        # User record
        user_records.append({
            "id": user_id,
            "username": f"user_{user_id}",
            "email": f"user_{user_id}@libverse.com",
            "persona": persona_name,
            "fav_genres": ",".join(fav_genres)
        })
        
        # Determine number of books to interact with (between 25 and 55)
        num_interactions = random.randint(25, 55)
        
        # Partition books: target preferred genre books vs others
        preferred_books = []
        other_books = []
        for b_id in book_ids:
            b_genres = book_genre_map.get(b_id, [])
            if any(g in fav_genres for g in b_genres):
                preferred_books.append(b_id)
            else:
                other_books.append(b_id)
                
        # Select books user will interact with (80% from preferred, 20% from others)
        num_pref = int(num_interactions * 0.8)
        num_other = num_interactions - num_pref
        
        selected_pref = random.sample(preferred_books, min(num_pref, len(preferred_books)))
        selected_other = random.sample(other_books, min(num_other, len(other_books)))
        selected_books = selected_pref + selected_other
        random.shuffle(selected_books)
        
        # Generate interactions for selected books
        for b_id in selected_books:
            is_preferred = b_id in selected_pref
            
            # Determine rating
            if is_preferred:
                # Preferred genres get high ratings (4 or 5 stars)
                rating = random.choice([4, 5]) if random.random() < 0.85 else random.choice([3, 4, 5])
            else:
                # Non-preferred genres get lower ratings
                rating = random.choice([1, 2, 3]) if random.random() < 0.70 else random.choice([3, 4])
                
            # Create explicit rating (with 70% probability)
            created_at = datetime.now() - timedelta(days=random.randint(1, 180))
            if random.random() < 0.7:
                rating_records.append({
                    "user_id": user_id,
                    "book_id": b_id,
                    "rating": rating,
                    "created_at": created_at.strftime("%Y-%m-%d %H:%M:%S")
                })
            
            # Generate implicit interactions (view, like, save, read)
            # High rated books are highly likely to be liked, saved, and completed
            if rating >= 4:
                interaction_records.append({
                    "user_id": user_id,
                    "book_id": b_id,
                    "interaction_type": "read",
                    "status": "completed",
                    "progress": 100,
                    "created_at": created_at.strftime("%Y-%m-%d %H:%M:%S")
                })
                if random.random() < 0.8:
                    interaction_records.append({
                        "user_id": user_id,
                        "book_id": b_id,
                        "interaction_type": "like",
                        "status": "",
                        "progress": 0,
                        "created_at": (created_at + timedelta(minutes=5)).strftime("%Y-%m-%d %H:%M:%S")
                    })
                if random.random() < 0.6:
                    interaction_records.append({
                        "user_id": user_id,
                        "book_id": b_id,
                        "interaction_type": "save",
                        "status": "",
                        "progress": 0,
                        "created_at": (created_at - timedelta(hours=2)).strftime("%Y-%m-%d %H:%M:%S")
                    })
            else:
                # Lower rated books might be dropped, completed with low rating, or just viewed
                if random.random() < 0.4:
                    interaction_records.append({
                        "user_id": user_id,
                        "book_id": b_id,
                        "interaction_type": "read",
                        "status": "dropped" if rating <= 2 else "completed",
                        "progress": random.randint(10, 80) if rating <= 2 else 100,
                        "created_at": created_at.strftime("%Y-%m-%d %H:%M:%S")
                    })
                
            # Every book selected is at least viewed
            interaction_records.append({
                "user_id": user_id,
                "book_id": b_id,
                "interaction_type": "view",
                "status": "",
                "progress": 0,
                "created_at": (created_at - timedelta(minutes=10)).strftime("%Y-%m-%d %H:%M:%S")
            })

    # Save to CSV
    ratings_df = pd.DataFrame(rating_records)
    ratings_df.to_csv(PROCESSED_RATINGS_PATH, index=False)
    print(f"Generated {len(ratings_df)} user ratings.")
    
    interactions_df = pd.DataFrame(interaction_records)
    interactions_df.to_csv(PROCESSED_INTERACTIONS_PATH, index=False)
    print(f"Generated {len(interactions_df)} user-book interactions.")
    
    # Save users metadata to help onboarding testing if needed
    users_df = pd.DataFrame(user_records)
    users_df.to_csv("data/processed/users.csv", index=False)
    print("Saved user persona metadata.")

if __name__ == "__main__":
    download_dataset()
    books_df = clean_data()
    generate_synthetic_interactions(books_df)
    print("Data download and generation complete!")
