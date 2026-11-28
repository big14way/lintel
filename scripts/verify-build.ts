// Verify a Lintel build against Solana with public data only (no keys, no accounts):
//   pnpm exec tsx scripts/verify-build.ts <project address>
// Checks that the brief, every photo manifest and every AI report stored off chain hash to the
// values on chain, and that each photo file matches the fingerprint in its manifest.
import { createHash } from "crypto";
import { fetchProject } from "../app/src/lib/chain";

const SUPABASE = "https://hhlmolqfuqplgfhfeydw.supabase.co/rest/v1";
const PUBLISHABLE = "sb_publishable_Jg22hVLJUtjqVg1BQ6xdog_butdj7Pf"; // read-only (RLS select policies), the same key the website ships
const h = (s: string | Buffer) => createHash("sha256").update(s).digest("hex");
const get = async (q: string) => (await fetch(`${SUPABASE}/${q}`, { headers: { apikey: PUBLISHABLE } })).json();

(async () => {
  const address = process.argv[2] || "9Vuq1VgFBbmNCcEz3NgdqXmzTwxUFWfezi3bPvhVeQgF";
  const chain = await fetchProject(address);
  const [proj] = await get(`projects?address=eq.${address}&select=title,brief_raw`);
  const ev = await get(`evidence?project=eq.${address}&select=stage,attempt,manifest_raw,manifest_hash,report_raw,report_hash,ai_verdict,photos&order=created_at.asc`);
  let fails = 0;
  const line = (ok: boolean, text: string) => { if (!ok) fails++; console.log(`${ok ? "OK  " : "FAIL"} ${text}`); };
  console.log(`Build ${address} "${proj?.title}" on Solana devnet: ${chain.stages.length} stages, ${chain.released} USDC paid, ${chain.vault} USDC in vault\n`);
  line(!!proj && h(proj.brief_raw) === chain.metadataHash, "brief sha256 equals metadata_hash on chain");
  for (const e of ev) {
    const tag = `stage ${e.stage + 1} attempt ${e.attempt}`;
    line(h(e.manifest_raw) === e.manifest_hash, `${tag}: photo manifest hashes to its recorded fingerprint`);
    const m = JSON.parse(e.manifest_raw);
    for (const p of m.photos) { const buf = Buffer.from(await (await fetch(p.url)).arrayBuffer()); line(h(buf) === p.sha256, `${tag}: photo file matches its sha256 ${p.sha256.slice(0, 10)}…`); }
    if (e.report_raw) line(h(e.report_raw) === e.report_hash, `${tag}: AI report (${e.ai_verdict}) hashes to its recorded report hash`);
  }
  chain.stages.forEach((s, i) => {
    if (s.evidenceHash.startsWith("0000")) return;
    const last = ev.filter((e: any) => e.stage === i && e.manifest_hash === s.evidenceHash).pop();
    line(!!last, `stage ${i + 1}: evidence hash on chain ${s.evidenceHash.slice(0, 10)}… matches a stored manifest`);
    if (last && s.aiVerdict !== "none") line(last.report_hash === s.aiReportHash && last.ai_verdict === s.aiVerdict, `stage ${i + 1}: on-chain verdict "${s.aiVerdict}" and report hash match the stored report`);
  });
  console.log(fails ? `\n${fails} check(s) failed` : "\nEverything stored off chain matches Solana.");
  process.exit(fails ? 1 : 0);
})();
