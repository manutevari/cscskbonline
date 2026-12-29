-- Add jurisdiction codes and fee classification fields for recruitment notices.
-- Idempotent; apply to staging first and review before production.
begin;

alter table public.recruitment_documents
  add column if not exists state_code text,
  add column if not exists jurisdiction_code text not null default 'IN',
  add column if not exists fee_currency text not null default 'INR',
  add column if not exists application_fee_min numeric(12,2),
  add column if not exists application_fee_max numeric(12,2),
  add column if not exists fee_classification jsonb not null default '{"status":"unparsed","candidates":[],"reservation_category_independent":true}'::jsonb;

alter table public.recruitment_documents
  drop constraint if exists recruitment_documents_fee_range_check;
alter table public.recruitment_documents
  add constraint recruitment_documents_fee_range_check
  check (
    (application_fee_min is null or application_fee_min >= 0)
    and (application_fee_max is null or application_fee_max >= 0)
    and (application_fee_min is null or application_fee_max is null or application_fee_min <= application_fee_max)
  );

create index if not exists recruitment_documents_jurisdiction_code_idx
  on public.recruitment_documents(jurisdiction_code, state_code);
create index if not exists recruitment_documents_fee_classification_idx
  on public.recruitment_documents using gin(fee_classification);

-- Preserve service_role-only access inherited from the base recruitment migration.
revoke all on public.recruitment_documents from public, anon, authenticated;
grant select, insert, update, delete on public.recruitment_documents to service_role;

commit;
