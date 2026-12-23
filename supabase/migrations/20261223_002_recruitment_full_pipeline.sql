-- Recruitment full-pipeline pilot: batch audit, immutable versions, vacancies and update history.
-- Apply only after preview review; this file does not modify production by itself.
begin;

create table if not exists public.recruitment_scan_runs (
  id uuid primary key default gen_random_uuid(),
  scope text not null default 'all',
  authority text,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  status text not null default 'running'
    check (status in ('running','completed','partial','failed')),
  sources_checked integer not null default 0 check (sources_checked >= 0),
  notices_discovered integer not null default 0 check (notices_discovered >= 0),
  notices_processed integer not null default 0 check (notices_processed >= 0),
  notices_saved integer not null default 0 check (notices_saved >= 0),
  notices_failed integer not null default 0 check (notices_failed >= 0),
  error_summary text,
  metrics jsonb not null default '{}'::jsonb
);

create index if not exists recruitment_scan_runs_started_idx
  on public.recruitment_scan_runs(started_at desc);

create table if not exists public.recruitment_scan_items (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.recruitment_scan_runs(id) on delete cascade,
  document_id uuid references public.recruitment_documents(id) on delete set null,
  source_url text not null,
  source_domain text not null,
  item_status text not null default 'queued'
    check (item_status in ('queued','processing','saved','skipped_duplicate','retry','failed','dead_letter','pending_review')),
  retry_count integer not null default 0 check (retry_count >= 0),
  last_error text,
  content_hash text,
  discovered_at timestamptz not null default now(),
  processed_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  unique(run_id, source_url)
);

create index if not exists recruitment_scan_items_status_idx
  on public.recruitment_scan_items(run_id, item_status);

create table if not exists public.recruitment_document_versions (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.recruitment_documents(id) on delete cascade,
  version_number integer not null check (version_number > 0),
  content_hash text not null check (content_hash ~ '^[a-f0-9]{64}$'),
  source_url text not null,
  source_title text not null,
  raw_text text not null default '',
  candidate_dates jsonb not null default '{}'::jsonb,
  vacancy_summary jsonb not null default '{}'::jsonb,
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified','pending_review','verified','conflicting','superseded','cancelled')),
  change_type text not null default 'original_notice'
    check (change_type in ('original_notice','date_revision','vacancy_revision','corrigendum','addendum','schedule_revision','cancellation','content_revision','other')),
  source_published_at date,
  detected_at timestamptz not null default now(),
  verified_at timestamptz,
  supersedes_version_id uuid references public.recruitment_document_versions(id) on delete set null,
  change_summary text,
  evidence jsonb not null default '[]'::jsonb,
  unique(document_id, version_number),
  unique(document_id, content_hash)
);

create index if not exists recruitment_document_versions_latest_idx
  on public.recruitment_document_versions(document_id, version_number desc);

create table if not exists public.recruitment_updates (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.recruitment_documents(id) on delete cascade,
  from_version_id uuid references public.recruitment_document_versions(id) on delete set null,
  to_version_id uuid references public.recruitment_document_versions(id) on delete set null,
  update_type text not null
    check (update_type in ('new_notice','date_revision','vacancy_revision','corrigendum','addendum','schedule_revision','cancellation','content_revision','other')),
  previous_value jsonb not null default '{}'::jsonb,
  new_value jsonb not null default '{}'::jsonb,
  source_url text not null,
  detected_at timestamptz not null default now(),
  effective_date date,
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified','pending_review','verified','conflicting')),
  supersedes_version integer,
  change_summary text,
  evidence jsonb not null default '[]'::jsonb,
  fingerprint text not null unique
);

create index if not exists recruitment_updates_doc_latest_idx
  on public.recruitment_updates(document_id, detected_at desc);

create table if not exists public.recruitment_vacancies (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.recruitment_documents(id) on delete cascade,
  version_id uuid references public.recruitment_document_versions(id) on delete set null,
  post_name text not null,
  vacancy_count integer check (vacancy_count is null or vacancy_count >= 0),
  category_wise_vacancies jsonb not null default '{}'::jsonb,
  qualification text,
  age_limit text,
  fee_details jsonb not null default '{}'::jsonb,
  application_start date,
  application_end date,
  official_notice_url text not null,
  official_apply_url text,
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified','pending_review','verified','conflicting','superseded')),
  evidence jsonb not null default '[]'::jsonb,
  source_content_hash text,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists recruitment_vacancies_document_idx
  on public.recruitment_vacancies(document_id, verification_status);
create index if not exists recruitment_vacancies_post_idx
  on public.recruitment_vacancies(post_name);

alter table public.recruitment_scan_runs enable row level security;
alter table public.recruitment_scan_items enable row level security;
alter table public.recruitment_document_versions enable row level security;
alter table public.recruitment_updates enable row level security;
alter table public.recruitment_vacancies enable row level security;

revoke all on public.recruitment_scan_runs, public.recruitment_scan_items,
  public.recruitment_document_versions, public.recruitment_updates,
  public.recruitment_vacancies from public, anon, authenticated;
grant select, insert, update, delete on public.recruitment_scan_runs,
  public.recruitment_scan_items, public.recruitment_document_versions,
  public.recruitment_updates, public.recruitment_vacancies to service_role;

commit;
