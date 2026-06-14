/**
 * services/api.js
 *
 * Central API client for Erevna.
 *
 * ── Usage modes ──────────────────────────────────────────────────────────────
 * Set USE_MOCK_DATA = true  → uses local mockData.js constants (no backend needed)
 * Set USE_MOCK_DATA = false → calls the Django REST API at API_BASE_URL
 *
 * All functions return the same shape regardless of mode, so components
 * never need to know which mode is active.
 */

import {
  MOCK_TRENDING,
  MOCK_TOP_RATED,
  MOCK_CATEGORIES,
} from "../constants/mockData";

// ── Config ────────────────────────────────────────────────────────────────────
export const USE_MOCK_DATA = false; // ← flip to false when Django backend is running
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";

// ── HTTP helper ───────────────────────────────────────────────────────────────
async function get(endpoint, params = {}) {
  const url = new URL(`${API_BASE_URL}${endpoint}`);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`API error ${res.status} on ${endpoint}`);
  return res.json();
}

// ── Fake delay to simulate network latency in mock mode ───────────────────────
const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms));

// ── API Functions ─────────────────────────────────────────────────────────────

/**
 * Fetch trending tools for the homepage section.
 * @param {number} limit - Max number of tools to return
 */
export async function getTrendingTools(limit = 6) {
  if (USE_MOCK_DATA) {
    await delay(200);
    return { results: MOCK_TRENDING.slice(0, limit), count: MOCK_TRENDING.length };
  }
  return get("/tools/trending/", { limit });
}

/**
 * Fetch top-rated tools for the homepage section.
 * @param {number} limit
 */
export async function getTopRatedTools(limit = 6) {
  if (USE_MOCK_DATA) {
    await delay(250);
    return { results: MOCK_TOP_RATED.slice(0, limit), count: MOCK_TOP_RATED.length };
  }
  return get("/tools/top-rated/", { limit });
}

/**
 * Fetch all categories for navigation/filters.
 */
export async function getCategories() {
  if (USE_MOCK_DATA) {
    await delay(150);
    return MOCK_CATEGORIES;
  }
  const data = await get("/categories/");
  return data.results ?? data;
}

/**
 * Search tools and categories.
 * @param {string} query
 */
export async function searchTools(query) {
  if (USE_MOCK_DATA) {
    await delay(300);
    const q = query.toLowerCase();
    const results = [...MOCK_TRENDING, ...MOCK_TOP_RATED].filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.tagline.toLowerCase().includes(q) ||
        t.category_name.toLowerCase().includes(q)
    );
    return { results, count: results.length };
  }
  return get("/tools/search/", { q: query });
}

/**
 * Fetch tools for a given category.
 * @param {string} categorySlug
 */
export async function getToolsByCategory(categorySlug) {
  if (USE_MOCK_DATA) {
    await delay(200);
    const all = [...MOCK_TRENDING, ...MOCK_TOP_RATED];
    const results = all.filter((t) => t.category_slug === categorySlug);
    return { results, count: results.length };
  }
  return get(`/categories/${categorySlug}/tools/`);
}

/**
 * Fetch a single tool by slug.
 * @param {string} slug
 */
export async function getToolDetail(slug) {
  if (USE_MOCK_DATA) {
    await delay(200);
    const all = [...MOCK_TRENDING, ...MOCK_TOP_RATED];
    const tool = all.find((t) => t.slug === slug) || null;
    return tool;
  }
  return get(`/tools/${slug}/`);
}
