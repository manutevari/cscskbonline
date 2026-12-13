-- Additive stable identity fields for recruitment intelligence.
-- Safe to apply after review; this file is NOT auto-applied by the app.
alter table public.recruitment_documents
  add column if not exists exam_key text,
  add column if not exists cycle_key text;

alter table public.recruitment_evidence
  add column if not exists exam_key text,
  add column if not exists cycle_key text;

create index if not exists recruitment_documents_exam_cycle_idx
  on public.recruitment_documents (exam_key, cycle_key);

create index if not exists recruitment_evidence_exam_cycle_idx
  on public.recruitment_evidence (exam_key, cycle_key);

comment on column public.recruitment_documents.exam_key is
  'Stable normalized recruitment identifier, independent of display title.';
comment on column public.recruitment_documents.cycle_key is
  'Unique recruitment/session cycle identifier; null until a specific cycle is established.';
