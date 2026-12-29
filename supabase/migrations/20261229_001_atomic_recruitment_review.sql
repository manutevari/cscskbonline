-- Atomic owner-admin review: evidence + document writes in one PostgreSQL transaction.
begin;
create or replace function public.review_recruitment_dates_atomic(
  p_document_id uuid,
  p_source_url text,
  p_candidate_dates jsonb,
  p_verification_status text,
  p_verified_at timestamptz,
  p_verified_by text,
  p_review_metadata jsonb
) returns jsonb
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  doc_source text;
  evidence_count integer;
begin
  if p_verification_status not in ('verified','pending_review') then
    raise exception 'Invalid verification status';
  end if;
  if p_source_url is null or p_source_url !~ '^https://' then
    raise exception 'HTTPS source URL required';
  end if;
  select source_url into doc_source
    from public.recruitment_documents
    where id = p_document_id
    for update;
  if doc_source is null or doc_source <> p_source_url then
    raise exception 'Document/source URL mismatch';
  end if;

  update public.recruitment_evidence
    set evidence_status = 'officially_confirmed',
        metadata = coalesce(metadata,'{}'::jsonb) || coalesce(p_review_metadata,'{}'::jsonb)
    where document_id = p_document_id and source_url = p_source_url;
  get diagnostics evidence_count = row_count;
  if evidence_count = 0 then
    raise exception 'No matching evidence row exists';
  end if;

  update public.recruitment_documents
    set candidate_dates = p_candidate_dates,
        verification_status = p_verification_status,
        verified_at = p_verified_at,
        verified_by = p_verified_by,
        updated_at = now()
    where id = p_document_id;
  if not found then raise exception 'Document update failed'; end if;

  return jsonb_build_object('updated',true,'evidenceRows',evidence_count);
end;
$$;
revoke all on function public.review_recruitment_dates_atomic(uuid,text,jsonb,text,timestamptz,text,jsonb) from public, anon, authenticated;
grant execute on function public.review_recruitment_dates_atomic(uuid,text,jsonb,text,timestamptz,text,jsonb) to service_role;
commit;
