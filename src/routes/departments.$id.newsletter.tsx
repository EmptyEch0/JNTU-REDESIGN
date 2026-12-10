import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, Download, ExternalLink } from "lucide-react";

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
            <a href={issue.pdf} target="_blank" rel="noopener noreferrer" className="block group">
              <img
                src={issue.cover}
                alt={`${issue.title}, ${issue.volume} cover`}
                loading="lazy"
                className="w-full rounded-2xl border border-slate-200 shadow-md group-hover:shadow-xl transition-shadow"
              />
            </a>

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
                <a
                  href={issue.pdf}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-rose-800 hover:bg-rose-900 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition"
                >
                  <ExternalLink size={15} /> Read Online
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
    </div>
  );
}
