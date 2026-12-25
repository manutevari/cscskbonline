-- CSCSKB Online monitoring + database client-access hardening proposal.
-- Review branch only: apply on staging after migration history is reconciled.
-- No rows are altered or deleted. Server-side service_role access is preserved.

begin;

-- Four tables are used by trusted server routes; no direct browser/client access.
revoke all privileges on table
  public.appointments,
  public.audit_logs,
  public.documents,
  public.tata_water_enquiries
from public, anon, authenticated;

-- Explicit deny policies document the intended default-deny posture.
-- Direct table privileges are revoked above; policies add defense in depth.
do $policy$
begin
  execute 'drop policy if exists deny_client_access on public.appointments';
  execute 'create policy deny_client_access on public.appointments for all to anon, authenticated using (false) with check (false)';

  execute 'drop policy if exists deny_client_access on public.audit_logs';
  execute 'create policy deny_client_access on public.audit_logs for all to anon, authenticated using (false) with check (false)';

  execute 'drop policy if exists deny_client_access on public.documents';
  execute 'create policy deny_client_access on public.documents for all to anon, authenticated using (false) with check (false)';

  execute 'drop policy if exists deny_client_access on public.tata_water_enquiries';
  execute 'create policy deny_client_access on public.tata_water_enquiries for all to anon, authenticated using (false) with check (false)';
end
$policy$;

-- Keep vector retrieval server-only and pin its resolution path.
revoke all on function public.match_documents(public.vector, integer)
  from public, anon, authenticated;
grant execute on function public.match_documents(public.vector, integer)
  to service_role;
alter function public.match_documents(public.vector, integer)
  set search_path = public, pg_temp;

-- Fixed search_path for application-owned functions flagged by Supabase advisors.
alter function public.block_new_appointment_bookings()
  set search_path = public, pg_temp;
alter function public.marketing_campaign_content_guard()
  set search_path = public, pg_temp;
alter function public.prevent_approval_event_mutation()
  set search_path = public, pg_temp;
alter function public.decide_marketing_approval(uuid, text, text, text, text)
  set search_path = public, pg_temp;
alter function public.claim_approved_marketing_execution(uuid, text, integer, text)
  set search_path = public, pg_temp;

commit;
