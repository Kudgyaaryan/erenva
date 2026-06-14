/**
 * components/layout/Footer.jsx
 *
 * Full-width footer with:
 *   Brand column  — large logo + tagline
 *   Company links — About, Team, Career, News, Contact
 *   Buyer links   — Join, Sign In, Blogs
 *   Vendor links  — Claim Profile, Login, Partner API
 */

const FooterLogo = () => (
  <div className="flex items-center gap-2">
    <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7">
      <rect x="0"  y="0"  width="14" height="14" rx="3" fill="#4285F4" />
      <rect x="18" y="0"  width="14" height="14" rx="3" fill="#EA4335" />
      <rect x="0"  y="18" width="14" height="14" rx="3" fill="#34A853" />
      <rect x="18" y="18" width="14" height="14" rx="3" fill="#FBBC04" />
    </svg>
    <span className="font-bold text-2xl tracking-tight text-white">erevna</span>
  </div>
);

const FooterLink = ({ href, children, id }) => (
  <a
    href={href}
    id={id}
    className="text-gray-400 hover:text-white transition-colors duration-150 text-sm"
  >
    {children}
  </a>
);

const FooterColumn = ({ title, links }) => (
  <div>
    <h4 className="text-white font-semibold text-sm mb-4 uppercase tracking-wider">
      {title}
    </h4>
    <ul className="space-y-3">
      {links.map(({ label, href, id }) => (
        <li key={label}>
          <FooterLink href={href} id={id}>{label}</FooterLink>
        </li>
      ))}
    </ul>
  </div>
);

const COLUMNS = [
  {
    title: "Company",
    links: [
      { label: "About Us",  href: "/about",   id: "footer-about" },
      { label: "Team",      href: "/team",    id: "footer-team" },
      { label: "Career",    href: "/careers", id: "footer-career" },
      { label: "News",      href: "/news",    id: "footer-news" },
      { label: "Contact",   href: "/contact", id: "footer-contact" },
    ],
  },
  {
    title: "Buyer",
    links: [
      { label: "Join",      href: "/join",    id: "footer-join" },
      { label: "Sign In",   href: "/login",   id: "footer-signin" },
      { label: "Blogs",     href: "/blogs",   id: "footer-blogs" },
    ],
  },
  {
    title: "Vendor",
    links: [
      { label: "Claim Profile", href: "/claim",      id: "footer-claim" },
      { label: "Login",         href: "/vendor/login", id: "footer-vendor-login" },
      { label: "Partner API",   href: "/api-docs",   id: "footer-api-docs" },
    ],
  },
];

const Footer = () => (
  <footer className="bg-gray-900 pt-16 pb-8" role="contentinfo">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Main grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
        {/* Brand column */}
        <div className="lg:col-span-1">
          <FooterLogo />
          <p className="mt-4 text-gray-400 text-sm leading-relaxed max-w-xs">
            The most trusted software comparison platform. Find, compare, and
            choose the right tools for your business.
          </p>
          {/* Accent dots */}
          <div className="flex gap-2 mt-6">
            {["#4285F4", "#EA4335", "#34A853", "#FBBC04"].map((c) => (
              <span
                key={c}
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        {/* Link columns */}
        {COLUMNS.map((col) => (
          <FooterColumn key={col.title} title={col.title} links={col.links} />
        ))}
      </div>

      {/* Divider + bottom bar */}
      <div className="border-t border-gray-800 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-gray-500 text-xs">
          © {new Date().getFullYear()} Erevna. All rights reserved.
        </p>
        <div className="flex items-center gap-6">
          <a href="/privacy" className="text-gray-500 hover:text-gray-300 text-xs transition-colors" id="footer-privacy">
            Privacy Policy
          </a>
          <a href="/terms" className="text-gray-500 hover:text-gray-300 text-xs transition-colors" id="footer-terms">
            Terms of Service
          </a>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
