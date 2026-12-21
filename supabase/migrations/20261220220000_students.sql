-- Phase 06: student records for the admin area.
-- Only adds objects, plus one new record for each existing student account.

begin;

create type public.student_status as enum ('active', 'inactive', 'pending');
create type public.class_mode as enum ('online', 'physical');

create sequence private.student_number_seq;

-- "GI-000001". Never reused, so numbers may have gaps.
create function private.next_student_number()
returns text
language sql
volatile
set search_path = ''
as $$
  select 'GI-' || case when n < 1000000 then lpad(n::text, 6, '0') else n::text end
  from nextval('private.student_number_seq') as n;
$$;

-- Name, email and phone stay in profiles.
create table public.students (
  id uuid primary key references public.profiles (id) on delete cascade,
  student_number text not null unique default private.next_student_number(),
  status public.student_status not null default 'pending',
  date_of_birth date check (date_of_birth >= '1900-01-01'),
  gender text check (gender in ('female', 'male', 'other')),
  address text check (char_length(address) <= 300),
  enrollment_date date check (enrollment_date >= '1900-01-01'),
  learning_mode public.class_mode,
  emergency_contact_name text check (char_length(emergency_contact_name) <= 100),
  emergency_contact_phone text check (emergency_contact_phone ~ '^\+[1-9][0-9]{7,14}$'),
  notes text check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index students_status_idx on public.students (status);

comment on table public.students is
  'Contains internal notes, so students must not read it. Use the admin functions.';

create trigger students_set_updated_at
  before update on public.students
  for each row execute function private.set_updated_at();

-- No policies and no privileges: the API reaches this table only through the
-- functions below, which check the caller's role.
alter table public.students enable row level security;
revoke all on public.students from public, anon, authenticated, service_role;

-- Whoever becomes a student gets a record, whether registered, invited or
-- appointed in the SQL Editor.
create function private.add_student_record()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.students (id)
  select p.id from public.profiles p
  where p.id = new.user_id
    and not exists (select 1 from public.students s where s.id = p.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger user_roles_add_student_record
  after insert on public.user_roles
  for each row
  when (new.role = 'student')
  execute function private.add_student_record();

-- Accounts from before this migration, numbered in order of registration.
insert into public.students (id)
select p.id
from public.profiles p
join auth.users u on u.id = p.id
where exists (
  select 1 from public.user_roles r where r.user_id = p.id and r.role = 'student'
)
order by u.created_at, p.id;

-- Students as the admin area sees them. Staff also register as students first,
-- so anyone with another role is left out, as on the dashboard.
create view private.student_accounts as
select
  s.*,
  p.full_name,
  p.email,
  p.phone,
  u.created_at as registered_at,
  u.last_sign_in_at,
  u.email_confirmed_at is not null as email_verified
from public.students s
join public.profiles p on p.id = s.id
join auth.users u on u.id = s.id
where exists (
  select 1 from public.user_roles r where r.user_id = s.id and r.role = 'student'
)
and not exists (
  select 1 from public.user_roles r where r.user_id = s.id and r.role <> 'student'
);

create function private.require_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.user_roles
    where user_id = (select auth.uid()) and role in ('admin', 'super_admin')
  ) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
end;
$$;

create function private.student_to_json(s private.student_accounts)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', s.id,
    'studentNumber', s.student_number,
    'status', s.status,
    'fullName', s.full_name,
    'email', s.email,
    'phone', s.phone,
    'registeredAt', s.registered_at,
    'lastLoginAt', s.last_sign_in_at,
    'emailVerified', s.email_verified,
    'dateOfBirth', s.date_of_birth,
    'gender', s.gender,
    'address', s.address,
    'enrollmentDate', s.enrollment_date,
    'learningMode', s.learning_mode,
    'emergencyContactName', s.emergency_contact_name,
    'emergencyContactPhone', s.emergency_contact_phone,
    'notes', s.notes,
    'updatedAt', s.updated_at
  );
$$;

-- Shared by the list and the export, so both always find the same students.
create function private.find_students(
  search text,
  with_status public.student_status,
  registered_from date,
  registered_to date,
  time_zone text
)
returns setof private.student_accounts
language sql
stable
set search_path = ''
as $$
  with term as (
    select
      lower(btrim(coalesce(search, ''))) as needle,
      -- Only for something that looks like a phone number. Without leading zeros,
      -- "077 123" also finds "+9477123...".
      case when search ~ '^[0-9 +()./-]+$' then
        nullif(ltrim(regexp_replace(search, '[^0-9]', '', 'g'), '0'), '')
      end as digits
  )
  select s.*
  from private.student_accounts s, term
  where (with_status is null or s.status = with_status)
    and (
      registered_from is null
      or (s.registered_at at time zone time_zone)::date >= registered_from
    )
    and (
      registered_to is null
      or (s.registered_at at time zone time_zone)::date <= registered_to
    )
    -- position() instead of LIKE, so that % and _ have no special meaning.
    and (
      position(term.needle in lower(s.full_name)) > 0
      or position(term.needle in lower(s.email)) > 0
      or position(term.needle in lower(s.student_number)) > 0
      or position(term.digits in s.phone) > 0
    );
