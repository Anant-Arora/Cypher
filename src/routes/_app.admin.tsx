import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { api, type IngestionJob } from "@/services/api";
import { UploadCloud, Loader2 } from "lucide-react";

const STAGES = ["queued", "ocr", "embedding", "indexed"] as const;

export const Route = createFileRoute("/_app/admin")({
  head: () => ({ meta: [{ title: "Ingestion — Cypher" }] }),
  component: AdminPage,
});

function AdminPage() {
  const [jobs, setJobs] = useState<IngestionJob[]>([]);
  const [drag, setDrag] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingFilenames, setUploadingFilenames] = useState<string[]>([]);

  useEffect(() => {
    api.getIngestionJobs().then(setJobs);
    const interval = setInterval(() => {
      api.getIngestionJobs().then(setJobs);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleUpload = (files: File[]) => {
    if (files.length === 0) return;
    setUploading(true);
    setUploadingFilenames(files.map((f) => f.name));

    Promise.all(files.map((f) => api.uploadDocument(f)))
      .then((newJobs) => {
        setJobs((j) => [...newJobs, ...j]);
      })
      .catch(() => {
        alert("Upload failed. Please check the backend connection and try again.");
      })
      .finally(() => {
        setUploading(false);
        setUploadingFilenames([]);
      });
  };

  return (
    <div className="space-y-8">
      <PageHeader 
        eyebrow="Administration" 
        title="Ingestion Pipeline" 
        description="Upload documents and monitor OCR, embedding, and indexing stages." 
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6 text-white">

        {/* Upload Status Alert */}
        {uploading && (
          <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-2xl p-4 flex items-center gap-3 backdrop-blur-md">
            <Loader2 className="h-5 w-5 text-cyan-400 animate-spin shrink-0" />
            <div>
              <div className="text-sm font-semibold text-white">
                Uploading and processing {uploadingFilenames.length > 1 ? `${uploadingFilenames.length} documents` : uploadingFilenames[0]}…
              </div>
              <div className="text-xs text-slate-300 mt-0.5">
                Larger documents can take a minute or more (OCR, entity extraction, and indexing all run before this finishes). Please don't close this tab.
              </div>
            </div>
          </div>
        )}

        {/* Drag & Drop Upload Container */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault(); setDrag(false);
            const files = Array.from(e.dataTransfer.files);
            handleUpload(files);
          }}
          className={`border-2 border-dashed rounded-2xl p-10 text-center transition-all bg-slate-900/40 backdrop-blur-md ${
            drag ? "border-cyan-400 bg-cyan-500/10" : "border-white/20 hover:border-white/40"
          } ${uploading ? "opacity-60 pointer-events-none" : ""}`}
        >
          <UploadCloud className="h-10 w-10 mx-auto text-slate-400" />
          <div className="text-lg font-bold text-white mt-3">Drop documents to ingest</div>
          <p className="text-sm text-slate-300 mt-1">Supports PDF, DOCX, TIFF, TXT. Multilingual OCR runs automatically.</p>
          
          <input
            type="file"
            id="file-input"
            className="hidden"
            disabled={uploading}
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              handleUpload(files);
              e.target.value = "";
            }}
          />
          
          <label 
            htmlFor="file-input" 
            className={`mt-5 inline-flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-5 py-2.5 rounded-xl text-sm font-medium shadow-lg shadow-cyan-950/30 cursor-pointer transition-all ${
              uploading ? "pointer-events-none" : ""
            }`}
          >
            {uploading ? "Uploading…" : "Choose files"}
          </label>
        </div>

        {/* Processing Queue Table Card */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl shadow-xl overflow-hidden">
          <header className="px-6 py-4 border-b border-white/10 bg-slate-950/30 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">Processing queue</h3>
            <span className="text-xs text-slate-400 font-mono">{jobs.length} active</span>
          </header>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-[11px] uppercase tracking-wider text-slate-400 bg-slate-950/50 border-b border-white/10">
                <tr>
                  <th className="text-left px-6 py-3 font-semibold">Job</th>
                  <th className="text-left px-4 py-3 font-semibold">Filename</th>
                  <th className="text-left px-4 py-3 font-semibold">Lang</th>
                  <th className="text-left px-4 py-3 font-semibold">Size</th>
                  <th className="text-left px-4 py-3 font-semibold">Stage</th>
                  <th className="text-left px-4 py-3 font-semibold w-48">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {jobs.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-sm text-slate-400 italic">
                      No ingestion jobs in queue.
                    </td>
                  </tr>
                )}
                {jobs.map((j) => {
                  const stageIdx = STAGES.indexOf(j.stage as any);
                  return (
                    <tr key={j.id} className="hover:bg-white/5 transition-all text-slate-200">
                      <td className="px-6 py-3.5 font-mono text-xs text-cyan-400">{j.id}</td>
                      <td className="px-4 py-3.5 truncate max-w-[260px] font-medium text-white">{j.filename}</td>
                      <td className="px-4 py-3.5 uppercase text-xs font-mono text-slate-300">{j.language}</td>
                      <td className="px-4 py-3.5 text-xs text-slate-400">{j.size}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5 text-[11px]">
                          {STAGES.map((s, i) => (
                            <span 
                              key={s} 
                              className={`px-2 py-0.5 rounded-md uppercase tracking-wider border font-medium ${
                                i <= stageIdx 
                                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" 
                                  : "border-white/10 text-slate-500 bg-white/5"
                              }`}
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="h-2 bg-slate-950/60 border border-white/10 rounded-full overflow-hidden">
                          <div className="h-full bg-cyan-500 transition-all duration-300" style={{ width: `${j.progress}%` }} />
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1 font-mono">{j.progress}%</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}