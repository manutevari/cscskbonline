drop function if exists public.claim_booking_quota(text, int, int);

create or replace function public.claim_booking_quota(p_key text)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  v_day date := (now() at time zone 'Asia/Kolkata')::date;
begin
  perform pg_advisory_xact_lock(hashtext('booking_quota'));
  if coalesce((select used from public.booking_quota where day=v_day and key=p_key),0) >= 3 then return 'mobile'; end if;
  if coalesce((select used from public.booking_quota where day=v_day and key='global'),0) >= 150 then return 'global'; end if;
  insert into public.booking_quota as q(day,key,used) values(v_day,p_key,1),(v_day,'global',1)
  on conflict(day,key) do update set used=q.used+1;
  return 'ok';
end $$;

create or replace function public.release_booking_quota(p_key text, p_day date)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('booking_quota'));
  update public.booking_quota set used=greatest(used-1,0)
  where day=p_day and key in (p_key,'global');
  return true;
end $$;

revoke all on function public.claim_booking_quota(text), public.release_booking_quota(text,date) from public, anon, authenticated;
grant execute on function public.claim_booking_quota(text), public.release_booking_quota(text,date) to service_role;
