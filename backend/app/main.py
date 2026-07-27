import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from app.core.config import settings
from app.core.database import SessionLocal
from app.api import auth, books, interactions, recommendations, users
from app.recommendation_engine.collaborative import train_collaborative_model
from app.recommendation_engine.feature_engineering import build_tfidf_features

app = FastAPI(
    title="LibVerse API",
    description="Decoupled high-performance backend API and personalized hybrid book recommendation system.",
    version="1.0.0",
    openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

# Set CORS origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(books.router, prefix=settings.API_V1_STR)
app.include_router(interactions.router, prefix=settings.API_V1_STR)
app.include_router(recommendations.router, prefix=settings.API_V1_STR)
app.include_router(users.router, prefix=settings.API_V1_STR)

@app.on_event("startup")
def startup_event():
    print("LibVerse Backend Starting up...")
    db = SessionLocal()
    try:
        # Precompute content TF-IDF vectors
        print("Precomputing Content-Based TF-IDF representations...")
        build_tfidf_features(db)
        
        # Train SVD collaborative model
        print("Training Collaborative Filtering SVD model...")
        train_collaborative_model(db)
        
        print("Recommendation system warmed up successfully.")
    except Exception as e:
        print(f"Error during recommendation system warm up: {e}")
    finally:
        db.close()

# Mount static files (the built React frontend)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND_DIR = os.path.abspath(os.path.join(BASE_DIR, "..", "frontend", "dist"))

# If frontend build output exists, serve it under a catch-all route
if os.path.exists(FRONTEND_DIR):
    print(f"Serving compiled React assets from {FRONTEND_DIR}")
    app.mount("/assets", StaticFiles(directory=os.path.join(FRONTEND_DIR, "assets")), name="assets")

    @app.get("/{catchall:path}")
    def serve_react_app(catchall: str):
        # Exclude backend specific endpoints
        if catchall.startswith("api/") or catchall.startswith("docs") or catchall.startswith("openapi.json"):
            return None
        return FileResponse(os.path.join(FRONTEND_DIR, "index.html"))
else:
    @app.get("/")
    def read_root():
        return {
            "status": "healthy",
            "service": "LibVerse Personalized Book Recommendation System API (API-Only Mode)",
            "docs": "/docs",
            "version": "1.0.0"
        }
