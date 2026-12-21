-- Simplification: the CRM keeps only students and admins, German levels, progress
-- and bank slip payments.
--
-- DESTRUCTIVE. Take a backup first (Database > Backups, or pg_dump). This migration:
--   * copies each student's current level from their enrollments, then
--   * DROPS courses, course levels, enrollments, classes, batches, timetables,
--     exams, registrations, results, grade rules and attendance, with their data,
--   * removes the teacher role from every account (the accounts themselves stay),
--   * turns super_admin into admin and refuses to run with more than two admins,
--   * turns every 'pending' student into 'active',
--   * drops the column students.learning_mode.
-- Accounts, profiles, student records and the levels A1 to C2 stay. It runs as one
-- transaction: if anything fails, nothing changes.

begin;

-- 1. Refuse before changing anything ---------------------------------------------

do $$
declare
  admins integer;
begin
  select count(distinct user_id) into admins
  from public.user_roles
  where role::text in ('admin', 'super_admin');
  if admins > 2 then
    raise exception
      'There are % admin accounts, but at most two are allowed. Take the admin or super_admin role away from the others first (see supabase/README.md), then run this migration again.',
      admins;
  end if;
end;
$$;

-- 2. Current level and progress, copied from the enrollments ------------------------

alter table public.students
  add column level_id uuid references public.levels (id) on delete restrict,
  add column progress integer not null default 0 check (progress between 0 and 100),
  add column progress_note text check (char_length(progress_note) <= 500),
  add column progress_updated_at timestamptz,
  add column progress_updated_by uuid references public.profiles (id) on delete set null;

create index students_level_idx on public.students (level_id);

comment on column public.students.progress is
  'Percent of the current level, set by admins only.';

-- The latest open enrollment, otherwise the latest completed one. Cancelled ones
-- say nothing about a level.
update public.students s
set level_id = chosen.level_id
from (
  select distinct on (e.student_id) e.student_id, e.level_id
  from public.enrollments e
  where e.status <> 'cancelled'
  order by
    e.student_id,
    e.status in ('pending', 'active') desc,
    e.enrollment_date desc,
    e.created_at desc
) chosen
where chosen.student_id = s.id;

-- 3. Drop the removed modules -------------------------------------------------------

drop view if exists
  private.attendance_record_details,
  private.exam_registration_details,
  private.batch_member_details,
  private.teacher_accounts,
  private.enrollment_details,
  private.student_accounts
cascade;

-- Every function of the removed modules and every function this migration replaces,
-- whatever its arguments.
do $$
declare
  fn regprocedure;
begin
  for fn in
    select p.oid::regprocedure
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where (n.nspname = 'public' and p.proname = any (array[
        'get_admin_dashboard', 'list_students', 'export_students', 'get_student',
        'save_student', 'set_student_status', 'is_email_registered',
        'list_courses', 'get_course', 'list_course_categories', 'save_course',
        'set_course_status', 'list_levels', 'save_level', 'set_level_status',
        'list_enrollment_options', 'list_enrollments', 'save_enrollment',
        'list_classes', 'get_class', 'save_class', 'set_class_status', 'delete_class',
        'list_class_options', 'list_batches', 'get_batch', 'save_batch', 'delete_batch',
        'list_teachers', 'save_batch_teachers', 'save_batch_sessions',
        'list_batch_students', 'find_batch_candidates', 'add_batch_students',
        'remove_batch_student', 'list_student_batches',
        'list_exams', 'get_exam', 'list_exam_options', 'save_exam', 'set_exam_active',
        'delete_exam', 'list_exam_registrations', 'find_exam_candidates',
        'register_exam_students', 'register_exam_batch', 'cancel_exam_registration',
        'list_exam_marks', 'save_exam_marks', 'list_exam_results', 'get_exam_result',
        'list_student_results', 'set_results_published', 'get_exam_report',
        'list_grade_rules', 'save_grade_rules', 'get_my_exams',
        'list_attendance_sessions', 'list_attendance_batches', 'get_attendance_session',
        'save_attendance_session', 'set_attendance_session_status',
        'delete_attendance_session', 'save_attendance', 'get_attendance_report',
        'get_student_attendance', 'get_my_attendance',
        'get_my_profile', 'save_my_profile', 'get_my_courses', 'get_my_progress'
      ]))
      or (n.nspname = 'private' and p.proname = any (array[
        'student_to_json', 'find_students', 'require_admin', 'enrollment_to_json',
        'course_to_json', 'refuse', 'lock_batches', 'verify_batch',
        'require_open_course', 'subject_to_json', 'class_to_json', 'batch_to_json',
        'record_result_event', 'grade_for', 'exam_to_json', 'registration_to_json',
        'exam_batch_of', 'is_eligible_for_exam', 'lock_exam', 'require_open_exam',
        'register_for_exam', 'find_exam_results', 'attendance_today', 'is_admin',
        'taught_batches', 'require_attendance_staff', 'may_take_attendance',
        'attendance_rate', 'was_in_session', 'session_student_ids',
        'lock_attendance_batch', 'require_free_slot', 'attendance_session_to_json',
        'attendance_figures', 'student_attendance_to_json', 'my_student_id',
        'my_results_summary', 'my_attendance_summary', 'my_level_path',
        'my_batch_to_json'
      ]))
  loop
    -- Cascade only removes the triggers that call these functions.
    execute format('drop function %s cascade', fn);
  end loop;
