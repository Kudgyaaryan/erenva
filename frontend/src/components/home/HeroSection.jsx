/**
 * components/home/HeroSection.jsx
 *
 * Large centered hero with headline + prominent search bar.
 * Quick-link buttons below the search bar (Best Products, Trending Products).
 */

import { useCallback } from "react";
import SearchBar from "../ui/SearchBar";



const HeroSection = () => {
  const handleSearch = useCallback((query) => {
    // TODO: Navigate to /search?q=query
    console.log("Search:", query);
  }, []);

  return (
    <section
      className="relative bg-white py-20 md:py-28"
      aria-labelledby="hero-headline"
    >

      <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        {/* Eyebrow tag */}
        <div className="inline-flex items-center gap-2 bg-brand-50 text-brand-600 text-xs font-semibold
                        px-4 py-1.5 rounded mb-6 border border-brand-100">
          <span className="w-1.5 h-1.5 rounded-full bg-google-green" />
          Trusted by 50,000+ businesses worldwide
        </div>

        {/* Main headline */}
        <h1
          id="hero-headline"
          className="text-4xl sm:text-5xl md:text-6xl font-bold text-gray-900 mb-10
                     leading-[1.1] tracking-tight"
        >
          Find the right software{" "}
          <span className="text-brand-600">for your business</span>
        </h1>

        {/* Large search bar */}
        <div className="max-w-2xl mx-auto mb-5">
          <SearchBar
            size="lg"
            id="hero-search"
            placeholder="Search categories or software..."
            onSearch={handleSearch}
            className="w-full"
            engine="semantic"
          />
        </div>

        {/* Quick-link buttons */}
        <div className="flex items-center justify-center gap-3">
          <a
            href="/best-products"
            id="hero-best-products-btn"
            className="hero-quick-btn"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 3l14 9-14 9V3z" />
            </svg>
            Best Products
          </a>
          <a
            href="/trending"
            id="hero-trending-btn"
            className="hero-quick-btn"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
            Trending Products
          </a>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
