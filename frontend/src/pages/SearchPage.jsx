import React, { useState, useEffect } from "react";
import api from "../services/api";
import BookCard from "../components/BookCard";
import { Search, ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";

export function SearchPage({ onOpenDetails }) {
  const [books, setBooks] = useState([]);
  const [genres, setGenres] = useState([]);
  const [total, setTotal] = useState(0);
  
  // Filter States
  const [search, setSearch] = useState("");
  const [searchDebounce, setSearchDebounce] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("");
  const [sortBy, setSortBy] = useState("ratings_count");
  const [sortOrder, setSortOrder] = useState("desc");
  
  // Pagination States
  const [page, setPage] = useState(1);
  const [size] = useState(16);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load genres once
  useEffect(() => {
    async function loadGenres() {
      try {
        const genreList = await api.books.genres();
        setGenres(genreList);
      } catch (err) {
        console.error("Failed to load genres", err);
      }
    }
    loadGenres();
  }, []);

  // Fetch books when query params change
  useEffect(() => {
    async function fetchBooks() {
      try {
        setLoading(true);
        setError("");
        const response = await api.books.list({
          page,
          size,
          search: searchDebounce || undefined,
          genre: selectedGenre || undefined,
          sort_by: sortBy,
          sort_order: sortOrder
        });
        setBooks(response.books);
        setTotal(response.total);
      } catch (err) {
        setError("Failed to fetch books.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchBooks();
  }, [page, searchDebounce, selectedGenre, sortBy, sortOrder]);

  // Handle Search Input Change with simple manual debounce / keypress
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setSearchDebounce(search);
  };

  const handleClearSearch = () => {
    setSearch("");
    setSearchDebounce("");
    setPage(1);
  };

  const totalPages = Math.ceil(total / size);

  return (
    <div className="container" style={{ padding: "0 24px 60px 24px" }}>
      <div style={{ textAlign: "left", marginBottom: "32px" }}>
        <h2 style={{ fontSize: "2rem", fontWeight: "800", marginBottom: "8px", fontFamily: "'Playfair Display', Georgia, serif" }}>Explore Catalog</h2>
        <p style={{ color: "var(--text-secondary)" }}>Browse our selection of the top 2,000 highly popular books.</p>
      </div>

      {/* FILTER BAR PANEL */}
      <div className="glass-panel" style={{ padding: "24px", marginBottom: "32px" }}>
        <form onSubmit={handleSearchSubmit} style={{
          display: "flex",
          gap: "16px",
          flexWrap: "wrap",
          alignItems: "center"
        }}>
          {/* Text Search Input */}
          <div style={{ flex: 2, minWidth: "240px", position: "relative", display: "flex" }}>
            <input 
              type="text"
              className="form-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, author, description..."
              style={{ paddingRight: "40px" }}
            />
            <button 
              type="submit"
              style={{
                position: "absolute",
                right: "12px",
                top: "50%",
                transform: "translateY(-50%)",
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "var(--text-muted)"
              }}
            >
              <Search size={18} />
            </button>
          </div>

          {/* Genre Dropdown */}
          <div style={{ flex: 1, minWidth: "150px" }}>
            <select
              className="form-input"
              value={selectedGenre}
              onChange={(e) => { setSelectedGenre(e.target.value); setPage(1); }}
              style={{ appearance: "auto" }}
            >
              <option value="">All Genres</option>
              {genres.map((g) => (
                <option key={g.id} value={g.name}>
                  {g.name.charAt(0).toUpperCase() + g.name.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By Dropdown */}
          <div style={{ flex: 1, minWidth: "140px" }}>
            <select
              className="form-input"
              value={sortBy}
              onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
              style={{ appearance: "auto" }}
            >
              <option value="ratings_count">Popularity</option>
              <option value="average_rating">Average Rating</option>
              <option value="title">Title</option>
              <option value="pages">Length</option>
            </select>
          </div>

          {/* Sort Order Dropdown */}
          <div style={{ flex: 1, minWidth: "100px" }}>
            <select
              className="form-input"
              value={sortOrder}
              onChange={(e) => { setSortOrder(e.target.value); setPage(1); }}
              style={{ appearance: "auto" }}
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </div>
          
          {(search || selectedGenre) && (
            <button 
              type="button" 
              onClick={() => {
                handleClearSearch();
                setSelectedGenre("");
                setPage(1);
              }}
              className="btn btn-secondary"
              style={{ padding: "10px 16px", fontSize: "0.85rem" }}
            >
              Reset
            </button>
          )}
        </form>
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#f87171", padding: "16px", borderRadius: "12px", marginBottom: "20px" }}>
          {error}
        </div>
      )}

      {/* BOOKS LIST / GRID */}
      {loading ? (
        <div style={{ textAlign: "center", padding: "100px" }}>
          <h3>Updating catalog view...</h3>
        </div>
      ) : books.length === 0 ? (
        <div className="glass-panel" style={{ padding: "80px", textAlign: "center", color: "var(--text-secondary)" }}>
          No books found matching the selected filters. Try broadening your keywords.
        </div>
      ) : (
        <>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
            gap: "24px",
            marginBottom: "40px"
          }}>
            {books.map((book) => (
              <BookCard 
                key={book.id} 
                book={book} 
                onOpenDetails={onOpenDetails} 
              />
            ))}
          </div>

          {/* PAGINATION PANEL */}
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "16px 24px",
            background: "rgba(92, 70, 52, 0.04)",
            border: "1px solid var(--border-glass)",
            borderRadius: "8px"
          }}>
            <div style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>
              Showing {((page - 1) * size) + 1} - {Math.min(page * size, total)} of {total.toLocaleString()} books
            </div>
            
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              <button
                className="btn btn-secondary btn-icon"
                onClick={() => setPage(p => Math.max(p - 1, 1))}
                disabled={page === 1}
                style={{ opacity: page === 1 ? 0.5 : 1 }}
              >
                <ChevronLeft size={18} />
              </button>
              
              <span style={{ fontSize: "0.9rem", fontWeight: "bold" }}>
                Page {page} of {totalPages}
              </span>
              
              <button
                className="btn btn-secondary btn-icon"
                onClick={() => setPage(p => Math.min(p + 1, totalPages))}
                disabled={page === totalPages}
                style={{ opacity: page === totalPages ? 0.5 : 1 }}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
export default SearchPage;
