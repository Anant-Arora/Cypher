export function PageHeader({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) {
  return (
    <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-2xl p-6 lg:p-8 shadow-xl text-white mb-8">
      {eyebrow && (
        <div className="text-[11px] uppercase tracking-[0.2em] text-purple-400 font-semibold mb-1">
          {eyebrow}
        </div>
      )}
      <h1 className="text-2xl lg:text-3xl font-bold tracking-wide text-white">
        {title}
      </h1>
      {description && (
        <p className="text-xs lg:text-sm text-slate-300 mt-1.5 font-normal">
          {description}
        </p>
      )}
    </div>
  );
}