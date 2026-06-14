/**
 * components/home/PopularCategories.jsx
 *
 * "Most Popular Categories" section.
 * Layout: left sidebar with selectable category list + right panel
 * showing a 3-column grid of top tools in that category.
 *
 * Inspired by G2-style layout but implemented as an interactive
 * tab-driven panel with smooth transitions — no direct copy.
 */

import { useState } from "react";

const CATEGORIES = [
  {
    id: 1,
    name: "Project Management",
    slug: "project-management",
    color: "#4285F4",
    tools: [
      { name: "Jira",       reviews: 7817,  rating: 4.5, logo: "https://logo.clearbit.com/atlassian.com" },
      { name: "Asana",      reviews: 13641, rating: 4.5, logo: "https://logo.clearbit.com/asana.com" },
      { name: "ClickUp",    reviews: 12423, rating: 4.7, logo: "https://logo.clearbit.com/clickup.com" },
      { name: "Monday",     reviews: 15379, rating: 4.6, logo: "https://logo.clearbit.com/monday.com" },
      { name: "Notion",     reviews: 11895, rating: 4.7, logo: "https://logo.clearbit.com/notion.so" },
      { name: "Smartsheet", reviews: 22097, rating: 4.4, logo: "https://logo.clearbit.com/smartsheet.com" },
    ],
  },
  {
    id: 2,
    name: "CRM",
    slug: "crm",
    color: "#34A853",
    tools: [
      { name: "Salesforce",   reviews: 18432, rating: 4.4, logo: "https://logo.clearbit.com/salesforce.com" },
      { name: "HubSpot",      reviews: 11203, rating: 4.5, logo: "https://logo.clearbit.com/hubspot.com" },
      { name: "Pipedrive",    reviews: 8201,  rating: 4.5, logo: "https://logo.clearbit.com/pipedrive.com" },
      { name: "Zoho CRM",     reviews: 6532,  rating: 4.3, logo: "https://logo.clearbit.com/zoho.com" },
      { name: "Freshsales",   reviews: 4021,  rating: 4.4, logo: "https://logo.clearbit.com/freshworks.com" },
      { name: "Keap",         reviews: 1834,  rating: 4.1, logo: "https://logo.clearbit.com/keap.com" },
    ],
  },
  {
    id: 3,
    name: "Marketing Automation",
    slug: "marketing-automation",
    color: "#FBBC04",
    tools: [
      { name: "Mailchimp",    reviews: 14502, rating: 4.3, logo: "https://logo.clearbit.com/mailchimp.com" },
      { name: "ActiveCampaign", reviews: 9210, rating: 4.5, logo: "https://logo.clearbit.com/activecampaign.com" },
      { name: "Klaviyo",      reviews: 5103,  rating: 4.6, logo: "https://logo.clearbit.com/klaviyo.com" },
      { name: "HubSpot",      reviews: 11203, rating: 4.5, logo: "https://logo.clearbit.com/hubspot.com" },
      { name: "Brevo",        reviews: 3892,  rating: 4.4, logo: "https://logo.clearbit.com/brevo.com" },
      { name: "Pardot",       reviews: 2761,  rating: 4.1, logo: "https://logo.clearbit.com/salesforce.com" },
    ],
  },
  {
    id: 4,
    name: "HR Software",
    slug: "hr-software",
    color: "#EA4335",
    tools: [
      { name: "BambooHR",  reviews: 3209,  rating: 4.4, logo: "https://logo.clearbit.com/bamboohr.com" },
      { name: "Workday",   reviews: 4812,  rating: 4.1, logo: "https://logo.clearbit.com/workday.com" },
      { name: "Gusto",     reviews: 5612,  rating: 4.6, logo: "https://logo.clearbit.com/gusto.com" },
      { name: "Rippling",  reviews: 3018,  rating: 4.8, logo: "https://logo.clearbit.com/rippling.com" },
      { name: "Lattice",   reviews: 2304,  rating: 4.5, logo: "https://logo.clearbit.com/lattice.com" },
      { name: "15Five",    reviews: 1821,  rating: 4.6, logo: "https://logo.clearbit.com/15five.com" },
    ],
  },
  {
    id: 5,
    name: "Analytics",
    slug: "analytics",
    color: "#00BCD4",
    tools: [
      { name: "Mixpanel",       reviews: 7621,  rating: 4.4, logo: "https://logo.clearbit.com/mixpanel.com" },
      { name: "Amplitude",      reviews: 5203,  rating: 4.5, logo: "https://logo.clearbit.com/amplitude.com" },
      { name: "Google Analytics", reviews: 18203, rating: 4.5, logo: "https://logo.clearbit.com/google.com" },
      { name: "Heap",           reviews: 2891,  rating: 4.4, logo: "https://logo.clearbit.com/heap.io" },
      { name: "Tableau",        reviews: 11023, rating: 4.4, logo: "https://logo.clearbit.com/tableau.com" },
      { name: "Looker",         reviews: 3492,  rating: 4.4, logo: "https://logo.clearbit.com/looker.com" },
    ],
  },
  {
    id: 6,
    name: "Communication",
    slug: "communication",
    color: "#9C27B0",
    tools: [
      { name: "Slack",       reviews: 32104, rating: 4.5, logo: "https://logo.clearbit.com/slack.com" },
      { name: "Zoom",        reviews: 54872, rating: 4.6, logo: "https://logo.clearbit.com/zoom.us" },
      { name: "Teams",       reviews: 21043, rating: 4.3, logo: "https://logo.clearbit.com/microsoft.com" },
      { name: "Loom",        reviews: 5891,  rating: 4.7, logo: "https://logo.clearbit.com/loom.com" },
      { name: "Discord",     reviews: 8201,  rating: 4.6, logo: "https://logo.clearbit.com/discord.com" },
      { name: "Webex",       reviews: 7023,  rating: 4.2, logo: "https://logo.clearbit.com/webex.com" },
    ],
  },
  {
    id: 7,
    name: "Design Tools",
    slug: "design-tools",
    color: "#FF5722",
    tools: [
      { name: "Figma",    reviews: 21503, rating: 4.8, logo: "https://logo.clearbit.com/figma.com" },
      { name: "Canva",    reviews: 9821,  rating: 4.7, logo: "https://logo.clearbit.com/canva.com" },
      { name: "Sketch",   reviews: 5012,  rating: 4.4, logo: "https://logo.clearbit.com/sketch.com" },
      { name: "Adobe XD", reviews: 6321,  rating: 4.2, logo: "https://logo.clearbit.com/adobe.com" },
      { name: "Framer",   reviews: 2103,  rating: 4.7, logo: "https://logo.clearbit.com/framer.com" },
      { name: "InVision", reviews: 3812,  rating: 4.1, logo: "https://logo.clearbit.com/invisionapp.com" },
    ],
  },
  {
    id: 8,
    name: "DevOps",
    slug: "devops",
    color: "#607D8B",
    tools: [
      { name: "GitHub Actions", reviews: 8201,  rating: 4.7, logo: "https://logo.clearbit.com/github.com" },
      { name: "Jenkins",        reviews: 12032, rating: 4.2, logo: "https://logo.clearbit.com/jenkins.io" },
      { name: "GitLab",         reviews: 7821,  rating: 4.5, logo: "https://logo.clearbit.com/gitlab.com" },
      { name: "Docker",         reviews: 9031,  rating: 4.7, logo: "https://logo.clearbit.com/docker.com" },
      { name: "CircleCI",       reviews: 3821,  rating: 4.4, logo: "https://logo.clearbit.com/circleci.com" },
      { name: "Terraform",      reviews: 2901,  rating: 4.5, logo: "https://logo.clearbit.com/hashicorp.com" },
    ],
  },
];

