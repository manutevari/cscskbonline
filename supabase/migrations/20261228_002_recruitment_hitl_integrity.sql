-- HITL hardening: database-enforced verification immutability and meaningful audit history.
-- Additive migration. Do not apply to production until validated in isolated PostgreSQL.
begin;

create table if not exists public.recruitment_date_review_history (
  id bigint generated always as identity primary key,
  document_id uuid not null references public.recruitment_documents(id) on delete cascade,
  field_key text not null check (field_key in ('start','last','correction','examDate','admit','result')),
  old_value jsonb,
  new_value jsonb,
  operation text not null check (operation in ('INSERT','UPDATE','DELETE')),
  changed_by text,
  changed_at timestamptz not null default now()
);
create index if not exists recruitment_date_review_history_document_idx
  on public.recruitment_date_review_history(document_id, changed_at desc);
alter table public.recruitment_date_review_history enable row level security;
revoke all on public.recruitment_date_review_history from public, anon, authenticated;
grant select, insert on public.recruitment_date_review_history to service_role;
grant usage, select on sequence public.recruitment_date_review_history_id_seq to service_role;

create or replace function public.guard_recruitment_verified_dates()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  field_key text;
  old_field jsonb;
  new_field jsonb;
  changed boolean;
  reviewed_by text;
  reviewed_at timestamptz;
  source_url text;
  source_host text;
  date_value date;
begin
  if TG_OP = 'DELETE' then
    for field_key in select unnest(array['start','last','correction','examDate','admit','result']) loop
      old_field := coalesce(OLD.candidate_dates, '{}'::jsonb)->field_key;
      if old_field is not null then
        insert into public.recruitment_date_review_history(document_id,field_key,old_value,new_value,operation,changed_by)
        values (OLD.id,field_key,old_field,null,'DELETE',OLD.verified_by);
      end if;
    end loop;
    return OLD;
  end if;

  for field_key in select unnest(array['start','last','correction','examDate','admit','result']) loop
    old_field := case when TG_OP='UPDATE' then coalesce(OLD.candidate_dates,'{}'::jsonb)->field_key else null end;
    new_field := coalesce(NEW.candidate_dates,'{}'::jsonb)->field_key;
    changed := old_field is distinct from new_field;

    if new_field is not null and jsonb_typeof(new_field)='object'
       and new_field->>'status'='verified' then
      reviewed_by := nullif(trim(new_field->>'reviewedBy'),'');
      source_url := new_field->>'sourceUrl';
      begin reviewed_at := (new_field->>'reviewedAt')::timestamptz;
      exception when others then reviewed_at := null; end;
      begin
        if new_field->>'date' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2} then
          date_value := null;
        else
          date_value := (new_field->>'date')::date;
        end if;
      exception when others then date_value := null; end;
      if reviewed_by is null or reviewed_at is null or date_value is null or
         to_char(date_value, 'YYYY-MM-DD') <> new_field->>'date' then
        raise exception 'Verified date field % requires reviewedBy, valid reviewedAt and valid ISO calendar date', field_key;
      end if;
      if source_url is null or source_url !~ '^https://' then
        raise exception 'Verified date field % requires HTTPS official sourceUrl', field_key;
      end if;
      source_host := lower(regexp_replace(split_part(split_part(source_url,'/',3),'?',1),':[0-9]+$',''));
      if not (source_host = any(array[
        'ssc.gov.in','uppsc.up.nic.in','uppsc.up.gov.in','upsssc.gov.in','uppbpb.gov.in',
        'rrbapply.gov.in','rrbcdg.gov.in','upessc.up.gov.in','apply.upessc.org','nta.ac.in',
        'ctet.nic.in','cbse.gov.in','nielit.gov.in','upsc.gov.in','ibps.in','sbi.co.in',
        'rbi.org.in','joinindianarmy.nic.in','joinindiannavy.gov.in','agnipathvayu.cdac.in',
        'upmsp.edu.in','navodaya.gov.in','licindia.in','updeled.gov.in','allahabadhighcourt.in',
        'cpct.mp.gov.in','rkcl.in'
      ])) and not exists (
        select 1 from unnest(array[
          'ssc.gov.in','uppsc.up.nic.in','uppsc.up.gov.in','upsssc.gov.in','uppbpb.gov.in',
          'rrbapply.gov.in','rrbcdg.gov.in','upessc.up.gov.in','apply.upessc.org','nta.ac.in',
          'ctet.nic.in','cbse.gov.in','nielit.gov.in','upsc.gov.in','ibps.in','sbi.co.in',
          'rbi.org.in','joinindianarmy.nic.in','agnipathvayu.cdac.in','upmsp.edu.in',
          'navodaya.gov.in','licindia.in','updeled.gov.in','allahabadhighcourt.in',
          'cpct.mp.gov.in','rkcl.in'
        ]) as domain
        where source_host like '%.' || domain
      ) then
        raise exception 'Verified date field % source host is not allowlisted', field_key;
      end if;
    end if;

    if TG_OP='UPDATE' and old_field is not null
       and jsonb_typeof(old_field)='object' and old_field->>'status'='verified'
       and changed then
      if new_field is null or jsonb_typeof(new_field)<>'object'
         or new_field->>'status'<>'verified'
         or nullif(trim(new_field->>'reviewedBy'),'') is null
         or new_field->>'reviewedAt' is null
         or new_field->>'reviewedAt' = old_field->>'reviewedAt' then
        raise exception 'Previously verified date field % cannot be downgraded or changed without a new explicit review', field_key;
      end if;
    end if;

    if changed then
      insert into public.recruitment_date_review_history(document_id,field_key,old_value,new_value,operation,changed_by)
      values (NEW.id,field_key,old_field,new_field,TG_OP,coalesce(new_field->>'reviewedBy',NEW.verified_by));
    end if;
  end loop;
  return NEW;
