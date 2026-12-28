-- Recruitment intelligence: canonical cycles, field facts, evidence, completeness and review.
-- Draft branch migration; apply to staging and inspect before production.
begin;

alter table public.recruitment_documents
  add column if not exists notice_number text,
  add column if not exists age_eligibility jsonb,
  add column if not exists fee_structure jsonb,
  add column if not exists qualification jsonb,
  add column if not exists application_url text,
  add column if not exists correction_url text,
  add column if not exists admit_card_url text,
  add column if not exists result_url text,
  add column if not exists field_verification jsonb not null default '{}'::jsonb,
  add column if not exists recruitment_status text not null default 'unknown';

create table if not exists public.recruitment_exam_cycles (
  id uuid primary key default gen_random_uuid(),
  canonical_key text not null unique,
  organization text not null,
  exam_name text not null,
  post_name text,
  cycle_label text not null,
  state text,
  category text,
  cycle_status text not null default 'active'
    check (cycle_status in ('active','archived','cancelled','unknown')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.recruitment_documents
  add column if not exists exam_cycle_id uuid references public.recruitment_exam_cycles(id) on delete set null;
create index if not exists recruitment_documents_cycle_idx
  on public.recruitment_documents(exam_cycle_id);

create table if not exists public.recruitment_facts (
  id uuid primary key default gen_random_uuid(),
  exam_cycle_id uuid references public.recruitment_exam_cycles(id) on delete cascade,
  document_id uuid not null references public.recruitment_documents(id) on delete cascade,
  field_key text not null,
  field_value jsonb not null,
  normalized_value text,
  status text not null default 'unverified'
    check (status in ('verified','unverified','not_announced','not_applicable','conflicting','superseded')),
  effective_from timestamptz not null default now(),
  effective_to timestamptz,
  supersedes_fact_id uuid references public.recruitment_facts(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique(document_id, field_key, effective_from)
);
create index if not exists recruitment_facts_current_idx
  on public.recruitment_facts(document_id, field_key, effective_to, status);

create table if not exists public.recruitment_fact_evidence (
  id uuid primary key default gen_random_uuid(),
  fact_id uuid not null references public.recruitment_facts(id) on delete cascade,
  document_id uuid not null references public.recruitment_documents(id) on delete cascade,
  chunk_id uuid references public.recruitment_chunks(id) on delete set null,
  source_url text not null,
  source_location text,
  excerpt text not null default '',
  evidence_strength numeric(4,3) check (evidence_strength between 0 and 1),
  verification_status text not null default 'pending_review'
    check (verification_status in ('verified','pending_review','conflicting','rejected')),
  retrieved_at timestamptz not null default now()
);
create index if not exists recruitment_fact_evidence_fact_idx
  on public.recruitment_fact_evidence(fact_id, retrieved_at desc);

create table if not exists public.recruitment_field_ontology (
  field_key text primary key,
  label text not null,
  description text not null default '',
  synonyms text[] not null default '{}',
  data_type text not null default 'text',
  updated_at timestamptz not null default now()
);
insert into public.recruitment_field_ontology(field_key,label,description,synonyms,data_type) values
('application_start','Application start date','Opening date for online application',array['form start','registration start','commencement of application','आवेदन प्रारम्भ','आवेदन प्रारंभ'],'date'),
('application_end','Application last date','Closing date for application submission',array['last date','closing date','deadline','अंतिम तिथि'],'date'),
('correction_start','Correction window start','Start of edit/correction window',array['edit window start','correction date'],'date'),
('correction_end','Correction window end','End of edit/correction window',array['correction last date','edit window end'],'date'),
('exam_date','Examination date','Scheduled or tentative examination date',array['date of exam','examination schedule','परीक्षा तिथि'],'date'),
('admit_card_date','Admit card release date', 'Date admit card becomes available',array['hall ticket date','call letter'],'date'),
('result_date','Result declaration date','Result publication date',array['result declaration','परिणाम तिथि'],'date'),
('age_eligibility','Age eligibility','Minimum/maximum age and cutoff reference',array['age limit','age criteria','आयु सीमा'],'json'),
('fee_structure','Category-wise application fee','Fees by candidate category and exemptions',array['application fee','exam fee','शुल्क'],'json'),
('qualification','Educational qualification','Required degree, subjects, experience or certificates',array['eligibility qualification','education criteria','शैक्षणिक योग्यता'],'json'),
('application_url','Application portal URL','Official apply link',array['apply online','registration link'],'url'),
('correction_url','Correction portal URL','Official edit application link',array['edit form','correction link'],'url'),
('admit_card_url','Admit card portal URL','Official admit card link',array['hall ticket download'],'url'),
('result_url','Result portal URL','Official result link',array['result portal'],'url')
on conflict(field_key) do update set label=excluded.label,description=excluded.description,synonyms=excluded.synonyms,data_type=excluded.data_type,updated_at=now();

create table if not exists public.recruitment_source_registry (
  source_domain text primary key,
  source_priority integer not null default 100,
  source_type text not null default 'official_primary'
    check (source_type in ('official_primary','official_secondary','discovery_only')),
  enabled boolean not null default true,
  jurisdiction text not null default 'India',
  notes text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.recruitment_review_queue (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.recruitment_documents(id) on delete cascade,
  exam_cycle_id uuid references public.recruitment_exam_cycles(id) on delete set null,
  field_key text,
  proposed_value jsonb,
  current_value jsonb,
  reason text not null,
  status text not null default 'pending'
    check (status in ('pending','approved','rejected','resolved')),
  reviewer text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists recruitment_review_queue_pending_idx
  on public.recruitment_review_queue(status, created_at desc);

create table if not exists public.recruitment_fact_versions (
  id uuid primary key default gen_random_uuid(),
  fact_id uuid not null references public.recruitment_facts(id) on delete cascade,
  version_number integer not null,
  field_value jsonb not null,
  status text not null,
  change_reason text not null default '',
  changed_by text not null default 'system',
  created_at timestamptz not null default now(),
  unique(fact_id, version_number)
);

create or replace view public.recruitment_field_completeness as
select d.id as document_id, d.organization, d.title, d.source_url, d.verification_status,
  jsonb_build_object(
    'age_eligibility', (d.age_eligibility is not null and d.age_eligibility <> 'null'::jsonb),
    'fee_structure', (d.fee_structure is not null and d.fee_structure <> 'null'::jsonb),
    'qualification', (d.qualification is not null and d.qualification <> 'null'::jsonb),
    'application_start', (coalesce(d.candidate_dates->>'start', d.candidate_dates->>'formStartDate', d.candidate_dates->>'form_start_date') is not null),
    'application_end', (coalesce(d.candidate_dates->>'last', d.candidate_dates->>'lastDate', d.candidate_dates->>'applicationEndDate') is not null),
    'correction_date', (coalesce(d.candidate_dates->>'correction', d.candidate_dates->>'correctionDate', d.candidate_dates->>'correction_date') is not null),
    'exam_date', (coalesce(d.candidate_dates->>'examDate', d.candidate_dates->>'exam_date', d.candidate_dates->>'dateOfExam') is not null),
    'admit_card_url', (d.admit_card_url is not null and length(trim(d.admit_card_url)) > 0),
    'result_url', (d.result_url is not null and length(trim(d.result_url)) > 0)
  ) as field_presence
from public.recruitment_documents d;

alter table public.recruitment_exam_cycles enable row level security;
alter table public.recruitment_facts enable row level security;
alter table public.recruitment_fact_evidence enable row level security;
alter table public.recruitment_field_ontology enable row level security;
alter table public.recruitment_source_registry enable row level security;
alter table public.recruitment_review_queue enable row level security;
alter table public.recruitment_fact_versions enable row level security;

revoke all on public.recruitment_exam_cycles, public.recruitment_facts,
  public.recruitment_fact_evidence, public.recruitment_field_ontology,
  public.recruitment_source_registry, public.recruitment_review_queue,
  public.recruitment_fact_versions from public, anon, authenticated;
grant select, insert, update, delete on public.recruitment_exam_cycles,
  public.recruitment_facts, public.recruitment_fact_evidence,
  public.recruitment_field_ontology, public.recruitment_source_registry,
  public.recruitment_review_queue, public.recruitment_fact_versions to service_role;
grant select on public.recruitment_field_completeness to service_role;

commit;
