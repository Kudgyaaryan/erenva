/**
 * components/home/CTASection.jsx
 *
 * Two large CTA cards, each nearly filling one screen:
 *   1. Review CTA  — "Using software? Leave a review."
 *   2. Vendor CTA  — "Vendor on site? Claim your profile."
 *
 * Uses Google-palette accent colors for visual richness.
 */



// Stat chips for the Review card
const ReviewStats = () => (
  <div className="flex-shrink-0 hidden md:flex flex-col gap-4 items-center justify-center w-64" aria-hidden="true">
    {[
      { label: "Verified Reviews", value: "3.4M+", color: "#4285F4" },
      { label: "Software Listed",  value: "85,000+", color: "#34A853" },
      { label: "Businesses Served", value: "50,000+", color: "#FBBC04" },
    ].map((stat) => (
      <div
        key={stat.label}
        className="w-full bg-white border border-gray-100 rounded-2xl px-6 py-5 shadow-card text-center"
      >
        <p className="text-3xl font-extrabold mb-1" style={{ color: stat.color }}>
          {stat.value}
        </p>
        <p className="text-xs text-gray-500 font-medium">{stat.label}</p>
      </div>
    ))}
  </div>
);

// Stacked review card decoration
const ReviewDecoration = () => (
  <div className="flex-shrink-0 hidden md:flex items-center justify-center w-64 relative" aria-hidden="true">
    <div className="relative w-52">
      {[
        { name: "Aria K.",  role: "Product Manager",   offset: "-rotate-6 -translate-y-3", z: "z-10", color: "bg-blue-50" },
        { name: "James M.", role: "CTO, 50-200 emp.",   offset: "rotate-0",                z: "z-20", color: "bg-white" },
        { name: "Sofia R.", role: "Founder, Startup",   offset: "rotate-3 translate-y-3",  z: "z-10", color: "bg-green-50" },
      ].map((card, i) => (
        <div
          key={i}
          className={`absolute top-0 left-0 right-0 ${card.offset} ${card.z}
                      ${card.color} rounded-2xl p-4 shadow-card border border-gray-100`}
          style={{ marginTop: i * 14 }}
        >
          <div className="flex items-center gap-3 mb-2">
            <div
              className="w-9 h-9 rounded flex items-center justify-center text-white text-sm font-bold"
              style={{ backgroundColor: ["#4285F4", "#34A853", "#EA4335"][i] }}
            >
              {card.name[0]}
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-800 leading-tight">{card.name}</p>
              <p className="text-[10px] text-gray-400">{card.role}</p>
            </div>
          </div>
          <div className="flex gap-0.5 mb-1.5">
            {Array.from({ length: 5 }).map((_, s) => (
              <svg key={s} className={`w-3.5 h-3.5 fill-current ${s < 4 ? "text-yellow-400" : "text-gray-200"}`} viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            ))}
          </div>
          <p className="text-[11px] text-gray-500 leading-snug line-clamp-2">
            {["Streamlined our entire workflow.", "Best investment we made this year.", "Highly recommend to every team."][i]}
          </p>
        </div>
      ))}
      {/* Spacer */}
      <div className="h-52" />
    </div>
  </div>
);