end;
$$;

drop trigger if exists recruitment_verified_dates_guard on public.recruitment_documents;
create trigger recruitment_verified_dates_guard
before insert or update of candidate_dates or delete on public.recruitment_documents
for each row execute function public.guard_recruitment_verified_dates();

commit;
 then
          date_value := null;
        else
          date_value := (new_field->>'date')::date;
        end if;
      exception when others then date_value := null; end;
      if reviewed_by is null or reviewed_at is null or date_value is null or
         to_char(date_value, 'YYYY-MM-DD') <> new_field->>'date' then
        raise exception 'Verified date field % requires reviewedBy, valid reviewedAt and valid ISO calendar date', field_key;
      end if;
      if source_url is null or source_url !~ '^https://' then
        raise exception 'Verified date field % requires HTTPS official sourceUrl', field_key;
      end if;
      source_host := lower(regexp_replace(split_part(split_part(source_url,'/',3),'?',1),':[0-9]+$',''));
      if not (source_host = any(array[
        'ssc.gov.in','uppsc.up.nic.in','uppsc.up.gov.in','upsssc.gov.in','uppbpb.gov.in',
        'rrbapply.gov.in','rrbcdg.gov.in','upessc.up.gov.in','apply.upessc.org','nta.ac.in',
        'ctet.nic.in','cbse.gov.in','nielit.gov.in','upsc.gov.in','ibps.in','sbi.co.in',
        'rbi.org.in','joinindianarmy.nic.in','joinindiannavy.gov.in','agnipathvayu.cdac.in',
        'upmsp.edu.in','navodaya.gov.in','licindia.in','updeled.gov.in','allahabadhighcourt.in',
        'cpct.mp.gov.in','rkcl.in'
      ])) and not exists (
        select 1 from unnest(array[
          'ssc.gov.in','uppsc.up.nic.in','uppsc.up.gov.in','upsssc.gov.in','uppbpb.gov.in',
          'rrbapply.gov.in','rrbcdg.gov.in','upessc.up.gov.in','apply.upessc.org','nta.ac.in',
          'ctet.nic.in','cbse.gov.in','nielit.gov.in','upsc.gov.in','ibps.in','sbi.co.in',
          'rbi.org.in','joinindianarmy.nic.in','agnipathvayu.cdac.in','upmsp.edu.in',
          'navodaya.gov.in','licindia.in','updeled.gov.in','allahabadhighcourt.in',
          'cpct.mp.gov.in','rkcl.in'
        ]) as domain
        where source_host like '%.' || domain
      ) then
        raise exception 'Verified date field % source host is not allowlisted', field_key;
      end if;
    end if;

    if TG_OP='UPDATE' and old_field is not null
       and jsonb_typeof(old_field)='object' and old_field->>'status'='verified'
       and changed then
      if new_field is null or jsonb_typeof(new_field)<>'object'
         or new_field->>'status'<>'verified'
         or nullif(trim(new_field->>'reviewedBy'),'') is null
         or new_field->>'reviewedAt' is null
         or new_field->>'reviewedAt' = old_field->>'reviewedAt' then
        raise exception 'Previously verified date field % cannot be downgraded or changed without a new explicit review', field_key;
      end if;
    end if;

    if changed then
      insert into public.recruitment_date_review_history(document_id,field_key,old_value,new_value,operation,changed_by)
      values (NEW.id,field_key,old_field,new_field,TG_OP,coalesce(new_field->>'reviewedBy',NEW.verified_by));
    end if;
  end loop;
  return NEW;
end;
$$;

drop trigger if exists recruitment_verified_dates_guard on public.recruitment_documents;
create trigger recruitment_verified_dates_guard
before insert or update of candidate_dates or delete on public.recruitment_documents
for each row execute function public.guard_recruitment_verified_dates();

commit;
