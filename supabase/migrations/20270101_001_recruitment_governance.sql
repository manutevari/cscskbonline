-- PR #141 governance contracts: candidates, reviewer approval, immutable approved records,
-- append-only revisions/audit, and explicit publication. Prepared for review; NOT applied here.
begin;

create table if not exists public.recruitment_candidates (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references public.recruitment_documents(id) on delete set null,
  source_url text not null,
  source_domain text not null,
  title text not null,
  content_hash text not null check (content_hash ~ '^[a-f0-9]{64}$'),
  candidate_dates jsonb not null default '{}'::jsonb,
  evidence jsonb not null default '{}'::jsonb,
  event_fingerprint text not null unique,
  status text not null default 'pending_review'
    check (status in ('pending_review','approved','rejected','superseded')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid
);
create index if not exists recruitment_candidates_review_idx
  on public.recruitment_candidates(status, created_at desc);

create table if not exists public.recruitment_records (
  id uuid primary key default gen_random_uuid(),
  source_url text not null unique,
  source_domain text not null,
  title text not null,
  content_hash text not null check (content_hash ~ '^[a-f0-9]{64}$'),
  approved_dates jsonb not null default '{}'::jsonb,
  approved_evidence jsonb not null default '{}'::jsonb,
  current_revision integer not null default 1 check (current_revision > 0),
  approved_at timestamptz not null default now(),
  approved_by uuid not null,
  published_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists recruitment_records_publication_idx
  on public.recruitment_records(published_at desc) where published_at is not null;

create table if not exists public.recruitment_revisions (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.recruitment_records(id) on delete restrict,
  revision_number integer not null check (revision_number > 1),
  candidate_id uuid not null references public.recruitment_candidates(id) on delete restrict,
  previous_values jsonb not null,
  new_values jsonb not null,
  change_reason text not null,
  evidence jsonb not null default '{}'::jsonb,
  reviewer_id uuid not null,
  created_at timestamptz not null default now(),
  unique(record_id, revision_number),
  unique(candidate_id)
);

create table if not exists public.recruitment_audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  actor_role text not null,
  action text not null check (action in ('candidate_created','approved','rejected','revision_approved','published','unpublished')),
  candidate_id uuid references public.recruitment_candidates(id) on delete set null,
  record_id uuid references public.recruitment_records(id) on delete set null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists recruitment_audit_events_created_idx
  on public.recruitment_audit_events(created_at desc);

-- Approved payload is immutable. Publication timestamp is changed only through publish RPC.
create or replace function public.guard_recruitment_record_immutability()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  -- SECURITY DEFINER reviewer RPCs execute as the migration owner (postgres).
  -- Ordinary service_role/API sessions cannot bypass this with a caller-settable GUC.
  if current_user <> 'postgres' then
    if tg_op = 'DELETE' then
      raise exception 'approved recruitment records cannot be deleted' using errcode = '42501';
    end if;
    if (to_jsonb(new) - 'published_at') is distinct from (to_jsonb(old) - 'published_at') then
      raise exception 'approved recruitment record is immutable; create a revision candidate' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists recruitment_records_immutable on public.recruitment_records;
create trigger recruitment_records_immutable
before update or delete on public.recruitment_records
for each row execute function public.guard_recruitment_record_immutability();

create or replace function public.guard_recruitment_revision_append_only()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  raise exception 'recruitment revision history is append-only' using errcode = '42501';
end;
$$;
drop trigger if exists recruitment_revisions_append_only on public.recruitment_revisions;
create trigger recruitment_revisions_append_only
before update or delete on public.recruitment_revisions
for each row execute function public.guard_recruitment_revision_append_only();

create or replace function public.guard_recruitment_audit_append_only()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  raise exception 'recruitment audit history is append-only' using errcode = '42501';
end;
$$;
drop trigger if exists recruitment_audit_append_only on public.recruitment_audit_events;
create trigger recruitment_audit_append_only
before update or delete on public.recruitment_audit_events
for each row execute function public.guard_recruitment_audit_append_only();

create or replace function public.recruitment_approve_candidate(p_candidate_id uuid, p_change_reason text default 'human reviewer approval')
returns uuid
language plpgsql security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_role text;
  v_actor uuid;
  v_candidate public.recruitment_candidates%rowtype;
  v_record public.recruitment_records%rowtype;
  v_record_id uuid;
  v_previous jsonb;
  v_next_revision integer;
begin
  v_role := coalesce(auth.jwt() -> 'app_metadata' ->> 'recruitment_role', '');
  v_actor := auth.uid();
  if v_actor is null or v_role not in ('reviewer','recruitment_admin') then
    raise exception 'reviewer authorization required' using errcode = '42501';
  end if;

  select * into v_candidate from public.recruitment_candidates
   where id = p_candidate_id for update;
  if not found or v_candidate.status <> 'pending_review' then
    raise exception 'candidate not found or not pending review' using errcode = 'P0002';
  end if;

  select * into v_record from public.recruitment_records
   where source_url = v_candidate.source_url for update;

  if not found then
    insert into public.recruitment_records(
      source_url,source_domain,title,content_hash,approved_dates,approved_evidence,current_revision,approved_by
    ) values (
      v_candidate.source_url,v_candidate.source_domain,v_candidate.title,v_candidate.content_hash,
      v_candidate.candidate_dates,v_candidate.evidence,1,v_actor
    ) returning id into v_record_id;
    insert into public.recruitment_audit_events(actor_id,actor_role,action,candidate_id,record_id)
    values(v_actor,v_role,'approved',v_candidate.id,v_record_id);
  else
    v_record_id := v_record.id;
    v_previous := jsonb_build_object('content_hash',v_record.content_hash,'dates',v_record.approved_dates,'evidence',v_record.approved_evidence,'revision',v_record.current_revision);
    v_next_revision := v_record.current_revision + 1;
    insert into public.recruitment_revisions(record_id,revision_number,candidate_id,previous_values,new_values,change_reason,evidence,reviewer_id)
    values(v_record_id,v_next_revision,v_candidate.id,v_previous,
      jsonb_build_object('content_hash',v_candidate.content_hash,'dates',v_candidate.candidate_dates,'evidence',v_candidate.evidence),
      coalesce(nullif(trim(p_change_reason),''),'corrigendum/revision'),v_candidate.evidence,v_actor);
    update public.recruitment_records set
      title=v_candidate.title, content_hash=v_candidate.content_hash,
      approved_dates=v_candidate.candidate_dates, approved_evidence=v_candidate.evidence,
      current_revision=v_next_revision, approved_at=now(), approved_by=v_actor
    where id=v_record_id;
    insert into public.recruitment_audit_events(actor_id,actor_role,action,candidate_id,record_id,details)
    values(v_actor,v_role,'revision_approved',v_candidate.id,v_record_id,jsonb_build_object('revision',v_next_revision));
  end if;

  update public.recruitment_candidates set status='approved', reviewed_at=now(), reviewed_by=v_actor where id=v_candidate.id;
  return v_record_id;
end;
$$;

create or replace function public.recruitment_reject_candidate(p_candidate_id uuid, p_reason text)
returns void language plpgsql security definer
set search_path = public, auth, pg_temp
as $$
declare v_role text; v_actor uuid;
begin
  v_role := coalesce(auth.jwt() -> 'app_metadata' ->> 'recruitment_role','');
  v_actor := auth.uid();
  if v_actor is null or v_role not in ('reviewer','recruitment_admin') then
    raise exception 'reviewer authorization required' using errcode = '42501';
  end if;
  update public.recruitment_candidates set status='rejected',reviewed_at=now(),reviewed_by=v_actor
   where id=p_candidate_id and status='pending_review';
  if not found then raise exception 'candidate not found or not pending review' using errcode='P0002'; end if;
  insert into public.recruitment_audit_events(actor_id,actor_role,action,candidate_id,details)
  values(v_actor,v_role,'rejected',p_candidate_id,jsonb_build_object('reason',left(p_reason,1000)));
end;
$$;

create or replace function public.recruitment_publish_record(p_record_id uuid)
returns void language plpgsql security definer
set search_path = public, auth, pg_temp
as $$
declare v_role text; v_actor uuid;
begin
  v_role := coalesce(auth.jwt() -> 'app_metadata' ->> 'recruitment_role','');
  v_actor := auth.uid();
  if v_actor is null or v_role <> 'recruitment_admin' then
    raise exception 'publication administrator authorization required' using errcode='42501';
  end if;
  update public.recruitment_records set published_at=coalesce(published_at,now()) where id=p_record_id;
  if not found then raise exception 'approved record not found' using errcode='P0002'; end if;
  insert into public.recruitment_audit_events(actor_id,actor_role,action,record_id)
  values(v_actor,v_role,'published',p_record_id);
end;
$$;

create or replace function public.recruitment_unpublish_record(p_record_id uuid)
returns void language plpgsql security definer
set search_path = public, auth, pg_temp
as $$
declare v_role text; v_actor uuid;
begin
  v_role := coalesce(auth.jwt() -> 'app_metadata' ->> 'recruitment_role','');
  v_actor := auth.uid();
  if v_actor is null or v_role <> 'recruitment_admin' then
    raise exception 'publication administrator authorization required' using errcode='42501';
  end if;
  update public.recruitment_records set published_at=null where id=p_record_id;
  if not found then raise exception 'approved record not found' using errcode='P0002'; end if;
  insert into public.recruitment_audit_events(actor_id,actor_role,action,record_id)
  values(v_actor,v_role,'unpublished',p_record_id);
end;
$$;

create or replace view public.recruitment_public_records
with (security_barrier=true) as
select id,source_url,source_domain,title,approved_dates,approved_evidence,current_revision,approved_at
from public.recruitment_records where published_at is not null;

alter table public.recruitment_candidates enable row level security;
alter table public.recruitment_records enable row level security;
alter table public.recruitment_revisions enable row level security;
alter table public.recruitment_audit_events enable row level security;

revoke all on public.recruitment_candidates,public.recruitment_records,
  public.recruitment_revisions,public.recruitment_audit_events from public,anon,authenticated;
revoke all on public.recruitment_public_records from public,authenticated;
grant select on public.recruitment_public_records to anon,authenticated;

revoke all on function public.recruitment_approve_candidate(uuid,text) from public,anon,authenticated;
revoke all on function public.recruitment_reject_candidate(uuid,text) from public,anon,authenticated;
revoke all on function public.recruitment_publish_record(uuid) from public,anon,authenticated;
revoke all on function public.recruitment_unpublish_record(uuid) from public,anon,authenticated;
grant execute on function public.recruitment_approve_candidate(uuid,text) to authenticated;
grant execute on function public.recruitment_reject_candidate(uuid,text) to authenticated;
grant execute on function public.recruitment_publish_record(uuid) to authenticated;
grant execute on function public.recruitment_unpublish_record(uuid) to authenticated;

grant select,insert,update on public.recruitment_candidates to service_role;
grant select,insert,update on public.recruitment_records to service_role;
grant select,insert on public.recruitment_revisions to service_role;
grant select,insert on public.recruitment_audit_events to service_role;

commit;
