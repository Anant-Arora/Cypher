import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Library } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Cypher · Document research" }] }),
  component: Welcome,
});

function Welcome() {
  return <main className="min-h-screen grid place-items-center p-6 text-white" style={{background:"radial-gradient(ellipse at 85% 15%,#184c49,transparent 60%),#0a1624"}}>
    <div className="max-w-5xl w-full">
      <div className="flex gap-3 items-center uppercase tracking-widest text-teal-200"><Library/> Cypher</div>
      <div className="grid md:grid-cols-[3fr_2fr] items-center gap-12 my-16">
        <div>
          <h1 className="font-serif text-6xl lg:text-8xl tracking-tight">Many languages.<br/><span className="text-teal-200">One library.</span></h1>
          <p className="mt-6 max-w-md text-slate-300 text-lg">Compare passages across languages and trace each excerpt back to the document it came from.</p>
        </div>
        <section className="rounded-3xl bg-[#fbf9f1] text-slate-900 p-8">
          <h2 className="text-3xl font-serif">Research workspace</h2>
          <p className="my-6 leading-7">Public prototype with no access controls. Use public or synthetic material only. Ingestion can use external services.</p>
          <Link className="flex justify-between bg-teal-800 text-white p-4 rounded-xl" to="/dashboard">Open demo <ArrowUpRight/></Link>
          <Link className="block mt-5 underline" to="/query">Go to evidence studio</Link>
        </section>
      </div>
      <footer className="text-sm text-slate-400">Anant Arora &amp; Shriya Dwivedi · Amity University</footer>
    </div>
  </main>;
}
