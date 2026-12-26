create table if not exists public.recruitment_date_claim_history (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references public.recruitment_documents(id) on delete set null,
  organization text not null,
  engine_key text not null,
  cycle_key text,
  date_field text not null check (date_field in ('start','last','correction','examDate','admit','result')),
  candidate_date date not null,
  source_url text not null,
  source_domain text not null,
  source_title text not null,
  source_type text not null default 'official_primary' check (source_type in ('official_primary','secondary_search','news','community','other_unofficial')),
  claim_status text not null default 'candidate' check (claim_status in ('candidate','verified','rejected','superseded')),
  evidence_excerpt text not null default '',
  evidence_hash text not null,
  fingerprint text not null unique check (fingerprint ~ '^[a-f0-9]{64}$'),
  supersedes_id uuid references public.recruitment_date_claim_history(id) on delete set null,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists recruitment_date_claim_history_lookup_idx
  on public.recruitment_date_claim_history (organization, cycle_key, date_field, last_seen_at desc);
create index if not exists recruitment_date_claim_history_status_idx
  on public.recruitment_date_claim_history (claim_status, last_seen_at desc);
alter table public.recruitment_date_claim_history enable row level security;
