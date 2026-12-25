import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Search, ArrowUpRight, BookOpen } from "lucide-react";
import { api, type DocumentRecord, type QueryResult } from "@/services/api";

export const Route = createFileRoute("/_app/query")({
  head: () => ({ meta: [{ title: "Evidence studio · Cypher" }] }),
  component: QueryConsole,
});

function QueryConsole() {
  const [docs,setDocs] = useState<DocumentRecord[]>([]);
  const [scope,setScope] = useState("");
  const [q,setQ] = useState("");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [result,setResult] = useState<QueryResult | null>(null);
  const [selected,setSelected] = useState(0);
  useEffect(() => {
    setQ(sessionStorage.getItem("cypher-draft") || "");
    sessionStorage.removeItem("cypher-draft");
    api.getDocuments().then(setDocs).catch(()=>setError("Unable to load the library. Check the API connection."));
  }, []);
  async function run(e: FormEvent) {
    e.preventDefault();
    if (!q.trim() || busy) return;
    setBusy(true); setError(""); setResult(null); setSelected(0);
    try { setResult(await api.submitQuery(q.trim(), scope || undefined)); }
    catch { setError("Search unavailable. Check the index and try again."); }
    finally { setBusy(false); }
  }
  const hit = result?.sources[selected];
  return <div className="studio">
    <div className="eyeline">Cypher &nbsp; / &nbsp; Document research</div>
    <h1>Evidence studio</h1>
    <p>Search across languages and inspect the source behind each excerpt.</p>
    <form onSubmit={run}>
      <textarea dir="auto" disabled={busy} aria-label="Search question" maxLength={1500}
        value={q} onChange={e=>setQ(e.target.value)} placeholder="What would you like to find?"
        onKeyDown={e=>{if(e.key==="Enter" && (e.ctrlKey || e.metaKey)) e.currentTarget.form?.requestSubmit();}}/>
      <div className="controls">
        <select aria-label="Document scope" disabled={busy} value={scope} onChange={e=>{setScope(e.target.value);setResult(null);}}>
          <option value="">All documents ({docs.length})</option>
          {docs.map(d=><option key={d.id} value={d.id}>{d.title}</option>)}
        </select>
        <button disabled={busy || !q.trim()}><Search size={17}/>{busy?"Searching…":"Search library"}</button>
      </div>
    </form>
    {error && <p role="alert">{error}</p>}
    {result ? <>
      <section aria-live="polite"><div className="eyeline">Extracted passages · {result.detectedLanguage}</div>
        <h2 dir="auto">{result.query}</h2>
        {result.answer.split("\n\n").map((line,i)=><p key={i} dir="auto">{line}</p>)}
      </section>
      {hit && <div className="reader">
        <div><h3>Sources · {result.sources.length}</h3>{result.sources.map((s,i)=>
          <button key={i} aria-pressed={selected===i} onClick={()=>setSelected(i)}>
            <span>[{i+1}] {s.documentTitle}</span><ArrowUpRight size={16}/>
          </button>)}</div>
        <article><div className="eyeline">{hit.language} · Passage {selected+1}</div>
          <h2>{hit.documentTitle}</h2><p dir="auto">{hit.snippet}</p>
          <footer>Keyword rank {hit.keywordRank ?? "—"} · Semantic rank {hit.semanticRank ?? "—"}</footer>
        </article>
      </div>}
    </> : !busy && <section><BookOpen size={22}/><h2>Library</h2>
      <p>Choose a document to narrow your search, or search the entire index.</p>
      {docs.slice(0,5).map(d=><button key={d.id} onClick={()=>setScope(d.id)} aria-pressed={scope===d.id}>{d.title}<span>{d.language}</span></button>)}
    </section>}
  </div>;
}
