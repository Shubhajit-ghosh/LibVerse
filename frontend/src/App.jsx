import React, { useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import OnboardingPage from "./pages/OnboardingPage";
import DashboardPage from "./pages/DashboardPage";
import SearchPage from "./pages/SearchPage";
import BookDetailsPage from "./pages/BookDetailsPage";
import ProfilePage from "./pages/ProfilePage";

function AppContent() {
  const { isAuthenticated, loading } = useAuth();
  
  // Custom router state
  const [currentPage, setCurrentPage] = useState("landing");
  const [selectedBookId, setSelectedBookId] = useState(null);
  const [prevPage, setPrevPage] = useState("dashboard");

  // Initial redirect if verified logged in
  React.useEffect(() => {
    async function checkOnboardingStatus() {
      if (!loading) {
        if (isAuthenticated) {
          try {
            const profile = await api.users.getProfile();
            if (profile.favorite_genres.length === 0 && profile.rated_count === 0) {
              setCurrentPage("onboarding");
            } else if (currentPage === "landing" || currentPage === "login" || currentPage === "register") {
              setCurrentPage("dashboard");
            }
          } catch (err) {
            console.error("Failed to fetch onboarding status:", err);
            // If it fails, let them go to dashboard
            if (currentPage === "landing" || currentPage === "login" || currentPage === "register") {
              setCurrentPage("dashboard");
            }
          }
        } else {
          if (currentPage === "dashboard" || currentPage === "search" || currentPage === "profile" || currentPage === "onboarding" || currentPage === "book-details") {
            setCurrentPage("landing");
          }
        }
      }
    }
    checkOnboardingStatus();
  }, [isAuthenticated, loading]);

  const handleOpenDetails = (bookId) => {
    setSelectedBookId(bookId);
    setPrevPage(currentPage);
    setCurrentPage("book-details");
  };

  const handleNavigateToBook = (bookId) => {
    setSelectedBookId(bookId);
    // Stay on book-details page, just swap bookId (causes useEffect inside BookDetailsPage to trigger re-fetch)
  };

  const handleBackFromDetails = () => {
    setCurrentPage(prevPage);
    setSelectedBookId(null);
  };

  if (loading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
        <h2>Warming up recommendation systems...</h2>
      </div>
    );
  }

  // Render active page
  const renderPage = () => {
    switch (currentPage) {
      case "landing":
        return <LandingPage setCurrentPage={setCurrentPage} />;
      case "login":
        return <LoginPage setCurrentPage={setCurrentPage} />;
      case "register":
        return <RegisterPage setCurrentPage={setCurrentPage} />;
      
      // Protected Pages (Require Auth)
      case "onboarding":
        return isAuthenticated ? (
          <OnboardingPage setCurrentPage={setCurrentPage} />
        ) : (
          <LoginPage setCurrentPage={setCurrentPage} />
        );
      case "dashboard":
        return isAuthenticated ? (
          <DashboardPage onOpenDetails={handleOpenDetails} />
        ) : (
          <LoginPage setCurrentPage={setCurrentPage} />
        );
      case "search":
        return isAuthenticated ? (
          <SearchPage onOpenDetails={handleOpenDetails} />
        ) : (
          <LoginPage setCurrentPage={setCurrentPage} />
        );
      case "profile":
        return isAuthenticated ? (
          <ProfilePage onOpenDetails={handleOpenDetails} />
        ) : (
          <LoginPage setCurrentPage={setCurrentPage} />
        );
      case "book-details":
        return isAuthenticated ? (
          <BookDetailsPage 
            bookId={selectedBookId} 
            onBack={handleBackFromDetails} 
            onNavigateToBook={handleNavigateToBook}
          />
        ) : (
          <LoginPage setCurrentPage={setCurrentPage} />
        );
      default:
        return <LandingPage setCurrentPage={setCurrentPage} />;
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <Navbar currentPage={currentPage} setCurrentPage={setCurrentPage} />
      <main style={{ flexGrow: 1 }}>
        {renderPage()}
      </main>
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
