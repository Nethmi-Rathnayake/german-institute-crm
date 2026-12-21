-- Phase 10: attendance sessions and records.
-- Adds new objects only. It changes no existing table, function or row, so
-- supabase/rollbacks/20261224090000_attendance.sql removes it again completely.
--
-- Who takes part in a session: everyone who belonged to its batch on that day
-- (joined_on <= day <= left_on), plus anyone who already has a record there.
--
-- Attendance percentage, everywhere: (present + late) / (present + late + absent).
-- Records of cancelled sessions and excused records are left out. Students who were
-- not marked count nowhere.

begin;

create type public.attendance_session_status as enum (
  'scheduled', 'open', 'completed', 'cancelled'
);
create type public.attendance_status as enum ('present', 'absent', 'late', 'excused');

create table public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches (id) on delete restrict,
  session_date date not null check (session_date >= '1900-01-01'),
  -- In the local time of the institute.
  start_time time not null,
  end_time time not null,
  topic text check (char_length(btrim(topic)) between 1 and 200),
  notes text check (char_length(notes) <= 1000),
  status public.attendance_session_status not null default 'scheduled',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_time > start_time)
);

-- A cancelled session makes way for a new one at the same time. Overlaps are checked
-- by the functions below.
create unique index attendance_sessions_batch_start_key
  on public.attendance_sessions (batch_id, session_date, start_time)
  where status <> 'cancelled';
create index attendance_sessions_date_idx on public.attendance_sessions (session_date);
create index attendance_sessions_status_idx on public.attendance_sessions (status);
create index attendance_sessions_created_by_idx on public.attendance_sessions (created_by);

-- Records are never deleted, so a session that has any can only be cancelled.
create table public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.attendance_sessions (id) on delete restrict,
  student_id uuid not null references public.students (id) on delete cascade,
  attendance_status public.attendance_status not null,
  arrival_time time,
  remarks text check (char_length(remarks) <= 300),
  marked_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint attendance_records_session_student_key unique (session_id, student_id),
  check (arrival_time is null or attendance_status = 'late')
);

create index attendance_records_student_idx on public.attendance_records (student_id);
create index attendance_records_marked_by_idx on public.attendance_records (marked_by);

create trigger attendance_sessions_set_updated_at
  before update on public.attendance_sessions
  for each row execute function private.set_updated_at();
create trigger attendance_records_set_updated_at
  before update on public.attendance_records
  for each row execute function private.set_updated_at();

-- No policies and no privileges, as for exams: the API reaches these tables only
-- through the functions below, which check the caller's role and batch.
alter table public.attendance_sessions enable row level security;
alter table public.attendance_records enable row level security;
revoke all on public.attendance_sessions, public.attendance_records
  from public, anon, authenticated, service_role;

-- Must match INSTITUTE_TIME_ZONE in src/config/institute.ts.
create function private.attendance_today()
returns date
language sql
stable
set search_path = ''
as $$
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
    where r.user_id = (select auth.uid()) and r.role in ('admin', 'super_admin')
  );
$$;

-- Batches the caller teaches. Empty if the teacher role was taken away.
create function private.taught_batches()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select t.batch_id
  from public.batch_teachers t
  where t.teacher_id = (select auth.uid())
    and exists (
      select 1 from public.user_roles r
      where r.user_id = t.teacher_id and r.role = 'teacher'
    );
$$;

-- Admins see every batch, teachers their own. Everyone else is refused.
create function private.require_attendance_staff()
returns boolean
language plpgsql
stable
set search_path = ''
as $$
begin
  if private.is_admin() then
    return true;
  end if;
  if not exists (
    select 1 from public.user_roles r
    where r.user_id = (select auth.uid()) and r.role = 'teacher'
  ) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  return false;
end;
$$;

