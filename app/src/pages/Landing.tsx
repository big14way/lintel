import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Asterisk, Camera, Check, CircleCheck, Hourglass, Lock, Minus, Plus, RotateCcw, ShieldCheck, Sparkles, X } from "lucide-react";
import { Link } from "react-router-dom";
import { CTA, Logo, Reveal, SPRING, Tag, Words, usd } from "../components/ui";
import { Dashboard } from "../components/Dashboard";
import { DEMO_PROJECT, explorer, type Role } from "../lib/chain";
import { useProject } from "../lib/useProject";

const PROGRAM = "62hPTcWufHnMoCPPcspxV3agb26UfL4eqVUZYKvgLdXL";

export default function Landing() {
  return (
    <div className="bg-canvas">
      <Nav />
      <Hero />
      <Families />
      <HowItWorks />
      <Features />
      <Stats />
      <Marquee />
      <Builders />
      <Faq />
      <FooterCta />
      <Footer />
    </div>
  );
}

function Nav() {
  return (
    <div className="fixed inset-x-0 top-4 z-50 px-4">
      <nav className="mx-auto flex h-[58px] max-w-[1200px] items-center rounded-[18px] bg-white/90 pl-4 pr-2 shadow-[0_1px_2px_rgba(52,40,10,0.04),0_12px_32px_-12px_rgba(40,60,30,0.18)] ring-1 ring-line backdrop-blur">
        <Link to="/"><Logo size={26} /></Link>
        <div className="mx-auto hidden items-center gap-1 md:flex">
          {[["How it works", "#how"], ["Approvals", "#features"], ["Builders", "#builders"], ["FAQ", "#faq"]].map(([l, h], i) => (
            <a key={l} href={h} className={`rounded-full px-3.5 py-2 text-[14px] ${i === 0 ? "bg-canvas-2 text-ink" : "text-muted hover:text-ink"}`}>{l}</a>
          ))}
        </div>
        <a href={explorer(PROGRAM, "address")} target="_blank" rel="noreferrer" className="mr-3 hidden text-[14px] text-muted hover:text-ink sm:block">On-chain</a>
        <CTA to="/app">Open the app</CTA>
      </nav>
    </div>
  );
}

function Hero() {
  const p = useProject(DEMO_PROJECT);
  const [role, setRole] = useState<Role>("funder");
  return (
    <section className="relative overflow-hidden pt-[150px]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[620px] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(200,242,122,0.35),transparent_70%)]" />
      <div className="container-x relative text-center">
        <Reveal y={10}>
          <a href="#how" className="mx-auto mb-7 inline-flex h-8 items-center gap-2 rounded-full bg-white pl-1.5 pr-3 text-[13px] text-muted shadow-[var(--shadow-card)] ring-1 ring-line">
            <span className="rounded-full bg-green px-2 py-0.5 text-[11px] font-semibold text-white">New</span> AI now checks every site photo <span className="text-faint">→</span>
          </a>
        </Reveal>
        <Words as="h1" className="display mx-auto max-w-[980px]" text="Every brick, checked before it is paid." highlight="checked" />
        <Reveal delay={0.35}>
          <p className="lead mx-auto mt-6 max-w-[620px]">Building a house back home from abroad? Lock the budget in dollars on Solana. Each stage pays the builder only when the site photos pass an AI check and an inspector signs.</p>
        </Reveal>
        <Reveal delay={0.45} className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <CTA to="/app">Try the live demo</CTA>
          <CTA dark={false} href="#how">See how it works</CTA>
        </Reveal>
        <Reveal delay={0.55}>
          <p className="mt-5 text-[13px] text-muted">
            <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-green align-middle" />
            Program live on Solana devnet · <a className="underline decoration-line-2 underline-offset-2" href={explorer(PROGRAM, "address")} target="_blank" rel="noreferrer">62hP…dXL</a>
          </p>
        </Reveal>
      </div>
      <Reveal delay={0.4} y={40} className="container-x relative mt-14">
        <div data-v="hero-frame" className="frame">
          <div className="flex items-center gap-2 rounded-t-[18px] border-b border-line bg-white px-4 py-2.5">
            <span className="flex gap-1.5">{[0, 1, 2].map((i) => <span key={i} className="h-2.5 w-2.5 rounded-full bg-canvas-2" />)}</span>
            <span className="ml-3 font-mono text-[12px] text-muted">lintel.app / {p.row?.title?.toLowerCase().replace(/\W+/g, "-") || "build"} / <b className="text-ink">overview</b></span>
            <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-green-tint px-2 py-0.5 text-[11.5px] text-green"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green" /> Live from devnet</span>
          </div>
          {p.chain ? (
            <Dashboard embedded chain={p.chain} row={p.row} evidence={p.evidence} fx={p.fx} role={role} onRole={setRole} reload={p.reload} />
          ) : (
            <div className="grid h-[560px] place-items-center rounded-b-[18px] bg-canvas text-muted">Loading the demo build from Solana…</div>
          )}
        </div>
        <p className="mt-3 text-center font-mono text-[12px] text-faint">This dashboard is live. Switch roles in the sidebar.</p>
      </Reveal>
    </section>
  );
}

