// Creates the demo build on devnet and runs stage 1 (foundation) through the real
// server handlers: upload -> submit_evidence -> AI check -> inspector approve.
import "dotenv/config";
import fs from "fs";
import path from "path";
import { Keypair, PublicKey } from "@solana/web3.js";
import { BN } from "@anchor-lang/core";
import bs58 from "bs58";
import cfg from "../app/src/config/devnet.json";
import { program, sha256Hex, canonical, hexToBytes } from "../app/api/_lib";
import projectHandler from "../app/api/project";
import prepare from "../app/api/evidence-prepare";
import check from "../app/api/evidence-check";

const kp = (r: "funder" | "builder" | "inspector") => Keypair.fromSecretKey(bs58.decode((cfg as any).roles[r].secret));
const call = (h: any, body: any) =>
  new Promise<any>((resolve) => {
    const res: any = { code: 200, status(c: number) { this.code = c; return this; }, setHeader() { return this; }, send(s: string) { resolve({ code: this.code, ...JSON.parse(s) }); } };
    h({ method: "POST", body }, res);
  });
const photo = (f: string) => ({ name: f, mime: "image/jpeg", data: fs.readFileSync(path.join(__dirname, "../app/public/evidence", f)).toString("base64") });

export const DEMO_BRIEF = (now: number) => ({
  title: "Mama's bungalow",
  location: "Ughelli, Delta State",
  country: "Nigeria",
  currency: "NGN",
  siteLat: 5.4986,
  siteLng: 6.0039,
  stages: [
    { name: "Foundation", description: "Footings dug and cast, DPC laid, oversite slab poured", amount: 2000, deadline: now + 30 * 86400 },
    { name: "Walls to lintel level", description: "Block walls raised to window-top height with the lintel/ring beam cast", amount: 3500, deadline: now + 75 * 86400 },
    { name: "Roofing", description: "Roof trusses up and roofing sheets fixed", amount: 3000, deadline: now + 120 * 86400 },
    { name: "Finishing", description: "Plaster, doors, windows, wiring and plumbing done", amount: 2500, deadline: now + 180 * 86400 },
  ],
});

(async () => {
  const funder = kp("funder"), builder = kp("builder"), inspector = kp("inspector");
  const pf = program(funder);
  const now = Math.floor(Date.now() / 1000);
  const brief = DEMO_BRIEF(now);
  const id = new BN(Number(process.argv[2] || now));
  const [project] = PublicKey.findProgramAddressSync([Buffer.from("project"), funder.publicKey.toBuffer(), id.toArrayLike(Buffer, "le", 8)], pf.programId);
  const sig = await pf.methods
    .createProject(id, hexToBytes(sha256Hex(canonical(brief))), brief.stages.map((s) => ({ amount: new BN(s.amount * 1e6), deadline: new BN(s.deadline) })))
    .accounts({ funder: funder.publicKey, builder: builder.publicKey, inspector: inspector.publicKey, attestor: new PublicKey(cfg.attestor), mint: new PublicKey(cfg.mint), tokenProgram: new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA") } as any)
    .rpc();
  console.log("project", project.toBase58(), "create", sig);
  console.log("brief", await call(projectHandler, { address: project.toBase58(), brief, createSig: sig, fxRateStart: 1530 }));

  const mint = new PublicKey(cfg.mint), tokenProgram = new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
  const pb = program(builder), pi = program(inspector);
  async function stage(i: number, file: string, note: string) {
    const prep = await call(prepare, { project: project.toBase58(), stage: i, note, photos: [photo(file)] });
    if (prep.code !== 200) throw new Error(prep.error);
    const sub = await pb.methods.submitEvidence(i, hexToBytes(prep.manifestHash)).accounts({ builder: builder.publicKey, project } as any).rpc();
    const chk = await call(check, { id: prep.id, submitSig: sub });
    console.log(`stage ${i} ${file}: ${chk.verdict} ${chk.error || ""}`, (chk.report?.checks || []).map((c: any) => `${c.label}=${c.status}`).join(", "));
    return chk.verdict;
  }
  // Stage 1: AI says the slab is still curing; the funder saw it finished on a video call and releases it herself.
  await stage(0, "stage-foundation.jpg", "Slab poured and curing. Footings were cast last week.");
  console.log("funder release", await pf.methods.funderRelease(0).accounts({ authority: funder.publicKey, project, builder: builder.publicKey, mint, tokenProgram } as any).rpc());
  // Stage 2: normal path, AI pass then inspector approval.
  if ((await stage(1, "stage-blockwork.jpg", "All walls at lintel level, lintel band cast on every opening.")) === "pass")
    console.log("inspector approve", await pi.methods.approveStage(1).accounts({ authority: inspector.publicKey, project, builder: builder.publicKey, mint, tokenProgram } as any).rpc());
  fs.writeFileSync(path.join(__dirname, "../app/src/config/demo-project.json"), JSON.stringify({ project: project.toBase58(), id: id.toString() }, null, 2));
})().catch((e) => { console.error(e); process.exit(1); });
