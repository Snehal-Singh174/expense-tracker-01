/**
 * Central API client with timeout, retry, and auth token injection.
 * All HTTP calls in the app must go through this module.
 *
 * @module api
 */

// Runtime value injected by entrypoint.sh via /env.js (takes priority).
// Falls back to Vite build-time env var for local Docker Compose usage.
// Use optional chaining — window.__THRIFT_API_URL__ may not exist if env.js failed to load.
const RAW_API_URL = (window.__THRIFT_API_URL__ ?? '') || import.meta.env.VITE_API_URL || '';

// Render's fromService property: host returns the hostname without a scheme.
// Normalise to a full https:// URL so fetch() always gets a valid URL.
const API_BASE_URL = RAW_API_URL
  ? RAW_API_URL.startsWith('http')
    ? RAW_API_URL.replace(/\/$/, '')
    : `https://${RAW_API_URL.replace(/\/$/, '')}`
  : '';

/**
 * Fetch wrapper with 10s timeout, 2 retries with exponential backoff,
 * and automatic Bearer token injection from localStorage.
 *
 * @param {string} path - API path (e.g. '/api/auth/login')
 * @param {RequestInit} [options={}] - Fetch options
 * @returns {Promise<Response>} The fetch response
 * @throws {Error} After all retries exhausted or non-retryable error
 */
export async function apiFetch(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const maxRetries = 2;
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const token = localStorage.getItem('thrift_token');
      const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
      };

      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Don't retry on client errors (4xx) — only on server errors (5xx)
      if (response.status >= 500 && attempt < maxRetries) {
        lastError = new Error(`Server error: ${response.status}`);
        await delay(Math.pow(2, attempt) * 500);
        continue;
      }

      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      lastError = error;

      if (error.name === 'AbortError') {
        lastError = new Error('Request timed out');
      }

      if (attempt < maxRetries) {
        await delay(Math.pow(2, attempt) * 500);
        continue;
      }
    }
  }

  throw lastError;
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
