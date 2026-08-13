import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { api, type Edge, type Entity, type DocumentRecord } from "@/services/api";

const TYPE_COLOR: Record<Entity["type"], string> = {
  person: "var(--entity-person)",
  org: "var(--entity-org)",
  location: "var(--entity-location)",
  date: "var(--entity-date)",
};

export const Route = createFileRoute("/_app/entities")({
  head: () => ({ meta: [{ title: "Entities — Cypher" }] }),
  component: EntitiesPage,
});

function EntitiesPage() {
  const [docs, setDocs] = useState<DocumentRecord[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<string>("all");
  const [data, setData] = useState<{ entities: Entity[]; edges: Edge[] } | null>(null);
  const [active, setActive] = useState<Entity | null>(null);

  useEffect(() => {
    api.getDocuments().then(setDocs);
  }, []);

  useEffect(() => {
    const filter = selectedDoc === "all" ? undefined : selectedDoc;
    api.getEntities(filter).then((d) => { setData(d); setActive(d.entities[0] ?? null); });
  }, [selectedDoc]);

  if (!data) return null;

  const cx = 400, cy = 380, r = 300;
  const n = data.entities.length || 1;
  const pos = new Map(data.entities.map((e, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return [e.id, { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, angle: a }] as const;
  }));

  const visibleEdges = [...data.edges].sort((a, b) => b.weight - a.weight).slice(0, 20);

  return (
    <div className="space-y-8">
      <PageHeader 
        eyebrow="Network" 
        title="Entities & Relationships" 
        description="Co-occurrence graph derived from the ingested corpus." 
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6 text-white">

        {/* Filter Bar */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl p-4 shadow-xl flex items-center gap-3 w-fit">
          <label className="text-xs uppercase tracking-wider text-slate-400 font-semibold shrink-0">Document:</label>
          <select
            value={selectedDoc}
            onChange={(e) => setSelectedDoc(e.target.value)}
            className="text-sm border border-white/15 bg-slate-950/60 text-white rounded-xl px-4 py-2 focus:outline-none focus:border-cyan-500 transition-all cursor-pointer"
          >
            <option value="all" className="bg-slate-900">All documents ({docs.length})</option>
            {docs.map((d) => (
              <option key={d.id} value={d.id} className="bg-slate-900">{d.title}</option>
            ))}
          </select>
        </div>

        {/* Main Graph & Sidebar Grid */}
        <div className="grid lg:grid-cols-[1.6fr_1fr] gap-6">
          
          {/* Graph View Container */}
          <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl p-4 shadow-xl overflow-auto flex flex-col justify-between">
            {data.entities.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-sm">No entities found for this selection.</div>
            ) : (
              <svg viewBox="0 0 800 760" className="w-full h-auto" style={{ minWidth: 600 }}>
                {visibleEdges.map((e, i) => {
                  const a = pos.get(e.from), b = pos.get(e.to);
                  if (!a || !b) return null;
                  const isConnectedToActive = active && (e.from === active.id || e.to === active.id);
                  return (
                    <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                      stroke="currentColor"
                      strokeOpacity={isConnectedToActive ? 0.8 : 0.1}
                      strokeWidth={isConnectedToActive ? 2.5 : 1}
                      className={isConnectedToActive ? "text-cyan-400" : "text-slate-600"} />
                  );
                })}
                {data.entities.map((e) => {
                  const p = pos.get(e.id)!;
                  const isActive = active?.id === e.id;
                  const labelDx = Math.cos(p.angle) * 14;
                  const labelDy = Math.sin(p.angle) >= 0 ? 34 : -22;
                  const anchor = Math.cos(p.angle) > 0.3 ? "start" : Math.cos(p.angle) < -0.3 ? "end" : "middle";
                  return (
                    <g key={e.id} className="cursor-pointer group" onClick={() => setActive(e)}>
                      <circle 
                        cx={p.x} cy={p.y} 
                        r={isActive ? 18 : 10 + Math.min(6, e.mentions)} 
                        fill={`color-mix(in oklab, ${TYPE_COLOR[e.type]} 35%, transparent)`} 
                        stroke={TYPE_COLOR[e.type]} 
                        strokeWidth={isActive ? 3 : 1.5} 
                        className="transition-all"
                      />
                      <text x={p.x + labelDx} y={p.y + labelDy} textAnchor={anchor} fontSize="11" className="fill-slate-200 font-semibold drop-shadow-md">
                        {e.name.length > 24 ? e.name.slice(0, 22) + "…" : e.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}

            {/* Legend */}
            <div className="px-4 py-3 mt-4 border-t border-white/10 bg-slate-950/30 rounded-xl flex flex-wrap gap-4 text-xs uppercase tracking-wider font-semibold text-slate-300">
              {(["person", "org", "location", "date"] as const).map((t) => (
                <span key={t} className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full shadow-sm" style={{ background: TYPE_COLOR[t] }} />
                  {t}
                </span>
              ))}
            </div>
          </div>

          {/* Sidebar Details Panel */}
          <aside className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
            {active ? (
              <div className="space-y-4">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-cyan-400 font-semibold">{active.type}</div>
                  <h3 className="text-2xl font-bold text-white mt-1">{active.name}</h3>
                  <div className="text-xs text-slate-400 mt-1">{active.mentions} mentions across corpus</div>
                </div>

                {active.aliases && (
                  <div className="text-sm bg-slate-950/40 border border-white/5 p-3 rounded-xl">
                    <span className="text-slate-400 text-xs uppercase tracking-wider font-semibold block mb-1">Aliases</span>
                    <span className="text-slate-200">{active.aliases.join(", ")}</span>
                  </div>
                )}

                {active.summary && (
                  <p className="text-sm leading-relaxed text-slate-200 bg-slate-950/40 border border-white/5 p-4 rounded-xl">
                    {active.summary}
                  </p>
                )}

                <div className="pt-2">
                  <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold mb-2">Connected to</div>
                  <ul className="space-y-2 max-h-64 overflow-auto pr-1">
                    {data.edges.filter((e) => e.from === active.id || e.to === active.id).map((e, i) => {
                      const other = data.entities.find((x) => x.id === (e.from === active.id ? e.to : e.from));
                      if (!other) return null;
                      return (
                        <li key={i} className="flex items-center justify-between text-sm border-b border-white/10 pb-2">
                          <span className="flex items-center gap-2 text-slate-200">
                            <span className="h-2.5 w-2.5 rounded-full inline-block" style={{ background: TYPE_COLOR[other.type] }} />
                            {other.name}
                          </span>
                          <span className="text-xs font-mono text-cyan-400">co-occurs · {e.weight}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="text-center text-slate-400 text-sm my-auto">Select an entity node to inspect details.</div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}