# Lintel

**Lintel is a Solana escrow for people abroad who pay a builder back home: the house budget sits in a program vault, and each stage is paid only after the builder's site photos pass an AI check that is recorded on chain and an inspector signs.**

If a stage misses its deadline, the family takes back every unpaid dollar. The program's rules, not Lintel's server, decide when money moves, and the program can no longer be changed by anyone, including us.

- **Live app (no wallet or sign-up needed):** https://lintelhq.vercel.app/app
- **Demo video (2:09):** https://youtu.be/a0nULVQuJ4U
- **Program on Solana devnet:** [`62hPTcWufHnMoCPPcspxV3agb26UfL4eqVUZYKvgLdXL`](https://explorer.solana.com/address/62hPTcWufHnMoCPPcspxV3agb26UfL4eqVUZYKvgLdXL?cluster=devnet) (Anchor, IDL published, so Explorer shows each instruction by name)
- **Strongest proof:** on the demo build, a fake roofing photo from another site was [flagged on chain](https://explorer.solana.com/tx/5rRHsGBNWBgPSAYoSRbGEDwurP853WHcwXAMJ2uyfzfR1WxPmt3788qJ35YYJkgHGuvgq9ckQKgiUTCWH8gfePMT?cluster=devnet), the inspector's approval was blocked, and only after the real roof photo [passed](https://explorer.solana.com/tx/4LvsvhBCiP2PGF99q1F46BiZduz9H3222N9p8Aa7CjnCHHeQvE9kMbi9NpfZ6jH63jhXxivVAnSWacJHpy6bLAY8?cluster=devnet) did the inspector's [approval pay 3,000 USDC](https://explorer.solana.com/tx/A79g878vspwbpeXkvoK1vRAYFhMTz6MKNafyBR4b7gKswSNRGSp6Wrog3eiwEUaqN5jUNFVcm1385DvvgMARjK2?cluster=devnet) to the builder.

## The problem

Migrants sent $729 billion home in 2025 ([IFAD](https://www.ifad.org/en/w/news/remittances-nearly-doubled-in-a-decade-to-reach-us-729-billion-in-2025-new-ifad-report-finds)), and building a house is one of the most common uses of that money. The failure is the same in every country: a relative or builder holds the money, progress is reported by phone or WhatsApp photo, and the family finds out years later. Two reported cases:

- A Nigerian in the UK sent over $50,000 over three years; the progress photos were "either AI-generated images or random construction videos taken from social media" ([Civil Spark, 25 May 2026](https://civilspark.substack.com/p/how-his-cousin-stole-his-dream-house)).
- A Ghanaian in Dubai sent money for seven years and was shown pictures of one tiled area, then came home to an unfinished house ([Yen.com.gh, 24 Mar 2026](https://yen.com.gh/people/301723-ghanaian-man-sends-money-build-house-cries-visit-site-return/)).

A bank transfer cannot fix this: once sent, the money is gone, and fiat escrow services hold the money themselves.

## Why I'm building this

My family is one of these cases. My uncle abroad had been sending money to another uncle at home to build, and we only found out recently that the project was never done. I'm building Lintel from Lagos so that families like mine pay for work that is really there.

## What is different

Build-monitoring services (DiasporaBuild, HomeBuild Naija, BuilderOS) and wallet escrow such as OPay Shield Pay hold the money and decide themselves when to release it. In Lintel the money sits in a vault owned by a Solana program, and a stage can only be paid when three things line up on chain: the builder has signed the fingerprint of the photos, an AI verdict of `Pass` has been recorded for that exact fingerprint, and the inspector signs. The family can always release a stage itself or take the rest back after a missed deadline.

## Try it: do X, see Y (about 3 minutes, nothing to install)

The app runs on Solana devnet with test USDC. Three public demo wallets (funder, builder, inspector) are built in, so you can play every role from one browser. Please make your own build in step 1 so you do not change the shared demo.

1. Open https://lintelhq.vercel.app/app and click **New build**, then **Lock $900 and start**.
   You see a new build with $900 locked in the vault and three stages (walls, roofing, finishing), the first one "Waiting for photos". The URL now holds your build's address on Solana.
2. In the sidebar, switch to **Builder**, open **Current stage**, click the demo photo **Walls at lintel level**, then **Submit 1 photo for Walls to lintel level**.
   You see three steps in a dark bar (upload and fingerprint, builder signs on Solana, AI check). After about 20 seconds the AI checks appear, normally all passed, with "Verdict recorded on Solana" linking to the transaction.
3. Switch to **Inspector** and click **Approve $350**.
   You see "Signed on Solana" with the transaction, $350 leaves the vault, and the build moves to **Roofing**.
4. Switch to **Builder** and submit the demo photo **Photo from another site** for Roofing.
   After the check you see "AI flagged": the AI compares it with the approved walls photo and reports a different building with no roof. Switch to **Inspector**: **Approve $300** is greyed out. The program itself rejects an approval of flagged evidence (`AiNotPassed`, covered by the test "blocks the inspector when the AI flags the evidence").
5. As Inspector click **Send back**, then as **Builder** submit **Roof on, wide shot**.
   You normally see the check pass (roof on, same kind of house), and as Inspector you can approve $300. The free demo photos come from two similar houses, so the AI sometimes flags this one as a different house; then switch to **Funder** and use **I've seen it, release** to pay the stage, which the program allows whatever the AI says.
6. Click **On-chain record** at the top.
   You see your build's account on Solana Explorer, with each step listed by name (Submit Evidence, Record Ai Check, Approve Stage, Reject Stage).

The AI judges each photo itself, so a result can differ from the one described; the funder can always pay a stage with **I've seen it, release** (Funder role) whatever the AI says. The same sequence ran on the shared demo build in the video (links in "What ran where").

To check the program itself instead (nothing to sign up for; needs Rust, Solana CLI 3.x, Anchor CLI 1.1.x, pnpm and a local Solana keypair, which `solana-keygen new` creates if you have none):

```bash
git clone https://github.com/big14way/lintel && cd lintel && pnpm install
anchor build
anchor test --validator legacy --provider.cluster localnet
```

You see `8 passing`, including "blocks the inspector when the AI flags the evidence" and "returns every unpaid stage to the funder after a missed deadline".

The shared demo build "Mama's bungalow, Ikeja, Lagos State" is at https://lintelhq.vercel.app/app/9Vuq1VgFBbmNCcEz3NgdqXmzTwxUFWfezi3bPvhVeQgF. It shows three paid stages, including the flagged-then-passed roofing stage from the video.

## What ran where

| Claim | Where it ran | Proof |
|---|---|---|
| Rust program with stage escrow, AI-gated approval, refunds | Solana devnet | [program 62hP…dXL](https://explorer.solana.com/address/62hPTcWufHnMoCPPcspxV3agb26UfL4eqVUZYKvgLdXL?cluster=devnet), source `programs/lintel/src/lib.rs` |
| 8 program tests: happy path, AI blocks inspector, verdict for other evidence refused, funder override, wrong signers, stage order, bad setups, deadline reclaim | local validator | `anchor test --validator legacy --provider.cluster localnet` gives `8 passing` (`tests/lintel.ts`) |
| Fake photo flagged, approval blocked, real photo passed and paid | Solana devnet | flag [5rRH…ePMT](https://explorer.solana.com/tx/5rRHsGBNWBgPSAYoSRbGEDwurP853WHcwXAMJ2uyfzfR1WxPmt3788qJ35YYJkgHGuvgq9ckQKgiUTCWH8gfePMT?cluster=devnet), pass [4Lvs…LAY8](https://explorer.solana.com/tx/4LvsvhBCiP2PGF99q1F46BiZduz9H3222N9p8Aa7CjnCHHeQvE9kMbi9NpfZ6jH63jhXxivVAnSWacJHpy6bLAY8?cluster=devnet), payment [A79g…ARjK2](https://explorer.solana.com/tx/A79g878vspwbpeXkvoK1vRAYFhMTz6MKNafyBR4b7gKswSNRGSp6Wrog3eiwEUaqN5jUNFVcm1385DvvgMARjK2?cluster=devnet) |
| AI check (Claude Haiku vision): photo fingerprints reused anywhere on Lintel (demo photos excepted), GPS when the photo has it, same house as last stage, stage done, not stock or a screen | Vercel function `app/api/evidence-check.ts` | each verdict is written by the attestor key `FQee17BKn6GJakDrHd75EYk4cratYVFzdhvShzTuNNxt` with the sha256 of the full report |
| Photos, briefs and AI reports | Supabase (Postgres + Storage, read-only public RLS) | `supabase/schema.sql`; the brief's sha256 must equal `metadata_hash` on chain before it is stored (`app/api/project.ts`) |
| Off-chain records match the chain | anyone's machine | `scripts/verify-build.ts` (public data only) |
| Web app | Vercel | https://lintelhq.vercel.app |

### Verify a build yourself

Everything stored off chain (the brief, each photo, each photo manifest, each AI report) can be checked against Solana with public data only:

```bash
pnpm install
pnpm exec tsx scripts/verify-build.ts 9Vuq1VgFBbmNCcEz3NgdqXmzTwxUFWfezi3bPvhVeQgF
```

It downloads every photo and re-hashes it, re-hashes each manifest and AI report exactly as they were hashed (the `*_raw` columns), and compares them with the evidence and report hashes in the build's on-chain account. On the demo build it prints 19 `OK` lines and "Everything stored off chain matches Solana." Use the address of your own build from the try-it steps to check that too.

### Not done

- **Devnet only, test USDC, not audited.**
- **The program can no longer be changed.** Its upgrade authority was removed on 28 Nov 2026 ([transaction](https://explorer.solana.com/tx/451a3AGLNR6XxxxFthxY1FSeCFkbhGySmczWo2cmXxtdmpuk9cfZ9baFpEHsdVJEtftyVZYaq4aS6eTedNmjrvW2?cluster=devnet)); Explorer shows `Authority: none`. A later version would be a new program at a new address.
- **Cash-out to a local bank is not built.** The builder receives USDC; production needs an off-ramp (for example Paj Cash or Daya in Nigeria).
- **The AI attestor is one key run by the Lintel server.** The program limits it to recording a verdict on the exact evidence hash on chain; production would publish the prompts, rotate the key and let families pick their own checker.
- **The demo role wallets are public** (`app/src/config/devnet.json`) so anyone can try every role. Never reuse them.
- **Demo photos are Unsplash photos**, not a real client's site. Upload your own on the builder screen.

## How this meets the brief

| Requirement (organisers' words) | Where it is met |
|---|---|
| Project name and a short description | Title and first paragraph of this README |
| A unique Solana program written in Rust using any framework, deployed at least to devnet | `programs/lintel` (Anchor, `anchor-lang` 1.2.2), deployed at `62hPTcWufHnMoCPPcspxV3agb26UfL4eqVUZYKvgLdXL` on devnet |
| Contract deployment addresses mentioned in the README | Program address above; demo build account `9Vuq1VgFBbmNCcEz3NgdqXmzTwxUFWfezi3bPvhVeQgF`; test USDC mint `J6EoSVdftFucHXH3uVz3i4k9Y3Dn5HLRGpKpCXJ1GWiu` |
| Public GitHub repo (README + setup instructions) | https://github.com/big14way/lintel, "Run it locally" below |
| Demo video (under 3 minutes) and live demo link | Video link at the top (2:09); live app https://lintelhq.vercel.app |
| Open source is mandatory | MIT licence (`LICENSE`) |
| Be transparent about what was built before vs. during | "Built during the hackathon" below |
| Bonus: consistent and considerable use of Solana libraries and SDKs | Anchor (`anchor-lang`, `anchor-spl` token interface, PDAs, CPI with signer seeds, events), `@anchor-lang/core` and `@solana/web3.js` in the app and server, `@solana/spl-token`, IDL published on chain |
| Best DeFi App: payments and stablecoins, remittances using SPL stablecoins | Remittance escrow paid in SPL USDC, stage by stage |
| Best Agentic App: AI and Solana each do real work; verifiable AI, on-chain records of model outputs | The model's verdict and the sha256 of its report are written on chain by `record_ai_check`, and `approve_stage` reads that verdict before money can move |
| Best Solana app using Supabase | Supabase Postgres and Storage hold photos, briefs and AI reports whose hashes are on chain |

## Why Solana

The vault is a token account owned by the project's PDA, so only the program's own rules can move it. Every step (evidence fingerprint, AI verdict, approval, refund) is a transaction that costs a fraction of a cent, which is what makes it practical to record each one. USDC keeps a multi-year budget in dollars until each stage is paid, and anyone, from the family to an auditor, can check the full history on Explorer without trusting Lintel.

## The program

| Instruction | Signer | What it enforces |
|---|---|---|
| `create_project(id, metadata_hash, stages)` | funder | 1 to 8 stages, amounts above zero, deadlines in the future and increasing, funder/builder/inspector all different; moves the total into the vault (ATA of the project PDA) |
| `submit_evidence(stage, evidence_hash)` | builder | current stage only, pending or sent back, before the deadline; clears any old verdict |
| `record_ai_check(stage, evidence_hash, verdict, report_hash)` | attestor | the verdict must name the evidence hash currently on chain |
| `approve_stage(stage)` | inspector | evidence submitted and AI verdict `Pass`; pays that stage to the builder |
| `funder_release(stage)` | funder | evidence submitted (any verdict); pays that stage |
| `reject_stage(stage, reason_hash)` | inspector or funder | sends submitted evidence back for another attempt |
| `reclaim()` | funder | the current stage's deadline has passed; refunds everything unpaid |

PDA seeds: `["project", funder, project_id as u64 little-endian]`. Every step emits an event.

## Run it locally

Needs Rust, Solana CLI 3.x, Anchor CLI 1.1.x, Node 22+, pnpm and a local Solana keypair (`solana-keygen new` if you have none).

```bash
git clone https://github.com/big14way/lintel && cd lintel
pnpm install
anchor build
anchor test --validator legacy --provider.cluster localnet   # 8 passing
```

The web app needs your own Supabase project, an Anthropic API key and an attestor key (optional path):

```bash
cd app && pnpm install
# .env: SUPABASE_URL, SUPABASE_SECRET_KEY, VITE_SUPABASE_PUBLISHABLE_KEY,
#       ANTHROPIC_API_KEY, ANTHROPIC_MODEL=claude-haiku-5-5, ATTESTOR_SECRET
vercel dev
```

`supabase/schema.sql` creates the tables, `scripts/setup-devnet.ts` creates demo wallets, a test USDC mint and an attestor key, and `scripts/seed-demo.ts` creates a demo build through the real server code.

## Repository

```
programs/lintel/     Anchor program (Rust)
tests/lintel.ts      program tests on a local validator
app/                 Vite + React web app (Vercel)
app/api/             Vercel functions: brief check, evidence upload, AI check + on-chain verdict, FX rate
supabase/schema.sql  off-chain records with read-only public RLS
scripts/             devnet setup, demo seed, test USDC mint, send-back helper
```

## Built during the hackathon

Everything in this repository was written during the Dev3pack Global Hackathon (27 to 29 November 2026). No code comes from earlier projects.

## Licence

MIT. Built by Godswill Idolor, Lagos, Nigeria.