end;
$$;

drop table if exists
  public.attendance_records,
  public.attendance_sessions,
  public.exam_result_events,
  public.exam_results,
  public.exam_registrations,
  public.exams,
  public.grade_rules,
  public.batch_sessions,
  public.batch_students,
  public.batch_teachers,
  public.batches,
  public.classes,
  public.enrollments,
  public.course_levels,
  public.courses;

alter table public.students drop column learning_mode;

drop type if exists
  public.attendance_status,
  public.attendance_session_status,
  public.exam_registration_status,
  public.exam_status,
  public.exam_type,
  public.batch_status,
  public.enrollment_status,
  public.course_mode,
  public.class_mode;

-- 4. Two roles: admin and student ---------------------------------------------------

-- Teachers keep their accounts. Those who registered also keep the student role.
delete from public.user_roles where role::text = 'teacher';
-- super_admin had the same rights as admin.
update public.user_roles r
set role = 'admin'
where r.role::text = 'super_admin'
  and not exists (
    select 1 from public.user_roles a where a.user_id = r.user_id and a.role::text = 'admin'
  );
delete from public.user_roles where role::text = 'super_admin';

-- An enum value cannot be removed, so the type is replaced. The trigger below
-- depends on the column and comes back afterwards.
drop trigger user_roles_add_student_record on public.user_roles;
create type public.user_role_new as enum ('admin', 'student');
alter table public.user_roles
  alter column role type public.user_role_new using role::text::public.user_role_new;
drop type public.user_role;
alter type public.user_role_new rename to user_role;

create trigger user_roles_add_student_record
  after insert on public.user_roles
  for each row
  when (new.role = 'student')
  execute function private.add_student_record();

-- At most two admins. Assigning a third fails.
create function private.limit_admins()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- One assignment at a time, so that two cannot slip through together.
  lock table public.user_roles in share row exclusive mode;
  if (
    select count(distinct r.user_id)
    from public.user_roles r
    where r.role = 'admin' and r.user_id <> new.user_id
  ) >= 2 then
    raise exception 'There can be at most two admin accounts.' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger user_roles_limit_admins
  before insert or update of role on public.user_roles
  for each row
  when (new.role = 'admin')
  execute function private.limit_admins();

-- 5. Two statuses: active and inactive ----------------------------------------------

update public.students set status = 'active' where status::text = 'pending';
alter table public.students alter column status drop default;
create type public.student_status_new as enum ('active', 'inactive');
alter table public.students
  alter column status type public.student_status_new
  using status::text::public.student_status_new;
drop type public.student_status;
alter type public.student_status_new rename to student_status;
-- New registrations can use their dashboard at once.
alter table public.students alter column status set default 'active';

