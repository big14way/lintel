import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Camera, Check, CircleAlert, ExternalLink, Hourglass, ImagePlus, LayoutGrid, Layers, Loader2, Lock, Plus, RotateCcw, ShieldCheck, Sparkles, Undo2, X,
} from "lucide-react";
import { actions, explorer, short, type OnchainProject, type Role } from "../lib/chain";
import { api, fileToBase64, sha256Hex, shrinkImage, type Evidence, type ProjectRow, type Report } from "../lib/data";
import { Logo, SPRING, Tag, ago, dateStr, daysLeft, local, usd } from "./ui";

export const ROLE_LABEL: Record<Role, { name: string; who: string; initials: string }> = {
  funder: { name: "Funder", who: "Pays from abroad", initials: "FU" },
  builder: { name: "Builder", who: "On site", initials: "BU" },
  inspector: { name: "Inspector", who: "Signs off each stage", initials: "IN" },
};

const SAMPLES = [
  { file: "stage-roof.jpg", label: "Roof on, wide shot" },
  { file: "other-site.jpg", label: "Photo from another site" },
  { file: "stage-walls.jpg", label: "Gable end, bare brick" },
  { file: "stage-blockwork.jpg", label: "Walls at lintel level" },
];

type View = "overview" | "stage";

export function stageTone(s: OnchainProject["stages"][number], isCurrent = false) {
  if (s.status === "released") return { tone: "good" as const, text: "Paid" };
  if (s.status === "refunded") return { tone: "neutral" as const, text: "Refunded" };
  if (s.status === "rejected") return { tone: "warn" as const, text: "Sent back" };
  if (s.status === "submitted") {
    if (s.aiVerdict === "flagged") return { tone: "bad" as const, text: "AI flagged" };
    if (s.aiVerdict === "pass") return { tone: "warn" as const, text: "Needs sign-off" };
    return { tone: "warn" as const, text: "Checking photos" };
  }
  return isCurrent ? { tone: "warn" as const, text: "Waiting for photos" } : { tone: "neutral" as const, text: "Locked" };
}

