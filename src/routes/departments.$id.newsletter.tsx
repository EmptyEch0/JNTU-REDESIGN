import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, Download, ExternalLink, X } from "lucide-react";

export const Route = createFileRoute("/departments/$id/newsletter")({
  component: NewsletterPage,
});

type Issue = {
  title: string;
  tagline: string;
  volume: string;
  theme: string;
  released: string;
  pdf: string;
  cover: string;
  /** Folder of page-01.jpg … page-NN.jpg, rendered once from the PDF for the flipbook. */
  pagesDir: string;
  pages: number;
  chiefEditor: string;
  editors: string[];
  highlights: string[];
};

// ponytail: static issue list per department; move to the CMS once issues come out regularly.
const NEWSLETTERS: Record<string, Issue[]> = {
  it: [
    {
      title: "ITYUKTA — The IT Magazine",
      tagline: "Ideas | Technology | Innovation | Youth",
      volume: "Volume 1 · Issue 1",
      theme: "Beyond the Horizon",
      released: "December 2026",
      pdf: "/documents/it/ITYUKTA_Vol1_Issue1.pdf",
      cover: "/documents/it/ITYUKTA_Vol1_Issue1_cover.jpg",
      pagesDir: "/documents/it/ityukta-vol1",
      pages: 32,
      chiefEditor: "Dr. B. Tirimula Rao, Head of the Department, IT",
      editors: ["K. Pravallika", "Tatapudi Madhu Sarvani", "Shabira Begum", "M. Likhith Kumar"],
      highlights: [
        "Messages from the Vice-Chancellor, Registrar, Principal and Chief Editor",
        "Theme article: AI, quantum computing, biotech, robotics, space and renewable energy",
        "ACM Student Chapter secures ₹11,000 ACM India ABF grant for a GenAI workshop",
        "Infosys Springboard internships and RTIH SPARK student innovators",
        "Placements with Sankhya Technologies and Sails Software",
        "Resume-building workshop and Smart India Hackathon 2026 internal round",
        "Student article: Why don't we build data centers in Antarctica?",
        "Engineers' Day felicitation of 26 students for 10 university software systems",
        "International Students' Day tribute to Dr. A. P. J. Abdul Kalam",
        "A2AI outreach: AI Fundamentals session for KGBV Nellimarla students",
        "BrainZone logic-grid challenge and next issue's theme: The Human × Machine Era",
      ],
    },
  ],
};