-- Students change their name and phone through save_my_profile, which checks
-- their status, instead of writing to the table.
revoke update on public.profiles from authenticated;
drop policy "Users can update their own profile" on public.profiles;

-- 6. Registration saves the chosen level --------------------------------------------

-- raw_user_meta_data is chosen by the person signing up. It may fill in profile
-- fields and an active level, but the role is always 'student'.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  given_name text := btrim(left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 100));
  given_phone text := new.raw_user_meta_data ->> 'phone';
  given_level text := upper(btrim(coalesce(new.raw_user_meta_data ->> 'level', '')));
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

  -- Its trigger creates the student record.
  insert into public.user_roles (user_id, role)
  values (new.id, 'student');

  -- An unknown or inactive level is ignored; admins can set one later.
  update public.students s
  set level_id = l.id
  from public.levels l
  where s.id = new.id and l.code = given_level and l.status = 'active';

  return new;
end;
$$;

-- 7. Shared helpers ------------------------------------------------------------------

-- Students as the system sees them: accounts whose only role is student. Admins
-- also registered as students, so they are left out.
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

-- Raised to refuse a change with a message key, which the function catches and
-- returns as {"problem": key}. Nothing is saved.
create function private.refuse(problem text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  raise exception '%', problem using errcode = 'NB001';
end;
$$;

create function private.institute_today()
returns date
language sql
stable
set search_path = ''
as $$
  -- Must match INSTITUTE_TIME_ZONE in src/config/institute.ts.
  select (now() at time zone 'Asia/Colombo')::date;
$$;

create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles r
    where r.user_id = (select auth.uid()) and r.role = 'admin'
  );
$$;

create function private.require_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
end;
$$;

-- The caller, if they are an active student. Everyone else is refused, also
-- deactivated students.
create function private.my_student_id()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid;
begin
  select a.id into me
  from private.student_accounts a
  where a.id = (select auth.uid()) and a.status = 'active';
  if me is null then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  return me;
end;
$$;

create function private.level_to_json(level_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', l.id, 'code', l.code, 'name', l.name, 'description', l.description
  )
  from public.levels l
  where l.id = level_id;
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
    'emergencyContactName', s.emergency_contact_name,
    'emergencyContactPhone', s.emergency_contact_phone,
    'notes', s.notes,
    'updatedAt', s.updated_at,
    'level', private.level_to_json(s.level_id),
    'progress', s.progress,
    'progressNote', s.progress_note,
    'progressUpdatedAt', s.progress_updated_at,
    'progressUpdatedBy', (
      select p.full_name from public.profiles p where p.id = s.progress_updated_by
    )
  );
$$;

-- 8. Payments -----------------------------------------------------------------------

create type public.payment_status as enum ('pending', 'confirmed', 'rejected');

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0 and amount <= 100000000),
  currency text not null default 'LKR' check (currency ~ '^[A-Z]{3}$'),
  note text check (char_length(note) <= 500),
  -- Object name in the private bucket "payment-slips": "<student id>/<file>".
  slip_path text not null unique,
  slip_name text not null check (char_length(slip_name) between 1 and 200),
  slip_type text,
  slip_size bigint,
  status public.payment_status not null default 'pending',
  rejection_reason text check (char_length(btrim(rejection_reason)) between 1 and 500),
  -- A corrected slip names the rejected payment it replaces.
  replaces_payment_id uuid unique references public.payments (id) on delete set null,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payments_reason_check check ((status = 'rejected') = (rejection_reason is not null)),
  constraint payments_review_check check ((status = 'pending') = (reviewed_at is null))
);

create index payments_student_idx on public.payments (student_id, submitted_at desc);
create index payments_status_idx on public.payments (status, submitted_at desc);

