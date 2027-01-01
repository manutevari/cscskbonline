-- Recruitment date observations append-only evidence ledger; verified/public promotion remains human-gated.
create table if not exists public.recruitment_date_observations (
 id uuid primary key default gen_random_uuid(), document_id uuid not null references public.recruitment_documents(id) on delete cascade,
 field_key text not null check (field_key in ('application_start','application_last_date','correction_window','exam_date','admit_card','result')),
 normalized_date date not null, raw_date text not null, evidence_quote text not null, chunk_index integer not null check(chunk_index>=0),
 page_number integer null check(page_number is null or page_number>0), confidence numeric(4,3) not null check(confidence>=0 and confidence<=1),
 evidence_label text not null default '', source_url text not null, content_hash text not null, extraction_model text not null,
 verification_status text not null default 'pending_review' check(verification_status in ('pending_review','verified','rejected','conflict')),
 observed_at timestamptz not null default now(), reviewed_at timestamptz null, reviewed_by text null, revision integer not null default 1 check(revision>0),
 unique(document_id,field_key,normalized_date,evidence_quote,content_hash)
);
create index if not exists recruitment_date_observations_review_idx on public.recruitment_date_observations(verification_status,observed_at desc);
create index if not exists recruitment_date_observations_document_field_idx on public.recruitment_date_observations(document_id,field_key,observed_at desc);
alter table public.recruitment_date_observations enable row level security;
revoke all on public.recruitment_date_observations from anon, authenticated;
grant select,insert,update,delete on public.recruitment_date_observations to service_role;
