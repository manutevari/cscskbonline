-- Disposable CI-only prerequisite for the governance migration.
-- This deliberately models only the referenced parent key; it contains no production data.
begin;

create table public.recruitment_documents (
  id uuid primary key default gen_random_uuid(),
  source_url text not null unique
);

commit;