create function private.may_take_attendance(batch uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select private.is_admin() or batch in (select private.taught_batches());
$$;

-- (present + late) / (present + late + absent), or null without any of them.
create function private.attendance_rate(present bigint, late bigint, absent bigint)
returns numeric
language sql
immutable
set search_path = ''
as $$
  select round((present + late) * 100.0 / nullif(present + late + absent, 0), 2);
$$;

-- Whether the student belonged to the batch on the day of the session.
create function private.was_in_session(s public.attendance_sessions, candidate uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.batch_students m
    join private.student_accounts a on a.id = m.student_id
    where m.batch_id = s.batch_id and m.student_id = candidate
      and m.joined_on <= s.session_date
      and (m.left_on is null or s.session_date <= m.left_on)
  );
$$;

-- Everyone who takes part in the session: who belonged to the batch that day, and
-- whoever was marked. Staff are left out, as everywhere.
create function private.session_student_ids(s public.attendance_sessions)
returns setof uuid
language sql
stable
set search_path = ''
as $$
  select r.student_id
  from public.attendance_records r
  join private.student_accounts a on a.id = r.student_id
  where r.session_id = s.id
  union
  select m.student_id
  from public.batch_students m
  join private.student_accounts a on a.id = m.student_id
  where m.batch_id = s.batch_id
    and m.joined_on <= s.session_date
    and (m.left_on is null or s.session_date <= m.left_on);
$$;

-- Sessions of one batch are changed one after the other, so overlaps cannot slip in.
create function private.lock_attendance_batch(batch uuid)
returns void
language sql
volatile
set search_path = ''
as $$
  select pg_advisory_xact_lock(hashtext('public.attendance_sessions'), hashtext(batch::text));
$$;

create function private.require_free_slot(s public.attendance_sessions)
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.attendance_sessions o
    where o.batch_id = s.batch_id and o.session_date = s.session_date
      and o.id is distinct from s.id and o.status <> 'cancelled'
      and o.start_time < s.end_time and s.start_time < o.end_time
  ) then
    perform private.refuse('sessionOverlaps');
  end if;
end;
$$;

create function private.attendance_session_to_json(s public.attendance_sessions)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', s.id,
    'date', s.session_date,
    'startTime', to_char(s.start_time, 'HH24:MI'),
    'endTime', to_char(s.end_time, 'HH24:MI'),
    'topic', s.topic,
    'notes', s.notes,
    'status', s.status,
    'createdAt', s.created_at,
    'createdBy', (select p.full_name from public.profiles p where p.id = s.created_by),
    'batch', jsonb_build_object(
      'id', b.id, 'name', b.name, 'code', b.code, 'status', b.status,
      'startDate', b.start_date, 'endDate', b.end_date
    ),
    'teachers', coalesce(
      (
        select jsonb_agg(p.full_name order by lower(p.full_name), p.id)
        from public.batch_teachers t
        join public.profiles p on p.id = t.teacher_id
        where t.batch_id = b.id
      ),
      '[]'
    ),
    'hasRecords', n.recorded > 0,
    'present', n.present,
    'absent', n.absent,
    'late', n.late,
    'excused', n.excused,
    'rate', private.attendance_rate(n.present, n.late, n.absent),
    -- Everyone who belonged to the batch that day, or was marked.
    'expected', (select count(*) from private.session_student_ids(s))
  ) || private.subject_to_json(b.course_id, b.level_id)
  from public.batches b
  cross join lateral (
    select
      count(*) as recorded,
      count(*) filter (where r.attendance_status = 'present') as present,
      count(*) filter (where r.attendance_status = 'absent') as absent,
      count(*) filter (where r.attendance_status = 'late') as late,
      count(*) filter (where r.attendance_status = 'excused') as excused
    from public.attendance_records r
    join private.student_accounts a on a.id = r.student_id
    where r.session_id = s.id
  ) n
  where b.id = s.batch_id;
$$;