function NewsletterPage() {
  const { id } = Route.useParams();
  const issues = NEWSLETTERS[(id || "").toLowerCase()] || [];
  const [reading, setReading] = useState<Issue | null>(null);

  return (
    <div className="animate-in fade-in duration-300 pb-20 space-y-10">
      <div className="border-b border-slate-100 pb-8">
        <div className="flex items-center gap-3 text-rose-800 mb-2">
          <BookOpen size={20} />
          <span className="uppercase tracking-[0.2em] text-[10px] font-black">Department Newsletter</span>
        </div>
        <h2 className="text-4xl font-extrabold text-slate-900 tracking-tight">Newsletter &amp; Magazine</h2>
        <p className="text-sm text-slate-500 mt-2 max-w-2xl">
          Student achievements, department activities, projects and articles, published by the department.
        </p>
      </div>

      {issues.length === 0 && (
        <div className="text-center py-16 px-6 bg-slate-50 border border-slate-200/80 rounded-3xl text-sm text-slate-500">
          The department newsletter will be published here soon.
        </div>
      )}

      {issues.map((issue) => (
        <article key={issue.pdf} className="bg-white border border-slate-200/80 rounded-[2rem] shadow-sm overflow-hidden">
          <div className="grid md:grid-cols-[280px_1fr] gap-8 p-6 md:p-8">
            <button
              type="button"
              onClick={() => setReading(issue)}
              className="relative block group text-left rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-300"
              aria-label={`Read ${issue.title}, ${issue.volume} as a magazine`}
            >
              <img
                src={issue.cover}
                alt={`${issue.title}, ${issue.volume} cover`}
                loading="lazy"
                className="w-full rounded-2xl border border-slate-200 shadow-md group-hover:shadow-xl transition-shadow"
              />
              <span className="absolute inset-0 rounded-2xl bg-slate-900/0 group-hover:bg-slate-900/45 transition flex items-center justify-center">
                <span className="opacity-0 group-hover:opacity-100 transition inline-flex items-center gap-2 bg-white text-rose-800 px-4 py-2 rounded-full text-sm font-bold shadow-lg">
                  <BookOpen size={15} /> Read as Magazine
                </span>
              </span>
            </button>

            <div className="space-y-5">
              <div>
                <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-rose-50 text-rose-800 border border-rose-200">
                  {issue.volume} · {issue.released}
                </span>
                <h3 className="text-2xl md:text-3xl font-extrabold text-slate-900 mt-3">{issue.title}</h3>
                <p className="text-xs font-bold tracking-[0.2em] uppercase text-slate-500 mt-1">{issue.tagline}</p>
                <p className="text-sm text-slate-700 mt-3">
                  Theme: <span className="font-bold text-rose-800">“{issue.theme}”</span> · {issue.pages} pages
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setReading(issue)}
                  className="inline-flex items-center gap-2 bg-rose-800 hover:bg-rose-900 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition"
                >
                  <BookOpen size={15} /> Read as Magazine
                </button>
                <a
                  href={issue.pdf}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 px-5 py-2.5 rounded-xl text-sm font-bold transition"
                >
                  <ExternalLink size={15} /> Open PDF
                </a>
                <a
                  href={issue.pdf}
                  download
                  className="inline-flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 px-5 py-2.5 rounded-xl text-sm font-bold transition"
                >
                  <Download size={15} /> Download PDF
                </a>
              </div>

              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#0F387A] mb-2">In this issue</h4>
                <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                  {issue.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 text-sm border-t border-slate-100 pt-4">
                <div>
                  <span className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Chief Editor</span>
                  <span className="font-semibold text-slate-800">{issue.chiefEditor}</span>
                </div>
                <div>
                  <span className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Student Editorial Board</span>
                  <span className="font-semibold text-slate-800">{issue.editors.join(", ")}</span>
                </div>
              </div>
            </div>
          </div>
        </article>
      ))}

      {reading && <MagazineReader issue={reading} onClose={() => setReading(null)} />}
    </div>
  );
}

const pageUrl = (issue: Issue, i: number) => `${issue.pagesDir}/page-${String(i + 1).padStart(2, "0")}.jpg`;