-- Every status a payment had, who set it and when. Written only by the trigger.
create table public.payment_events (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments (id) on delete cascade,
  status public.payment_status not null,
  rejection_reason text,
  actor_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index payment_events_payment_idx on public.payment_events (payment_id, created_at);

create trigger payments_set_updated_at
  before update on public.payments
  for each row execute function private.set_updated_at();

create function private.record_payment_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status
    or new.rejection_reason is distinct from old.rejection_reason then
    insert into public.payment_events (payment_id, status, rejection_reason, actor_id)
    values (new.id, new.status, new.rejection_reason, (select auth.uid()));
  end if;
  return new;
end;
$$;

create trigger payments_record_event
  after insert or update on public.payments
  for each row execute function private.record_payment_event();

-- Like students: no API access, only the functions below.
alter table public.payments enable row level security;
alter table public.payment_events enable row level security;
revoke all on public.payments, public.payment_events
  from public, anon, authenticated, service_role;

create function private.payment_to_json(p public.payments)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'amount', p.amount,
    'currency', p.currency,
    'note', p.note,
    'slipName', p.slip_name,
    'slipType', p.slip_type,
    'slipSize', p.slip_size,
    'status', p.status,
    'rejectionReason', p.rejection_reason,
    'submittedAt', p.submitted_at,
    'reviewedAt', p.reviewed_at,
    'reviewedBy', (select r.full_name from public.profiles r where r.id = p.reviewed_by),
    'replacesPaymentId', p.replaces_payment_id,
    'replacedBy', (select n.id from public.payments n where n.replaces_payment_id = p.id)
  );
$$;

-- 9. Bank slips in private storage ----------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-slips', 'payment-slips', false, 5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- The caller's own status, or null for anyone who is not a student. The app uses it
-- to lock out deactivated students, and the storage rules below use it too.
create function public.get_my_student_status()
returns public.student_status
language sql
stable
security definer
set search_path = ''
as $$
  select a.status from private.student_accounts a where a.id = (select auth.uid());
$$;

-- Active students upload into their own folder. Nobody can overwrite or delete a
-- slip: there are no update or delete policies.
create policy "Active students upload their own slips"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'payment-slips'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.get_my_student_status() = 'active'
  );

-- Students read their own slips, admins all of them.
create policy "Students read their own slips, admins all"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'payment-slips'
    and (
      (
        (storage.foldername(name))[1] = (select auth.uid())::text
        and public.get_my_student_status() = 'active'
      )
      or exists (
        select 1 from public.user_roles r
        where r.user_id = (select auth.uid()) and r.role = 'admin'
      )
    )
  );

-- 10. Public functions ---------------------------------------------------------------

-- For the registration form, so it is open to anyone.
create function public.list_levels()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object('id', l.id, 'code', l.code, 'name', l.name, 'description', l.description)
      order by l.display_order, l.code
    ),
    '[]'
  )
  from public.levels l
  where l.status = 'active';
$$;

-- For the admin dashboard.
create function public.get_admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return jsonb_build_object(
    'students', (
      select jsonb_build_object(
        'total', count(*),
        'active', count(*) filter (where a.status = 'active'),
        'inactive', count(*) filter (where a.status = 'inactive'),
        'withoutLevel', count(*) filter (where a.level_id is null)
      )
      from private.student_accounts a
    ),
    'payments', (
      select jsonb_build_object(
        'pending', count(*) filter (where p.status = 'pending'),
        'confirmed', count(*) filter (where p.status = 'confirmed'),
        'rejected', count(*) filter (where p.status = 'rejected')
      )
      from public.payments p
      join private.student_accounts a on a.id = p.student_id
    ),
    'levels', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'code', l.code,
            'name', l.name,
            'students', (select count(*) from private.student_accounts a where a.level_id = l.id)
          )
          order by l.display_order, l.code
        ),
        '[]'
      )
      from public.levels l
    )
  );
end;
$$;

