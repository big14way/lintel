-- Lintel off-chain records. Money and verdicts live on Solana; this holds the
-- human-readable brief, the photos and the AI reports that the on-chain hashes point to.
create table if not exists public.projects (
  address        text primary key,          -- Project PDA on Solana
  title          text not null,
  location       text not null,
  country        text not null,
  currency       text not null,             -- local currency code for payout, e.g. NGN
  site_lat       double precision,
  site_lng       double precision,
  brief          jsonb not null,            -- {stages:[{name, description, amount, deadline}], ...}
  brief_hash     text not null,             -- sha256 of brief, equals metadata_hash on chain
  funder         text not null,
  builder        text not null,
  inspector      text not null,
  fx_rate_start  numeric,                   -- local currency per USD when funded
  create_sig     text,
  created_at     timestamptz not null default now()
);

create table if not exists public.evidence (
  id             uuid primary key default gen_random_uuid(),
  project        text not null references public.projects(address) on delete cascade,
  stage          int not null,
  attempt        int not null default 1,
  photos         jsonb not null,            -- [{url, sha256, exif}]
  note           text,
  manifest       jsonb not null,
  manifest_hash  text not null,             -- equals evidence_hash on chain
  submit_sig     text,
  ai_verdict     text,                      -- pass | flagged
  ai_report      jsonb,
  report_hash    text,                      -- equals ai_report_hash on chain
  attest_sig     text,
  created_at     timestamptz not null default now()
);
create index if not exists evidence_project_idx on public.evidence(project, stage, created_at desc);

alter table public.projects enable row level security;
alter table public.evidence enable row level security;
drop policy if exists "public read projects" on public.projects;
drop policy if exists "public read evidence" on public.evidence;
create policy "public read projects" on public.projects for select using (true);
create policy "public read evidence" on public.evidence for select using (true);
-- Writes only happen from the server with the secret key (bypasses RLS).

-- The exact strings that were hashed (jsonb reorders keys, so re-serialising jsonb does not reproduce the hash).
alter table public.projects add column if not exists brief_raw text;
alter table public.evidence add column if not exists manifest_raw text;
alter table public.evidence add column if not exists report_raw text;
