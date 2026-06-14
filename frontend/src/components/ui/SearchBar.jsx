import { useState, useRef, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";

const SearchBar = ({
  size = "md",
  placeholder = "Search categories or software...",
  onSearch,
  id = "search-bar",
  className = "",
  engine = "ollama",
}) => {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [results, setResults] = useState({ categories: [], tools: [] });
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchResults = async () => {
      if (!query.trim() || query.trim().length < 2) {
        setResults({ categories: [], tools: [] });
        return;
      }
      setIsLoading(true);
      try {
        const res = await fetch(`${API}/tools/smart-search/?q=${encodeURIComponent(query.trim())}&stream=false&engine=${engine}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data);
        }
      } catch (err) {
        console.error("Search failed", err);
      } finally {
        setIsLoading(false);
      }
    };

    const timer = setTimeout(fetchResults, 300);
    return () => clearTimeout(timer);
  }, [query]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setFocused(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      if (onSearch) onSearch(query.trim());
      navigate(`/search?q=${encodeURIComponent(query.trim())}&engine=${engine}`);
      setFocused(false);
    }
  };

  const showDropdown = focused && query.trim() && (results.parsed_intent || results.results?.length > 0 || isLoading);

  return (
    <div className={`relative ${className} w-full`} ref={dropdownRef}>
      <form
        onSubmit={handleSubmit}
        className="flex items-stretch bg-white border border-[#001d5c]"
        style={{ height: size === "lg" ? "50px" : "40px" }}
      >
        <input
          ref={inputRef}
          id={id}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          placeholder={placeholder}
          className="flex-1 min-w-0 px-3 outline-none text-black"
          style={{ fontFamily: "Arial, sans-serif" }}
          autoComplete="off"
          aria-label={placeholder}
        />
        
        {query && (
          <button
            type="button"
            onClick={() => { setQuery(""); inputRef.current?.focus(); }}
            className="px-2 text-gray-500 hover:text-black"
            aria-label="Clear search"
          >
            &#x2715;
          </button>
        )}

        <button
          type="submit"
          className="flex items-center justify-center bg-[#001d5c] text-white hover:bg-[#001544] transition-colors"
          style={{ width: size === "lg" ? "50px" : "40px", borderLeft: "1px solid #001d5c" }}
          aria-label="Search"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
          </svg>
        </button>
      </form>

      {/* Dropdown Results */}
      {showDropdown && (
        <div 
          className="absolute top-full left-0 right-0 bg-white border border-gray-300 shadow-md z-50 overflow-y-auto max-h-80"
          style={{ fontFamily: "Arial, sans-serif", fontSize: "14px", marginTop: "2px" }}
        >
          {isLoading && !results.parsed_intent ? (
            <div className="p-3 text-gray-500 flex items-center gap-2">
              <span className="animate-pulse">🧠 AI is analyzing your search...</span>
            </div>
          ) : (
            <>
              {results.parsed_intent && Object.keys(results.parsed_intent).length > 0 && (() => {
                const intent = results.parsed_intent;
                const searchIntent = intent.search_intent;
                const unmatched = intent._unmatched_features || [];
                const matched = intent._matched_features || [];
                const SKIP_KEYS = new Set(["query", "search_intent", "_matched_features", "_unmatched_features"]);
                return (
                  <div style={{ background: "linear-gradient(135deg,#001233,#001d5c)", borderBottom: "1px solid rgba(255,255,255,0.08)" }} className="p-3">
                    <div className="text-xs font-bold uppercase tracking-wider mb-2 flex items-center gap-1" style={{ color: "#94a3b8" }}>
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                      🧠 AI Understood
                    </div>
                    {searchIntent && (
                      <p style={{ color: "#cbd5e1", fontSize: 12, fontStyle: "italic", marginBottom: 8, lineHeight: 1.4 }}>"{searchIntent}"</p>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {Object.entries(intent).map(([key, val]) => {
                        if (SKIP_KEYS.has(key)) return null;
                        if (!val || (Array.isArray(val) && val.length === 0)) return null;

                        if (key === "features_required" && Array.isArray(val)) {
                          return val.map((f) => {
                            const isMatch = matched.includes(f);
                            const isWarn  = unmatched.includes(f);
                            const label   = f.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
                            return (
                              <span key={f} style={{
                                background: isMatch ? "rgba(34,197,94,0.15)" : isWarn ? "rgba(239,68,68,0.12)" : "rgba(59,130,246,0.15)",
                                color:      isMatch ? "#86efac" : isWarn ? "#fca5a5" : "#93c5fd",
                                border:     `1px solid ${isMatch ? "rgba(34,197,94,0.3)" : isWarn ? "rgba(239,68,68,0.25)" : "rgba(59,130,246,0.3)"}`,
                                borderRadius: 999, padding: "3px 8px", fontSize: 11, fontWeight: 600,
                              }}>
                                ✅ {label}{isMatch ? " ✓" : isWarn ? " ⚠" : ""}
                              </span>
                            );
                          });
                        }

                        let displayValue = "";
                        if (typeof val === "object" && !Array.isArray(val)) {
                          const validKeys = Object.entries(val).filter(([k, v]) => v !== null && v !== "none" && v !== "" && (Array.isArray(v) ? v.length > 0 : true));
                          if (validKeys.length === 0) return null;
                          displayValue = validKeys.map(([k, v]) => `${k.replace(/_/g, " ")}: ${Array.isArray(v) ? v.join(", ") : v}`).join(" | ");
                        } else {
                          displayValue = Array.isArray(val) ? val.join(", ") : String(val);
                        }

                        return (
                          <span key={key} style={{
                            background: "rgba(255,255,255,0.08)", color: "#cbd5e1",
                            border: "1px solid rgba(255,255,255,0.12)",
                            borderRadius: 999, padding: "3px 8px", fontSize: 11, fontWeight: 600,
                          }}>
                            <strong style={{ color: "#94a3b8", textTransform: "capitalize" }}>{key.replace(/_/g, " ")}:</strong> {displayValue}
                          </span>
                        );
                      })}
                    </div>
                    {unmatched.length > 0 && (
                      <div style={{ marginTop: 8, fontSize: 11, color: "#fca5a5", background: "rgba(239,68,68,0.08)", borderRadius: 6, padding: "6px 8px", border: "1px solid rgba(239,68,68,0.2)" }}>
                        ⚠️ No tools matched: {unmatched.map(f => f.replace(/_/g, " ")).join(", ")}
                      </div>
                    )}
                  </div>
                );
              })()}

              {results.results?.length > 0 ? (
                <div>
                  <div className="px-3 py-2 font-bold text-black border-b border-gray-200 bg-gray-50">
                    Recommended Software
                  </div>
                  <ul>
                    {results.results.map((tool) => (
                      <li key={tool.id} className="px-4 py-3 flex justify-between items-center border-b border-gray-100 last:border-0 hover:bg-blue-50 transition-colors">
                        <Link 
                          to={`/category/${tool.category?.slug}`} 
                          className="text-[#0056b3] font-medium w-1/3 truncate"
                          onClick={() => setFocused(false)}
                          style={{ textDecoration: 'none' }}
                        >
                          {tool.name}
                        </Link>
                        
                        <div className="flex flex-col items-end">
                          <span className="text-xs text-gray-500 mb-1">{tool.category?.name}</span>
                          <a 
                            href={tool.website_url || "#"} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="bg-[#0056b3] text-white px-3 py-1.5 text-xs font-bold flex items-center gap-1 hover:bg-[#004494] rounded-sm shadow-sm"
                            style={{ textDecoration: 'none' }}
                            onClick={(e) => {
                              if (!tool.website_url) e.preventDefault();
                            }}
                          >
                            Visit Website
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                            </svg>
                          </a>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : !isLoading && (
                <div className="p-4 text-center text-gray-500 text-sm">
                  No software matches these exact criteria.
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchBar;
