import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BN } from "@anchor-lang/core";
import { PublicKey } from "@solana/web3.js";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { Dashboard, NewBuildButton } from "../components/Dashboard";
import { Logo, usd } from "../components/ui";
import { DEMO_PROJECT, actions, explorer, projectPda, rolePubkey, short, tokenBalance, type Role } from "../lib/chain";
import { api, listProjects, sha256Hex, type Brief } from "../lib/data";
import { useProject } from "../lib/useProject";

export default function AppPage() {
  const { address } = useParams();
  const nav = useNavigate();
  const addr = address || DEMO_PROJECT;
  const [role, setRole] = useState<Role>(() => (localStorage.getItem("lintel-role") as Role) || "funder");
  const [creating, setCreating] = useState(false);
  const [projects, setProjects] = useState<{ address: string; title: string; location: string }[]>([]);
  const p = useProject(addr);
  useEffect(() => localStorage.setItem("lintel-role", role), [role]);
  useEffect(() => { listProjects().then(setProjects); }, [addr]);

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-20 border-b border-line bg-canvas/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center gap-4 px-4">
          <Link to="/"><Logo size={26} /></Link>
          <span className="rounded-full bg-amber-tint px-2.5 py-1 font-mono text-[11px] text-amber">DEVNET DEMO</span>
          <select value={addr} onChange={(e) => nav(`/app/${e.target.value}`)} className="ml-2 hidden h-9 max-w-[280px] rounded-full bg-white px-3 text-[13px] ring-1 ring-line sm:block">
            {projects.map((x) => <option key={x.address} value={x.address}>{x.title} · {x.location}</option>)}
            {!projects.find((x) => x.address === addr) && <option value={addr}>{short(addr)}</option>}
          </select>
          <div className="ml-auto"><NewBuildButton onClick={() => setCreating(true)} /></div>
        </div>
      </header>
      <div className="mx-auto max-w-[1320px] p-4">
        {creating ? (
          <NewBuild onDone={(a) => { setCreating(false); if (a) nav(`/app/${a}`); }} />
        ) : p.chain ? (
          <Dashboard chain={p.chain} row={p.row} evidence={p.evidence} fx={p.fx} role={role} onRole={setRole} reload={p.reload} />
        ) : (
          <div className="grid h-[60vh] place-items-center text-muted">{p.error ? `Could not load this build: ${p.error}` : <Loader2 className="animate-spin" />}</div>
        )}
        <p className="mt-4 text-center text-[12px] text-faint">
          Program <a className="underline" href={explorer("62hPTcWufHnMoCPPcspxV3agb26UfL4eqVUZYKvgLdXL", "address")} target="_blank" rel="noreferrer">62hP…dXL</a> on Solana devnet · test USDC only · the three role wallets are public demo keys so you can play every part.
        </p>
      </div>
    </div>
  );
}

const DEFAULT_STAGES = [
  { name: "Foundation", description: "Footings cast, DPC laid, ground-floor slab poured", amount: 2000, days: 30 },
  { name: "Walls to lintel level", description: "Block walls at window-top height with the lintel band cast", amount: 3500, days: 75 },
  { name: "Roofing", description: "Roof trusses up and roofing sheets fixed", amount: 3000, days: 120 },
  { name: "Finishing", description: "Plaster, doors, windows, wiring and plumbing done", amount: 2500, days: 180 },
];

