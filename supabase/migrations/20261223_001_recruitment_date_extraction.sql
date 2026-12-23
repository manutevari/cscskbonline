-- Evidence-first recruitment date observations and explicitly verified public projection.
-- Apply to staging first; production rollout requires review of existing API/RLS behavior.
begin;

create table if not exists public.recruitment_date_extractions (
  id uuid primary key default gen_random_uuid(),
  recruitment_id uuid not null references public.recruitment_documents(id) on delete cascade,
  source_document_id uuid not null references public.recruitment_documents(id) on delete cascade,
  field_name text not null check (field_name in (
    'form_start_date','application_last_date','fee_payment_last_date',
    'correction_start_date','correction_end_date','exam_date','admit_card_date',
    'result_date','answer_key_date','objection_start_date','objection_end_date',
    'interview_date','document_verification_date'
  )),
  original_date text not null,
  normalized_date date,
  event text not null,
  evidence_text text not null,
  page_number integer not null check (page_number > 0),
  chunk_id text not null,
  confidence_score numeric(4,3) not null check (confidence_score >= 0 and confidence_score <= 1),
  verification_status text not null default 'pending_review'
    check (verification_status in ('pending_review','verified','rejected','conflicting')),
  verified_at timestamptz,
  verified_by text,
  created_at timestamptz not null default now(),
  constraint recruitment_date_extractions_observation_unique unique (source_document_id, field_name, original_date, page_number, chunk_id)
);

create index if not exists recruitment_date_extractions_review_idx
  on public.recruitment_date_extractions(verification_status, confidence_score desc, created_at desc);
create index if not exists recruitment_date_extractions_source_idx
  on public.recruitment_date_extractions(source_document_id, field_name, created_at desc);
create index if not exists recruitment_date_extractions_recruitment_idx
  on public.recruitment_date_extractions(recruitment_id, field_name);

create table if not exists public.recruitment_verified_dates (
  recruitment_id uuid primary key references public.recruitment_documents(id) on delete cascade,
  form_start_date date,
  last_date date,
  fee_payment_last_date date,
  correction_start_date date,
  correction_end_date date,
  exam_date date,
  admit_card_date date,
  result_date date,
  answer_key_date date,
  objection_start_date date,
  objection_end_date date,
  interview_date date,
  document_verification_date date,
  verified_at timestamptz not null default now(),
  verified_by text not null,
  source_extraction_ids uuid[] not null default '{}'::uuid[],
  revision_number integer not null default 1 check (revision_number > 0),
  updated_at timestamptz not null default now()
);

alter table public.recruitment_date_extractions enable row level security;
alter table public.recruitment_verified_dates enable row level security;
revoke all on public.recruitment_date_extractions, public.recruitment_verified_dates from public, anon, authenticated;
grant select, insert, update, delete on public.recruitment_date_extractions to service_role;
grant select, insert, update, delete on public.recruitment_verified_dates to service_role;

commit;
