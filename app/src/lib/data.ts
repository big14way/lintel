import { createClient } from "@supabase/supabase-js";

const URL = "https://hhlmolqfuqplgfhfeydw.supabase.co";
// Publishable key: read-only through RLS (public select policies only).
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
export const db = createClient(URL, KEY, { auth: { persistSession: false } });

export type Brief = {
  title: string;
  location: string;
  country: string;
  currency: string;
  siteLat?: number;
  siteLng?: number;
  stages: { name: string; description: string; amount: number; deadline: number }[];
};
export type Check = { id: string; label: string; status: "pass" | "warn" | "fail"; detail: string };
export type Report = { verdict: "pass" | "flagged"; summary: string; checks: Check[]; model: string; checkedAt: string; referencePhotos: string[]; evidenceHash: string };
export type Evidence = {
  id: string;
  project: string;
  stage: number;
  attempt: number;
  photos: { url: string; sha256: string }[];
  note: string | null;
  manifest_hash: string;
  submit_sig: string | null;
  ai_verdict: "pass" | "flagged" | null;
  ai_report: Report | null;
  report_hash: string | null;
  attest_sig: string | null;
  created_at: string;
};
export type ProjectRow = { address: string; title: string; location: string; country: string; currency: string; brief: Brief; fx_rate_start: number | null; created_at: string; create_sig: string | null };

export async function loadProjectRow(address: string) {
  const { data } = await db.from("projects").select("*").eq("address", address).single();
  return data as ProjectRow | null;
}
export async function loadEvidence(address: string) {
  const { data } = await db.from("evidence").select("*").eq("project", address).order("created_at", { ascending: false });
  return (data || []) as Evidence[];
}
export async function listProjects() {
  const { data } = await db.from("projects").select("address,title,location,country,currency,created_at").order("created_at", { ascending: false });
  return (data || []) as Pick<ProjectRow, "address" | "title" | "location" | "country" | "currency" | "created_at">[];
}

async function post(path: string, body: unknown) {
  const r = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`);
  return d;
}
export const api = {
  saveBrief: (b: { address: string; brief: Brief; createSig: string; fxRateStart?: number }) => post("/api/project", b),
  prepareEvidence: (b: { project: string; stage: number; note: string; photos: { name: string; mime: string; data: string }[] }) =>
    post("/api/evidence-prepare", b) as Promise<{ id: string; manifestHash: string }>,
  checkEvidence: (b: { id: string; submitSig: string }) => post("/api/evidence-check", b) as Promise<{ verdict: string; report: Report; attestSig: string }>,
  fx: async (currency: string) => {
    const r = await fetch(`/api/fx?currency=${currency}`);
    return r.ok ? ((await r.json()) as { rate: number; at: string }) : null;
  },
};

export async function sha256Hex(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d)).map((x) => x.toString(16).padStart(2, "0")).join("");
}

export const fileToBase64 = (f: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(",")[1]);
    r.onerror = rej;
    r.readAsDataURL(f);
  });

/** Shrink phone photos before upload so they stay well under the function body limit. */
export async function shrinkImage(f: Blob, max = 1600): Promise<Blob> {
  const bmp = await createImageBitmap(f);
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s);
  c.height = Math.round(bmp.height * s);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob((b) => res(b!), "image/jpeg", 0.85));
}
