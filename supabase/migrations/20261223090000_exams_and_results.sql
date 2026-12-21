-- Phase 09: exams, registrations, marks, results and grades.
-- Adds new objects, and one unique constraint on "batches" that exams refer to. It also
-- replaces two functions, so that courses know about their exams and the dashboard shows
-- published results. It changes no existing row.

begin;

create type public.exam_type as enum (
  'written', 'oral', 'listening', 'reading', 'writing', 'mock', 'final'
);
create type public.exam_status as enum (
  'draft', 'scheduled', 'ongoing', 'completed', 'cancelled'
);
create type public.exam_registration_status as enum ('registered', 'cancelled');

-- The target of exams. The id alone is unique already, so this can never fail.
alter table public.batches
  add constraint batches_id_course_level_key unique (id, course_id, level_id);

create table public.exams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  code text not null
    constraint exams_code_key unique
    check (code = upper(code) and code ~ '^[A-Z0-9][A-Z0-9._/-]{1,19}$'),
  description text check (char_length(description) <= 1000),
  course_id uuid not null,
  level_id uuid not null,
  -- Who the exam is for: a batch, all batches of a class, or, without both, everyone
  -- in the course and level. A batch knows its own class.
  class_id uuid,
  batch_id uuid,
  exam_type public.exam_type not null,
  exam_date date not null check (exam_date >= '1900-01-01'),
  -- In the local time of the institute.
  start_time time not null,
  end_time time not null,
  duration_minutes integer not null,
  total_marks numeric(6, 2) not null check (total_marks > 0 and total_marks <= 1000),
  pass_marks numeric(6, 2) not null,
  status public.exam_status not null default 'draft',
  -- An inactive exam takes no registrations and is not announced to students.
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_time > start_time),
  check (
    duration_minutes >= 1
    and duration_minutes <= extract(epoch from end_time - start_time) / 60
  ),
  check (pass_marks > 0 and pass_marks <= total_marks),
  check (class_id is null or batch_id is null),
  -- The target of results.
  unique (id, total_marks),
  constraint exams_course_level_fkey foreign key (course_id, level_id)
    references public.course_levels (course_id, level_id) on delete restrict,
  -- A class or batch changes its course and level only while nobody is in it. The exam
  -- then follows.
  constraint exams_class_fkey foreign key (class_id, course_id, level_id)
    references public.classes (id, course_id, level_id)
    on delete restrict on update cascade,
  constraint exams_batch_fkey foreign key (batch_id, course_id, level_id)
    references public.batches (id, course_id, level_id)
    on delete restrict on update cascade
);

create index exams_course_level_idx on public.exams (course_id, level_id);
create index exams_class_idx on public.exams (class_id, course_id, level_id);
create index exams_batch_idx on public.exams (batch_id, course_id, level_id);
create index exams_status_date_idx on public.exams (status, exam_date);

-- Taking someone off an exam keeps the row, as "cancelled". Registering again reuses it,
-- so nobody can be registered twice.
create table public.exam_registrations (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams (id) on delete restrict,
  student_id uuid not null references public.students (id) on delete cascade,
  -- The batch at the time of the registration, for the reports.
  batch_id uuid references public.batches (id) on delete restrict,
  status public.exam_registration_status not null default 'registered',
  registered_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exam_registrations_exam_student_key unique (exam_id, student_id),
  unique (id, exam_id)
);

create index exam_registrations_student_idx on public.exam_registrations (student_id);
create index exam_registrations_batch_idx on public.exam_registrations (batch_id);

create table public.exam_results (
  -- One result per registration.
  registration_id uuid primary key,
  exam_id uuid not null,
  -- A copy that follows the exam, so that the check below can compare the two.
  total_marks numeric(6, 2) not null,
  obtained_marks numeric(6, 2),
  is_absent boolean not null default false,
  comments text check (char_length(comments) <= 500),
  -- Null while students must not see it.
  published_at timestamptz,
  -- Set when published, so that later grade rules do not change it. Null if absent.
  grade text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (obtained_marks >= 0 and obtained_marks <= total_marks),
  -- Either marks or absent.
  check (is_absent = (obtained_marks is null)),
  check (published_at is not null or grade is null),
  foreign key (registration_id, exam_id)
    references public.exam_registrations (id, exam_id) on delete cascade,
  foreign key (exam_id, total_marks)
    references public.exams (id, total_marks) on update cascade on delete restrict
);

create index exam_results_exam_idx on public.exam_results (exam_id, total_marks);
create index exam_results_published_idx on public.exam_results (published_at);

