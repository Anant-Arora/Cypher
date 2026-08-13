import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Shield } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Sign in — Cypher" }] }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [operatorId, setOperatorId] = useState("admin");
  const [passphrase, setPassphrase] = useState("");
  const [role, setRole] = useState<"Analyst" | "Admin">("Analyst");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="min-h-screen text-slate-100 flex flex-col lg:flex-row items-center justify-center relative overflow-hidden font-sans p-6 lg:p-12">
      {/* Background Image with Gentle Blur and Dark Overlay */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-fixed filter blur-[3px] scale-105"
        style={{ backgroundImage: "url('/NTCC_Background.jpeg')" }}
      />
      
      {/* Dark tint layer to ensure contrast */}
      <div className="absolute inset-0 bg-slate-950/40" />

      {/* Left Column: Branding, Tagline, Telemetry & Developer Card */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center space-y-8 lg:pr-12 z-10 mb-8 lg:mb-0">
        
        <div>
          <div className="font-bold tracking-wider text-2xl text-white">CYPHER</div>
          <div className="text-xs uppercase tracking-[0.2em] text-purple-400 font-semibold mt-0.5">Analyst Workbench</div>
        </div>

        <div className="space-y-3">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-none">
            INTELLIGENCE BEYOND <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400">THE BOUNDARIES</span>
          </h1>
        </div>

        {/* Live System Telemetry Box */}
        <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-5 backdrop-blur-md max-w-lg font-mono text-xs space-y-2 shadow-2xl">
          <div className="text-emerald-400 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>&gt; NODE_SECURE_SYNCED: OK</span>
          </div>
          <div className="text-slate-300">&gt; INGESTING_CORPUS: OK</div>
          <div className="text-slate-300">&gt; MULTILINGUAL_OCR_PIPELINE: ACTIVE</div>
          <div className="text-cyan-400 flex items-center gap-2">
            <span>&gt; DEPLOYING_CYPHER_ENGINE: [████████████] 100%</span>
          </div>
          <div className="text-slate-400">&gt; AUTHORIZATION_HANDSHAKE: AWAITING CREDENTIALS</div>
        </div>

        {/* Developer Credit Card with Heart Emoji */}
        <div className="bg-slate-950/60 border border-white/10 rounded-2xl p-4 max-w-lg backdrop-blur-md flex items-center gap-4 shadow-xl">
          <div className="h-10 w-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center shrink-0 text-xl">
            ❤️
          </div>
          <div className="text-xs space-y-0.5">
            <div className="text-white font-semibold">DEVELOPED BY: Anant Arora & Shriya Dwivedi</div>
            <div className="text-slate-400">AFFILIATION: B.Tech CSE (Data Science), Amity University, Noida</div>
            <div className="text-cyan-400 text-[11px]">CONTEXT: Developed during a specialized internship initiative.</div>
          </div>
        </div>
      </div>

      {/* Right Column: Secure Glassmorphic Login Box */}
      <div className="w-full lg:w-[450px] z-10">
        <div className="bg-slate-900/60 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl relative text-white">
          
          <div className="flex flex-col items-center text-center space-y-3 mb-6">
            <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center shadow-lg shadow-cyan-950/50">
              <img src="/CYPHER LOGO.png" alt="Logo" className="w-8 h-8 object-contain" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-wider text-white">CYPHER</h2>
              <p className="text-[10px] uppercase tracking-widest text-cyan-400 font-semibold mt-0.5">Authorised Access Only</p>
            </div>
          </div>

          <div className="text-center mb-6">
            <h3 className="text-base font-semibold text-white">Sign in to continue</h3>
            <p className="text-xs text-slate-400 mt-0.5">Sessions are recorded in the audit log.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-slate-300 mb-1.5 font-medium">Operator ID</label>
              <input
                type="text"
                value={operatorId}
                onChange={(e) => setOperatorId(e.target.value)}
                required
                className="w-full bg-slate-950/70 border border-white/15 rounded-xl px-4 py-3 text-sm text-white focus:border-cyan-500 focus:outline-none transition-all shadow-inner"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-slate-300 mb-1.5 font-medium">Passphrase</label>
              <input
                type="password"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="••••••••••••"
                className="w-full bg-slate-950/70 border border-white/15 rounded-xl px-4 py-3 text-sm text-white focus:border-cyan-500 focus:outline-none transition-all shadow-inner"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-slate-300 mb-1.5 font-medium">Role</label>
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950/70 border border-white/15 rounded-xl">
                {(["Analyst", "Admin"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                      role === r 
                        ? "bg-cyan-600 text-white shadow-md shadow-cyan-950/40" 
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full mt-2 bg-cyan-600 hover:bg-cyan-500 text-white py-3 rounded-xl text-sm font-medium shadow-lg shadow-cyan-950/50 inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Shield className="h-4 w-4" /> Enter workbench
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-white/10 text-center flex items-center justify-center gap-2 text-xs text-slate-400 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>SYSTEM NOMINAL · OFFLINE MODE</span>
          </div>
        </div>
      </div>
    </div>
  );
}