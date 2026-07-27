import os
import sys
import pandas as pd
from datetime import datetime

# Add parent directory to path so we can import from app
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from app.core.database import Base, engine, SessionLocal
from app.core.security import get_password_hash
from app.models.book import Book, Author, Genre
from app.models.user import User, UserPreference
from app.models.interaction import Rating, UserBookInteraction, SavedBook, ReadingHistory

def ingest_data():
    print("Initializing database schema...")
    # Drop all tables and recreate them to ensure a fresh, clean load
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    print("Database tables created.")

    db = SessionLocal()
    try:
        # 1. Load CSV data
        books_df = pd.read_csv("data/processed/books.csv")
        ratings_df = pd.read_csv("data/processed/ratings.csv")
        interactions_df = pd.read_csv("data/processed/interactions.csv")
        users_df = pd.read_csv("data/processed/users.csv")
        
        # 2. Ingest Authors
        print("Ingesting authors...")
        author_set = set()
        for authors_str in books_df["authors"].dropna():
            for author_name in authors_str.split(","):
                author_set.add(author_name.strip())
        
        author_db_objs = {}
        for author_name in sorted(author_set):
            author = Author(name=author_name)
            db.add(author)
            author_db_objs[author_name] = author
        
        db.flush()
        print(f"Created {len(author_db_objs)} unique authors.")
        
        # 3. Ingest Genres
        print("Ingesting genres...")
        genre_set = set()
        for genres_str in books_df["genres_clean"].dropna():
            for genre_name in genres_str.split(","):
                genre_set.add(genre_name.strip())
                
        genre_db_objs = {}
        for genre_name in sorted(genre_set):
            genre = Genre(name=genre_name)
            db.add(genre)
            genre_db_objs[genre_name] = genre
            
        db.flush()
        print(f"Created {len(genre_db_objs)} unique genres.")

        # 4. Ingest Books and Link to Authors & Genres
        print("Ingesting books...")
        book_db_objs = {}
        
        for idx, row in books_df.iterrows():
            book_id = int(row["id"])
            book = Book(
                id=book_id,
                title=row["title"],
                description=row["description"] if pd.notna(row["description"]) else "",
                isbn=row["isbn"] if pd.notna(row["isbn"]) else "",
                isbn13=str(row["isbn13"]) if pd.notna(row["isbn13"]) else "",
                image_url=row["image_url"],
                average_rating=float(row["average_rating"]),
                ratings_count=int(row["ratings_count"]),
                pages=int(row["pages"]),
                publication_year=int(row["publication_year"]),
                publish_date=str(row["publish_date"])
            )
            
            # Map authors
            if pd.notna(row["authors"]):
                for author_name in row["authors"].split(","):
                    author_name = author_name.strip()
                    if author_name in author_db_objs:
                        book.authors.append(author_db_objs[author_name])
                        
            # Map genres
            if pd.notna(row["genres_clean"]):
                for genre_name in row["genres_clean"].split(","):
                    genre_name = genre_name.strip()
                    if genre_name in genre_db_objs:
                        book.genres.append(genre_db_objs[genre_name])
            
            db.add(book)
            book_db_objs[book_id] = book
            
        db.flush()
        print(f"Created {len(book_db_objs)} books.")

        # 5. Ingest Users and Onboarding Preferences
        print("Ingesting users and setting onboarding preferences...")
        user_db_objs = {}
        hashed_default_pwd = get_password_hash("password123")
        
        for idx, row in users_df.iterrows():
            user_id = int(row["id"])
            user = User(
                id=user_id,
                username=row["username"],
                email=row["email"],
                password_hash=hashed_default_pwd,
                created_at=datetime.now()
            )
            db.add(user)
            user_db_objs[user_id] = user
            
            # Add onboarding preferences (preference score = 1.0)
            if pd.notna(row["fav_genres"]):
                for genre_name in row["fav_genres"].split(","):
                    genre_name = genre_name.strip()
                    if genre_name in genre_db_objs:
                        pref = UserPreference(
                            user_id=user_id,
                            genre_id=genre_db_objs[genre_name].id,
                            preference_score=1.0
                        )
                        db.add(pref)
        
        db.flush()
        print(f"Created {len(user_db_objs)} users with onboarding preferences.")

        # 6. Ingest Ratings
        print("Ingesting user ratings...")
        ratings_count = 0
        for idx, row in ratings_df.iterrows():
            u_id = int(row["user_id"])
            b_id = int(row["book_id"])
            
            # Verify book and user exist in DB
            if u_id in user_db_objs and b_id in book_db_objs:
                rating = Rating(
                    user_id=u_id,
                    book_id=b_id,
                    rating=int(row["rating"]),
                    created_at=datetime.strptime(row["created_at"], "%Y-%m-%d %H:%M:%S")
                )
                db.add(rating)
                ratings_count += 1
                
        db.flush()
        print(f"Ingested {ratings_count} ratings.")

        # 7. Ingest Interactions
        print("Ingesting user interactions (reads, likes, saves, views)...")
        views_count = 0
        likes_count = 0
        saves_count = 0
        reads_count = 0
        
        for idx, row in interactions_df.iterrows():
            u_id = int(row["user_id"])
            b_id = int(row["book_id"])
            itype = row["interaction_type"]
            created_at = datetime.strptime(row["created_at"], "%Y-%m-%d %H:%M:%S")
            
            if u_id not in user_db_objs or b_id not in book_db_objs:
                continue
                
            if itype == "view":
                interaction = UserBookInteraction(
                    user_id=u_id,
                    book_id=b_id,
                    interaction_type="view",
                    created_at=created_at
                )
                db.add(interaction)
                views_count += 1
            elif itype == "like":
                interaction = UserBookInteraction(
                    user_id=u_id,
                    book_id=b_id,
                    interaction_type="like",
                    created_at=created_at
                )
                db.add(interaction)
                likes_count += 1
            elif itype == "save":
                saved = SavedBook(
                    user_id=u_id,
                    book_id=b_id,
                    created_at=created_at
                )
                db.add(saved)
                saves_count += 1
            elif itype == "read":
                reading = ReadingHistory(
                    user_id=u_id,
                    book_id=b_id,
                    status=row["status"],
                    progress=int(row["progress"]),
                    updated_at=created_at
                )
                db.add(reading)
                reads_count += 1
                
        db.commit()
        print(f"Ingested {views_count} views, {likes_count} likes, {saves_count} saves, {reads_count} reading history entries.")
        print("Database ingestion completed successfully!")
        
    except Exception as e:
        db.rollback()
        print(f"Error during ingestion: {e}")
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    ingest_data()
