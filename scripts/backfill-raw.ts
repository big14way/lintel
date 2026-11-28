// One-off: rebuild the exact hashed strings for rows stored before the *_raw columns existed,
// and write them only if their sha256 equals the hash recorded at the time (and on chain for briefs).
import "dotenv/config";
import { createHash } from "crypto";
import { supabase } from "../app/api/_lib.js";
import { fetchProject } from "../app/src/lib/chain";
const h = (s: string) => createHash("sha256").update(s).digest("hex");
const ordR = (r: any) => ({ v: r.v, project: r.project, stage: r.stage, evidenceHash: r.evidenceHash, verdict: r.verdict, summary: r.summary, checks: r.checks.map((x: any) => ({ id: x.id, label: x.label, status: x.status, detail: x.detail })), model: r.model, referencePhotos: r.referencePhotos, checkedAt: r.checkedAt });
const ordM = (m: any) => ({ v: m.v, project: m.project, stage: m.stage, note: m.note, photos: m.photos.map((p: any) => ({ url: p.url, sha256: p.sha256 })), createdAt: m.createdAt });
const ordB = (b: any, site: boolean) => ({ title: b.title, location: b.location, country: b.country, currency: b.currency, ...(site ? { siteLat: b.siteLat, siteLng: b.siteLng } : {}), stages: b.stages.map((s: any) => ({ name: s.name, description: s.description, amount: s.amount, deadline: s.deadline })) });
(async () => {
  const db = supabase();
  const ev = (await db.from("evidence").select("id,manifest,manifest_hash,ai_report,report_hash,manifest_raw,report_raw")).data || [];
  let ok = 0, bad = 0;
  for (const r of ev) {
    const upd: any = {};
    if (!r.manifest_raw) { const s = JSON.stringify(ordM(r.manifest)); if (h(s) === r.manifest_hash) upd.manifest_raw = s; else { bad++; console.log("manifest mismatch", r.id); } }
    if (r.ai_report && !r.report_raw) { const s = JSON.stringify(ordR(r.ai_report)); if (h(s) === r.report_hash) upd.report_raw = s; else { bad++; console.log("report mismatch", r.id); } }
    if (Object.keys(upd).length) { await db.from("evidence").update(upd).eq("id", r.id); ok++; }
  }
  const pr = (await db.from("projects").select("address,brief,brief_hash,brief_raw")).data || [];
  for (const p of pr) {
    if (p.brief_raw) continue;
    const onchain = (await fetchProject(p.address)).metadataHash;
    const s = [JSON.stringify(ordB(p.brief, "siteLat" in p.brief)), JSON.stringify(ordB(p.brief, false))].find((x) => h(x) === onchain && h(x) === p.brief_hash);
    if (s) { await db.from("projects").update({ brief_raw: s }).eq("address", p.address); ok++; } else { bad++; console.log("brief mismatch", p.address); }
  }
  console.log(`backfilled ${ok} rows, ${bad} mismatches`);
})();
