/**
 * pages/CategoryPage.jsx
 *
 * Displays all tools in a given category in the rich ProductListingCard format.
 * Route: /category/:slug
 *
 * Features:
 *  - Fetches category detail (includes feature_schema / masterlist)
 *  - Fetches all tools for that category
 *  - Sort by: rating, review count, price (low → high)
 *  - Filter by: pricing model
 */

import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import ProductListingCard from "../components/ui/ProductListingCard";
import CompareBar from "../components/ui/CompareBar";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";

async function fetchCategory(slug) {
  const r = await fetch(`${API}/categories/${slug}/`);
  if (!r.ok) throw new Error(`Category not found: ${slug}`);
  return r.json();
}

async function fetchCategoryTools(slug) {
  const r = await fetch(`${API}/categories/${slug}/tools/`);
  if (!r.ok) throw new Error(`Failed to load tools for: ${slug}`);
  return r.json();
}

// ── Skeleton loader ─────────────────────────────────────────────────────────
function SkeletonListing() {
  return (
    <div className="plc-card animate-pulse">
      <div className="plc-header">
        <div className="plc-header-left">
          <div style={{ width: "3.5rem", height: "3.5rem", background: "#f3f4f6", borderRadius: "0.625rem" }} />
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <div style={{ height: "1rem", width: "120px", background: "#f3f4f6", borderRadius: "4px" }} />
            <div style={{ height: "0.75rem", width: "180px", background: "#f3f4f6", borderRadius: "4px" }} />
            <div style={{ height: "0.75rem", width: "90px", background: "#f3f4f6", borderRadius: "4px" }} />
          </div>
        </div>
        <div style={{ height: "2rem", width: "120px", background: "#f3f4f6", borderRadius: "0.5rem" }} />
      </div>
      <div style={{ height: "1px", background: "#f3f4f6", margin: "0.75rem 0" }} />
      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        <div style={{ height: "0.875rem", width: "60%", background: "#f3f4f6", borderRadius: "4px" }} />
        <div style={{ height: "0.8rem", width: "90%", background: "#f3f4f6", borderRadius: "4px" }} />
        <div style={{ height: "0.8rem", width: "80%", background: "#f3f4f6", borderRadius: "4px" }} />
      </div>
    </div>
  );
}

// ── Sort options ─────────────────────────────────────────────────────────────
const SORT_OPTIONS = [
  { value: "rating",       label: "Highest Rated" },
  { value: "reviews",      label: "Most Reviewed" },
  { value: "price_asc",    label: "Price: Low to High" },
  { value: "price_desc",   label: "Price: High to Low" },
  { value: "name",         label: "Name A–Z" },
];

function sortTools(tools, sortBy) {
  const copy = [...tools];
  switch (sortBy) {
    case "rating":    return copy.sort((a, b) => b.rating - a.rating);
    case "reviews":   return copy.sort((a, b) => b.review_count - a.review_count);
    case "price_asc": return copy.sort((a, b) => (a.starting_price ?? 999) - (b.starting_price ?? 999));
    case "price_desc":return copy.sort((a, b) => (b.starting_price ?? 0) - (a.starting_price ?? 0));
    case "name":      return copy.sort((a, b) => a.name.localeCompare(b.name));
    default:          return copy;
  }
}

