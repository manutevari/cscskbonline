-- Recruitment dashboard structured eligibility, lifecycle and action-link fields.
-- Apply to a dedicated Supabase staging branch first; do not apply automatically to production.
begin;
alter table public.recruitment_documents
  add column if not exists exam_key text,
  add column if not exists cycle_key text,
  add column if not exists age text,
  add column if not exists fee text,
  add column if not exists qual text,
  add column if not exists district text,
  add column if not exists vacancy_count integer check (vacancy_count is null or vacancy_count >= 0),
  add column if not exists form_url text,
  add column if not exists admit_url text,
  add column if not exists result_url text,
  add column if not exists announcement_date date,
  add column if not exists recruitment_status text
    check (recruitment_status is null or recruitment_status in ('expected','notified','application_open','application_closed','exam_scheduled','admit_card_released','result_awaited','result_declared','cancelled'));
create index if not exists recruitment_documents_exam_cycle_idx
  on public.recruitment_documents(exam_key, cycle_key);
create index if not exists recruitment_documents_announcement_date_idx
  on public.recruitment_documents(announcement_date desc);
commit;
