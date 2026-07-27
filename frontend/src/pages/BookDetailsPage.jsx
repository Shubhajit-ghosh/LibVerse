import React, { useState, useEffect } from "react";
import api from "../services/api";
import { Star, Heart, ThumbsUp, ArrowLeft, Check, Bookmark, BookOpen } from "lucide-react";

export function BookDetailsPage({ bookId, onBack, onNavigateToBook }) {
  const [bookDetails, setBookDetails] = useState(null);
  const [similarBooks, setSimilarBooks] = useState([]);
  
  // User interaction states
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [userRating, setUserRating] = useState(null);
  const [hoverRating, setHoverRating] = useState(null);
  
  // Reading history tracking
  const [readingStatus, setReadingStatus] = useState("reading");
  const [progress, setProgress] = useState(0);
  
  const [loading, setLoading] = useState(true);
  const [similarLoading, setSimilarLoading] = useState(true);
  const [updatingProgress, setUpdatingProgress] = useState(false);
  const [error, setError] = useState("");

  const loadBookData = async () => {
    try {
      setLoading(true);
      setError("");
      
      // Load details
      const response = await api.books.get(bookId);
      setBookDetails(response.book);
      
      // Load user states
      setIsLiked(response.user_state.is_liked);
      setIsSaved(response.user_state.is_saved);
      setUserRating(response.user_state.user_rating);
      setReadingStatus(response.user_state.reading_status || "reading");
      setProgress(response.user_state.reading_progress || 0);
      
      // Load similar books
      setSimilarLoading(true);
      const similar = await api.recommendations.getSimilar(bookId, 5);
      setSimilarBooks(similar);
    } catch (err) {
      setError("Failed to load book details.");
      console.error(err);
    } finally {
      setLoading(false);
      setSimilarLoading(false);
    }
  };

  useEffect(() => {
    loadBookData();
    // Record view interaction
    api.interactions.record(bookId, "view").catch(console.error);
  }, [bookId]);

  const handleToggleLike = async () => {
    try {
      setIsLiked(!isLiked);
      await api.interactions.record(bookId, "like");
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleSave = async () => {
    try {
      const response = await api.interactions.toggleSave(bookId);
      setIsSaved(response.saved);
    } catch (err) {
      console.error(err);
    }
  };

  const handleRate = async (ratingVal) => {
    try {
      setUserRating(ratingVal);
      const response = await api.interactions.rate(bookId, ratingVal);
      // Reload details to update average rating and count on page
      const updated = await api.books.get(bookId);
      setBookDetails(updated.book);
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateProgress = async (e) => {
    e.preventDefault();
    setUpdatingProgress(true);
    try {
      await api.interactions.updateReadingHistory(bookId, readingStatus, progress);
      alert("Reading progress updated successfully!");
    } catch (err) {
      console.error(err);
      alert("Failed to update progress.");
    } finally {
      setUpdatingProgress(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "80vh" }}>
        <h3>Loading book details...</h3>
      </div>
    );
  }

  if (error || !bookDetails) {
    return (
      <div className="container" style={{ padding: "40px 24px", textAlign: "center" }}>
        <div style={{ color: "#f87171", marginBottom: "20px" }}>{error || "Book not found"}</div>
        <button onClick={onBack} className="btn btn-secondary">Go Back</button>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: "0 24px 60px 24px" }}>
      {/* Back Button */}
      <button 
        onClick={onBack} 
        className="btn btn-secondary"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          marginBottom: "32px",
          padding: "8px 16px",
          fontSize: "0.9rem"
        }}
      >
        <ArrowLeft size={16} />
        <span>Back to lists</span>
      </button>

      {/* Main Details Panel */}
      <div className="glass-panel" style={{
        display: "flex",
        flexDirection: "row",
        gap: "40px",
        padding: "40px",
        flexWrap: "wrap",
        alignItems: "flex-start",
        marginBottom: "48px"
      }}>
        {/* LEFT COLUMN: Cover, Rating, Quick Actions */}
        <div style={{
          flex: 1,
          minWidth: "260px",
          display: "flex",
          flexDirection: "column",
          gap: "24px"
        }}>
          {/* Cover Cover */}
          <div style={{
            background: "#131b2e",
            borderRadius: "12px",
            overflow: "hidden",
            boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            height: "360px",
            width: "100%"
          }}>
            <img 
              src={bookDetails.image_url} 
              alt={bookDetails.title}
              style={{ height: "100%", width: "100%", objectFit: "cover" }}
            />
          </div>

          {/* Action Buttons */}
          <div style={{ display: "flex", gap: "12px" }}>
            <button 
              onClick={handleToggleSave}
              className="btn btn-secondary"
              style={{
                flex: 1,
                gap: "8px",
                borderColor: isSaved ? "rgba(111, 29, 27, 0.4)" : "var(--border-glass)",
                background: isSaved ? "rgba(111, 29, 27, 0.05)" : "rgba(255,255,255,0.02)"
              }}
            >
              <Heart size={18} fill={isSaved ? "var(--primary)" : "none"} style={{ color: isSaved ? "var(--primary)" : "var(--text-muted)" }} />
              <span style={{ color: isSaved ? "var(--primary)" : "var(--text-secondary)" }}>{isSaved ? "Saved" : "Save"}</span>
            </button>
            <button 
              onClick={handleToggleLike}
              className="btn btn-secondary"
              style={{
                flex: 1,
                gap: "8px",
                borderColor: isLiked ? "rgba(40, 75, 60, 0.4)" : "var(--border-glass)",
                background: isLiked ? "rgba(40, 75, 60, 0.05)" : "rgba(255,255,255,0.02)"
              }}
            >
              <ThumbsUp size={18} fill={isLiked ? "var(--accent-cyan)" : "none"} style={{ color: isLiked ? "var(--accent-cyan)" : "var(--text-muted)" }} />
              <span style={{ color: isLiked ? "var(--accent-cyan)" : "var(--text-secondary)" }}>{isLiked ? "Liked" : "Like"}</span>
            </button>
          </div>

          {/* Rate Book Stars */}
          <div className="glass-card" style={{ padding: "20px", display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
            <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)", fontWeight: "bold" }}>Your Rating</span>
            <div style={{ display: "flex", gap: "6px" }}>
              {[1, 2, 3, 4, 5].map((val) => {
                const isFilled = hoverRating !== null ? val <= hoverRating : val <= (userRating || 0);
                return (
                  <Star 
                    key={val}
                    size={28}
                    onClick={() => handleRate(val)}
                    onMouseEnter={() => setHoverRating(val)}
                    onMouseLeave={() => setHoverRating(null)}
                    fill={isFilled ? "var(--gold)" : "none"}
                    style={{
                      color: isFilled ? "var(--gold)" : "#d1c7bd",
                      cursor: "pointer",
                      transition: "transform 0.1s"
                    }}
                    onMouseOver={(e) => e.currentTarget.style.transform = "scale(1.1)"}
                    onMouseOut={(e) => e.currentTarget.style.transform = "scale(1)"}
                  />
                );
              })}
            </div>
            {userRating ? (
              <span style={{ fontSize: "0.8rem", color: "var(--gold)", fontWeight: "600" }}>Rated {userRating} / 5</span>
            ) : (
              <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Click stars to rate</span>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Book details, description, reading logger */}
        <div style={{
          flex: 2,
          minWidth: "300px",
          display: "flex",
          flexDirection: "column",
          gap: "28px",
          textAlign: "left"
        }}>
          <div>
            <h1 style={{ fontSize: "2.25rem", fontWeight: "800", letterSpacing: "-1px", lineHeight: "1.2", marginBottom: "8px", fontFamily: "'Playfair Display', Georgia, serif" }}>
              {bookDetails.title}
            </h1>
            <p style={{ fontSize: "1.1rem", color: "var(--text-secondary)", marginBottom: "16px" }}>
              by {bookDetails.authors.map(a => a.name).join(", ")}
            </p>
            
            {/* Meta tags (Pages, Year, Rating) */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
              {/* Avg stars */}
              <div style={{ display: "flex", alignItems: "center", gap: "6px", background: "rgba(189, 162, 96, 0.08)", border: "1px solid rgba(189, 162, 96, 0.2)", padding: "6px 12px", borderRadius: "8px", fontSize: "0.85rem", color: "var(--gold)" }}>
                <Star size={14} fill="var(--gold)" style={{ color: "var(--gold)" }} />
                <span style={{ fontWeight: "bold", color: "var(--text-primary)" }}>{bookDetails.average_rating.toFixed(2)}</span>
                <span style={{ color: "var(--text-muted)" }}>({bookDetails.ratings_count.toLocaleString()})</span>
              </div>
              <div style={{ background: "rgba(92, 70, 52, 0.03)", border: "1px solid var(--border-glass)", padding: "6px 12px", borderRadius: "8px", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                {bookDetails.pages} Pages
              </div>
              <div style={{ background: "rgba(92, 70, 52, 0.03)", border: "1px solid var(--border-glass)", padding: "6px 12px", borderRadius: "8px", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                Published {bookDetails.publication_year}
              </div>
            </div>
          </div>

          {/* Genres Badges */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {bookDetails.genres.map((g) => (
              <span 
                key={g.id}
                style={{
                  padding: "4px 12px",
                  background: "rgba(99, 102, 241, 0.1)",
                  border: "1px solid rgba(99, 102, 241, 0.2)",
                  borderRadius: "9999px",
                  fontSize: "0.8rem",
                  fontWeight: "600",
                  color: "#a5b4fc"
                }}
              >
                {g.name.charAt(0).toUpperCase() + g.name.slice(1)}
              </span>
            ))}
          </div>

          {/* Description */}
          <div>
            <h4 style={{ fontSize: "1.1rem", fontWeight: "700", marginBottom: "10px" }}>Synopsis</h4>
            <p style={{ color: "#d1d5db", lineHeight: "1.6", fontSize: "0.95rem", whiteSpace: "pre-wrap" }}>
              {bookDetails.description}
            </p>
          </div>

          {/* READING LOG PROGRESS LOGGER */}
          <div className="glass-panel" style={{ padding: "24px", border: "1px solid rgba(99, 102, 241, 0.2)" }}>
            <h4 style={{ fontSize: "1.05rem", fontWeight: "700", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
              <BookOpen size={18} style={{ color: "#6366f1" }} />
              <span>Track Reading Status</span>
            </h4>
            
            <form onSubmit={handleUpdateProgress} style={{
              display: "flex",
              flexDirection: "row",
              gap: "20px",
              flexWrap: "wrap",
              alignItems: "flex-end"
            }}>
              {/* Dropdown status */}
              <div style={{ flex: 1, minWidth: "150px", display: "flex", flexDirection: "column", gap: "8px" }}>
                <label style={{ fontSize: "0.8rem", fontWeight: "bold", color: "var(--text-secondary)" }}>Status</label>
                <select 
                  className="form-input" 
                  value={readingStatus}
                  onChange={(e) => {
                    const val = e.target.value;
                    setReadingStatus(val);
                    if (val === "completed") setProgress(bookDetails.pages);
                  }}
                  style={{ appearance: "auto" }}
                >
                  <option value="reading">Currently Reading</option>
                  <option value="completed">Completed</option>
                  <option value="dropped">Dropped</option>
                </select>
              </div>

              {/* Progress pages */}
              <div style={{ flex: 1.5, minWidth: "200px", display: "flex", flexDirection: "column", gap: "8px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", fontWeight: "bold", color: "var(--text-secondary)" }}>
                  <label>Current Progress</label>
                  <span>{progress} / {bookDetails.pages} pages ({Math.round((progress / bookDetails.pages) * 100)}%)</span>
                </div>
                <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                  <input 
                    type="range"
                    min="0"
                    max={bookDetails.pages}
                    value={progress}
                    onChange={(e) => setProgress(parseInt(e.target.value))}
                    disabled={readingStatus === "completed"}
                    style={{ flex: 1, accentColor: "var(--primary)" }}
                  />
                  <input 
                    type="number"
                    min="0"
                    max={bookDetails.pages}
                    value={progress}
                    onChange={(e) => setProgress(Math.min(parseInt(e.target.value) || 0, bookDetails.pages))}
                    disabled={readingStatus === "completed"}
                    className="form-input"
                    style={{ width: "80px", padding: "6px" }}
                  />
                </div>
              </div>

              <button 
                type="submit"
                className="btn btn-primary"
                disabled={updatingProgress}
                style={{ padding: "10px 20px" }}
              >
                {updatingProgress ? "Saving..." : "Save Progress"}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* SIMILAR BOOKS SECTION */}
      <div style={{ textAlign: "left" }}>
        <h3 style={{ fontSize: "1.4rem", fontWeight: "700", marginBottom: "20px" }}>Similar Books</h3>
        
        {similarLoading ? (
          <div>Loading similar books...</div>
        ) : similarBooks.length === 0 ? (
          <div style={{ color: "var(--text-secondary)" }}>No similar books found in the database.</div>
        ) : (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
            gap: "24px"
          }}>
            {similarBooks.map((sim) => (
              <div 
                key={sim.book.id}
                onClick={() => onNavigateToBook(sim.book.id)}
                className="glass-card"
                style={{
                  padding: "12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                  cursor: "pointer"
                }}
              >
                <div style={{ height: "180px", width: "100%", overflow: "hidden", borderRadius: "8px" }}>
                  <img 
                    src={sim.book.image_url} 
                    alt={sim.book.title} 
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                </div>
                <div>
                  <h5 style={{ fontSize: "0.9rem", fontWeight: "700", color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontFamily: "'Playfair Display', Georgia, serif" }}>
                    {sim.book.title}
                  </h5>
                  <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {sim.book.authors[0]?.name || "Unknown"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
export default BookDetailsPage;