// ── Main Page ────────────────────────────────────────────────────────────────
export default function CategoryPage() {
  const { slug } = useParams();

  const [category, setCategory] = useState(null);
  const [tools, setTools]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [sortBy, setSortBy]     = useState("rating");
  const [filterPricing, setFilterPricing] = useState("all");
  const [compareList, setCompareList] = useState([]);

  const handleCompareToggle = (tool) => {
    setCompareList(prev => {
      const exists = prev.find(t => t.slug === tool.slug);
      if (exists) return prev.filter(t => t.slug !== tool.slug);
      if (prev.length >= 3) return prev; // Max 3
      return [...prev, tool];
    });
  };

  useEffect(() => {
    setLoading(true);
    setError(null);

    Promise.all([fetchCategory(slug), fetchCategoryTools(slug)])
      .then(([cat, toolsData]) => {
        setCategory(cat);
        setTools(Array.isArray(toolsData) ? toolsData : toolsData.results ?? []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  // Apply filter then sort
  const filteredTools = sortTools(
    filterPricing === "all"
      ? tools
      : tools.filter((t) => t.pricing_model === filterPricing),
    sortBy
  );

  const pricingOptions = ["all", ...new Set(tools.map((t) => t.pricing_model).filter(Boolean))];

  return (
    <div style={{ minHeight: "100vh", background: "#f9fafb" }}>
      {/* ── Breadcrumb header ─────────────────────────────────────────────── */}
      <div style={{ background: "white", borderBottom: "1px solid #e5e7eb" }}>
        <div className="max-w-4xl mx-auto px-4 py-4">
          <nav style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.8rem", color: "#6b7280" }}>
            <Link to="/" style={{ color: "#4285F4" }}>Home</Link>
            <span>›</span>
            <span style={{ color: "#374151", fontWeight: 600 }}>
              {category ? `${category.icon || ""} ${category.name}` : slug}
            </span>
          </nav>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* ── Page title ──────────────────────────────────────────────────── */}
        {category && (
          <div style={{ marginBottom: "1.5rem" }}>
            <h1 style={{ fontSize: "1.75rem", fontWeight: 600, color: "#1e293b", letterSpacing: "-0.01em", marginBottom: "0.375rem" }}>
              Best {category.name} Software
            </h1>
            {category.description && (
              <p style={{ color: "#6b7280", fontSize: "0.9rem" }}>{category.description}</p>
            )}
            {!loading && (
              <p style={{ color: "#9ca3af", fontSize: "0.8rem", marginTop: "0.25rem" }}>
                {filteredTools.length} result{filteredTools.length !== 1 ? "s" : ""}
              </p>
            )}
          </div>
        )}

        {/* ── Controls bar ────────────────────────────────────────────────── */}
        <div style={{
          display: "flex", flexWrap: "wrap", gap: "0.75rem",
          alignItems: "center", justifyContent: "space-between",
          marginBottom: "1.25rem",
        }}>
          {/* Pricing filter pills removed as requested */}
          <div style={{ flex: 1 }} />

          {/* Sort dropdown */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <label style={{ fontSize: "0.8rem", color: "#6b7280", fontWeight: 500 }}>Sort by:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{
                padding: "0.35rem 0.75rem",
                border: "1.5px solid #e5e7eb",
                borderRadius: "0.5rem",
                fontSize: "0.8rem",
                color: "#374151",
                background: "white",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* ── Content ─────────────────────────────────────────────────────── */}
        {error ? (
          <div style={{ textAlign: "center", padding: "3rem", color: "#ef4444" }}>
            <p style={{ fontWeight: 600 }}>Failed to load category</p>
            <p style={{ fontSize: "0.85rem", marginTop: "0.5rem" }}>{error}</p>
          </div>
        ) : loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {[1, 2, 3].map((i) => <SkeletonListing key={i} />)}
          </div>
        ) : filteredTools.length === 0 ? (
          <div style={{ textAlign: "center", padding: "4rem", color: "#9ca3af" }}>
            <p style={{ fontSize: "2rem", marginBottom: "0.5rem", fontWeight: 700, color: "#e5e7eb" }}>O</p>
            <p style={{ fontWeight: 600, color: "#374151" }}>No tools found</p>
            <p style={{ fontSize: "0.85rem" }}>Try changing your filter.</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {filteredTools.map((tool) => (
              <ProductListingCard
                key={tool.id ?? tool.slug}
                tool={tool}
                categorySchema={category?.feature_schema}
                onCompare={handleCompareToggle}
                isComparing={compareList.some(t => t.slug === tool.slug)}
                compareDisabled={compareList.length >= 3 && !compareList.some(t => t.slug === tool.slug)}
              />
            ))}
          </div>
        )}
      </div>

      <CompareBar
        compareList={compareList}
        onRemove={(slug) => setCompareList(prev => prev.filter(t => t.slug !== slug))}
        onClear={() => setCompareList([])}
        categorySlug={slug}
      />

      {/* Spacer so CompareBar doesn't cover last card */}
      {compareList.length > 0 && <div style={{ height: "72px" }} />}
    </div>
  );
}
