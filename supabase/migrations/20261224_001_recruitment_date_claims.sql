-- Public-facing unconfirmed recruitment date claims discovered on secondary sources.
-- Claims are visible as estimates with provenance; only an official verified date
-- can resolve a claim to CONFIRMED or SUPERSEDED in the public feed.
begin;
create table if not exists public.recruitment_date_claims (
  id uuid primary key default gen_random_uuid(),
  fingerprint text not null unique check (fingerprint ~ '^[a-f0-9]{64}$'),
  organization text not null,
  engine_key text not null,
  cycle_key text,
  date_field text not null check (date_field in ('start','last','correction','examDate','admit','result')),
  candidate_date date not null,
  source_url text not null,
  source_domain text not null,
  source_title text not null default '',
  source_type text not null default 'secondary_search'
    check (source_type in ('secondary_search','news','community','other_unofficial')),
  claim_status text not null default 'unconfirmed'
    check (claim_status in ('unconfirmed','confirmed','superseded')),
  official_date date,
  official_source_url text,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists recruitment_date_claims_org_field_idx
  on public.recruitment_date_claims(organization, cycle_key, date_field, last_seen_at desc);
create index if not exists recruitment_date_claims_status_idx
  on public.recruitment_date_claims(claim_status, last_seen_at desc);
alter table public.recruitment_date_claims enable row level security;
revoke all on public.recruitment_date_claims from public, anon, authenticated;
grant select, insert, update, delete on public.recruitment_date_claims to service_role;
commit;
