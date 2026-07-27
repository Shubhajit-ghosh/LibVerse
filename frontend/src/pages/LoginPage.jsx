import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

export function LoginPage({ setCurrentPage }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Please enter all fields");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      await login(username, password);
      
      // Check if user is onboarded
      const profile = await api.users.getProfile();
      if (profile.favorite_genres.length === 0 && profile.rated_count === 0) {
        setCurrentPage("onboarding");
      } else {
        setCurrentPage("dashboard");
      }
    } catch (err) {
      setError(err.message || "Invalid credentials");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{
      minHeight: "calc(100vh - 120px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "24px"
    }}>
      <div className="glass-panel" style={{
        width: "100%",
        maxWidth: "400px",
        padding: "40px 32px",
        display: "flex",
        flexDirection: "column",
        gap: "24px"
      }}>
        <div>
          <h2 style={{ fontSize: "1.75rem", fontWeight: "800", marginBottom: "8px" }}>Welcome Back</h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>Sign in to continue discovering great books.</p>
        </div>

        {error && (
          <div style={{
            background: "rgba(239, 68, 68, 0.1)",
            border: "1px solid rgba(239, 68, 68, 0.3)",
            color: "#f87171",
            padding: "12px 16px",
            borderRadius: "8px",
            fontSize: "0.85rem"
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <label style={{ fontSize: "0.85rem", fontWeight: "600", color: "var(--text-primary)" }}>Username or Email</label>
            <input 
              type="text" 
              className="form-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              disabled={submitting}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <label style={{ fontSize: "0.85rem", fontWeight: "600", color: "var(--text-primary)" }}>Password</label>
            <input 
              type="password" 
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              disabled={submitting}
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary"
            style={{ width: "100%", marginTop: "10px" }}
            disabled={submitting}
          >
            {submitting ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div style={{
          display: "flex",
          justifyContent: "center",
          fontSize: "0.85rem",
          color: "var(--text-secondary)",
          gap: "6px"
        }}>
          <span>New to LibVerse?</span>
          <button 
            onClick={() => setCurrentPage("register")}
            style={{
              background: "none",
              border: "none",
              color: "var(--primary)",
              fontWeight: "600",
              cursor: "pointer"
            }}
          >
            Create an account
          </button>
        </div>
      </div>
    </div>
  );
}
export default LoginPage;
