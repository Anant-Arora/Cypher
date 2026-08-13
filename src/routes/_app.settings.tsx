import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { api, LANGUAGES, type AuditEntry, scriptFontClass } from "@/services/api";

export const Route = createFileRoute("/_app/settings")({
  head: () => ({ meta: [{ title: "Settings — Cypher" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const [queryLang, setQueryLang] = useState("all");
  const [audit, setAudit] = useState<AuditEntry[]>([]);

  useEffect(() => { api.getAuditLog().then(setAudit); }, []);

  const verified = LANGUAGES.filter((l) => l.tier === "verified");
  const supported = LANGUAGES.filter((l) => l.tier === "supported");

  return (
    <div className="space-y-8">
      <PageHeader 
        eyebrow="Configuration" 
        title="Settings" 
        description="Manage query language scopes and review system audit logs." 
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-6 text-white">

        {/* Query Language Preference Card */}
        <section className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl p-6 shadow-xl space-y-4">
          <div>
            <h3 className="text-lg font-semibold text-white">Query language preference</h3>
            <p className="text-xs text-slate-400 mt-0.5">Restrict retrieval scope. Two tiers reflect retrieval quality.</p>
          </div>

          <select 
            value={queryLang} 
            onChange={(e) => setQueryLang(e.target.value)} 
            className="w-full max-w-md bg-slate-950/60 border border-white/15 text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-cyan-500 transition-all cursor-pointer"
          >
            <option value="all" className="bg-slate-900">All languages (auto-detect)</option>
            <optgroup label="Verified" className="bg-slate-900 text-slate-400">
              {verified.map((l) => <option key={l.code} value={l.code} className="bg-slate-900 text-white">{l.name} · {l.native}</option>)}
            </optgroup>
            <optgroup label="Supported" className="bg-slate-900 text-slate-400">
              {supported.map((l) => <option key={l.code} value={l.code} className="bg-slate-900 text-white">{l.name} · {l.native}</option>)}
            </optgroup>
          </select>

          <div className="grid sm:grid-cols-2 gap-4 pt-2">
            <Tier title="Verified" tone="success" items={verified} />
            <Tier title="Supported" tone="accent" items={supported} />
          </div>
        </section>

        {/* Audit Log Card */}
        <section className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl shadow-xl overflow-hidden">
          <header className="px-6 py-4 border-b border-white/10 bg-slate-950/30 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">Audit log</h3>
            <span className="text-xs text-slate-400 font-mono">Past queries · {audit.length} entries</span>
          </header>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-[11px] uppercase tracking-wider text-slate-400 bg-slate-950/50 border-b border-white/10">
                <tr>
                  <th className="text-left px-6 py-3 font-semibold">Time</th>
                  <th className="text-left px-4 py-3 font-semibold">User</th>
                  <th className="text-left px-4 py-3 font-semibold">Role</th>
                  <th className="text-left px-4 py-3 font-semibold">Lang</th>
                  <th className="text-left px-4 py-3 font-semibold">Query</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {audit.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-sm text-slate-400 italic">
                      No audit entries recorded.
                    </td>
                  </tr>
                )}
                {audit.map((a) => (
                  <tr key={a.id} className="hover:bg-white/5 transition-all text-slate-200">
                    <td className="px-6 py-3.5 font-mono text-xs text-slate-400 whitespace-nowrap">{new Date(a.timestamp).toLocaleString()}</td>
                    <td className="px-4 py-3.5 text-xs text-white font-medium">{a.user}</td>
                    <td className="px-4 py-3.5 text-xs uppercase text-slate-300 font-mono">{a.role}</td>
                    <td className="px-4 py-3.5 text-xs uppercase text-cyan-400 font-mono">{a.language}</td>
                    <td className={`px-4 py-3.5 text-slate-200 ${scriptFontClass(a.language)}`}>{a.query}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

      </div>
    </div>
  );
}

function Tier({ title, tone, items }: { title: string; tone: "success" | "accent"; items: { code: string; name: string; native: string }[] }) {
  return (
    <div className="border border-white/10 rounded-xl p-4 bg-slate-950/40 backdrop-blur-sm">
      <div className="flex items-center justify-between">
        <h4 className="text-base font-semibold text-white">{title}</h4>
        <span className={`text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-lg border font-semibold ${
          tone === "success" 
            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" 
            : "border-cyan-500/40 bg-cyan-500/10 text-cyan-300"
        }`}>
          {items.length} languages
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {items.map((l) => (
          <span key={l.code} className="text-[11px] border border-white/10 bg-white/5 text-slate-300 px-2.5 py-1 rounded-lg font-medium">
            {l.name} · {l.native}
          </span>
        ))}
      </div>
    </div>
  );
}