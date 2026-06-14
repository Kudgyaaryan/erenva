/**
 * pages/ComparePage.jsx
 *
 * Side-by-side comparison table for up to 3 tools in the same category.
 * Route: /compare/:categorySlug?tools=slug1,slug2,slug3
 */

import { useState, useEffect } from "react";
import { useParams, useSearchParams, Link, useNavigate } from "react-router-dom";
import StarRating from "../components/ui/StarRating";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";

export default function ComparePage() {
  const { categorySlug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const slugs = (searchParams.get("tools") || "").split(",").filter(Boolean).slice(0, 3);

  const [category, setCategory]   = useState(null);
  const [tools, setTools]         = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);

  useEffect(() => {
    if (slugs.length < 2) { setError("Select at least 2 tools to compare."); setLoading(false); return; }

    Promise.all([
      fetch(`${API}/categories/${categorySlug}/`).then(r => r.json()),
      fetch(`${API}/categories/${categorySlug}/tools/`).then(r => r.json()),
    ])
      .then(([cat, toolsData]) => {
        setCategory(cat);
        const allTools = Array.isArray(toolsData) ? toolsData : (toolsData.results ?? []);
        const selected = slugs.map(s => allTools.find(t => t.slug === s)).filter(Boolean);
        setTools(selected);
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [categorySlug, searchParams.get("tools")]);

  if (loading) return (
    <div style={{ minHeight: "70vh", display: "flex", alignItems: "center", justifyContent: "center", color: "#6b7280" }}>
      Loading comparison…
    </div>
  );

  if (error) return (
    <div style={{ minHeight: "70vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "1rem" }}>
      <p style={{ color: "#ef4444", fontWeight: 600 }}>{error}</p>
      <Link to={`/category/${categorySlug}`} style={{ color: "#4285F4", fontSize: "0.875rem" }}>← Back to {categorySlug}</Link>
    </div>
  );

  const schema = category?.feature_schema?.fields ?? [];

  const renderValue = (value, type) => {
    if (value === undefined || value === null) return <span style={{ color: "#d1d5db" }}>—</span>;
    if (type === "boolean") {
      return value
        ? <svg className="w-4 h-4 text-green-600 inline-block" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
        : <svg className="w-4 h-4 text-red-600 inline-block" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>;
    }
    if (type === "list") {
      if (!Array.isArray(value) || value.length === 0) return <span style={{ color: "#d1d5db" }}>—</span>;
      return (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
          {value.map((v, i) => (
            <span key={i} style={{ background: "#f3f4f6", color: "#374151", padding: "0.15rem 0.5rem", borderRadius: "9999px", fontSize: "0.73rem" }}>
              {v}
            </span>
          ))}
        </div>
      );
    }
    if (type === "number" && typeof value === "number") {
      return <span style={{ fontWeight: 600 }}>{value}</span>;
    }
    return <span>{value}</span>;
  };

  const colWidth = `${Math.floor(100 / (tools.length + 1))}%`;

  return (
    <div style={{ minHeight: "100vh", background: "#f9fafb", paddingBottom: "3rem" }}>
      {/* Header */}
      <div style={{ background: "white", borderBottom: "1px solid #e5e7eb" }}>
        <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "1rem 1.5rem" }}>
          <nav style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.8rem", color: "#6b7280", marginBottom: "0.5rem" }}>
            <Link to="/" style={{ color: "#4285F4" }}>Home</Link>
            <span>›</span>
            <Link to={`/category/${categorySlug}`} style={{ color: "#4285F4" }}>{category?.name || categorySlug}</Link>
            <span>›</span>
            <span style={{ color: "#374151", fontWeight: 600 }}>Compare</span>
          </nav>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 800, color: "#111827", letterSpacing: "-0.02em" }}>
            Compare {category?.name} Software
          </h1>
          <p style={{ color: "#6b7280", fontSize: "0.85rem", marginTop: "0.25rem" }}>
            Side-by-side comparison of {tools.map(t => t.name).join(", ")}
          </p>
        </div>
      </div>

      <div style={{ maxWidth: "1100px", margin: "2rem auto", padding: "0 1.5rem" }}>
        {/* Tool header cards */}
        <div style={{
          display: "grid",
          gridTemplateColumns: `180px ${tools.map(() => "1fr").join(" ")}`,
          gap: "1px",
          background: "#e5e7eb",
          borderRadius: "12px",
          overflow: "hidden",
          marginBottom: "1px",
          boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
        }}>
          <div style={{ background: "#f9fafb", padding: "1.25rem", display: "flex", alignItems: "flex-end" }}>
            <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Feature
            </span>
          </div>
          {tools.map(tool => (
            <div key={tool.slug} style={{
              background: "white", padding: "1.25rem",
              display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem",
              textAlign: "center",
            }}>
              <img
                src={tool.logo_url}
                alt={tool.name}
                style={{ width: "52px", height: "52px", objectFit: "contain", borderRadius: "8px", border: "1px solid #f3f4f6" }}
                onError={(e) => {
                  e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(tool.name)}&background=4285F4&color=fff&bold=true&size=64`;
                }}
              />
              <div>
                <p style={{ fontWeight: 700, fontSize: "0.95rem", color: "#111827" }}>{tool.name}</p>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.25rem", marginTop: "0.25rem" }}>
                  <StarRating rating={parseFloat(tool.rating)} size="sm" />
                  <span style={{ fontSize: "0.75rem", color: "#6b7280" }}>({tool.review_count?.toLocaleString()})</span>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", width: "100%" }}>
                <a
                  href={tool.website_url || "#"}
                  target="_blank" rel="noopener noreferrer"
                  style={{
                    display: "block", padding: "0.45rem 0.75rem",
                    background: "#4285F4", color: "white", borderRadius: "6px",
                    fontSize: "0.78rem", fontWeight: 600, textDecoration: "none",
                  }}
                >
                  Visit Website
                </a>
                <button
                  onClick={() => navigate(`/category/${categorySlug}`)}
                  style={{
                    display: "block", padding: "0.35rem 0.75rem",
                    background: "none", border: "1.5px solid #e5e7eb", color: "#6b7280",
                    borderRadius: "6px", fontSize: "0.75rem", cursor: "pointer",
                  }}
                >
                  ← Change
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Feature rows */}
        {schema
          .filter(f => !["pros", "cons"].includes(f.key))
          .map((field, idx) => (
            <div
              key={field.key}
              style={{
                display: "grid",
                gridTemplateColumns: `180px ${tools.map(() => "1fr").join(" ")}`,
                gap: "1px",
                background: "#e5e7eb",
                marginBottom: "1px",
              }}
            >
              {/* Label */}
              <div style={{
                background: idx % 2 === 0 ? "#f9fafb" : "white",
                padding: "0.875rem 1.25rem",
                display: "flex", alignItems: "center",
              }}>
                <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "#374151" }}>{field.label}</span>
              </div>
              {/* Values */}
              {tools.map(tool => (
                <div key={tool.slug} style={{
                  background: idx % 2 === 0 ? "#fafafa" : "white",
                  padding: "0.875rem 1.25rem",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  textAlign: "center", fontSize: "0.85rem", color: "#374151",
                }}>
                  {renderValue((tool.features || {})[field.key], field.type)}
                </div>
              ))}
            </div>
          ))}

        {/* Pros row */}
        {["pros", "cons"].map((key, ki) => (
          <div
            key={key}
            style={{
              display: "grid",
              gridTemplateColumns: `180px ${tools.map(() => "1fr").join(" ")}`,
              gap: "1px",
              background: "#e5e7eb",
              marginBottom: ki === 0 ? "1px" : "0",
              borderRadius: ki === 1 ? "0 0 12px 12px" : "0",
              overflow: "hidden",
            }}
          >
            <div style={{
              background: ki % 2 === 0 ? "#f9fafb" : "white",
              padding: "0.875rem 1.25rem",
              display: "flex", alignItems: "flex-start",
            }}>
              <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "#374151", textTransform: "capitalize" }}>{key}</span>
            </div>
            {tools.map(tool => {
              const items = (tool.features || {})[key] ?? [];
              return (
                <div key={tool.slug} style={{
                  background: ki % 2 === 0 ? "#fafafa" : "white",
                  padding: "0.875rem 1.25rem",
                  fontSize: "0.82rem",
                }}>
                  {items.length > 0 ? (
                    <ul style={{ margin: 0, paddingLeft: "1.25rem", display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                      {items.map((item, i) => (
                        <li key={i} style={{ color: key === "pros" ? "#15803d" : "#dc2626" }}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <span style={{ color: "#d1d5db" }}>—</span>
                  )}
                </div>
              );
            })}
          </div>
        ))}

        {/* Back link */}
        <div style={{ marginTop: "2rem", textAlign: "center" }}>
          <Link to={`/category/${categorySlug}`} style={{ color: "#4285F4", fontSize: "0.875rem", fontWeight: 500 }}>
            ← Back to all {category?.name} software
          </Link>
        </div>
      </div>
    </div>
  );
}
