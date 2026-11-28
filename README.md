# Lintel

**Milestone escrow for people building a house back home from abroad.**
The budget is locked in USDC on Solana. Each stage of the build pays the builder only after the site photos pass an AI check and an independent inspector signs. If a stage misses its deadline, the family takes back every unpaid dollar.

- **Live app:** https://lintelhq.vercel.app (open `/app` to play the funder, builder and inspector)
- **Program (devnet):** [`62hPTcWufHnMoCPPcspxV3agb26UfL4eqVUZYKvgLdXL`](https://explorer.solana.com/address/62hPTcWufHnMoCPPcspxV3agb26UfL4eqVUZYKvgLdXL?cluster=devnet)
- **Demo build (devnet project account):** [`9VPHNGq76R2q9JutiX4pM8QC4FhXkM7ZJAFwtsB5mERK`](https://explorer.solana.com/address/9VPHNGq76R2q9JutiX4pM8QC4FhXkM7ZJAFwtsB5mERK?cluster=devnet)
- **Test USDC mint (devnet):** [`J6EoSVdftFucHXH3uVz3i4k9Y3Dn5HLRGpKpCXJ1GWiu`](https://explorer.solana.com/address/J6EoSVdftFucHXH3uVz3i4k9Y3Dn5HLRGpKpCXJ1GWiu?cluster=devnet) — see `app/src/config/devnet.json`
- **AI attestor key:** see `attestor` in `app/src/config/devnet.json`
- **Demo video:** _link added at submission_

## The problem

Migrants sent $729 billion home in 2025 ([IFAD](https://www.ifad.org/en/w/news/remittances-nearly-doubled-in-a-decade-to-reach-us-729-billion-in-2025-new-ifad-report-finds)). Building or repairing a house is one of the most common uses of that money, and researchers have a name for it: "remittance houses" (Mexico, El Salvador, Ecuador, Pakistan, India, Ghana, Nigeria). The failure is the same everywhere. A relative or a builder holds the money, the progress reports are a phone call ("we have reached lintel level"), and the family abroad finds out years later that the house was never built or the money went elsewhere.

Bank transfers cannot fix this. The money starts in dollars or pounds, crosses a border once, and has to be paid out over two or three years to someone the family cannot watch. Fiat build-monitoring services exist, but they hold the money themselves.

## How Lintel works

1. **Fund.** The family (funder) splits the build into up to 8 stages, each with an amount and a deadline, and locks the full budget in a vault owned by the Lintel program.
2. **Build.** When a stage is done, the builder posts photos from the site. The server stores them, fingerprints each one (sha256) and builds a manifest. The builder signs the manifest hash onto Solana with `submit_evidence`, so the photos can never be swapped later.
3. **Check.** The AI check compares the new photos with the last approved stage (same house? stage visibly done? new progress? stock photo or screen?), rejects any photo whose fingerprint was already used in the project, and checks GPS against the site when the photo carries it. The verdict and the sha256 of the full report are written on chain by the attestor key with `record_ai_check`. The report itself is public in Supabase and can be re-hashed by anyone.
4. **Release.** The inspector can approve only when the AI verdict for that exact evidence hash is `Pass`. The program pays that stage to the builder and moves to the next one. The funder can always release a stage themselves (their money) or send evidence back.
5. **Reclaim.** If the current stage passes its deadline without being paid, the funder calls `reclaim` and every unpaid dollar returns. Paid stages stay paid.

Nobody, including Lintel, can move the money in any other way.

## On-chain program (Anchor 1.1.2, `programs/lintel`)

| Instruction | Signer | What it enforces |
|---|---|---|
| `create_project(id, metadata_hash, stages)` | funder | 1–8 stages, amounts > 0, deadlines in the future and increasing, funder/builder/inspector distinct; moves the total into the vault (ATA owned by the project PDA) |
| `submit_evidence(stage, evidence_hash)` | builder | only the current stage, only when pending or sent back, before the deadline; clears any old AI verdict |
| `record_ai_check(stage, evidence_hash, verdict, report_hash)` | attestor | the verdict must name the evidence hash currently on chain |
| `approve_stage(stage)` | inspector | evidence submitted and AI verdict `Pass`; pays the stage to the builder |
| `funder_release(stage)` | funder | evidence submitted (any verdict); pays the stage |
| `reject_stage(stage, reason_hash)` | inspector or funder | sends submitted evidence back for a new attempt |
| `reclaim()` | funder | current stage deadline passed; refunds everything unpaid, marks the rest `Refunded` |

PDA: `["project", funder, project_id (u64 LE)]`. Events are emitted for every step.

`metadata_hash` is the sha256 of the project brief (title, location, stage names and descriptions). The server refuses to store a brief whose hash does not match the one locked on chain.

## Repository

```
programs/lintel/     Anchor program (Rust)
tests/lintel.ts      8 tests on a local validator (happy path, AI blocks inspector, evidence mismatch,
                     funder override, wrong signers, stage order, bad setups, deadline reclaim)
app/                 Vite + React web app, deployed on Vercel
app/api/             Vercel functions: project brief, evidence upload, AI check + on-chain verdict, FX rate
supabase/schema.sql  Off-chain records (briefs, photos, AI reports) with read-only public RLS
scripts/             Devnet setup (demo wallets, test USDC, attestor) and demo seed
```

## Run it

Requirements: Rust, Solana CLI 3.x, Anchor 1.1.x, Node 22+, pnpm.

```bash
# program
pnpm install
anchor build
anchor test --validator legacy --provider.cluster localnet   # 8 passing

# web app (needs the env vars below)
cd app && pnpm install && vercel dev     # or: pnpm dev for the UI only
```

Environment (`.env` at the repo root, and the same names on Vercel):

```
SUPABASE_URL=            SUPABASE_SECRET_KEY=          # server only
VITE_SUPABASE_PUBLISHABLE_KEY=                         # browser, read-only via RLS
ANTHROPIC_API_KEY=       ANTHROPIC_MODEL=claude-haiku-5-5
ATTESTOR_SECRET=                                       # base58 key allowed to record AI verdicts
```

`scripts/setup-devnet.ts` creates the demo wallets, the test USDC mint and the attestor key; `scripts/seed-demo.ts` creates the demo build and runs its first two stages through the real server code.

## Honest limits

- **Devnet only, test USDC.** Not audited. The three role wallets in `app/src/config/devnet.json` are public on purpose so anyone can try every role; never reuse them.
- **The attestor is one key** run by the Lintel server. The program limits it to recording verdicts on the exact evidence hash, but a production version would rotate it, publish its prompts, and let families choose their own checker.
- **Cash-out to a local bank is not built.** The builder receives USDC; a production version would add an off-ramp (for example Paj Cash or Daya in Nigeria).
- **Demo photos come from Unsplash**, not from a real site. Upload your own on the builder screen to test it properly.

## Built during the hackathon

Everything in this repository was written during the Dev3pack Global Hackathon (27–29 November 2026). There is no code from earlier projects.

## Credits

Photos from Unsplash under the Unsplash License: Divaris Shirichena (house stages), Hammilton Ojijo (concrete pour), Solømen (bricklaying), Sebastian (other site). Page design follows the structure of the Tessel template on the Framer Marketplace, rebuilt from scratch with our own words and images. Built by Godswill Idolor.