-- One page of sessions, with the figures of all that match. Admins see all
-- sessions, teachers those of their batches.
create function public.list_attendance_sessions(
  search text default null,
  for_batch uuid default null,
  for_course uuid default null,
  for_level uuid default null,
  with_status public.attendance_session_status default null,
  date_from date default null,
  date_to date default null,
  sort_by text default 'date',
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
  sees_all boolean := private.require_attendance_staff();
  needle text := lower(btrim(coalesce(search, '')));
  page_length integer := least(greatest(page_size, 1), 100);
  found_ids uuid[];
  figures jsonb;
  shown_page integer;
begin
  select
    coalesce(array_agg(x.id order by
      case when descending then x.text_key end desc,
      case when not descending then x.text_key end,
      case when descending then x.number_key end desc,
      case when not descending then x.number_key end,
      case when descending then x.session_date end desc,
      case when not descending then x.session_date end,
      case when descending then x.start_time end desc,
      case when not descending then x.start_time end,
      x.id
    ), '{}'),
    -- Cancelled sessions count in none of the figures.
    jsonb_build_object(
      'sessions', count(*) filter (where x.status <> 'cancelled'),
      'cancelled', count(*) filter (where x.status = 'cancelled'),
      'present', coalesce(sum(x.present) filter (where x.status <> 'cancelled'), 0),
      'absent', coalesce(sum(x.absent) filter (where x.status <> 'cancelled'), 0),
      'late', coalesce(sum(x.late) filter (where x.status <> 'cancelled'), 0),
      'excused', coalesce(sum(x.excused) filter (where x.status <> 'cancelled'), 0),
      'rate', private.attendance_rate(
        coalesce(sum(x.present) filter (where x.status <> 'cancelled'), 0)::bigint,
        coalesce(sum(x.late) filter (where x.status <> 'cancelled'), 0)::bigint,
        coalesce(sum(x.absent) filter (where x.status <> 'cancelled'), 0)::bigint
      )
    )
  into found_ids, figures
  from (
  select
    s.id, s.status,
    case sort_by
      when 'batch' then lower(b.name)
      when 'course' then lower(c.name)
    end as text_key,
    case sort_by
      when 'course' then l.display_order
      when 'status' then array_position(
        enum_range(null::public.attendance_session_status), s.status
      )
      when 'present' then n.present
      when 'absent' then n.absent
      when 'late' then n.late
    end as number_key,
    s.session_date, s.start_time, n.present, n.absent, n.late, n.excused
  from public.attendance_sessions s
  join public.batches b on b.id = s.batch_id
  join public.courses c on c.id = b.course_id
  join public.levels l on l.id = b.level_id
  cross join lateral (
    select
      count(*) filter (where r.attendance_status = 'present') as present,
      count(*) filter (where r.attendance_status = 'absent') as absent,
      count(*) filter (where r.attendance_status = 'late') as late,
      count(*) filter (where r.attendance_status = 'excused') as excused
    from public.attendance_records r
    join private.student_accounts a on a.id = r.student_id
    where r.session_id = s.id
  ) n
  where (sees_all or s.batch_id in (select private.taught_batches()))
    and (for_batch is null or s.batch_id = for_batch)
    and (for_course is null or b.course_id = for_course)
    and (for_level is null or b.level_id = for_level)
    and (with_status is null or s.status = with_status)
    and (date_from is null or s.session_date >= date_from)
    and (date_to is null or s.session_date <= date_to)
    and position(
      needle in lower(concat_ws(
        E'\n', s.topic, b.name, b.code, c.name, c.code, l.name, l.code
      ))
    ) > 0
  ) x;

  shown_page := least(
    greatest(page_number, 1),
    greatest(ceil(cardinality(found_ids)::numeric / page_length)::integer, 1)
  );

  return jsonb_build_object(
    'items', (
      select coalesce(
        jsonb_agg(private.attendance_session_to_json(s) order by f.place), '[]'
      )
      from unnest(found_ids) with ordinality as f (id, place)
      join public.attendance_sessions s on s.id = f.id
      where f.place > (shown_page - 1)::bigint * page_length
        and f.place <= shown_page::bigint * page_length
    ),
    'matches', cardinality(found_ids),
    'page', shown_page
  ) || figures;
end;
$$;

-- Batches to choose from: all for admins, their own for teachers. The latest first.
create function public.list_attendance_batches()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  sees_all boolean := private.require_attendance_staff();
begin
  return (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', b.id, 'name', b.name, 'code', b.code, 'status', b.status,
          'courseId', b.course_id, 'levelId', b.level_id,
          'startDate', b.start_date, 'endDate', b.end_date
        )
        order by b.start_date desc, b.code
      ),
      '[]'
    )
    from public.batches b
    where sees_all or b.id in (select private.taught_batches())
  );
