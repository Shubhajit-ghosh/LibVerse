import React from "react";
import { Sparkles, Brain, CheckCircle, ArrowRight } from "lucide-react";

export function LandingPage({ setCurrentPage }) {
  return (
    <div className="container" style={{
      minHeight: "calc(100vh - 100px)",
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      alignItems: "center",
      padding: "40px 24px",
      textAlign: "center"
    }}>
      {/* Hero Header */}
      <h1 style={{
        fontSize: "3.5rem",
        fontWeight: 800,
        letterSpacing: "-1.5px",
        lineHeight: "1.1",
        maxWidth: "800px",
        marginBottom: "24px"
      }}>
        Discover Books Tailored to Your <span className="text-gradient">Unique Taste</span>
      </h1>
      
      <p style={{
        fontSize: "1.2rem",
        color: "var(--text-secondary)",
        maxWidth: "600px",
        lineHeight: "1.65",
        marginBottom: "40px"
      }}>
        LibVerse is an intelligent book recommendation platform that uses advanced Content-Based and Collaborative SVD filtering to find books you'll love — with real, data-driven explanations of <strong>why</strong> they fit.
      </p>

      {/* CTAs */}
      <div style={{
        display: "flex",
        gap: "16px",
        marginBottom: "60px"
      }}>
        <button 
          onClick={() => setCurrentPage("register")}
          className="btn btn-primary"
          style={{ padding: "14px 28px", fontSize: "1.05rem" }}
        >
          <span>Create Free Account</span>
          <ArrowRight size={18} />
        </button>
        <button 
          onClick={() => setCurrentPage("login")}
          className="btn btn-secondary"
          style={{ padding: "14px 28px", fontSize: "1.05rem" }}
        >
          Sign In
        </button>
      </div>

      {/* Feature cards */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
        gap: "24px",
        width: "100%",
        maxWidth: "1000px"
      }}>
        <div className="glass-panel" style={{ padding: "32px", textAlign: "left" }}>
          <div style={{
            background: "rgba(111, 29, 27, 0.08)",
            border: "1px solid rgba(111, 29, 27, 0.2)",
            width: "48px",
            height: "48px",
            borderRadius: "8px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--primary)",
            marginBottom: "20px"
          }}>
            <Brain size={24} />
          </div>
          <h3 style={{ fontSize: "1.25rem", fontWeight: "700", marginBottom: "10px" }}>Hybrid ML Core</h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem", lineHeight: "1.5" }}>
            Combines text TF-IDF similarity vectors with latent dimension SVD matrix factorization for balanced suggestions.
          </p>
        </div>

        <div className="glass-panel" style={{ padding: "32px", textAlign: "left" }}>
          <div style={{
            background: "rgba(189, 162, 96, 0.12)",
            border: "1px solid rgba(189, 162, 96, 0.3)",
            width: "48px",
            height: "48px",
            borderRadius: "8px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--gold)",
            marginBottom: "20px"
          }}>
            <Sparkles size={24} />
          </div>
          <h3 style={{ fontSize: "1.25rem", fontWeight: "700", marginBottom: "10px" }}>Explainable AI</h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem", lineHeight: "1.5" }}>
            No black-boxes. Every recommendation shows a clear justification based on your ratings, genres, and actions.
          </p>
        </div>

        <div className="glass-panel" style={{ padding: "32px", textAlign: "left" }}>
          <div style={{
            background: "rgba(45, 76, 58, 0.08)",
            border: "1px solid rgba(45, 76, 58, 0.2)",
            width: "48px",
            height: "48px",
            borderRadius: "8px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--accent-cyan)",
            marginBottom: "20px"
          }}>
            <CheckCircle size={24} />
          </div>
          <h3 style={{ fontSize: "1.25rem", fontWeight: "700", marginBottom: "10px" }}>Interactive Tracking</h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.95rem", lineHeight: "1.5" }}>
            Rate books, track reading status, like, and save to build your profile, updating recommendations in real-time.
          </p>
        </div>
      </div>
    </div>
  );
}
export default LandingPage;
