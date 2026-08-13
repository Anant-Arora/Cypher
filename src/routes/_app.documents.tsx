import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { api, LANGUAGES, scriptFontClass, type DocumentRecord } from "@/services/api";
import { Trash2, Search } from "lucide-react";

const ENTITY_COLORS: Record<string, string> = {
  person: "bg-purple-500/15 text-purple-300 border border-purple-500/40",
  org: "bg-cyan-500/15 text-cyan-300 border border-cyan-500/40",
  location: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/40",
  date: "bg-amber-500/15 text-amber-300 border border-amber-500/40",
};

export const Route = createFileRoute("/_app/documents")({
  head: () => ({ meta: [{ title: "Documents — Cypher" }] }),
  component: DocumentsPage,
});

function DocumentsPage() {
  const [docs, setDocs] = useState<DocumentRecord[]>([]);
  const [lang, setLang] = useState("all");
  const [type, setType] = useState("all");
  const [active, setActive] = useState<DocumentRecord | null>(null);

  const loadDocs = () => {
    api.getDocuments().then((d) => {
      setDocs(d);
      setActive((prev) => {
        const stillExists = prev ? d.find((x) => x.id === prev.id) : undefined;
        return stillExists ?? d[0] ?? null;
      });
    });
  };

  useEffect(() => { loadDocs(); }, []);

  const handleDelete = async (id: string, title: string) => {
    const confirmed = window.confirm(`Delete "${title}"? This cannot be undone.`);
    if (!confirmed) return;
    await api.deleteDocument(id);
    loadDocs();
  };

  const filtered = useMemo(() => docs.filter((d) => (lang === "all" || d.language === lang) && (type === "all" || d.sourceType === type)), [docs, lang, type]);

  return (
    <div className="space-y-8">
      <PageHeader 
        eyebrow="Corpus" 
        title="Document Explorer" 
        description="Filter and inspect ingested documents with entity annotations." 
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 grid lg:grid-cols-[1fr_1.4fr] gap-6 text-white">
        
        {/* Left Column: Filter and Document List */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl shadow-xl overflow-hidden flex flex-col">
          
          {/* Filter Bar */}
          <div className="p-4 border-b border-white/10 bg-slate-950/30 flex flex-wrap items-center gap-3">
            <select 
              value={lang} 
              onChange={(e) => setLang(e.target.value)} 
              className="text-xs border border-white/15 bg-slate-950/60 text-white rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500 transition-all cursor-pointer"
            >
              <option value="all" className="bg-slate-900">All languages</option>
              {LANGUAGES.map((l) => <option key={l.code} value={l.code} className="bg-slate-900">{l.name} · {l.native}</option>)}
            </select>
            
            <select 
              value={type} 
              onChange={(e) => setType(e.target.value)} 
              className="text-xs border border-white/15 bg-slate-950/60 text-white rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500 transition-all cursor-pointer"
            >
              <option value="all" className="bg-slate-900">All source types</option>
              {["news", "report", "transcript", "social", "leaked-cable", "academic"].map((t) => <option key={t} value={t} className="bg-slate-900">{t}</option>)}
            </select>

            <span className="text-xs text-slate-400 ml-auto font-mono">{filtered.length} of {docs.length}</span>
          </div>

          {/* List items */}
          <ul className="divide-y divide-white/10 max-h-[70vh] overflow-y-auto">
            {filtered.length === 0 && (
              <li className="p-6 text-center text-sm text-slate-400 italic">No documents match the filter criteria.</li>
            )}
            {filtered.map((d) => {
              const meta = LANGUAGES.find((l) => l.code === d.language)!;
              const isActive = active?.id === d.id;
              return (
                <li key={d.id} className={`flex items-center gap-1 transition-all ${isActive ? "bg-cyan-600/15 border-l-4 border-cyan-500" : "hover:bg-white/5"}`}>
                  <button onClick={() => setActive(d)} className="flex-1 text-left px-5 py-3.5 min-w-0">
                    <div className="flex items-start gap-3">
                      <span className="font-mono text-[11px] text-cyan-400 mt-0.5">{d.id}</span>
                      <div className="flex-1 min-w-0">
                        <div className={`text-sm font-semibold text-white truncate ${scriptFontClass(d.language)}`}>{d.title}</div>
                        <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 border border-white/10 rounded-md bg-white/5 text-slate-300 font-medium">{meta?.name ?? d.language}</span>
                          <span>· {d.sourceType}</span>
                          <span>· {d.date}</span>
                        </div>
                      </div>
                    </div>
                  </button>
                  <button
                    onClick={() => handleDelete(d.id, d.title)}
                    title="Delete document"
                    className="p-2.5 mr-3 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Right Column: Document Details View */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl shadow-xl overflow-hidden flex flex-col">
          {active ? <DocView doc={active} onDelete={() => handleDelete(active.id, active.title)} /> : <div className="p-12 text-center text-slate-400 my-auto">Select a document to inspect details</div>}
        </div>
      </div>
    </div>
  );
}

function DocView({ doc, onDelete }: { doc: DocumentRecord; onDelete: () => void }) {
  const meta = LANGUAGES.find((l) => l.code === doc.language);
  return (
    <article className="p-6 sm:p-8 space-y-6 text-white">
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-cyan-400 font-semibold">{doc.id} · {meta?.name ?? doc.language} · {doc.sourceType}</div>
          <h2 className={`text-2xl font-bold text-white mt-1 ${scriptFontClass(doc.language)}`}>{doc.title}</h2>
          <div className="text-xs text-slate-400 mt-1">{doc.pages} pages · captured {doc.date} · ingested {new Date(doc.ingested).toLocaleString()}</div>
        </div>
        <button
          onClick={onDelete}
          className="flex items-center gap-1.5 text-xs px-3.5 py-2.5 border border-rose-500/30 bg-rose-500/10 text-rose-300 rounded-xl hover:bg-rose-500/20 shrink-0 font-medium transition-all"
        >
          <Trash2 className="h-3.5 w-3.5" /> Delete
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <span className="text-slate-400 uppercase tracking-wider font-semibold">Entities:</span>
        {(["person", "org", "location", "date"] as const).map((k) => (
          <span key={k} className={`px-2.5 py-1 rounded-lg uppercase tracking-wider text-[10px] font-semibold ${ENTITY_COLORS[k]}`}>{k}</span>
        ))}
      </div>

      <div className="pt-2">
        {doc.summary ? (
          <ul className="space-y-2.5 list-disc list-outside pl-5 text-sm text-slate-200 leading-relaxed font-normal">
            {doc.summary.split("\n").filter(Boolean).map((point, i) => (
              <li key={i}>{point}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-300 leading-relaxed">{doc.excerpt || "No summary available for this document record."}</p>
        )}
      </div>

      {doc.excerptOriginal && (
        <p className={`mt-4 text-sm leading-relaxed border-l-2 border-cyan-400 pl-4 py-2 bg-slate-950/40 rounded-r-xl text-slate-300 ${scriptFontClass(doc.language)}`}
           dir={meta?.script === "arabic" ? "rtl" : "ltr"}>
          {doc.excerptOriginal}
        </p>
      )}
    </article>
  );
}