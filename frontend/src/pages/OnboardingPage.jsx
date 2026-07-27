import React, { useState, useEffect } from "react";
import api from "../services/api";
import { Star, Check } from "lucide-react";

export function OnboardingPage({ setCurrentPage }) {
  const [step, setStep] = useState(1);
  const [genres, setGenres] = useState([]);
  const [selectedGenres, setSelectedGenres] = useState([]);
  
  const [starterBooks, setStarterBooks] = useState([]);
  const [selectedBooks, setSelectedBooks] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Load genres on step 1, load books on step 2
  useEffect(() => {
    async function loadOnboardingData() {
      try {
        setLoading(true);
        if (step === 1) {
          const genreData = await api.books.genres();
          setGenres(genreData);
        } else if (step === 2) {
          // Fetch 16 highly popular books to choose from
          const bookData = await api.books.list({ size: 16, sort_by: "ratings_count" });
          setStarterBooks(bookData.books);
        }
      } catch (err) {
        setError("Failed to load onboarding data. Please refresh.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadOnboardingData();
  }, [step]);

  const toggleGenre = (genreName) => {
    if (selectedGenres.includes(genreName)) {
      setSelectedGenres(selectedGenres.filter(g => g !== genreName));
    } else {
      setSelectedGenres([...selectedGenres, genreName]);
    }
  };

  const toggleBook = (bookId) => {
    if (selectedBooks.includes(bookId)) {
      setSelectedBooks(selectedBooks.filter(id => id !== bookId));
    } else {
      setSelectedBooks([...selectedBooks, bookId]);
    }
  };

  const handleNextStep = () => {
    if (selectedGenres.length < 2) {
      setError("Please select at least 2 favorite genres.");
      return;
    }
    setError("");
    setStep(2);
  };

  const handleSubmit = async () => {
    if (selectedBooks.length < 3) {
      setError("Please select at least 3 books you enjoyed.");
      return;
    }
    
    setError("");
    setSubmitting(true);
    try {
      await api.users.submitOnboarding(selectedGenres, selectedBooks);
      setCurrentPage("dashboard");
    } catch (err) {
      setError(err.message || "Failed to submit preferences. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && step === 1) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "80vh" }}>
        <h3>Loading preference profile setup...</h3>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: "800px", padding: "40px 24px" }}>
      {/* Progress Indicator */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "32px" }}>
        <div>
          <span style={{ fontSize: "0.85rem", textTransform: "uppercase", tracking: "1px", color: "var(--gold)", fontWeight: "bold" }}>
            Step {step} of 2
          </span>
          <h2 style={{ fontSize: "1.75rem", fontWeight: "800", marginTop: "4px" }}>
            {step === 1 ? "What do you like to read?" : "Which books have you enjoyed?"}
          </h2>
        </div>
        <div style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>
          {step === 1 ? `${selectedGenres.length} selected` : `${selectedBooks.length} selected`}
        </div>
      </div>

      {error && (
        <div style={{
          background: "rgba(239, 68, 68, 0.1)",
          border: "1px solid rgba(239, 68, 68, 0.3)",
          color: "#f87171",
          padding: "12px 16px",
          borderRadius: "8px",
          fontSize: "0.85rem",
          marginBottom: "24px"
        }}>
          {error}
        </div>
      )}

      {/* STEP 1: Genres */}
      {step === 1 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "32px" }}>
          <p style={{ color: "var(--text-secondary)", lineHeight: "1.65" }}>
            Select your favorite genres. We will use this to bootstrap your recommendations and handle cold-starts. Select at least 2.
          </p>

          <div style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "12px",
            background: "rgba(92, 70, 52, 0.03)",
            padding: "24px",
            borderRadius: "8px",
            border: "1px solid var(--border-glass)"
          }}>
            {genres.map((genre) => {
              const isSelected = selectedGenres.includes(genre.name);
              return (
                <span 
                  key={genre.id}
                  className={`genre-badge ${isSelected ? "selected" : ""}`}
                  onClick={() => toggleGenre(genre.name)}
                  style={{ padding: "12px 24px", fontSize: "1rem" }}
                >
                  {genre.name.charAt(0).toUpperCase() + genre.name.slice(1)}
                </span>
              );
            })}
          </div>

          <button 
            onClick={handleNextStep}
            className="btn btn-primary"
            style={{ alignSelf: "flex-end", padding: "12px 32px" }}
          >
            Continue
          </button>
        </div>
      )}

      {/* STEP 2: Starter Books */}
      {step === 2 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "32px" }}>
          <p style={{ color: "var(--text-secondary)", lineHeight: "1.65" }}>
            Select at least 3 books you've read or liked. We will rate these 5 stars to bootstrap the collaborative filtering engine.
          </p>

          {loading ? (
            <div style={{ textAlign: "center", padding: "40px" }}>Loading starter books...</div>
          ) : (
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
              gap: "20px"
            }}>
              {starterBooks.map((book) => {
                const isSelected = selectedBooks.includes(book.id);
                return (
                  <div 
                    key={book.id}
                    onClick={() => toggleBook(book.id)}
                    className="glass-card"
                    style={{
                      padding: "12px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                      cursor: "pointer",
                      border: isSelected ? "2px solid var(--primary)" : "1px solid var(--border-glass)",
                      position: "relative",
                      transform: isSelected ? "scale(1.02)" : "none",
                      boxShadow: isSelected ? "0 4px 12px rgba(111, 29, 27, 0.15)" : "none"
                    }}
                  >
                    {/* Tick Mark */}
                    {isSelected && (
                      <div style={{
                        position: "absolute",
                        top: "8px",
                        right: "8px",
                        background: "var(--primary)",
                        color: "white",
                        borderRadius: "50%",
                        width: "20px",
                        height: "20px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 10
                      }}>
                        <Check size={12} strokeWidth={3} />
                      </div>
                    )}
                    
                    <div style={{ height: "180px", width: "100%", overflow: "hidden", borderRadius: "6px" }}>
                      <img 
                        src={book.image_url} 
                        alt={book.title}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    </div>
                    <div style={{ textAlign: "left" }}>
                      <h5 style={{ fontSize: "0.85rem", fontWeight: "700", color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontFamily: "'Playfair Display', Georgia, serif" }}>
                        {book.title}
                      </h5>
                      <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {book.authors[0]?.name || "Unknown"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", marginTop: "16px" }}>
            <button 
              onClick={() => { setError(""); setStep(1); }}
              className="btn btn-secondary"
            >
              Back
            </button>
            <button 
              onClick={handleSubmit}
              className="btn btn-primary"
              disabled={submitting}
              style={{ padding: "12px 32px" }}
            >
              {submitting ? "Finishing..." : "Complete Profile"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
export default OnboardingPage;