function Families() {
  return (
    <section className="pt-36">
      <div className="container-x text-center">
        <div className="eyebrow mb-4">Built for families abroad</div>
        <Words className="title" text="Less trusting. More building." />
      </div>
      <Reveal className="container-x mt-12">
        <div className="relative overflow-hidden rounded-[24px]">
          <img src="/photos/hero-house.webp" alt="A brick house under construction with its roof on" className="h-[560px] w-full object-cover object-[50%_38%]" />
          <div className="absolute right-5 top-5 inline-flex items-center gap-1.5 rounded-full bg-lime px-3 py-1.5 text-[13px] font-medium text-green-ink"><CircleCheck size={14} /> Roofing passed the AI check</div>
          <div className="absolute bottom-5 left-5 w-[min(360px,calc(100%-40px))] rounded-[16px] bg-white/95 p-5 shadow-[var(--shadow-frame)] backdrop-blur">
            <div className="eyebrow mb-3">What families get back</div>
            {["Proof of every stage, not a phone call", "Money that waits for the work", "The budget kept in dollars until it is spent"].map((t) => (
              <div key={t} className="flex items-center gap-2.5 py-1.5 text-[14px]"><Check size={15} className="text-green" /> {t}</div>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
}

const STEPS = [
  { k: "Fund", t: "Lock the budget once", d: "Split the build into stages with an amount and a deadline each. The whole budget moves into a vault that only the Lintel program can open.", icon: Lock },
  { k: "Build", t: "The builder posts proof", d: "When a stage is done, the builder takes photos on site. Their fingerprints are signed onto Solana, so nobody can swap them later.", icon: Camera },
  { k: "Check", t: "AI compares with last stage", d: "Is it the same house? Is the stage really done? Are these photos new? The verdict and a hash of the report are written on chain.", icon: Sparkles },
  { k: "Release", t: "The inspector signs, money moves", d: "Only after a pass can the inspector approve. The program pays the builder that stage and nothing more. Miss a deadline and the family takes the rest back.", icon: ShieldCheck },
];

function HowItWorks() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % STEPS.length), 5200);
    return () => clearInterval(t);
  }, [i]);
  return (
    <section id="how" className="pt-40">
      <div className="container-x text-center">
        <div className="eyebrow mb-4">How it works</div>
        <Words className="title mx-auto max-w-[760px]" text="From first transfer to the keys in four steps." />
        <Reveal><p className="lead mx-auto mt-5 max-w-[520px] text-[17px]">Click through each step to see what each person sees. Everything below is the real app.</p></Reveal>
      </div>
      <div className="container-x mt-14 grid gap-5 lg:grid-cols-[440px_1fr]">
        <div className="space-y-3">
          {STEPS.map((s, j) => (
            <button key={s.k} onClick={() => setI(j)} className={`block w-full rounded-[16px] p-4 text-left transition-all ${i === j ? "bg-white shadow-[var(--shadow-card)] ring-1 ring-line" : "opacity-60 hover:opacity-100"}`}>
              <div className="flex gap-3">
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-mono text-[13px] ${i === j ? "bg-green text-white" : "bg-canvas-2 text-muted"}`}>0{j + 1}</span>
                <div>
                  <div className="h3 text-[19px]">{s.k}: {s.t}</div>
                  <AnimatePresence initial={false}>
                    {i === j && (
                      <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={SPRING} className="overflow-hidden pt-1.5 text-[15px] leading-relaxed text-muted">{s.d}</motion.p>
                    )}
                  </AnimatePresence>
                  {i === j && <motion.div key={`bar${i}`} className="mt-3 h-0.5 origin-left rounded-full bg-green" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 5.2, ease: "linear" }} />}
                </div>
              </div>
            </button>
          ))}
        </div>
        <div className="relative min-h-[440px] overflow-hidden rounded-[24px] bg-[linear-gradient(160deg,#e4f4d6,#f3f7ea_55%,#eef3e4)] p-6 ring-1 ring-line sm:p-10">
          <AnimatePresence mode="wait">
            <motion.div key={i} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={SPRING} className="mx-auto max-w-[520px]">
              {i === 0 && <FundMock />}
              {i === 1 && <BuildMock />}
              {i === 2 && <CheckMock />}
              {i === 3 && <ReleaseMock />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function MockCard({ title, tag, children }: { title: string; tag: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-[16px] bg-white p-5 shadow-[var(--shadow-frame)]">
      <div className="mb-4 flex items-center justify-between"><div className="text-[16px] font-semibold">{title}</div>{tag}</div>
      {children}
    </div>
  );
}
const Row = ({ a, b, strong }: { a: string; b: string; strong?: boolean }) => (
  <div className="flex items-center justify-between border-b border-line py-2.5 text-[14px] last:border-0"><span className="text-muted">{a}</span><span className={`tnum ${strong ? "font-semibold" : ""}`}>{b}</span></div>
);
function FundMock() {
  return (
    <MockCard title="New build · Mama's bungalow" tag={<Tag tone="neutral">Draft</Tag>}>
      {[["Foundation", 2000], ["Walls to lintel level", 3500], ["Roofing", 3000], ["Finishing", 2500]].map(([n, a], j) => <Row key={j} a={`0${j + 1}  ${n}`} b={usd(a as number)} />)}
      <Row a="Locked in the vault" b={usd(11000)} strong />
      <div className="mt-4 h-11 rounded-full bg-green text-center text-[14px] font-medium leading-[44px] text-white">Lock $11,000 and start</div>
    </MockCard>
  );
}
function BuildMock() {
  return (
    <MockCard title="Roofing · post photos" tag={<Tag tone="warn">Due in 41 days</Tag>}>
      <div className="grid grid-cols-3 gap-2">
        <img src="/evidence/stage-roof.jpg" alt="" className="aspect-[4/3] rounded-[10px] object-cover" />
        <img src="/photos/stage-walls.webp" alt="" className="aspect-[4/3] rounded-[10px] object-cover" />
        <div className="grid aspect-[4/3] place-items-center rounded-[10px] border border-dashed border-line-2 text-faint"><Camera size={18} /></div>
      </div>
      <div className="mt-3 rounded-[10px] bg-canvas p-3 font-mono text-[11.5px] text-muted">fingerprint 7e3a91c0…b42f → signed on Solana</div>
      <div className="mt-4 h-11 rounded-full bg-green text-center text-[14px] font-medium leading-[44px] text-white">Submit 2 photos for Roofing</div>
    </MockCard>
  );
}
function CheckMock() {
  const checks: [string, boolean][] = [["New photos, not reused", true], ["Same house as last stage", false], ["Roofing visibly done", false], ["Real site photo, not stock or a screen", true]];
  return (
    <MockCard title="AI checks · attempt 1" tag={<Tag tone="bad">Flagged</Tag>}>
      <div className="mb-3 grid grid-cols-2 gap-2">
        <div className="relative"><img src="/evidence/stage-blockwork.jpg" alt="" className="aspect-[4/3] rounded-[10px] object-cover" /><span className="absolute bottom-1.5 left-1.5 rounded bg-white/90 px-1.5 text-[10.5px]">Last approved</span></div>
        <div className="relative"><img src="/evidence/other-site.jpg" alt="" className="aspect-[4/3] rounded-[10px] object-cover" /><span className="absolute bottom-1.5 left-1.5 rounded bg-white/90 px-1.5 text-[10.5px]">Submitted</span></div>
      </div>
      {checks.map(([l, ok]) => (
        <div key={l} className="flex items-center gap-2.5 py-1.5 text-[14px]">
          <span className={`grid h-5 w-5 place-items-center rounded-full ${ok ? "bg-green-tint text-green" : "bg-red-tint text-red"}`}>{ok ? <Check size={12} /> : <X size={12} />}</span>{l}
        </div>
      ))}
      <div className="mt-2 rounded-[10px] bg-red-tint px-3 py-2 text-[13px] text-red">Different building, no roof sheets. The inspector cannot approve this.</div>
    </MockCard>
  );
}
function ReleaseMock() {
  return (
    <MockCard title="Roofing · approval" tag={<Tag tone="good">Paid</Tag>}>
      {[["Builder posts photos", "Submitted"], ["AI check", "Passed"], ["Inspector signs", "Paid $3,000"]].map(([a, b]) => (
        <div key={a} className="flex items-center gap-3 py-2 text-[14px]"><span className="grid h-7 w-7 place-items-center rounded-full bg-green-tint text-green"><Check size={13} /></span><span className="font-medium">{a}</span><span className="ml-auto text-muted">{b}</span></div>
      ))}
      <Row a="Left in vault" b={usd(2500)} />
      <div className="mt-3 flex items-center gap-2 rounded-[10px] bg-canvas px-3 py-2.5 text-[13px] text-muted"><RotateCcw size={14} /> If Finishing misses its deadline, the $2,500 goes back to you.</div>
    </MockCard>
  );
}

function Features() {
  const [tab, setTab] = useState(0);
  const tabs = ["Stages", "Approvals", "Refunds"];
  const bgs = ["bg-canvas-2", "bg-lime", "bg-canvas-2"];
  return (
    <section id="features" className={`mt-40 transition-colors duration-700 ${bgs[tab]}`}>
      <div className="container-x grid min-h-[720px] items-center gap-12 py-24 lg:grid-cols-[1fr_1.1fr]">
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={SPRING}>
            <div className="eyebrow mb-4 text-ink/70">0{tab + 1} / {tabs[tab]}</div>
            <h2 className="title max-w-[520px]">{["Every stage carries its own lock.", "A yes or no backed by proof.", "Missed deadline? The money comes home."][tab]}</h2>
            <p className="lead mt-5 max-w-[500px] text-ink/70">{[
              "An amount and a deadline per stage. The program pays stages in order, one at a time, so the builder can never draw the roof money while the walls are still going up.",
              "The inspector sees the photos, the AI checks and the last approved stage side by side. The program refuses an approval until the AI has passed this exact evidence.",
              "If the current stage is not signed off by its deadline, the family takes back every unpaid dollar in one transaction. Nobody can stop it, including us.",
            ][tab]}</p>
            <div className="mt-6 space-y-2.5">
              {[["Up to 8 stages per build", "Paid strictly in order", "USDC, so the budget keeps its value"], ["AI verdict written on chain", "Inspector cannot override a flag", "Family can release it themselves"], ["Refund opens after the deadline", "Paid stages stay paid", "Every move has a Solana receipt"]][tab].map((t) => (
                <div key={t} className="flex items-center gap-2.5 text-[15px]"><CircleCheck size={16} className="text-green" /> {t}</div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
        <AnimatePresence mode="wait">
          <motion.div key={`m${tab}`} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={SPRING}>
            {tab === 0 && <StagesVisual />}
            {tab === 1 && <ApprovalVisual />}
            {tab === 2 && <RefundVisual />}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="flex justify-center pb-10">
        <div className="inline-flex rounded-full bg-white p-1 ring-1 ring-line">
          {tabs.map((t, j) => (
            <button key={t} onClick={() => setTab(j)} className={`relative rounded-full px-4 py-1.5 font-mono text-[13px] ${tab === j ? "text-ink" : "text-faint"}`}>
              {tab === j && <motion.span layoutId="tabpill" className="absolute inset-0 rounded-full bg-canvas-2" transition={SPRING} />}
              <span className="relative">0{j + 1} {t}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function StagesVisual() {
  const st: [string, number, string][] = [["Foundation", 2000, "Paid"], ["Walls to lintel level", 3500, "Paid"], ["Roofing", 3000, "Needs sign-off"], ["Finishing", 2500, "Locked"]];
  return (
    <div className="rounded-[20px] bg-white p-6 shadow-[var(--shadow-frame)]">
      <div className="mb-5 flex items-center justify-between"><div className="text-[16px] font-semibold">Mama's bungalow · Ikeja, Lagos</div><Tag tone="dark">$11,000 locked</Tag></div>
      {st.map(([n, a, s], j) => (
        <div key={n} className="mb-4 last:mb-0">
          <div className="mb-1.5 flex justify-between text-[14px]"><span><span className="mr-2 font-mono text-[12px] text-faint">0{j + 1}</span>{n}</span><span className="flex items-center gap-2"><span className="tnum text-muted">{usd(a)}</span><Tag tone={s === "Paid" ? "good" : s === "Locked" ? "neutral" : "warn"}>{s}</Tag></span></div>
          <div className="h-2 overflow-hidden rounded-full bg-canvas-2"><motion.div className={`h-full rounded-full ${s === "Paid" ? "bg-green" : "bg-amber"}`} initial={{ width: 0 }} animate={{ width: s === "Paid" ? "100%" : s === "Locked" ? "0%" : "60%" }} transition={{ duration: 1.2, ease: [0.7, 0, 0.2, 1], delay: 0.2 + j * 0.13 }} /></div>
        </div>
      ))}
    </div>
  );
}
function ApprovalVisual() {
  return (
    <div className="space-y-3">
      <div className="rounded-[16px] bg-white p-5 shadow-[var(--shadow-card)]">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-amber-tint text-[13px] font-semibold text-amber">03</span>
          <div className="flex-1"><div className="text-[17px] font-semibold">Roofing, Mama's bungalow</div><div className="text-[13px] text-muted">Submitted by the builder · 2 photos · 1 hour ago</div></div>
          <div className="text-right"><div className="tnum text-[24px] font-semibold">$3,000.00</div><Tag tone="warn">Needs sign-off</Tag></div>
        </div>
        <div className="mt-4 grid grid-cols-4 gap-3 border-t border-line pt-3 font-mono text-[10.5px] uppercase tracking-[0.1em] text-faint">
          {[["Stage", "3 of 4"], ["Deadline", "120 days"], ["Attempt", "2"], ["Vault left", "$5,500"]].map(([k, v]) => <div key={k}>{k}<div className="mt-0.5 font-sans text-[13px] normal-case tracking-normal text-ink">{v}</div></div>)}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1.2fr_1fr]">
        <div className="rounded-[16px] bg-white p-4 shadow-[var(--shadow-card)]">
          <div className="mb-2 flex justify-between text-[14px] font-semibold">AI checks <span className="text-[12px] font-normal text-muted">4 of 4 passed</span></div>
          {["New photos, not reused", "Same house as last stage", "Roofing visibly done", "Real site photo"].map((c) => <div key={c} className="flex items-center gap-2 py-1 text-[13.5px]"><span className="grid h-5 w-5 place-items-center rounded-full bg-green-tint text-green"><Check size={12} /></span>{c}</div>)}
        </div>
        <div className="rounded-[16px] bg-white p-4 shadow-[var(--shadow-card)]">
          <div className="mb-2 text-[14px] font-semibold">Approval chain</div>
          {[["Builder", "Submitted", true], ["AI check", "Passed", true], ["You, inspector", "Waiting", false]].map(([a, b, ok]) => (
            <div key={a as string} className="flex items-center gap-2.5 py-1.5 text-[13.5px]"><span className={`grid h-6 w-6 place-items-center rounded-full ${ok ? "bg-green-tint text-green" : "bg-amber-tint text-amber"}`}>{ok ? <Check size={12} /> : <Hourglass size={11} />}</span><span className="font-medium">{a as string}</span><span className="ml-auto text-muted">{b as string}</span></div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <span className="inline-flex h-10 items-center gap-2 rounded-full bg-green px-4 text-[14px] font-medium text-white"><Check size={15} /> Approve $3,000</span>
        <span className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[14px] text-red ring-1 ring-line"><X size={15} /> Send back</span>
      </div>
      <div className="inline-flex items-center gap-2 rounded-full bg-green-ink px-4 py-2 text-[13px] text-white"><Sparkles size={14} className="text-lime" /> Flagged evidence: the program refuses approval</div>
    </div>
  );
}
function RefundVisual() {
  return (
    <div className="rounded-[20px] bg-white p-6 shadow-[var(--shadow-frame)]">
      <div className="mb-4 flex items-center justify-between"><div className="text-[16px] font-semibold">Finishing missed its deadline</div><Tag tone="bad">12 days late</Tag></div>
      <Row a="Paid to the builder (stays paid)" b={usd(8500)} />
      <Row a="Unpaid, back to the family" b={usd(2500)} strong />
      <div className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-medium text-white"><RotateCcw size={15} /> Take back $2,500</div>
      <div className="mt-4 font-mono text-[11.5px] text-faint">reclaim() · signed by the funder only · Solana devnet</div>
    </div>
  );
}

function Stats() {
  const s: [string, string, string][] = [
    ["$729", "B", "Sent home by migrants in 2025 (IFAD)"],
    ["47", "%", "Of remittances in one Accra study meant for houses"],
    ["3", " checks", "Photos, AI verdict and inspector, before any payout"],
    ["0", " custodians", "Nobody, us included, can move the money outside the rules"],
  ];
  return (
    <section className="container-x mt-36">
      <div className="grid border-y border-line sm:grid-cols-2 lg:grid-cols-4">
        {s.map(([n, u, l], j) => (
          <Reveal key={l} delay={j * 0.08} className={`py-9 sm:px-6 ${j ? "lg:border-l lg:border-line" : "sm:pl-0"}`}>
            <div className="tnum text-[56px] font-semibold leading-none tracking-[-0.05em]">{n}<span className="text-[26px] text-green">{u}</span></div>
            <div className="mt-3 max-w-[220px] text-[14.5px] text-muted">{l}</div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Marquee() {
  const words = ["Foundation", "Walls", "Lintel", "Roofing", "Finishing", "Keys"];
  const row = [...words, ...words];
  return (
    <section className="mt-32 overflow-hidden py-6">
      <div className="marquee">
        {[...row, ...row].map((w, j) => (
          <span key={j} className="flex items-center">
            <span className="px-8 text-[clamp(64px,9vw,128px)] font-semibold leading-none tracking-[-0.05em] text-green-ink">{w}</span>
            <Asterisk className="text-lime" size={56} strokeWidth={2.5} />
          </span>
        ))}
      </div>
    </section>
  );
}

function Builders() {
  return (
    <section id="builders" className="container-x mt-40">
      <Reveal>
        <div className="grid overflow-hidden rounded-[24px] bg-green-ink lg:grid-cols-[1.15fr_1fr]">
          <div className="flex flex-col justify-center p-10 text-white sm:p-12">
            <div className="eyebrow mb-4 text-white/60">For builders</div>
            <h2 className="title max-w-[460px] text-[#eef4e8]">Paid the day it is signed off.</h2>
            <p className="mt-5 max-w-[440px] text-[16px] leading-relaxed text-white/70">No more chasing the family for the next transfer. Post photos from your phone when a stage is done; once it passes, the money for that stage is yours.</p>
            <div className="mt-8 flex gap-10">
              <div><div className="text-[34px] font-semibold tracking-[-0.03em]">1 phone</div><div className="text-[13px] text-white/60">to post proof</div></div>
              <div><div className="text-[34px] font-semibold tracking-[-0.03em]">USDC</div><div className="text-[13px] text-white/60">paid per stage</div></div>
            </div>
          </div>
          <img src="/photos/builders-pour.webp" alt="Two builders pouring a concrete slab" className="h-full min-h-[420px] w-full object-cover" />
        </div>
      </Reveal>
    </section>
  );
}

const FAQ: [string, string][] = [
  ["Why not just send money to a relative or a builder?", "Because once it is sent, it is gone. Lintel keeps the money locked until there is proof for each stage, and it stays in dollars until each stage is paid, so the budget does not move with the local currency while the house goes up."],
  ["Who is the inspector?", "Anyone the family trusts who is not the builder: a surveyor, an engineer, a friend who lives nearby. Their only power is to approve a stage that already passed the AI check, or send it back."],
  ["Can the AI be fooled?", "It is one of three checks, not the only one. It compares the new photos with the last approved stage, rejects reused photos by their fingerprint and looks for stock or screen photos. A human inspector still signs, and the family can always release or refuse."],
  ["How does the builder get local money?", "The builder is paid in USDC on Solana. Cashing out to a local bank goes through an off-ramp. In this devnet demo that last step is not live yet."],
  ["Is this live with real money?", "No. This is a hackathon build on Solana devnet using test USDC. The program, the AI check and the app are real and working; mainnet would need audits first."],
];

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="container-x mt-40 grid gap-12 lg:grid-cols-[1fr_1.4fr]">
      <div>
        <Words className="title max-w-[420px]" text="Questions families ask first." />
        <p className="lead mt-5 text-[17px]">Anything else? Open the demo and try every role yourself.</p>
        <Link to="/app" className="mt-5 inline-flex items-center gap-1.5 text-[15px] font-medium text-green">Open the demo →</Link>
      </div>
      <div>
        {FAQ.map(([q, a], j) => (
          <div key={q} className="border-b border-line">
            <button onClick={() => setOpen(open === j ? -1 : j)} className="flex w-full items-center justify-between gap-6 py-6 text-left text-[18px] font-medium tracking-[-0.01em]">
              {q}
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-canvas-2">{open === j ? <Minus size={15} /> : <Plus size={15} />}</span>
            </button>
            <AnimatePresence initial={false}>
              {open === j && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={SPRING} className="overflow-hidden">
                  <p className="max-w-[640px] pb-6 text-[16px] leading-relaxed text-muted">{a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </section>
  );
}

function FooterCta() {
  return (
    <section data-v="cta" className="container-x mt-36">
      <Reveal>
        <div className="relative overflow-hidden rounded-[24px] bg-green-ink">
          <img src="/photos/cta-bricklaying.webp" alt="" className="absolute inset-0 h-full w-full object-cover opacity-30 mix-blend-luminosity" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(11,42,30,0.95),rgba(11,42,30,0.55))]" />
          <div className="relative px-8 py-20 sm:px-16">
            <h2 className="display max-w-[760px] text-[clamp(40px,5vw,72px)] text-[#eef4e8]">Build back home, without the guesswork.</h2>
            <p className="mt-6 max-w-[520px] text-[17px] text-white/70">Fund a demo build, post photos as the builder, and approve as the inspector. It takes two minutes.</p>
            <div className="mt-8"><CTA to="/app">Try the live demo</CTA></div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function Footer() {
  return (
    <footer className="mt-28 border-t border-line">
      <div className="container-x grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo size={26} />
          <p className="mt-4 max-w-[340px] text-[15px] leading-relaxed text-muted">Milestone escrow for people building a house back home from abroad. Money on Solana, proof from the site, sign-off from someone you trust.</p>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-green-tint px-2.5 py-1 text-[12.5px] text-green"><span className="h-1.5 w-1.5 rounded-full bg-green" /> Program live on devnet</span>
        </div>
        <div>
          <div className="mb-3 text-[14px] font-semibold">Product</div>
          {[["Live demo", "/app"], ["How it works", "#how"], ["Approvals", "#features"], ["FAQ", "#faq"]].map(([l, h]) => <a key={l} href={h} className="block py-1.5 text-[15px] text-muted hover:text-ink">{l}</a>)}
        </div>
        <div>
          <div className="mb-3 text-[14px] font-semibold">Proof</div>
          {[["Program on Solana", explorer(PROGRAM, "address")], ["Source code", "https://github.com/big14way/lintel"], ["Demo build", explorer(DEMO_PROJECT, "address")]].map(([l, h]) => <a key={l} href={h} target="_blank" rel="noreferrer" className="block py-1.5 text-[15px] text-muted hover:text-ink">{l}</a>)}
        </div>
      </div>
      <div className="container-x overflow-hidden">
        <div className="select-none bg-[linear-gradient(180deg,rgba(13,107,71,0.14),rgba(13,107,71,0.03))] bg-clip-text text-center text-[clamp(120px,24vw,340px)] font-semibold leading-[0.8] tracking-[-0.06em] text-transparent">lintel</div>
      </div>
      <div className="container-x flex flex-wrap items-center justify-between gap-3 border-t border-line py-6 text-[13px] text-faint">
        <span>Built by Godswill Idolor for the Dev3pack Global Hackathon, 2026. Devnet only, test USDC, not financial advice.</span>
        <span>Photos: Unsplash (Divaris Shirichena, Hammilton Ojijo, Solømen, Sebastian)</span>
      </div>
    </footer>
  );
}
