import React from "react";
import { Star, MessageSquare } from "lucide-react";

export function BookCard({ book, explanation, score, onOpenDetails }) {
  // If the book details are nested in a recommendations endpoint response
  const bookData = book.book || book;
  const rawScore = book.score || score;
  const recExplanation = book.explanation || explanation;

  // Truncate text utility
  const truncate = (text, maxLength) => {
    if (!text) return "";
    return text.length > maxLength ? text.substring(0, maxLength) + "..." : text;
  };

  const authorName = bookData.authors && bookData.authors.length > 0 
    ? bookData.authors[0].name 
    : "Unknown Author";

  return (
    <div 
      className="glass-card" 
      onClick={() => onOpenDetails(bookData.id)}
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        cursor: "pointer",
        overflow: "hidden",
        position: "relative"
      }}
    >
      {/* Cover Image */}
      <div style={{
        height: "220px",
        width: "100%",
        background: "#f3ebe0",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        position: "relative"
      }}>
        <img 
          src={bookData.image_url} 
          alt={bookData.title}
          style={{
            height: "100%",
            width: "100%",
            objectFit: "cover",
            transition: "transform 0.5s ease"
          }}
          onMouseOver={(e) => e.currentTarget.style.transform = "scale(1.05)"}
          onMouseOut={(e) => e.currentTarget.style.transform = "scale(1)"}
        />
        
        {/* Recommendation Score Badge (if present) */}
        {rawScore !== undefined && (
          <div style={{
            position: "absolute",
            top: "12px",
            right: "12px",
            background: "rgba(111, 29, 27, 0.95)",
            color: "white",
            padding: "4px 8px",
            borderRadius: "4px",
            fontSize: "0.75rem",
            fontWeight: "bold",
            boxShadow: "0 2px 4px rgba(68,51,38,0.15)",
            backdropFilter: "blur(4px)"
          }}>
            Match {Math.round(rawScore * 100)}%
          </div>
        )}
      </div>

      {/* Content */}
      <div style={{
        padding: "16px",
        display: "flex",
        flexDirection: "column",
        flexGrow: 1,
        justifyContent: "space-between",
        gap: "12px"
      }}>
        <div>
          <h4 style={{
            fontSize: "1.05rem",
            fontWeight: "700",
            lineHeight: "1.3",
            color: "var(--text-primary)",
            marginBottom: "4px",
            fontFamily: "'Playfair Display', Georgia, serif"
          }}>
            {truncate(bookData.title, 45)}
          </h4>
          <p style={{
            fontSize: "0.85rem",
            color: "var(--text-secondary)",
            marginBottom: "8px"
          }}>
            {authorName}
          </p>
          
          {/* Average Stars */}
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
            fontSize: "0.85rem",
            color: "var(--gold)"
          }}>
            <Star size={14} fill="var(--gold)" style={{ color: "var(--gold)" }} />
            <span style={{ fontWeight: "600", color: "var(--text-primary)" }}>{bookData.average_rating.toFixed(1)}</span>
            <span style={{ color: "var(--text-muted)" }}>({bookData.ratings_count.toLocaleString()})</span>
          </div>
        </div>

        {/* Explainability Tag */}
        {recExplanation && (
          <div style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "6px",
            background: "rgba(194, 149, 69, 0.06)",
            border: "1px solid rgba(194, 149, 69, 0.22)",
            padding: "8px 12px",
            borderRadius: "6px",
            fontSize: "0.8rem",
            color: "#8e6216"
          }}>
            <MessageSquare size={12} style={{ marginTop: "3px", flexShrink: 0, color: "var(--gold)" }} />
            <span>{recExplanation}</span>
          </div>
        )}
      </div>
    </div>
  );
}
export default BookCard;
