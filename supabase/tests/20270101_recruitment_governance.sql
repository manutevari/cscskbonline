-- PR #141 governance integration tests. Synthetic fixtures only.
-- Run ONLY against disposable local Supabase after the governance migration.
-- Entire test is rolled back. No hosted DB or production data.
\set ON_ERROR_STOP on
begin;

do $$
begin
  if current_setting('server_version_num')::int < 150000 then
    raise exception 'PostgreSQL 15+ required for view/security semantics';
  end if;
  if to_regclass('public.recruitment_candidates') is null
     or to_regclass('public.recruitment_records') is null
     or to_regclass('public.recruitment_revisions') is null
     or to_regclass('public.recruitment_audit_events') is null then
    raise exception 'PR #141 governance migration is not installed in this local database';
  end if;
end $$;

-- 1. Candidate/event idempotency: duplicate stable fingerprint must yield one row.
insert into public.recruitment_candidates(
  source_url,source_domain,title,content_hash,candidate_dates,evidence,event_fingerprint
) values (
  'https://example.gov.in/synthetic/notice-141','example.gov.in','Synthetic Notice 141',
  repeat('a',64),'{"last":"2027-02-28"}','{"excerpt":"synthetic fixture"}','pr141-test-fingerprint-141'
) on conflict(event_fingerprint) do nothing;

insert into public.recruitment_candidates(
  source_url,source_domain,title,content_hash,candidate_dates,evidence,event_fingerprint
) values (
  'https://example.gov.in/synthetic/notice-141','example.gov.in','Synthetic Notice 141',
  repeat('a',64),'{"last":"2027-02-28"}','{"excerpt":"synthetic fixture"}','pr141-test-fingerprint-141'
) on conflict(event_fingerprint) do nothing;

do $$
begin
  if (select count(*) from public.recruitment_candidates where event_fingerprint='pr141-test-fingerprint-141') <> 1 then
    raise exception 'FAIL: concurrent/idempotent candidate uniqueness';
  end if;
end $$;

-- Resolve the synthetic candidate ID before switching to restricted API roles.
select id as candidate_id from public.recruitment_candidates
 where event_fingerprint='pr141-test-fingerprint-141' \gset
select set_config('pr141.candidate_id', :'candidate_id', true);

-- 2. Unprivileged reviewer claim must be rejected.
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000141","app_metadata":{"recruitment_role":"viewer"}}',true);
do $$
begin
  begin
    perform public.recruitment_approve_candidate(
      current_setting('pr141.candidate_id')::uuid,
      'synthetic unauthorized attempt'
    );
    raise exception 'FAIL: unauthorized reviewer was accepted';
  exception when insufficient_privilege then
    null;
  end;
end $$;

-- 3. Authorized reviewer approves; this is NOT publication.
select set_config('request.jwt.claims','{"sub":"00000000-0000-0000-0000-000000000141","app_metadata":{"recruitment_role":"reviewer"}}',true);
select public.recruitment_approve_candidate(
  current_setting('pr141.candidate_id')::uuid,
  'synthetic initial approval'
) as approved_record_id \gset
select set_config('pr141.approved_record_id', :'approved_record_id', true);

do $$
begin
  if (select count(*) from public.recruitment_public_records where source_url='https://example.gov.in/synthetic/notice-141') <> 0 then
    raise exception 'FAIL: approved-but-unpublished record leaked publicly';
  end if;
end $$;

-- Seed a synthetic revision as the migration owner so append-only UPDATE/DELETE
-- guards are exercised against an existing row (zero-row UPDATE is not a test).
reset role;
insert into public.recruitment_revisions(
  record_id,revision_number,candidate_id,previous_values,new_values,
  change_reason,evidence,reviewer_id
) values (
  current_setting('pr141.approved_record_id')::uuid,2,
  current_setting('pr141.candidate_id')::uuid,
  '{"revision":1}','{"revision":2}',
  'synthetic regression fixture','{"source":"test"}',
  '00000000-0000-0000-0000-000000000141'
);

-- 4. Verified record cannot be modified or deleted by service_role.
set local role service_role;
do $$
begin
  begin
    update public.recruitment_records set approved_dates='{"last":"2027-03-01"}'
     where source_url='https://example.gov.in/synthetic/notice-141';
    raise exception 'FAIL: service_role mutated approved record';
  exception when insufficient_privilege then
    null;
  end;
  begin
    delete from public.recruitment_records
     where id=current_setting('pr141.approved_record_id')::uuid;
    raise exception 'FAIL: service_role deleted approved record';
  exception when insufficient_privilege then
    null;
  end;
end $$;

-- 5. Append-only revision history blocks update/delete.
do $$
begin
  begin
    update public.recruitment_revisions set change_reason='tampered'
     where record_id=current_setting('pr141.approved_record_id')::uuid;
    raise exception 'FAIL: revision history was mutable';
  exception when insufficient_privilege then
    null;
  end;
  begin
    delete from public.recruitment_revisions
     where record_id=current_setting('pr141.approved_record_id')::uuid;
    raise exception 'FAIL: revision history was deletable';
  exception when insufficient_privilege then
    null;
  end;
end $$;

reset role;
rollback;
