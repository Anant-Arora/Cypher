import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { api, type CaseRecord, LANGUAGES } from "@/services/api";
import { Search, ArrowRight, CircleDot } from "lucide-react";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Cypher" }] }),
  component: Dashboard,
});

function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [health, setHealth] = useState<any>(null);
  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    api.getCorpusStats().then(setStats);
    api.getSystemHealth().then(setHealth);
    api.getCases().then(setCases);
  }, []);

  return (
    <div className="space-y-8">
      <PageHeader 
        eyebrow="Operations overview" 
        title="Research overview"
        description="Live state of the corpus, ingestion pipeline, and ongoing analyst caseload." 
      />
      
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">

        {/* Quick Query Glass Panel */}
        <section className="bg-slate-900/50 backdrop-blur-md border border-white/10 rounded-2xl overflow-hidden shadow-2xl text-white">
          <div className="p-6 sm:p-8 grid lg:grid-cols-[1.4fr_1fr] gap-6 items-end">
            <div>
              <div className="text-[11px] uppercase tracking-[0.18em] text-teal-400 font-semibold">Quick query</div>
              <h2 className="text-2xl font-bold tracking-wide mt-1 text-white">Ask the corpus, in any indexed language.</h2>
              <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); sessionStorage.setItem("cypher-draft",q); window.location.href = "/query"; }}>
                <div className="flex-1 flex items-center gap-2 bg-slate-950/60 border border-white/15 rounded-xl px-4">
                  <Search className="h-4 w-4 text-slate-400" />
                  <input 
                    value={q} 
                    onChange={(e) => setQ(e.target.value)} 
                    placeholder="Search a topic, title or phrase" 
                    className="flex-1 bg-transparent py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none" 
                  />
                </div>
                <button className="bg-teal-600 hover:bg-teal-500 text-white px-6 rounded-xl text-sm font-medium shadow-lg shadow-teal-950/30 transition-all">
                  Open
                </button>
              </form>
            </div>
            
            <div className="grid grid-cols-3 gap-3 text-sm">
              {health?.services?.map((s: any) => (
                <div key={s.name} className="bg-slate-950/40 border border-white/10 px-3 py-2.5 rounded-xl">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">{s.name}</div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <CircleDot className={`h-3 w-3 ${s.status === "ok" ? "text-emerald-400 animate-pulse" : "text-amber-400"}`} />
                    <span className="capitalize text-slate-200 text-xs font-semibold">{s.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Stat Cards Grid */}
        <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Stat label="Documents ingested" value={stats?.documents?.toLocaleString() ?? "—"} sub={`+${stats?.newToday ?? 0} today`} />
          <Stat label="Languages present" value={stats?.languagesPresent ?? "—"} sub={`${LANGUAGES.filter(l => l.tier === "verified").length} verified · ${LANGUAGES.filter(l => l.tier === "supported").length} supported`} />
          <Stat label="Upload storage" value={`${health?.indexSizeGB ?? "—"} GB`} sub={`Uptime ${health?.uptimeHours ?? 0} h`} />
          <Stat label="Last ingestion" value={stats?.lastIngestion ? new Date(stats.lastIngestion).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) : "—"} sub={stats?.lastIngestion ? new Date(stats.lastIngestion).toDateString() : ""} />
        </section>

        {/* Active Cases & Pipeline Section */}
        <section className="grid lg:grid-cols-[2fr_1fr] gap-6">
          
          {/* Active Cases Glass Card */}
          <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl shadow-xl overflow-hidden text-white">
            <header className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-slate-950/30">
              <h3 className="text-lg font-semibold text-white">Active cases</h3>
              <Link to="/cases" className="text-xs text-teal-400 hover:underline inline-flex items-center gap-1 font-medium">
                All cases <ArrowRight className="h-3 w-3" />
              </Link>
            </header>
            <ul className="divide-y divide-white/10">
              {cases.map((c) => (
                <li key={c.id} className="px-6 py-3.5 flex items-center gap-4 hover:bg-white/5 transition-all">
                  <span className="font-mono text-[11px] text-slate-400 w-14">{c.id}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-slate-100 font-medium truncate">{c.title}</div>
                    <div className="text-[11px] text-slate-400">{c.owner} · updated {c.updated}</div>
                  </div>
                  <span className={`text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-lg border font-medium ${
                    c.status === "open" ? "border-teal-500/40 bg-teal-500/10 text-teal-300" : 
                    c.status === "review" ? "border-teal-500/40 bg-teal-500/10 text-teal-300" : 
                    "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  }`}>
                    {c.status}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Pipeline at a glance Glass Card */}
          <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl shadow-xl p-6 text-white flex flex-col justify-between">
            <div>
              <h3 className="text-lg font-semibold text-white">Pipeline at a glance</h3>
              <p className="text-xs text-slate-400 mt-0.5">Live counts since 00:00 IST.</p>
              
              <dl className="mt-5 space-y-3 text-sm">
                {[
                  ["Queued", 7, "bg-slate-600"],
                  ["OCR in progress", 3, "bg-teal-500"],
                  ["Embedding", 4, "bg-indigo-500"],
                  ["Indexed today", 23, "bg-emerald-500"],
                ].map(([k, v, c]) => (
                  <div key={k as string} className="flex items-center gap-3">
                    <dt className="w-28 text-slate-300 text-xs">{k}</dt>
                    <div className="flex-1 h-2 bg-slate-950/60 rounded-full overflow-hidden border border-white/5">
                      <div className={`h-full ${c} rounded-full`} style={{ width: `${Math.min(100, (v as number) * 4)}%` }} />
                    </div>
                    <dd className="font-mono text-xs w-6 text-right text-slate-300">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10">
              <Link to="/admin" className="inline-flex items-center gap-1.5 text-xs text-teal-400 hover:text-teal-300 font-medium transition-all">
                Open ingestion panel <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

        </section>
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: any; sub?: string }) {
  return (
    <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl p-5 shadow-xl text-white">
      <div className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">{label}</div>
      <div className="text-4xl font-serif tracking-tight text-white mt-1.5">{value}</div>
      {sub && <div className="text-[11px] text-slate-400 mt-1">{sub}</div>}
    </div>
  );
}
