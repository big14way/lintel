import "dotenv/config";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { getOrCreateAssociatedTokenAccount, mintTo } from "@solana/spl-token";
import bs58 from "bs58";
import fs from "fs";
const cfg = JSON.parse(fs.readFileSync(new URL("../app/src/config/devnet.json", import.meta.url), "utf8"));
(async () => {
  const conn = new Connection("https://api.devnet.solana.com", "confirmed");
  const att = Keypair.fromSecretKey(bs58.decode(process.env.ATTESTOR_SECRET!));
  const mint = new PublicKey(cfg.mint);
  const ata = await getOrCreateAssociatedTokenAccount(conn, att, mint, new PublicKey(cfg.roles.funder.pubkey));
  console.log("mint sig", await mintTo(conn, att, mint, ata.address, att, 50_000 * 1e6));
})();
