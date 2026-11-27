import * as anchor from "@anchor-lang/core";
import { Program, BN } from "@anchor-lang/core";
import { Lintel } from "../target/types/lintel";
import {
  createMint,
  getOrCreateAssociatedTokenAccount,
  mintTo,
  getAssociatedTokenAddressSync,
  getAccount,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { expect } from "chai";
import { createHash } from "crypto";

const { Keypair, PublicKey, LAMPORTS_PER_SOL } = anchor.web3;
const USDC = (n: number) => new BN(n * 1_000_000);
const sha = (s: string) => Array.from(createHash("sha256").update(s).digest());

describe("lintel", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.lintel as Program<Lintel>;
  const conn = provider.connection;
  const funder = (provider.wallet as any).payer as anchor.web3.Keypair;
  const builder = Keypair.generate();
  const inspector = Keypair.generate();
  const attestor = Keypair.generate();
  const stranger = Keypair.generate();
  let mint: anchor.web3.PublicKey;
  let funderAta: anchor.web3.PublicKey;
  let nextId = 1;

  const pda = (id: BN) =>
    PublicKey.findProgramAddressSync(
      [Buffer.from("project"), funder.publicKey.toBuffer(), id.toArrayLike(Buffer, "le", 8)],
      program.programId
    )[0];
  const bal = async (owner: anchor.web3.PublicKey) => {
    try {
      return Number((await getAccount(conn, getAssociatedTokenAddressSync(mint, owner, true))).amount) / 1e6;
    } catch {
      return 0;
    }
  };
  const now = () => Math.floor(Date.now() / 1000);

  async function create(amounts: number[], deadlines?: number[]) {
    const id = new BN(nextId++);
    const t = now();
    const stages = amounts.map((a, i) => ({
      amount: USDC(a),
      deadline: new BN(deadlines ? deadlines[i] : t + 86400 * (i + 1)),
    }));
    await program.methods
      .createProject(id, sha("brief"), stages)
      .accounts({
        funder: funder.publicKey,
        builder: builder.publicKey,
        inspector: inspector.publicKey,
        attestor: attestor.publicKey,
        mint,
        tokenProgram: TOKEN_PROGRAM_ID,
      } as any)
      .rpc();
    return pda(id);
  }
  const submit = (project: anchor.web3.PublicKey, stage: number, ev: string, signer = builder) =>
    program.methods
      .submitEvidence(stage, sha(ev))
      .accounts({ builder: signer.publicKey, project } as any)
      .signers([signer])
      .rpc();
  const ai = (project: anchor.web3.PublicKey, stage: number, ev: string, pass: boolean, signer = attestor) =>
    program.methods
      .recordAiCheck(stage, sha(ev), pass ? { pass: {} } : { flagged: {} }, sha("report"))
      .accounts({ attestor: signer.publicKey, project } as any)
      .signers([signer])
      .rpc();
  const release = (
    kind: "approveStage" | "fundReleaseAlias",
    project: anchor.web3.PublicKey,
    stage: number,
    signer: anchor.web3.Keypair
  ) =>
    (kind === "approveStage" ? program.methods.approveStage(stage) : program.methods.funderRelease(stage))
      .accounts({
        authority: signer.publicKey,
        project,
        builder: builder.publicKey,
        mint,
        tokenProgram: TOKEN_PROGRAM_ID,
      } as any)
      .signers(signer === funder ? [] : [signer])
      .rpc();
  const reject = (project: anchor.web3.PublicKey, stage: number, signer: anchor.web3.Keypair) =>
    program.methods
      .rejectStage(stage, sha("blurry"))
      .accounts({ authority: signer.publicKey, project } as any)
      .signers(signer === funder ? [] : [signer])
      .rpc();
  async function fails(p: Promise<any>, code: string) {
    try {
      await p;
    } catch (e: any) {
      expect(String(e)).to.contain(code);
      return;
    }
    expect.fail(`expected ${code}`);
  }

  before(async () => {
    for (const k of [builder, inspector, attestor, stranger]) {
      await conn.confirmTransaction(await conn.requestAirdrop(k.publicKey, 2 * LAMPORTS_PER_SOL));
    }
    mint = await createMint(conn, funder, funder.publicKey, null, 6);
    funderAta = (await getOrCreateAssociatedTokenAccount(conn, funder, mint, funder.publicKey)).address;
    await mintTo(conn, funder, mint, funderAta, funder, 1_000_000 * 1e6);
  });

  it("locks the whole budget and pays each stage only after AI pass + inspector", async () => {
    const before = await bal(funder.publicKey);
    const project = await create([3000, 5000, 2000]);
    expect(await bal(project)).to.eq(10000);
    expect(await bal(funder.publicKey)).to.eq(before - 10000);

    for (let i = 0; i < 3; i++) {
      await submit(project, i, `photos-stage-${i}`);
      await ai(project, i, `photos-stage-${i}`, true);
      await release("approveStage", project, i, inspector);
    }
    expect(await bal(builder.publicKey)).to.eq(10000);
    expect(await bal(project)).to.eq(0);
    const p = await program.account.project.fetch(project);
    expect(p.status).to.deep.eq({ completed: {} });
    expect(p.released.toNumber()).to.eq(10000 * 1e6);
  });

  it("blocks the inspector when the AI flags the evidence, until new evidence passes", async () => {
    const start = await bal(builder.publicKey);
    const project = await create([1000, 1000]);
    await submit(project, 0, "stock-photo-from-google");
    await fails(release("approveStage", project, 0, inspector), "AiNotPassed");
    await ai(project, 0, "stock-photo-from-google", false);
    await fails(release("approveStage", project, 0, inspector), "AiNotPassed");

    await reject(project, 0, inspector);
    await submit(project, 0, "real-foundation-photos");
    const s = (await program.account.project.fetch(project)).stages[0];
    expect(s.attempts).to.eq(2);
    expect(s.aiVerdict).to.deep.eq({ none: {} });
    await ai(project, 0, "real-foundation-photos", true);
    await release("approveStage", project, 0, inspector);
    expect(await bal(builder.publicKey)).to.eq(start + 1000);
  });

  it("rejects an AI verdict for evidence that is not the one on chain", async () => {
    const project = await create([500]);
    await submit(project, 0, "v1");
    await fails(ai(project, 0, "v0-old-photos", true), "EvidenceMismatch");
  });

  it("lets the funder release a stage themselves, even if the AI flagged it", async () => {
    const start = await bal(builder.publicKey);
    const project = await create([700]);
    await submit(project, 0, "photos-taken-at-night");
    await ai(project, 0, "photos-taken-at-night", false);
    await release("fundReleaseAlias", project, 0, funder);
    expect(await bal(builder.publicKey)).to.eq(start + 700);
  });

  it("refuses wrong signers for every role", async () => {
    const project = await create([400, 400]);
    await fails(submit(project, 0, "x", stranger), "Unauthorized");
    await submit(project, 0, "x");
    await fails(ai(project, 0, "x", true, stranger), "Unauthorized");
    await ai(project, 0, "x", true);
    await fails(release("approveStage", project, 0, builder), "Unauthorized");
    await fails(release("approveStage", project, 0, stranger), "Unauthorized");
    await fails(release("fundReleaseAlias", project, 0, inspector), "Unauthorized");
    await fails(reject(project, 0, builder), "Unauthorized");
  });

  it("only allows the current stage, in order", async () => {
    const project = await create([100, 100]);
    await fails(submit(project, 1, "skip-ahead"), "NotCurrentStage");
  });

  it("refuses bad project setups", async () => {
    await fails(create([]), "BadStageCount");
    await fails(create([1, 1, 1, 1, 1, 1, 1, 1, 1]), "BadStageCount");
    await fails(create([0]), "ZeroAmount");
    const t = now();
    await fails(create([1, 1], [t + 100, t + 50]), "BadDeadline");
  });

  it("returns every unpaid stage to the funder after a missed deadline, not before", async () => {
    const t = now();
    const project = await create([600, 900, 500], [t + 4, t + 86400, t + 2 * 86400]);
    const reclaimAccounts = { funder: funder.publicKey, project, mint, tokenProgram: TOKEN_PROGRAM_ID } as any;
    await fails(program.methods.reclaim().accounts(reclaimAccounts).rpc(), "DeadlineNotPassed");

    const before = await bal(funder.publicKey);
    await new Promise((r) => setTimeout(r, 7000));
    await fails(submit(project, 0, "late"), "DeadlinePassed");
    await program.methods.reclaim().accounts(reclaimAccounts).rpc();
    expect(await bal(funder.publicKey)).to.eq(before + 2000);
    expect(await bal(project)).to.eq(0);
    const p = await program.account.project.fetch(project);
    expect(p.status).to.deep.eq({ reclaimed: {} });
    expect(p.stages.every((s: any) => "refunded" in s.status)).to.eq(true);
    await fails(program.methods.reclaim().accounts(reclaimAccounts).rpc(), "NotActive");
  });
});
