// Runs the README's try-it path end to end with the real server code and the public demo wallets.
import "dotenv/config";
import fs from "fs";
import path from "path";
import { Keypair, PublicKey } from "@solana/web3.js";
import { BN } from "@anchor-lang/core";
import bs58 from "bs58";
import cfg from "../app/src/config/devnet.json" with { type: "json" };
import { program, sha256Hex, canonical, hexToBytes } from "../app/api/_lib.js";
import projectHandler from "../app/api/project.js";
import prepare from "../app/api/evidence-prepare.js";
import check from "../app/api/evidence-check.js";

const kp = (r: string) => Keypair.fromSecretKey(bs58.decode((cfg as any).roles[r].secret));
const call = (h: any, body: any) => new Promise<any>((resolve) => { const res: any = { code: 200, status(c: number) { this.code = c; return this; }, setHeader() { return this; }, send(s: string) { resolve({ code: this.code, ...JSON.parse(s) }); } }; h({ method: "POST", body }, res); });
const photo = (f: string) => ({ name: f, mime: "image/jpeg", data: fs.readFileSync(path.join(import.meta.dirname, "../app/public/evidence", f)).toString("base64") });
const mint = new PublicKey(cfg.mint), tokenProgram = new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
(async () => {
  const funder = kp("funder"), builder = kp("builder"), inspector = kp("inspector");
  const pf = program(funder), pb = program(builder), pi = program(inspector);
  const now = Math.floor(Date.now() / 1000);
  const brief = { title: "Judge path check", location: "Ikeja, Lagos State", country: "Nigeria", currency: "NGN", stages: [
    { name: "Walls to lintel level", description: "Block walls at window-top height with the lintel band cast", amount: 350, deadline: now + 45 * 86400 },
    { name: "Roofing", description: "Roof trusses up and roofing sheets fixed", amount: 300, deadline: now + 90 * 86400 },
    { name: "Finishing", description: "Plaster, doors, windows, wiring and plumbing done", amount: 250, deadline: now + 150 * 86400 } ] };
  const id = new BN(now);
  const [project] = PublicKey.findProgramAddressSync([Buffer.from("project"), funder.publicKey.toBuffer(), id.toArrayLike(Buffer, "le", 8)], pf.programId);
  const sig = await pf.methods.createProject(id, hexToBytes(sha256Hex(canonical(brief))), brief.stages.map((s) => ({ amount: new BN(s.amount * 1e6), deadline: new BN(s.deadline) })))
    .accounts({ funder: funder.publicKey, builder: builder.publicKey, inspector: inspector.publicKey, attestor: new PublicKey(cfg.attestor), mint, tokenProgram } as any).rpc();
  await call(projectHandler, { address: project.toBase58(), brief, createSig: sig });
  console.log("project", project.toBase58());
  const submit = async (i: number, f: string) => {
    const prep = await call(prepare, { project: project.toBase58(), stage: i, note: "", photos: [photo(f)] });
    const sub = await pb.methods.submitEvidence(i, hexToBytes(prep.manifestHash)).accounts({ builder: builder.publicKey, project } as any).rpc();
    const chk = await call(check, { id: prep.id, submitSig: sub });
    console.log(`stage ${i} ${f}: ${chk.verdict}`, (chk.report?.checks || []).filter((c: any) => c.status === "fail").map((c: any) => c.label).join("; "));
    return chk.verdict;
  };
  const approve = (i: number) => pi.methods.approveStage(i).accounts({ authority: inspector.publicKey, project, builder: builder.publicKey, mint, tokenProgram } as any).rpc();
  if ((await submit(0, "stage-blockwork.jpg")) === "pass") console.log("approve walls", (await approve(0)).slice(0, 12));
  if ((await submit(1, "other-site.jpg")) === "flagged") {
    try { await approve(1); console.log("UNEXPECTED: approve went through"); } catch (e: any) { console.log("approve refused:", /AiNotPassed/.test(String(e)) ? "AiNotPassed" : String(e).slice(0, 80)); }
    await pi.methods.rejectStage(1, hexToBytes(sha256Hex("send back"))).accounts({ authority: inspector.publicKey, project } as any).rpc();
    if ((await submit(1, "stage-roof.jpg")) === "pass") console.log("approve roof", (await approve(1)).slice(0, 12));
  }
})().catch((e) => { console.error(String(e).slice(0, 300)); process.exit(1); });