/** Full-screen, in-page flipbook. page-flip moves the page nodes it is given, so they are built outside React. */
function MagazineReader({ issue, onClose }: { issue: Issue; onClose: () => void }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const bookRef = useRef<any>(null);
  const [page, setPage] = useState(0);
  const [spread, setSpread] = useState(false);
  // Always animate, even with the OS "reduce motion" setting on (the page-turn is the point of this viewer).
  const turn = (dir: 1 | -1) => (dir > 0 ? bookRef.current?.flipNext("bottom") : bookRef.current?.flipPrev("bottom"));

  useEffect(() => {
    let book: any;
    let cancelled = false;
    const el = document.createElement("div");
    el.style.margin = "0 auto";
    hostRef.current!.appendChild(el);

    const preload = (from: number) => {
      for (let i = from; i < Math.min(from + 4, issue.pages); i++) new Image().src = pageUrl(issue, i);
    };
    const pages = Array.from({ length: issue.pages }, (_, i) => {
      const p = document.createElement("div");
      p.className = "bg-white";
      const img = document.createElement("img");
      img.src = pageUrl(issue, i);
      img.alt = `${issue.title}, ${issue.volume}, page ${i + 1} of ${issue.pages}`;
      img.loading = "lazy";
      img.draggable = false;
      img.className = "w-full h-full object-contain select-none";
      p.appendChild(img);
      return p;
    });
    preload(0);

    // @ts-expect-error page-flip ships without type declarations
    import("page-flip").then(({ PageFlip }) => {
      if (cancelled || !hostRef.current) return;
      // Cap page width so a full page (A4, 1000×1414) fits the viewport height under the toolbar.
      const pageW = Math.max(280, Math.floor(((window.innerHeight - 140) * 1000) / 1414));
      book = new PageFlip(el, {
        width: 1000,
        height: 1414,
        size: "stretch",
        minWidth: 280,
        maxWidth: pageW,
        minHeight: 396,
        maxHeight: 1414,
        showCover: true,
        usePortrait: true,
        mobileScrollSupport: false,
        maxShadowOpacity: 0.4,
        flippingTime: 1000,
      });
      book.on("flip", (e: { data: number }) => {
        setPage(e.data);
        preload(e.data + 1);
      });
      book.on("changeOrientation", (e: { data: string }) => setSpread(e.data === "landscape"));
      book.on("init", (e: { data: { mode: string } }) => setSpread(e.data.mode === "landscape"));
      book.loadFromHTML(pages);
      bookRef.current = book;
    });

    return () => {
      cancelled = true;
      bookRef.current = null;
      if (book) {
        // ponytail: page-flip's destroy() never stops its requestAnimationFrame loop; blank the per-frame work
        // so a closed reader costs one empty callback per frame. Drop this if page-flip fixes destroy().
        book.getRender().render = () => {};
        book.destroy();
      }
      el.remove();
    };
  }, [issue]);

  // Close on a click that both starts and ends outside the book pages and controls (a page drag ending off the book doesn't close).
  const downOutside = useRef(false);
  const isOutside = (t: EventTarget) => !(t as HTMLElement).closest(".stf__item, button, a");

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") turn(1);
      else if (e.key === "ArrowLeft") turn(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose]);

  const last = issue.pages - 1;
  const label =
    spread && page > 0 && page < last ? `Pages ${page + 1}–${Math.min(page + 2, issue.pages)}` : `Page ${page + 1}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${issue.title}, ${issue.volume}`}
      className="fixed inset-0 z-1000 bg-slate-950 flex flex-col animate-in fade-in duration-200"
      onPointerDown={(e) => (downOutside.current = isOutside(e.target))}
      onClick={(e) => downOutside.current && isOutside(e.target) && onClose()}
    >
      <div className="flex items-center gap-3 px-4 sm:px-6 py-3 text-white border-b border-white/10">
        <div className="min-w-0 flex-1">
          <div className="font-extrabold truncate">{issue.title}</div>
          <div className="text-xs text-white/60" aria-live="polite">
            {issue.volume} · {label} of {issue.pages}
          </div>
        </div>
        <a
          href={issue.pdf}
          download
          className="hidden sm:inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 px-4 py-2 rounded-xl text-sm font-bold transition"
        >
          <Download size={15} /> Download PDF
        </a>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close magazine"
          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition"
        >
          <X size={20} />
        </button>
      </div>

      <div className="relative flex-1 min-h-0 flex items-center px-12 sm:px-20 py-4">
        <div ref={hostRef} className="w-full" />
        <button
          type="button"
          onClick={() => turn(-1)}
          disabled={page === 0}
          aria-label="Previous page"
          className="absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 p-2 sm:p-3 rounded-full bg-white/15 hover:bg-white/30 text-white disabled:opacity-25 transition"
        >
          <ChevronLeft size={26} />
        </button>
        <button
          type="button"
          onClick={() => turn(1)}
          disabled={page >= (spread ? last - 1 : last)}
          aria-label="Next page"
          className="absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 p-2 sm:p-3 rounded-full bg-white/15 hover:bg-white/30 text-white disabled:opacity-25 transition"
        >
          <ChevronRight size={26} />
        </button>
      </div>

      <p className="text-center text-[11px] text-white/50 pb-3 px-4">
        Click or drag a page corner to turn · ← → keys · Esc or click outside to close
      </p>
    </div>
  );
}
