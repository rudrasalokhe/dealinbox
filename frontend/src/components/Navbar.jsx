import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Search, Sparkles, Menu, ExternalLink, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { AiBriefAnalyzerModal } from "./AiBriefAnalyzerModal";
const titles = {
  dashboard: "Workspace overview",
  enquiries: "Deal inbox",
  heatmap: "Priority radar",
  analytics: "Earnings & insights",
  positioning: "Creator positioning",
  settings: "Profile & settings",
  upgrade: "Your membership",
};
export const Navbar = ({ onMenu }) => {
  const { user } = useAuth();
  const location = useLocation();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [analyzer, setAnalyzer] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, {
          credentials: "include",
          signal: controller.signal,
        });
        const data = await res.json();
        setResults(data.results || []);
      } catch {
        if (!controller.signal.aborted) setResults([]);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);
  return (
    <>
      <header className="studio-topbar">
        <div className="topbar-context">
          <button
            className="mobile-menu icon-button"
            onClick={onMenu}
            aria-label="Open navigation"
          >
            <Menu size={22} />
          </button>
          <span>My studio</span>
          <span className="breadcrumb-divider">/</span>
          <strong>
            {titles[location.pathname.split("/")[1]] || "Deal details"}
          </strong>
        </div>
        <div className="topbar-actions">
          <div className="studio-search">
            <Search size={17} />
            <input
              aria-label="Search deals and brands"
              placeholder="Search your deals..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button onClick={() => setQuery("")} aria-label="Clear search">
                <X size={15} />
              </button>
            )}
            {results.length > 0 && (
              <div className="search-results">
                {results.map((item) => (
                  <Link
                    to={`/enquiries/${item.id}`}
                    key={item.id}
                    onClick={() => setQuery("")}
                  >
                    <strong>{item.brand}</strong>
                    <small>{item.status}</small>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <button
            className="button button-ai"
            onClick={() => setAnalyzer(true)}
          >
            <Sparkles size={16} />
            <span>Analyze a brief</span>
          </button>
          <Link
            to="/settings"
            className="topbar-avatar"
            aria-label="Your profile"
          >
            {(user?.name || "C")[0]}
          </Link>
        </div>
      </header>
      <AiBriefAnalyzerModal
        isOpen={analyzer}
        onClose={() => setAnalyzer(false)}
      />
    </>
  );
};
