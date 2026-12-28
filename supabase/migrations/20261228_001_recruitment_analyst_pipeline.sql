-- Recruitment Analyst pipeline: additive schema draft.
-- Intentionally not applied to any database. Preserve legacy candidate_dates and records.

alter table public.recruitment_documents
  add column if not exists age_eligibility jsonb,
  add column if not exists fee_structure jsonb,
  add column if not exists qualification jsonb,
  add column if not exists application_url text,
  add column if not exists correction_url text,
  add column if not exists admit_card_url text,
  add column if not exists result_url text,
  add column if not exists recruitment_status text not null default 'open',
  add column if not exists field_verification jsonb not null default '{}'::jsonb,
  add column if not exists last_source_check_at timestamptz;

alter table public.recruitment_documents
  drop constraint if exists recruitment_documents_recruitment_status_check;
alter table public.recruitment_documents
  add constraint recruitment_documents_recruitment_status_check
  check (recruitment_status in ('open','closed','postponed','cancelled','withdrawn','unknown'));

create table if not exists public.recruitment_date_history (
  id uuid primary key default gen_random_uuid(),
  recruitment_document_id uuid not null references public.recruitment_documents(id) on delete restrict,
  date_type text not null check (date_type in ('application_start','application_end','correction','exam','admit_card','result')),
  previous_value jsonb,
  current_value jsonb,
  event_status text not null check (event_status in ('new','revised','postponed','cancelled','withdrawn','reinstated','no_change','needs_check')),
  reason text,
  source_url text not null,
  source_document_id uuid,
  source_chunk_id uuid,
  source_page_or_section text,
  verification_status text not null check (verification_status in ('verified','pending_review','needs_check','rejected')),
  confidence numeric check (confidence is null or (confidence >= 0 and confidence <= 1)),
  revision_fingerprint text not null unique,
  detected_at timestamptz not null default now(),
  verified_at timestamptz,
  reviewer_id text,
  metadata jsonb not null default '{}'::jsonb
);

create index if not exists recruitment_date_history_doc_type_detected_idx
  on public.recruitment_date_history(recruitment_document_id,date_type,detected_at desc);

create index if not exists recruitment_documents_status_seen_idx
  on public.recruitment_documents(recruitment_status,last_seen_at desc);

-- Evidence provenance is field-specific; document-level verification is not sufficient.
comment on column public.recruitment_documents.field_verification is
  'JSONB map keyed by date/eligibility field. Each entry should contain verification_status, document_id, chunk_id, page_or_section, source_url, confidence, and validated_at.';
comment on column public.recruitment_documents.fee_structure is
  'JSONB category fee map; preserve category-specific fees and exemptions.';
comment on column public.recruitment_documents.age_eligibility is
  'JSONB age limits and category-specific relaxations; avoid flattening eligibility.';
