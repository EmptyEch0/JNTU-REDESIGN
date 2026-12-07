import { SEARCH_INDEX } from "@/lib/site";
import { STATIC_DEPARTMENTS } from "@/lib/departments";
import { formatCleanDesignation } from "@/data/department-faculty-data";
import { getStaticFacultyDirectoryEntries, normalizeFacultySearchName } from "@/lib/faculty-directory";
import { getAssetUrl } from "@/lib/assets";

export type SearchCategory = "all" | "page" | "department" | "faculty" | "notice";

export interface GlobalSearchItem {
  id: string;
  category: Exclude<SearchCategory, "all">;
  title: string;
  subtitle: string;
  to: string;
  isExternal?: boolean;
  badge?: string;
  keywords?: string;
  photoUrl?: string | null;
}

export const OPEN_GLOBAL_SEARCH_EVENT = "jntugv:open-search";

/** Dispatches a global event to open the site-wide search modal with an optional initial query. */
export function openGlobalSearch(initialQuery = "", category: SearchCategory = "all") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(OPEN_GLOBAL_SEARCH_EVENT, {
      detail: { query: initialQuery, category },
    }),
  );
}

/** Navigates to a search result cleanly, opening external/PDF links in a new tab and preserving query params. */
export function navigateToSearchResult(
  item: Pick<GlobalSearchItem, "to" | "isExternal">,
  navigate: (opts: { to: any; search?: any }) => void,
) {
  const target = item.to;
  if (!target) return;

  if (
    item.isExternal ||
    target.startsWith("http://") ||
    target.startsWith("https://") ||
    target.startsWith("//") ||
    target.toLowerCase().endsWith(".pdf")
  ) {
    window.open(target, "_blank", "noopener,noreferrer");
    return;
  }

  const [pathname, qs] = target.split("?");
  if (qs) {
    const search = Object.fromEntries(new URLSearchParams(qs).entries());
    navigate({ to: pathname, search });
  } else {
    navigate({ to: pathname });
  }
}

export function buildSearchCatalog({
  departments = [],
  faculty = [],
  notices = [],
}: {
  departments?: any[];
  faculty?: any[];
  notices?: any[];
}): GlobalSearchItem[] {
  const items: GlobalSearchItem[] = [];
  const seenPageRoutes = new Set<string>();

  // 1. Departments (merge live DB records with static fallback)
  const deptMap = new Map<string, any>();
  for (const d of STATIC_DEPARTMENTS) {
    deptMap.set(d.slug.toLowerCase(), d);
  }
  for (const d of departments || []) {
    if (d?.slug) {
      const slug = String(d.slug).toLowerCase();
      const prev = deptMap.get(slug) || {};
      deptMap.set(slug, { ...prev, ...d, slug });
    }
  }
  for (const [slug, d] of deptMap.entries()) {
    items.push({
      id: `dept-${slug}`,
      category: "department",
      title: d.name || slug.toUpperCase(),
      subtitle: d.hod ? `HOD: ${d.hod} • ${d.description || "Academic Department"}` : d.description || "Academic Department",
      to: `/departments/${slug}`,
      badge: slug.toUpperCase(),
      keywords: `${slug} department ${d.hod || ""} ${d.description || ""}`,
    });
  }

  // 2. Pages & Quick Links (exclude generic department root entries already listed as rich Department cards)
  for (const entry of SEARCH_INDEX) {
    const normalizedTo = entry.to.trim();
    if (seenPageRoutes.has(normalizedTo)) continue;
    if (normalizedTo.startsWith("/departments/") && deptMap.has(normalizedTo.replace("/departments/", "").toLowerCase())) {
      continue;
    }
    seenPageRoutes.add(normalizedTo);
    const isExternal =
      normalizedTo.startsWith("http://") ||
      normalizedTo.startsWith("https://") ||
      normalizedTo.startsWith("//");
    items.push({
      id: `page-${normalizedTo}`,
      category: "page",
      title: entry.label,
      subtitle: `${entry.group} • ${isExternal ? "External Portal" : normalizedTo}`,
      to: normalizedTo,
      isExternal,
      badge: entry.group,
      keywords: `${entry.group} ${entry.keywords || ""} ${normalizedTo}`,
    });
  }

  // 3. Faculty (prioritize live DB rows, supplement with static directory entries)
  const seenFaculty = new Set<string>();
  for (const f of faculty || []) {
    if (!f?.name) continue;
    const deptSlug = (f.department_slug || "").toLowerCase();
    const norm = `${deptSlug}:${normalizeFacultySearchName(f.name)}`;
    if (seenFaculty.has(norm)) continue;
    seenFaculty.add(norm);

    const cleanRole = formatCleanDesignation(f.designation || "");
    const deptLabel = f.department_name || (deptSlug ? deptSlug.toUpperCase() : "Faculty");
    const targetRoute = deptSlug && f.id ? `/departments/${deptSlug}/faculty/${f.id}` : "/academics/faculty";

    items.push({
      id: `faculty-db-${f.id || norm}`,
      category: "faculty",
      title: f.name,
      subtitle: `${cleanRole} • ${deptLabel}`,
      to: targetRoute,
      badge: deptSlug ? deptSlug.toUpperCase() : "FACULTY",
      keywords: `${f.designation || ""} ${deptLabel} ${deptSlug} ${f.qualification || ""} ${f.specialization || ""} ${f.email || ""}`,
      photoUrl: f.photo_url || null,
    });
  }

  for (const f of getStaticFacultyDirectoryEntries()) {
    const deptSlug = (f.deptSlug || "").toLowerCase();
    const norm = `${deptSlug}:${normalizeFacultySearchName(f.name)}`;
    if (seenFaculty.has(norm)) continue;
    seenFaculty.add(norm);

    const cleanRole = formatCleanDesignation(f.designation || "");
    const deptMeta = deptMap.get(deptSlug);
    const deptLabel = deptMeta?.name || deptSlug.toUpperCase();

    items.push({
      id: `faculty-static-${deptSlug}-${f.facultyId}`,
      category: "faculty",
      title: f.name,
      subtitle: `${cleanRole} • ${deptLabel}`,
      to: `/departments/${deptSlug}/faculty/${f.facultyId}`,
      badge: deptSlug.toUpperCase(),
      keywords: `${f.designation || ""} ${deptLabel} ${deptSlug}`,
      photoUrl: f.photo_url || null,
    });
  }

  // 4. Notices & Circulars
  for (const n of notices || []) {
    if (!n?.title) continue;
    const rawUrl = String(n.url || n.link || "").trim();
    let to = `/notices?q=${encodeURIComponent(n.title)}`;
    let isExternal = false;

    if (rawUrl && rawUrl !== "#") {
      const resolved = rawUrl.startsWith("http") ? rawUrl : getAssetUrl(rawUrl);
      to = resolved;
      isExternal = resolved.startsWith("http") || resolved.toLowerCase().endsWith(".pdf");
    }

    items.push({
      id: `notice-${n.id || n.title}`,
      category: "notice",
      title: n.title,
      subtitle: `${n.tag || "Circular"} • ${n.date || "Recent"}`,
      to,
      isExternal,
      badge: n.tag || "Notice",
      keywords: `${n.tag || ""} ${n.date || ""} circular announcement notification`,
    });
  }

  return items;
}