end;
$$;

-- A session with everyone who takes part. Null if there is no such session, or if
-- the caller does not teach its batch.
create function public.get_attendance_session(session_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  s public.attendance_sessions;
begin
  perform private.require_attendance_staff();
  select * into s from public.attendance_sessions x where x.id = get_attendance_session.session_id;
  if not found or not private.may_take_attendance(s.batch_id) then
    return null;
  end if;

  return private.attendance_session_to_json(s) || jsonb_build_object(
    'canManage', private.is_admin(),
    'today', private.attendance_today(),
    'students', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', a.id,
            'name', a.full_name,
            'number', a.student_number,
            -- False for someone who was marked but has left the batch since.
            'isMember', private.was_in_session(s, a.id),
            'record', case when r.id is not null then jsonb_build_object(
              'status', r.attendance_status,
              'arrivalTime', to_char(r.arrival_time, 'HH24:MI'),
              'remarks', r.remarks,
              'markedBy', (select p.full_name from public.profiles p where p.id = r.marked_by),
              'updatedAt', r.updated_at
            ) end
          )
          order by lower(a.full_name), a.student_number
        ),
        '[]'
      )
      from private.session_student_ids(s) as taking_part (id)
      join private.student_accounts a on a.id = taking_part.id
      left join public.attendance_records r on r.session_id = s.id and r.student_id = a.id
    )
  );
end;
$$;

