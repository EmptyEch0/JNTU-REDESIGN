import { useState, useMemo, useRef, useEffect } from "react";
import { useLocation, useNavigate, Link } from "@tanstack/react-router";
import { ChevronRight, Search, Bell, Menu, X } from "lucide-react";
import { motion } from "framer-motion";
import { ACADEMICS_SUBNAV, SEARCH_INDEX } from "@/lib/site";
import { navigateToSearchResult, openGlobalSearch } from "@/lib/global-search";

export function AcademicsHeader() {
  const location = useLocation();
  const navigate = useNavigate();
  const pathnames = location.pathname.split("/").filter((x) => x);
  const [query, setQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const academicResources = useMemo(() => {
    const byRoute = new Map<string, { label: string; to: string; keywords: string }>();
    for (const item of ACADEMICS_SUBNAV) {
      byRoute.set(item.to, { label: item.label, to: item.to, keywords: "" });
    }
    for (const item of SEARCH_INDEX) {
      if (item.group === "Academics" || item.to.startsWith("/academics")) {
        const prev = byRoute.get(item.to);
        byRoute.set(item.to, {
          label: item.label || prev?.label || item.to,
          to: item.to,
          keywords: `${prev?.keywords || ""} ${item.keywords || ""}`.trim(),
        });
      }
    }
    return Array.from(byRoute.values());
  }, []);

  const filteredResources = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return academicResources.slice(0, 6);
    return academicResources
      .filter(
        (r) =>
          r.label.toLowerCase().includes(q) ||
          r.keywords.toLowerCase().includes(q) ||
          r.to.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [academicResources, query]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [dropdownOpen]);

  const formatBreadcrumb = (str: string) => {
    return str.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (filteredResources.length > 0 && query.trim()) {
      setDropdownOpen(false);
      navigateToSearchResult({ to: filteredResources[0].to }, navigate);
      return;
    }
    setDropdownOpen(false);
    openGlobalSearch(query.trim());
  };

  return (
    <header className="h-20 bg-white/80 dark:bg-[#0F172A]/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-4 md:px-8 sticky top-0 z-30">
      <div className="flex items-center gap-4">
        {/* Mobile Menu Button - can wire up state later if needed for a drawer */}
        <button className="md:hidden p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
          <Menu className="w-6 h-6" />
        </button>

        <div className="hidden sm:flex items-center gap-2 text-sm font-medium">
          <Link to="/" className="text-slate-500 hover:text-blue-600 transition-colors">
            Home
          </Link>
          {pathnames.length > 0 && (
            <ChevronRight className="w-4 h-4 text-slate-400" />
          )}
          {pathnames.map((value, index) => {
            const isLast = index === pathnames.length - 1;
            const to = `/${pathnames.slice(0, index + 1).join("/")}`;

            return (
              <div key={to} className="flex items-center gap-2">
                {isLast ? (
                  <motion.span 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="text-slate-900 dark:text-white font-semibold"
                  >
                    {formatBreadcrumb(value)}
                  </motion.span>
                ) : (
                  <>
                    <Link to={to} className="text-slate-500 hover:text-blue-600 transition-colors">
                      {formatBreadcrumb(value)}
                    </Link>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div ref={searchBoxRef} className="relative hidden md:block">
          <form onSubmit={handleSubmit}>
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={query}
              onFocus={() => setDropdownOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setDropdownOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") setDropdownOpen(false);
              }}
              placeholder="Search academic resources..."
              className="w-64 pl-10 pr-8 py-2 bg-slate-100 dark:bg-slate-800/50 border-none rounded-full text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500/50 outline-none transition-all placeholder:text-slate-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          {dropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden z-50">
              <div className="p-1.5 space-y-0.5 max-h-72 overflow-y-auto">
                {filteredResources.length > 0 ? (
                  filteredResources.map((res) => (
                    <button
                      key={res.to}
                      type="button"
                      onClick={() => {
                        setDropdownOpen(false);
                        navigateToSearchResult({ to: res.to }, navigate);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {res.label}
                      </span>
                      <span className="text-[10px] text-slate-400 shrink-0">{res.to}</span>
                    </button>
                  ))
                ) : (
                  <div className="px-3 py-3 text-xs text-slate-500 text-center">
                    No matching academic resource.
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setDropdownOpen(false);
                  openGlobalSearch(query.trim());
                }}
                className="w-full px-3 py-2 text-[11px] font-semibold text-blue-600 dark:text-blue-400 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-between cursor-pointer"
              >
                <span>Search entire website &amp; faculty</span>
                <span>⌘K →</span>
              </button>
            </div>
          )}
        </div>
        <Link
          to="/notices"
          aria-label="Official Notices"
          className="relative p-2.5 bg-slate-100 dark:bg-slate-800/50 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute top-2 right-2.5 w-2 h-2 bg-blue-600 rounded-full border-2 border-white dark:border-slate-900"></span>
        </Link>
      </div>
    </header>
  );
}
