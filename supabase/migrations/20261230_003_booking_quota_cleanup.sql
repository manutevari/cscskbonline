create or replace function public.cleanup_booking_quota()
returns integer language plpgsql security invoker set search_path = '' as $$
declare
  v_deleted integer;
begin
  delete from public.booking_quota where day < (now() at time zone 'Asia/Kolkata')::date - 30;
  get diagnostics v_deleted = row_count;
  return v_deleted;
end $$;
revoke all on function public.cleanup_booking_quota() from public, anon, authenticated;
grant execute on function public.cleanup_booking_quota() to service_role;
-- Schedule this function daily using Supabase Cron (pg_cron) after deployment.
