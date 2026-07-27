import React, { useState, useEffect } from "react";
import api from "../services/api";
import { BookCard } from "../components/BookCard";
import { useAuth } from "../context/AuthContext";
import { Sliders, Sparkles, Flame, HelpCircle } from "lucide-react";

export function DashboardPage({ onOpenDetails }) {
  const { user } = useAuth();
  
  const [recommendations, setRecommendations] = useState([]);
  const [trendingBooks, setTrendingBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  
  // Hybrid Weights Control
  const [wCollab, setWCollab] = useState(0.5);
  const [wContent, setWContent] = useState(0.5);

  const loadDashboardData = async (weights = { w_content: 0.5, w_collab: 0.5 }, isUpdate = false) => {
    try {
      if (isUpdate) setRefreshing(true);
      else setLoading(true);
      
      setError("");
      
      // Fetch personalized hybrid recommendations
      const recs = await api.recommendations.getPersonalized({
        limit: 10,
        w_content: weights.w_content,
        w_collab: weights.w_collab
      });
      setRecommendations(recs);
      
      if (!isUpdate) {
        // Fetch trending books (top 10 by ratings count)
        const trending = await api.books.list({ size: 10, sort_by: "ratings_count" });
        setTrendingBooks(trending.books);
      }
    } catch (err) {
      setError("Failed to load dashboard recommendations.");
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboardData({ w_content: wContent, w_collab: wCollab });
  }, []);

  const handleWeightChange = (e) => {
    const val = parseFloat(e.target.value);
    setWCollab(val);
    setWContent(parseFloat((1.0 - val).toFixed(2)));
  };

  const handleApplyWeights = () => {
    loadDashboardData({ w_content: wContent, w_collab: wCollab }, true);
  };

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "80vh" }}>
        <h3>Loading your personalized dashboard...</h3>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: "0 24px 60px 24px" }}>
      {/* Welcome Banner */}
      <div style={{
        background: "linear-gradient(135deg, rgba(111, 29, 27, 0.08) 0%, rgba(194, 149, 69, 0.05) 100%)",
        border: "1px solid rgba(111, 29, 27, 0.15)",
        borderRadius: "12px",
        padding: "40px",
        marginBottom: "40px",
        position: "relative",
        overflow: "hidden"
      }}>
        <div style={{ position: "relative", zIndex: 10, textAlign: "left" }}>
          <h2 style={{ fontSize: "2rem", fontWeight: "800", marginBottom: "8px", fontFamily: "'Playfair Display', Georgia, serif" }}>
            Hello, {user?.username || "Reader"}!
          </h2>
          <p style={{ color: "var(--text-secondary)", maxWidth: "600px", lineHeight: "1.6" }}>
            Your personalized discovery engine is warmed up. Explore recommendations below, or adjust the sliders on the right to balance community trends with content metadata.
          </p>
        </div>
      </div>

      <div style={{
        display: "flex",
        flexDirection: "row",
        gap: "40px",
        flexWrap: "wrap-reverse",
        alignItems: "flex-start"
      }}>
        {/* RECOMMENDATIONS CAROUSEL/GRID */}
        <div style={{ flex: 3, minWidth: "300px", display: "flex", flexDirection: "column", gap: "48px" }}>
          
          {/* PERSONALIZED RECOMMENDATIONS SECTION */}
          <div>
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "24px"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <Sparkles style={{ color: "var(--gold)" }} size={24} />
                <h3 style={{ fontSize: "1.5rem", fontWeight: "700" }}>Recommended For You</h3>
              </div>
              {refreshing && <span style={{ fontSize: "0.85rem", color: "var(--primary)" }}>Re-computing...</span>}
            </div>

            {error && (
              <div style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#f87171", padding: "16px", borderRadius: "12px", marginBottom: "20px" }}>
                {error}
              </div>
            )}

            {recommendations.length === 0 ? (
              <div className="glass-panel" style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>
                No recommendations found. Try adjusting your preferences or explore more books to build your profile.
              </div>
            ) : (
              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                gap: "24px"
              }}>
                {recommendations.map((rec) => (
                  <BookCard 
                    key={rec.book.id} 
                    book={rec.book} 
                    explanation={rec.explanation}
                    score={rec.score}
                    onOpenDetails={onOpenDetails} 
                  />
                ))}
              </div>
            )}
          </div>

          {/* TRENDING BOOKS SECTION */}
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "24px" }}>
              <Flame style={{ color: "var(--primary)" }} size={24} />
              <h3 style={{ fontSize: "1.5rem", fontWeight: "700" }}>Trending on LibVerse</h3>
            </div>
            
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
              gap: "24px"
            }}>
              {trendingBooks.map((book) => (
                <BookCard 
                  key={book.id} 
                  book={book} 
                  onOpenDetails={onOpenDetails} 
                />
              ))}
            </div>
          </div>
        </div>

        {/* SIDEBAR WEIGHT CONTROLLER */}
        <div style={{ flex: 1, minWidth: "260px" }} className="glass-panel">
          <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "24px", textAlign: "left" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Sliders size={20} style={{ color: "var(--primary)" }} />
              <h4 style={{ fontSize: "1.1rem", fontWeight: "700" }}>Recommendation Settings</h4>
            </div>

            <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", lineHeight: "1.4" }}>
              Tune the recommendation algorithm below. We fuse text metadata similarity scores with collaborative filtering predictions.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", color: "var(--text-primary)" }}>
                <span>Community SVD (Collab)</span>
                <span style={{ fontWeight: "bold", color: "var(--primary)" }}>{Math.round(wCollab * 100)}%</span>
              </div>
              <input 
                type="range"
                min="0.0"
                max="1.0"
                step="0.05"
                value={wCollab}
                onChange={handleWeightChange}
                disabled={refreshing}
                style={{
                  width: "100%",
                  accentColor: "var(--primary)"
                }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", color: "var(--text-primary)" }}>
                <span>Metadata TF-IDF (Content)</span>
                <span style={{ fontWeight: "bold", color: "var(--accent-cyan)" }}>{Math.round(wContent * 100)}%</span>
              </div>
            </div>

            <div style={{
              background: "rgba(194, 149, 69, 0.05)",
              border: "1px solid rgba(194, 149, 69, 0.15)",
              borderRadius: "8px",
              padding: "12px",
              fontSize: "0.8rem",
              color: "var(--text-secondary)",
              display: "flex",
              gap: "8px"
            }}>
              <HelpCircle size={16} style={{ flexShrink: 0, color: "var(--gold)" }} />
              <span>
                {wCollab > 0.7 
                  ? "Recommends based heavily on what users with similar reading patterns rated high."
                  : wContent > 0.7
                  ? "Recommends books with descriptions, authors, and genres similar to what you've read."
                  : "Balanced mode: Combines peer statistics with semantic book characteristics."}
              </span>
            </div>

            <button 
              className="btn btn-primary"
              onClick={handleApplyWeights}
              disabled={refreshing}
              style={{ width: "100%" }}
            >
              {refreshing ? "Re-computing..." : "Apply Weights"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
export default DashboardPage;
