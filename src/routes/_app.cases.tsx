import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { api, type CaseRecord } from "@/services/api";
import { FileDown, Plus, CheckCircle2, X } from "lucide-react";

export const Route = createFileRoute("/_app/cases")({
  head: () => ({ meta: [{ title: "Cases — Cypher" }] }),
  component: CasesPage,
});

function CasesPage() {
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [active, setActive] = useState<CaseRecord | null>(null);
  const [exported, setExported] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [owner, setOwner] = useState("");
  const [status, setStatus] = useState<"open" | "review" | "closed">("open");
  const [summary, setSummary] = useState("");

  const loadCases = () => {
    api.getCases().then((c) => { setCases(c); if (c.length && !active) setActive(c[0]); });
  };

  useEffect(() => { loadCases(); }, []);

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    const newCase: CaseRecord = {
      id: "C-" + Math.floor(1000 + Math.random() * 9000),
      title,
      status,
      owner,
      updated: new Date().toISOString().slice(0, 10),
      summary,
      queries: [],
      findings: [],
    };
    await api.createCase(newCase);
    setTitle(""); setOwner(""); setSummary(""); setStatus("open");
    setShowForm(false);
    loadCases();
  };

  return (
    <div className="space-y-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex-1 min-w-[240px]">
            <PageHeader
              eyebrow="Workspace"
              title="Case Files"
              description="Manage ongoing investigation files, analyst findings, and export reports."
            />
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="text-xs bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2.5 rounded-xl font-medium shadow-lg shadow-cyan-950/30 inline-flex items-center gap-1.5 transition-all shrink-0"
          >
            <Plus className="h-3.5 w-3.5" /> New case
          </button>
        </div>
      </div>

      {/* New Case Modal Form */}
      {showForm && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={handleCreateCase} className="bg-slate-900/90 backdrop-blur-xl border border-white/10 rounded-2xl p-6 w-full max-w-md space-y-4 relative shadow-2xl text-white">
            <button type="button" onClick={() => setShowForm(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white">
              <X className="h-4 w-4" />
            </button>
            <h3 className="text-lg font-bold text-white">Create new case</h3>

            <div>
              <label className="block text-xs uppercase tracking-wider text-slate-300 mb-1">Title</label>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:border-cyan-500 outline-none" />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-slate-300 mb-1">Owner</label>
              <input required value={owner} onChange={(e) => setOwner(e.target.value)} className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:border-cyan-500 outline-none" />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-slate-300 mb-1">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as any)} className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:border-cyan-500 outline-none">
                <option value="open" className="bg-slate-900">Open</option>
                <option value="review" className="bg-slate-900">Review</option>
                <option value="closed" className="bg-slate-900">Closed</option>
              </select>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-slate-300 mb-1">Summary</label>
              <textarea required value={summary} onChange={(e) => setSummary(e.target.value)} className="w-full bg-slate-950/60 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:border-cyan-500 outline-none" rows={3} />
            </div>

            <button type="submit" className="w-full bg-cyan-600 hover:bg-cyan-500 text-white py-3 rounded-xl text-sm font-medium shadow-lg transition-all">
              Create case file
            </button>
          </form>
        </div>
      )}

      {/* Main Cases Content Layout */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid lg:grid-cols-[1fr_2fr] gap-6">

        {/* Cases List */}
        <ul className="space-y-3">
          {cases.length === 0 && <li className="text-sm text-slate-400 italic">No cases yet. Click "New case" to create one.</li>}
          {cases.map((c) => (
            <li key={c.id}>
              <button
                onClick={() => { setActive(c); setExported(false); }}
                className={`w-full text-left bg-slate-900/40 backdrop-blur-md border rounded-2xl p-4 transition-all ${
                  active?.id === c.id ? "border-cyan-500 bg-slate-900/60 shadow-lg" : "border-white/10 hover:border-white/30"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-slate-400">{c.id}</span>
                  <span className={`text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-lg border font-medium ${
                    c.status === "open" ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-300" :
                    c.status === "review" ? "border-purple-500/40 bg-purple-500/10 text-purple-300" :
                    "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  }`}>
                    {c.status}
                  </span>
                </div>
                <div className="mt-2 text-base font-semibold text-white">{c.title}</div>
                <div className="text-[11px] text-slate-400 mt-1">{c.owner} · updated {c.updated}</div>
              </button>
            </li>
          ))}
        </ul>

        {/* Active Case Detail View */}
        {active && (
          <article className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl p-6 shadow-xl text-white">
            <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-white/10">
              <div>
                <div className="text-[11px] uppercase tracking-widest text-cyan-400 font-semibold">{active.id} · {active.status}</div>
                <h2 className="text-2xl font-bold text-white mt-1">{active.title}</h2>
                <p className="text-xs text-slate-400 mt-1">{active.owner} · updated {active.updated}</p>
              </div>
              <button
                onClick={() => setExported(true)}
                className="text-xs bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2.5 rounded-xl font-medium shadow-lg inline-flex items-center gap-2 transition-all"
              >
                {exported ? <><CheckCircle2 className="h-3.5 w-3.5" /> Brief.pdf generated</> : <><FileDown className="h-3.5 w-3.5" /> Export as brief</>}
              </button>
            </div>

            <p className="mt-5 text-sm text-slate-200 leading-relaxed">{active.summary}</p>

            <section className="mt-6">
              <h3 className="text-base font-semibold text-white">Findings</h3>
              <ul className="mt-3 space-y-2">
                {active.findings.length === 0 && <li className="text-sm text-slate-400 italic">No findings recorded yet.</li>}
                {active.findings.map((f, i) => (
                  <li key={i} className="text-sm flex gap-3 bg-slate-950/40 border border-white/5 p-3 rounded-xl">
                    <span className="font-mono text-xs text-cyan-400 mt-0.5">F.{i + 1}</span>
                    <span className="text-slate-300">{f}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="mt-6">
              <h3 className="text-base font-semibold text-white">Attached queries</h3>
              {active.queries.length === 0
                ? <p className="text-sm text-slate-400 italic mt-2">No queries attached.</p>
                : <ul className="mt-3 space-y-2">{active.queries.map((q) => (
                    <li key={q} className="text-sm border border-white/10 rounded-xl px-4 py-3 bg-slate-950/40 flex items-center justify-between">
                      <span className="font-mono text-xs text-slate-200">{q}</span>
                      <span className="text-xs text-cyan-400">3 sources · 1 verified</span>
                    </li>
                  ))}</ul>}
            </section>
          </article>
        )}
      </div>
    </div>
  );
}