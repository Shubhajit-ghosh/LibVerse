import React from "react";
import { BookOpen, Search, Sparkles, User, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function Navbar({ currentPage, setCurrentPage }) {
  const { user, logout, isAuthenticated } = useAuth();

  return (
    <nav style={{
      position: "sticky",
      top: 0,
      zIndex: 50,
      background: "rgba(247, 242, 233, 0.85)",
      backdropFilter: "blur(12px)",
      borderBottom: "1px solid rgba(107, 86, 68, 0.12)",
      padding: "16px 24px",
      marginBottom: "24px"
    }}>
      <div className="container" style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        width: "100%"
      }}>
        {/* Logo */}
        <div 
          onClick={() => setCurrentPage(isAuthenticated ? "dashboard" : "landing")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            cursor: "pointer",
            fontWeight: 800,
            fontSize: "1.3rem",
            letterSpacing: "-0.5px"
          }}
        >
          <BookOpen className="text-gradient" size={24} style={{ color: "#6f1d1b" }} />
          <span style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>Lib<span style={{ color: "#6f1d1b" }}>Verse</span></span>
        </div>

        {/* Navigation links */}
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "24px"
        }}>
          {isAuthenticated ? (
            <>
              <button 
                onClick={() => setCurrentPage("dashboard")}
                style={{
                  background: "none",
                  border: "none",
                  color: currentPage === "dashboard" ? "#6f1d1b" : "#5c4f43",
                  fontWeight: currentPage === "dashboard" ? 700 : 400,
                  fontSize: "0.95rem",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px"
                }}
              >
                <Sparkles size={16} style={{ color: currentPage === "dashboard" ? "#c29545" : "#8c7e73" }} />
                <span>Dashboard</span>
              </button>

              <button 
                onClick={() => setCurrentPage("search")}
                style={{
                  background: "none",
                  border: "none",
                  color: currentPage === "search" ? "#6f1d1b" : "#5c4f43",
                  fontWeight: currentPage === "search" ? 700 : 400,
                  fontSize: "0.95rem",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px"
                }}
              >
                <Search size={16} style={{ color: currentPage === "search" ? "#284b3c" : "#8c7e73" }} />
                <span>Explore</span>
              </button>

              <button 
                onClick={() => setCurrentPage("profile")}
                style={{
                  background: "none",
                  border: "none",
                  color: currentPage === "profile" ? "#6f1d1b" : "#5c4f43",
                  fontWeight: currentPage === "profile" ? 700 : 400,
                  fontSize: "0.95rem",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px"
                }}
              >
                <User size={16} style={{ color: currentPage === "profile" ? "#6f1d1b" : "#8c7e73" }} />
                <span>Profile ({user?.username})</span>
              </button>

              <button 
                onClick={() => {
                  logout();
                  setCurrentPage("landing");
                }}
                className="btn btn-secondary"
                style={{
                  padding: "6px 12px",
                  fontSize: "0.85rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  border: "1px solid rgba(239, 68, 68, 0.2)"
                }}
              >
                <LogOut size={14} style={{ color: "#ef4444" }} />
                <span style={{ color: "#ef4444" }}>Logout</span>
              </button>
            </>
          ) : (
            <>
              <button 
                onClick={() => setCurrentPage("login")}
                style={{
                  background: "none",
                  border: "none",
                  color: "#5c4f43",
                  fontSize: "0.95rem",
                  cursor: "pointer",
                  fontWeight: 500
                }}
              >
                Sign In
              </button>
              <button 
                onClick={() => setCurrentPage("register")}
                className="btn btn-primary"
                style={{
                  padding: "8px 16px",
                  fontSize: "0.9rem"
                }}
              >
                Get Started
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
export default Navbar;
