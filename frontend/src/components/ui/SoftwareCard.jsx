/**
 * components/ui/SoftwareCard.jsx
 *
 * The primary card unit used throughout the platform.
 * Data-driven — renders any Tool object from the API.
 * Scalable: adding new categories/tools requires no changes here.
 */

import StarRating from "./StarRating";
import Badge from "./Badge";

const SoftwareCard = ({ tool, className = "" }) => {
  const {
    name,
    tagline,
    logo_url,
    category_name,
    category_color,
    pricing_model,
    starting_price,
    rating,
    review_count,
    is_verified,
    is_trending,
  } = tool;

  return (
    <article
      className={`card flex-shrink-0 w-64 p-5 cursor-pointer group ${className}`}
      role="article"
      aria-label={`${name} software card`}
    >
      {/* Header: Logo + Verified badge */}
      <div className="flex items-start justify-between mb-3">
        <div className="relative">
          <img
            src={logo_url}
            alt={`${name} logo`}
            className="w-12 h-12 rounded-xl object-contain bg-gray-50 p-1 border border-gray-100"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=4285F4&color=fff&bold=true&size=48`;
            }}
          />
          {is_trending && (
            <span
              className="absolute -top-1.5 -right-1.5 text-[9px] font-bold px-1 py-0.5 bg-orange-100 text-orange-600 rounded"
              title="Trending"
              aria-label="Trending tool"
            >
              TRENDING
            </span>
          )}
        </div>
        {is_verified && (
          <span
            className="text-google-blue"
            title="Verified vendor"
            aria-label="Verified vendor"
          >
            <svg className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </span>
        )}
      </div>

      {/* Name + Tagline */}
      <h3 className="font-semibold text-gray-900 text-sm leading-tight mb-1 group-hover:text-brand-600 transition-colors line-clamp-1">
        {name}
      </h3>
      <p className="text-xs text-gray-500 leading-snug mb-3 line-clamp-2 min-h-[2rem]">
        {tagline}
      </p>

      {/* Badges row */}
      <div className="flex items-center gap-1.5 mb-3 flex-wrap">
        <Badge variant="category" value={category_name} color={category_color} />
        <Badge variant="pricing" value={pricing_model} />
      </div>

      {/* Rating + Review count */}
      <div className="flex items-center gap-2">
        <StarRating rating={rating} size="xs" showValue={true} />
        <span className="text-xs text-gray-400">
          ({review_count?.toLocaleString()})
        </span>
      </div>

      {/* Pricing footer */}
      {starting_price !== null && starting_price !== undefined && (
        <div className="mt-3 pt-3 border-t border-gray-50">
          <span className="text-xs text-gray-500">
            {starting_price === 0
              ? "Free to start"
              : `From $${starting_price}/mo`}
          </span>
        </div>
      )}
    </article>
  );
};

export default SoftwareCard;
