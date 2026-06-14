/**
 * components/home/ProductRow.jsx
 *
 * Reusable horizontal scrollable row of SoftwareCards.
 * Used for both "Trending Products" and "Top Rated Products" sections.
 * Scalable: just pass different fetchFn and title.
 */

import { useCallback } from "react";
import SoftwareCard from "../ui/SoftwareCard";
import SkeletonCard from "../ui/SkeletonCard";
import { useFetch } from "../../hooks/useFetch";

const ProductRow = ({
  title,
  subtitle,
  accentColor = "#4285F4",
  fetchFn,
  sectionId,
  viewAllHref = "/",
}) => {
  const stableFetch = useCallback(fetchFn, []); // eslint-disable-line
  const { data, loading, error } = useFetch(stableFetch, []);

  const tools = data?.results ?? data ?? [];

  return (
    <section
      id={sectionId}
      className="py-12 bg-white"
      aria-labelledby={`${sectionId}-title`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="flex items-end justify-between mb-6">
          <div>
            {subtitle && (
              <p className="section-subtitle mb-1" style={{ color: accentColor }}>
                {subtitle}
              </p>
            )}
            <h2
              id={`${sectionId}-title`}
              className="section-title"
            >
              {title}
            </h2>
          </div>
          <a
            href={viewAllHref}
            className="text-sm font-semibold text-brand-500 hover:text-brand-700
                       transition-colors hidden sm:inline-flex items-center gap-1"
            id={`${sectionId}-view-all`}
          >
            View all
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </a>
        </div>

        {/* Horizontal scroll row */}
        <div className="scroll-row" role="list" aria-label={`${title} list`}>
          {loading
            ? Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)
            : error
            ? (
              <div className="flex items-center gap-2 py-8 text-red-500 text-sm">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Failed to load {title.toLowerCase()}. {error}
              </div>
            )
            : tools.map((tool) => (
              <div key={tool.id} role="listitem">
                <SoftwareCard tool={tool} />
              </div>
            ))
          }
        </div>

        {/* Gradient fade-out edge indicator */}
        <div
          className="pointer-events-none absolute right-0 top-0 h-full w-16"
          aria-hidden="true"
          style={{
            background: "linear-gradient(to right, transparent, white)",
          }}
        />
      </div>
    </section>
  );
};

export default ProductRow;
