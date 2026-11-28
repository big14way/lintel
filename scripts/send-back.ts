// Inspector sends the current stage's evidence back (used between video takes).
import "dotenv/config";
import { Keypair, PublicKey } from "@solana/web3.js";
import bs58 from "bs58";
import { createHash } from "crypto";
import cfg from "../app/src/config/devnet.json" with { type: "json" };
import demo from "../app/src/config/demo-project.json" with { type: "json" };
import { program } from "../app/api/_lib.js";
(async () => {
  const insp = Keypair.fromSecretKey(bs58.decode((cfg as any).roles.inspector.secret));
  const p = program(insp); const project = new PublicKey(demo.project);
  const st: any = await p.account.project.fetch(project);
  const reason = Array.from(createHash("sha256").update("Different building in the photo. Please send photos of this house.").digest());
  console.log("send back", await p.methods.rejectStage(st.currentStage, reason).accounts({ authority: insp.publicKey, project } as any).rpc());
})();
