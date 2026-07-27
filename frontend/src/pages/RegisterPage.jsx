import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";

export function RegisterPage({ setCurrentPage }) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { register } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !email || !password) {
      setError("Please fill in all fields");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      await register(username, email, password);
      // New users must go to onboarding to set up their preference profile
      setCurrentPage("onboarding");
    } catch (err) {
      setError(err.message || "Registration failed. Try a different username/email.");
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
          <h2 style={{ fontSize: "1.75rem", fontWeight: "800", marginBottom: "8px" }}>Create Account</h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>Join LibVerse and discover books that fit you.</p>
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
            <label style={{ fontSize: "0.85rem", fontWeight: "600", color: "var(--text-primary)" }}>Username</label>
            <input 
              type="text" 
              className="form-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. bookworm"
              disabled={submitting}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <label style={{ fontSize: "0.85rem", fontWeight: "600", color: "var(--text-primary)" }}>Email Address</label>
            <input 
              type="email" 
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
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
              placeholder="At least 6 characters"
              disabled={submitting}
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary"
            style={{ width: "100%", marginTop: "10px" }}
            disabled={submitting}
          >
            {submitting ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <div style={{
          display: "flex",
          justifyContent: "center",
          fontSize: "0.85rem",
          color: "var(--text-secondary)",
          gap: "6px"
        }}>
          <span>Already have an account?</span>
          <button 
            onClick={() => setCurrentPage("login")}
            style={{
              background: "none",
              border: "none",
              color: "var(--primary)",
              fontWeight: "600",
              cursor: "pointer"
            }}
          >
            Sign in
          </button>
        </div>
      </div>
    </div>
  );
}
export default RegisterPage;
