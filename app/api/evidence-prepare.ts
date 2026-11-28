// Step 1 of a submission: store the builder's photos, fingerprint each one and
// return the manifest hash the builder then signs on chain with submit_evidence.
import exifr from "exifr";
import { supabase, sha256Hex, canonical, send, readJson } from "./_lib.js";

export const config = { api: { bodyParser: { sizeLimit: "4mb" } } };

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  try {
    const { project, stage, note, photos } = await readJson(req);
    if (!project || typeof stage !== "number" || !Array.isArray(photos) || !photos.length || photos.length > 4)
      return send(res, 400, { error: "Need project, stage and 1 to 4 photos" });

    const db = supabase();
    const stored = [];
    for (const p of photos) {
      const buf = Buffer.from(p.data, "base64");
      if (buf.length > 3_500_000) return send(res, 400, { error: "Each photo must be under 3.5 MB" });
      const sha = sha256Hex(buf);
      const mime = p.mime || "image/jpeg";
      const ext = mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : "jpg";
      const key = `${project}/${stage}/${sha}.${ext}`;
      const up = await db.storage.from("evidence").upload(key, buf, { contentType: mime, upsert: true });
      if (up.error) throw up.error;
      let exif: any = null;
      try {
        const e = await exifr.parse(buf, { gps: true, pick: ["DateTimeOriginal", "Make", "Model", "latitude", "longitude"] });
        if (e) exif = { taken: e.DateTimeOriginal ?? null, camera: [e.Make, e.Model].filter(Boolean).join(" ") || null, lat: e.latitude ?? null, lng: e.longitude ?? null };
      } catch {}
      const url = db.storage.from("evidence").getPublicUrl(key).data.publicUrl;
      stored.push({ url, sha256: sha, exif, name: p.name || null });
    }

    const { count } = await db.from("evidence").select("id", { count: "exact", head: true }).eq("project", project).eq("stage", stage);
    const manifest = {
      v: 1,
      project,
      stage,
      note: note || "",
      photos: stored.map((s) => ({ url: s.url, sha256: s.sha256 })),
      createdAt: new Date().toISOString(),
    };
    const manifestHash = sha256Hex(canonical(manifest));
    const ins = await db
      .from("evidence")
      .insert({ project, stage, attempt: (count || 0) + 1, photos: stored, note, manifest, manifest_raw: canonical(manifest), manifest_hash: manifestHash })
      .select("id")
      .single();
    if (ins.error) throw ins.error;
    send(res, 200, { id: ins.data.id, manifestHash, photos: stored });
  } catch (e: any) {
    send(res, 500, { error: String(e?.message || e) });
  }
}
