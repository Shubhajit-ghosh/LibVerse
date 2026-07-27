import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sqlalchemy.orm import Session
from app.models.book import Book

# Cache for vectorizer and precomputed TF-IDF matrix
_vectorizer = None
_tfidf_matrix = None
_book_id_to_idx = {}
_idx_to_book_id = {}

def get_book_text_corpus(db: Session):
    """
    Fetch all books from database and build a textual corpus for TF-IDF.
    """
    books = db.query(Book).all()
    
    corpus = []
    book_ids = []
    
    for book in books:
        # Extract fields
        title = book.title or ""
        authors = ", ".join([a.name for a in book.authors])
        genres = ", ".join([g.name for g in book.genres])
        desc = book.description or ""
        
        # Combine fields into a single text representation
        combined_text = f"{title} {authors} {genres} {desc}"
        corpus.append(combined_text)
        book_ids.append(book.id)
        
    return corpus, book_ids

def build_tfidf_features(db: Session, force_rebuild: bool = False):
    """
    Builds and caches the TF-IDF vectorizer and similarity matrices in memory.
    """
    global _vectorizer, _tfidf_matrix, _book_id_to_idx, _idx_to_book_id
    
    if _tfidf_matrix is not None and not force_rebuild:
        return _vectorizer, _tfidf_matrix, _book_id_to_idx, _idx_to_book_id
        
    corpus, book_ids = get_book_text_corpus(db)
    
    if not corpus:
        return None, None, {}, {}
        
    # Fit TF-IDF Vectorizer
    vectorizer = TfidfVectorizer(stop_words='english', max_features=5000)
    tfidf_matrix = vectorizer.fit_transform(corpus)
    
    # Map book IDs to matrix row indices
    book_id_to_idx = {book_id: idx for idx, book_id in enumerate(book_ids)}
    idx_to_book_id = {idx: book_id for idx, book_id in enumerate(book_ids)}
    
    # Save to global cache
    _vectorizer = vectorizer
    _tfidf_matrix = tfidf_matrix
    _book_id_to_idx = book_id_to_idx
    _idx_to_book_id = idx_to_book_id
    
    return _vectorizer, _tfidf_matrix, _book_id_to_idx, _idx_to_book_id