-- Shared by the lists, so that a page and its count always find the same students.
create function private.find_students(
  search text,
  with_status public.student_status,
  with_level uuid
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
  select a.*
  from private.student_accounts a, term
  where (with_status is null or a.status = with_status)
    and (with_level is null or a.level_id = with_level)
    -- position() instead of LIKE, so that % and _ have no special meaning.
    and (
      position(term.needle in lower(a.full_name)) > 0
      or position(term.needle in lower(a.email)) > 0
      or position(term.needle in lower(a.student_number)) > 0
      or position(term.digits in a.phone) > 0
    );
$$;

-- One page of students, for the student and the progress lists.
create function public.list_students(
  search text default null,
  with_status public.student_status default null,
  with_level uuid default null,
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

  select count(*) into matches from private.find_students(search, with_status, with_level);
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
        case when descending then keyed.sort_key end desc nulls last,
        case when not descending then keyed.sort_key end nulls last,
        (keyed.student).student_number
    ) as place
    from (
      select
        f as student,
        case sort_by
          when 'name' then lower(f.full_name)
          when 'number' then f.student_number
          when 'status' then f.status::text
          when 'level' then lpad(l.display_order::text, 4, '0')
          when 'progress' then lpad(f.progress::text, 3, '0')
          else to_char(f.registered_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS.US')
        end as sort_key
      from private.find_students(search, with_status, with_level) as f
      left join public.levels l on l.id = f.level_id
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
      'active', count(*) filter (where a.status = 'active'),
      'inactive', count(*) filter (where a.status = 'inactive')
    )
    from private.student_accounts a
  );
end;
$$;

-- Null if there is no such student, for example because it is an admin account.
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
-- role, an email, a level or a student number, are ignored. Returns whether found.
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
    emergency_contact_name = nullif(btrim(details ->> 'emergencyContactName'), ''),
    emergency_contact_phone = nullif(details ->> 'emergencyContactPhone', ''),
    notes = nullif(btrim(details ->> 'notes'), '')
  where id = student_id;
  return true;
end;
$$;

-- Activates or deactivates. Changes nothing else.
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

-- Level and progress, by admins only. Returns {"saved": true} or {"problem": key}.
create function public.save_student_progress(
  student_id uuid,
  level_id uuid,
  progress integer,
  note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  if not exists (select 1 from private.student_accounts a where a.id = student_id) then
    perform private.refuse('notFound');
  end if;
  if level_id is null or not exists (select 1 from public.levels l where l.id = level_id) then
    perform private.refuse('levelNotFound');
  end if;
  if progress is null or progress not between 0 and 100 then
    perform private.refuse('invalidInput');
  end if;

  update public.students s
  set
    level_id = save_student_progress.level_id,
    progress = save_student_progress.progress,
    progress_note = nullif(btrim(note), ''),
    progress_updated_at = now(),
    progress_updated_by = (select auth.uid())
  where s.id = student_id;
  return jsonb_build_object('saved', true);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
  when check_violation then
    return jsonb_build_object('problem', 'invalidInput');
end;
$$;

-- Payments of students (not of admin accounts) that match the filters.
create function private.find_payments(
  search text,
  with_status public.payment_status,
  of_student uuid
)
returns setof public.payments
language sql
stable
set search_path = ''
as $$
  with term as (select lower(btrim(coalesce(search, ''))) as needle)
  select p.*
  from public.payments p
  join private.student_accounts a on a.id = p.student_id
  cross join term
  where (with_status is null or p.status = with_status)
    and (of_student is null or p.student_id = of_student)
    and (
      position(term.needle in lower(a.full_name)) > 0
      or position(term.needle in lower(a.email)) > 0
      or position(term.needle in lower(a.student_number)) > 0
    );
$$;

-- One page of payments, newest first, with the student of each.
create function public.list_payments(
  search text default null,
  with_status public.payment_status default null,
  of_student uuid default null,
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
  page_length integer := least(greatest(page_size, 1), 100);
  matches integer;
  shown_page integer;
begin
  perform private.require_admin();

  select count(*) into matches from private.find_payments(search, with_status, of_student);
  shown_page := least(
    greatest(page_number, 1),
    greatest(ceil(matches::numeric / page_length)::integer, 1)
  );

  return jsonb_build_object(
    'items', (
      select coalesce(jsonb_agg(paged.item order by paged.place), '[]')
      from (
        select
          row_number() over (order by f.submitted_at desc, f.id) as place,
          private.payment_to_json(f) || jsonb_build_object(
            'student', jsonb_build_object(
              'id', a.id, 'fullName', a.full_name, 'email', a.email,
              'studentNumber', a.student_number
            )
          ) as item
        from private.find_payments(search, with_status, of_student) as f
        join private.student_accounts a on a.id = f.student_id
        order by f.submitted_at desc, f.id
        offset (shown_page - 1)::bigint * page_length
        limit page_length
      ) paged
    ),
    'matches', matches,
    'page', shown_page,
    'pending', (select count(*) from private.find_payments(null, 'pending', null))
  );
end;
$$;

-- One payment with its slip, its student and its history. Null if not found.
create function public.get_payment(payment_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return (
    select private.payment_to_json(p) || jsonb_build_object(
      'slipPath', p.slip_path,
      'student', private.student_to_json(a) - 'notes',
      'history', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'status', e.status,
              'rejectionReason', e.rejection_reason,
              'at', e.created_at,
              'by', (select r.full_name from public.profiles r where r.id = e.actor_id)
            )
            order by e.created_at, e.id
          ),
          '[]'
        )
        from public.payment_events e
        where e.payment_id = p.id
      )
    )
    from public.payments p
    join private.student_accounts a on a.id = p.student_id
    where p.id = payment_id
  );
