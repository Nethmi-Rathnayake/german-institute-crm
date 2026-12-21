-- Phase 04: user profiles and roles, with Row Level Security.
-- Only creates new objects. It changes no existing table or row.

begin;

create type public.user_role as enum ('super_admin', 'admin', 'teacher', 'student');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 100),
  -- Copy of auth.users.email, kept up to date by a trigger.
  email text not null unique,
  -- International format: "+" and 8 to 15 digits.
  phone text check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  terms_accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.user_role not null,
  created_at timestamptz not null default now(),
  -- Also the index for looking up the roles of a user.
  unique (user_id, role)
);

-- For listing everyone with a certain role.
create index user_roles_role_idx on public.user_roles (role);

comment on table public.user_roles is
  'Read by the app to authorize users. Never writable by anon or authenticated.';

-- Trigger functions live outside the schemas that the API exposes.
create schema if not exists private;
revoke all on schema private from public;

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- raw_user_meta_data is chosen by the person signing up. It may fill in profile
-- fields, but the role is always 'student' and is never read from it.
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  given_name text := btrim(left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 100));
  given_phone text := new.raw_user_meta_data ->> 'phone';
begin
  insert into public.profiles (id, full_name, email, phone, terms_accepted_at)
  values (
    new.id,
    -- Users added in the dashboard have no name yet.
    coalesce(nullif(given_name, ''), left(split_part(new.email, '@', 1), 100)),
    new.email,
    case when given_phone ~ '^\+[1-9][0-9]{7,14}$' then given_phone end,
    case when new.raw_user_meta_data ->> 'terms_accepted' = 'true' then now() end
  );

  insert into public.user_roles (user_id, role)
  values (new.id, 'student');

  return new;
end;
$$;

create function private.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

revoke all on all functions in schema private from public;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function private.handle_user_email_change();

-- Privileges: start from nothing, because Supabase may grant all by default.
revoke all on public.profiles, public.user_roles from public, anon, authenticated;

grant select on public.profiles, public.user_roles to authenticated;
-- Only these two columns. Not id, email or the timestamps.
grant update (full_name, phone) on public.profiles to authenticated;
-- For trusted server-side administration only. The app does not use this key.
grant select, insert, update, delete on public.profiles, public.user_roles to service_role;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Read only. Without insert, update and delete policies or privileges, nobody
-- can change a role through the API, not even their own.
create policy "Users can read their own roles"
  on public.user_roles for select to authenticated
  using ((select auth.uid()) = user_id);

-- Accounts created before this migration also get a profile and the student role.
insert into public.profiles (id, full_name, email)
select
  id,
  coalesce(
    nullif(btrim(left(btrim(coalesce(raw_user_meta_data ->> 'full_name', '')), 100)), ''),
    left(split_part(email, '@', 1), 100)
  ),
  email
from auth.users
where email is not null and email <> ''
on conflict do nothing;

insert into public.user_roles (user_id, role)
select id, 'student' from public.profiles
on conflict do nothing;

commit;
