/**
 * pages/LandingPage.jsx
 *
 * Composes all homepage sections in order:
 *   HeroSection → PopularCategories → Review CTA → Vendor CTA
 */

import HeroSection        from "../components/home/HeroSection";
import PopularCategories  from "../components/home/PopularCategories";
import CTASection         from "../components/home/CTASection";

const LandingPage = () => {
  return (
    <main id="main-content" role="main">
      {/* ① Hero */}
      <HeroSection />

      {/* ② Most Popular Categories */}
      <PopularCategories />

      {/* ③ Review & Vendor CTAs */}
      <CTASection />
    </main>
  );
};

export default LandingPage;
