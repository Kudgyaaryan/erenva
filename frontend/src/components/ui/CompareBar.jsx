/**
 * CompareBar.jsx
 * Sticky bottom bar showing tools added to compare (max 3).
 * Appears as soon as at least 1 tool is selected.
 */

import { useNavigate } from "react-router-dom";

export default function CompareBar({ compareList, onRemove, onClear, categorySlug }) {
  const navigate = useNavigate();

  if (compareList.length === 0) return null;

  const canCompare = compareList.length >= 2;

  return (
    <div style={{
      position: "fixed",
      bottom: 0,
      left: 0,
      right: 0,
      zIndex: 1000,
      background: "#1f2937",
      borderTop: "2px solid #374151",
      padding: "0.875rem 1.5rem",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "1rem",
      boxShadow: "0 -4px 24px rgba(0,0,0,0.25)",
    }}>
      {/* Left — selected tools */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", flex: 1 }}>
        <span style={{ color: "#9ca3af", fontSize: "0.8rem", fontWeight: 600, whiteSpace: "nowrap" }}>
          Compare ({compareList.length}/3):
        </span>
        {compareList.map((tool) => (
          <div key={tool.slug} style={{
            display: "flex", alignItems: "center", gap: "0.5rem",
            background: "#374151", borderRadius: "0.5rem",
            padding: "0.35rem 0.6rem 0.35rem 0.5rem",
          }}>
            {tool.logo_url && (
              <img
                src={tool.logo_url}
                alt={tool.name}
                style={{ width: "20px", height: "20px", objectFit: "contain", borderRadius: "3px", background: "white" }}
                onError={(e) => { e.target.style.display = "none"; }}
              />
            )}
            <span style={{ color: "white", fontSize: "0.8rem", fontWeight: 500 }}>{tool.name}</span>
            <button
              onClick={() => onRemove(tool.slug)}
              style={{
                background: "none", border: "none", color: "#9ca3af",
                cursor: "pointer", padding: "0", lineHeight: 1, fontSize: "1rem",
              }}
              aria-label={`Remove ${tool.name} from comparison`}
            >
              ×
            </button>
          </div>
        ))}
        {/* Empty slots */}
        {[...Array(3 - compareList.length)].map((_, i) => (
          <div key={i} style={{
            width: "120px", height: "32px",
            border: "1.5px dashed #4b5563",
            borderRadius: "0.5rem",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <span style={{ color: "#4b5563", fontSize: "0.75rem" }}>+ Add tool</span>
          </div>
        ))}
      </div>

      {/* Right — actions */}
      <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
        <button
          onClick={onClear}
          style={{
            background: "none", border: "1.5px solid #4b5563",
            color: "#9ca3af", padding: "0.45rem 1rem",
            borderRadius: "0.5rem", fontSize: "0.8rem",
            cursor: "pointer", fontWeight: 500,
          }}
        >
          Clear all
        </button>
        <button
          onClick={() => {
            const slugs = compareList.map(t => t.slug).join(",");
            navigate(`/compare/${categorySlug}?tools=${slugs}`);
          }}
          disabled={!canCompare}
          style={{
            background: canCompare ? "#4285F4" : "#374151",
            color: canCompare ? "white" : "#6b7280",
            border: "none",
            padding: "0.5rem 1.25rem",
            borderRadius: "0.5rem",
            fontSize: "0.875rem",
            fontWeight: 700,
            cursor: canCompare ? "pointer" : "not-allowed",
            transition: "background 0.15s",
          }}
        >
          Compare Now →
        </button>
      </div>
    </div>
  );
}
