-- One protected admin credential record for the appointment dashboard.
-- Apply this migration to the Supabase project before enabling the admin dashboard.
begin;
create table if not exists public.appointment_admin_credentials (
  id integer primary key check (id = 1),
  password_hash text not null,
  must_change_password boolean not null default true,
  recovery_code_hash text not null,
  updated_at timestamptz not null default now()
);
alter table public.appointment_admin_credentials enable row level security;
revoke all privileges on table public.appointment_admin_credentials from public, anon, authenticated;
grant select, insert, update on table public.appointment_admin_credentials to service_role;
commit;
