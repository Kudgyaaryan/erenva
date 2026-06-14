/**
 * components/ui/Badge.jsx
 * Colored label badge — used for pricing model and category labels.
 */

// Pricing model → Tailwind color classes
const PRICING_COLORS = {
  free:         "bg-green-50 text-green-700 border-green-200",
  freemium:     "bg-blue-50  text-blue-700  border-blue-200",
  paid:         "bg-purple-50 text-purple-700 border-purple-200",
  open_source:  "bg-orange-50 text-orange-700 border-orange-200",
  contact_sales:"bg-gray-50  text-gray-600  border-gray-200",
};

const PRICING_LABELS = {
  free:         "Free",
  freemium:     "Freemium",
  paid:         "Paid",
  open_source:  "Open Source",
  contact_sales:"Contact Sales",
};

/**
 * @param {'pricing' | 'category' | 'custom'} variant
 * @param {string} value - pricing_model key or display label
 * @param {string} [color] - hex color for category badges
 */
const Badge = ({ variant = "custom", value, color, className = "" }) => {
  if (variant === "pricing") {
    return (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold
                    border ${PRICING_COLORS[value] || PRICING_COLORS.paid} ${className}`}
      >
        {PRICING_LABELS[value] || value}
      </span>
    );
  }

  // Category badge — uses the category's accent color
  if (variant === "category") {
    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${className}`}
        style={{
          backgroundColor: color ? `${color}18` : "#4285F418",
          color: color || "#4285F4",
          border: `1px solid ${color ? `${color}30` : "#4285F430"}`,
        }}
      >
        {value}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${className}`}>
      {value}
    </span>
  );
};

export default Badge;