const StarRating = ({ rating }) => {
  const full = Math.floor(rating);
  const half = rating - full >= 0.3;
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => {
        if (i < full)
          return (
            <svg key={i} className="w-3 h-3 text-yellow-400 fill-current" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          );
        if (i === full && half)
          return (
            <svg key={i} className="w-3 h-3 text-yellow-400 fill-current" viewBox="0 0 20 20">
              <defs>
                <linearGradient id={`half-${i}`}>
                  <stop offset="50%" stopColor="currentColor" />
                  <stop offset="50%" stopColor="#e5e7eb" />
                </linearGradient>
              </defs>
              <path fill={`url(#half-${i})`} d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          );
        return (
          <svg key={i} className="w-3 h-3 text-gray-200 fill-current" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        );
      })}
    </div>
  );
};

const ToolCard = ({ tool, accentColor }) => (
  <a
    href={`/tool/${tool.name.toLowerCase().replace(/ /g, "-")}`}
    className="pop-cat-tool-card group"
  >
    {/* Logo */}
    <div className="pop-cat-tool-logo">
      <img
        src={tool.logo}
        alt={tool.name}
        className="w-10 h-10 object-contain"
        onError={(e) => {
          e.target.style.display = "none";
          e.target.nextSibling.style.display = "flex";
        }}
      />
      {/* Fallback initial */}
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center text-white text-sm font-bold hidden"
        style={{ backgroundColor: accentColor }}
      >
        {tool.name[0]}
      </div>
    </div>

    {/* Info */}
    <div className="mt-3">
      <p className="text-xs font-semibold text-gray-800 group-hover:text-brand-600 transition-colors line-clamp-1">
        {tool.name}
      </p>
      <StarRating rating={tool.rating} />
      <p className="text-[10px] text-gray-400 mt-0.5">({tool.reviews.toLocaleString()})</p>
    </div>
  </a>
);

