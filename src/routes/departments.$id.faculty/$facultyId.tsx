import { createFileRoute, useLoaderData, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { type DepartmentData } from "@/functions/departments";
import { useState, useEffect } from "react";
import { useAdmin } from "@/context/AdminContext";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateFacultyProfile } from "@/lib/departments";
import { setFacultyCredentials } from "@/lib/facultyAuth";
import { toast } from "sonner";
import { useFaculty } from "@/context/FacultyContext";
import {
  ArrowLeft, GraduationCap, Trophy, Globe,
  Briefcase, BookOpen, Save, Plus, Trash2, Camera, Type, IdCard, LogOut, RotateCcw, KeyRound, Mail,
  FileText, ExternalLink, Paperclip, Upload, Download, FolderKanban, File, CheckCircle2, Settings, Newspaper, Presentation
} from "lucide-react";
import { getAssetUrl } from "@/lib/assets";
import { SafeImage } from "@/components/SafeImage";
import { PersonAvatarUpload, AdminUpload } from "@/components/AdminEditPanel";
import { PasswordInput, PasswordRulesChecklist, TextInput } from "@/components/AccountSettingsLayout";
import axios from "axios";
import {
  DEPARTMENT_EXPLICIT_FACULTY_PROFILES,
  DEPARTMENT_FACULTY_LIST,
} from "@/data/department-faculty-data";

export const Route = createFileRoute("/departments/$id/faculty/$facultyId")({
  component: FacultyDetailProfilePage,
});

interface SectionItem {
  title: string;
  document_url?: string;
}

interface ConsultancyProject {
  title: string;
  client: string;
  status: string;
  document_url?: string;
}

interface ProfileDocument {
  id: string;
  title: string;
  category: string; // "Resume/CV" | "Certificate" | "Publication" | "Experience Letter" | "Other"
  document_url: string;
  uploaded_at?: string;
}

interface Book {
  title: string;
  editors: string;
  publisher: string;
  series: string;
  isbn: string;
  url: string;
  cover: string;
  alt: string;
  /** Shown over the cover on hover; in the caption on touch screens. */
  description: string;
}

// ponytail: static, keyed by faculty id; move to a DB column if faculty need to edit books from the CMS.
const FACULTY_BOOKS: Record<string, Book[]> = {
  "215": [
    {
      title: "Boosting Software Development Using Machine Learning",
      editors: "Tirimula Rao Benala, Satchidananda Dehuri, Rajib Mall, Margarita N. Favorskaya (Eds.)",
      publisher: "Springer Nature, 2025",
      series: "Artificial Intelligence-Enhanced Software and Systems Engineering, Vol. 7",
      isbn: "978-3-031-88188-6",
      url: "https://link.springer.com/book/9783031881886",
      cover: "/books/SM_Image_Horizontal_978-3-031-88188-6.png",
      alt: "Cover of the Springer book \"Boosting Software Development Using Machine Learning\", edited by Tirimula Rao Benala, Satchidananda Dehuri, Rajib Mall and Margarita N. Favorskaya",
      // Summarised from Springer's "About this book".
      description:
        "Explores how artificial intelligence and machine learning are reshaping software engineering: generative AI that automates repetitive tasks and improves code quality, and machine learning for software testing, effort estimation, design pattern recognition, fault prediction, debugging and anomaly-based security, with case studies and practical insights.",
    },
  ],
};

function parseSectionItem(item: any): SectionItem {
  if (!item) return { title: "", document_url: "" };
  if (typeof item === "string") {
    const trimmed = item.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === "object") {
          return {
            title: parsed.title || parsed.name || "",
            document_url: parsed.document_url || parsed.url || "",
          };
        }
      } catch (e) {
        // Fallback to plain string
      }
    }
    return { title: item, document_url: "" };
  }
  if (typeof item === "object") {
    return {
      title: item.title || item.name || "",
      document_url: item.document_url || item.url || "",
    };
  }
  return { title: String(item), document_url: "" };
}

function serializeSectionItem(item: SectionItem): any {
  if (item.document_url && item.document_url.trim() !== "") {
    return JSON.stringify({
      title: item.title,
      document_url: item.document_url,
    });
  }
  return item.title;
}