const CTASection = () => (
  <section className="py-16 bg-gray-50" aria-label="Call to action">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">

      {/* ── Review CTA ─────────────────────────────────────────── */}
      <div
        className="relative bg-white rounded-3xl border border-gray-100 shadow-card
                   p-12 md:p-20 flex flex-col md:flex-row items-center gap-12
                   overflow-hidden" style={{ minHeight: '85vh' }}
        id="review-cta-card"
      >
        {/* Accent bar */}
        <div className="absolute left-0 top-0 bottom-0 w-1.5 rounded-l-3xl bg-blue-500" aria-hidden="true" />

        {/* Text — left */}
        <div className="flex-1 pl-6 relative z-10">
          <p className="text-xs font-bold text-google-blue uppercase tracking-widest mb-4">
            Share your experience
          </p>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight mb-6">
            Using software?{" "}
            <span className="text-google-blue">Leave a review.</span>
          </h2>
          <p className="text-gray-500 text-lg mb-4 max-w-lg leading-relaxed">
            Help thousands of buyers make the right choice for their business.
            Your honest review makes a real difference.
          </p>
          <p className="text-gray-400 text-sm mb-10 max-w-md">
            It only takes 2 minutes. No account required for basic reviews.
          </p>

          {/* Stats row */}
          <div className="flex flex-wrap gap-6 mb-10">
            {[
              { label: "Reviews written last month", value: "14,200+" },
              { label: "Average time to write", value: "2 min" },
            ].map((s) => (
              <div key={s.label}>
                <p className="text-2xl font-extrabold text-gray-900">{s.value}</p>
                <p className="text-xs text-gray-400 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          <a
            href="/write-review"
            id="review-cta-btn"
            className="btn-outline inline-flex text-base px-8 py-3.5"
          >
            <svg className="w-5 h-5 text-google-blue" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Leave a Review
          </a>
        </div>

        {/* Right decoration */}
        <div className="relative z-10 flex flex-col gap-8 items-center">
          <ReviewDecoration />
          <ReviewStats />
        </div>
      </div>

      {/* ── Vendor CTA ─────────────────────────────────────────── */}
      <div
        className="relative bg-gray-900 rounded-3xl p-12 md:p-20
                   flex flex-col md:flex-row items-center gap-12 overflow-hidden" style={{ minHeight: '85vh' }}
        id="vendor-cta-card"
      >


        {/* Text — left */}
        <div className="relative z-10 flex-1">
          <p className="text-xs font-bold text-google-yellow uppercase tracking-widest mb-4">
            For vendors
          </p>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight mb-6">
            Vendor on site?{" "}
            <br className="hidden sm:block" />
            <span className="text-google-yellow">Claim your profile.</span>
          </h2>
          <p className="text-gray-400 text-lg mb-4 max-w-lg leading-relaxed">
            Update your features, pricing, and connect with thousands of buyers
            actively evaluating software like yours.
          </p>
          <p className="text-gray-500 text-sm mb-10 max-w-md">
            Verified vendors get 3x more profile visits and priority placement in search.
          </p>

          {/* Feature bullets */}
          <ul className="space-y-3 mb-10">
            {[
              "Manage your product listing and screenshots",
              "Respond to reviews publicly",
              "Access buyer intent analytics",
              "Priority placement in category pages",
            ].map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-gray-300">
                <svg className="w-4 h-4 text-google-green flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                {item}
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-4">
            <a
              href="/claim-profile"
              id="vendor-claim-btn"
              className="btn-primary bg-white text-gray-900 hover:bg-gray-100 text-base px-8 py-3.5"
            >
              Claim your Profile
            </a>
            <a
              href="/vendor/learn-more"
              id="vendor-learn-more-btn"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded
                         border border-gray-700 text-gray-300 text-base font-semibold
                         hover:border-gray-500 hover:text-white transition-colors"
            >
              Learn more →
            </a>
          </div>
        </div>

        {/* Right: mock vendor dashboard card */}
        <div
          className="relative z-10 hidden md:block flex-shrink-0 bg-white rounded-2xl p-7 shadow-2xl w-80"
          aria-hidden="true"
        >
          <div className="flex items-center gap-3 mb-5">
            <div className="w-12 h-12 rounded-xl bg-gray-900 flex items-center justify-center">
              <span className="text-white text-lg font-bold">E</span>
            </div>
            <div>
              <p className="text-sm font-bold text-gray-800">Your Product</p>
              <p className="text-xs text-google-green font-semibold">Verified Vendor</p>
            </div>
          </div>

          <div className="space-y-3 mb-5">
            {[
              { label: "Profile views this month", value: "4,821", delta: "+18%" },
              { label: "Leads generated",          value: "139",   delta: "+32%" },
              { label: "Review score",             value: "4.7",   delta: "+0.2" },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
                <p className="text-xs text-gray-500">{row.label}</p>
                <div className="text-right">
                  <p className="text-sm font-bold text-gray-800">{row.value}</p>
                  <p className="text-[10px] text-google-green font-semibold">{row.delta}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="h-9 bg-gray-900 rounded-xl flex items-center justify-center">
            <span className="text-white text-xs font-semibold">View Full Dashboard</span>
          </div>

          {/* Google-colored corner accents */}
          <div className="absolute -top-2 -right-2 w-5 h-5 bg-google-blue rounded-sm" />
          <div className="absolute -bottom-2 -right-2 w-4 h-4 bg-google-red rounded-sm" />
          <div className="absolute -bottom-2 -left-2 w-3 h-3 bg-google-green rounded-sm" />
        </div>
      </div>

    </div>
  </section>
);

export default CTASection;