-- Who changed a result and when. Written by a trigger, so nothing can bypass it.
create table public.exam_result_events (
  id bigint generated always as identity primary key,
  registration_id uuid not null
    references public.exam_registrations (id) on delete cascade,
  action text not null check (
    action in ('entered', 'changed', 'cleared', 'published', 'unpublished')
  ),
  obtained_marks numeric(6, 2),
  is_absent boolean not null,
  actor_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index exam_result_events_registration_idx
  on public.exam_result_events (registration_id, id);
create index exam_result_events_actor_idx on public.exam_result_events (actor_id);

-- A grade applies from its percentage up to the next higher one.
create table public.grade_rules (
  name text primary key check (char_length(name) between 1 and 10 and name = btrim(name)),
  min_percentage numeric(5, 2) not null unique
    check (min_percentage between 0 and 100),
  created_at timestamptz not null default now()
);

insert into public.grade_rules (name, min_percentage)
values ('A', 75), ('B', 65), ('C', 55), ('D', 40), ('F', 0);

create trigger exams_set_updated_at
  before update on public.exams
  for each row execute function private.set_updated_at();
create trigger exam_registrations_set_updated_at
  before update on public.exam_registrations
  for each row execute function private.set_updated_at();
create trigger exam_results_set_updated_at
  before update on public.exam_results
  for each row execute function private.set_updated_at();

create function private.record_result_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  shown public.exam_results;
  happened text;
begin
  if tg_op = 'DELETE' then
    shown := old;
    happened := 'cleared';
    -- Deleting an account deletes its registrations too. Then there is nothing to note.
    if not exists (
      select 1 from public.exam_registrations r where r.id = old.registration_id
    ) then
      return null;
    end if;
  else
    shown := new;
    happened := case
      when tg_op = 'INSERT' then 'entered'
      when old.published_at is null and new.published_at is not null then 'published'
      when old.published_at is not null and new.published_at is null then 'unpublished'
      when (old.obtained_marks, old.is_absent, old.comments)
        is distinct from (new.obtained_marks, new.is_absent, new.comments) then 'changed'
    end;
  end if;
  if happened is not null then
    insert into public.exam_result_events (
      registration_id, action, obtained_marks, is_absent, actor_id
    )
    values (
      shown.registration_id, happened, shown.obtained_marks, shown.is_absent,
      (select p.id from public.profiles p where p.id = (select auth.uid()))
    );
  end if;
  return null;
end;
$$;

create trigger exam_results_record_event
  after insert or update or delete on public.exam_results
  for each row execute function private.record_result_event();

-- No policies and no privileges, as for students and classes. Nobody reaches these
-- tables through the API, so unpublished results cannot leak. The functions below check
-- the caller's role, and students have one function that returns their own records only.
alter table public.exams enable row level security;
alter table public.exam_registrations enable row level security;
alter table public.exam_results enable row level security;
alter table public.exam_result_events enable row level security;
alter table public.grade_rules enable row level security;
revoke all on public.exams, public.exam_registrations, public.exam_results,
  public.exam_result_events, public.grade_rules
  from public, anon, authenticated, service_role;

create function private.grade_for(percentage numeric)
returns text
language sql
stable
set search_path = ''
as $$
  select g.name from public.grade_rules g
  where g.min_percentage <= percentage
  order by g.min_percentage desc
  limit 1;
$$;

-- Every registration with its exam, student and calculated result. All screens, reports
-- and exports use this view, so a percentage is calculated in one place. Staff are left
-- out, as everywhere.
create view private.exam_registration_details as
select
  r.id,
  r.exam_id,
  r.student_id,
  r.batch_id,
  r.status,
  r.registered_at,
  s.full_name,
  s.student_number,
  s.email,
  e.name as exam_name,
  e.code as exam_code,
  e.exam_type,
  e.exam_date,
  e.start_time,
  e.status as exam_status,
  e.total_marks,
  e.pass_marks,
  e.course_id,
  c.name as course_name,
  c.code as course_code,
  e.level_id,
  l.name as level_name,
  l.code as level_code,
  l.display_order as level_order,
  b.name as batch_name,
  b.code as batch_code,
  x.registration_id is not null as has_result,
  x.obtained_marks,
  x.is_absent,
  x.comments,
  x.published_at,
  p.percentage,
  case when x.published_at is null then private.grade_for(p.percentage) else x.grade end
    as grade,
  case
    when x.is_absent then 'absent'
    when x.obtained_marks >= e.pass_marks then 'passed'
    when x.obtained_marks < e.pass_marks then 'failed'
  end as outcome
from public.exam_registrations r
join private.student_accounts s on s.id = r.student_id
join public.exams e on e.id = r.exam_id
join public.courses c on c.id = e.course_id
join public.levels l on l.id = e.level_id
left join public.batches b on b.id = r.batch_id
left join public.exam_results x on x.registration_id = r.id
cross join lateral (
  select round(x.obtained_marks * 100 / x.total_marks, 2) as percentage
) p;

create function private.exam_to_json(e public.exams)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', e.id,
    'name', e.name,
    'code', e.code,
    'description', e.description,
    'type', e.exam_type,
    'date', e.exam_date,
    'startTime', to_char(e.start_time, 'HH24:MI'),
    'endTime', to_char(e.end_time, 'HH24:MI'),
    'durationMinutes', e.duration_minutes,
    'totalMarks', e.total_marks,
    'passMarks', e.pass_marks,
    'status', e.status,
    'isActive', e.is_active,
    'class', (
      select jsonb_build_object('id', k.id, 'name', k.name, 'code', k.code)
      from public.classes k
      where k.id = coalesce(
        e.class_id, (select b.class_id from public.batches b where b.id = e.batch_id)
      )
    ),
    'batch', (
      select jsonb_build_object('id', b.id, 'name', b.name, 'code', b.code)
      from public.batches b where b.id = e.batch_id
    ),
    -- Anyone, also a cancelled registration. Then the exam cannot be deleted.
    'hasRecords', exists (
      select 1 from public.exam_registrations r where r.exam_id = e.id
    )
  ) || (
    select jsonb_build_object(
      'registered', count(*) filter (where d.status = 'registered'),
      'results', count(*) filter (where d.has_result),
      'published', count(*) filter (where d.published_at is not null)
    )
    from private.exam_registration_details d
    where d.exam_id = e.id
  ) || private.subject_to_json(e.course_id, e.level_id);
$$;

create function private.registration_to_json(d private.exam_registration_details)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', d.id,
    'status', d.status,
    'registeredAt', d.registered_at,
    'student', jsonb_build_object(
      'id', d.student_id, 'name', d.full_name, 'number', d.student_number, 'email', d.email
    ),
    'exam', jsonb_build_object(
      'id', d.exam_id, 'name', d.exam_name, 'code', d.exam_code, 'type', d.exam_type,
      'date', d.exam_date, 'status', d.exam_status,
      'totalMarks', d.total_marks, 'passMarks', d.pass_marks
    ),
    'course', jsonb_build_object(
      'id', d.course_id, 'name', d.course_name, 'code', d.course_code
    ),
    'level', jsonb_build_object(
      'id', d.level_id, 'name', d.level_name, 'code', d.level_code
    ),
    'batch', case when d.batch_id is not null then
      jsonb_build_object('id', d.batch_id, 'name', d.batch_name, 'code', d.batch_code)
    end,
    'result', case when d.has_result then
      jsonb_build_object(
        'marks', d.obtained_marks,
        'percentage', d.percentage,
        'grade', d.grade,
        'outcome', d.outcome,
        'comments', d.comments,
        'publishedAt', d.published_at
      )
    end
  );
$$;

-- The batch in which a student learns what the exam is about. Also an ended batch, as
-- final exams come last.
create function private.exam_batch_of(e public.exams, candidate uuid)
returns uuid
language sql
stable
set search_path = ''
as $$
  select b.id
  from public.batch_students m
  join public.batches b on b.id = m.batch_id
  where m.student_id = candidate and m.left_on is null and b.status <> 'cancelled'
    and b.course_id = e.course_id and b.level_id = e.level_id
    and (e.batch_id is null or b.id = e.batch_id)
    and (e.class_id is null or b.class_id = e.class_id)
  order by b.status = 'active' desc, b.start_date desc, b.id
  limit 1;
$$;

