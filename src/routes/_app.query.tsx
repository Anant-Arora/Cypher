import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { CaseFileCard } from "@/components/CaseFileCard";
import { api, detectLanguage, LANGUAGES, scriptFontClass, type DocumentRecord, type QueryResult } from "@/services/api";
import { Search, Loader2 } from "lucide-react";

const DEFAULT_QUERY = "Who is the broker referenced as A.M. and what channels are described?";
const QUERY_TEXT_KEY = "drishti_last_query_text";
const QUERY_RESULT_KEY = "drishti_last_query_result";

function readStoredQuery(): string {
  if (typeof window === "undefined") return DEFAULT_QUERY;
  return localStorage.getItem(QUERY_TEXT_KEY) ?? DEFAULT_QUERY;
}

function readStoredResult(): QueryResult | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(QUERY_RESULT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as QueryResult;
  } catch {
    return null;
  }
}

export const Route = createFileRoute("/_app/query")({
  head: () => ({ meta: [{ title: "Query Console — Cypher" }] }),
  component: QueryConsole,
});

function QueryConsole() {
  const [query, setQuery] = useState(readStoredQuery);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<QueryResult | null>(readStoredResult);
  const [docs, setDocs] = useState<DocumentRecord[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<string>("all");

  useEffect(() => {
    api.getDocuments().then(setDocs);
  }, []);

  useEffect(() => {
    localStorage.setItem(QUERY_TEXT_KEY, query);
  }, [query]);

  useEffect(() => {
    if (result) {
      localStorage.setItem(QUERY_RESULT_KEY, JSON.stringify(result));
    }
  }, [result]);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    const docId = selectedDoc === "all" ? undefined : selectedDoc;
    const r = await api.submitQuery(query, docId);
    setResult(r);
    setLoading(false);
  }

  // Find the selected document object from the documents state array
  const currentDoc = docs.find((d) => d.id === selectedDoc);

  // Priority logic for document language selection vs fallback query string detection
  const detected = result?.detectedLanguage 
    ?? (selectedDoc !== "all" && currentDoc ? currentDoc.language : detectLanguage(query));
  
  const meta = LANGUAGES.find((l) => l.code === detected) || { name: detected, native: detected };

  const renderAnswer = (answer: string) =>
    answer.split(/(\[\d+\])/g).map((part, i) => {
      const m = part.match(/^\[(\d+)\]$/);
      if (m) return <sup key={i}><a href={`#src-${m[1]}`} className="text-cyan-400 font-semibold mx-0.5 hover:underline">[{m[1]}]</a></sup>;
      return <span key={i}>{part}</span>;
    });

  return (
    <div className="space-y-8">
      <PageHeader 
        eyebrow="Retrieval" 
        title="Query Console" 
        description="Ask in any indexed language. The corpus answer is grounded in cited source documents." 
      />
      
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-6">

        {/* Query Input Glass Form */}
        <form onSubmit={run} className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl p-6 space-y-4 shadow-xl text-white">
          <div className="flex items-center gap-3">
            <label className="text-xs uppercase tracking-wider text-slate-300 font-medium shrink-0">Document:</label>
            <select
              value={selectedDoc}
              onChange={(e) => setSelectedDoc(e.target.value)}
              className="text-sm border border-white/15 bg-slate-950/60 text-white rounded-xl px-4 py-2 flex-1 min-w-0 focus:border-cyan-500 outline-none transition-all cursor-pointer"
            >
              <option value="all" className="bg-slate-900 text-white">Search all documents</option>
              {docs.map((d) => (
                <option key={d.id} value={d.id} className="bg-slate-900 text-white">{d.title} ({d.language})</option>
              ))}
            </select>
          </div>

          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            rows={3}
            className={`w-full bg-slate-950/60 border border-white/15 rounded-xl p-4 text-sm text-white placeholder:text-slate-500 resize-none focus:outline-none focus:border-cyan-500 transition-all ${scriptFontClass(detected)}`}
            dir={(meta as any)?.script === "arabic" ? "rtl" : "ltr"}
            placeholder="Ask a question — हिन्दी, English, اُردُو, தமிழ், বাংলা…"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
            <div className="flex items-center gap-2 text-xs">
              <span className="px-3 py-1.5 rounded-lg border border-white/10 bg-white/5 text-slate-300 uppercase tracking-wider font-medium">
                Detected: {meta?.name} · {(meta as any)?.native || meta?.name}
              </span>
              <span className="text-slate-400 hidden sm:inline">Cross-language retrieval enabled</span>
            </div>

            <button 
              disabled={loading} 
              className="bg-cyan-600 hover:bg-cyan-500 text-white px-6 py-2.5 rounded-xl text-sm font-medium shadow-lg shadow-cyan-950/30 inline-flex items-center gap-2 disabled:opacity-60 transition-all cursor-pointer"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              {loading ? "Searching corpus…" : "Run query"}
            </button>
          </div>
        </form>

        {/* Results Section */}
        {result && (
          <div className="space-y-6">
            <section className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl shadow-xl overflow-hidden text-white">
              <header className="px-6 py-4 border-b border-white/10 bg-slate-950/30 flex items-center justify-between">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-cyan-400 font-semibold">Generated answer</div>
                  <div className="text-xs text-slate-400 mt-0.5">Query {result.id} · {new Date(result.generatedAt).toLocaleString()}</div>
                </div>
                <span className="text-[10px] uppercase tracking-wider px-3 py-1 border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 rounded-lg font-medium">
                  Grounded · {result.sources.length} sources
                </span>
              </header>
              <div className="p-6 text-base leading-relaxed text-slate-100 font-normal">
                {renderAnswer(result.answer)}
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-lg font-semibold text-white">Sources</h3>
              <div className="grid gap-3">
                {result.sources.map((s, i) => (
                  <div id={`src-${i + 1}`} key={s.documentId + i} className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl overflow-hidden shadow-xl">
                    <CaseFileCard source={s} index={i} />
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}