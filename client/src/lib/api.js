import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';

/**
 * Centralized Axios client for Daymark.
 * withCredentials: true ensures HTTP-only JWT cookies are sent on every request.
 */
const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Normalize API errors into a predictable shape
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out. Please try again.'
        : 'Unable to reach the Daymark server.');

    const normalized = new Error(message);
    normalized.status = error.response?.status;
    normalized.details = error.response?.data?.details || null;
    normalized.original = error;
    return Promise.reject(normalized);
  }
);

export default api;