-- Members of the batch or class, or else everyone enrolled in the course and level.
create function private.is_eligible_for_exam(e public.exams, candidate uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select case
    when e.batch_id is not null or e.class_id is not null then
      private.exam_batch_of(e, candidate) is not null
    else exists (
      select 1 from public.enrollments x
      where x.student_id = candidate and x.status <> 'cancelled'
        and x.course_id = e.course_id and x.level_id = e.level_id
    )
  end;
$$;

-- Locks the exam until the end of the transaction. Changes to one exam, its
-- registrations and its marks happen one after the other.
create function private.lock_exam(wanted uuid)
returns public.exams
language plpgsql
set search_path = ''
as $$
declare
  e public.exams;
begin
  select * into e from public.exams x where x.id = wanted for update;
  if not found then
    perform private.refuse('examNotFound');
  end if;
  return e;
end;
$$;

create function private.require_open_exam(e public.exams)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if not e.is_active or e.status in ('completed', 'cancelled') then
    perform private.refuse('examClosed');
  end if;
end;
$$;

create function public.list_exams(
  search text default null,
  with_status public.exam_status default null,
  with_type public.exam_type default null,
  for_course uuid default null,
  for_level uuid default null,
  for_batch uuid default null,
  active_only boolean default null,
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
  needle text := lower(btrim(coalesce(search, '')));
  page_length integer := least(greatest(page_size, 1), 100);
  found_ids uuid[];
  shown_page integer;
begin
  perform private.require_admin();

  select coalesce(array_agg(keyed.id order by
    case when descending then keyed.text_key end desc,
    case when not descending then keyed.text_key end,
    case when descending then keyed.number_key end desc,
    case when not descending then keyed.number_key end,
    keyed.start_time,
    keyed.code
  ), '{}')
  into found_ids
  from (
    select
      e.id,
      e.code,
      e.start_time,
      case sort_by
        when 'name' then lower(e.name)
        when 'code' then e.code
        when 'course' then lower(c.name)
        else ''
      end as text_key,
      case sort_by
        when 'name' then 0
        when 'code' then 0
        when 'course' then l.display_order
        when 'status' then array_position(enum_range(null::public.exam_status), e.status)
        when 'registered' then (
          select count(*) from private.exam_registration_details d
          where d.exam_id = e.id and d.status = 'registered'
        )
        else e.exam_date - date '1900-01-01'
      end as number_key
    from public.exams e
    join public.courses c on c.id = e.course_id
    join public.levels l on l.id = e.level_id
    left join public.batches b on b.id = e.batch_id
    left join public.classes k on k.id = coalesce(e.class_id, b.class_id)
    where (with_status is null or e.status = with_status)
      and (with_type is null or e.exam_type = with_type)
      and (for_course is null or e.course_id = for_course)
      and (for_level is null or e.level_id = for_level)
      and (for_batch is null or e.batch_id = for_batch)
      and (active_only is null or e.is_active = active_only)
      and position(
        needle in lower(concat_ws(
          E'\n', e.name, e.code, c.name, c.code, l.code, b.name, b.code, k.name, k.code
        ))
      ) > 0
  ) keyed;

  shown_page := least(
    greatest(page_number, 1),
    greatest(ceil(cardinality(found_ids)::numeric / page_length)::integer, 1)
  );

  return (
    select jsonb_build_object(
      'items', (
        select coalesce(jsonb_agg(private.exam_to_json(e) order by f.place), '[]')
        from unnest(found_ids) with ordinality as f (id, place)
        join public.exams e on e.id = f.id
        where f.place > (shown_page - 1)::bigint * page_length
          and f.place <= shown_page::bigint * page_length
      ),
      'matches', cardinality(found_ids),
      'page', shown_page,
      'total', count(*),
      'draft', count(*) filter (where e.status = 'draft'),
      'scheduled', count(*) filter (where e.status = 'scheduled'),
      'completed', count(*) filter (where e.status = 'completed')
    )
    from public.exams e
  );
end;
$$;

-- Null if there is no such exam.
create function public.get_exam(exam_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return (select private.exam_to_json(e) from public.exams e where e.id = get_exam.exam_id);
end;
$$;

-- Exams and batches to choose from, the latest first.
create function public.list_exam_options()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return jsonb_build_object(
    'exams', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', e.id, 'name', e.name, 'code', e.code, 'status', e.status
          )
          order by e.exam_date desc, e.code
        ),
        '[]'
      )
      from public.exams e
    ),
    'batches', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', b.id, 'name', b.name, 'code', b.code, 'status', b.status,
            'classId', b.class_id, 'courseId', b.course_id, 'levelId', b.level_id
          )
          order by b.start_date desc, b.code
        ),
        '[]'
      )
      from public.batches b
    )
  );
end;
$$;

