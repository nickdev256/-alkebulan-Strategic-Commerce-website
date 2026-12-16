// Base URL of the backend API (contact form and newsletter).
//
// Set VITE_API_URL in the hosting provider's environment settings. If it is
// missing from a production build, the live Render backend is used, so the
// forms keep working instead of calling the visitor's own computer
// (localhost). Only the local dev server falls back to localhost.
const LIVE_API_URL = 'https://alkebulan-strategic-commerce-website.onrender.com';

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000' : LIVE_API_URL)
).replace(/\/+$/, '');
