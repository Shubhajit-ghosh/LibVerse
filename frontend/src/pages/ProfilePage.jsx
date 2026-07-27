import React, { useState, useEffect } from "react";
import api from "../services/api";
import { Star, Heart, BookOpen, Clock, Award } from "lucide-react";

export function ProfilePage({ onOpenDetails }) {
  const [profile, setProfile] = useState(null);
  
  // Lists
  const [savedBooks, setSavedBooks] = useState([]);
  const [ratings, setRatings] = useState([]);
  const [history, setHistory] = useState([]);
  
  // States
  const [activeTab, setActiveTab] = useState("reading"); // 'reading', 'saved', 'ratings'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchProfileData = async () => {
    try {
      setLoading(true);
      setError("");
      
      // Load stats
      const stats = await api.users.getProfile();
      setProfile(stats);
      
      // Load history
      const historyList = await api.users.getReadingHistory();
      setHistory(historyList);
      
      // Load saved books
      const saved = await api.users.getSavedBooks();
      setSavedBooks(saved);
      
      // Load ratings
      const rated = await api.users.getRatings();
      setRatings(rated);
      
    } catch (err) {
      setError("Failed to load profile details.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileData();
  }, []);

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "80vh" }}>
        <h3>Loading profile statistics...</h3>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="container" style={{ padding: "40px 24px", textAlign: "center" }}>
        <div style={{ color: "#f87171", marginBottom: "20px" }}>{error || "Profile not found"}</div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: "0 24px 60px 24px" }}>
      <div style={{ textAlign: "left", marginBottom: "32px" }}>
        <h2 style={{ fontSize: "2rem", fontWeight: "800", marginBottom: "8px", fontFamily: "'Playfair Display', Georgia, serif" }}>User Profile</h2>
        <p style={{ color: "var(--text-secondary)" }}>Track your reading stats, saved books, and ratings.</p>
      </div>

      {/* STATS OVERVIEW CARDS */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        gap: "24px",
        marginBottom: "40px"
      }}>
        {/* User Card */}
        <div className="glass-panel" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "8px", textAlign: "left" }}>
          <span style={{ fontSize: "0.85rem", color: "var(--primary)", fontWeight: "bold" }}>Account</span>
          <h3 style={{ fontSize: "1.25rem", fontWeight: "700" }}>{profile.user.username}</h3>
          <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>{profile.user.email}</p>
        </div>

        {/* Favorite Genres Card */}
        <div className="glass-panel" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "8px", textAlign: "left" }}>
          <span style={{ fontSize: "0.85rem", color: "var(--gold)", fontWeight: "bold" }}>Favorite Genres</span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "4px" }}>
            {profile.favorite_genres.map((g, idx) => (
              <span key={idx} style={{
                background: "rgba(194, 149, 69, 0.08)",
                border: "1px solid rgba(194, 149, 69, 0.2)",
                color: "#8e6216",
                padding: "2px 8px",
                borderRadius: "4px",
                fontSize: "0.75rem",
                fontWeight: "600"
              }}>
                {g.charAt(0).toUpperCase() + g.slice(1)}
              </span>
            ))}
          </div>
        </div>

        {/* Stats count Card */}
        <div className="glass-panel" style={{
          padding: "24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center"
        }}>
          <div style={{ display: "flex", gap: "16px" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "1.5rem", fontWeight: "800", color: "var(--gold)" }}>{profile.read_count}</div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", textTransform: "uppercase" }}>Read</div>
            </div>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "1.5rem", fontWeight: "800", color: "var(--primary)" }}>{profile.saved_count}</div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", textTransform: "uppercase" }}>Saved</div>
            </div>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: "1.5rem", fontWeight: "800", color: "var(--gold)" }}>{profile.rated_count}</div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)", textTransform: "uppercase" }}>Rated</div>
            </div>
          </div>
        </div>
      </div>

      {/* TABS CONTROLLER */}
      <div style={{
        display: "flex",
        borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
        marginBottom: "32px",
        gap: "24px"
      }}>
        <button
          onClick={() => setActiveTab("reading")}
          style={{
            background: "none",
            border: "none",
            borderBottom: activeTab === "reading" ? "2px solid #6366f1" : "none",
            color: activeTab === "reading" ? "#f3f4f6" : "#6b7280",
            padding: "12px 4px",
            fontSize: "1rem",
            fontWeight: "600",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "8px"
          }}
        >
          <BookOpen size={16} />
          <span>Currently Reading & History</span>
        </button>

        <button
          onClick={() => setActiveTab("saved")}
          style={{
            background: "none",
            border: "none",
            borderBottom: activeTab === "saved" ? "2px solid #ec4899" : "none",
            color: activeTab === "saved" ? "#f3f4f6" : "#6b7280",
            padding: "12px 4px",
            fontSize: "1rem",
            fontWeight: "600",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "8px"
          }}
        >
          <Heart size={16} />
          <span>Saved Books</span>
        </button>

        <button
          onClick={() => setActiveTab("ratings")}
          style={{
            background: "none",
            border: "none",
            borderBottom: activeTab === "ratings" ? "2px solid #fbbf24" : "none",
            color: activeTab === "ratings" ? "#f3f4f6" : "#6b7280",
            padding: "12px 4px",
            fontSize: "1rem",
            fontWeight: "600",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "8px"
          }}
        >
          <Star size={16} />
          <span>My Ratings</span>
        </button>
      </div>

      {/* TAB CONTENT GRID */}
      <div>
        {/* READING HISTORY TAB */}
        {activeTab === "reading" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px", textAlign: "left" }}>
            {history.length === 0 ? (
              <div className="glass-panel" style={{ padding: "40px", textAlign: "center", color: "var(--text-secondary)" }}>
                You haven't tracked any reading progress yet. Open a book details page to update your status.
              </div>
            ) : (
              history.map((item, idx) => (
                <div 
                  key={idx}
                  className="glass-panel"
                  onClick={() => onOpenDetails(item.book.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "24px",
                    padding: "16px 24px",
                    cursor: "pointer",
                    flexWrap: "wrap"
                  }}
                >
                  <img 
                    src={item.book.image_url} 
                    alt={item.book.title} 
                    style={{ width: "50px", height: "70px", objectFit: "cover", borderRadius: "4px" }}
                  />
                  <div style={{ flex: 2, minWidth: "150px" }}>
                    <h4 style={{ fontSize: "1rem", fontWeight: "700", fontFamily: "'Playfair Display', Georgia, serif" }}>{item.book.title}</h4>
                    <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>by {item.book.authors[0]?.name || "Unknown"}</p>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Clock size={14} style={{ color: "var(--primary)" }} />
                    <span style={{
                      fontSize: "0.85rem",
                      fontWeight: "700",
                      color: item.status === "completed" ? "#10b981" : item.status === "dropped" ? "#f87171" : "#3b82f6"
                    }}>
                      {item.status.toUpperCase()}
                    </span>
                  </div>
                  <div style={{ flex: 1, minWidth: "120px", display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>Progress: {item.progress} / {item.book.pages} pages</span>
                    <div style={{ width: "100%", height: "6px", background: "rgba(92, 70, 52, 0.08)", borderRadius: "3px", overflow: "hidden" }}>
                      <div style={{ width: `${(item.progress / item.book.pages) * 100}%`, height: "100%", background: "var(--primary-gradient)" }} />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* SAVED BOOKS TAB */}
        {activeTab === "saved" && (
          <div>
            {savedBooks.length === 0 ? (
              <div className="glass-panel" style={{ padding: "40px", textAlign: "center", color: "var(--text-secondary)" }}>
                No saved books yet. Heart a book on its details page to save it for later.
              </div>
            ) : (
              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                gap: "24px"
              }}>
                {savedBooks.map((book) => (
                  <div 
                    key={book.id}
                    onClick={() => onOpenDetails(book.id)}
                    className="glass-card"
                    style={{
                      padding: "12px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                      cursor: "pointer",
                      textAlign: "left"
                    }}
                  >
                    <div style={{ height: "200px", overflow: "hidden", borderRadius: "8px" }}>
                      <img src={book.image_url} alt={book.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    </div>
                    <div>
                      <h4 style={{ fontSize: "0.95rem", fontWeight: "700", color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontFamily: "'Playfair Display', Georgia, serif" }}>
                        {book.title}
                      </h4>
                      <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {book.authors[0]?.name || "Unknown"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MY RATINGS TAB */}
        {activeTab === "ratings" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px", textAlign: "left" }}>
            {ratings.length === 0 ? (
              <div className="glass-panel" style={{ padding: "40px", textAlign: "center", color: "var(--text-secondary)" }}>
                You haven't rated any books yet.
              </div>
            ) : (
              ratings.map((item, idx) => (
                <div 
                  key={idx}
                  className="glass-panel"
                  onClick={() => onOpenDetails(item.book.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "24px",
                    padding: "16px 24px",
                    cursor: "pointer",
                    flexWrap: "wrap"
                  }}
                >
                  <img 
                    src={item.book.image_url} 
                    alt={item.book.title} 
                    style={{ width: "50px", height: "70px", objectFit: "cover", borderRadius: "4px" }}
                  />
                  <div style={{ flex: 2, minWidth: "150px" }}>
                    <h4 style={{ fontSize: "1rem", fontWeight: "700", fontFamily: "'Playfair Display', Georgia, serif" }}>{item.book.title}</h4>
                    <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>by {item.book.authors[0]?.name || "Unknown"}</p>
                  </div>
                  
                  {/* Stars display */}
                  <div style={{ display: "flex", gap: "2px", alignItems: "center" }}>
                    {[1, 2, 3, 4, 5].map((val) => (
                      <Star 
                        key={val} 
                        size={16} 
                        fill={val <= item.user_rating ? "var(--gold)" : "none"} 
                        style={{ color: val <= item.user_rating ? "var(--gold)" : "#d1c7bd" }} 
                      />
                    ))}
                    <span style={{ fontSize: "0.85rem", fontWeight: "700", marginLeft: "6px", color: "var(--gold)" }}>
                      ({item.user_rating} / 5)
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
export default ProfilePage;