-- Creates an exam, or replaces the details of an existing one. Returns {"id"}, or
-- {"problem"} and changes nothing. So do all functions below that change something.
create function public.save_exam(exam_id uuid, details jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved public.exams;
  wanted public.exams;
begin
  perform private.require_admin();

  if exam_id is not null then
    saved := private.lock_exam(exam_id);
  end if;

  wanted.name := btrim(details ->> 'name');
  wanted.code := upper(btrim(details ->> 'code'));
  wanted.description := nullif(btrim(details ->> 'description'), '');
  wanted.course_id := (details ->> 'courseId')::uuid;
  wanted.level_id := (details ->> 'levelId')::uuid;
  wanted.batch_id := nullif(details ->> 'batchId', '')::uuid;
  -- The batch knows its class.
  wanted.class_id := case when wanted.batch_id is null then
    nullif(details ->> 'classId', '')::uuid
  end;
  wanted.total_marks := (details ->> 'totalMarks')::numeric(6, 2);
  wanted.pass_marks := (details ->> 'passMarks')::numeric(6, 2);
  wanted.status := (details ->> 'status')::public.exam_status;

  if (saved.course_id, saved.level_id, saved.class_id, saved.batch_id)
    is distinct from (wanted.course_id, wanted.level_id, wanted.class_id, wanted.batch_id)
  then
    if exists (select 1 from public.exam_registrations r where r.exam_id = saved.id) then
      perform private.refuse('examHasRegistrations');
    end if;
    if (saved.course_id, saved.level_id)
      is distinct from (wanted.course_id, wanted.level_id)
    then
      perform private.require_open_course(wanted.course_id, wanted.level_id);
    end if;
    if wanted.class_id is not null and not exists (
      select 1 from public.classes k
      where k.id = wanted.class_id
        and (k.status = 'active' or k.id is not distinct from saved.class_id)
        and k.course_id = wanted.course_id and k.level_id = wanted.level_id
    ) then
      perform private.refuse('classUnavailable');
    end if;
    if wanted.batch_id is not null and not exists (
      select 1 from public.batches b
      where b.id = wanted.batch_id
        and (b.status <> 'cancelled' or b.id is not distinct from saved.batch_id)
        and b.course_id = wanted.course_id and b.level_id = wanted.level_id
    ) then
      perform private.refuse('batchUnavailable');
    end if;
  end if;

  if saved.id is not null then
    if (saved.total_marks, saved.pass_marks, saved.status)
      is distinct from (wanted.total_marks, wanted.pass_marks, wanted.status)
      and exists (
        select 1 from public.exam_results x
        where x.exam_id = saved.id and x.published_at is not null
      )
    then
      perform private.refuse('examHasPublished');
    end if;
    if wanted.status not in ('ongoing', 'completed') and exists (
      select 1 from public.exam_results x where x.exam_id = saved.id
    ) then
      perform private.refuse('examHasResults');
    end if;
    if exists (
      select 1 from public.exam_results x
      where x.exam_id = saved.id and x.obtained_marks > wanted.total_marks
    ) then
      perform private.refuse('totalTooSmall');
    end if;

    update public.exams e
    set
      name = wanted.name,
      code = wanted.code,
      description = wanted.description,
      course_id = wanted.course_id,
      level_id = wanted.level_id,
      class_id = wanted.class_id,
      batch_id = wanted.batch_id,
      exam_type = (details ->> 'type')::public.exam_type,
      exam_date = (details ->> 'date')::date,
      start_time = (details ->> 'startTime')::time,
      end_time = (details ->> 'endTime')::time,
      duration_minutes = (details ->> 'durationMinutes')::integer,
      total_marks = wanted.total_marks,
      pass_marks = wanted.pass_marks,
      status = wanted.status
    where e.id = saved.id;
  else
    insert into public.exams (
      name, code, description, course_id, level_id, class_id, batch_id, exam_type,
      exam_date, start_time, end_time, duration_minutes, total_marks, pass_marks, status
    )
    values (
      wanted.name,
      wanted.code,
      wanted.description,
      wanted.course_id,
      wanted.level_id,
      wanted.class_id,
      wanted.batch_id,
      (details ->> 'type')::public.exam_type,
      (details ->> 'date')::date,
      (details ->> 'startTime')::time,
      (details ->> 'endTime')::time,
      (details ->> 'durationMinutes')::integer,
      wanted.total_marks,
      wanted.pass_marks,
      wanted.status
    )
    returning * into saved;
  end if;
  return jsonb_build_object('id', saved.id);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
  when unique_violation then
    return jsonb_build_object('problem', 'examCodeTaken');
end;
$$;

create function public.set_exam_active(exam_id uuid, active boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  update public.exams e set is_active = active where e.id = set_exam_active.exam_id;
  if not found then
    return jsonb_build_object('problem', 'examNotFound');
  end if;
  return jsonb_build_object('id', exam_id);
end;
$$;

-- Only an exam nobody was ever registered for. Others can be cancelled.
create function public.delete_exam(exam_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  delete from public.exams e where e.id = delete_exam.exam_id;
  if not found then
    return jsonb_build_object('problem', 'examNotFound');
  end if;
  return jsonb_build_object('id', exam_id);
exception
  when foreign_key_violation or restrict_violation then
    return jsonb_build_object('problem', 'examInUse');
end;
$$;

create function public.list_exam_registrations(
  search text default null,
  for_exam uuid default null,
  for_batch uuid default null,
  with_status public.exam_registration_status default null,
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
  needle text := lower(btrim(coalesce(search, '')));
  page_length integer := least(greatest(page_size, 1), 100);
  found_ids uuid[];
  shown_page integer;
begin
  perform private.require_admin();

  select coalesce(array_agg(keyed.id order by
    case when descending then keyed.sort_key end desc,
    case when not descending then keyed.sort_key end,
    lower(keyed.full_name),
    keyed.student_number,
    keyed.id
  ), '{}')
  into found_ids
  from (
    select
      d.id,
      d.full_name,
      d.student_number,
      case sort_by
        when 'student' then lower(d.full_name)
        when 'exam' then lower(d.exam_name)
        when 'batch' then lower(coalesce(d.batch_name, ''))
        when 'status' then array_position(
          enum_range(null::public.exam_registration_status), d.status
        )::text
        else to_char(d.registered_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS.US')
      end as sort_key
    from private.exam_registration_details d
    where (for_exam is null or d.exam_id = for_exam)
      and (for_batch is null or d.batch_id = for_batch)
      and (with_status is null or d.status = with_status)
      and position(
        needle in lower(concat_ws(
          E'\n', d.full_name, d.student_number, d.email, d.exam_name, d.exam_code
        ))
      ) > 0
  ) keyed;

  shown_page := least(
    greatest(page_number, 1),
    greatest(ceil(cardinality(found_ids)::numeric / page_length)::integer, 1)
  );

  return jsonb_build_object(
    'items', (
      select coalesce(jsonb_agg(private.registration_to_json(d) order by f.place), '[]')
      from unnest(found_ids) with ordinality as f (id, place)
      join private.exam_registration_details d on d.id = f.id
      where f.place > (shown_page - 1)::bigint * page_length
        and f.place <= shown_page::bigint * page_length
    ),
    'matches', cardinality(found_ids),
    'page', shown_page
  );
end;
$$;

-- Up to 20 students who can be registered for the exam.
create function public.find_exam_candidates(
  exam_id uuid,
  search text default null,
  for_batch uuid default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  needle text := lower(btrim(coalesce(search, '')));
begin
  perform private.require_admin();
  return (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', f.id, 'name', f.full_name, 'number', f.student_number, 'email', f.email
        )
        order by lower(f.full_name), f.student_number
      ),
      '[]'
    )
    from (
      select s.id, s.full_name, s.student_number, s.email
      from public.exams e
      cross join private.student_accounts s
      where e.id = find_exam_candidates.exam_id
        and s.status <> 'inactive'
        and position(
          needle in lower(concat_ws(E'\n', s.full_name, s.student_number, s.email))
        ) > 0
        and not exists (
          select 1 from public.exam_registrations r
          where r.exam_id = e.id and r.student_id = s.id and r.status = 'registered'
        )
        and private.is_eligible_for_exam(e, s.id)
        and (for_batch is null or exists (
          select 1 from public.batch_students m
          where m.batch_id = for_batch and m.student_id = s.id and m.left_on is null
        ))
      order by lower(s.full_name), s.student_number
      limit 20
    ) f
  );
end;
$$;

create function private.register_for_exam(e public.exams, candidate uuid)
returns void
language sql
volatile
set search_path = ''
as $$
  insert into public.exam_registrations as r (exam_id, student_id, batch_id)
  values (e.id, candidate, private.exam_batch_of(e, candidate))
  on conflict (exam_id, student_id) do update
  set status = 'registered', batch_id = excluded.batch_id, registered_at = now()
  where r.status = 'cancelled';
$$;

-- Registers all of them or nobody.
create function public.register_exam_students(exam_id uuid, student_ids uuid[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.exams;
  added uuid;
begin
  perform private.require_admin();
  e := private.lock_exam(exam_id);
  perform private.require_open_exam(e);

  for added in select distinct w.id from unnest(student_ids) as w (id) loop
    if not exists (
      select 1 from private.student_accounts s
      where s.id = added and s.status <> 'inactive'
    ) then
      perform private.refuse('studentUnavailable');
    end if;
    if exists (
      select 1 from public.exam_registrations r
      where r.exam_id = e.id and r.student_id = added and r.status = 'registered'
    ) then
      perform private.refuse('alreadyRegistered');
    end if;
    if not private.is_eligible_for_exam(e, added) then
      perform private.refuse('studentNotEligible');
    end if;
    perform private.register_for_exam(e, added);
  end loop;
  return jsonb_build_object('id', e.id);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
end;
$$;

-- Registers everyone in the batch who is not yet registered and not inactive.
create function public.register_exam_batch(exam_id uuid, batch_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.exams;
  added uuid;
  added_count integer := 0;
begin
  perform private.require_admin();
  e := private.lock_exam(exam_id);
  perform private.require_open_exam(e);
  if not exists (
    select 1 from public.batches b
    where b.id = register_exam_batch.batch_id and b.status <> 'cancelled'
      and b.course_id = e.course_id and b.level_id = e.level_id
      and (e.batch_id is null or b.id = e.batch_id)
      and (e.class_id is null or b.class_id = e.class_id)
  ) then
    perform private.refuse('batchUnavailable');
  end if;

  for added in
    select m.student_id
    from public.batch_students m
    join private.student_accounts s on s.id = m.student_id
    where m.batch_id = register_exam_batch.batch_id and m.left_on is null
      and s.status <> 'inactive'
      and not exists (
        select 1 from public.exam_registrations r
        where r.exam_id = e.id and r.student_id = m.student_id and r.status = 'registered'
      )
      and private.is_eligible_for_exam(e, m.student_id)
  loop
    perform private.register_for_exam(e, added);
    added_count := added_count + 1;
  end loop;
  if added_count = 0 then
    perform private.refuse('nobodyToRegister');
  end if;
  return jsonb_build_object('id', e.id);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
end;
$$;

-- The row stays as "cancelled". Not while there is a result.
create function public.cancel_exam_registration(registration_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  found_exam uuid;
begin
  perform private.require_admin();
  select r.exam_id into found_exam from public.exam_registrations r
  where r.id = cancel_exam_registration.registration_id;
  perform private.lock_exam(found_exam);

  if exists (
    select 1 from public.exam_results x
    where x.registration_id = cancel_exam_registration.registration_id
  ) then
    perform private.refuse('registrationHasResult');
  end if;
  update public.exam_registrations r set status = 'cancelled'
  where r.id = cancel_exam_registration.registration_id and r.status = 'registered';
  if not found then
    perform private.refuse('registrationNotFound');
  end if;
  return jsonb_build_object('id', registration_id);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object(
      'problem',
      case sqlerrm when 'examNotFound' then 'registrationNotFound' else sqlerrm end
    );
end;
$$;

-- Everyone registered for the exam, for the marks list.
create function public.list_exam_marks(exam_id uuid)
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
      jsonb_agg(
        private.registration_to_json(d) order by lower(d.full_name), d.student_number
      ),
      '[]'
    )
    from private.exam_registration_details d
    where d.exam_id = list_exam_marks.exam_id and d.status = 'registered'
  );
end;
$$;

-- Saves all entries or none. Each is {"registrationId", "marks", "isAbsent", "comments"}.
-- Without marks and not absent, an existing result is removed. The history keeps it.
create function public.save_exam_marks(exam_id uuid, entries jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.exams;
  entry record;
  existing public.exam_results;
begin
  perform private.require_admin();
  e := private.lock_exam(exam_id);
  if e.status not in ('ongoing', 'completed') then
    perform private.refuse('examNotStarted');
  end if;

  for entry in
    select
      (x ->> 'registrationId')::uuid as registration_id,
      nullif(x ->> 'marks', '')::numeric as marks,
      coalesce((x ->> 'isAbsent')::boolean, false) as is_absent,
      nullif(btrim(x ->> 'comments'), '') as comments
    from jsonb_array_elements(entries) as x
  loop
    if not exists (
      select 1 from public.exam_registrations r
      where r.id = entry.registration_id and r.exam_id = e.id and r.status = 'registered'
    ) then
      perform private.refuse('registrationNotFound');
    end if;
    if entry.marks is not null and entry.is_absent then
      perform private.refuse('absentWithMarks');
    end if;
    if entry.marks < 0 or entry.marks <> round(entry.marks, 2) then
      perform private.refuse('marksInvalid');
    end if;
    if entry.marks > e.total_marks then
      perform private.refuse('marksTooHigh');
    end if;

    select * into existing from public.exam_results r
    where r.registration_id = entry.registration_id;
    if (existing.obtained_marks, coalesce(existing.is_absent, false), existing.comments)
      is not distinct from (entry.marks, entry.is_absent, entry.comments)
    then
      continue;
    end if;
    if existing.published_at is not null then
      perform private.refuse('resultPublished');
    end if;

    if entry.marks is null and not entry.is_absent then
      delete from public.exam_results r where r.registration_id = entry.registration_id;
    else
      insert into public.exam_results as r (
        registration_id, exam_id, total_marks, obtained_marks, is_absent, comments
      )
      values (
        entry.registration_id, e.id, e.total_marks, entry.marks, entry.is_absent,
        entry.comments
      )
      on conflict (registration_id) do update
      set obtained_marks = excluded.obtained_marks,
        is_absent = excluded.is_absent,
        comments = excluded.comments;
    end if;
  end loop;
  return jsonb_build_object('id', e.id);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
end;
$$;

-- Shared by the results list and its exports, so both always find the same results.
create function private.find_exam_results(
  search text,
  for_exam uuid,
  for_course uuid,
  for_level uuid,
  for_batch uuid,
  with_outcome text,
  with_publication text
)
returns setof private.exam_registration_details
language sql
stable
set search_path = ''
as $$
  select d.*
  from private.exam_registration_details d
  where d.has_result
    and (for_exam is null or d.exam_id = for_exam)
    and (for_course is null or d.course_id = for_course)
    and (for_level is null or d.level_id = for_level)
    and (for_batch is null or d.batch_id = for_batch)
    and (with_outcome is null or d.outcome = with_outcome)
    and (
      with_publication is null
      or (with_publication = 'published') = (d.published_at is not null)
    )
    and position(
      lower(btrim(coalesce(search, ''))) in lower(concat_ws(
        E'\n', d.full_name, d.student_number, d.email, d.exam_name, d.exam_code
      ))
    ) > 0;
$$;

create function public.list_exam_results(
  search text default null,
  for_exam uuid default null,
  for_course uuid default null,
  for_level uuid default null,
  for_batch uuid default null,
  with_outcome text default null,
  with_publication text default null,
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
  -- The exports ask for everything at once.
  page_length integer := least(greatest(page_size, 1), 10000);
  found_ids uuid[];
  shown_page integer;
begin
  perform private.require_admin();

  select coalesce(array_agg(keyed.id order by
    case when descending then keyed.text_key end desc,
    case when not descending then keyed.text_key end,
    case when descending then keyed.number_key end desc nulls last,
    case when not descending then keyed.number_key end nulls first,
    lower(keyed.full_name),
    keyed.student_number,
    keyed.id
  ), '{}')
  into found_ids
  from (
    select
      d.id,
      d.full_name,
      d.student_number,
      case sort_by
        when 'student' then lower(d.full_name)
        when 'exam' then lower(d.exam_name)
        when 'course' then lower(d.course_name)
        when 'batch' then lower(coalesce(d.batch_name, ''))
        else ''
      end as text_key,
      case sort_by
        when 'student' then 0
        when 'exam' then 0
        when 'batch' then 0
        when 'course' then d.level_order
        when 'marks' then d.obtained_marks
        when 'percentage' then d.percentage
        when 'publication' then extract(epoch from d.published_at)
        else d.exam_date - date '1900-01-01'
      end as number_key
    from private.find_exam_results(
      search, for_exam, for_course, for_level, for_batch, with_outcome, with_publication
    ) d
  ) keyed;

  shown_page := least(
    greatest(page_number, 1),
    greatest(ceil(cardinality(found_ids)::numeric / page_length)::integer, 1)
  );

  return (
    select jsonb_build_object(
      'items', (
        select coalesce(jsonb_agg(private.registration_to_json(d) order by f.place), '[]')
        from unnest(found_ids) with ordinality as f (id, place)
        join private.exam_registration_details d on d.id = f.id
        where f.place > (shown_page - 1)::bigint * page_length
          and f.place <= shown_page::bigint * page_length
      ),
      'matches', cardinality(found_ids),
      'page', shown_page,
      'total', count(*) filter (where d.has_result),
      'published', count(*) filter (where d.published_at is not null),
      'unpublished', count(*) filter (where d.has_result and d.published_at is null),
      -- Registered, the exam is over, and nothing entered yet.
      'pending', count(*) filter (
        where not d.has_result and d.status = 'registered' and d.exam_status = 'completed'
      )
    )
    from private.exam_registration_details d
  );
end;
$$;

-- One registration with its result and its history, the latest first. Null if unknown.
create function public.get_exam_result(registration_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return (
    select private.registration_to_json(d) || jsonb_build_object(
      'history', (
        select coalesce(
          jsonb_agg(
            jsonb_build_object(
              'id', h.id,
              'action', h.action,
              'marks', h.obtained_marks,
              'isAbsent', h.is_absent,
              'createdAt', h.created_at,
              'actor', (select p.full_name from public.profiles p where p.id = h.actor_id)
            )
            order by h.id desc
          ),
          '[]'
        )
        from public.exam_result_events h
        where h.registration_id = d.id
      )
    )
    from private.exam_registration_details d
    where d.id = get_exam_result.registration_id
  );
end;
$$;

-- All results of a student, the latest exam first.
create function public.list_student_results(student_id uuid)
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
      jsonb_agg(
        private.registration_to_json(d) order by d.exam_date desc, d.start_time desc, d.id
      ),
      '[]'
    )
    from private.exam_registration_details d
    where d.student_id = list_student_results.student_id and d.has_result
  );
end;
$$;

-- Publishes or withdraws the given results of one exam, or all of them.
create function public.set_results_published(
  exam_id uuid,
  registration_ids uuid[],
  publish boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.exams;
begin
  perform private.require_admin();
  e := private.lock_exam(exam_id);
  if publish and e.status <> 'completed' then
    perform private.refuse('examNotCompleted');
  end if;

  update public.exam_results x
  set
    published_at = case when publish then now() end,
    grade = case when publish then d.grade end
  from private.exam_registration_details d
  where d.id = x.registration_id and x.exam_id = e.id
    and (registration_ids is null or x.registration_id = any (registration_ids))
    and (x.published_at is null) = publish;
  if not found then
    perform private.refuse('nothingToPublish');
  end if;
  return jsonb_build_object('id', e.id);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
end;
$$;

-- Figures of all entered results, published or not. Absent students have no marks, so
-- they count in none of the averages or pass rates.
create function public.get_exam_report(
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
    with shown as materialized (
      select d.*
      from private.exam_registration_details d
      where (for_course is null or d.course_id = for_course)
        and (for_level is null or d.level_id = for_level)
        and (for_batch is null or d.batch_id = for_batch)
        and (date_from is null or d.exam_date >= date_from)
        and (date_to is null or d.exam_date <= date_to)
    ),
    grouped as (
      select
        v.kind, v.id, v.name, v.code, v.place,
        count(*) filter (where s.outcome = 'absent') as absent,
        count(*) filter (where s.outcome = 'passed') as passed,
        count(*) filter (where s.outcome = 'failed') as failed,
        max(s.percentage) as highest,
        min(s.percentage) as lowest,
        round(avg(s.percentage), 2) as average,
        max(s.obtained_marks) as highest_marks,
        min(s.obtained_marks) as lowest_marks,
        round(avg(s.obtained_marks), 2) as average_marks,
        max(s.total_marks) as total_marks
      from shown s
      cross join lateral (
        values
          ('exams', s.exam_id, s.exam_name, s.exam_code, date '2999-12-31' - s.exam_date),
          ('batches', s.batch_id, s.batch_name, s.batch_code, 0),
          ('courses', s.course_id, s.course_name, s.course_code, 0),
          ('levels', s.level_id, s.level_name, s.level_code, s.level_order),
          ('students', s.student_id, s.full_name, s.student_number, 0)
      ) as v (kind, id, name, code, place)
      where s.has_result and v.id is not null
      group by v.kind, v.id, v.name, v.code, v.place
    ),
    ranked as (
      select g.*, row_number() over (
        partition by g.kind order by g.place, lower(g.name), g.code
      ) as position
      from grouped g
    )
    select jsonb_build_object(
      'exams', '[]'::jsonb, 'batches', '[]'::jsonb, 'courses', '[]'::jsonb,
      'levels', '[]'::jsonb, 'students', '[]'::jsonb
    )
    || coalesce(
      (
        select jsonb_object_agg(k.kind, k.entries)
        from (
          select r.kind, jsonb_agg(
            jsonb_build_object(
              'id', r.id, 'name', r.name, 'code', r.code,
              'absent', r.absent, 'passed', r.passed, 'failed', r.failed,
              'highest', r.highest, 'lowest', r.lowest, 'average', r.average,
              'highestMarks', r.highest_marks, 'lowestMarks', r.lowest_marks,
              'averageMarks', r.average_marks, 'totalMarks', r.total_marks
            )
            order by r.position
          ) as entries
          from ranked r
          where r.position <= 100
          group by r.kind
        ) k
      ),
      '{}'
    )
    || (
      select jsonb_build_object(
        'totalExams', count(*),
        'completedExams', count(*) filter (where e.status = 'completed'),
        'upcomingExams', count(*) filter (where e.status = 'scheduled')
      )
      from public.exams e
      where (for_course is null or e.course_id = for_course)
        and (for_level is null or e.level_id = for_level)
        and (
          for_batch is null or e.batch_id = for_batch
          or exists (select 1 from shown s where s.exam_id = e.id)
        )
        and (date_from is null or e.exam_date >= date_from)
        and (date_to is null or e.exam_date <= date_to)
    )
    || (
      select jsonb_build_object(
        -- People, not registrations.
        'registeredStudents',
          count(distinct s.student_id) filter (where s.status = 'registered'),
        'publishedResults', count(*) filter (where s.published_at is not null),
        'passed', count(*) filter (where s.outcome = 'passed'),
        'failed', count(*) filter (where s.outcome = 'failed'),
        'absent', count(*) filter (where s.outcome = 'absent'),
        'average', round(avg(s.percentage), 2)
      )
      from shown s
    )
  );
end;
$$;

-- The highest grade first.
create function public.list_grade_rules()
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
      jsonb_agg(
        jsonb_build_object('name', g.name, 'minPercentage', g.min_percentage)
        order by g.min_percentage desc
      ),
      '[]'
    )
    from public.grade_rules g
  );
end;
$$;

-- Replaces all grades. Published results keep theirs.
create function public.save_grade_rules(rules jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  lock table public.grade_rules in share row exclusive mode;
  delete from public.grade_rules;
  insert into public.grade_rules (name, min_percentage)
  select btrim(x ->> 'name'), (x ->> 'minPercentage')::numeric(5, 2)
  from jsonb_array_elements(rules) as x;
  -- Otherwise low percentages would have no grade.
  if not exists (select 1 from public.grade_rules g where g.min_percentage = 0) then
    perform private.refuse('gradesIncomplete');
  end if;
  return jsonb_build_object('id', 'grades');
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
  when unique_violation then
    return jsonb_build_object('problem', 'gradesNotUnique');
end;
$$;

-- For the student portal: the caller's own exams, the latest first. A result appears only
-- once it is published. Before that, nothing tells whether marks have been entered.
create function public.get_my_exams()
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
    'student', jsonb_build_object('name', me.full_name, 'number', me.student_number),
    'exams', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', e.id,
            'name', e.name,
            'code', e.code,
            'type', e.exam_type,
            'date', e.exam_date,
            'startTime', to_char(e.start_time, 'HH24:MI'),
            'endTime', to_char(e.end_time, 'HH24:MI'),
            'durationMinutes', e.duration_minutes,
            'totalMarks', e.total_marks,
            'passMarks', e.pass_marks,
            'status', e.status,
            'isRegistered', d.id is not null,
            'batch', d.batch_name,
            'result', case when d.published_at is not null then
              jsonb_build_object(
                'marks', d.obtained_marks,
                'percentage', d.percentage,
                'grade', d.grade,
                'outcome', d.outcome,
                'comments', d.comments,
                'publishedAt', d.published_at
              )
            end
          ) || private.subject_to_json(e.course_id, e.level_id)
          order by e.exam_date desc, e.start_time desc, e.id
        ),
        '[]'
      )
      from public.exams e
      left join private.exam_registration_details d
        on d.exam_id = e.id and d.student_id = me.id and d.status = 'registered'
      where e.status <> 'draft' and (
        (d.id is not null and (e.is_active or e.status = 'completed'))
        or (
          d.id is null and e.is_active and e.status = 'scheduled'
          and me.status <> 'inactive' and private.is_eligible_for_exam(e, me.id)
        )
      )
    )
  );
end;
$$;

-- As before, but an exam also keeps a level in its course.
create or replace function private.course_to_json(c public.courses)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id,
    'name', c.name,
    'code', c.code,
    'shortDescription', c.short_description,
    'description', c.description,
    'category', c.category,
    'durationWeeks', c.duration_weeks,
    'fee', c.fee,
    'currency', c.currency,
    'learningMode', c.learning_mode,
    'status', c.status,
    -- People, not enrollments: someone may take two levels at once.
    'students', (
      select count(distinct e.student_id)
      from private.enrollment_details e
      where e.course_id = c.id and e.status = 'active'
    ),
    'levels', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', l.id,
            'name', l.name,
            'code', l.code,
            'description', l.description,
            'estimatedWeeks', l.estimated_weeks,
            'status', l.status,
            'students', (
              select count(*)
              from private.enrollment_details e
              where e.course_id = c.id and e.level_id = l.id and e.status = 'active'
            ),
            -- With any enrollment, also an ended one, or with a class, batch or
            -- exam, the level cannot be removed.
            'isUsed', exists (
              select 1 from public.enrollments e
              where e.course_id = c.id and e.level_id = l.id
            ) or exists (
              select 1 from public.classes x
              where x.course_id = c.id and x.level_id = l.id
            ) or exists (
              select 1 from public.batches b
              where b.course_id = c.id and b.level_id = l.id
            ) or exists (
              select 1 from public.exams x
              where x.course_id = c.id and x.level_id = l.id
            )
          )
          order by l.display_order, l.code
        )
        from public.course_levels cl
        join public.levels l on l.id = cl.level_id
        where cl.course_id = c.id
      ),
      '[]'
    )
  );
