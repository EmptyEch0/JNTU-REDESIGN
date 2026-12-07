import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  X,
  CornerDownLeft,
  Building2,
  FileText,
  Bell,
  Users,
  Globe,
  ExternalLink,
  Loader2,
  ChevronRight,
  Compass,
} from "lucide-react";
import { getAllDepartments, getAllFacultyList } from "@/functions/departments";
import { getNotices } from "@/funcs/site.server";
import { SafeImage } from "@/components/SafeImage";
import {
  buildSearchCatalog,
  filterSearchCatalog,
  navigateToSearchResult,
  type GlobalSearchItem,
  type SearchCategory,
} from "@/lib/global-search";

interface GlobalSearchModalProps {
  open: boolean;
  query: string;
  onQueryChange: (q: string) => void;
  category: SearchCategory;
  onCategoryChange: (c: SearchCategory) => void;
  onClose: () => void;
}

const CATEGORY_TABS: { id: SearchCategory; label: string; icon: any }[] = [
  { id: "all", label: "All", icon: Compass },
  { id: "page", label: "Pages", icon: Globe },
  { id: "department", label: "Departments", icon: Building2 },
  { id: "faculty", label: "Faculty", icon: Users },
  { id: "notice", label: "Notices", icon: Bell },
];

const BADGE_COLORS: Record<GlobalSearchItem["category"], string> = {
  page: "bg-sky-500/15 text-sky-300 border-sky-400/25",
  department: "bg-indigo-500/20 text-indigo-200 border-indigo-400/30",
  faculty: "bg-emerald-500/15 text-emerald-300 border-emerald-400/25",
  notice: "bg-amber-500/15 text-amber-300 border-amber-400/25",
};