const PopularCategories = () => {
  const [activeId, setActiveId] = useState(1);
  const active = CATEGORIES.find((c) => c.id === activeId);

  return (
    <section className="py-20 bg-white" aria-labelledby="pop-cat-heading">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="mb-10">
          <p className="section-subtitle mb-1">Browse by category</p>
          <h2 id="pop-cat-heading" className="text-3xl md:text-4xl font-bold text-gray-900">
            Most Popular Categories
          </h2>
        </div>

        <div className="flex gap-8 min-h-[480px]">
          {/* ── Left: category list ───────────────────────────── */}
          <aside className="w-56 flex-shrink-0">
            <nav aria-label="Software categories">
              <ul className="space-y-1" role="list">
                {CATEGORIES.map((cat) => {
                  const isActive = cat.id === activeId;
                  return (
                    <li key={cat.id}>
                      <button
                        id={`pop-cat-tab-${cat.slug}`}
                        onClick={() => setActiveId(cat.id)}
                        aria-pressed={isActive}
                        className="pop-cat-tab"
                        style={isActive ? { borderColor: cat.color, color: cat.color } : {}}
                      >
                        {/* Active indicator bar */}
                        {isActive && (
                          <span
                            className="absolute left-0 top-0 bottom-0 w-0.5 rounded-r"
                            style={{ backgroundColor: cat.color }}
                          />
                        )}
                        {cat.name}
                        {isActive && (
                          <svg className="w-3.5 h-3.5 ml-auto flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                          </svg>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </aside>

          {/* ── Right: tool grid ──────────────────────────────── */}
          <div className="flex-1">
            {/* Header row */}
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold text-gray-700">
                Top {active.name} Software
              </h3>
              <a
                href={`/category/${active.slug}`}
                id={`pop-cat-see-all-${active.slug}`}
                className="text-sm font-semibold hover:underline transition-colors"
                style={{ color: active.color }}
              >
                See all {active.name} software →
              </a>
            </div>

            {/* 3-col grid */}
            <div className="pop-cat-grid">
              {active.tools.map((tool) => (
                <ToolCard key={tool.name} tool={tool} accentColor={active.color} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PopularCategories;
