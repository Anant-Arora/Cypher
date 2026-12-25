import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ShieldCheck, Database, Search, Network, Briefcase, Upload, Settings, LogOut, Globe2, Menu, X, Info } from "lucide-react";
import { LANGUAGES } from "@/services/api";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: Database },
  { to: "/query", label: "Evidence studio", icon: Search },
  { to: "/documents", label: "Documents", icon: Briefcase },
  { to: "/entities", label: "Entities", icon: Network },
  { to: "/cases", label: "Cases", icon: ShieldCheck },
  { to: "/admin", label: "Ingestion", icon: Upload },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function AppShell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

  useEffect(() => { setMobileOpen(false); }, [pathname]);

  return (
    <div 
      className="min-h-screen text-slate-100 flex flex-col lg:flex-row relative overflow-x-hidden font-sans bg-cover bg-center bg-fixed"
      style={{ backgroundImage: "radial-gradient(ellipse at top right,#16403e,transparent 55%),linear-gradient(130deg,#0b1524,#111f30)" }}
    >
      
      {/* Left Sidebar (Desktop) */}
      <aside className="hidden lg:flex w-64 border-r border-white/10 bg-slate-950/40 backdrop-blur-xl flex-col justify-between z-20 shrink-0 min-h-screen sticky top-0">
        <div>
          {/* App Branding & Logo */}
          <div className="h-20 flex items-center px-6 gap-3 border-b border-white/10">
            <img 
              src="/CYPHER LOGO.png" 
              alt="Cypher Logo" 
              className="w-9 h-9 object-contain drop-shadow" 
            />
            <div>
              <div className="font-bold tracking-wider text-lg text-white">CYPHER</div>
              <div className="text-[10px] uppercase tracking-[0.18em] text-teal-400 font-medium">Analyst Workbench</div>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="p-4 space-y-1.5">
            {NAV.map(({ to, label, icon: Icon }) => {
              const active = pathname.startsWith(to);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    active 
                      ? "bg-teal-600/20 text-teal-300 border border-teal-500/30 shadow-md shadow-teal-950/30" 
                      : "text-slate-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer Badge */}
        <div className="p-4 border-t border-white/10">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-teal-900/30 to-slate-900/60 border border-teal-500/20 relative overflow-hidden">
            <div className="absolute -right-4 -bottom-4 w-16 h-16 bg-teal-500/10 rounded-full blur-xl" />
            <p className="text-xs font-semibold text-teal-300">Isolated Infrastructure</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Hybrid document search</p>
          </div>
        </div>
      </aside>

      {/* Main Container */}
      <div className="flex-1 flex flex-col min-w-0 z-10">
        
        {/* Top Header Bar */}
        <header className="h-20 border-b border-white/10 bg-slate-950/30 backdrop-blur-md px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30">
          
          {/* Mobile Brand / Toggle */}
          <div className="flex items-center gap-3 lg:hidden">
            <img src="/CYPHER LOGO.png" alt="Logo" className="w-8 h-8 object-contain" />
            <span className="font-bold text-white text-base">CYPHER</span>
          </div>

          <div className="hidden lg:flex items-center gap-2 text-xs text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Document workspace</span>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-3 ml-auto">
            
            {/* About Button */}
            <button
              onClick={() => setAboutOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-teal-300 px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 hover:border-teal-500/40 transition-all font-medium"
            >
              <Info className="h-3.5 w-3.5 text-teal-400" /> About
            </button>

            <Link 
              to="/" 
              className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-rose-400 px-3 py-2 rounded-xl bg-white/5 border border-white/10 transition-all"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </Link>

            <button 
              onClick={() => setMobileOpen((v) => !v)} 
              className="lg:hidden text-slate-200 text-sm border border-white/15 rounded-xl p-2 bg-white/5"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </header>

        {/* About Modal Popup */}
        {aboutOpen && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-50 p-4">
            <div className="bg-slate-900/90 backdrop-blur-2xl border border-white/15 rounded-3xl p-8 w-full max-w-lg space-y-5 relative shadow-2xl text-white">
              <button 
                type="button" 
                onClick={() => setAboutOpen(false)} 
                className="absolute top-5 right-5 text-slate-400 hover:text-white p-1.5 rounded-xl bg-white/5 border border-white/10 transition-all"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-teal-500/10 border border-teal-500/30 text-teal-400">
                  <Info className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white tracking-wide">About Cypher Workbench</h3>
                  <p className="text-xs text-teal-400 font-mono">Public Open Exploration Release</p>
                </div>
              </div>

              <div className="space-y-4 text-sm text-slate-300 leading-relaxed bg-slate-950/50 border border-white/10 p-5 rounded-2xl">
                <p>
                  This tool was put together by <strong className="text-white">Anant Arora</strong> and <strong className="text-white">Shriya Dwivedi</strong>, two B.Tech CSE (Data Science) students from Amity University, Noida, during their internship with DRDO.
                </p>
                <p>
                  We built this as the public version of our project — something people can actually explore and use. It is separate from the official tool developed under the guidance of DRDO SSPL and is not the official DRDO/SSPL system.
                </p>
              </div>

              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
                <div>
                  <div className="font-semibold text-slate-200">Anant Arora & Shriya Dwivedi</div>
                  <div className="text-[11px] text-teal-400">B.Tech CSE — Data Science</div>
                </div>
                <button
                  onClick={() => setAboutOpen(false)}
                  className="bg-teal-600 hover:bg-teal-500 text-white px-5 py-2.5 rounded-xl font-medium shadow-lg shadow-teal-950/30 transition-all"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Dropdown Menu */}
        {mobileOpen && (
          <div className="lg:hidden border-b border-white/10 bg-slate-950/90 backdrop-blur-xl px-4 py-3 flex flex-col gap-1 z-40">
            {NAV.map(({ to, label, icon: Icon }) => (
              <Link 
                key={to} 
                to={to} 
                className="flex items-center gap-3 px-3 py-2.5 text-sm rounded-xl text-slate-300 hover:text-white hover:bg-white/5"
              >
                <Icon className="h-4 w-4 text-teal-400" /> {label}
              </Link>
            ))}
            <Link to="/" className="flex items-center gap-3 px-3 py-2.5 text-sm rounded-xl text-rose-400 hover:bg-rose-500/10 mt-2 border-t border-white/10">
              <LogOut className="h-4 w-4" /> Sign out
            </Link>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 p-6 lg:p-8 overflow-y-auto">
          <Outlet />
        </main>

        {/* Footer */}
        <footer className="border-t border-white/10 bg-slate-950/30 backdrop-blur-md">
          <div className="mx-auto max-w-7xl px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <Globe2 className="h-3.5 w-3.5 text-teal-400" />
              <span>Multilingual coverage: {LANGUAGES.length} Indian languages indexed</span>
            </div>
            <span className="inline-flex items-center gap-2 px-3 py-1 border border-teal-500/30 bg-teal-500/10 text-teal-300 rounded-lg uppercase tracking-wider text-[11px] font-medium">
              Academic prototype — NTCC project
            </span>
          </div>
        </footer>

      </div>
    </div>
  );
}

export function RadarMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.5" />
      <circle cx="16" cy="16" r="9" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.7" />
      <circle cx="16" cy="16" r="4" fill="none" stroke="currentColor" strokeWidth="1" />
      <line x1="16" y1="16" x2="28" y2="10" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="16" cy="16" r="1.5" fill="currentColor" />
    </svg>
  );
}
