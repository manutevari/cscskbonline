-- Stable, evidence-linked identifiers for each recruitment date field.
-- Additive migration: existing recruitment documents and evidence are preserved.
begin;

create table if not exists public.recruitment_date_fields (
  date_id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.recruitment_documents(id) on delete cascade,
  evidence_id uuid references public.recruitment_evidence(id) on delete restrict,
  exam_key text,
  cycle_key text,
  field_key text not null check (field_key in (
    'application_start','application_last_date','fee_payment_last_date',
    'correction_window_start','correction_window_end','admit_card_date',
    'exam_date','result_date','other'
  )),
  date_value date,
  raw_value text not null,
  source_url text not null,
  source_excerpt text not null default '',
  source_content_hash text,
  verification_status text not null default 'pending_review'
    check (verification_status in ('discovery_lead','pending_review','approved','rejected','conflicting','historical')),
  approved_by text,
  approved_at timestamptz,
  rejection_reason text,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((verification_status = 'approved' and approved_at is not null and approved_by is not null) or verification_status <> 'approved')
);

-- PostgreSQL 15+ treats NULL evidence IDs as equal for this identity constraint.
create unique index if not exists recruitment_date_fields_identity_idx
  on public.recruitment_date_fields(document_id, field_key, raw_value, evidence_id) nulls not distinct;
create index if not exists recruitment_date_fields_document_idx
  on public.recruitment_date_fields(document_id, field_key, last_seen_at desc);
create index if not exists recruitment_date_fields_cycle_idx
  on public.recruitment_date_fields(exam_key, cycle_key, field_key);
create index if not exists recruitment_date_fields_status_idx
  on public.recruitment_date_fields(verification_status, last_seen_at desc);
create index if not exists recruitment_date_fields_evidence_idx
  on public.recruitment_date_fields(evidence_id);

alter table public.recruitment_events
  add column if not exists date_field_id uuid
  references public.recruitment_date_fields(date_id) on delete set null;
create index if not exists recruitment_events_date_field_idx
  on public.recruitment_events(date_field_id) where date_field_id is not null;

alter table public.recruitment_date_fields enable row level security;
revoke all on public.recruitment_date_fields from public, anon, authenticated;
grant select, insert, update, delete on public.recruitment_date_fields to service_role;

comment on table public.recruitment_date_fields is
  'One stable UUID per discovered recruitment date field; stores its source evidence and approval state.';
comment on column public.recruitment_date_fields.date_id is
  'Stable identifier for an individual date candidate; use this ID for review and event references.';
comment on column public.recruitment_date_fields.evidence_id is
  'Evidence record supporting this specific date candidate.';
comment on column public.recruitment_date_fields.verification_status is
  'Only approved date fields may be published as verified dates.';
commit;