export function Dashboard({
  chain, row, evidence, fx, role, onRole, reload, embedded = false,
}: {
  chain: OnchainProject; row: ProjectRow | null; evidence: Evidence[]; fx: number | null; role: Role; onRole: (r: Role) => void; reload: () => Promise<void>; embedded?: boolean;
}) {
  const [view, setView] = useState<View>("overview");
  const brief = row?.brief;
  const names = brief?.stages.map((s) => s.name) || chain.stages.map((_, i) => `Stage ${i + 1}`);
  const cur = Math.min(chain.currentStage, chain.stages.length - 1);
  const curStage = chain.stages[cur];
  const curEvidence = evidence.find((e) => e.stage === cur && e.manifest_hash === curStage.evidenceHash) || null;
  const waiting = useMemo(() => {
    if (chain.status !== "active") return 0;
    const s = curStage;
    if (role === "builder") return s.status === "pending" || s.status === "rejected" ? 1 : 0;
    if (role === "inspector") return s.status === "submitted" && s.aiVerdict === "pass" ? 1 : 0;
    return s.status === "submitted" && s.aiVerdict === "flagged" ? 1 : 0;
  }, [chain, role, curStage]);
  const currency = row?.currency || "NGN";

  return (
    <div className={`flex min-h-[640px] overflow-hidden rounded-[18px] bg-canvas text-ink ${embedded ? "" : "ring-1 ring-line"}`}>
      {/* Sidebar */}
      <aside className="hidden w-[214px] shrink-0 flex-col border-r border-line bg-canvas p-3 md:flex">
        <div className="mb-3 flex items-center gap-2.5 rounded-[10px] bg-white p-2.5 ring-1 ring-line">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-ink text-[12px] font-semibold text-white">{(brief?.title || "L")[0]}</span>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold">{brief?.title || short(chain.address)}</div>
            <div className="truncate text-[11px] text-muted">{brief?.location || "Solana devnet"}</div>
          </div>
        </div>
        <NavItem v="nav-overview" icon={<LayoutGrid size={16} />} label="Overview" active={view === "overview"} onClick={() => setView("overview")} />
        <NavItem v="nav-stage" icon={<Layers size={16} />} label="Current stage" badge={waiting || undefined} active={view === "stage"} onClick={() => setView("stage")} />
        <div className="my-3 h-px bg-line" />
        <div className="px-2 pb-2 text-[11px] text-faint">Stages</div>
        {chain.stages.map((s, i) => (
          <div key={i} className="flex items-center justify-between px-2 py-1.5 text-[13px]">
            <span className={i === cur && chain.status === "active" ? "font-medium" : "text-muted"}>{names[i]}</span>
            {s.status === "released" ? <Check size={14} className="text-green" /> : i === cur ? <span className="h-1.5 w-1.5 rounded-full bg-amber" /> : <Lock size={12} className="text-faint" />}
          </div>
        ))}
        <div className="mt-auto" />
        <RoleSwitch role={role} onRole={onRole} />
      </aside>

      {/* Main */}
      <main className="min-w-0 flex-1 p-4 md:p-5">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h3 className="text-[19px] font-semibold tracking-[-0.02em]">{view === "overview" ? "Overview" : names[cur]}</h3>
          <span className="text-[13px] text-muted">{view === "overview" ? `${brief?.country || ""} · ${chain.stages.length} stages` : `Stage ${cur + 1} of ${chain.stages.length}`}</span>
          <div className="ml-auto flex items-center gap-2">
            <div className="md:hidden"><RoleSwitch role={role} onRole={onRole} compact /></div>
            <a href={explorer(chain.address, "address")} target="_blank" rel="noreferrer" className="hidden h-9 items-center gap-1.5 rounded-full bg-white px-3 text-[12.5px] text-muted ring-1 ring-line hover:text-ink sm:inline-flex">
              On-chain record <ExternalLink size={13} />
            </a>
            <button onClick={() => setView("stage")} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-green px-3.5 text-[13px] font-medium text-white hover:bg-[#0a5a3b]">
              {role === "builder" ? <><Camera size={14} /> Post progress</> : <><ShieldCheck size={14} /> Review stage</>}
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {view === "overview" ? (
            <motion.div key="ov" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={SPRING}>
              <Overview chain={chain} names={names} evidence={evidence} fx={fx} currency={currency} row={row} onOpen={() => setView("stage")} />
            </motion.div>
          ) : (
            <motion.div key="st" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={SPRING}>
              <StagePanel chain={chain} row={row} names={names} cur={cur} evidence={curEvidence} history={evidence.filter((e) => e.stage === cur)} role={role} reload={reload} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function NavItem({ icon, label, active, onClick, badge, v }: { icon: React.ReactNode; label: string; active?: boolean; onClick: () => void; badge?: number; v?: string }) {
  return (
    <button data-v={v} onClick={onClick} className={`flex h-9 w-full items-center gap-2.5 rounded-[8px] px-2.5 text-[13.5px] transition-colors ${active ? "bg-green-tint font-medium text-green-ink" : "text-muted hover:bg-white"}`}>
      {icon}
      {label}
      {badge ? <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-green px-1 text-[11px] font-semibold text-white">{badge}</span> : null}
    </button>
  );
}

export function RoleSwitch({ role, onRole, compact }: { role: Role; onRole: (r: Role) => void; compact?: boolean }) {
  return (
    <div className={compact ? "" : "rounded-[12px] bg-white p-2 ring-1 ring-line"}>
      {!compact && <div className="px-1 pb-1.5 text-[11px] text-faint">Viewing as (demo wallets)</div>}
      <div className="flex gap-1">
        {(["funder", "builder", "inspector"] as Role[]).map((r) => (
          <button key={r} data-v={compact ? undefined : `role-${r}`} onClick={() => onRole(r)} className={`h-8 flex-1 rounded-[8px] px-2 text-[12px] font-medium transition-colors ${role === r ? "bg-ink text-white" : "text-muted hover:bg-canvas"}`}>
            {ROLE_LABEL[r].name}
          </button>
        ))}
      </div>
    </div>
  );
}

function Overview({ chain, names, evidence, fx, currency, onOpen }: { chain: OnchainProject; names: string[]; evidence: Evidence[]; fx: number | null; currency: string; row?: ProjectRow | null; onOpen: () => void }) {
  const cur = Math.min(chain.currentStage, chain.stages.length - 1);
  const next = chain.stages[cur];
  const lastPhoto = evidence.find((e) => e.ai_verdict === "pass")?.photos[0]?.url || evidence[0]?.photos[0]?.url;
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div data-v="vault" className="rounded-[12px] bg-green-ink p-3.5 text-white">
          <div className="flex items-center gap-1.5 text-[12.5px] text-white/70"><Lock size={13} /> Locked in vault</div>
          <div className="tnum mt-1 text-[26px] font-semibold tracking-[-0.03em]">{usd(chain.vault)}</div>
          <div className="text-[12px] text-white/60">{fx ? `≈ ${local(chain.vault * fx, currency)} today` : "USDC on Solana"}</div>
        </div>
        <Stat label="Paid to builder" value={usd(chain.released)} sub={`${chain.stages.filter((s) => s.status === "released").length} of ${chain.stages.length} stages`} />
        <Stat label="Waiting on" value={chain.status !== "active" ? "Nobody" : next.status === "submitted" ? (next.aiVerdict === "pass" ? "Inspector" : next.aiVerdict === "flagged" ? "Builder" : "AI check") : "Builder"} sub={chain.status === "active" ? names[cur] : chain.status === "completed" ? "Build complete" : "Funds returned"} />
        <Stat label="Next deadline" value={chain.status === "active" ? `${daysLeft(next.deadline)} days` : "—"} sub={chain.status === "active" ? dateStr(next.deadline) : ""} />
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.35fr_1fr]">
        <div data-v="stages" className="card p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-[14px] font-semibold">Stages</div>
            <div className="tnum text-[12.5px] text-muted">{usd(chain.total)} total</div>
          </div>
          <div className="space-y-3">
            {chain.stages.map((s, i) => {
              const t = stageTone(s, i === cur && chain.status === "active");
              const pct = s.status === "released" ? 100 : i === cur && s.status === "submitted" ? 60 : i === cur ? 18 : 0;
              return (
                <button key={i} onClick={i === cur ? onOpen : undefined} className="block w-full text-left">
                  <div className="mb-1.5 flex items-center justify-between text-[13px]">
                    <span className="flex items-center gap-2"><span className="tnum font-mono text-[11px] text-faint">0{i + 1}</span>{names[i]}</span>
                    <span className="flex items-center gap-2"><span className="tnum text-muted">{usd(s.amount)}</span><Tag tone={t.tone}>{t.text}</Tag></span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-canvas-2">
                    <motion.div className={`h-full rounded-full ${s.status === "released" ? "bg-green" : "bg-amber"}`} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1.1, ease: [0.7, 0, 0.2, 1], delay: 0.1 + i * 0.08 }} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        <div data-v="latest" className="card relative overflow-hidden">
          {lastPhoto ? <img src={lastPhoto} alt="Latest site photo" className="h-full max-h-[230px] w-full object-cover" /> : <div className="grid h-[230px] place-items-center text-muted">No photos yet</div>}
          <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2 rounded-[10px] bg-white/95 p-2.5 text-[12.5px] shadow-[var(--shadow-card)] backdrop-blur">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-green-tint text-green"><Camera size={14} /></span>
            <div className="min-w-0">
              <div className="font-medium">Latest site photo</div>
              <div className="truncate text-muted">{evidence[0] ? `${names[evidence[0].stage]} · ${ago(evidence[0].created_at)}` : "Waiting for the builder"}</div>
            </div>
          </div>
        </div>
      </div>


      <div data-v="activity" className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div className="text-[14px] font-semibold">Activity</div>
          <span className="text-[12px] text-muted">Every row is on Solana</span>
        </div>
        {evidence.slice(0, 6).map((e) => (
          <div key={e.id} className="flex items-center gap-3 border-b border-line px-4 py-2.5 text-[13px] last:border-0">
            <img src={e.photos[0]?.url} alt="" className="h-9 w-9 rounded-[8px] object-cover" />
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{names[e.stage]} · attempt {e.attempt}</div>
              <div className="truncate text-[12px] text-muted">{e.ai_report?.summary || e.note || "Waiting for the check"}</div>
            </div>
            <span className="hidden text-[12px] text-muted sm:block">{ago(e.created_at)}</span>
            {e.ai_verdict ? <Tag tone={e.ai_verdict === "pass" ? "good" : "bad"}>{e.ai_verdict === "pass" ? "AI passed" : "AI flagged"}</Tag> : <Tag tone="warn">Checking</Tag>}
            {e.attest_sig && (
              <a className="text-faint hover:text-ink" href={explorer(e.attest_sig)} target="_blank" rel="noreferrer" title="Verdict on Solana"><ExternalLink size={14} /></a>
            )}
          </div>
        ))}
        {!evidence.length && <div className="px-4 py-6 text-[13px] text-muted">Nothing yet. The builder posts photos for stage 1 when it is done.</div>}
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="card p-3.5">
      <div className="text-[12.5px] text-muted">{label}</div>
      <div className="tnum mt-1 text-[26px] font-semibold tracking-[-0.03em]">{value}</div>
      <div className="truncate text-[12px] text-muted">{sub}</div>
    </div>
  );
}

type Busy = null | "upload" | "sign" | "check" | "approve" | "reject" | "release" | "reclaim";
const BUSY_TEXT: Record<Exclude<Busy, null>, string> = {
  upload: "Uploading photos and fingerprinting them…",
  sign: "Builder signs the evidence fingerprint on Solana…",
  check: "AI is comparing the photos with the last stage…",
  approve: "Inspector signs, the program pays the builder…",
  reject: "Sending the evidence back…",
  release: "Funder releases this stage…",
  reclaim: "Taking unpaid stages back…",
};

function StagePanel({ chain, row, names, cur, evidence, history, role, reload }: { chain: OnchainProject; row: ProjectRow | null; names: string[]; cur: number; evidence: Evidence | null; history: Evidence[]; role: Role; reload: () => Promise<void> }) {
  const s = chain.stages[cur];
  const t = stageTone(s, chain.status === "active");
  const [busy, setBusy] = useState<Busy>(null);
  const [err, setErr] = useState<string | null>(null);
  const [lastSig, setLastSig] = useState<string | null>(null);
  const [picked, setPicked] = useState<{ name: string; url: string; blob: Blob }[]>([]);
  const [note, setNote] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const report: Report | null = evidence?.ai_report || null;
  const brief = row?.brief?.stages[cur];
  const active = chain.status === "active";
  const canSubmit = active && role === "builder" && (s.status === "pending" || s.status === "rejected");
  const canInspect = active && role === "inspector" && s.status === "submitted";
  const canFund = active && role === "funder" && s.status === "submitted";
  const overdue = active && Date.now() / 1000 > s.deadline;

  async function run(kind: Exclude<Busy, null>, f: () => Promise<string | void>) {
    setErr(null);
    setBusy(kind);
    try {
      const sig = await f();
      if (sig) setLastSig(sig);
      await reload();
    } catch (e: any) {
      setErr(String(e?.message || e).slice(0, 220));
    } finally {
      setBusy(null);
    }
  }

  async function addSample(file: string) {
    const blob = await (await fetch(`/evidence/${file}`)).blob();
    setPicked((p) => [...p.filter((x) => x.name !== file), { name: file, url: URL.createObjectURL(blob), blob }].slice(-3));
  }
  async function addFiles(files: FileList | null) {
    if (!files) return;
    const list = await Promise.all(
      Array.from(files).slice(0, 3).map(async (f) => {
        const blob = f.size > 3_000_000 ? await shrinkImage(f) : f;
        return { name: f.name, url: URL.createObjectURL(blob), blob };
      })
    );
    setPicked((p) => [...p, ...list].slice(-3));
  }

  async function submit() {
    if (!picked.length) return setErr("Add at least one photo.");
    let id = "";
    let manifestHash = "";
    await run("upload", async () => {
      const photos = await Promise.all(picked.map(async (p) => ({ name: p.name, mime: p.blob.type || "image/jpeg", data: await fileToBase64(p.blob) })));
      const prep = await api.prepareEvidence({ project: chain.address, stage: cur, note, photos });
      id = prep.id;
      manifestHash = prep.manifestHash;
    });
    if (!id) return;
    let sig = "";
    await run("sign", async () => {
      sig = await actions.submitEvidence(chain.address, cur, manifestHash);
      return sig;
    });
    if (!sig) return;
    await run("check", async () => {
      await api.checkEvidence({ id, submitSig: sig });
      return sig; // the builder's own submission; the verdict tx is linked inside the AI checks card
    });
    setPicked([]);
    setNote("");
  }

  return (
    <div className="grid gap-3 xl:grid-cols-[1.5fr_1fr]">
      <div className="min-w-0 space-y-3">
        {/* Header card: who wants what */}
        <div data-v="stagehead" className="card p-4">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-amber-tint text-[13px] font-semibold text-amber">0{cur + 1}</span>
            <div className="min-w-0 flex-1">
              <div className="text-[17px] font-semibold tracking-[-0.02em]">{names[cur]}</div>
              <div className="text-[13px] text-muted">{brief?.description || "Stage of the build"}</div>
            </div>
            <div className="text-right">
              <div className="tnum text-[24px] font-semibold tracking-[-0.03em]">{usd(s.amount, 2)}</div>
              <Tag tone={t.tone}>{t.text}</Tag>
            </div>
          </div>
          <div data-v="meta" className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3 sm:grid-cols-4">
            <Meta k="Deadline" v={`${dateStr(s.deadline)}${overdue ? " · passed" : ""}`} />
            <Meta k="Attempts" v={String(s.attempts)} />
            <Meta k="In vault" v={usd(chain.vault)} />
            <Meta k="Evidence hash" v={s.evidenceHash.startsWith("0000") ? "—" : short(s.evidenceHash, 6)} mono />
          </div>
        </div>

        {/* Photos */}
        {evidence && s.status !== "pending" && (
          <div data-v="photos" className="card p-3">
            <div className="mb-2 flex items-center justify-between px-1 text-[13px]">
              <span className="font-semibold">Builder's photos</span>
              <span className="text-muted">{ago(evidence.created_at)}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {evidence.photos.map((p) => (
                <a key={p.sha256} href={p.url} target="_blank" rel="noreferrer" className="group relative overflow-hidden rounded-[10px]">
                  <img src={p.url} alt="Site photo" className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/55 px-1.5 py-0.5 font-mono text-[10px] text-white">{p.sha256.slice(0, 10)}</span>
                </a>
              ))}
              {report?.referencePhotos?.[0] && (
                <div className="relative overflow-hidden rounded-[10px] opacity-80">
                  <img src={report.referencePhotos[0]} alt="Last approved stage" className="aspect-[4/3] w-full object-cover grayscale-[40%]" />
                  <span className="absolute bottom-1.5 left-1.5 rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-medium">Last approved stage</span>
                </div>
              )}
            </div>
            {evidence.note && <div className="mt-2 rounded-[8px] bg-canvas px-3 py-2 text-[13px]"><b>Builder:</b> {evidence.note}</div>}
          </div>
        )}

        {/* Builder submit */}
        {canSubmit && (
          <div data-v="submit" className="card p-4">
            <div className="mb-1 text-[15px] font-semibold">Post photos for this stage</div>
            <div className="mb-3 text-[13px] text-muted">Take 1 to 3 photos on site. Each photo gets a fingerprint that goes on Solana, so it cannot be swapped later.</div>
            <div className="mb-3 flex flex-wrap gap-2">
              <button onClick={() => fileRef.current?.click()} className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-[13px] font-medium text-white"><ImagePlus size={15} /> Take or choose photos</button>
              <input ref={fileRef} type="file" accept="image/*" capture="environment" multiple hidden onChange={(e) => addFiles(e.target.files)} />
            </div>
            <div className="mb-2 text-[11.5px] text-faint">Demo photos (from Unsplash) for trying it without a site:</div>
            <div className="mb-3 grid grid-cols-4 gap-2">
              {SAMPLES.map((x) => (
                <button key={x.file} data-v={`sample-${x.file.replace(".jpg", "")}`} onClick={() => addSample(x.file)} className="group text-left">
                  <img src={`/evidence/${x.file}`} alt={x.label} className="aspect-[4/3] w-full rounded-[8px] object-cover ring-1 ring-line transition group-hover:ring-green" />
                  <div className="mt-1 truncate text-[11px] text-muted">{x.label}</div>
                </button>
              ))}
            </div>
            {picked.length > 0 && (
              <div className="mb-3 flex gap-2">
                {picked.map((p) => (
                  <div key={p.name} className="relative">
                    <img src={p.url} className="h-16 w-20 rounded-[8px] object-cover" alt="" />
                    <button onClick={() => setPicked((l) => l.filter((x) => x.name !== p.name))} className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-ink text-white"><X size={11} /></button>
                  </div>
                ))}
              </div>
            )}
            <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note for the family (optional)" className="mb-3 h-16 w-full resize-none rounded-[10px] bg-canvas p-3 text-[13px] outline-none ring-1 ring-line focus:ring-green" />
            <button data-v="submit-btn" disabled={!!busy || !picked.length} onClick={submit} className="inline-flex h-11 items-center gap-2 rounded-full bg-green px-5 text-[14px] font-medium text-white disabled:opacity-50">
              <Camera size={15} /> Submit {picked.length || ""} photo{picked.length === 1 ? "" : "s"} for {names[cur]}
            </button>
          </div>
        )}

        {busy && (
          <div data-v="busy" className="flex items-center gap-2.5 rounded-[12px] bg-green-ink px-4 py-3 text-[13px] text-white">
            <Loader2 size={15} className="animate-spin text-lime" /> {BUSY_TEXT[busy]}
          </div>
        )}
        {err && <div className="rounded-[12px] bg-red-tint px-4 py-3 text-[13px] text-red">{err}</div>}
        {lastSig && !busy && (
          <a data-v="lastsig" href={explorer(lastSig)} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-[12px] bg-white px-4 py-3 text-[13px] ring-1 ring-line hover:bg-canvas">
            <Check size={15} className="text-green" /> Signed on Solana · <span className="font-mono text-muted">{short(lastSig, 8)}</span> <ExternalLink size={13} className="ml-auto text-faint" />
          </a>
        )}
      </div>

      {/* Right column: checks + chain + actions */}
      <div className="min-w-0 space-y-3">
        {(canInspect || canFund || (active && role === "funder" && overdue)) && (
          <div className="flex flex-wrap gap-2">
            {canInspect && (
              <button data-v="approve" disabled={!!busy || s.aiVerdict !== "pass"} onClick={() => run("approve", () => actions.approve(chain.address, cur, chain.builder))} className="inline-flex h-10 items-center gap-2 rounded-full bg-green px-4 text-[13.5px] font-medium text-white disabled:opacity-40" title={s.aiVerdict !== "pass" ? "The program refuses until the AI check passes" : ""}>
                <Check size={15} /> Approve {usd(s.amount)}
              </button>
            )}
            {(canInspect || canFund) && (
              <button data-v="sendback" disabled={!!busy} onClick={() => run("reject", async () => actions.reject(role, chain.address, cur, await sha256Hex(`sent back ${Date.now()}`)))} className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[13.5px] font-medium text-red ring-1 ring-line">
                <Undo2 size={15} /> Send back
              </button>
            )}
            {canFund && (
              <button disabled={!!busy} onClick={() => run("release", () => actions.funderRelease(chain.address, cur, chain.builder))} className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[13.5px] font-medium ring-1 ring-line">
                <ShieldCheck size={15} /> I've seen it, release
              </button>
            )}
            {active && role === "funder" && overdue && (
              <button disabled={!!busy} onClick={() => run("reclaim", () => actions.reclaim(chain.address))} className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-[13.5px] font-medium text-white">
                <RotateCcw size={15} /> Take back {usd(chain.vault)}
              </button>
            )}
          </div>
        )}
        {canInspect && s.aiVerdict !== "pass" && s.aiVerdict !== "none" && (
          <div className="flex gap-2 rounded-[10px] bg-amber-tint px-3 py-2.5 text-[12.5px] text-amber"><Hourglass size={14} className="mt-0.5 shrink-0" /> The program will not let the inspector approve flagged evidence. Send it back, or the funder can release it.</div>
        )}
        <div data-v="checks" className="card p-4">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[14px] font-semibold"><Sparkles size={15} className="text-green" /> AI checks</div>
            <span className="text-[12px] text-muted">{report ? `${report.checks.filter((c) => c.status === "pass").length} of ${report.checks.length} passed` : s.status === "submitted" ? "running" : "after photos"}</span>
          </div>
          {report ? (
            <>
              <div className="space-y-2.5">
                {report.checks.map((c) => (
                  <div key={c.id} className="flex gap-2.5 text-[13px]">
                    <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${c.status === "pass" ? "bg-green-tint text-green" : c.status === "warn" ? "bg-amber-tint text-amber" : "bg-red-tint text-red"}`}>
                      {c.status === "pass" ? <Check size={12} /> : c.status === "warn" ? <CircleAlert size={12} /> : <X size={12} />}
                    </span>
                    <div>
                      <div className="font-medium">{c.label}</div>
                      <div className="line-clamp-3 text-[12.5px] leading-snug text-muted" title={c.detail}>{c.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div data-v="summary" className={`mt-3 break-words rounded-[10px] px-3 py-2.5 text-[13px] ${report.verdict === "pass" ? "bg-green-tint text-green-ink" : "bg-red-tint text-red"}`}>{report.summary}</div>
              {evidence?.attest_sig && (
                <a href={explorer(evidence.attest_sig)} target="_blank" rel="noreferrer" className="mt-2 flex items-center gap-1.5 text-[12px] text-muted hover:text-ink">
                  Verdict recorded on Solana · report hash {short(evidence.report_hash || "", 6)} <ExternalLink size={12} />
                </a>
              )}
            </>
          ) : (
            <div className="text-[13px] text-muted">When the builder posts photos, the AI checks they are new, from this house, and show this stage done. Its verdict is written on Solana before anyone can approve.</div>
          )}
        </div>

        <div data-v="chain" className="card p-4">
          <div className="mb-3 text-[14px] font-semibold">Approval chain</div>
          <Chain done={s.status !== "pending"} label="Builder posts photos" sub={s.status === "pending" ? "Waiting" : s.status === "rejected" ? "Sent back, can resubmit" : "Submitted"} />
          <Chain done={s.aiVerdict === "pass"} bad={s.aiVerdict === "flagged"} label="AI check" sub={s.aiVerdict === "pass" ? "Passed" : s.aiVerdict === "flagged" ? "Flagged, inspector blocked" : "Waiting"} />
          <Chain done={s.status === "released"} label="Inspector signs" sub={s.status === "released" ? "Paid to builder" : "Waiting"} last />
        </div>

        {history.length > 1 && (
          <div className="card p-3">
            <div className="mb-2 px-1 text-[13px] font-semibold">Earlier attempts</div>
            {history.slice(1, 4).map((h) => (
              <div key={h.id} className="flex items-center gap-2.5 px-1 py-1.5 text-[12.5px]">
                <img src={h.photos[0]?.url} alt="" className="h-8 w-10 rounded-md object-cover" />
                <span className="flex-1 truncate text-muted">{h.ai_report?.summary || "—"}</span>
                <Tag tone={h.ai_verdict === "pass" ? "good" : "bad"}>{h.ai_verdict || "…"}</Tag>
              </div>
            ))}
          </div>
        )}
        {chain.status !== "active" && (
          <div className="card flex items-center gap-2 p-4 text-[13px]"><Logo size={20} word={false} /> {chain.status === "completed" ? "Every stage is paid. The build is complete." : `Unpaid stages went back to the funder (${usd(chain.refunded)}).`}</div>
        )}
      </div>
    </div>
  );
}

function Meta({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div>
      <div className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-faint">{k}</div>
      <div className={`tnum mt-0.5 text-[13px] ${mono ? "font-mono" : ""}`}>{v}</div>
    </div>
  );
}

function Chain({ done, bad, label, sub, last }: { done: boolean; bad?: boolean; label: string; sub: string; last?: boolean }) {
  return (
    <div className="relative flex gap-3 pb-3 last:pb-0">
      {!last && <span className="absolute left-[13px] top-7 h-[calc(100%-24px)] w-px bg-line-2" />}
      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${bad ? "bg-red-tint text-red" : done ? "bg-green-tint text-green" : "bg-amber-tint text-amber"}`}>
        {bad ? <X size={13} /> : done ? <Check size={13} /> : <Hourglass size={12} />}
      </span>
      <div className="flex flex-1 items-center justify-between text-[13px]">
        <span className="font-medium">{label}</span>
        <span className="text-muted">{sub}</span>
      </div>
    </div>
  );
}

export function NewBuildButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[13px] font-medium ring-1 ring-line hover:bg-canvas">
      <Plus size={14} /> New build
    </button>
  );
}
