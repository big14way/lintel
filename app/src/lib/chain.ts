import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { AnchorProvider, BN, Program } from "@anchor-lang/core";
import bs58 from "bs58";
import idl from "../idl/lintel";
import type { Lintel } from "../idl/lintel-types";
import cfg from "../config/devnet.json";
import demo from "../config/demo-project.json";

export type Role = "funder" | "builder" | "inspector";
export const ROLES: Role[] = ["funder", "builder", "inspector"];
export const config = cfg as typeof cfg & { roles: Record<Role, { pubkey: string; secret: string }> };
export const DEMO_PROJECT = demo.project;
export const MINT = new PublicKey(cfg.mint);
export const TOKEN_PROGRAM = new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
export const PROGRAM_ID = new PublicKey(cfg.programId);
export const connection = new Connection(cfg.rpc, "confirmed");

export const roleKeypair = (r: Role) => Keypair.fromSecretKey(bs58.decode(config.roles[r].secret));
export const rolePubkey = (r: Role) => new PublicKey(config.roles[r].pubkey);

export function programFor(role?: Role) {
  const kp = role ? roleKeypair(role) : Keypair.generate();
  const wallet = {
    publicKey: kp.publicKey,
    signTransaction: async (tx: any) => {
      tx.partialSign ? tx.partialSign(kp) : tx.sign([kp]);
      return tx;
    },
    signAllTransactions: async (txs: any[]) => {
      txs.forEach((tx) => (tx.partialSign ? tx.partialSign(kp) : tx.sign([kp])));
      return txs;
    },
  };
  const provider = new AnchorProvider(connection, wallet as any, { commitment: "confirmed" });
  return new Program<Lintel>(idl as any, provider);
}

export type StageStatus = "pending" | "submitted" | "rejected" | "released" | "refunded";
export type Verdict = "none" | "pass" | "flagged";
export type OnchainStage = {
  amount: number;
  deadline: number;
  status: StageStatus;
  evidenceHash: string;
  submittedAt: number;
  aiVerdict: Verdict;
  aiReportHash: string;
  attempts: number;
  settledAt: number;
};
export type OnchainProject = {
  address: string;
  funder: string;
  builder: string;
  inspector: string;
  attestor: string;
  total: number;
  released: number;
  refunded: number;
  currentStage: number;
  status: "active" | "completed" | "reclaimed";
  createdAt: number;
  metadataHash: string;
  stages: OnchainStage[];
  vault: number;
};

const key = (o: any) => Object.keys(o)[0] as any;
const hex = (b: number[]) => Array.from(b).map((x) => x.toString(16).padStart(2, "0")).join("");

export async function fetchProject(address: string): Promise<OnchainProject> {
  const p: any = await programFor().account.project.fetch(new PublicKey(address));
  let vault = 0;
  try {
    const { getAssociatedTokenAddressSync } = await import("@solana/spl-token");
    const ata = getAssociatedTokenAddressSync(MINT, new PublicKey(address), true);
    const b = await connection.getTokenAccountBalance(ata);
    vault = Number(b.value.uiAmount || 0);
  } catch {}
  return {
    address,
    funder: p.funder.toBase58(),
    builder: p.builder.toBase58(),
    inspector: p.inspector.toBase58(),
    attestor: p.attestor.toBase58(),
    total: p.total.toNumber() / 1e6,
    released: p.released.toNumber() / 1e6,
    refunded: p.refunded.toNumber() / 1e6,
    currentStage: p.currentStage,
    status: key(p.status),
    createdAt: p.createdAt.toNumber(),
    metadataHash: hex(p.metadataHash),
    vault,
    stages: p.stages.map((s: any) => ({
      amount: s.amount.toNumber() / 1e6,
      deadline: s.deadline.toNumber(),
      status: key(s.status),
      evidenceHash: hex(s.evidenceHash),
      submittedAt: s.submittedAt.toNumber(),
      aiVerdict: key(s.aiVerdict),
      aiReportHash: hex(s.aiReportHash),
      attempts: s.attempts,
      settledAt: s.settledAt.toNumber(),
    })),
  };
}

export async function tokenBalance(owner: PublicKey) {
  try {
    const { getAssociatedTokenAddressSync } = await import("@solana/spl-token");
    const b = await connection.getTokenAccountBalance(getAssociatedTokenAddressSync(MINT, owner, true));
    return Number(b.value.uiAmount || 0);
  } catch {
    return 0;
  }
}

const hexBytes = (h: string) => Array.from(h.match(/../g)!.map((x) => parseInt(x, 16)));

export const actions = {
  submitEvidence: (project: string, stage: number, manifestHash: string) =>
    programFor("builder").methods.submitEvidence(stage, hexBytes(manifestHash)).accounts({ builder: rolePubkey("builder"), project: new PublicKey(project) } as any).rpc(),
  approve: (project: string, stage: number, builder: string) =>
    programFor("inspector").methods.approveStage(stage).accounts({ authority: rolePubkey("inspector"), project: new PublicKey(project), builder: new PublicKey(builder), mint: MINT, tokenProgram: TOKEN_PROGRAM } as any).rpc(),
  funderRelease: (project: string, stage: number, builder: string) =>
    programFor("funder").methods.funderRelease(stage).accounts({ authority: rolePubkey("funder"), project: new PublicKey(project), builder: new PublicKey(builder), mint: MINT, tokenProgram: TOKEN_PROGRAM } as any).rpc(),
  reject: (role: Role, project: string, stage: number, reasonHash: string) =>
    programFor(role).methods.rejectStage(stage, hexBytes(reasonHash)).accounts({ authority: rolePubkey(role), project: new PublicKey(project) } as any).rpc(),
  reclaim: (project: string) =>
    programFor("funder").methods.reclaim().accounts({ funder: rolePubkey("funder"), project: new PublicKey(project), mint: MINT, tokenProgram: TOKEN_PROGRAM } as any).rpc(),
  createProject: (id: BN, metadataHash: string, stages: { amount: number; deadline: number }[], builder: PublicKey, inspector: PublicKey) =>
    programFor("funder")
      .methods.createProject(id, hexBytes(metadataHash), stages.map((s) => ({ amount: new BN(Math.round(s.amount * 1e6)), deadline: new BN(s.deadline) })))
      .accounts({ funder: rolePubkey("funder"), builder, inspector, attestor: new PublicKey(cfg.attestor), mint: MINT, tokenProgram: TOKEN_PROGRAM } as any)
      .rpc(),
};

export const projectPda = (funder: PublicKey, id: BN) =>
  PublicKey.findProgramAddressSync([new TextEncoder().encode("project"), funder.toBuffer(), id.toArrayLike(Buffer as any, "le", 8)], PROGRAM_ID)[0];

export const explorer = (sigOrAddr: string, kind: "tx" | "address" = "tx") => `https://explorer.solana.com/${kind}/${sigOrAddr}?cluster=devnet`;
export const short = (s: string, n = 4) => (s ? `${s.slice(0, n)}…${s.slice(-n)}` : "");
