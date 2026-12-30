create table if not exists public.booking_quota (
  day date not null,
  key text not null,
  used integer not null default 0 check (used >= 0),
  primary key (day, key)
);
alter table public.booking_quota enable row level security;
revoke all on public.booking_quota from public, anon, authenticated;
grant select, insert, update, delete on public.booking_quota to service_role;

create or replace function public.claim_booking_quota(p_mobile text, p_mobile_limit int default 3, p_global_limit int default 150)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  v_day date := (now() at time zone 'Asia/Kolkata')::date;
  v_key text := 'm:' || encode(sha256(convert_to(p_mobile, 'UTF8')), 'hex');
begin
  perform pg_advisory_xact_lock(hashtext('booking_quota'));
  if coalesce((select used from public.booking_quota where day=v_day and key=v_key),0) >= p_mobile_limit then return 'mobile'; end if;
  if coalesce((select used from public.booking_quota where day=v_day and key='global'),0) >= p_global_limit then return 'global'; end if;
  insert into public.booking_quota as q(day,key,used) values(v_day,v_key,1),(v_day,'global',1)
  on conflict(day,key) do update set used=q.used+1;
  return 'ok';
end $$;
revoke all on function public.claim_booking_quota(text,int,int) from public, anon, authenticated;
grant execute on function public.claim_booking_quota(text,int,int) to service_role;
