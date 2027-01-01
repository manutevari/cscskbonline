-- Isolated PostgreSQL test script for migration 20261228_002.
-- Run only against disposable scratch database after applying base migration and HITL migration.
begin;
do $$
declare
  doc_id uuid;
  good jsonb;
begin
  insert into public.recruitment_documents(source_url,source_domain,title,engine_key,content_hash,verification_status)
  values ('https://ssc.gov.in/notice/test','ssc.gov.in','Scratch fixture','ssc-cgl',repeat('a',64),'pending_review')
  returning id into doc_id;

  good := jsonb_build_object('start',jsonb_build_object(
    'date','2027-01-01','status','verified','sourceUrl','https://ssc.gov.in/notice/test',
    'reviewedBy','scratch-reviewer','reviewedAt',now()::text));

  update public.recruitment_documents set candidate_dates=good where id=doc_id;
  if (select count(*) from public.recruitment_date_review_history where document_id=doc_id and field_key='start') <> 1 then
    raise exception 'TEST FAIL: insert/update review history did not record exactly one changed field';
  end if;

  -- No-op upsert/update must not create another history row.
  update public.recruitment_documents set candidate_dates=good where id=doc_id;
  if (select count(*) from public.recruitment_date_review_history where document_id=doc_id and field_key='start') <> 1 then
    raise exception 'TEST FAIL: unchanged update created duplicate history';
  end if;

  -- A downgrade is rejected.
  begin
    update public.recruitment_documents set candidate_dates=jsonb_build_object('start',jsonb_build_object('date','2027-01-01','status','pending_review')) where id=doc_id;
    raise exception 'TEST FAIL: verified field downgrade was accepted';
  exception when others then
    if sqlerrm like 'TEST FAIL:%' then raise; end if;
  end;

  -- A non-allowlisted HTTPS URL is rejected.
  begin
    update public.recruitment_documents set candidate_dates=jsonb_build_object('last',jsonb_build_object(
      'date','2027-02-01','status','verified','sourceUrl','https://evil.example/notice',
      'reviewedBy','scratch-reviewer','reviewedAt',now()::text)) where id=doc_id;
    raise exception 'TEST FAIL: unapproved source host was accepted';
  exception when others then
    if sqlerrm like 'TEST FAIL:%' then raise; end if;
  end;

  raise notice 'TEST PASS: verified metadata, no-op history suppression, downgrade prevention, host allowlist rejection';
end $$;
rollback;
