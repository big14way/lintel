// Step 2 of a submission: check the evidence the builder just signed on chain and
// record the verdict on chain with the attestor key. The full report is stored
// off chain and its sha256 goes on chain, so nobody can edit it afterwards.
import { supabase, program, pk, sha256Hex, canonical, bytesToHex, hexToBytes, send, readJson, env } from "./_lib.js";

// sha256 of the demo photos in app/public/evidence (stage-roof, other-site, stage-walls, stage-blockwork)
const DEMO_PHOTOS = new Set([
  "2a05ceae12578b948ff2147f5d6648ea1a9681bfdd891c52bd855b60b67d4480",
  "e5d01f387c58ddfb89fb90d2c6c7b328f03a3a3a51b32c9a4a51e70fec43292e",
  "49f25c90baf8a1156215a6cc5868e8a46cbcba4fe50d2bb09208c2ca7eddd615",
  "702c8cf6af9d7817ea665a79ed82a0d0b904cc8306c95b11064121baa0e1404f",
]);

type Check = { id: string; label: string; status: "pass" | "warn" | "fail"; detail: string };

const SYSTEM = `You check construction progress photos for an escrow service. A family abroad pays a builder stage by stage; money for a stage is only released when the photos show that stage is really done on THEIR site. Builders sometimes send photos of a different building, an old photo from an earlier stage, a stock photo or a screenshot. Be strict but fair. Judge only what the photos show. Do not call a photo stock or staged just because it is sharp, well lit or well composed; good phone cameras take good photos. Mark it staged only for concrete signs: a watermark, a render or CGI look, screen pixels or UI, a frame or screenshot border, obvious editing, or a scene that contradicts the stage. If a stage is mostly done but small parts are not visible, say so and still judge whether the main work of the stage is clearly done. Reply with JSON only.`;

