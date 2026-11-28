import { createClient } from "@supabase/supabase-js";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { AnchorProvider, Program } from "@anchor-lang/core";
import bs58 from "bs58";
import { createHash } from "crypto";
import idl from "../src/idl/lintel.js";
import type { Lintel } from "../src/idl/lintel-types";
import cfg from "../src/config/devnet.json" with { type: "json" };

export const config = cfg;

export function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env ${name}`);
  return v;
}

export const supabase = () =>
  createClient(env("SUPABASE_URL"), env("SUPABASE_SECRET_KEY"), { auth: { persistSession: false } });

export const connection = () => new Connection(process.env.SOLANA_RPC_URL || cfg.rpc, "confirmed");

export const attestor = () => Keypair.fromSecretKey(bs58.decode(env("ATTESTOR_SECRET")));

export function program(signer?: Keypair) {
  const kp = signer ?? attestor();
  const wallet = {
    publicKey: kp.publicKey,
    payer: kp,
    signTransaction: async (tx: any) => {
      tx.partialSign ? tx.partialSign(kp) : tx.sign([kp]);
      return tx;
    },
    signAllTransactions: async (txs: any[]) => {
      txs.forEach((tx) => (tx.partialSign ? tx.partialSign(kp) : tx.sign([kp])));
      return txs;
    },
  };
  const provider = new AnchorProvider(connection(), wallet as any, { commitment: "confirmed" });
  return new Program<Lintel>(idl as any, provider);
}

export const sha256Hex = (data: Buffer | string) => createHash("sha256").update(data).digest("hex");
export const hexToBytes = (hex: string) => Array.from(Buffer.from(hex, "hex"));
export const bytesToHex = (b: number[] | Uint8Array) => Buffer.from(b as any).toString("hex");
export const pk = (s: string) => new PublicKey(s);

/** Stable JSON: the exact string we hash is the string we store. */
export const canonical = (o: unknown) => JSON.stringify(o);

export function send(res: any, status: number, body: unknown) {
  res.status(status).setHeader("content-type", "application/json").send(JSON.stringify(body));
}

export async function readJson(req: any) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body);
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}