end;
$$;

-- Confirms or rejects; also changes an earlier decision. Records who did it and when.
-- Returns {"saved": true} or {"problem": key}.
create function public.review_payment(
  payment_id uuid,
  new_status public.payment_status,
  reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_status public.payment_status;
begin
  perform private.require_admin();
  select p.status into current_status
  from public.payments p
  join private.student_accounts a on a.id = p.student_id
  where p.id = payment_id
  for update of p;

  if current_status is null then
    perform private.refuse('notFound');
  end if;
  if new_status is null or new_status = 'pending' then
    perform private.refuse('invalidInput');
  end if;
  if new_status = current_status then
    perform private.refuse('alreadyReviewed');
  end if;
  if new_status = 'rejected' and coalesce(btrim(reason), '') = '' then
    perform private.refuse('reasonRequired');
  end if;

  update public.payments p
  set
    status = new_status,
    rejection_reason = case when new_status = 'rejected' then btrim(reason) end,
    reviewed_at = now(),
    reviewed_by = (select auth.uid())
  where p.id = payment_id;
  return jsonb_build_object('saved', true);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
  when check_violation then
    return jsonb_build_object('problem', 'invalidInput');
end;
$$;

-- The caller's own record, for the student area. Never the institute's notes.
create function public.get_my_profile()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := private.my_student_id();
begin
  return (
    select private.student_to_json(a) - 'notes' - 'lastLoginAt' - 'updatedAt'
    from private.student_accounts a
    where a.id = me
  );
end;
$$;

-- What students may change about themselves: name, phone, date of birth, gender,
-- address and emergency contact. Returns {"saved": true} or {"problem": key}.
create function public.save_my_profile(details jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.my_student_id();
  birth date;
begin
  if coalesce(jsonb_typeof(details), '') <> 'object' then
    perform private.refuse('invalidInput');
  end if;
  birth := nullif(details ->> 'dateOfBirth', '')::date;
  if birth > private.institute_today() then
    perform private.refuse('dateInFuture');
  end if;

  update public.profiles
  set
    full_name = btrim(details ->> 'fullName'),
    phone = nullif(details ->> 'phone', '')
  where id = me;

  update public.students
  set
    date_of_birth = birth,
    gender = nullif(details ->> 'gender', ''),
    address = nullif(btrim(details ->> 'address'), ''),
    emergency_contact_name = nullif(btrim(details ->> 'emergencyContactName'), ''),
    emergency_contact_phone = nullif(details ->> 'emergencyContactPhone', '')
  where id = me;

  return jsonb_build_object('saved', true);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
  when check_violation or not_null_violation or invalid_datetime_format
    or datetime_field_overflow or invalid_text_representation then
    return jsonb_build_object('problem', 'invalidInput');
end;
$$;

-- The caller's payments, newest first, with the path of each slip.
create function public.get_my_payments()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := private.my_student_id();
begin
  return (
    select coalesce(
      jsonb_agg(
        private.payment_to_json(p) - 'reviewedBy' || jsonb_build_object('slipPath', p.slip_path)
        order by p.submitted_at desc, p.id
      ),
      '[]'
    )
    from public.payments p
    where p.student_id = me
  );
end;
$$;

-- Records a slip the caller has uploaded into their own folder. A corrected slip
-- names the rejected payment it replaces. Returns {"id"} or {"problem": key}.
create function public.submit_payment(
  amount numeric,
  slip_path text,
  slip_name text,
  note text default null,
  replaces uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.my_student_id();
  slip record;
  saved_id uuid;
begin
  -- Only an uploaded object in the caller's own folder.
  select o.metadata ->> 'mimetype' as type, (o.metadata ->> 'size')::bigint as size
  into slip
  from storage.objects o
  where o.bucket_id = 'payment-slips'
    and o.name = slip_path
    and (storage.foldername(o.name))[1] = me::text;
  if not found then
    perform private.refuse('slipMissing');
  end if;
  if exists (select 1 from public.payments p where p.slip_path = submit_payment.slip_path) then
    perform private.refuse('slipMissing');
  end if;

  if replaces is not null then
    perform 1 from public.payments p
    where p.id = replaces and p.student_id = me
    for update;
    if not found then
      perform private.refuse('notFound');
    end if;
    if exists (
      select 1 from public.payments p
      where p.id = replaces and (p.status <> 'rejected' or exists (
        select 1 from public.payments n where n.replaces_payment_id = p.id
      ))
    ) then
      perform private.refuse('notReplaceable');
    end if;
  end if;

  insert into public.payments (
    student_id, amount, note, slip_path, slip_name, slip_type, slip_size,
    replaces_payment_id
  )
  values (
    me,
    round(amount, 2),
    nullif(btrim(note), ''),
    slip_path,
    btrim(slip_name),
    slip.type,
    slip.size,
    replaces
  )
  returning id into saved_id;
  return jsonb_build_object('id', saved_id);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
  when check_violation or not_null_violation then
    return jsonb_build_object('problem', 'invalidInput');
end;
$$;

-- 11. Privileges -------------------------------------------------------------------

revoke all on all functions in schema private from public, anon, authenticated;
revoke all on all tables in schema private from public, anon, authenticated;

revoke all on function
  public.get_my_student_status(),
  public.list_levels(),
  public.get_admin_overview(),
  public.list_students(text, public.student_status, uuid, text, boolean, integer, integer),
  public.get_student(uuid),
  public.save_student(uuid, jsonb),
  public.set_student_status(uuid, public.student_status),
  public.save_student_progress(uuid, uuid, integer, text),
  public.list_payments(text, public.payment_status, uuid, integer, integer),
  public.get_payment(uuid),
  public.review_payment(uuid, public.payment_status, text),
  public.get_my_profile(),
  public.save_my_profile(jsonb),
  public.get_my_payments(),
  public.submit_payment(numeric, text, text, text, uuid)
from public, anon, authenticated;

grant execute on function public.list_levels() to anon, authenticated;

grant execute on function
  public.get_my_student_status(),
  public.get_admin_overview(),
  public.list_students(text, public.student_status, uuid, text, boolean, integer, integer),
  public.get_student(uuid),
  public.save_student(uuid, jsonb),
  public.set_student_status(uuid, public.student_status),
  public.save_student_progress(uuid, uuid, integer, text),
  public.list_payments(text, public.payment_status, uuid, integer, integer),
  public.get_payment(uuid),
  public.review_payment(uuid, public.payment_status, text),
  public.get_my_profile(),
  public.save_my_profile(jsonb),
  public.get_my_payments(),
  public.submit_payment(numeric, text, text, text, uuid)
to authenticated;

commit;
