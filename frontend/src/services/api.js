import axios from 'axios';

/**
 * Central Axios instance configured for the Spring Boot backend.
 *
 * Uses withCredentials so the browser sends HttpOnly, Secure, SameSite
 * authentication cookies and Spring Security CSRF cookies automatically.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  withCredentials: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

/**
 * Unwraps the Spring Boot ApiResponse<T> envelope while staying compatible with raw payloads.
 */
export function unwrapApiData(response) {
  const body = response?.data;
  if (body && typeof body === 'object' && 'success' in body && 'data' in body) {
    return body.data;
  }
  return body;
}

/**
 * Normalizes backend or network errors into a consistent message for UI services.
 */
export function extractApiErrorMessage(error, fallbackMessage = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.response?.status === 401) {
    return 'Invalid credentials or your session has expired.';
  }
  if (error?.response?.status === 409) {
    return 'An account with this email already exists.';
  }
  if (error?.code === 'ERR_NETWORK') {
    return 'Unable to reach the SHEild AI server. Please check your connection.';
  }
  return error?.message || fallbackMessage;
}

export default api;

