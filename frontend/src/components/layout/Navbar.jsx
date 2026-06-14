/**
 * components/layout/Navbar.jsx
 *
 * Sticky top navigation bar with:
 *   Left:   Platform logo
 *   Middle: Compact search bar
 *   Right:  Blogs link + Login button
 */

import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import SearchBar from "../ui/SearchBar";

const Logo = () => (
  <a href="/" className="flex items-center gap-2 flex-shrink-0" aria-label="Erevna home">
    {/* Colorful Google-style logo icon */}
    <div className="relative w-8 h-8 flex-shrink-0">
      <svg viewBox="0 0 32 32" fill="none" className="w-8 h-8">
        <rect x="0" y="0" width="14" height="14" rx="3" fill="#4285F4" />
        <rect x="18" y="0" width="14" height="14" rx="3" fill="#EA4335" />
        <rect x="0" y="18" width="14" height="14" rx="3" fill="#34A853" />
        <rect x="18" y="18" width="14" height="14" rx="3" fill="#FBBC04" />
      </svg>
    </div>
    <span className="font-bold text-xl tracking-tight text-gray-900">
      erevna
    </span>
  </a>
);

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const location = useLocation();

  // Add subtle shadow when user scrolls
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
      setPastHero(window.scrollY > 350);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    // Check initially
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isHome = location.pathname === "/";
  const showSearch = !isHome || pastHero;

  return (
    <header
      className={`sticky top-0 z-50 bg-white transition-shadow duration-300
                  ${scrolled ? "shadow-nav border-b border-gray-100/80" : ""}`}
      role="banner"
    >
      <nav
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-4"
        aria-label="Main navigation"
      >
        {/* Left: Logo */}
        <Logo />

        {/* Middle: Search bar — hidden on small screens, and hidden on home page top */}
        <div 
          className={`hidden sm:flex flex-1 max-w-xl mx-auto transition-opacity duration-300 ${
            showSearch ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
          }`}
        >
          <SearchBar
            size="sm"
            id="navbar-search"
            placeholder="Search categories or software..."
            className="w-full"
          />
        </div>

        {/* Right: Nav actions */}
        <div className="flex items-center gap-1 ml-auto">
          <a
            href="/import"
            className="btn-ghost hidden sm:inline-flex text-brand-600 font-medium"
          >
            AI Importer
          </a>
          <a
            href="/blogs"
            id="nav-blogs-link"
            className="btn-ghost hidden sm:inline-flex"
          >
            Blogs
          </a>
          <button
            id="nav-login-btn"
            className="btn-primary"
            onClick={() => {/* TODO: route to /login */}}
            aria-label="Login to your account"
          >
            Login
          </button>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
