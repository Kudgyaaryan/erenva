/**
 * App.jsx — Root application component with routing.
 */

import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Navbar        from "./components/layout/Navbar";
import Footer        from "./components/layout/Footer";
import LandingPage   from "./pages/LandingPage";
import CategoryPage  from "./pages/CategoryPage";
import ComparePage   from "./pages/ComparePage";
import SearchPage    from "./pages/SearchPage";
import ChatbotPage   from "./pages/ChatbotPage";
import ChatbotWidget from "./components/ui/ChatbotWidget";
import DevLogsPage   from "./pages/DevLogsPage";
import ImportToolPage  from "./pages/ImportToolPage";

function AppContent() {
  const location = useLocation();
  const isChatPage = location.pathname === "/chat";
  const isDevPage = location.pathname.startsWith("/dev");

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Skip to main content — accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4
                   focus:z-50 focus:px-4 focus:py-2 focus:bg-brand-500 focus:text-white
                   focus:rounded-lg focus:font-semibold"
      >
        Skip to main content
      </a>

      {!isChatPage && !isDevPage && <Navbar />}

      <div className="flex-1">
        <Routes>
          <Route path="/"                              element={<LandingPage />} />
          <Route path="/category/:slug"                element={<CategoryPage />} />
          <Route path="/search"                        element={<SearchPage />} />
          <Route path="/compare/:categorySlug"         element={<ComparePage />} />
          <Route path="/chat"                          element={<ChatbotPage />} />
          <Route path="/import"                        element={<ImportToolPage />} />
          <Route path="/dev/verification-logs"         element={<DevLogsPage />} />
        </Routes>
      </div>

      {!isChatPage && !isDevPage && <Footer />}
      {!isChatPage && !isDevPage && <ChatbotWidget />}
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
