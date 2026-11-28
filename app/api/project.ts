// Stores the human-readable brief for a project that already exists on chain,
// after checking its sha256 equals the metadata_hash the funder locked on chain.
import { supabase, program, pk, sha256Hex, canonical, bytesToHex, send, readJson } from "./_lib.js";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return send(res, 405, { error: "POST only" });
  try {
    const b = await readJson(req);
    const { address, brief, createSig, fxRateStart } = b;
    const onchain = await program().account.project.fetch(pk(address));
    const briefHash = sha256Hex(canonical(brief));
    if (bytesToHex(onchain.metadataHash as any) !== briefHash)
      return send(res, 400, { error: "Brief does not match the hash locked on chain" });

    const { error } = await supabase().from("projects").upsert({
      address,
      title: brief.title,
      location: brief.location,
      country: brief.country,
      currency: brief.currency,
      site_lat: brief.siteLat ?? null,
      site_lng: brief.siteLng ?? null,
      brief,
      brief_raw: canonical(brief),
      brief_hash: briefHash,
      funder: onchain.funder.toBase58(),
      builder: onchain.builder.toBase58(),
      inspector: onchain.inspector.toBase58(),
      fx_rate_start: fxRateStart ?? null,
      create_sig: createSig ?? null,
    });
    if (error) throw error;
    send(res, 200, { ok: true, briefHash });
  } catch (e: any) {
    send(res, 500, { error: String(e?.message || e) });
  }
}