$$;

-- As before, plus published results.
create or replace function public.get_admin_dashboard(time_zone text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  this_month timestamp;
begin
  perform private.require_admin();

  this_month := date_trunc('month', now() at time zone time_zone);

  return (
    -- Staff also register as students first, so leave out anyone with another role.
    with students as (
      select p.id, p.full_name, u.created_at, u.last_sign_in_at
      from public.profiles p
      join auth.users u on u.id = p.id
      where exists (
        select 1 from public.user_roles r where r.user_id = p.id and r.role = 'student'
      )
      and not exists (
        select 1 from public.user_roles r where r.user_id = p.id and r.role <> 'student'
      )
    )
    select jsonb_build_object(
      'totalStudents', (select count(*) from students),
      'activeStudents', (
        select count(*) from students where last_sign_in_at > now() - interval '30 days'
      ),
      'totalTeachers', (
        select count(*) from public.user_roles where role = 'teacher'
      ),
      'totalCourses', (select count(*) from public.courses),
      'activeCourses', (select count(*) from public.courses where status = 'active'),
      -- What takes place are batches. "Classes" is their name on the dashboard.
      'activeClasses', (select count(*) from public.batches where status = 'active'),
      'upcomingClasses', (select count(*) from public.batches where status = 'upcoming'),
      -- Lessons per week, because one batch can meet both online and in person.
      'classesByMode', coalesce(
        (
          select jsonb_agg(
            jsonb_build_object('mode', g.mode, 'count', g.count) order by g.mode
          )
          from (
            select s.mode, count(*) as count
            from public.batch_sessions s
            join public.batches b on b.id = s.batch_id
            where b.status = 'active'
            group by s.mode
          ) g
        ),
        '[]'::jsonb
      ),
      -- The last 12 months, oldest first, including months without registrations.
      'registrations', (
        select jsonb_agg(
          jsonb_build_object(
            'month', to_char(m.start, 'YYYY-MM'),
            'count', (
              select count(*) from students s
              where date_trunc('month', s.created_at at time zone time_zone) = m.start
            )
          )
          order by m.start
        )
        from generate_series(
          this_month - interval '11 months', this_month, interval '1 month'
        ) as m (start)
      ),
      'recentStudents', coalesce(
        (
          select jsonb_agg(
            jsonb_build_object('id', r.id, 'name', r.full_name, 'createdAt', r.created_at)
            order by r.created_at desc
          )
          from (select * from students order by created_at desc limit 6) r
        ),
        '[]'::jsonb
      ),
      'recentEnrollments', coalesce(
        (
          select jsonb_agg(
            jsonb_build_object('id', r.id, 'name', r.full_name, 'createdAt', r.created_at)
            order by r.created_at desc
          )
          from (
            select * from private.enrollment_details order by created_at desc limit 6
          ) r
        ),
        '[]'::jsonb
      ),
      'recentResults', coalesce(
        (
          select jsonb_agg(
            jsonb_build_object('id', r.id, 'name', r.full_name, 'createdAt', r.published_at)
            order by r.published_at desc, r.id
          )
          from (
            select * from private.exam_registration_details
            where published_at is not null
            order by published_at desc, id limit 6
          ) r
        ),
        '[]'::jsonb
      ),
      -- Counts everyone once, at the highest level they are learning now.
      'studentsByLevel', coalesce(
        (
          select jsonb_agg(
            jsonb_build_object('level', g.level_code, 'count', g.count)
            order by g.level_order, g.level_code
          )
          from (
            select h.level_code, h.level_order, count(*) as count
            from (
              select distinct on (e.student_id) e.level_code, e.level_order
              from private.enrollment_details e
              where e.status = 'active'
              order by e.student_id, e.level_order desc, e.level_code desc
            ) h
            group by h.level_code, h.level_order
          ) g
        ),
        '[]'::jsonb
      )
    )
  );
end;
$$;

revoke all on all functions in schema private from public, anon, authenticated;
revoke all on all tables in schema private from public, anon, authenticated;

revoke all on function
  public.list_exams(text, public.exam_status, public.exam_type, uuid, uuid, uuid, boolean, text, boolean, integer, integer),
  public.get_exam(uuid),
  public.list_exam_options(),
  public.save_exam(uuid, jsonb),
  public.set_exam_active(uuid, boolean),
  public.delete_exam(uuid),
  public.list_exam_registrations(text, uuid, uuid, public.exam_registration_status, text, boolean, integer, integer),
  public.find_exam_candidates(uuid, text, uuid),
  public.register_exam_students(uuid, uuid[]),
  public.register_exam_batch(uuid, uuid),
  public.cancel_exam_registration(uuid),
  public.list_exam_marks(uuid),
  public.save_exam_marks(uuid, jsonb),
  public.list_exam_results(text, uuid, uuid, uuid, uuid, text, text, text, boolean, integer, integer),
  public.get_exam_result(uuid),
  public.list_student_results(uuid),
  public.set_results_published(uuid, uuid[], boolean),
  public.get_exam_report(uuid, uuid, uuid, date, date),
  public.list_grade_rules(),
  public.save_grade_rules(jsonb),
  public.get_my_exams()
from public, anon, authenticated;

grant execute on function
  public.list_exams(text, public.exam_status, public.exam_type, uuid, uuid, uuid, boolean, text, boolean, integer, integer),
  public.get_exam(uuid),
  public.list_exam_options(),
  public.save_exam(uuid, jsonb),
  public.set_exam_active(uuid, boolean),
  public.delete_exam(uuid),
  public.list_exam_registrations(text, uuid, uuid, public.exam_registration_status, text, boolean, integer, integer),
  public.find_exam_candidates(uuid, text, uuid),
  public.register_exam_students(uuid, uuid[]),
  public.register_exam_batch(uuid, uuid),
  public.cancel_exam_registration(uuid),
  public.list_exam_marks(uuid),
  public.save_exam_marks(uuid, jsonb),
  public.list_exam_results(text, uuid, uuid, uuid, uuid, text, text, text, boolean, integer, integer),
  public.get_exam_result(uuid),
  public.list_student_results(uuid),
  public.set_results_published(uuid, uuid[], boolean),
  public.get_exam_report(uuid, uuid, uuid, date, date),
  public.list_grade_rules(),
  public.save_grade_rules(jsonb),
  public.get_my_exams()
to authenticated;

commit;
