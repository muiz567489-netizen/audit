-- ============================================================================
-- Audit Recommendation Tracking System (ARTS)
-- Non-Destructive RBAC Migration Script (Admin / Auditor / Department User)
-- ============================================================================
-- Run this script in Supabase Dashboard -> SQL Editor.
-- It preserves all existing auth.users, departments, and recommendations.
-- ============================================================================

-- 1. Create profiles table for server-managed roles and department assignments
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text not null,
  role text not null default 'department_user'
    check (role in ('admin', 'auditor', 'department_user')),
  department_id uuid references public.departments(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Ensure updated_at helper exists and attach to profiles
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_profiles_updated on public.profiles;
create trigger on_profiles_updated
  before update on public.profiles
  for each row
  execute function public.handle_updated_at();

-- 2. Add department_response column to recommendations (non-destructive)
alter table public.recommendations
  add column if not exists department_response text;

-- 3. Security-definer helper functions for RLS (avoids recursive policy checks)
create or replace function public.get_my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid();
$$;

create or replace function public.get_my_department_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select department_id
  from public.profiles
  where id = auth.uid();
$$;

revoke all on function public.get_my_role() from public;
grant execute on function public.get_my_role() to authenticated;

revoke all on function public.get_my_department_id() from public;
grant execute on function public.get_my_department_id() to authenticated;

-- 4. Automatically create a safe default profile on every new signup
--    Ignores any client-supplied role in raw_user_meta_data.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role, department_id)
  values (
    new.id,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    coalesce(new.email, ''),
    'department_user',
    null
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- 5. Column-level protection triggers
-- 5a. Prevent non-admins from changing role, department_id, or email in profiles
create or replace function public.protect_profile_privileged_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Allow maintenance updates from SQL Editor / server context (no auth.uid())
  if auth.uid() is null then
    return new;
  end if;

  if public.get_my_role() is distinct from 'admin' then
    if new.role is distinct from old.role
       or new.department_id is distinct from old.department_id
       or new.email is distinct from old.email then
      raise exception 'Only administrators can modify user roles, department assignments, or email.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists on_protect_profile_fields on public.profiles;
create trigger on_protect_profile_fields
  before update on public.profiles
  for each row
  execute function public.protect_profile_privileged_fields();

-- 5b. Restrict department_user updates on recommendations to status and department_response only
create or replace function public.protect_recommendation_audit_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_role text;
begin
  -- Allow maintenance updates from SQL Editor / server context
  if auth.uid() is null then
    return new;
  end if;

  current_user_role := public.get_my_role();

  if current_user_role = 'department_user' then
    if new.reference_code is distinct from old.reference_code
       or new.title is distinct from old.title
       or new.description is distinct from old.description
       or new.priority is distinct from old.priority
       or new.department_id is distinct from old.department_id
       or new.assigned_person is distinct from old.assigned_person
       or new.due_date is distinct from old.due_date
       or new.notes is distinct from old.notes then
      raise exception 'Department users can only update implementation status and department response.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists on_protect_recommendation_fields on public.recommendations;
create trigger on_protect_recommendation_fields
  before update on public.recommendations
  for each row
  execute function public.protect_recommendation_audit_fields();

-- 6. Enable & tighten Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.departments enable row level security;
alter table public.recommendations enable row level security;

-- Drop earlier broad policies if they exist
drop policy if exists "Authenticated users full access on departments" on public.departments;
drop policy if exists "Authenticated users full access on recommendations" on public.recommendations;

-- Policies on public.profiles
drop policy if exists "Profiles select own or admin" on public.profiles;
create policy "Profiles select own or admin"
  on public.profiles
  for select
  to authenticated
  using (
    id = auth.uid()
    or public.get_my_role() = 'admin'
  );

drop policy if exists "Profiles update own or admin" on public.profiles;
create policy "Profiles update own or admin"
  on public.profiles
  for update
  to authenticated
  using (
    id = auth.uid()
    or public.get_my_role() = 'admin'
  )
  with check (
    id = auth.uid()
    or public.get_my_role() = 'admin'
  );

-- Policies on public.departments
drop policy if exists "Departments select by role" on public.departments;
create policy "Departments select by role"
  on public.departments
  for select
  to authenticated
  using (
    public.get_my_role() in ('admin', 'auditor')
    or (
      public.get_my_role() = 'department_user'
      and id = public.get_my_department_id()
    )
  );

drop policy if exists "Departments insert admin only" on public.departments;
create policy "Departments insert admin only"
  on public.departments
  for insert
  to authenticated
  with check (public.get_my_role() = 'admin');

drop policy if exists "Departments update admin only" on public.departments;
create policy "Departments update admin only"
  on public.departments
  for update
  to authenticated
  using (public.get_my_role() = 'admin')
  with check (public.get_my_role() = 'admin');

drop policy if exists "Departments delete admin only" on public.departments;
create policy "Departments delete admin only"
  on public.departments
  for delete
  to authenticated
  using (public.get_my_role() = 'admin');

-- Policies on public.recommendations
drop policy if exists "Recommendations select by role" on public.recommendations;
create policy "Recommendations select by role"
  on public.recommendations
  for select
  to authenticated
  using (
    public.get_my_role() in ('admin', 'auditor')
    or (
      public.get_my_role() = 'department_user'
      and department_id = public.get_my_department_id()
    )
  );

drop policy if exists "Recommendations insert admin or auditor" on public.recommendations;
create policy "Recommendations insert admin or auditor"
  on public.recommendations
  for insert
  to authenticated
  with check (public.get_my_role() in ('admin', 'auditor'));

drop policy if exists "Recommendations update by role" on public.recommendations;
create policy "Recommendations update by role"
  on public.recommendations
  for update
  to authenticated
  using (
    public.get_my_role() in ('admin', 'auditor')
    or (
      public.get_my_role() = 'department_user'
      and department_id = public.get_my_department_id()
    )
  )
  with check (
    public.get_my_role() in ('admin', 'auditor')
    or (
      public.get_my_role() = 'department_user'
      and department_id = public.get_my_department_id()
    )
  );

drop policy if exists "Recommendations delete admin only" on public.recommendations;
create policy "Recommendations delete admin only"
  on public.recommendations
  for delete
  to authenticated
  using (public.get_my_role() = 'admin');

-- 7. Backfill all existing auth.users safely into public.profiles
--    Existing users keep their passwords and receive safe default 'department_user' until promoted below.
insert into public.profiles (id, full_name, email, role, department_id)
select
  u.id,
  nullif(trim(coalesce(u.raw_user_meta_data ->> 'full_name', '')), ''),
  coalesce(u.email, ''),
  'department_user',
  null
from auth.users u
on conflict (id) do nothing;

-- ============================================================================
-- 8. PROMOTE YOUR EXISTING ADMIN ACCOUNT (REQUIRED MANUAL STEP)
-- ============================================================================
-- After running Sections 1-7 above, inspect your users in public.profiles:
--   select id, full_name, email, role, department_id from public.profiles;
--
-- Then uncomment and run the statement below with your actual Admin email:
--
-- update public.profiles
-- set role = 'admin'
-- where lower(email) = lower('REPLACE_WITH_YOUR_ADMIN_EMAIL');
-- ============================================================================
