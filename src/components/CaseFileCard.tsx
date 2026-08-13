import type { CitationSource } from "@/services/api";
import { LANGUAGES, scriptFontClass } from "@/services/api";
import { useState } from "react";
import { FileText, Eye } from "lucide-react";

export function CaseFileCard({ source, index }: { source: CitationSource; index: number }) {
  const [showOriginal, setShowOriginal] = useState(false);
  const meta = LANGUAGES.find((l) => l.code === source.language)!;
  const verified = source.confidence >= 0.75;

  return (
    <article className="relative bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl shadow-xl text-white overflow-hidden">
      <div className={`absolute top-0 right-0 px-3 py-1.5 text-[10px] uppercase tracking-wider font-semibold rounded-bl-xl ${
        verified ? "bg-emerald-500/20 border-l border-b border-emerald-500/30 text-emerald-300" : "bg-amber-500/20 border-l border-b border-amber-500/30 text-amber-300"
      }`}>
        {verified ? "Verified source" : "Low confidence"}
      </div>

      <div className="p-6">
        <div className="flex items-start gap-3 flex-wrap">
          <span className="font-serif text-cyan-400 text-lg leading-none mt-0.5">[{index + 1}]</span>
          <div className="flex-1 min-w-0">
            <h4 className={`text-base font-bold text-white truncate ${scriptFontClass(source.language)}`}>
              {source.documentTitle}
            </h4>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400 uppercase tracking-wider mt-1.5">
              <span className="font-mono">{source.documentId}</span>
              <span>· page {source.page}</span>
              <span className="px-2 py-0.5 border border-white/10 rounded-lg normal-case tracking-normal bg-white/5 text-slate-300 font-medium">
                {meta.name} · {meta.native}
              </span>
              <span>· confidence {(source.confidence * 100).toFixed(0)}%</span>
            </div>
          </div>
        </div>

        <p className="mt-4 text-sm text-slate-200 leading-relaxed font-normal">
          {source.snippet}
        </p>

        {source.snippetOriginal && showOriginal && (
          <p className={`mt-3 text-sm text-slate-300 leading-relaxed border-l-2 border-cyan-400 pl-3 bg-slate-950/40 p-3 rounded-r-xl ${scriptFontClass(source.language)}`}
             dir={meta.script === "arabic" ? "rtl" : "ltr"}>
            {source.snippetOriginal}
          </p>
        )}

        <div className="mt-5 pt-4 border-t border-white/10 flex items-center gap-4 text-xs font-medium">
          <button className="inline-flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 transition-colors">
            <FileText className="h-3.5 w-3.5" /> View full document
          </button>
          
          {source.snippetOriginal && (
            <button 
              onClick={() => setShowOriginal((v) => !v)} 
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors"
            >
              <Eye className="h-3.5 w-3.5" /> {showOriginal ? "Hide" : "Show"} original script
            </button>
          )}
        </div>
      </div>
    </article>
  );
}