-- Creates a session, or changes the details of one. Returns {"id"}, or {"problem"}
-- and changes nothing. So do all functions below that change something.
create function public.save_attendance_session(session_id uuid, details jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved public.attendance_sessions;
  wanted public.attendance_sessions;
  b public.batches;
begin
  perform private.require_admin();

  wanted.batch_id := (details ->> 'batchId')::uuid;
  wanted.session_date := (details ->> 'date')::date;
  wanted.start_time := (details ->> 'startTime')::time;
  wanted.end_time := (details ->> 'endTime')::time;
  wanted.topic := nullif(btrim(details ->> 'topic'), '');
  wanted.notes := nullif(btrim(details ->> 'notes'), '');

  perform private.lock_attendance_batch(wanted.batch_id);
  if session_id is not null then
    select * into saved from public.attendance_sessions x
    where x.id = save_attendance_session.session_id for update;
    if not found then
      perform private.refuse('sessionNotFound');
    end if;
    perform private.lock_attendance_batch(saved.batch_id);
    if saved.status = 'cancelled' then
      perform private.refuse('sessionCancelled');
    end if;
    if (saved.batch_id, saved.session_date) is distinct from
      (wanted.batch_id, wanted.session_date)
      and exists (
        select 1 from public.attendance_records r where r.session_id = saved.id
      )
    then
      perform private.refuse('sessionHasRecords');
    end if;
  end if;

  select * into b from public.batches x where x.id = wanted.batch_id;
  if not found or (b.status = 'cancelled' and b.id is distinct from saved.batch_id) then
    perform private.refuse('batchUnavailable');
  end if;
  if wanted.session_date not between b.start_date and b.end_date then
    perform private.refuse('dateOutsideBatch');
  end if;

  wanted.id := saved.id;
  perform private.require_free_slot(wanted);

  if saved.id is not null then
    update public.attendance_sessions x
    set
      batch_id = wanted.batch_id,
      session_date = wanted.session_date,
      start_time = wanted.start_time,
      end_time = wanted.end_time,
      topic = wanted.topic,
      notes = wanted.notes
    where x.id = saved.id;
  else
    insert into public.attendance_sessions (
      batch_id, session_date, start_time, end_time, topic, notes, created_by
    )
    values (
      wanted.batch_id, wanted.session_date, wanted.start_time, wanted.end_time,
      wanted.topic, wanted.notes,
      (select p.id from public.profiles p where p.id = (select auth.uid()))
    )
    returning * into saved;
  end if;
  return jsonb_build_object('id', saved.id);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
  when unique_violation then
    return jsonb_build_object('problem', 'sessionOverlaps');
  when invalid_text_representation or check_violation or not_null_violation
    or invalid_datetime_format or datetime_field_overflow then
    return jsonb_build_object('problem', 'invalidInput');
end;
$$;

-- Admins may set any status. Teachers of the batch may open and complete a session.
create function public.set_attendance_session_status(
  session_id uuid,
  new_status public.attendance_session_status
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.attendance_sessions;
begin
  perform private.require_attendance_staff();
  select * into s from public.attendance_sessions x
  where x.id = set_attendance_session_status.session_id;
  if not found or not private.may_take_attendance(s.batch_id) then
    perform private.refuse('sessionNotFound');
  end if;
  perform private.lock_attendance_batch(s.batch_id);
  select * into s from public.attendance_sessions x where x.id = s.id for update;

  if not private.is_admin() and (
    s.status = 'cancelled' or new_status not in ('open', 'completed')
  ) then
    perform private.refuse('notAllowed');
  end if;
  if new_status in ('open', 'completed') and s.status = 'cancelled' then
    perform private.refuse('sessionCancelled');
  end if;
  if new_status in ('open', 'completed') and s.session_date > private.attendance_today() then
    perform private.refuse('sessionInFuture');
  end if;
  if s.status = 'cancelled' and new_status <> 'cancelled' then
    s.status := new_status;
    perform private.require_free_slot(s);
  end if;

  update public.attendance_sessions x set status = new_status where x.id = s.id;
  return jsonb_build_object('id', s.id);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
  when unique_violation then
    return jsonb_build_object('problem', 'sessionOverlaps');
end;
$$;

-- Only a session without records. Others can be cancelled.
create function public.delete_attendance_session(session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  delete from public.attendance_sessions x where x.id = delete_attendance_session.session_id;
  if not found then
    return jsonb_build_object('problem', 'sessionNotFound');
  end if;
  return jsonb_build_object('id', session_id);
exception
  when foreign_key_violation or restrict_violation then
    return jsonb_build_object('problem', 'sessionHasRecords');
end;
$$;

-- Saves all entries or none. Each is {"studentId", "status", "arrivalTime", "remarks"}.
-- A record can be changed but not removed, so the history stays complete.
create function public.save_attendance(session_id uuid, entries jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.attendance_sessions;
  entry record;
begin
  perform private.require_attendance_staff();
  select * into s from public.attendance_sessions x where x.id = save_attendance.session_id;
  if not found or not private.may_take_attendance(s.batch_id) then
    perform private.refuse('sessionNotFound');
  end if;
  perform private.lock_attendance_batch(s.batch_id);
  select * into s from public.attendance_sessions x where x.id = s.id for update;

  if s.status = 'cancelled' then
    perform private.refuse('sessionCancelled');
  end if;
  if s.session_date > private.attendance_today() then
    perform private.refuse('sessionInFuture');
  end if;
  if coalesce(jsonb_typeof(entries), '') <> 'array' or jsonb_array_length(entries) = 0 then
    perform private.refuse('invalidInput');
  end if;
  if (select count(distinct x ->> 'studentId') from jsonb_array_elements(entries) x)
    <> jsonb_array_length(entries)
  then
    perform private.refuse('duplicateStudent');
  end if;

  for entry in
    select
      (x ->> 'studentId')::uuid as student_id,
      (x ->> 'status')::public.attendance_status as status,
      nullif(x ->> 'arrivalTime', '')::time as arrival_time,
      nullif(btrim(x ->> 'remarks'), '') as remarks
    from jsonb_array_elements(entries) as x
  loop
    if not private.was_in_session(s, entry.student_id) and not exists (
      select 1 from public.attendance_records r
      where r.session_id = s.id and r.student_id = entry.student_id
    ) then
      perform private.refuse('studentNotInBatch');
    end if;
    if entry.arrival_time is not null and entry.status <> 'late' then
      perform private.refuse('arrivalOnlyLate');
    end if;

    insert into public.attendance_records as r (
      session_id, student_id, attendance_status, arrival_time, remarks, marked_by
    )
    values (
      s.id, entry.student_id, entry.status, entry.arrival_time, entry.remarks,
      (select p.id from public.profiles p where p.id = (select auth.uid()))
    )
    -- By name: "session_id" is also the parameter of this function.
    on conflict on constraint attendance_records_session_student_key do update
    set attendance_status = excluded.attendance_status,
      arrival_time = excluded.arrival_time,
      remarks = excluded.remarks,
      marked_by = excluded.marked_by
    where (r.attendance_status, r.arrival_time, r.remarks)
      is distinct from (excluded.attendance_status, excluded.arrival_time, excluded.remarks);
  end loop;

  if s.status = 'scheduled' then
    update public.attendance_sessions x set status = 'open' where x.id = s.id;
  end if;
  return jsonb_build_object('id', s.id);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
  when invalid_text_representation or check_violation or string_data_right_truncation
    or invalid_datetime_format or datetime_field_overflow then
    return jsonb_build_object('problem', 'invalidInput');
end;
$$;

-- Every record of a session that was not cancelled, with what reports group by.
-- Staff are left out, as everywhere.
create view private.attendance_record_details as
select
  r.id,
  r.session_id,
  r.student_id,
  r.attendance_status,
  r.arrival_time,
  r.remarks,
  s.session_date,
  s.start_time,
  s.end_time,
  s.topic,
  s.status as session_status,
  s.batch_id,
  b.name as batch_name,
  b.code as batch_code,
  b.course_id,
  c.name as course_name,
  c.code as course_code,
  b.level_id,
  l.name as level_name,
  l.code as level_code,
  l.display_order as level_order,
  a.full_name,
  a.student_number,
  a.email
from public.attendance_records r
join public.attendance_sessions s on s.id = r.session_id
join public.batches b on b.id = s.batch_id
join public.courses c on c.id = b.course_id
join public.levels l on l.id = b.level_id
join private.student_accounts a on a.id = r.student_id;

-- Present, absent, late and excused, and the rate, of the given records.
create function private.attendance_figures(statuses public.attendance_status[])
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'present', n.present, 'absent', n.absent, 'late', n.late, 'excused', n.excused,
    'rate', private.attendance_rate(n.present, n.late, n.absent)
  )
  from (
    select
      count(*) filter (where x = 'present') as present,
      count(*) filter (where x = 'absent') as absent,
      count(*) filter (where x = 'late') as late,
      count(*) filter (where x = 'excused') as excused
    from unnest(statuses) as x
  ) n;
$$;

-- One report: the rows grouped by day, month, batch, student, or course and level,
-- and the summary of all of them. Records of cancelled sessions count nowhere.
create function public.get_attendance_report(
  group_by text default 'days',
  for_course uuid default null,
  for_level uuid default null,
  for_batch uuid default null,
  date_from date default null,
  date_to date default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  if group_by not in ('days', 'months', 'batches', 'students', 'courses') then
    raise exception 'Unknown grouping' using errcode = '22023';
  end if;

  return (
    with shown as materialized (
      select d.*
      from private.attendance_record_details d
      where d.session_status <> 'cancelled'
        and (for_course is null or d.course_id = for_course)
        and (for_level is null or d.level_id = for_level)
        and (for_batch is null or d.batch_id = for_batch)
        and (date_from is null or d.session_date >= date_from)
        and (date_to is null or d.session_date <= date_to)
    ),
    keyed as (
      select
        case group_by
          when 'days' then d.session_date::text
          when 'months' then to_char(d.session_date, 'YYYY-MM')
          when 'batches' then d.batch_id::text
          when 'students' then d.student_id::text
          else d.course_id::text || ':' || d.level_id::text
        end as id,
        case group_by
          when 'days' then d.session_date::text
          when 'months' then to_char(d.session_date, 'YYYY-MM')
          when 'batches' then d.batch_name
          when 'students' then d.full_name
          else d.course_name
        end as name,
        case group_by
          when 'batches' then d.batch_code
          when 'students' then d.student_number
          when 'courses' then d.level_code
          else ''
        end as code,
        case group_by
          when 'courses' then lower(d.course_name) || to_char(d.level_order, 'FM000')
          when 'batches' then lower(d.batch_name)
          when 'students' then lower(d.full_name)
          else ''
        end as text_key,
        d.session_date,
        d.session_id,
        d.student_id,
        d.attendance_status
      from shown d
    ),
    grouped as (
      select
        k.id, k.name, k.code, min(k.text_key) as text_key, max(k.session_date) as latest,
        count(distinct k.session_id) as sessions,
        count(distinct k.student_id) as students,
        private.attendance_figures(array_agg(k.attendance_status)) as figures
      from keyed k
      group by k.id, k.name, k.code
    )
    select jsonb_build_object(
      'rows', coalesce(
        (
          select jsonb_agg(
            jsonb_build_object(
              'id', g.id, 'name', g.name, 'code', g.code,
              'sessions', g.sessions, 'students', g.students
            ) || g.figures
            order by
              case when group_by in ('days', 'months') then g.id end desc,
              g.text_key, g.code, g.id
          )
          from (select * from grouped order by
            case when group_by in ('days', 'months') then id end desc, text_key, code, id
            limit 1000) g
        ),
        '[]'
      ),
      'summary', (
        select jsonb_build_object(
          'records', count(*),
          'students', count(distinct d.student_id),
          'sessions', (
            select count(*)
            from public.attendance_sessions s
            join public.batches b on b.id = s.batch_id
            where s.status <> 'cancelled'
              and (for_course is null or b.course_id = for_course)
              and (for_level is null or b.level_id = for_level)
              and (for_batch is null or s.batch_id = for_batch)
              and (date_from is null or s.session_date >= date_from)
              and (date_to is null or s.session_date <= date_to)
          ),
          'cancelled', (
            select count(*)
            from public.attendance_sessions s
            join public.batches b on b.id = s.batch_id
            where s.status = 'cancelled'
              and (for_course is null or b.course_id = for_course)
              and (for_level is null or b.level_id = for_level)
              and (for_batch is null or s.batch_id = for_batch)
              and (date_from is null or s.session_date >= date_from)
              and (date_to is null or s.session_date <= date_to)
          )
        ) || private.attendance_figures(coalesce(array_agg(d.attendance_status), '{}'))
        from shown d
      )
    )
  );
end;
$$;

-- Every record of one student, the latest first, with the summary. Records of
-- cancelled sessions are listed, but count nowhere.
create function private.student_attendance_to_json(
  student uuid,
  for_course uuid,
  for_level uuid,
  for_batch uuid,
  date_from date,
  date_to date
)
returns jsonb
language sql
stable
set search_path = ''
as $$
  with shown as materialized (
    select d.*
    from private.attendance_record_details d
    where d.student_id = student
      and (for_course is null or d.course_id = for_course)
      and (for_level is null or d.level_id = for_level)
      and (for_batch is null or d.batch_id = for_batch)
      and (date_from is null or d.session_date >= date_from)
      and (date_to is null or d.session_date <= date_to)
  )
  select jsonb_build_object(
    'summary', (
      select jsonb_build_object('sessions', count(*))
        || private.attendance_figures(coalesce(array_agg(d.attendance_status), '{}'))
      from shown d
      where d.session_status <> 'cancelled'
    ),
    'records', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', d.id,
            'sessionId', d.session_id,
            'date', d.session_date,
            'startTime', to_char(d.start_time, 'HH24:MI'),
            'endTime', to_char(d.end_time, 'HH24:MI'),
            'topic', d.topic,
            'sessionStatus', d.session_status,
            'status', d.attendance_status,
            'arrivalTime', to_char(d.arrival_time, 'HH24:MI'),
            'remarks', d.remarks,
            'batch', jsonb_build_object('id', d.batch_id, 'name', d.batch_name, 'code', d.batch_code),
            'course', jsonb_build_object('id', d.course_id, 'name', d.course_name, 'code', d.course_code),
            'level', jsonb_build_object('id', d.level_id, 'name', d.level_name, 'code', d.level_code)
          )
          order by d.session_date desc, d.start_time desc, d.id
        )
        from shown d
      ),
      '[]'
    ),
    -- What the filters can choose from: everything this student has records in.
    'options', jsonb_build_object(
      'courses', coalesce((
        select jsonb_agg(distinct jsonb_build_object('id', d.course_id, 'name', d.course_name, 'code', d.course_code))
        from private.attendance_record_details d where d.student_id = student
      ), '[]'),
      'levels', coalesce((
        select jsonb_agg(distinct jsonb_build_object('id', d.level_id, 'name', d.level_name, 'code', d.level_code))
        from private.attendance_record_details d where d.student_id = student
      ), '[]'),
      'batches', coalesce((
        select jsonb_agg(distinct jsonb_build_object('id', d.batch_id, 'name', d.batch_name, 'code', d.batch_code))
        from private.attendance_record_details d where d.student_id = student
      ), '[]')
    )
  );