function haversineKm(a: [number, number], b: [number, number]) {
  const R = 6371, rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]), dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export async function askModel(stageName: string, stageDesc: string, reference: string[], fresh: string[]) {
  const content: any[] = [];
  if (reference.length) {
    content.push({ type: "text", text: `REFERENCE: photos approved for the previous stage of this same house.` });
    reference.slice(0, 2).forEach((url) => content.push({ type: "image", source: { type: "url", url } }));
  } else {
    content.push({ type: "text", text: "There are no earlier approved photos for this house yet." });
  }
  content.push({ type: "text", text: `NEW: photos the builder submitted for the stage "${stageName}" (${stageDesc}).` });
  fresh.slice(0, 3).forEach((url) => content.push({ type: "image", source: { type: "url", url } }));
  content.push({
    type: "text",
    text: `Answer as JSON with these keys:
{"same_site": true|false|null (null if no reference), "same_site_reason": "...",
 "stage_done": true|false, "stage_reason": "...",
 "new_progress": true|false|null (null if no reference), "progress_reason": "...",
 "looks_staged": true|false (stock photo, render, screenshot, photo of a screen, heavy editing), "staged_reason": "...",
 "summary": "one plain sentence for the family abroad"}`,
  });

  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": env("ANTHROPIC_API_KEY"), "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5", max_tokens: 1500, system: SYSTEM, messages: [{ role: "user", content }] }),
  });
  const d: any = await r.json();
  if (!r.ok) throw new Error(`model error: ${d?.error?.message || r.status}`);
  const text = (d.content || []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("\n");
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("model returned no JSON");
  return { ...JSON.parse(m[0]), model: d.model };
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  try {
    const { id, submitSig } = await readJson(req);
    const db = supabase();
    const ev = await db.from("evidence").select("*").eq("id", id).single();
    if (ev.error || !ev.data) return send(res, 404, { error: "evidence not found" });
    const row = ev.data;
    if (row.ai_verdict) return send(res, 200, { verdict: row.ai_verdict, report: row.ai_report, attestSig: row.attest_sig });

    const prog = program();
    const projectPk = pk(row.project);
    const onchain: any = await prog.account.project.fetch(projectPk);
    const st = onchain.stages[row.stage];
    if (!st || !("submitted" in st.status)) return send(res, 409, { error: "Stage is not waiting for a check on chain" });
    if (bytesToHex(st.evidenceHash) !== row.manifest_hash) return send(res, 409, { error: "On-chain evidence does not match these photos" });

    const proj = (await db.from("projects").select("*").eq("address", row.project).single()).data;
    const stages = proj?.brief?.stages || [];
    const stageName = stages[row.stage]?.name || `Stage ${row.stage + 1}`;
    const stageDesc = stages[row.stage]?.description || "";

    const others = (await db.from("evidence").select("id,stage,photos,ai_verdict,created_at").eq("project", row.project).neq("id", id)).data || [];
    const seen = new Map<string, number>();
    others.forEach((o: any) => (o.photos || []).forEach((p: any) => seen.set(p.sha256, o.stage)));
    const reused = (row.photos as any[]).filter((p) => seen.has(p.sha256));
    const prevApproved = others
      .filter((o: any) => o.stage < row.stage && o.ai_verdict === "pass")
      .sort((a: any, b: any) => (a.created_at < b.created_at ? 1 : -1))[0];
    const reference = prevApproved ? (prevApproved.photos as any[]).map((p) => p.url) : [];

    // Same photo in any OTHER build is the fraud we exist to stop. The four built-in demo photos
    // are shared by every demo build on purpose, so they are exempt and labelled as such.
    const fresh = (row.photos as any[]).filter((p) => !seen.has(p.sha256));
    const demo = fresh.filter((p) => DEMO_PHOTOS.has(p.sha256));
    const crossReused: { sha256: string; project: string }[] = [];
    for (const p of fresh.filter((p) => !DEMO_PHOTOS.has(p.sha256))) {
      const hit = (await db.from("evidence").select("project").neq("project", row.project).filter("photos", "cs", JSON.stringify([{ sha256: p.sha256 }])).limit(1)).data?.[0];
      if (hit) crossReused.push({ sha256: p.sha256, project: hit.project });
    }
    const checks: Check[] = [];
    checks.push(
      reused.length
        ? { id: "reuse", label: "New photos, not reused", status: "fail", detail: `${reused.length} photo(s) were already submitted for stage ${(seen.get(reused[0].sha256) ?? 0) + 1} of this build.` }
        : crossReused.length
        ? { id: "reuse", label: "New photos, not reused", status: "fail", detail: `${crossReused.length} photo(s) were already submitted for a different build (${crossReused[0].project.slice(0, 6)}…).` }
        : demo.length === fresh.length
        ? { id: "reuse", label: "New photos, not reused", status: "pass", detail: "Built-in demo photo, shared by every demo build on purpose. Any other photo is checked against every build on Lintel." }
        : { id: "reuse", label: "New photos, not reused", status: "pass", detail: "None of these photos appear earlier in this build or in any other build on Lintel." }
    );

    const withGps = (row.photos as any[]).filter((p) => p.exif?.lat != null);
    if (proj?.site_lat != null && withGps.length) {
      const km = haversineKm([proj.site_lat, proj.site_lng], [withGps[0].exif.lat, withGps[0].exif.lng]);
      checks.push({ id: "gps", label: "Taken at the site", status: km < 1 ? "pass" : "fail", detail: `Photo location is ${km.toFixed(1)} km from the site.` });
    } else {
      checks.push({ id: "gps", label: "Taken at the site", status: "warn", detail: "No location in the photo data, so the site was checked by eye instead." });
    }

    const ai = await askModel(stageName, stageDesc, reference, (row.photos as any[]).map((p) => p.url));
    if (ai.same_site !== null && ai.same_site !== undefined)
      checks.push({ id: "site", label: "Same house as last stage", status: ai.same_site ? "pass" : "fail", detail: ai.same_site_reason });
    checks.push({ id: "stage", label: `${stageName} visibly done`, status: ai.stage_done ? "pass" : "fail", detail: ai.stage_reason });
    if (ai.new_progress !== null && ai.new_progress !== undefined)
      checks.push({ id: "progress", label: "Progress since last stage", status: ai.new_progress ? "pass" : "fail", detail: ai.progress_reason });
    checks.push({ id: "staged", label: "Real site photo, not stock or a screen", status: ai.looks_staged ? "fail" : "pass", detail: ai.staged_reason });

    const verdict = checks.some((c) => c.status === "fail") ? "flagged" : "pass";
    // Lead a flagged report with the hard failures, so the summary never reads as a pass.
    const hard = checks.filter((c) => c.status === "fail" && (c.id === "reuse" || c.id === "gps"));
    const summary = hard.length ? `Not accepted: ${hard.map((c) => c.detail.replace(/\.$/, "")).join("; ")}. ${ai.summary}` : ai.summary;
    const report = {
      v: 1,
      project: row.project,
      stage: row.stage,
      evidenceHash: row.manifest_hash,
      verdict,
      summary,
      checks,
      model: ai.model,
      referencePhotos: reference,
      checkedAt: new Date().toISOString(),
    };
    const reportRaw = canonical(report);
    const reportHash = sha256Hex(reportRaw);

    const attestSig = await prog.methods
      .recordAiCheck(row.stage, hexToBytes(row.manifest_hash), verdict === "pass" ? { pass: {} } : { flagged: {} }, hexToBytes(reportHash))
      .accounts({ attestor: prog.provider.publicKey, project: projectPk } as any)
      .rpc();

    await db.from("evidence").update({ ai_verdict: verdict, ai_report: report, report_raw: reportRaw, report_hash: reportHash, attest_sig: attestSig, submit_sig: submitSig ?? row.submit_sig }).eq("id", id);
    send(res, 200, { verdict, report, reportHash, attestSig });
  } catch (e: any) {
    send(res, 500, { error: String(e?.message || e) });
  }
}