$$;

-- One page of students, with the number of matches and the overall counts.
create function public.list_students(
  time_zone text,
  search text default null,
  with_status public.student_status default null,
  registered_from date default null,
  registered_to date default null,
  sort_by text default 'registered',
  descending boolean default true,
  page_number integer default 1,
  page_size integer default 10
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  matches integer;
  -- Limits protect the database from absurd requests.
  page_length integer := least(greatest(page_size, 1), 100);
  shown_page integer;
  items jsonb;
begin
  perform private.require_admin();

  select count(*) into matches
  from private.find_students(search, with_status, registered_from, registered_to, time_zone);

  -- After a deletion, the requested page may no longer exist.
  shown_page := least(
    greatest(page_number, 1),
    greatest(ceil(matches::numeric / page_length)::integer, 1)
  );

  select coalesce(
    jsonb_agg(private.student_to_json(ranked.student) - 'notes' order by ranked.place), '[]'
  )
  into items
  from (
    select keyed.student, row_number() over (
      order by
        case when descending then keyed.sort_key end desc,
        case when not descending then keyed.sort_key end,
        (keyed.student).student_number
    ) as place
    from (
      select
        f as student,
        case sort_by
          when 'name' then lower(f.full_name)
          when 'email' then f.email
          when 'number' then f.student_number
          when 'status' then f.status::text
          else to_char(f.registered_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS.US')
        end as sort_key
      from private.find_students(
        search, with_status, registered_from, registered_to, time_zone
      ) as f
    ) keyed
  ) ranked
  where ranked.place > (shown_page - 1)::bigint * page_length
    and ranked.place <= shown_page::bigint * page_length;

  return (
    select jsonb_build_object(
      'items', items,
      'matches', matches,
      'page', shown_page,
      'total', count(*),
      'active', count(*) filter (where s.status = 'active'),
      'inactive', count(*) filter (where s.status = 'inactive'),
      'pending', count(*) filter (where s.status = 'pending')
    )
    from private.student_accounts s
  );
end;
$$;

-- Everyone the filters match, by student number. Without the internal notes.
create function public.export_students(
  time_zone text,
  search text default null,
  with_status public.student_status default null,
  registered_from date default null,
  registered_to date default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return (
    select coalesce(
      jsonb_agg(private.student_to_json(f) - 'notes' order by f.student_number), '[]'
    )
    from private.find_students(
      search, with_status, registered_from, registered_to, time_zone
    ) as f
  );
end;
$$;

-- Null if there is no such student, for example because it is a staff account.
create function public.get_student(student_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return (
    select private.student_to_json(s) from private.student_accounts s where s.id = student_id
  );
end;
$$;

-- Replaces all editable details; missing ones are cleared. Other keys, such as a
-- role, an email or a student number, are ignored. Returns whether it was found.
create function public.save_student(student_id uuid, details jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  if not exists (select 1 from private.student_accounts s where s.id = student_id) then
    return false;
  end if;

  update public.profiles
  set
    full_name = btrim(details ->> 'fullName'),
    phone = nullif(details ->> 'phone', '')
  where id = student_id;

  update public.students
  set
    status = (details ->> 'status')::public.student_status,
    date_of_birth = nullif(details ->> 'dateOfBirth', '')::date,
    gender = nullif(details ->> 'gender', ''),
    address = nullif(btrim(details ->> 'address'), ''),
    enrollment_date = nullif(details ->> 'enrollmentDate', '')::date,
    learning_mode = nullif(details ->> 'learningMode', '')::public.class_mode,
    emergency_contact_name = nullif(btrim(details ->> 'emergencyContactName'), ''),
    emergency_contact_phone = nullif(details ->> 'emergencyContactPhone', ''),
    notes = nullif(btrim(details ->> 'notes'), '')
  where id = student_id;
  return true;
end;
$$;

-- Changes nothing else: the account and all records stay.
create function public.set_student_status(
  student_id uuid,
  new_status public.student_status
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  update public.students s
  set status = new_status
  where s.id = student_id
    and exists (select 1 from private.student_accounts a where a.id = student_id);
  return found;
end;
$$;

-- Lets admins avoid duplicates. Also finds staff and unverified accounts.
create function public.is_email_registered(address text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return exists (select 1 from auth.users u where lower(u.email) = lower(btrim(address)));
end;
$$;

revoke all on all functions in schema private from public, anon, authenticated;
revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all sequences in schema private from public, anon, authenticated;

revoke all on function
  public.list_students(
    text, text, public.student_status, date, date, text, boolean, integer, integer
  ),
  public.export_students(text, text, public.student_status, date, date),
  public.get_student(uuid),
  public.save_student(uuid, jsonb),
  public.set_student_status(uuid, public.student_status),
  public.is_email_registered(text)
from public, anon, authenticated;

grant execute on function
  public.list_students(
    text, text, public.student_status, date, date, text, boolean, integer, integer
  ),
  public.export_students(text, text, public.student_status, date, date),
  public.get_student(uuid),
  public.save_student(uuid, jsonb),
  public.set_student_status(uuid, public.student_status),
  public.is_email_registered(text)
to authenticated;

commit;