function ItemDocUploader({
  docUrl,
  onUpload,
  onRemove,
  isEditMode,
  deptId,
  facultyName,
}: {
  docUrl?: string;
  onUpload: (url: string) => void;
  onRemove: () => void;
  isEditMode: boolean;
  deptId: string;
  facultyName: string;
}) {
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      toast.error("File size exceeds maximum limit of 15MB.");
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("module", "departments");
      formData.append("category", "faculty");
      formData.append("dept", deptId || "general");
      formData.append("name", facultyName || "faculty");

      const res = await axios.post("/api/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (res.data?.success && res.data?.path) {
        onUpload(res.data.path);
        toast.success("Document uploaded successfully!");
      } else {
        toast.error(res.data?.error || "Failed to upload document.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Document upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  if (docUrl && docUrl.trim() !== "") {
    const fullUrl = getAssetUrl(docUrl);
    return (
      <div className="inline-flex items-center gap-1.5 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0">
        <a
          href={fullUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-bold hover:underline"
          title="View Attached Document"
        >
          <FileText size={13} />
          <span>View Doc</span>
          <ExternalLink size={11} />
        </a>
        {isEditMode && (
          <button
            type="button"
            onClick={onRemove}
            className="text-red-500 hover:bg-red-50 p-0.5 rounded transition ml-0.5"
            title="Remove document"
          >
            <Trash2 size={12} />
          </button>
        )}
      </div>
    );
  }

  if (isEditMode) {
    return (
      <label className="inline-flex items-center gap-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition shrink-0">
        {uploading ? (
          <>
            <div className="w-3 h-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            <span>Uploading...</span>
          </>
        ) : (
          <>
            <Paperclip size={12} />
            <span>Attach Doc</span>
          </>
        )}
        <input
          type="file"
          accept="application/pdf,image/jpeg,image/jpg,image/png,image/webp"
          className="hidden"
          onChange={handleFileChange}
          disabled={uploading}
        />
      </label>
    );
  }

  return null;
}

function FacultyDetailProfilePage() {
  const navigate = useNavigate();
  const router = useRouter();
  const { logout } = useFaculty();
  const { id: deptId, facultyId } = Route.useParams();
  const data = useLoaderData({ from: "/departments/$id" }) as unknown as DepartmentData;
  const queryClient = useQueryClient();

  // Evaluate edit permissions using the active branch slug (e.g., "cse", "it")
  const { isDeptEditing } = useAdmin();
  const { isOwnProfile } = useFaculty();

  const facultyRaw =
    data?.faculty?.find((f: any) => String(f.id) === String(facultyId)) ||
    DEPARTMENT_EXPLICIT_FACULTY_PROFILES[(deptId || "").toLowerCase()]?.find(
      (f: any) => String(f.id) === String(facultyId)
    ) ||
    DEPARTMENT_FACULTY_LIST[(deptId || "").toLowerCase()]?.find(
      (f: any) => String(f.id || f.sNo) === String(facultyId)
    );
  const isDeptLevelEdit = isDeptEditing(deptId || ""); // admin/HOD
  const isFacultySelfEdit = isOwnProfile(facultyId);    // the faculty member themself

  const isEditMode = isDeptLevelEdit || isFacultySelfEdit;
  const [activeTab, setActiveTab] = useState<string>("profile");

  // Local reactive edit state mapping
  const [editState, setEditState] = useState<any>(null);

  const parseRawFacultyData = (raw: any) => {
    if (!raw) return null;
    return {
      name: raw.name || "",
      designation: raw.designation || "",
      photo_url: raw.photo_url || "",
      qualifications: (raw.qualifications || ["M.Tech", "Ph.D"]).map(parseSectionItem),
      specialization: raw.specialization || "Advanced Systems Architectures",
      experience_years: raw.experience_years ?? 10,
      biography: raw.biography || "",
      awards: (raw.awards || ["Best Faculty Achievement Award"]).map(parseSectionItem),
      fellowships: (raw.fellowships || ["Institutional Research Fellow"]).map(parseSectionItem),
      professional_memberships: (raw.professional_memberships || ["IEEE Member", "ISTE Life Member"]).map(parseSectionItem),
      international_exchanges: (raw.international_exchanges || ["Visiting Professor Scheme"]).map(parseSectionItem),
      sabbaticals: (raw.sabbaticals || ["Research Sabbatical Leave Program"]).map(parseSectionItem),
      consultancy_projects: raw.consultancy_projects || [
        { title: "Industrial Optimization Framework", client: "Local Technical Agency", status: "Completed" }
      ],
      fdps_attended: (raw.fdps_attended || ["National Faculty Development Initiative"]).map(parseSectionItem),
      conferences_attended: (raw.conferences_attended || ["International Research Symposium Presentation"]).map(parseSectionItem),
      journal_publications: (raw.journal_publications || []).map(parseSectionItem),
      conference_publications: (raw.conference_publications || []).map(parseSectionItem),
      documents: raw.documents || [],
    };
  };

  const resetToOriginal = () => {
    if (facultyRaw) {
      setEditState(parseRawFacultyData(facultyRaw));
      toast.info("Unsaved modifications reverted to original profile.");
    }
  };

  useEffect(() => {
    if (facultyRaw) {
      setEditState(parseRawFacultyData(facultyRaw));
    }
  }, [facultyRaw]);

  const mutation = useMutation({
    mutationFn: (payload: any) => {
      // Serialize items back to text array format for DB backward compatibility
      const serializedPayload = {
        ...payload,
        qualifications: payload.qualifications.map(serializeSectionItem),
        awards: payload.awards.map(serializeSectionItem),
        fellowships: payload.fellowships.map(serializeSectionItem),
        professional_memberships: payload.professional_memberships.map(serializeSectionItem),
        international_exchanges: payload.international_exchanges.map(serializeSectionItem),
        sabbaticals: payload.sabbaticals.map(serializeSectionItem),
        fdps_attended: payload.fdps_attended.map(serializeSectionItem),
        conferences_attended: payload.conferences_attended.map(serializeSectionItem),
        journal_publications: payload.journal_publications.map(serializeSectionItem),
        conference_publications: payload.conference_publications.map(serializeSectionItem),
        consultancy_projects: payload.consultancy_projects,
        documents: payload.documents || [],
      };
      return updateFacultyProfile({ data: { facultyId, profileData: serializedPayload } });
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ["departments"] });
      await router.invalidate();
      toast.success("Faculty profile modifications updated successfully!");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to commit database changes execution.");
    }
  });

  if (!facultyRaw || !editState) {
    return (
      <div className="py-12 text-center">
        <h3 className="text-lg font-bold text-slate-800">Faculty member record not found.</h3>
        <Link to="/departments/$id/faculty" params={{ id: deptId }} className="text-blue-600 text-sm underline mt-2 inline-block">
          Return back to roster
        </Link>
      </div>
    );
  }

  // --- Core Utility State Manipulators for Array/JSON Collections ---
  const handleItemTitleChange = (field: string, index: number, value: string) => {
    const updatedArr = [...editState[field]];
    updatedArr[index] = { ...updatedArr[index], title: value };
    setEditState({ ...editState, [field]: updatedArr });
  };

  const handleItemDocChange = (field: string, index: number, docUrl: string) => {
    const updatedArr = [...editState[field]];
    updatedArr[index] = { ...updatedArr[index], document_url: docUrl };
    setEditState({ ...editState, [field]: updatedArr });
  };

  const addArrayElement = (field: string, defaultValue = "New Entry Item") => {
    setEditState({ ...editState, [field]: [...editState[field], { title: defaultValue, document_url: "" }] });
  };

  const removeArrayElement = (field: string, index: number) => {
    setEditState({ ...editState, [field]: editState[field].filter((_: any, i: number) => i !== index) });
  };

  const handleConsultancyChange = (index: number, key: keyof ConsultancyProject, value: string) => {
    const updatedProjects = [...editState.consultancy_projects];
    updatedProjects[index] = { ...updatedProjects[index], [key]: value };
    setEditState({ ...editState, consultancy_projects: updatedProjects });
  };

  const addConsultancyProject = () => {
    const newProj: ConsultancyProject = { title: "New Enterprise Project", client: "Agency Partner", status: "Active", document_url: "" };
    setEditState({ ...editState, consultancy_projects: [...editState.consultancy_projects, newProj] });
  };

  // --- Documents Tab State Manipulators ---
  const addDocument = () => {
    const newDoc: ProfileDocument = {
      id: Math.random().toString(36).substring(2, 11),
      title: "New Document",
      category: "Resume/CV",
      document_url: "",
      uploaded_at: new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }),
    };
    setEditState({ ...editState, documents: [...(editState.documents || []), newDoc] });
  };

  const updateDocument = (index: number, patch: Partial<ProfileDocument>) => {
    const updatedDocs = [...(editState.documents || [])];
    updatedDocs[index] = { ...updatedDocs[index], ...patch };
    setEditState({ ...editState, documents: updatedDocs });
  };

  const removeDocument = (index: number) => {
    const updatedDocs = (editState.documents || []).filter((_: any, i: number) => i !== index);
    setEditState({ ...editState, documents: updatedDocs });
  };

  const books = FACULTY_BOOKS[String(facultyId)] || [];

  const tabs = [
    { id: "profile", label: "1. Profile Overview", icon: GraduationCap },
    { id: "achievements", label: "2. Achievements", icon: Trophy },
    { id: "journals", label: `3. Journal Publications (${editState.journal_publications.length})`, icon: Newspaper },
    { id: "conferences", label: `4. Conference Publications (${editState.conference_publications.length})`, icon: Presentation },
    { id: "exchanges", label: "5. Exchanges & Sabbaticals", icon: Globe },
    { id: "consultancy", label: "6. Consultancy Projects", icon: Briefcase },
    { id: "development", label: "7. Professional Dev", icon: BookOpen },
    { id: "documents", label: "8. Documents", icon: FileText },
    ...(books.length ? [{ id: "books", label: `9. Books (${books.length})`, icon: BookOpen }] : []),
  ];

  // Numbered, editable list used by both publication tabs.
  const renderPublicationList = (field: "journal_publications" | "conference_publications", title: string, newItem: string) => (
    <div className="space-y-6">
      <h3 className="text-xl font-extrabold text-[#0F294A] border-b pb-3 border-slate-200">{title}</h3>
      <div className="space-y-2.5">
        {editState[field].length === 0 && !isEditMode && (
          <p className="text-sm text-slate-500 italic">No publications listed yet.</p>
        )}
        {editState[field].map((item: SectionItem, i: number) => (
          <div key={i} className="flex gap-2.5 items-start bg-slate-50/80 border border-slate-200/80 rounded-xl px-3.5 py-2.5">
            <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[#0F387A] font-extrabold text-[11px] shrink-0 mt-0.5">
              {String(i + 1).padStart(2, "0")}
            </span>
            {isEditMode ? (
              <textarea
                rows={2}
                className="w-full text-sm text-slate-700 bg-white border border-slate-200 rounded-lg px-2 py-1 outline-none font-medium"
                value={item.title}
                onChange={(e) => handleItemTitleChange(field, i, e.target.value)}
              />
            ) : (
              <div className="w-full text-sm text-slate-700 leading-relaxed">{highlightKeyTerms(item.title)}</div>
            )}
            <ItemDocUploader
              docUrl={item.document_url}
              onUpload={(url) => handleItemDocChange(field, i, url)}
              onRemove={() => handleItemDocChange(field, i, "")}
              isEditMode={isEditMode}
              deptId={deptId || "general"}
              facultyName={editState.name}
            />
            {isEditMode && (
              <button onClick={() => removeArrayElement(field, i)} className="text-red-500 shrink-0"><Trash2 size={14} /></button>
            )}
          </div>
        ))}
        {isEditMode && (
          <button onClick={() => addArrayElement(field, newItem)} className="flex items-center gap-1 text-[11px] text-slate-700 font-bold pt-1 cursor-pointer"><Plus size={12} /> Add Publication</button>
        )}
      </div>
    </div>
  );

  return (
    <div className="animate-in fade-in duration-300 space-y-8 max-w-5xl mx-auto pb-16">
      {/* Top Header Control Toolbar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white/90 backdrop-blur-md p-3 md:px-5 md:py-3 rounded-2xl border border-slate-200/80 shadow-xs">
        {/* Left: Back Button & Session Status */}
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/departments/$id/faculty"
            params={{ id: deptId }}
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 hover:text-indigo-600 bg-slate-100 hover:bg-slate-200/80 px-3.5 py-2 rounded-xl border border-slate-200 transition-all cursor-pointer"
          >
            <ArrowLeft size={15} />
            <span>Back to Faculty List</span>
          </Link>

          {isFacultySelfEdit && (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold text-teal-800 bg-teal-50 border border-teal-200 px-3 py-1.5 rounded-xl">
              <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
              Faculty Portal Session
            </span>
          )}
        </div>

        {/* Right: Actions (Account Settings, Logout, Revert, Save) */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
          {isFacultySelfEdit && (
            <>
              <Link
                to="/faculty-account-settings"
                className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200/80 border border-slate-200 text-slate-700 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
                title="Edit your password and login email"
              >
                <KeyRound size={14} className="text-slate-600" />
                <span>Edit Password & Login</span>
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  navigate({ to: "/staff-2b9f6e3d" });
                }}
                className="inline-flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
                title="Sign out of faculty profile"
              >
                <LogOut size={14} />
                <span>Logout</span>
              </button>
            </>
          )}

          {isEditMode && (
            <>
              <button
                type="button"
                onClick={resetToOriginal}
                className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-2 rounded-xl font-bold text-xs border border-slate-300 transition cursor-pointer"
                title="Revert unsaved changes"
              >
                <RotateCcw size={14} />
                <span className="hidden sm:inline">Undo</span>
              </button>
              <button
                onClick={() => mutation.mutate(editState)}
                disabled={mutation.isPending}
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white px-5 py-2 rounded-xl font-bold text-xs shadow-md shadow-indigo-100 transition-all cursor-pointer disabled:cursor-not-allowed"
              >
                {mutation.isPending ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save size={14} />
                    <span>Save Profile Changes</span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Profile Header Block */}
      <div className={`relative bg-gradient-to-br from-slate-900 to-blue-950 rounded-[2.5rem] p-8 text-white shadow-xl flex flex-col md:flex-row gap-8 items-center border transition-all ${isEditMode ? 'border-amber-400 ring-4 ring-amber-400/10' : 'border-transparent'}`}>
        {isEditMode ? (
          <div className="shrink-0 flex flex-col items-center gap-2">
            <PersonAvatarUpload
              value={editState.photo_url || ""}
              onChange={(newUrl) => setEditState({ ...editState, photo_url: newUrl })}
              module="departments"
              category="faculty"
              dept={deptId}
              name={editState.name || facultyRaw.name}
              size={144}
              fallbackName={editState.name}
            />
            <span className="text-[11px] text-amber-300 font-bold uppercase tracking-wider bg-amber-500/20 px-2.5 py-0.5 rounded-full border border-amber-400/30">
              Click photo to change
            </span>
          </div>
        ) : (
          <div className="h-32 w-32 md:h-40 md:w-40 rounded-full overflow-hidden border-4 border-white/10 shrink-0 bg-white/5 relative group">
            <SafeImage
              src={editState.photo_url}
              alt={editState.name}
              decoding="async"
              loading="lazy"
              fallbackName={editState.name}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="text-center md:text-left flex-grow space-y-4 w-full">
          {!isEditMode ? (
            <div className="space-y-2">
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">{editState.name}</h2>
              <p className="text-lg text-slate-300 font-medium">{editState.designation}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left bg-white/5 p-6 rounded-2xl border border-white/10">
              <div className="space-y-1">
                <label className="text-[10px] text-amber-400 font-bold uppercase tracking-wider flex items-center gap-1"><Type size={12} /> Faculty Name</label>
                <input className="w-full bg-slate-800 border border-slate-700 p-2.5 rounded-xl text-sm outline-none font-bold text-white focus:ring-2 focus:ring-amber-400/40" value={editState.name} onChange={(e) => setEditState({ ...editState, name: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] text-amber-400 font-bold uppercase tracking-wider flex items-center gap-1"><IdCard size={12} /> Designation</label>
                <input className="w-full bg-slate-800 border border-slate-700 p-2.5 rounded-xl text-sm outline-none text-white focus:ring-2 focus:ring-amber-400/40" value={editState.designation} onChange={(e) => setEditState({ ...editState, designation: e.target.value })} />
              </div>
            </div>
          )}
        </div>
      </div>

      {isDeptLevelEdit && (
        <FacultyLoginPanel facultyId={Number(facultyId)} currentEmail={(facultyRaw as any).faculty_email || ""} />
      )}

      {isFacultySelfEdit && (
        <FacultySelfAccountPanel currentEmail={(facultyRaw as any).faculty_email || ""} />
      )}

      {/* Tabs Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs md:text-sm tracking-tight transition-all cursor-pointer ${isActive ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
                }`}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Core Dynamic Content Body Panel */}
      <div className={`bg-white border rounded-[2rem] p-6 md:p-8 shadow-sm transition-all ${isEditMode ? 'border-amber-300 bg-amber-50/10' : 'border-slate-100'}`}>

        {/* --- Tab 1: Profile --- */}
        {activeTab === "profile" && (
          <div className="space-y-6">
            <h3 className="text-xl font-extrabold text-[#0F294A] border-b pb-3 border-slate-200">1. Faculty Profile</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <span className="text-xs text-[#0F387A] uppercase font-extrabold tracking-wider block mb-2.5">Educational Qualifications</span>
                <div className="space-y-2.5">
                  {editState.qualifications.map((item: SectionItem, idx: number) => (
                    <div key={idx} className="flex gap-2 items-center">
                      {isEditMode ? (
                        <input
                          className="bg-slate-100 text-slate-800 text-xs font-bold px-3 py-2 rounded-lg w-full outline-none border border-slate-200 focus:border-slate-400"
                          value={item.title}
                          onChange={(e) => handleItemTitleChange("qualifications", idx, e.target.value)}
                        />
                      ) : (
                        <div className="bg-slate-50 border border-slate-200/90 text-slate-900 text-xs sm:text-sm font-semibold px-3.5 py-2.5 rounded-xl w-full leading-relaxed shadow-2xs">
                          {highlightKeyTerms(item.title)}
                        </div>
                      )}
                      <ItemDocUploader
                        docUrl={item.document_url}
                        onUpload={(url) => handleItemDocChange("qualifications", idx, url)}
                        onRemove={() => handleItemDocChange("qualifications", idx, "")}
                        isEditMode={isEditMode}
                        deptId={deptId || "general"}
                        facultyName={editState.name}
                      />
                      {isEditMode && (
                        <button onClick={() => removeArrayElement("qualifications", idx)} className="text-red-500 hover:bg-red-50 p-1.5 rounded-lg shrink-0"><Trash2 size={14} /></button>
                      )}
                    </div>
                  ))}
                  {isEditMode && (
                    <button onClick={() => addArrayElement("qualifications", "M.Tech")} className="flex items-center gap-1 text-[11px] text-indigo-600 font-bold border border-dashed border-indigo-200 px-3 py-1.5 rounded-lg hover:bg-indigo-50/50 cursor-pointer"><Plus size={12} /> Add Degree</button>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <span className="text-xs text-[#0F387A] uppercase font-extrabold tracking-wider block mb-2">Area of Specialization</span>
                  {isEditMode ? (
                    <textarea
                      rows={3}
                      className="text-slate-800 border bg-slate-50 border-slate-200 p-2.5 rounded-xl text-sm font-semibold w-full outline-none focus:bg-white focus:border-indigo-400"
                      value={editState.specialization}
                      onChange={(e) => setEditState({ ...editState, specialization: e.target.value })}
                    />
                  ) : (
                    <div className="flex flex-wrap gap-1.5 bg-slate-50 border border-slate-200/90 rounded-2xl p-3.5">
                      {(editState.specialization || "")
                        .split(",")
                        .map((s: string) => s.trim())
                        .filter(Boolean)
                        .map((tag: string, i: number) => (
                          <span
                            key={i}
                            className="px-2.5 py-1 rounded-lg bg-white border border-blue-200/80 text-xs font-bold text-[#0F387A] shadow-2xs"
                          >
                            {tag}
                          </span>
                        ))}
                    </div>
                  )}
                </div>
                <div>
                  <span className="text-xs text-[#0F387A] uppercase font-extrabold tracking-wider block mb-1.5">Experience (Years)</span>
                  {isEditMode ? (
                    <input
                      type="number"
                      className="text-slate-800 border bg-slate-50 border-slate-200 p-2.5 rounded-xl text-sm font-semibold w-full outline-none focus:bg-white"
                      value={editState.experience_years}
                      onChange={(e) => setEditState({ ...editState, experience_years: e.target.value })}
                    />
                  ) : (
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-50 border border-blue-200 text-sm font-extrabold text-[#0F387A]">
                      <span>{editState.experience_years} Years</span>
                      <span className="text-xs font-semibold text-blue-700/80">Teaching &amp; Research</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {(isEditMode || (editState.biography && editState.biography.trim() !== "")) && (
              <div className="border-t pt-6 border-slate-200 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-5 rounded-full bg-[#0F387A]" />
                  <span className="text-xs sm:text-sm text-[#0F294A] uppercase font-extrabold tracking-wider">
                    Academic Biography, Experience &amp; Research
                  </span>
                </div>
                {isEditMode ? (
                  <textarea
                    rows={12}
                    value={editState.biography || ""}
                    onChange={(e) => setEditState({ ...editState, biography: e.target.value })}
                    placeholder="Enter academic career timeline, contact links (ORCID, Google Scholar), research scholars, books, and teaching interests (journal & conference papers go in their own tabs)..."
                    className="w-full text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-2xl p-4 outline-none focus:bg-white focus:border-indigo-400 leading-relaxed font-sans"
                  />
                ) : (
                  <BiographyRenderer text={editState.biography} />
                )}
              </div>
            )}
          </div>
        )}

        {/* --- Tab 2: Achievements --- */}
        {activeTab === "achievements" && (
          <div className="space-y-6">
            <h3 className="text-xl font-extrabold text-[#0F294A] border-b pb-3 border-slate-200">2. Faculty Achievements</h3>
            <div className="grid grid-cols-1 gap-6">
              {/* Awards Row */}
              <div>
                <h4 className="text-sm font-extrabold text-[#0F387A] uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 rounded-full bg-blue-600" />
                  Awards &amp; Recognitions
                </h4>
                <div className="space-y-2.5">
                  {editState.awards.map((item: SectionItem, idx: number) => (
                    <div key={idx} className="flex gap-2.5 items-start bg-slate-50/80 border border-slate-200/80 px-3.5 py-2.5 rounded-xl">
                      <span className="w-2 h-2 rounded-full bg-blue-600 mt-2 shrink-0" />
                      {isEditMode ? (
                        <input
                          className="w-full text-sm text-slate-800 bg-white outline-none border border-slate-200 rounded-lg px-2.5 py-1 font-medium"
                          value={item.title}
                          onChange={(e) => handleItemTitleChange("awards", idx, e.target.value)}
                        />
                      ) : (
                        <div className="flex-1 text-sm text-slate-700 leading-relaxed">
                          {highlightKeyTerms(item.title)}
                        </div>
                      )}
                      <ItemDocUploader
                        docUrl={item.document_url}
                        onUpload={(url) => handleItemDocChange("awards", idx, url)}
                        onRemove={() => handleItemDocChange("awards", idx, "")}
                        isEditMode={isEditMode}
                        deptId={deptId || "general"}
                        facultyName={editState.name}
                      />
                      {isEditMode && (
                        <button onClick={() => removeArrayElement("awards", idx)} className="text-red-500 shrink-0 mt-1"><Trash2 size={14} /></button>
                      )}
                    </div>
                  ))}
                  {isEditMode && (
                    <button onClick={() => addArrayElement("awards", "National/Institutional Research Honor")} className="flex items-center gap-1 text-[11px] text-blue-700 font-bold pt-1 cursor-pointer"><Plus size={12} /> Add Award Item</button>
                  )}
                </div>
              </div>

              {/* Fellowships Row */}
              <div className="border-t pt-5 border-slate-200">
                <h4 className="text-sm font-extrabold text-[#0F387A] uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 rounded-full bg-indigo-600" />
                  Fellowships &amp; Editorial Roles
                </h4>
                <div className="space-y-2.5">
                  {editState.fellowships.map((item: SectionItem, idx: number) => (
                    <div key={idx} className="flex gap-2.5 items-start bg-slate-50/80 border border-slate-200/80 px-3.5 py-2.5 rounded-xl">
                      <span className="w-2 h-2 rounded-full bg-indigo-600 mt-2 shrink-0" />
                      {isEditMode ? (
                        <input
                          className="w-full text-sm text-slate-800 bg-white outline-none border border-slate-200 rounded-lg px-2.5 py-1 font-medium"
                          value={item.title}
                          onChange={(e) => handleItemTitleChange("fellowships", idx, e.target.value)}
                        />
                      ) : (
                        <div className="flex-1 text-sm text-slate-700 leading-relaxed">
                          {highlightKeyTerms(item.title)}
                        </div>
                      )}
                      <ItemDocUploader
                        docUrl={item.document_url}
                        onUpload={(url) => handleItemDocChange("fellowships", idx, url)}
                        onRemove={() => handleItemDocChange("fellowships", idx, "")}
                        isEditMode={isEditMode}
                        deptId={deptId || "general"}
                        facultyName={editState.name}
                      />
                      {isEditMode && (
                        <button onClick={() => removeArrayElement("fellowships", idx)} className="text-red-500 shrink-0 mt-1"><Trash2 size={14} /></button>
                      )}
                    </div>
                  ))}
                  {isEditMode && (
                    <button onClick={() => addArrayElement("fellowships", "Honorary Research Fellow Group")} className="flex items-center gap-1 text-[11px] text-indigo-700 font-bold pt-1 cursor-pointer"><Plus size={12} /> Add Fellowship Item</button>
                  )}
                </div>
              </div>

              {/* Memberships Row */}
              <div className="border-t pt-5 border-slate-200">
                <h4 className="text-sm font-extrabold text-[#0F387A] uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 rounded-full bg-blue-600" />
                  Professional Memberships
                </h4>
                <div className="space-y-2.5">
                  {editState.professional_memberships.map((item: SectionItem, idx: number) => (
                    <div key={idx} className="flex items-center gap-2 bg-blue-50/70 border border-blue-200/80 p-3 rounded-xl">
                      {isEditMode ? (
                        <input
                          className="bg-white border border-blue-200 rounded-lg px-2.5 py-1 outline-none w-full text-xs font-bold text-blue-950"
                          value={item.title}
                          onChange={(e) => handleItemTitleChange("professional_memberships", idx, e.target.value)}
                        />
                      ) : (
                        <div className="w-full text-xs sm:text-sm font-bold text-[#0F294A]">
                          {highlightKeyTerms(item.title)}
                        </div>
                      )}
                      <ItemDocUploader
                        docUrl={item.document_url}
                        onUpload={(url) => handleItemDocChange("professional_memberships", idx, url)}
                        onRemove={() => handleItemDocChange("professional_memberships", idx, "")}
                        isEditMode={isEditMode}
                        deptId={deptId || "general"}
                        facultyName={editState.name}
                      />
                      {isEditMode && (
                        <button onClick={() => removeArrayElement("professional_memberships", idx)} className="text-red-500 hover:bg-white rounded-md p-1 shrink-0"><Trash2 size={12} /></button>
                      )}
                    </div>
                  ))}
                  {isEditMode && (
                    <button onClick={() => addArrayElement("professional_memberships", "IEEE Member")} className="bg-white border border-dashed border-slate-300 text-slate-500 text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer"><Plus size={12} /> Add Membership</button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "journals" &&
          renderPublicationList("journal_publications", "3. Journal Publications", "Author(s) (Year). Title. Journal Name, Vol(Issue), pages.")}

        {activeTab === "conferences" &&
          renderPublicationList("conference_publications", "4. Conference Publications", "Author(s) (Year, Month). Title. Conference Name (pp.), Publisher.")}

        {/* --- Tab 3: Exchanges & Sabbaticals --- */}
        {activeTab === "exchanges" && (
          <div className="space-y-6">
            <h3 className="text-xl font-extrabold text-[#0F294A] border-b pb-3 border-slate-200">5. Faculty Exchange and Sabbaticals</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/80 flex flex-col justify-between">
                <div>
                  <h4 className="text-sm font-extrabold text-[#0F387A] uppercase tracking-wider mb-3 flex items-center gap-2">
                    <span className="w-1.5 h-4 rounded-full bg-blue-600" />
                    Faculty Exchanges
                  </h4>
                  <div className="space-y-2.5">
                    {editState.international_exchanges.map((item: SectionItem, idx: number) => (
                      <div key={idx} className="flex gap-2 items-start bg-white border border-slate-200/80 rounded-xl p-3">
                        {isEditMode ? (
                          <input
                            className="w-full text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-1.5 outline-none font-medium"
                            value={item.title}
                            onChange={(e) => handleItemTitleChange("international_exchanges", idx, e.target.value)}
                          />
                        ) : (
                          <div className="w-full text-sm text-slate-700 leading-relaxed">
                            {highlightKeyTerms(item.title)}
                          </div>
                        )}
                        <ItemDocUploader
                          docUrl={item.document_url}
                          onUpload={(url) => handleItemDocChange("international_exchanges", idx, url)}
                          onRemove={() => handleItemDocChange("international_exchanges", idx, "")}
                          isEditMode={isEditMode}
                          deptId={deptId || "general"}
                          facultyName={editState.name}
                        />
                        {isEditMode && (
                          <button onClick={() => removeArrayElement("international_exchanges", idx)} className="text-red-500 shrink-0"><Trash2 size={14} /></button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                {isEditMode && (
                  <button onClick={() => addArrayElement("international_exchanges", "Exchanged Faculty Delegate")} className="flex items-center gap-1 text-xs text-indigo-600 font-bold mt-4 cursor-pointer"><Plus size={12} /> Add Record</button>
                )}
              </div>

              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/80 flex flex-col justify-between">
                <div>
                  <h4 className="text-sm font-extrabold text-[#0F387A] uppercase tracking-wider mb-3 flex items-center gap-2">
                    <span className="w-1.5 h-4 rounded-full bg-indigo-600" />
                    Research Supervision &amp; Academic Roles
                  </h4>
                  <div className="space-y-2.5">
                    {editState.sabbaticals.map((item: SectionItem, idx: number) => (
                      <div key={idx} className="flex gap-2 items-start bg-white border border-slate-200/80 rounded-xl p-3">
                        {isEditMode ? (
                          <input
                            className="w-full text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-1.5 outline-none font-medium"
                            value={item.title}
                            onChange={(e) => handleItemTitleChange("sabbaticals", idx, e.target.value)}
                          />
                        ) : (
                          <div className="w-full text-sm text-slate-700 leading-relaxed">
                            {highlightKeyTerms(item.title)}
                          </div>
                        )}
                        <ItemDocUploader
                          docUrl={item.document_url}
                          onUpload={(url) => handleItemDocChange("sabbaticals", idx, url)}
                          onRemove={() => handleItemDocChange("sabbaticals", idx, "")}
                          isEditMode={isEditMode}
                          deptId={deptId || "general"}
                          facultyName={editState.name}
                        />
                        {isEditMode && (
                          <button onClick={() => removeArrayElement("sabbaticals", idx)} className="text-red-500 shrink-0"><Trash2 size={14} /></button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                {isEditMode && (
                  <button onClick={() => addArrayElement("sabbaticals", "Research Leave Assignment")} className="flex items-center gap-1 text-xs text-indigo-600 font-bold mt-4 cursor-pointer"><Plus size={12} /> Add Sabbatical Leave</button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* --- Tab 4: Consultancy --- */}
        {activeTab === "consultancy" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center border-b pb-2 border-slate-100">
              <h3 className="text-xl font-bold text-slate-900">6. Consultancy Assignments</h3>
              {isEditMode && (
                <button onClick={addConsultancyProject} className="flex items-center gap-1 text-xs bg-slate-900 text-white px-3 py-1.5 rounded-xl font-bold cursor-pointer"><Plus size={12} /> Add Row</button>
              )}
            </div>
            <div className="overflow-hidden border border-slate-100 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 font-bold border-b border-slate-100">
                    <th className="p-4">Project Title</th>
                    <th className="p-4">Organization Partner</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Document</th>
                    {isEditMode && <th className="p-4 text-center">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-600">
                  {editState.consultancy_projects.map((proj: ConsultancyProject, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="p-4">
                        {isEditMode ? (
                          <input
                            className="bg-white font-semibold text-slate-900 outline-none w-full border border-slate-200 rounded-lg px-2 py-1"
                            value={proj.title}
                            onChange={(e) => handleConsultancyChange(idx, "title", e.target.value)}
                          />
                        ) : (
                          <div className="font-semibold text-slate-900 leading-relaxed">{highlightKeyTerms(proj.title)}</div>
                        )}
                      </td>
                      <td className="p-4">
                        {isEditMode ? (
                          <input
                            className="bg-white outline-none w-full border border-slate-200 rounded-lg px-2 py-1"
                            value={proj.client}
                            onChange={(e) => handleConsultancyChange(idx, "client", e.target.value)}
                          />
                        ) : (
                          <span className="font-medium text-slate-700">{proj.client}</span>
                        )}
                      </td>
                      <td className="p-4">
                        {isEditMode ? (
                          <select
                            className="bg-slate-50 border border-slate-200 rounded p-1 text-xs font-bold outline-none"
                            value={proj.status}
                            onChange={(e) => handleConsultancyChange(idx, "status", e.target.value)}
                          >
                            <option value="Active">Active</option>
                            <option value="Completed">Completed</option>
                          </select>
                        ) : (
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${proj.status === "Completed" ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                            }`}>{proj.status}</span>
                        )}
                      </td>
                      <td className="p-4">
                        <ItemDocUploader
                          docUrl={proj.document_url}
                          onUpload={(url) => handleConsultancyChange(idx, "document_url", url)}
                          onRemove={() => handleConsultancyChange(idx, "document_url", "")}
                          isEditMode={isEditMode}
                          deptId={deptId || "general"}
                          facultyName={editState.name}
                        />
                      </td>
                      {isEditMode && (
                        <td className="p-4 text-center">
                          <button onClick={() => {
                            const updated = editState.consultancy_projects.filter((_: any, i: number) => i !== idx);
                            setEditState({ ...editState, consultancy_projects: updated });
                          }} className="text-red-500 hover:bg-red-50 p-1 rounded-lg"><Trash2 size={14} /></button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* --- Tab 5: Professional Development --- */}
        {activeTab === "development" && (
          <div className="space-y-6">
            <h3 className="text-xl font-extrabold text-[#0F294A] border-b pb-3 border-slate-200">7. Professional Development</h3>
            <div className="space-y-6">
              <div>
                <h4 className="text-sm font-extrabold text-[#0F387A] uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 rounded-full bg-blue-600" />
                  FDPs &amp; Workshops Completed
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {editState.fdps_attended.map((item: SectionItem, i: number) => (
                    <div key={i} className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl text-xs font-medium text-slate-700 flex items-start justify-between gap-2.5">
                      {isEditMode ? (
                        <input
                          className="bg-white border border-slate-200 rounded-lg px-2 py-1 outline-none w-full font-semibold"
                          value={item.title}
                          onChange={(e) => handleItemTitleChange("fdps_attended", i, e.target.value)}
                        />
                      ) : (
                        <div className="w-full text-xs sm:text-sm leading-relaxed text-slate-700">
                          {highlightKeyTerms(item.title)}
                        </div>
                      )}
                      <ItemDocUploader
                        docUrl={item.document_url}
                        onUpload={(url) => handleItemDocChange("fdps_attended", i, url)}
                        onRemove={() => handleItemDocChange("fdps_attended", i, "")}
                        isEditMode={isEditMode}
                        deptId={deptId || "general"}
                        facultyName={editState.name}
                      />
                      {isEditMode && (
                        <button onClick={() => removeArrayElement("fdps_attended", i)} className="text-red-500 shrink-0"><Trash2 size={12} /></button>
                      )}
                    </div>
                  ))}
                </div>
                {isEditMode && (
                  <button onClick={() => addArrayElement("fdps_attended", "Advanced Research Workshop Focus")} className="flex items-center gap-1 text-[11px] text-slate-700 font-bold mt-2 cursor-pointer"><Plus size={12} /> Add FDP/Workshop Program</button>
                )}
              </div>

              <div className="border-t pt-5 border-slate-200">
                <h4 className="text-sm font-extrabold text-[#0F387A] uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span className="w-1.5 h-4 rounded-full bg-indigo-600" />
                  Conferences Attended
                </h4>
                <div className="space-y-2.5">
                  {editState.conferences_attended.map((item: SectionItem, i: number) => (
                    <div key={i} className="flex gap-2.5 items-start bg-slate-50/80 border border-slate-200/80 rounded-xl px-3.5 py-2.5">
                      <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[#0F387A] font-extrabold text-[11px] shrink-0 mt-0.5">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {isEditMode ? (
                        <input
                          className="w-full text-sm text-slate-700 bg-white border border-slate-200 rounded-lg px-2 py-1 outline-none font-medium"
                          value={item.title}
                          onChange={(e) => handleItemTitleChange("conferences_attended", i, e.target.value)}
                        />
                      ) : (
                        <div className="w-full text-sm text-slate-700 leading-relaxed">
                          {highlightKeyTerms(item.title)}
                        </div>
                      )}
                      <ItemDocUploader
                        docUrl={item.document_url}
                        onUpload={(url) => handleItemDocChange("conferences_attended", i, url)}
                        onRemove={() => handleItemDocChange("conferences_attended", i, "")}
                        isEditMode={isEditMode}
                        deptId={deptId || "general"}
                        facultyName={editState.name}
                      />
                      {isEditMode && (
                        <button onClick={() => removeArrayElement("conferences_attended", i)} className="text-red-500 shrink-0"><Trash2 size={14} /></button>
                      )}
                    </div>
                  ))}
                  {isEditMode && (
                    <button onClick={() => addArrayElement("conferences_attended", "IEEE Academic Track Symposium Convention")} className="flex items-center gap-1 text-[11px] text-slate-700 font-bold pt-1 cursor-pointer"><Plus size={12} /> Add Conference Entry</button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- Tab 6: Documents --- */}
        {activeTab === "documents" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b pb-3 border-slate-100 gap-3">
              <div>
                <h3 className="text-xl font-bold text-slate-900">8. Faculty Documents & Portfolio</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Access and view official documents including Resume, CV, Degree Certificates, and Academic Records.
                </p>
              </div>
              {isEditMode && (
                <button
                  type="button"
                  onClick={addDocument}
                  className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-sm transition cursor-pointer shrink-0"
                >
                  <Plus size={14} /> Add Document
                </button>
              )}
            </div>

            {(!editState.documents || editState.documents.length === 0) ? (
              <div className="text-center py-12 bg-slate-50/60 rounded-2xl border border-dashed border-slate-200">
                <div className="w-12 h-12 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center mx-auto mb-3">
                  <FileText size={22} />
                </div>
                <h4 className="text-sm font-bold text-slate-800">No documents uploaded yet</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  {isEditMode
                    ? "Click 'Add Document' above to upload Resume, CV, Certificates, or other files."
                    : "No official public documents have been published for this profile."}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {editState.documents.map((doc: ProfileDocument, idx: number) => {
                  const hasDoc = Boolean(doc.document_url && doc.document_url.trim() !== "");
                  const assetUrl = hasDoc ? getAssetUrl(doc.document_url) : "";

                  // Color accents by category
                  const categoryBadgeColor =
                    doc.category === "Resume/CV" ? "bg-indigo-50 text-indigo-700 border-indigo-200" :
                      doc.category === "Certificate" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                        doc.category === "Publication" ? "bg-blue-50 text-blue-700 border-blue-200" :
                          doc.category === "Experience Letter" ? "bg-amber-50 text-amber-700 border-amber-200" :
                            "bg-slate-100 text-slate-700 border-slate-200";

                  return (
                    <div
                      key={doc.id || idx}
                      className={`p-5 rounded-2xl border transition-all ${isEditMode ? "bg-amber-500/5 border-amber-200" : "bg-slate-50/70 hover:bg-white border-slate-200 hover:shadow-md"
                        }`}
                    >
                      {isEditMode ? (
                        /* Edit mode card form */
                        <div className="space-y-3">
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">Document #{idx + 1}</span>
                            <button
                              type="button"
                              onClick={() => removeDocument(idx)}
                              className="text-red-500 hover:bg-red-100 p-1 rounded-lg transition"
                              title="Delete document"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Document Title</label>
                            <input
                              className="w-full bg-white border border-slate-200 p-2 rounded-xl text-xs font-semibold outline-none focus:border-amber-400"
                              value={doc.title}
                              onChange={(e) => updateDocument(idx, { title: e.target.value })}
                              placeholder="e.g. Resume / CV 2026"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Category</label>
                            <select
                              className="w-full bg-white border border-slate-200 p-2 rounded-xl text-xs font-semibold outline-none focus:border-amber-400"
                              value={doc.category}
                              onChange={(e) => updateDocument(idx, { category: e.target.value })}
                            >
                              <option value="Resume/CV">Resume / CV</option>
                              <option value="Certificate">Certificate</option>
                              <option value="Publication">Publication</option>
                              <option value="Experience Letter">Experience Letter</option>
                              <option value="Other">Other Document</option>
                            </select>
                          </div>

                          <div className="pt-1">
                            <ItemDocUploader
                              docUrl={doc.document_url}
                              onUpload={(url) => updateDocument(idx, { document_url: url })}
                              onRemove={() => updateDocument(idx, { document_url: "" })}
                              isEditMode={true}
                              deptId={deptId || "general"}
                              facultyName={editState.name}
                            />
                          </div>
                        </div>
                      ) : (
                        /* Normal view mode card */
                        <div className="flex items-start justify-between gap-4 h-full">
                          <div className="flex items-start gap-3 min-w-0 flex-1">
                            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-700 flex items-center justify-center shrink-0 shadow-xs">
                              {doc.document_url?.endsWith(".pdf") ? (
                                <FileText className="text-red-500" size={20} />
                              ) : (
                                <File className="text-blue-500" size={20} />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border mb-1 ${categoryBadgeColor}`}>
                                {doc.category || "Document"}
                              </span>
                              <h4 className="text-sm font-bold text-slate-900 leading-snug truncate">
                                {doc.title}
                              </h4>
                              {doc.uploaded_at && (
                                <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                                  Updated: {doc.uploaded_at}
                                </p>
                              )}
                            </div>
                          </div>

                          {hasDoc ? (
                            <a
                              href={assetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-3 py-2 rounded-xl shadow-xs transition hover:shadow shrink-0"
                            >
                              <span>View Doc</span>
                              <ExternalLink size={12} />
                            </a>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">No file attached</span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* --- Tab 9: Books --- */}
        {activeTab === "books" && (
          <div className="space-y-6">
            <h3 className="text-xl font-extrabold text-[#0F294A] border-b pb-3 border-slate-200">9. Books</h3>
            {books.map((book) => (
              <figure key={book.isbn} className="bg-slate-50/80 border border-slate-200/80 rounded-2xl overflow-hidden">
                <a href={book.url} target="_blank" rel="noopener noreferrer" className="relative block group">
                  <img src={book.cover} alt={book.alt} loading="lazy" className="w-full h-auto" />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 flex flex-col justify-end gap-3 p-5 sm:p-8 bg-linear-to-t from-[#0F294A]/97 via-[#0F294A]/92 to-[#0F294A]/80 text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-300"
                  >
                    <span className="text-[11px] font-black uppercase tracking-[0.2em] text-sky-200">About this book</span>
                    <span className="text-sm sm:text-base leading-relaxed max-w-3xl">{book.description}</span>
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-sky-200">
                      View on Springer Nature Link <ExternalLink size={14} />
                    </span>
                  </span>
                </a>
                <figcaption className="p-4 sm:p-5 space-y-1 text-sm text-slate-700 leading-relaxed">
                  <a href={book.url} target="_blank" rel="noopener noreferrer" className="block text-base font-extrabold text-[#0F294A] hover:text-blue-700 hover:underline">
                    {book.title}
                  </a>
                  <div>{book.editors}</div>
                  <p className="py-1 [@media(hover:hover)]:sr-only">{book.description}</p>
                  <div>{book.publisher} · {book.series}</div>
                  <div>
                    ISBN {book.isbn} ·{" "}
                    <a href={book.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-900 underline underline-offset-2">
                      Available on Springer Nature Link <ExternalLink size={12} />
                    </a>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const KEY_TERMS_RE =
  /(https?:\/\/[^\s|]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|Associate Professor|Senior Assistant Professor|Assistant Professor|Head of the Department \(HOD\)|Program Coordinator|ACM Student Branch Coordinator|Chief Editor|PGCPAITL|Ph\.D\. \(CSE\)|M\.Tech|AMIE|Prof\. Rajib Mall|IIT Kharagpur|JNTU-GV(?: CEV\(A\))?|JNT University Kakinada|ANITS|Andhra University|SCI Indexed|Impact Factor:\s*\d+(?:\.\d+)?|DOI:\s*[^\s)]+|ISSN:\s*[^\s,)]+|ORCID|Springer(?: Nature Switzerland)?|Swarm and Evolutionary Computation|IEEE Transactions on Systems, Man & Cybernetics|ScienceDirect|IET Software|ACM SIGSOFT Software Engineering Notes|0000-0002-0613-9893)/g;

/** Highlights URLs, emails, designations, honors, and key bibliometric terms in bio/qualification text. */
function highlightKeyTerms(text: string): React.ReactNode {
  if (!text) return text;
  const parts = text.split(KEY_TERMS_RE);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (/^https?:\/\//.test(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-blue-700 hover:text-blue-900 underline underline-offset-2 break-all"
        >
          {part}
        </a>
      );
    }
    if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(part)) {
      return (
        <a
          key={idx}
          href={`mailto:${part}`}
          className="font-semibold text-blue-700 hover:text-blue-900 underline underline-offset-2"
        >
          {part}
        </a>
      );
    }
    if (/^(SCI Indexed|Impact Factor:\s*\d+(?:\.\d+)?)$/i.test(part)) {
      return (
        <span
          key={idx}
          className="inline-block px-2 py-0.5 mx-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 font-bold text-xs"
        >
          {part}
        </span>
      );
    }
    if (idx % 2 === 1) {
      return (
        <strong key={idx} className="font-bold text-[#0F294A]">
          {part}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function formatBiographyLine(line: string): React.ReactNode {
  // Bold short leading labels like "Email:", "May 2024 – Present:", "Teaching:", "Book:", "Chapter:"
  const colonIdx = line.indexOf(":");
  if (colonIdx > 0 && colonIdx <= 34) {
    const prefix = line.slice(0, colonIdx);
    const rest = line.slice(colonIdx + 1);
    if (!/^https?$/i.test(prefix.trim()) && !/^\d+\.\s/.test(prefix) && rest.trim().length > 0) {
      return (
        <>
          <span className="font-extrabold text-[#0F294A] bg-blue-50/90 border border-blue-100 px-2 py-0.5 rounded-md mr-1.5 inline-block">
            {prefix.trim()}:
          </span>
          <span>{highlightKeyTerms(rest.trimStart())}</span>
        </>
      );
    }
  }
  return highlightKeyTerms(line);
}

function BiographyRenderer({ text }: { text: string }) {
  const blocks = (text || "")
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="bg-slate-100/75 border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-4">
      {blocks.map((block, bIdx) => {
        const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
        const first = lines[0] || "";
        const isHeading =
          lines.length > 1 &&
          !first.startsWith("•") &&
          !/^\d+\./.test(first) &&
          first === first.toUpperCase() &&
          /[A-Z]{3,}/.test(first);

        const heading = isHeading ? first : null;
        const bodyLines = isHeading ? lines.slice(1) : lines;

        return (
          <div
            key={bIdx}
            className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3"
          >
            {heading && (
              <div className="flex items-center gap-2.5 border-b border-slate-200/80 pb-2.5">
                <span className="w-1.5 h-5 rounded-full bg-blue-600 shrink-0" />
                <h4 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#0F387A]">
                  {heading}
                </h4>
              </div>
            )}
            <div className="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
              {bodyLines.map((line, lIdx) => {
                if (line.startsWith("•")) {
                  const content = line.replace(/^•\s*/, "");
                  return (
                    <div key={lIdx} className="flex items-start gap-2.5">
                      <span className="w-2 h-2 rounded-full bg-blue-600 mt-2 shrink-0" />
                      <div className="flex-1 min-w-0">{formatBiographyLine(content)}</div>
                    </div>
                  );
                }
                const numMatch = line.match(/^(\d+)\.\s+(.*)$/);
                if (numMatch) {
                  return (
                    <div key={lIdx} className="flex items-start gap-2.5 pt-0.5">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[#0F387A] font-extrabold text-[11px] shrink-0 mt-0.5">
                        {numMatch[1].padStart(2, "0")}
                      </span>
                      <div className="flex-1 min-w-0">{highlightKeyTerms(numMatch[2])}</div>
                    </div>
                  );
                }
                return <p key={lIdx}>{formatBiographyLine(line)}</p>;
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function FacultyLoginPanel({
  facultyId,
  currentEmail,
}: {
  facultyId: number;
  currentEmail: string;
}) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState(currentEmail);
  const [password, setPassword] = useState("");

  useEffect(() => {
    setEmail(currentEmail);
  }, [currentEmail]);

  const mutation = useMutation({
    mutationFn: () =>
      setFacultyCredentials({
        data: { facultyId, email, newPassword: password },
      }),
    onSuccess: () => {
      toast.success("Faculty portal login updated.");
      setPassword("");
      setOpen(false);
    },
    onError: (err: any) => toast.error(err?.message || "Failed to update login."),
  });

  return (
    <div className="rounded-2xl border border-teal-200 bg-teal-50/40 p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center shrink-0">
            <KeyRound size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-ink">Faculty portal login</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {currentEmail
                ? `Current login: ${currentEmail}`
                : "No portal login set yet. Create email and password so this faculty can sign in."}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="text-xs font-bold text-teal-800 bg-white border border-teal-200 px-3 py-2 rounded-xl hover:bg-teal-50 transition-colors shrink-0"
        >
          {open ? "Close" : currentEmail ? "Reset login" : "Set login"}
        </button>
      </div>

      {open && (
        <form
          className="grid gap-3 sm:grid-cols-2 bg-white/80 border border-teal-100 rounded-xl p-4"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Login email</label>
            <TextInput
              accent="faculty"
              type="email"
              icon={Mail}
              value={email}
              onChange={setEmail}
              required
              placeholder="name@jntugv.edu.in"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Temporary password</label>
            <PasswordInput
              accent="faculty"
              value={password}
              onChange={setPassword}
              required
              showStrength
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={mutation.isPending || password.length < 8}
              className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold disabled:opacity-50"
            >
              {mutation.isPending ? "Saving…" : "Save portal credentials"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function FacultySelfAccountPanel({ currentEmail }: { currentEmail: string }) {
  const { changeCredentials } = useFaculty();
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error("Enter your current password.");
      return;
    }
    if (!newEmail.trim() && !newPassword.trim()) {
      toast.error("Enter a new email or a new password to update.");
      return;
    }
    if (newPassword && newPassword.length < 8) {
      toast.error("New password must be at least 8 characters.");
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      toast.error("New password and confirmation do not match.");
      return;
    }

    setSaving(true);
    try {
      await changeCredentials(
        currentPassword,
        newEmail.trim() || undefined,
        newPassword.trim() || undefined,
      );
      toast.success("Password and account credentials updated.");
      setCurrentPassword("");
      setNewEmail("");
      setNewPassword("");
      setConfirmPassword("");
      setOpen(false);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update password.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-teal-200 bg-teal-50/40 p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center shrink-0">
            <KeyRound size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-ink">Your Account & Password</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {currentEmail
                ? `Signed in with ${currentEmail}. You can edit your password or login email below.`
                : "Update your faculty portal password or login email."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="text-xs font-bold text-teal-800 bg-white border border-teal-200 px-3 py-2 rounded-xl hover:bg-teal-50 transition-colors cursor-pointer"
          >
            {open ? "Close" : "Change Password"}
          </button>
          <Link
            to="/faculty-account-settings"
            className="text-xs font-bold text-slate-600 bg-white border border-slate-200 px-3 py-2 rounded-xl hover:bg-slate-50 transition-colors"
          >
            Full Settings
          </Link>
        </div>
      </div>

      {open && (
        <form
          className="grid gap-3 sm:grid-cols-2 bg-white/90 border border-teal-100 rounded-xl p-4"
          onSubmit={handleSubmit}
        >
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Current password *</label>
            <PasswordInput
              accent="faculty"
              value={currentPassword}
              onChange={setCurrentPassword}
              required
              placeholder="Enter current password"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">New login email (optional)</label>
            <TextInput
              accent="faculty"
              type="email"
              icon={Mail}
              value={newEmail}
              onChange={setNewEmail}
              placeholder={currentEmail || "Leave blank to keep current"}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">New password</label>
            <PasswordInput
              accent="faculty"
              value={newPassword}
              onChange={setNewPassword}
              showStrength
              placeholder="Min 8 characters (optional)"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Confirm new password</label>
            <PasswordInput
              accent="faculty"
              value={confirmPassword}
              onChange={setConfirmPassword}
              required={Boolean(newPassword)}
              placeholder="Re-enter new password"
            />
          </div>
          {newPassword && (
            <div className="sm:col-span-2">
              <PasswordRulesChecklist password={newPassword} minLength={8} />
            </div>
          )}
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Updating…" : "Update Password / Email"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
