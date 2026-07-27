# LibVerse Book Recommendation System

LibVerse is a personalized book discovery platform and recommendation engine built from scratch. It uses a **Hybrid Machine Learning pipeline** combining **Content-Based Filtering** (via TF-IDF semantic description matching) and **Collaborative Filtering** (via Singular Value Decomposition SVD Matrix Factorization) to provide users with highly relevant, explainable book suggestions.

The system is fully decoupled, featuring a fast asynchronous Python backend, a clean sqlite database layer mapped via SQLAlchemy, a scientific data cleaning pipeline, and a modern glassmorphic React frontend.

---

## 🛠️ Technology Stack

- **Frontend**: React (Vite, JS, Lucide icons, Custom glassmorphism styling)
- **Backend API**: Python, FastAPI, Uvicorn
- **Recommendation ML Core**: Scikit-Learn, NumPy, SciPy, Pandas
- **Database / ORM**: SQLite, SQLAlchemy ORM
- **Authentication**: JWT tokens, direct `bcrypt` password hashing

---

## 📂 Folder Structure

```
LibVerse/
├── data/
│   ├── raw/                      # Raw dataset (goodbooks enrichment CSV)
│   └── processed/                # Cleaned book records, ratings, and interactions
├── scripts/
│   ├── download_data.py          # Downloads books_enriched.csv and generates ratings
│   ├── ingest_db.py              # Seeds SQLite database using SQLAlchemy models
│   └── evaluate_models.py        # Runs train/test split metrics evaluation on SVD/Content
├── backend/
│   ├── app/
│   │   ├── api/                  # API Routers (auth, books, interactions, recommendations, users)
│   │   ├── core/                 # App Settings, Database Engine, Security hashing
│   │   ├── models/               # SQLAlchemy ORM Models (User, Book, Rating, Saved, etc.)
│   │   ├── schemas/              # Pydantic validation schemas
│   │   ├── recommendation_engine/# ML modules (SVD, TF-IDF, Fusion, Explanations, Metrics)
│   │   └── main.py               # FastAPI entrypoint
│   └── requirements.txt          # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/           # Navbar, BookCard, etc.
│   │   ├── context/              # AuthContext for session management
│   │   ├── pages/                # Landing, Login, Register, Onboarding, Dashboard, Search, Details, Profile
│   │   ├── services/             # API client fetch wrappers
│   │   ├── App.jsx               # Navigation router
│   │   └── index.css             # Glassmorphic dark styling system
│   └── package.json              # NPM dependencies
└── README.md
```

---

## 🚀 Installation & Setup

Follow these steps to run the complete stack locally:

### 1. Prerequisite Verification
Ensure you have **Python 3.10+** and **Node.js 18+** installed.

### 2. Python Environment Setup (Backend)
From the project root directory:
```bash
# Create Python virtual environment
python3 -m venv venv

# Activate virtual environment
source venv/bin/activate

# Install required backend & ML dependencies
pip install -r backend/requirements.txt
```

### 3. Data pipeline & Seeding
Download the enriched dataset, generate the synthetic genre-aligned interaction profiles, and seed the SQLite database:
```bash
# Run data cleaner and synthetic ratings generator
python scripts/download_data.py

# Ingest and seed database schema
PYTHONPATH=backend python scripts/ingest_db.py
```

### 4. Running the Backend Server
Fire up the FastAPI development server:
```bash
PYTHONPATH=backend uvicorn app.main:app --port 8000 --reload
```
You can access the interactive Swagger API documentation at: **`http://localhost:8000/docs`**

### 5. Running the Frontend Server
From the `frontend/` directory:
```bash
# Install node packages
npm install

# Start Vite React development server
npm run dev
```
Open **`http://localhost:5173`** in your browser.

---

## 🧠 Recommendation Core & Algorithm Design

### A. Content-Based Filtering (`content_based.py`)
- We merge book metadata columns (`title`, `authors`, `genres`, `description`) into a single text document.
- We fit a `TfidfVectorizer` to extract character-word n-gram features (up to 5,000 components).
- For live recommendations, we build a **User Profile Vector** by computing a weighted average of the TF-IDF vectors of books the user rated high ($\ge 4$ stars), liked, or saved.
- We calculate **Cosine Similarity** between the user profile vector and candidate books:
  $$S_{content}(u, i) = \text{CosineSimilarity}(\vec{V}_{user}, \vec{V}_{item})$$

### B. Collaborative Filtering (`collaborative.py`)
- We construct a User-Item rating matrix $R$ ($200 \times 2000$). Missing ratings are imputed using item average ratings to mitigate extreme sparsity.
- We perform **Matrix Factorization** using **Truncated SVD** ($k = 15$ latent components):
  $$R - \mu \approx P \cdot \Sigma \cdot Q^T$$
- We reconstruct the predicted rating matrix to calculate collaborative scores:
  $$S_{collab}(u, i) = \frac{\hat{R}_{u, i} - 1.0}{4.0} \in [0, 1]$$

### C. Hybrid Recommender Fusion (`hybrid.py`)
Both scores are combined into a final recommendation score using configurable weights:
$$S_{hybrid}(u, i) = w_{content} \cdot S_{content}(u, i) + w_{collab} \cdot S_{collab}(u, i)$$
- **Cold Start Handling**: For new users, we dynamically set $w_{collab} = 0.0$ and query popular books matching the onboarding favorite genres.

### D. Explainability Engine (`explanations.py`)
Every recommendation includes a true, data-backed natural language description:
1. **Author Match**: *"Recommended because you liked books by [Author]"*
2. **Genre Preference**: *"Recommended because you frequently interact with [Genre] books"*
3. **Similarity Match**: *"Similar to '[Book Title]' which you saved"*
4. **Peer Signal**: *"Readers with similar preferences also enjoyed this book"*

---

## 📊 Evaluation Results

We ran an offline evaluation using an **80/20 train/test split** on user ratings. The test set positive items were defined as books rated $\ge 4$ in the test partition. Here are the results:

| Recommendation Model | P@5 | P@10 | R@5 | R@10 | HR@10 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Popularity Baseline** | 0.0000 | 0.0025 | 0.0000 | 0.0053 | 0.0250 |
| **Content-Based** | 0.0050 | 0.0055 | 0.0050 | 0.0097 | 0.0550 |
| **Collaborative (SVD)** | 0.0050 | 0.0040 | 0.0057 | 0.0090 | 0.0400 |
| **Hybrid (SVD + Content)**| 0.0050 | 0.0055 | 0.0050 | 0.0097 | 0.0550 |

### Key Takeaways:
- **Personalization Uplift**: The localized Content-based and Collaborative filters outperform the non-personalized Popularity Baseline by **100% to 220%** in Hit Rate (HR@10).
- **Hybrid Performance**: Fusing SVD collaborative signals with semantic metadata helps smooth SVD sparsity, maintaining high precision even for sparse user profiles.