export function GlobalSearchModal({
  open,
  query,
  onQueryChange,
  category,
  onCategoryChange,
  onClose,
}: GlobalSearchModalProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const { data: departments = [], isFetching: loadingDepts } = useQuery({
    queryKey: ["departments", "all"],
    queryFn: () => getAllDepartments(),
    enabled: open,
    staleTime: 5 * 60 * 1000,
  });

  const { data: faculty = [], isFetching: loadingFaculty } = useQuery({
    queryKey: ["faculty", "all"],
    queryFn: () => getAllFacultyList(),
    enabled: open,
    staleTime: 5 * 60 * 1000,
  });

  const { data: notices = [], isFetching: loadingNotices } = useQuery({
    queryKey: ["notices", "all"],
    queryFn: () => getNotices(),
    enabled: open,
    staleTime: 5 * 60 * 1000,
  });

  const isLoading = loadingDepts || loadingFaculty || loadingNotices;

  const catalog = useMemo(
    () => buildSearchCatalog({ departments, faculty, notices }),
    [departments, faculty, notices],
  );

  const { results, counts } = useMemo(
    () => filterSearchCatalog(catalog, query, category, 30),
    [catalog, query, category],
  );

  // Reset highlighted index whenever results change
  useEffect(() => {
    setActiveIndex(0);
  }, [query, category, results.length]);

  // Focus input on open
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 40);
    return () => clearTimeout(t);
  }, [open]);

  // Keep active row visible while arrowing
  useEffect(() => {
    itemRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  if (!open) return null;

  const handleSelect = (item: GlobalSearchItem) => {
    onClose();
    navigateToSearchResult(item, navigate);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (results.length > 0) setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (results.length > 0) setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === "Enter") {
      if (results[activeIndex]) {
        e.preventDefault();
        handleSelect(results[activeIndex]);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  const renderCategoryIcon = (item: GlobalSearchItem) => {
    if (item.category === "faculty") {
      return (
        <SafeImage
          src={item.photoUrl}
          fallbackName={item.title}
          alt={item.title}
          className="w-9 h-9 rounded-xl object-cover border border-white/20 shrink-0 bg-slate-800"
        />
      );
    }
    const Icon =
      item.category === "department"
        ? Building2
        : item.category === "notice"
          ? Bell
          : FileText;
    return (
      <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0 text-cyan-300">
        <Icon className="w-4 h-4" />
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-slate-950/75 backdrop-blur-md flex items-start justify-center pt-12 sm:pt-20 px-3 sm:px-4 pointer-events-auto animate-[fade-in_0.15s_ease-out]"
      role="dialog"
      aria-modal="true"
      aria-label="Search JNTU-GV website"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-2xl rounded-3xl border border-white/20 shadow-[0_24px_70px_rgba(0,0,0,0.65)] overflow-hidden text-white"
        style={{
          background: "rgba(11, 24, 46, 0.96)",
          backdropFilter: "blur(28px) saturate(160%)",
        }}
        onKeyDown={handleKeyDown}
      >
        {/* Top Search Input Row */}
        <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-white/10">
          <Search className="w-5 h-5 text-cyan-300 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search pages, departments, faculty names, circulars, notices..."
            className="flex-1 bg-transparent text-sm sm:text-base text-white placeholder:text-white/45 outline-none"
            autoComplete="off"
            spellCheck={false}
          />
          {isLoading && <Loader2 className="w-4 h-4 text-cyan-300 animate-spin shrink-0" />}
          {query && (
            <button
              type="button"
              onClick={() => {
                onQueryChange("");
                inputRef.current?.focus();
              }}
              className="p-1.5 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold text-white/75 hover:text-white transition-colors cursor-pointer"
          >
            Esc
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 px-4 sm:px-5 py-2.5 border-b border-white/10 overflow-x-auto no-scrollbar bg-white/[0.02]">
          {CATEGORY_TABS.map((tab) => {
            const TabIcon = tab.icon;
            const active = category === tab.id;
            const count = counts[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onCategoryChange(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                  active
                    ? "bg-cyan-500/20 text-cyan-200 border-cyan-400/40 shadow-xs"
                    : "bg-white/[0.04] text-white/65 border-white/10 hover:text-white hover:bg-white/10"
                }`}
              >
                <TabIcon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    active ? "bg-cyan-400/25 text-cyan-100" : "bg-white/10 text-white/55"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Results List */}
        <div className="max-h-[58vh] overflow-y-auto p-2.5 sm:p-3 space-y-1">
          {!query.trim() && (
            <div className="px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-white/45">
              Quick Access &amp; Popular Destinations
            </div>
          )}

          {results.length === 0 ? (
            <div className="py-10 px-4 text-center space-y-2">
              <Search className="w-8 h-8 text-white/25 mx-auto" />
              <p className="text-sm font-semibold text-white/85">
                No matches found for &ldquo;{query.trim()}&rdquo;
              </p>
              <p className="text-xs text-white/50 max-w-sm mx-auto">
                Try searching with another keyword, switching to the &ldquo;All&rdquo; tab, or browsing the{" "}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate({ to: "/sitemap" });
                  }}
                  className="text-cyan-300 underline hover:text-cyan-200 cursor-pointer"
                >
                  full site directory
                </button>
                .
              </p>
            </div>
          ) : (
            results.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleSelect(item)}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-2xl text-left transition-all cursor-pointer border ${
                    isActive
                      ? "bg-white/14 border-cyan-400/40 shadow-sm"
                      : "bg-transparent border-transparent hover:bg-white/[0.06]"
                  }`}
                >
                  {renderCategoryIcon(item)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs sm:text-sm font-semibold text-white truncate">
                        {item.title}
                      </span>
                      {item.badge && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border shrink-0 ${
                            BADGE_COLORS[item.category]
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-white/60 truncate mt-0.5">{item.subtitle}</div>
                  </div>
                  <div className="shrink-0 text-white/45">
                    {item.isExternal ? (
                      <ExternalLink className="w-3.5 h-3.5 text-cyan-300" />
                    ) : isActive ? (
                      <CornerDownLeft className="w-3.5 h-3.5 text-cyan-300" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Bar */}
        <div className="px-4 sm:px-5 py-2.5 border-t border-white/10 bg-black/25 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/50">
          <div className="hidden sm:flex items-center gap-3">
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-white/75 font-mono text-[10px]">↑↓</kbd> navigate
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-white/75 font-mono text-[10px]">↵</kbd> select
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-white/75 font-mono text-[10px]">esc</kbd> close
            </span>
          </div>
          <div className="flex items-center gap-3 ml-auto">
            {query.trim() && counts.notice > 0 && (
              <button
                type="button"
                onClick={() => {
                  const q = query.trim();
                  onClose();
                  navigate({ to: "/notices", search: { q } as any });
                }}
                className="text-amber-300 hover:text-amber-200 font-semibold cursor-pointer transition-colors"
              >
                View matching notices →
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate({ to: "/sitemap" });
              }}
              className="text-cyan-300 hover:text-cyan-200 font-semibold cursor-pointer transition-colors"
            >
              Sitemap →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