const CATEGORY_ORDER: Record<GlobalSearchItem["category"], number> = {
  department: 1,
  page: 2,
  faculty: 3,
  notice: 4,
};

export interface FilteredSearchOutput {
  results: GlobalSearchItem[];
  counts: Record<SearchCategory, number>;
  totalMatches: number;
}

export function filterSearchCatalog(
  catalog: GlobalSearchItem[],
  query: string,
  category: SearchCategory = "all",
  limit = 24,
): FilteredSearchOutput {
  const q = query.trim().toLowerCase();
  const tokens = q.split(/\s+/).filter(Boolean);
  const compactQ = q.replace(/[^a-z0-9]/g, "");

  const counts: Record<SearchCategory, number> = {
    all: 0,
    page: 0,
    department: 0,
    faculty: 0,
    notice: 0,
  };

  if (tokens.length === 0) {
    const defaults = catalog.filter((item) => {
      if (item.category === "page") return true;
      if (item.category === "department") return true;
      if (item.category === "notice") return true;
      return category === "faculty";
    });
    for (const item of catalog) {
      counts[item.category]++;
      counts.all++;
    }
    const filtered = category === "all"
      ? [
          ...defaults.filter((i) => i.category === "page").slice(0, 4),
          ...defaults.filter((i) => i.category === "department").slice(0, 4),
          ...defaults.filter((i) => i.category === "notice").slice(0, 4),
        ]
      : catalog.filter((i) => i.category === category).slice(0, limit);

    return {
      results: filtered,
      counts,
      totalMatches: filtered.length,
    };
  }

  const scored: { item: GlobalSearchItem; score: number }[] = [];

  for (const item of catalog) {
    const titleLower = item.title.toLowerCase();
    const subtitleLower = item.subtitle.toLowerCase();
    const badgeLower = (item.badge || "").toLowerCase();
    const keywordsLower = (item.keywords || "").toLowerCase();
    const haystack = `${titleLower} ${subtitleLower} ${badgeLower} ${keywordsLower}`;

    const allTokensMatch = tokens.every((t) => haystack.includes(t));
    const compactTitleMatch =
      compactQ.length >= 3 && titleLower.replace(/[^a-z0-9]/g, "").includes(compactQ);

    if (!allTokensMatch && !compactTitleMatch) continue;

    let score = 0;
    if (titleLower === q) score += 120;
    else if (titleLower.startsWith(q)) score += 75;
    else if (titleLower.includes(q)) score += 50;
    else if (compactTitleMatch) score += 45;

    if (badgeLower === q) score += 40;
    else if (subtitleLower.includes(q)) score += 20;
    else if (keywordsLower.includes(q)) score += 15;

    // Small bonus for matching multiple tokens directly in title
    for (const t of tokens) {
      if (titleLower.includes(t)) score += 8;
    }

    counts[item.category]++;
    counts.all++;

    if (category === "all" || item.category === category) {
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return CATEGORY_ORDER[a.item.category] - CATEGORY_ORDER[b.item.category];
  });

  return {
    results: scored.slice(0, limit).map((s) => s.item),
    counts,
    totalMatches: scored.length,
  };
}
