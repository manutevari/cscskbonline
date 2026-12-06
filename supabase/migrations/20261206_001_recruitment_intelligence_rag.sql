-- Recruitment monitoring, provenance, semantic retrieval and notification outbox.
-- Apply to a dedicated Supabase staging branch first. Do not apply automatically to production.
begin;

create schema if not exists extensions;
create extension if not exists vector with schema extensions;

create table if not exists public.recruitment_documents (
  id uuid primary key default gen_random_uuid(),
  source_url text not null unique,
  source_domain text not null,
  title text not null,
  engine_key text not null,
  organization text,
  jurisdiction text not null default 'India',
  state text,
  category text,
  notice_number text,
  published_at date,
  candidate_dates jsonb not null default '{}'::jsonb,
  raw_text text not null default '',
  content_hash text not null check (content_hash ~ '^[a-f0-9]{64}$'),
  verification_status text not null default 'discovery_lead'
    check (verification_status in ('discovery_lead','pending_review','verified','conflicting','archived')),
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  verified_at timestamptz,
  verified_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists recruitment_documents_status_idx
  on public.recruitment_documents(verification_status, last_seen_at desc);
create index if not exists recruitment_documents_state_category_idx
  on public.recruitment_documents(state, category);
create index if not exists recruitment_documents_content_hash_idx
  on public.recruitment_documents(content_hash);

create table if not exists public.recruitment_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.recruitment_documents(id) on delete cascade,
  chunk_index integer not null check (chunk_index >= 0),
  chunk_text text not null,
  content_hash text not null check (content_hash ~ '^[a-f0-9]{64}$'),
  embedding extensions.vector(1536),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(document_id, chunk_index)
);

create index if not exists recruitment_chunks_document_idx
  on public.recruitment_chunks(document_id, chunk_index);
create index if not exists recruitment_chunks_embedding_idx
  on public.recruitment_chunks using hnsw (embedding extensions.vector_cosine_ops);

create table if not exists public.recruitment_evidence (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.recruitment_documents(id) on delete cascade,
  source_url text not null,
  source_domain text not null,
  source_title text,
  source_type text not null default 'official_primary',
  evidence_status text not null default 'discovery_lead'
    check (evidence_status in ('discovery_lead','pending_review','officially_confirmed','conflicting','historical')),
  excerpt text not null default '',
  retrieved_at timestamptz not null default now(),
  content_hash text,
  metadata jsonb not null default '{}'::jsonb
);

create index if not exists recruitment_evidence_document_idx
  on public.recruitment_evidence(document_id, retrieved_at desc);

create table if not exists public.recruitment_events (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.recruitment_documents(id) on delete cascade,
  event_type text not null
    check (event_type in ('new_discovery','content_changed','date_candidate_changed','verified','deadline_approaching','exam_date_changed','admit_card_released','result_released','cancelled')),
  fingerprint text not null unique,
  previous_data jsonb not null default '{}'::jsonb,
  new_data jsonb not null default '{}'::jsonb,
  evidence_status text not null default 'discovery_lead'
    check (evidence_status in ('discovery_lead','pending_review','officially_confirmed','conflicting')),
  created_at timestamptz not null default now()
);

create table if not exists public.recruitment_notification_queue (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.recruitment_events(id) on delete cascade,
  recipient_key text not null default 'owner_admin',
  channel text not null default 'whatsapp' check (channel in ('whatsapp','email','in_app')),
  payload jsonb not null,
  status text not null default 'queued' check (status in ('queued','processing','sent','failed','skipped')),
  attempts integer not null default 0,
  last_error text,
  next_attempt_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  delivered_at timestamptz,
  unique(event_id, recipient_key, channel)
);

create index if not exists recruitment_notification_queue_pending_idx
  on public.recruitment_notification_queue(status, next_attempt_at)
  where status in ('queued','failed');

alter table public.recruitment_documents enable row level security;
alter table public.recruitment_chunks enable row level security;
alter table public.recruitment_evidence enable row level security;
alter table public.recruitment_events enable row level security;
alter table public.recruitment_notification_queue enable row level security;

revoke all on public.recruitment_documents, public.recruitment_chunks,
  public.recruitment_evidence, public.recruitment_events,
  public.recruitment_notification_queue from public, anon, authenticated;
grant select, insert, update, delete on public.recruitment_documents,
  public.recruitment_chunks, public.recruitment_evidence,
  public.recruitment_events, public.recruitment_notification_queue to service_role;

create or replace function public.match_recruitment_chunks(
  query_embedding extensions.vector(1536),
  filter_state text default null,
  filter_category text default null,
  match_count integer default 8
)
returns table (
  document_id uuid,
  title text,
  source_url text,
  source_domain text,
  engine_key text,
  jurisdiction text,
  state text,
  category text,
  verification_status text,
  candidate_dates jsonb,
  chunk_index integer,
  chunk_text text,
  metadata jsonb,
  similarity double precision
)
language sql
stable
security invoker
set search_path = public, extensions, pg_temp
as $$
  select d.id, d.title, d.source_url, d.source_domain, d.engine_key,
         d.jurisdiction, d.state, d.category, d.verification_status,
         d.candidate_dates, c.chunk_index, c.chunk_text, c.metadata,
         (1 - (c.embedding <=> query_embedding))::double precision as similarity
  from public.recruitment_chunks c
  join public.recruitment_documents d on d.id = c.document_id
  where c.embedding is not null
    and d.verification_status in ('pending_review','verified')
    and (filter_state is null or d.state = filter_state)
    and (filter_category is null or d.category = filter_category)
  order by c.embedding <=> query_embedding
  limit least(greatest(match_count, 1), 12);
$$;

revoke all on function public.match_recruitment_chunks(extensions.vector, text, text, integer) from public, anon, authenticated;
grant execute on function public.match_recruitment_chunks(extensions.vector, text, text, integer) to service_role;

commit;
