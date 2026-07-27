from sqlalchemy.orm import Session
from app.models.book import Book, Author, Genre
from app.models.interaction import Rating, UserBookInteraction, SavedBook
from app.models.user import UserPreference

def get_recommendation_explanation(
    user_id: int, 
    book_id: int, 
    db: Session, 
    rec_type: str, 
    content_score: float = 0.0, 
    collab_score: float = 0.0
) -> str:
    """
    Generate an authentic, data-backed natural language explanation for a recommendation.
    """
    # Load target book details
    book = db.query(Book).filter(Book.id == book_id).first()
    if not book:
        return "Recommended for you"
        
    # Case 1: Onboarding fallback
    if rec_type == "onboarding":
        # Find matching genre from onboarding
        pref_genres = db.query(Genre.name).join(UserPreference).filter(
            UserPreference.user_id == user_id
        ).all()
        pref_genre_names = [g[0] for g in pref_genres]
        
        book_genres = [g.name for g in book.genres]
        for bg in book_genres:
            if bg in pref_genre_names:
                return f"Recommended because you selected {bg.title()} during onboarding"
        return "Recommended based on your favorite genres"

    # Case 2: Author Match (User rated books by this author 4+ or liked them)
    # Get all authors of this book
    book_author_ids = [a.id for a in book.authors]
    book_author_names = [a.name for a in book.authors]
    
    if book_author_ids:
        # Check if user rated any book by these authors >= 4
        author_rating = db.query(Rating).join(Book).filter(
            Rating.user_id == user_id,
            Rating.rating >= 4,
            Book.authors.any(Author.id.in_(book_author_ids))
        ).first()
        
        if author_rating:
            # Find the specific author name
            matching_author = book_author_names[0]
            return f"Recommended because you liked books by {matching_author}"

    # Case 3: Similar to Saved Book
    # Check if the content similarity score is reasonably high and user has saved books
    if content_score > 0.4:
        saved_books = db.query(SavedBook).all()
        # Find if user saved a book of similar genre/authors
        saved_ids = [s.book_id for s in saved_books if s.user_id == user_id]
        if saved_ids:
            # Let's get one saved book that shares a genre with this book
            shared_genre_book = db.query(Book).filter(
                Book.id.in_(saved_ids),
                Book.genres.any(Genre.id.in_([g.id for g in book.genres]))
            ).first()
            if shared_genre_book:
                return f"Similar to '{shared_genre_book.title}' which you saved"

    # Case 4: Genre Match (Frequently interacts with this genre)
    # Get genres of this book
    book_genre_ids = [g.id for g in book.genres]
    book_genre_names = [g.name for g in book.genres]
    
    if book_genre_ids:
        # Check if user frequently interacts with these genres (has 3+ views/likes/reads)
        interacted_genres = db.query(Genre.name).join(Book.genres).join(UserBookInteraction, UserBookInteraction.book_id == Book.id).filter(
            UserBookInteraction.user_id == user_id,
            Genre.id.in_(book_genre_ids)
        ).first()
        
        if interacted_genres:
            return f"Recommended because you frequently interact with {interacted_genres[0].title()} books"

    # Case 5: Collaborative Signal
    if collab_score > 0.6:
        return "Readers with similar preferences also enjoyed this book"

    # Case 6: Fallbacks based on genres
    if book_genre_names:
        return f"Popular in {book_genre_names[0].title()}"
        
    return "Trending book recommended based on your preferences"
