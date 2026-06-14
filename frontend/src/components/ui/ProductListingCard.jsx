/**
 * components/ui/ProductListingCard.jsx
 */

import { useState } from "react";
import StarRating from "./StarRating";

// ── Accordion Section ─────────────────────────────────────────────────────────
function AccordionSection({ title, children, defaultOpen = false, accentColor = "#4285F4" }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="plc-accordion">
      <button
        className="plc-accordion-trigger"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <span style={{ color: open ? accentColor : "#374151" }}>{title}</span>
        <svg
          className="plc-accordion-icon"
          style={{ transform: open ? "rotate(45deg)" : "rotate(0deg)" }}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
      </button>
      {open && <div className="plc-accordion-body">{children}</div>}
    </div>
  );
}

// ── Feature List ──────────────────────────────────────────────────────────────
function FeatureList({ features, schema }) {
  if (!schema || !features) return <p className="plc-muted">No feature data available.</p>;

  const renderValue = (value, type) => {
    if (value === undefined || value === null) return <span className="plc-na">—</span>;
    if (type === "boolean") {
      return value
        ? <span className="plc-yes">Yes</span>
        : <span className="plc-no">No</span>;
    }
    if (type === "list") {
      if (!Array.isArray(value) || value.length === 0) return <span className="plc-na">—</span>;
      return <span className="plc-muted">{value.join(", ")}</span>;
    }
    return <span className="plc-value">{value}</span>;
  };

  return (
    <ul className="plc-feature-list" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
      {schema
        .filter((f) => !["pros", "cons", "integrations"].includes(f.key))
        .map((f) => (
          <li key={f.key} className="plc-feature-item">
            <span className="plc-feature-label">{f.label}:</span>
            {renderValue(features[f.key], f.type)}
          </li>
        ))}
    </ul>
  );
}