function NewBuild({ onDone }: { onDone: (address?: string) => void }) {
  const [title, setTitle] = useState("My family house");
  const [location, setLocation] = useState("Ughelli, Delta State");
  const [country, setCountry] = useState("Nigeria");
  const [currency, setCurrency] = useState("NGN");
  const [builder, setBuilder] = useState(rolePubkey("builder").toBase58());
  const [inspector, setInspector] = useState(rolePubkey("inspector").toBase58());
  const [stages, setStages] = useState(DEFAULT_STAGES);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [bal, setBal] = useState<number | null>(null);
  useEffect(() => { tokenBalance(rolePubkey("funder")).then(setBal); }, []);
  const total = stages.reduce((a, s) => a + Number(s.amount || 0), 0);

  async function create() {
    setErr(null);
    try {
      const now = Math.floor(Date.now() / 1000);
      const fx = await api.fx(currency);
      const brief: Brief = { title, location, country, currency, stages: stages.map((s) => ({ name: s.name, description: s.description, amount: Number(s.amount), deadline: now + Number(s.days) * 86400 })) };
      const hash = await sha256Hex(JSON.stringify(brief));
      const id = new BN(now);
      const address = projectPda(rolePubkey("funder"), id).toBase58();
      setBusy("Locking the budget in the vault on Solana…");
      const sig = await actions.createProject(id, hash, brief.stages.map((s) => ({ amount: s.amount, deadline: s.deadline })), new PublicKey(builder), new PublicKey(inspector));
      setBusy("Saving the brief (its hash is already on chain)…");
      await api.saveBrief({ address, brief, createSig: sig, fxRateStart: fx?.rate });
      onDone(address);
    } catch (e: any) {
      setErr(String(e?.message || e).slice(0, 240));
    } finally {
      setBusy(null);
    }
  }

  const inp = "h-10 w-full rounded-[10px] bg-white px-3 text-[14px] outline-none ring-1 ring-line focus:ring-green";
  return (
    <div className="mx-auto max-w-[860px] rounded-[18px] bg-white p-6 ring-1 ring-line">
      <div className="mb-1 eyebrow">New build · as funder</div>
      <h2 className="title mb-2">Lock the budget, stage by stage.</h2>
      <p className="mb-6 text-[15px] text-muted">The full amount goes into a vault only the Lintel program controls. Each stage pays out when the AI check passes and the inspector signs. Miss a deadline and you take the rest back.</p>
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <label className="text-[12.5px] text-muted">Name<input className={inp} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <label className="text-[12.5px] text-muted">Town<input className={inp} value={location} onChange={(e) => setLocation(e.target.value)} /></label>
        <label className="text-[12.5px] text-muted">Country<input className={inp} value={country} onChange={(e) => setCountry(e.target.value)} /></label>
        <label className="text-[12.5px] text-muted">Builder is paid in<select className={inp} value={currency} onChange={(e) => setCurrency(e.target.value)}>{["NGN", "GHS", "KES", "PHP", "INR", "MXN", "PKR", "ZAR"].map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="text-[12.5px] text-muted">Builder wallet<input className={`${inp} font-mono text-[12px]`} value={builder} onChange={(e) => setBuilder(e.target.value)} /></label>
        <label className="text-[12.5px] text-muted">Inspector wallet<input className={`${inp} font-mono text-[12px]`} value={inspector} onChange={(e) => setInspector(e.target.value)} /></label>
      </div>
      <div className="mb-2 flex items-center justify-between text-[13px]"><span className="font-semibold">Stages</span><span className="text-muted">Days from today</span></div>
      <div className="space-y-2">
        {stages.map((s, i) => (
          <div key={i} className="grid grid-cols-[1fr_110px_80px_32px] items-center gap-2">
            <input className={inp} value={s.name} onChange={(e) => setStages((l) => l.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
            <input className={`${inp} tnum`} type="number" value={s.amount} onChange={(e) => setStages((l) => l.map((x, j) => (j === i ? { ...x, amount: Number(e.target.value) } : x)))} />
            <input className={`${inp} tnum`} type="number" value={s.days} onChange={(e) => setStages((l) => l.map((x, j) => (j === i ? { ...x, days: Number(e.target.value) } : x)))} />
            <button onClick={() => setStages((l) => l.filter((_, j) => j !== i))} className="grid h-8 w-8 place-items-center rounded-full text-faint hover:bg-canvas hover:text-red"><Trash2 size={14} /></button>
          </div>
        ))}
      </div>
      {stages.length < 8 && <button onClick={() => setStages((l) => [...l, { name: "Extra stage", description: "", amount: 500, days: (l.at(-1)?.days || 0) + 30 }])} className="mt-2 inline-flex items-center gap-1 text-[13px] text-green"><Plus size={14} /> Add stage</button>}
      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <div className="text-[14px]">Total <b className="tnum">{usd(total)}</b> <span className="text-muted">test USDC{bal !== null ? ` · funder wallet holds ${usd(bal)}` : ""}</span></div>
        <div className="ml-auto flex gap-2">
          <button onClick={() => onDone()} className="h-10 rounded-full px-4 text-[13.5px] text-muted hover:bg-canvas">Cancel</button>
          <button disabled={!!busy} onClick={create} className="inline-flex h-10 items-center gap-2 rounded-full bg-green px-5 text-[13.5px] font-medium text-white disabled:opacity-50">{busy ? <Loader2 size={15} className="animate-spin" /> : null}Lock {usd(total)} and start</button>
        </div>
      </div>
      {busy && <div className="mt-3 text-[13px] text-muted">{busy}</div>}
      {err && <div className="mt-3 rounded-[10px] bg-red-tint px-3 py-2 text-[13px] text-red">{err}</div>}
    </div>
  );
}