$$;

-- For admins: one student's attendance. Null if there is no such student.
create function public.get_student_attendance(
  student_id uuid,
  for_course uuid default null,
  for_level uuid default null,
  for_batch uuid default null,
  date_from date default null,
  date_to date default null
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
    select jsonb_build_object(
      'student', jsonb_build_object(
        'id', a.id, 'name', a.full_name, 'number', a.student_number, 'email', a.email
      )
    ) || private.student_attendance_to_json(
      a.id, for_course, for_level, for_batch, date_from, date_to
    )
    from private.student_accounts a
    where a.id = get_student_attendance.student_id
  );
end;
$$;

-- For the student portal: the caller's own attendance only.
create function public.get_my_attendance(
  for_course uuid default null,
  for_level uuid default null,
  for_batch uuid default null,
  date_from date default null,
  date_to date default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me private.student_accounts;
begin
  select * into me from private.student_accounts s where s.id = (select auth.uid());
  if not found then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'student', jsonb_build_object('name', me.full_name, 'number', me.student_number)
  ) || private.student_attendance_to_json(
    me.id, for_course, for_level, for_batch, date_from, date_to
  );
end;
$$;

revoke all on all functions in schema private from public, anon, authenticated;
revoke all on all tables in schema private from public, anon, authenticated;

