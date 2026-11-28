// Live USD exchange rate for the payout currency (shown next to the dollar budget).
import { send } from "./_lib.js";

let cache: { at: number; rates: Record<string, number> } | null = null;

export default async function handler(req: any, res: any) {
  try {
    const cur = String(req.query?.currency || "NGN").toUpperCase();
    if (!cache || Date.now() - cache.at > 3600_000) {
      const r = await fetch("https://open.er-api.com/v6/latest/USD");
      const d: any = await r.json();
      cache = { at: Date.now(), rates: d.rates };
    }
    const rate = cache.rates[cur];
    if (!rate) return send(res, 404, { error: "unknown currency" });
    res.setHeader("cache-control", "s-maxage=3600");
    send(res, 200, { currency: cur, rate, source: "open.er-api.com", at: new Date(cache.at).toISOString() });
  } catch (e: any) {
    send(res, 500, { error: String(e?.message || e) });
  }
}
