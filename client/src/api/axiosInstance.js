import axios from "axios";

// Axios instance: one place for baseURL and common settings
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
  timeout: 10000,
  headers: { "Content-Type": "application/json" },
});

// Request interceptor: runs before every request
axiosInstance.interceptors.request.use(
  (config) => {
    // attach logged-in user id (JSON Server ignores it, but shows how tokens are sent)
    const user = JSON.parse(localStorage.getItem("rw_user"));
    if (user) {
      config.headers["X-User-Id"] = user.id;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: runs after every response
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    let message = "Something went wrong. Please try again.";
    if (!error.response) {
      message = "Cannot reach the server. Is JSON Server running?";
    } else if (error.response.status === 404) {
      message = "Requested data not found.";
    } else if (error.response.status >= 500) {
      message = "Server error. Please try later.";
    }
    return Promise.reject(new Error(message));
  }
);

export default axiosInstance;
