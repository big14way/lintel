// One-time devnet setup: demo role wallets, a test USDC mint and the AI attestor key.
// Writes app/src/config/devnet.json (public, demo-only keys) and appends ATTESTOR_SECRET to .env.
import "dotenv/config";
import fs from "fs";
import path from "path";
import { Connection, Keypair, LAMPORTS_PER_SOL, SystemProgram, Transaction, sendAndConfirmTransaction, PublicKey } from "@solana/web3.js";
import { createMint, getOrCreateAssociatedTokenAccount, mintTo } from "@solana/spl-token";
import bs58 from "bs58";

const RPC = "https://api.devnet.solana.com";
const conn = new Connection(RPC, "confirmed");
const payer = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(path.join(process.env.HOME!, ".config/solana/id.json"), "utf8"))));
const cfgPath = path.join(__dirname, "../app/src/config/devnet.json");
const PROGRAM_ID = "62hPTcWufHnMoCPPcspxV3agb26UfL4eqVUZYKvgLdXL";

async function fund(to: PublicKey, sol: number) {
  const tx = new Transaction().add(SystemProgram.transfer({ fromPubkey: payer.publicKey, toPubkey: to, lamports: Math.round(sol * LAMPORTS_PER_SOL) }));
  await sendAndConfirmTransaction(conn, tx, [payer]);
}

(async () => {
  if (fs.existsSync(cfgPath)) { console.log("config exists, refusing to overwrite", cfgPath); return; }
  console.log("payer", payer.publicKey.toBase58(), (await conn.getBalance(payer.publicKey)) / LAMPORTS_PER_SOL, "SOL");
  // Keys are written to disk BEFORE any SOL is sent, so a failed run never loses funds.
  const keysPath = path.join(__dirname, "../keys/devnet-setup-keys.json");
  let saved: Record<string, number[]> = fs.existsSync(keysPath) ? JSON.parse(fs.readFileSync(keysPath, "utf8")) : {};
  const kp = (n: string) => { if (!saved[n]) { saved[n] = Array.from(Keypair.generate().secretKey); fs.writeFileSync(keysPath, JSON.stringify(saved)); } return Keypair.fromSecretKey(Uint8Array.from(saved[n])); };
  const attestor = kp("attestor");
  const roles = { funder: kp("funder"), builder: kp("builder"), inspector: kp("inspector") };
  const topUp = async (k: Keypair, sol: number) => { const b = (await conn.getBalance(k.publicKey)) / LAMPORTS_PER_SOL; if (b < sol * 0.9) await fund(k.publicKey, sol - b); };
  await topUp(attestor, 0.06);
  await topUp(roles.funder, 0.10);
  await topUp(roles.builder, 0.02);
  await topUp(roles.inspector, 0.06);
  const mint = await createMint(conn, attestor, attestor.publicKey, null, 6);
  const ata = await getOrCreateAssociatedTokenAccount(conn, attestor, mint, roles.funder.publicKey);
  await mintTo(conn, attestor, mint, ata.address, attestor, 50_000 * 1e6);

  fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
  fs.writeFileSync(cfgPath, JSON.stringify({
    _comment: "Devnet demo only. These role keys are public on purpose so judges can click through every role. Never use them on mainnet.",
    rpc: "https://api.devnet.solana.com",
    programId: PROGRAM_ID,
    mint: mint.toBase58(),
    mintSymbol: "USDC (test)",
    attestor: attestor.publicKey.toBase58(),
    roles: Object.fromEntries(Object.entries(roles).map(([k, v]) => [k, { pubkey: v.publicKey.toBase58(), secret: bs58.encode(v.secretKey) }])),
  }, null, 2));
  fs.appendFileSync(path.join(__dirname, "../.env"), `ATTESTOR_SECRET=${bs58.encode(attestor.secretKey)}\n`);
  console.log("mint", mint.toBase58(), "attestor", attestor.publicKey.toBase58());
  console.log("roles", Object.fromEntries(Object.entries(roles).map(([k, v]) => [k, v.publicKey.toBase58()])));
  console.log("payer left", (await conn.getBalance(payer.publicKey)) / LAMPORTS_PER_SOL, "SOL");
})();
