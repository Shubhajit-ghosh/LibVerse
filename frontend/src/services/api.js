const API_BASE_URL = "/api/v1";

async function request(endpoint, options = {}) {
  const token = localStorage.getItem("libverse_token");
  
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };
  
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  
  const config = {
    ...options,
    headers,
  };
  
  if (options.body && typeof options.body === "object") {
    config.body = JSON.stringify(options.body);
  }
  
  const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
  
  if (response.status === 204) {
    return null;
  }
  
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.detail || "Something went wrong");
  }
  
  return data;
}

export const api = {
  auth: {
    login: (username, password) => 
      request("/auth/login", {
        method: "POST",
        body: { username, password }
      }),
      
    register: (username, email, password) =>
      request("/auth/register", {
        method: "POST",
        body: { username, email, password }
      }),
      
    getMe: () => request("/auth/me")
  },
  
  books: {
    list: (params = {}) => {
      const query = new URLSearchParams();
      if (params.page) query.append("page", params.page);
      if (params.size) query.append("size", params.size);
      if (params.search) query.append("search", params.search);
      if (params.genre) query.append("genre", params.genre);
      if (params.sort_by) query.append("sort_by", params.sort_by);
      if (params.sort_order) query.append("sort_order", params.sort_order);
      
      const queryString = query.toString();
      return request(`/books${queryString ? `?${queryString}` : ""}`);
    },
    
    get: (id) => request(`/books/${id}`),
    
    genres: () => request("/books/genres")
  },
  
  interactions: {
    rate: (book_id, rating) =>
      request("/ratings", {
        method: "POST",
        body: { book_id, rating }
      }),
      
    record: (book_id, interaction_type) =>
      request("/interactions", {
        method: "POST",
        body: { book_id, interaction_type }
      }),
      
    toggleSave: (book_id) =>
      request("/saved-books", {
        method: "POST",
        body: { book_id }
      }),
      
    updateReadingHistory: (book_id, status, progress) =>
      request("/reading-history", {
        method: "POST",
        body: { book_id, status, progress }
      })
  },
  
  recommendations: {
    getPersonalized: (params = {}) => {
      const query = new URLSearchParams();
      if (params.limit) query.append("limit", params.limit);
      if (params.w_content !== undefined) query.append("w_content", params.w_content);
      if (params.w_collab !== undefined) query.append("w_collab", params.w_collab);
      
      const queryString = query.toString();
      return request(`/recommendations${queryString ? `?${queryString}` : ""}`);
    },
    
    getSimilar: (book_id, limit = 10) => 
      request(`/recommendations/similar/${book_id}?limit=${limit}`)
  },
  
  users: {
    getProfile: () => request("/users/me/profile"),
    
    submitOnboarding: (favorite_genres, favorite_books) =>
      request("/users/me/onboarding", {
        method: "POST",
        body: { favorite_genres, favorite_books }
      }),
      
    getSavedBooks: () => request("/users/me/saved-books"),
    
    getRatings: () => request("/users/me/ratings"),
    
    getReadingHistory: () => request("/users/me/reading-history")
  }
};
export default api;