revoke all on function
  public.list_attendance_sessions(text, uuid, uuid, uuid, public.attendance_session_status, date, date, text, boolean, integer, integer),
  public.list_attendance_batches(),
  public.get_attendance_session(uuid),
  public.save_attendance_session(uuid, jsonb),
  public.set_attendance_session_status(uuid, public.attendance_session_status),
  public.delete_attendance_session(uuid),
  public.save_attendance(uuid, jsonb),
  public.get_attendance_report(text, uuid, uuid, uuid, date, date),
  public.get_student_attendance(uuid, uuid, uuid, uuid, date, date),
  public.get_my_attendance(uuid, uuid, uuid, date, date)
from public, anon, authenticated;

grant execute on function
  public.list_attendance_sessions(text, uuid, uuid, uuid, public.attendance_session_status, date, date, text, boolean, integer, integer),
  public.list_attendance_batches(),
  public.get_attendance_session(uuid),
  public.save_attendance_session(uuid, jsonb),
  public.set_attendance_session_status(uuid, public.attendance_session_status),
  public.delete_attendance_session(uuid),
  public.save_attendance(uuid, jsonb),
  public.get_attendance_report(text, uuid, uuid, uuid, date, date),
  public.get_student_attendance(uuid, uuid, uuid, uuid, date, date),
  public.get_my_attendance(uuid, uuid, uuid, date, date)
to authenticated;

commit;