// ── Main Card ─────────────────────────────────────────────────────────────────
const ProductListingCard = ({ tool, categorySchema, onCompare, isComparing, compareDisabled }) => {
  const {
    name,
    tagline,
    description,
    logo_url,
    website_url,
    pricing_model,
    starting_price,
    rating,
    review_count,
    is_trending,
    features = {},
  } = tool;

  const schema = categorySchema?.fields ?? [];
  const pros = features.pros ?? [];
  const cons = features.cons ?? [];
  const integrations = features.integrations ?? [];
  const valueForMoney = features.value_for_money ?? features.value ?? null;
  const easeOfUse = features.ease_of_use ?? null;
  const startingPriceUser = starting_price ?? features.starting_price_user;
  const hasFreeThier = features.free_tier;
  const freeTrial = features.free_trial_days;

  const accentColor = "#4285F4";

  return (
    <article className="plc-card" aria-label={`${name} product listing`}>
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="plc-header" style={{ marginBottom: "1rem" }}>
        <div className="plc-header-left">
          <div className="plc-logo-wrap">
            <img
              src={logo_url}
              alt={`${name} logo`}
              className="plc-logo"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=4285F4&color=fff&bold=true&size=64`;
              }}
            />
          </div>
          <div>
            <div className="plc-name-row">
              <h3 className="plc-name" style={{ fontSize: "1.25rem" }}>{name}</h3>
              <a
                href={website_url || "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="plc-external-link"
                aria-label={`Visit ${name} website`}
              >
                <svg viewBox="0 0 16 16" fill="currentColor" width={12} height={12}>
                  <path d="M8.636 3.5a.5.5 0 0 0-.5-.5H1.5A1.5 1.5 0 0 0 0 4.5v10A1.5 1.5 0 0 0 1.5 16h10a1.5 1.5 0 0 0 1.5-1.5V7.864a.5.5 0 0 0-1 0V14.5a.5.5 0 0 1-.5.5h-10a.5.5 0 0 1-.5-.5v-10a.5.5 0 0 1 .5-.5h6.636a.5.5 0 0 0 .5-.5z"/>
                  <path d="M16 .5a.5.5 0 0 0-.5-.5h-5a.5.5 0 0 0 0 1h3.793L6.146 9.146a.5.5 0 1 0 .708.708L15 1.707V5.5a.5.5 0 0 0 1 0v-5z"/>
                </svg>
              </a>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.25rem", marginBottom: "0.25rem" }}>
              <StarRating rating={parseFloat(rating)} size="sm" showValue={true} />
              <span className="plc-review-count" style={{ fontSize: "0.85rem", marginLeft: "0.25rem" }}>({(review_count || 0).toLocaleString()} reviews)</span>
            </div>
            {is_trending && (
              <div className="plc-badge-row">
                <span className="plc-trending-badge">Trending</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Description ───────────────────────────────────────────────────── */}
      <div className="plc-description">
        {description && <p className="plc-desc-text">{description}</p>}
      </div>

      {/* ── Accordion Sections ─────────────────────────────────────────────── */}
      <div className="plc-accordions">
        <AccordionSection title="Features" accentColor={accentColor}>
          <FeatureList features={features} schema={schema} />
        </AccordionSection>

        <AccordionSection title="Pros & cons" accentColor={accentColor}>
          {pros.length > 0 && (
            <div className="plc-pros-cons">
              <p className="plc-pros-label">Pros:</p>
              <ul className="plc-list">
                {pros.map((p, i) => <li key={i}>{p}</li>)}
              </ul>
            </div>
          )}
          {cons.length > 0 && (
            <div className="plc-pros-cons" style={{ marginTop: "0.75rem" }}>
              <p className="plc-cons-label">Cons:</p>
              <ul className="plc-list plc-cons-list">
                {cons.map((c, i) => <li key={i}>{c}</li>)}
              </ul>
            </div>
          )}
          {pros.length === 0 && cons.length === 0 && (
            <p className="plc-muted">No pros & cons data available.</p>
          )}
        </AccordionSection>

        {(easeOfUse || valueForMoney) && (
          <AccordionSection title="Value for Money" accentColor={accentColor}>
            <div className="plc-ratings-grid">
              {easeOfUse && (
                <div className="plc-rating-row">
                  <span className="plc-rating-label">Ease of Use</span>
                  <div className="plc-rating-bar-wrap">
                    <div className="plc-rating-bar" style={{ width: `${(easeOfUse / 5) * 100}%`, background: accentColor }} />
                  </div>
                  <span className="plc-rating-val">{easeOfUse}/5</span>
                </div>
              )}
              {valueForMoney && (
                <div className="plc-rating-row">
                  <span className="plc-rating-label">Value for Money</span>
                  <div className="plc-rating-bar-wrap">
                    <div className="plc-rating-bar" style={{ width: `${(valueForMoney / 5) * 100}%`, background: "#34A853" }} />
                  </div>
                  <span className="plc-rating-val">{valueForMoney}/5</span>
                </div>
              )}
              {features.customer_support && (
                <div className="plc-rating-row">
                  <span className="plc-rating-label">Customer Support</span>
                  <div className="plc-rating-bar-wrap">
                    <div className="plc-rating-bar" style={{ width: `${(features.customer_support / 5) * 100}%`, background: "#FBBC04" }} />
                  </div>
                  <span className="plc-rating-val">{features.customer_support}/5</span>
                </div>
              )}
            </div>
          </AccordionSection>
        )}
        
        {integrations.length > 0 && (
          <AccordionSection title="Popular Integrations" accentColor={accentColor}>
            <div className="plc-integrations">
              {integrations.map((intg, i) => (
                <span key={i} className="plc-integration-chip">{intg}</span>
              ))}
            </div>
          </AccordionSection>
        )}
      </div>

      {/* ── Footer ─────────────────────────────────────────────────────────── */}
      <div className="plc-bottom-bar">
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", width: "100%" }}>
          {/* Top row of bottom bar */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", paddingBottom: "0.5rem", borderBottom: "1px solid #fef08a" }}>
            <div className="plc-compare-wrap">
              {onCompare && (
                <label className="plc-compare-label">
                  <input 
                    type="checkbox" 
                    checked={isComparing} 
                    onChange={() => onCompare(tool)} 
                    disabled={compareDisabled && !isComparing}
                    style={{ cursor: "pointer", width: "16px", height: "16px", accentColor: "#eab308" }}
                  />
                  Compare
                </label>
              )}
              
              <div className="plc-recommendation">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#16a34a"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
                <span style={{ fontWeight: 800 }}>100%</span> of users recommend this product
                <svg style={{ color: "#0ea5e9", marginLeft: "2px" }} width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
              </div>
            </div>

            <div style={{ display: "flex", gap: "0.75rem" }}>
              <a href={website_url || "#"} className="btn-dark-outline" target="_blank" rel="noopener noreferrer">Request Demo <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/></svg></a>
              <a href={website_url || "#"} className="btn-dark" target="_blank" rel="noopener noreferrer">Get Demo <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/></svg></a>
            </div>
          </div>
          
          {/* Bottom row of bottom bar */}
          <div className="plc-price-row">
            <span className="plc-bottom-price" style={{ marginRight: "0.25rem" }}>Starting Price:</span>
            <a href={website_url || "#"} className="plc-price-link" style={{ marginRight: "0.75rem" }}>
              {startingPriceUser !== null && startingPriceUser !== undefined ? (
                parseFloat(startingPriceUser) === 0 ? "Free" : `₹${startingPriceUser}/month`
              ) : "Available on Request"}
            </a>
            {(hasFreeThier || pricing_model === "freemium") && (
              <span className="plc-free-badge">✕ Free trial</span>
            )}
            {freeTrial > 0 && (
              <span className="plc-free-badge">{freeTrial}-day free trial</span>
            )}
          </div>
        </div>
      </div>

    </article>
  );
};

export default ProductListingCard;
