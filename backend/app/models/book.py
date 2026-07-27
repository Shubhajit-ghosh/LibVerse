from sqlalchemy import Column, Integer, String, Float, ForeignKey, Table
from sqlalchemy.orm import relationship
from app.core.database import Base

# Association Table for Book-Author relationship
book_authors = Table(
    "book_authors",
    Base.metadata,
    Column("book_id", Integer, ForeignKey("books.id", ondelete="CASCADE"), primary_key=True),
    Column("author_id", Integer, ForeignKey("authors.id", ondelete="CASCADE"), primary_key=True)
)

# Association Table for Book-Genre relationship
book_genres = Table(
    "book_genres",
    Base.metadata,
    Column("book_id", Integer, ForeignKey("books.id", ondelete="CASCADE"), primary_key=True),
    Column("genre_id", Integer, ForeignKey("genres.id", ondelete="CASCADE"), primary_key=True)
)

class Book(Base):
    __tablename__ = "books"

    id = Column(Integer, primary_key=True, index=True)  # Maps to the Goodreads book_id
    title = Column(String, nullable=False, index=True)
    description = Column(String, nullable=True)
    isbn = Column(String, nullable=True)
    isbn13 = Column(String, nullable=True)
    image_url = Column(String, nullable=True)
    average_rating = Column(Float, default=0.0)
    ratings_count = Column(Integer, default=0)
    pages = Column(Integer, default=0)
    publication_year = Column(Integer, default=2000)
    publish_date = Column(String, nullable=True)

    # Relationships
    authors = relationship("Author", secondary=book_authors, back_populates="books")
    genres = relationship("Genre", secondary=book_genres, back_populates="books")
    ratings = relationship("Rating", back_populates="book", cascade="all, delete-orphan")
    interactions = relationship("UserBookInteraction", back_populates="book", cascade="all, delete-orphan")
    saved_by_users = relationship("SavedBook", back_populates="book", cascade="all, delete-orphan")
    reading_records = relationship("ReadingHistory", back_populates="book", cascade="all, delete-orphan")

class Author(Base):
    __tablename__ = "authors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False, index=True)

    # Relationships
    books = relationship("Book", secondary=book_authors, back_populates="authors")

class Genre(Base):
    __tablename__ = "genres"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False, index=True)

    # Relationships
    books = relationship("Book", secondary=book_genres, back_populates="genres")
    user_preferences = relationship("UserPreference", back_populates="genre", cascade="all, delete-orphan")
