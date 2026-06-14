import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import ProductListingCard from "../components/ui/ProductListingCard";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";

// ── Helpers ────────────────────────────────────────────────────────────────

function formatFeatureName(s) {
  return s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatBudget(budget) {
  if (!budget) return null;
  const { raw_budget_number, currency_extracted, budget_period, currency_multiplier } = budget;
  if (!raw_budget_number) return null;
  let amount = `${currency_extracted || ""}${raw_budget_number}`;
  if (currency_multiplier && currency_multiplier !== "none") amount += ` ${currency_multiplier}`;
  if (budget_period && budget_period !== "none") amount += `/${budget_period}`;
  return amount.trim();
}

// ── JSON Syntax Highlighter ────────────────────────────────────────────────

function JsonHighlight({ value, indent = 0 }) {
  const pad = "  ".repeat(indent);
  const innerPad = "  ".repeat(indent + 1);

  if (value === null) return <span style={{ color: "#f97583" }}>null</span>;
  if (typeof value === "boolean") return <span style={{ color: "#79b8ff" }}>{String(value)}</span>;
  if (typeof value === "number") return <span style={{ color: "#f8c555" }}>{value}</span>;
  if (typeof value === "string") return <span style={{ color: "#9ecbff" }}>"{value}"</span>;

  if (Array.isArray(value)) {
    if (value.length === 0) return <span style={{ color: "#e1e4e8" }}>[]</span>;
    return (
      <span>
        <span style={{ color: "#e1e4e8" }}>{"["}</span>
        {value.map((item, i) => (
          <span key={i}>
            <br />{innerPad}
            <JsonHighlight value={item} indent={indent + 1} />
            {i < value.length - 1 && <span style={{ color: "#e1e4e8" }}>,</span>}
          </span>
        ))}
        <br />{pad}<span style={{ color: "#e1e4e8" }}>{"]"}</span>
      </span>
    );
  }

  if (typeof value === "object") {
    const entries = Object.entries(value);
    if (entries.length === 0) return <span style={{ color: "#e1e4e8" }}>{"{}"}</span>;
    return (
      <span>
        <span style={{ color: "#e1e4e8" }}>{"{"}</span>
        {entries.map(([k, v], i) => (
          <span key={k}>
            <br />{innerPad}
            <span style={{ color: "#b392f0" }}>"{k}"</span>
            <span style={{ color: "#e1e4e8" }}>: </span>
            <JsonHighlight value={v} indent={indent + 1} />
            {i < entries.length - 1 && <span style={{ color: "#e1e4e8" }}>,</span>}
          </span>
        ))}
        <br />{pad}<span style={{ color: "#e1e4e8" }}>{"}"}</span>
      </span>
    );
  }

  return <span style={{ color: "#e1e4e8" }}>{String(value)}</span>;
}

// ── Dev Tool Panel ─────────────────────────────────────────────────────────

function AIIntentPanel({ intent, isLoading, parseMs }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!intent) return;
    navigator.clipboard.writeText(JSON.stringify(intent, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  // Split internal meta-fields from the actual AI output
  const metaKeys = ["_matched_features", "_unmatched_features"];
  const filterResult = {};
  const aiOutput = {};
  if (intent) {
    for (const [k, v] of Object.entries(intent)) {
      if (metaKeys.includes(k)) filterResult[k] = v;
      else aiOutput[k] = v;
    }
  }

  return (
    <aside style={{
      position: "sticky",
      top: 24,
      fontFamily: "'Fira Code', 'Cascadia Code', 'Consolas', 'Courier New', monospace",
      fontSize: 12.5,
      lineHeight: 1.65,
      background: "#0d1117",
      border: "1px solid #30363d",
      borderRadius: 8,
      overflow: "hidden",
      minWidth: 0,
    }}>
      {/* Title bar */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "8px 14px",
        background: "#161b22",
        borderBottom: "1px solid #30363d",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ color: "#58a6ff", fontWeight: 700, fontSize: 11, letterSpacing: "0.05em" }}>
            PARSED INTENT
          </span>
          {parseMs != null && (
            <span style={{ color: "#6e7681", fontSize: 10 }}>
              {parseMs}ms · gemini-2.5-flash
            </span>
          )}
        </div>
        <button
          onClick={handleCopy}
          disabled={!intent}
          style={{
            background: "none", border: "1px solid #30363d", borderRadius: 4,
            color: copied ? "#3fb950" : "#8b949e",
            fontSize: 10, padding: "2px 8px", cursor: intent ? "pointer" : "default",
            fontFamily: "inherit",
          }}
        >
          {copied ? "✓ copied" : "copy"}
        </button>
      </div>

      {/* Body */}
      <div style={{ padding: "12px 16px", overflowX: "auto" }}>
        {isLoading && !intent ? (
          <div style={{ color: "#6e7681" }}>
            <span style={{ color: "#f8c555" }}>{"// "}</span>
            waiting for gemini…
          </div>
        ) : !intent ? (
          <div style={{ color: "#6e7681" }}>null</div>
        ) : (
          <>
            {/* ai_output block */}
            <div style={{ color: "#6e7681", marginBottom: 4, fontSize: 11 }}>
              {"// AI extracted output"}
            </div>
            <div style={{ color: "#58a6ff", marginBottom: 2, fontSize: 11, fontWeight: 700 }}>
              ai_output
            </div>
            <pre style={{ margin: 0, color: "#e1e4e8", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
              <JsonHighlight value={aiOutput} indent={0} />
            </pre>

            {/* filter_result block */}
            {Object.keys(filterResult).length > 0 && (
              <>
                <div style={{ borderTop: "1px solid #21262d", margin: "14px 0 10px" }} />
                <div style={{ color: "#6e7681", marginBottom: 4, fontSize: 11 }}>
                  {"// DB filter result (internal)"}
                </div>
                <div style={{ color: "#f97583", marginBottom: 2, fontSize: 11, fontWeight: 700 }}>
                  filter_result
                </div>
                <pre style={{ margin: 0, color: "#e1e4e8", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                  <JsonHighlight value={filterResult} indent={0} />
                </pre>
              </>
            )}
          </>
        )}
      </div>
    </aside>
  );
}

// ── Search Page ────────────────────────────────────────────────────────────


const SearchPage = () => {
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
  const engine = searchParams.get("engine") || "semantic";

  const [results, setResults] = useState([]);
  const [parsedIntent, setParsedIntent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [parseMs, setParseMs] = useState(null);
  const resultsPerPage = 10;

  useEffect(() => {
    setCurrentPage(1);
  }, [query, engine]);

  useEffect(() => {
    let active = true;
    const fetchResults = async () => {
      if (!query) {
        setResults([]);
        setParsedIntent(null);
        setLoading(false);
        setIsStreaming(false);
        return;
      }
      setLoading(true);
      setIsStreaming(true);
      setResults([]);
      setParsedIntent(null);
      setParseMs(null);
      setError(null);
      const fetchStart = performance.now();

      try {
        const res = await fetch(
          `${API}/tools/smart-search/?q=${encodeURIComponent(query)}&stream=true&engine=${engine}`
        );
        if (!res.ok) throw new Error("Search failed");

        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";

        while (active) {
          const { value, done } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop();

          for (const line of lines) {
            if (!line.trim()) continue;
            try {
              const chunk = JSON.parse(line);
              if (!active) break;

              if (chunk.type === "intent") {
                setParsedIntent(chunk.parsed_intent);
                setParseMs(Math.round(performance.now() - fetchStart));
                setLoading(false);
              } else if (chunk.type === "tool") {
                setResults((prev) => {
                  if (prev.some((t) => t.slug === chunk.tool.slug)) return prev;
                  return [...prev, chunk.tool];
                });
              } else if (chunk.type === "done") {
                setIsStreaming(false);
              }
            } catch (e) {
              console.error("Failed to parse chunk:", e);
            }
          }
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) {
          setLoading(false);
          setIsStreaming(false);
        }
      }
    };
    fetchResults();
    return () => { active = false; };
  }, [query]);

  const paginatedResults = results.slice(
    (currentPage - 1) * resultsPerPage,
    currentPage * resultsPerPage
  );

  return (
    <>
      <style>{`
        /* ── Search Page Layout ────────────────────────────────────── */
        .search-layout {
          max-width: 1280px;
          margin: 0 auto;
          padding: 40px 24px;
          display: grid;
          grid-template-columns: 1fr 320px;
          gap: 28px;
          align-items: start;
        }
        @media (max-width: 900px) {
          .search-layout { grid-template-columns: 1fr; }
        }

        .search-col-results { min-width: 0; }

        .search-heading { font-size: 28px; font-weight: 700; color: #0f172a; margin-bottom: 4px; }
        .search-subheading { color: #64748b; font-size: 15px; margin-bottom: 28px; }

        /* ── AI Panel ──────────────────────────────────────────────── */
        .ai-panel {
          position: sticky;
          top: 24px;
          background: linear-gradient(145deg, #001233, #001d5c);
          border-radius: 16px;
          padding: 20px;
          color: #e2e8f0;
          box-shadow: 0 8px 32px rgba(0,29,92,0.35), 0 2px 8px rgba(0,0,0,0.2);
          border: 1px solid rgba(255,255,255,0.08);
          animation: slideInRight 0.35s cubic-bezier(0.16,1,0.3,1);
          font-size: 13.5px;
        }
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(24px); }
          to   { opacity: 1; transform: translateX(0); }
        }

        .ai-panel__header {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 16px;
          padding-bottom: 14px;
          border-bottom: 1px solid rgba(255,255,255,0.1);
        }
        .ai-panel__icon { font-size: 22px; }
        .ai-panel__title { font-weight: 700; font-size: 15px; color: #f1f5f9; line-height: 1.2; }
        .ai-panel__subtitle { font-size: 11px; color: #94a3b8; }
        .ai-panel__badge {
          margin-left: auto;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.05em;
          padding: 3px 8px;
          border-radius: 999px;
          text-transform: uppercase;
          white-space: nowrap;
        }
        .ai-panel__badge--gemini { background: rgba(99,102,241,0.25); color: #a5b4fc; border: 1px solid rgba(99,102,241,0.4); }
        .ai-panel__badge--semantic { background: rgba(20,184,166,0.2); color: #5eead4; border: 1px solid rgba(20,184,166,0.3); }

        /* ── Skeleton ─── */
        .ai-skeleton {
          height: 14px;
          background: linear-gradient(90deg, rgba(255,255,255,0.07) 25%, rgba(255,255,255,0.13) 50%, rgba(255,255,255,0.07) 75%);
          background-size: 400% 100%;
          animation: shimmer 1.4s infinite;
          border-radius: 6px;
        }
        @keyframes shimmer {
          0%   { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }

        /* ── Sections ── */
        .ai-section {
          margin-bottom: 14px;
          padding-bottom: 14px;
          border-bottom: 1px solid rgba(255,255,255,0.07);
        }
        .ai-section:last-of-type { border-bottom: none; }
        .ai-section__label {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #64748b;
          margin-bottom: 8px;
        }
        .ai-section--intent { background: rgba(255,255,255,0.04); border-radius: 10px; padding: 12px; margin-bottom: 14px; }
        .ai-intent-text {
          font-size: 13px;
          color: #cbd5e1;
          font-style: italic;
          line-height: 1.5;
          margin: 0;
        }

        /* ── Tags ── */
        .ai-tags-row { display: flex; flex-wrap: wrap; gap: 6px; }
        .ai-tag {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          padding: 4px 10px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 600;
          white-space: nowrap;
          border: 1px solid transparent;
        }
        .ai-tag--category  { background: rgba(99,102,241,0.2);  color: #c7d2fe; border-color: rgba(99,102,241,0.35); }
        .ai-tag--budget    { background: rgba(245,158,11,0.15); color: #fcd34d; border-color: rgba(245,158,11,0.3); }
        .ai-tag__detail    { font-size: 11px; color: #94a3b8; }
        .ai-tag--feature   { background: rgba(59,130,246,0.15); color: #93c5fd; border-color: rgba(59,130,246,0.3); }
        .ai-tag--matched   { background: rgba(34,197,94,0.15);  color: #86efac; border-color: rgba(34,197,94,0.3); }
        .ai-tag--unmatched { background: rgba(239,68,68,0.12);  color: #fca5a5; border-color: rgba(239,68,68,0.25); }
        .ai-tag--excluded  { background: rgba(239,68,68,0.12);  color: #fca5a5; border-color: rgba(239,68,68,0.25); text-decoration: line-through; }
        .ai-tag--size      { background: rgba(168,85,247,0.15); color: #d8b4fe; border-color: rgba(168,85,247,0.3); }
        .ai-tag--vendor    { background: rgba(20,184,166,0.15); color: #5eead4; border-color: rgba(20,184,166,0.3); }
        .ai-tag--compliance{ background: rgba(245,158,11,0.15); color: #fde68a; border-color: rgba(245,158,11,0.3); }
        .ai-tag--neutral   { background: rgba(255,255,255,0.08); color: #cbd5e1; border-color: rgba(255,255,255,0.15); }
        .ai-tag__check     { color: #4ade80; }
        .ai-tag__warn      { color: #fb923c; }

        /* ── Warning box ── */
        .ai-warn-box {
          display: flex;
          gap: 8px;
          align-items: flex-start;
          margin-top: 10px;
          background: rgba(239,68,68,0.1);
          border: 1px solid rgba(239,68,68,0.25);
          border-radius: 8px;
          padding: 10px 12px;
          font-size: 12px;
          color: #fca5a5;
          line-height: 1.5;
        }
        .ai-warn-box__icon { font-size: 14px; flex-shrink: 0; margin-top: 1px; }
        .ai-warn-box__hint { color: #94a3b8; font-size: 11px; }

        /* ── How it works ── */
        .ai-how {
          margin-top: 14px;
          border-top: 1px solid rgba(255,255,255,0.07);
          padding-top: 12px;
        }
        .ai-how__toggle {
          display: flex;
          justify-content: space-between;
          align-items: center;
          width: 100%;
          background: none;
          border: none;
          color: #64748b;
          font-size: 11.5px;
          cursor: pointer;
          padding: 0;
          text-align: left;
          transition: color 0.2s;
        }
        .ai-how__toggle:hover { color: #94a3b8; }
        .ai-how__chevron { font-size: 9px; }
        .ai-how__body {
          margin-top: 10px;
          color: #94a3b8;
          font-size: 11.5px;
          line-height: 1.6;
          animation: fadeIn 0.2s ease;
        }
        .ai-how__body strong { color: #cbd5e1; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

        /* ── Loading spinner ── */
        .search-spinner {
          display: flex; flex-direction: column; align-items: center;
          justify-content: center; padding: 60px 0;
        }
        .search-spinner__ring {
          width: 48px; height: 48px;
          border: 3px solid #e2e8f0;
          border-top-color: #001d5c;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
          margin-bottom: 16px;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* ── Pagination ── */
        .pagination {
          display: flex; justify-content: center; align-items: center;
          gap: 16px; margin-top: 32px; padding-bottom: 48px;
        }
        .pagination__btn {
          padding: 8px 20px;
          border: 1px solid #d1d5db;
          border-radius: 8px;
          background: white;
          color: #374151;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.15s, border-color 0.15s;
        }
        .pagination__btn:hover:not(:disabled) { background: #f9fafb; border-color: #9ca3af; }
        .pagination__btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .pagination__label { font-size: 14px; color: #6b7280; }
      `}</style>

      <main id="main-content" className="search-layout">
        {/* ── Left: Results Column ── */}
        <div className="search-col-results">
          <h1 className="search-heading">Search Results</h1>
          <p className="search-subheading">Showing results for "{query}"</p>

          {loading ? (
            <div className="search-spinner">
              <div className="search-spinner__ring" />
              <p style={{ color: "#374151", fontWeight: 600, fontSize: 16 }}>
                🧠 AI is analyzing your query…
              </p>
              <p style={{ color: "#6b7280", marginTop: 6, fontSize: 14 }}>
                Gemini is parsing your intent and extracting filters.
              </p>
            </div>
          ) : error ? (
            <p style={{ color: "#dc2626", background: "#fef2f2", padding: "16px", borderRadius: "8px" }}>
              Error: {error}
            </p>
          ) : (
            <>
              {results.length === 0 ? (
                isStreaming ? (
                  <div className="search-spinner">
                    <div className="search-spinner__ring" style={{ width: 32, height: 32 }} />
                    <p style={{ color: "#6b7280" }}>Fetching matching tools…</p>
                  </div>
                ) : (
                  <div style={{
                    textAlign: "center", padding: "48px 24px",
                    background: "#f8fafc", borderRadius: "12px",
                    border: "1px solid #e2e8f0"
                  }}>
                    <div style={{ fontSize: 40, marginBottom: 12 }}>🔍</div>
                    <p style={{ color: "#374151", fontSize: 17, fontWeight: 600 }}>
                      No software matches these exact criteria
                    </p>
                    <p style={{ color: "#6b7280", marginTop: 8 }}>
                      Try broadening your search or adjusting your budget. Check the AI panel for what was extracted.
                    </p>
                  </div>
                )
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                  {paginatedResults.map((tool) => (
                    <ProductListingCard
                      key={tool.slug}
                      tool={tool}
                      categorySchema={tool.category?.feature_schema}
                    />
                  ))}

                  {isStreaming && (
                    <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#6b7280", padding: "16px 0" }}>
                      <div className="search-spinner__ring" style={{ width: 20, height: 20, marginBottom: 0, borderWidth: 2 }} />
                      <span>Searching for more matches…</span>
                    </div>
                  )}

                  {!isStreaming && results.length > resultsPerPage && (
                    <div className="pagination">
                      <button
                        className="pagination__btn"
                        onClick={() => { setCurrentPage((p) => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                        disabled={currentPage === 1}
                      >
                        ← Previous
                      </button>
                      <span className="pagination__label">
                        Page {currentPage} of {Math.ceil(results.length / resultsPerPage)}
                      </span>
                      <button
                        className="pagination__btn"
                        onClick={() => { setCurrentPage((p) => Math.min(Math.ceil(results.length / resultsPerPage), p + 1)); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                        disabled={currentPage === Math.ceil(results.length / resultsPerPage)}
                      >
                        Next →
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* ── Right: AI Intent Panel ── */}
        <AIIntentPanel intent={parsedIntent} isLoading={loading} parseMs={parseMs} />
      </main>
    </>
  );
};

export default SearchPage;
