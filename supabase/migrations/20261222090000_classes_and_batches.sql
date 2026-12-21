-- Phase 08: classes, batches, teachers, batch students and timetables.
-- Adds new objects. It also replaces two functions, so that courses know about
-- their classes and the dashboard counts them. It changes no existing row.

begin;

create type public.batch_status as enum ('upcoming', 'active', 'completed', 'cancelled');

-- A permanent offer, e.g. "A1 Evening Class". Batches are its runs.
create table public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  code text not null
    constraint classes_code_key unique
    check (code = upper(code) and code ~ '^[A-Z0-9][A-Z0-9._/-]{1,19}$'),
  description text check (char_length(description) <= 1000),
  course_id uuid not null,
  level_id uuid not null,
  status public.catalog_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- The level must belong to the course, and stays in it while it is used here.
  constraint classes_course_level_fkey foreign key (course_id, level_id)
    references public.course_levels (course_id, level_id) on delete restrict,
  -- The target of batches.
  unique (id, course_id, level_id)
);

create index classes_course_level_idx on public.classes (course_id, level_id);
create index classes_status_idx on public.classes (status);

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  code text not null
    constraint batches_code_key unique
    check (code = upper(code) and code ~ '^[A-Z0-9][A-Z0-9._/-]{1,19}$'),
  -- Optional. With a class, the course and level must be those of the class.
  class_id uuid,
  course_id uuid not null,
  level_id uuid not null,
  start_date date not null check (start_date >= '1900-01-01'),
  end_date date not null,
  capacity integer not null check (capacity between 1 and 500),
  status public.batch_status not null default 'upcoming',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date),
  constraint batches_course_level_fkey foreign key (course_id, level_id)
    references public.course_levels (course_id, level_id) on delete restrict,
  constraint batches_class_fkey foreign key (class_id, course_id, level_id)
    references public.classes (id, course_id, level_id) on delete restrict
);

create index batches_class_idx on public.batches (class_id, course_id, level_id);
create index batches_course_level_idx on public.batches (course_id, level_id);
create index batches_status_idx on public.batches (status);

-- A teacher is an account with the role "teacher". The functions check that.
create table public.batch_teachers (
  batch_id uuid not null references public.batches (id) on delete cascade,
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (batch_id, teacher_id)
);

create index batch_teachers_teacher_idx on public.batch_teachers (teacher_id);

-- Whoever leaves a batch keeps the row, with the date. So a batch that has ever
-- had students cannot be deleted.
create table public.batch_students (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches (id) on delete restrict,
  student_id uuid not null references public.students (id) on delete cascade,
  joined_on date not null,
  left_on date,
  created_at timestamptz not null default now(),
  check (left_on >= joined_on)
);

create unique index batch_students_current_key
  on public.batch_students (batch_id, student_id)
  where left_on is null;
create index batch_students_batch_idx on public.batch_students (batch_id);
create index batch_students_student_idx on public.batch_students (student_id);

-- The weekly timetable, in the local time of the institute.
create table public.batch_sessions (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches (id) on delete cascade,
  -- As in ISO 8601: 1 is Monday.
  weekday smallint not null check (weekday between 1 and 7),
  start_time time not null,
  end_time time not null,
  mode public.class_mode not null,
  location text check (char_length(btrim(location)) between 1 and 200),
  meeting_url text check (
    char_length(meeting_url) <= 500 and meeting_url ~ '^https://[^[:space:]]+$'
  ),
  check (end_time > start_time),
  check (
    (mode = 'physical' and location is not null and meeting_url is null)
    or (mode = 'online' and meeting_url is not null and location is null)
  ),
  unique (batch_id, weekday, start_time)
);

create trigger classes_set_updated_at
  before update on public.classes
  for each row execute function private.set_updated_at();
create trigger batches_set_updated_at
  before update on public.batches
  for each row execute function private.set_updated_at();

-- No policies and no privileges, as for students and courses: the API reaches these
-- tables only through the functions below, which check the caller's role.
alter table public.classes enable row level security;
alter table public.batches enable row level security;
alter table public.batch_teachers enable row level security;
alter table public.batch_students enable row level security;
alter table public.batch_sessions enable row level security;
revoke all on public.classes, public.batches, public.batch_teachers,
  public.batch_students, public.batch_sessions
  from public, anon, authenticated, service_role;

create view private.teacher_accounts as
select p.id, p.full_name, p.email, p.phone
from public.profiles p
where exists (
  select 1 from public.user_roles r where r.user_id = p.id and r.role = 'teacher'
);

-- Everyone who is or was in a batch. Staff are left out, as everywhere.
create view private.batch_member_details as
select m.*, s.full_name, s.student_number, s.email
from public.batch_students m
join private.student_accounts s on s.id = m.student_id;

-- Ends a function and takes back everything it did. The functions below catch it and
-- return {"problem": key}, which the app translates.
create function private.refuse(problem text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  raise exception '%', problem using errcode = 'NB001';
end;
$$;

-- Changes to batches happen one after the other. Otherwise two admins could together
-- exceed the capacity or book a teacher twice.
create function private.lock_batches()
returns void
language sql
volatile
set search_path = ''
as $$
  select pg_advisory_xact_lock(hashtext('public.batches'));
$$;

-- The rules that concern more than one row. Every function that could break them
-- calls this at the end.
create function private.verify_batch(checked_id uuid)
returns void
language plpgsql
stable
set search_path = ''
as $$
declare
  b public.batches;
begin
  select * into strict b from public.batches x where x.id = checked_id;

  if (
    select count(*) from private.batch_member_details m
    where m.batch_id = b.id and m.left_on is null
  ) > b.capacity then
    perform private.refuse('batchFull');
  end if;

  if exists (
    select 1
    from public.batch_sessions x
    join public.batch_sessions y
      on y.batch_id = x.batch_id and y.id <> x.id and y.weekday = x.weekday
      and y.start_time < x.end_time and x.start_time < y.end_time
    where x.batch_id = b.id
  ) then
    perform private.refuse('sessionsOverlap');
  end if;

  -- What has ended or was cancelled gets in nobody's way.
  if b.status not in ('upcoming', 'active') then
    return;
  end if;

  if exists (
    select 1
    from public.batch_students mine
    join public.batch_students other
      on other.student_id = mine.student_id and other.batch_id <> mine.batch_id
      and other.left_on is null
    join public.batches o on o.id = other.batch_id
    where mine.batch_id = b.id and mine.left_on is null
      and o.status in ('upcoming', 'active')
      and o.course_id = b.course_id and o.level_id = b.level_id
  ) then
    perform private.refuse('studentInOtherBatch');
  end if;

  if exists (
    select 1
    from public.batch_teachers mine
    join public.batch_teachers other
      on other.teacher_id = mine.teacher_id and other.batch_id <> mine.batch_id
    join public.batches o on o.id = other.batch_id
    join public.batch_sessions x on x.batch_id = b.id
    join public.batch_sessions y on y.batch_id = o.id and y.weekday = x.weekday
      and y.start_time < x.end_time and x.start_time < y.end_time
    where mine.batch_id = b.id
      and o.status in ('upcoming', 'active')
      and o.start_date <= b.end_date and b.start_date <= o.end_date
  ) then
    perform private.refuse('teacherBusy');
  end if;
end;
$$;

-- Refuses a course and level that new classes and batches cannot use.
create function private.require_open_course(wanted_course uuid, wanted_level uuid)
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.course_levels cl
    where cl.course_id = wanted_course and cl.level_id = wanted_level
  ) then
    perform private.refuse('levelNotInCourse');
  end if;
  if not exists (
    select 1 from public.courses c, public.levels l
    where c.id = wanted_course and c.status = 'active'
      and l.id = wanted_level and l.status = 'active'
  ) then
    perform private.refuse('courseUnavailable');
  end if;
end;
$$;

-- "course" and "level" of a class or a batch.
create function private.subject_to_json(shown_course uuid, shown_level uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'course', jsonb_build_object('id', c.id, 'name', c.name, 'code', c.code),
    'level', jsonb_build_object('id', l.id, 'name', l.name, 'code', l.code)
  )
  from public.courses c, public.levels l
  where c.id = shown_course and l.id = shown_level;
$$;

create function private.class_to_json(c public.classes)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id,
    'name', c.name,
    'code', c.code,
    'description', c.description,
    'status', c.status,
    'batches', (select count(*) from public.batches b where b.class_id = c.id),
    'openBatches', (
      select count(*) from public.batches b
      where b.class_id = c.id and b.status in ('upcoming', 'active')
    )
  ) || private.subject_to_json(c.course_id, c.level_id);
$$;

create function private.batch_to_json(b public.batches)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', b.id,
    'name', b.name,
    'code', b.code,
    'status', b.status,
    'startDate', b.start_date,
    'endDate', b.end_date,
    'capacity', b.capacity,
    'class', (
      select jsonb_build_object('id', c.id, 'name', c.name, 'code', c.code)
      from public.classes c where c.id = b.class_id
    ),
    'students', (
      select count(*) from private.batch_member_details m
      where m.batch_id = b.id and m.left_on is null
    ),
    -- Anyone, also someone who left. Then the batch cannot be deleted, nor its
    -- course and level changed.
    'hasRecords', exists (
      select 1 from public.batch_students m where m.batch_id = b.id
    ),
    'teachers', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', p.id,
            'name', p.full_name,
            'email', p.email,
            'phone', p.phone,
            -- False if the role was taken away later.
            'isTeacher', exists (
              select 1 from private.teacher_accounts a where a.id = p.id
            )
          )
          order by lower(p.full_name), p.id
        )
        from public.batch_teachers t
        join public.profiles p on p.id = t.teacher_id
        where t.batch_id = b.id
      ),
      '[]'
    ),
    'sessions', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', s.id,
            'weekday', s.weekday,
            'startTime', to_char(s.start_time, 'HH24:MI'),
            'endTime', to_char(s.end_time, 'HH24:MI'),
            'mode', s.mode,
            'location', s.location,
            'meetingUrl', s.meeting_url
          )
          order by s.weekday, s.start_time
        )
        from public.batch_sessions s
        where s.batch_id = b.id
      ),
      '[]'
    )
  ) || private.subject_to_json(b.course_id, b.level_id);
$$;

-- One page of classes, with the number of matches and the overall counts.
create function public.list_classes(
  search text default null,
  with_status public.catalog_status default null,
  for_course uuid default null,
  for_level uuid default null,
  sort_by text default 'name',
  descending boolean default false,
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
    keyed.code
  ), '{}')
  into found_ids
  from (
    select
      c.id,
      c.code,
      case sort_by
        when 'code' then c.code
        when 'status' then c.status::text
        when 'course' then lower(co.name)
        when 'batches' then ''
        else lower(c.name)
      end as text_key,
      case sort_by
        when 'course' then l.display_order
        when 'batches' then (
          select count(*) from public.batches b where b.class_id = c.id
        )
      end as number_key
    from public.classes c
    join public.courses co on co.id = c.course_id
    join public.levels l on l.id = c.level_id
    where (with_status is null or c.status = with_status)
      and (for_course is null or c.course_id = for_course)
      and (for_level is null or c.level_id = for_level)
      and position(
        needle in lower(concat_ws(E'\n', c.name, c.code, co.name, co.code, l.code))
      ) > 0
  ) keyed;

  shown_page := least(
    greatest(page_number, 1),
    greatest(ceil(cardinality(found_ids)::numeric / page_length)::integer, 1)
  );

  return (
    select jsonb_build_object(
      'items', (
        select coalesce(jsonb_agg(private.class_to_json(c) order by f.place), '[]')
        from unnest(found_ids) with ordinality as f (id, place)
        join public.classes c on c.id = f.id
        where f.place > (shown_page - 1)::bigint * page_length
          and f.place <= shown_page::bigint * page_length
      ),
      'matches', cardinality(found_ids),
      'page', shown_page,
      'total', count(*),
      'active', count(*) filter (where c.status = 'active'),
      'inactive', count(*) filter (where c.status = 'inactive'),
      'batches', (select count(*) from public.batches)
    )
    from public.classes c
  );
end;
$$;

-- Null if there is no such class.
create function public.get_class(class_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return (
    select private.class_to_json(c) from public.classes c where c.id = get_class.class_id
  );
end;
$$;

-- Creates a class, or replaces all details of an existing one. Returns {"id"}, or
-- {"problem"} and changes nothing. So do all functions below that change something.
create function public.save_class(class_id uuid, details jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved public.classes;
  wanted_course uuid;
  wanted_level uuid;
begin
  perform private.require_admin();
  perform private.lock_batches();

  wanted_course := (details ->> 'courseId')::uuid;
  wanted_level := (details ->> 'levelId')::uuid;

  if class_id is not null then
    select * into saved from public.classes c where c.id = save_class.class_id for update;
    if not found then
      perform private.refuse('classNotFound');
    end if;
  end if;
  if (saved.course_id, saved.level_id) is distinct from (wanted_course, wanted_level) then
    if exists (select 1 from public.batches b where b.class_id = saved.id) then
      perform private.refuse('classHasBatches');
    end if;
    perform private.require_open_course(wanted_course, wanted_level);
  end if;

  if saved.id is null then
    insert into public.classes (name, code, description, course_id, level_id, status)
    values (
      btrim(details ->> 'name'),
      upper(btrim(details ->> 'code')),
      nullif(btrim(details ->> 'description'), ''),
      wanted_course,
      wanted_level,
      (details ->> 'status')::public.catalog_status
    )
    returning * into saved;
  else
    update public.classes c
    set
      name = btrim(details ->> 'name'),
      code = upper(btrim(details ->> 'code')),
      description = nullif(btrim(details ->> 'description'), ''),
      course_id = wanted_course,
      level_id = wanted_level,
      status = (details ->> 'status')::public.catalog_status
    where c.id = saved.id;
  end if;
  return jsonb_build_object('id', saved.id);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
  when unique_violation then
    return jsonb_build_object('problem', 'classCodeTaken');
end;
$$;

-- An inactive class keeps its batches, but takes no new ones.
create function public.set_class_status(class_id uuid, new_status public.catalog_status)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  update public.classes c set status = new_status where c.id = set_class_status.class_id;
  if not found then
    return jsonb_build_object('problem', 'classNotFound');
  end if;
  return jsonb_build_object('id', class_id);
end;
$$;

-- Only a class without batches. Others can be deactivated.
create function public.delete_class(class_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  delete from public.classes c where c.id = delete_class.class_id;
  if not found then
    return jsonb_build_object('problem', 'classNotFound');
  end if;
  return jsonb_build_object('id', class_id);
exception
  when foreign_key_violation or restrict_violation then
    return jsonb_build_object('problem', 'classInUse');
end;
$$;

-- For the forms and filters: all courses that have levels, and all classes.
create function public.list_class_options()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return jsonb_build_object(
    'courses', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', o.id, 'name', o.name, 'code', o.code, 'status', o.status, 'levels', o.levels
          )
          order by lower(o.name)
        ),
        '[]'
      )
      from (
        select c.id, c.name, c.code, c.status, jsonb_agg(
          jsonb_build_object('id', l.id, 'name', l.name, 'code', l.code, 'status', l.status)
          order by l.display_order, l.code
        ) as levels
        from public.courses c
        join public.course_levels cl on cl.course_id = c.id
        join public.levels l on l.id = cl.level_id
        group by c.id
      ) o
    ),
    'classes', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', c.id, 'name', c.name, 'code', c.code, 'status', c.status,
            'courseId', c.course_id, 'levelId', c.level_id
          )
          order by lower(c.name), c.code
        ),
        '[]'
      )
      from public.classes c
    )
  );
end;
$$;

-- One page of batches, with the number of matches and the overall counts.
create function public.list_batches(
  search text default null,
  with_status public.batch_status default null,
  for_course uuid default null,
  for_level uuid default null,
  for_class uuid default null,
  sort_by text default 'start',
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
    keyed.code
  ), '{}')
  into found_ids
  from (
    select
      b.id,
      b.code,
      case sort_by
        when 'name' then lower(b.name)
        when 'code' then b.code
        when 'course' then lower(co.name)
        else ''
      end as text_key,
      case sort_by
        when 'name' then 0
        when 'code' then 0
        when 'course' then l.display_order
        -- In the order of the enum: upcoming, active, completed, cancelled.
        when 'status' then array_position(enum_range(null::public.batch_status), b.status)
        when 'students' then (
          select count(*) from private.batch_member_details m
          where m.batch_id = b.id and m.left_on is null
        )
        else b.start_date - date '1900-01-01'
      end as number_key
    from public.batches b
    join public.courses co on co.id = b.course_id
    join public.levels l on l.id = b.level_id
    left join public.classes c on c.id = b.class_id
    where (with_status is null or b.status = with_status)
      and (for_course is null or b.course_id = for_course)
      and (for_level is null or b.level_id = for_level)
      and (for_class is null or b.class_id = for_class)
      and position(
        needle in lower(concat_ws(
          E'\n', b.name, b.code, co.name, co.code, l.code, c.name, c.code,
          (
            select string_agg(p.full_name, E'\n')
            from public.batch_teachers t
            join public.profiles p on p.id = t.teacher_id
            where t.batch_id = b.id
          )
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
        select coalesce(jsonb_agg(private.batch_to_json(b) order by f.place), '[]')
        from unnest(found_ids) with ordinality as f (id, place)
        join public.batches b on b.id = f.id
        where f.place > (shown_page - 1)::bigint * page_length
          and f.place <= shown_page::bigint * page_length
      ),
      'matches', cardinality(found_ids),
      'page', shown_page,
      'upcoming', count(*) filter (where b.status = 'upcoming'),
      'active', count(*) filter (where b.status = 'active'),
      'completed', count(*) filter (where b.status = 'completed'),
      'cancelled', count(*) filter (where b.status = 'cancelled')
    )
    from public.batches b
  );
end;
$$;

-- Null if there is no such batch.
create function public.get_batch(batch_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return (
    select private.batch_to_json(b) from public.batches b where b.id = get_batch.batch_id
  );
end;
$$;

create function public.save_batch(batch_id uuid, details jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved public.batches;
  wanted_class uuid;
  wanted_course uuid;
  wanted_level uuid;
  wanted_capacity integer;
begin
  perform private.require_admin();
  perform private.lock_batches();

  wanted_class := nullif(details ->> 'classId', '')::uuid;
  wanted_course := (details ->> 'courseId')::uuid;
  wanted_level := (details ->> 'levelId')::uuid;
  wanted_capacity := (details ->> 'capacity')::integer;

  if batch_id is not null then
    select * into saved from public.batches b where b.id = save_batch.batch_id for update;
    if not found then
      perform private.refuse('batchNotFound');
    end if;
  end if;

  if (saved.course_id, saved.level_id) is distinct from (wanted_course, wanted_level) then
    if exists (select 1 from public.batch_students m where m.batch_id = saved.id) then
      perform private.refuse('batchHasRecords');
    end if;
    perform private.require_open_course(wanted_course, wanted_level);
  end if;
  if wanted_class is not null then
    if not exists (
      select 1 from public.classes c
      where c.id = wanted_class
        and (c.status = 'active' or wanted_class is not distinct from saved.class_id)
    ) then
      perform private.refuse('classUnavailable');
    end if;
    if not exists (
      select 1 from public.classes c
      where c.id = wanted_class
        and c.course_id = wanted_course and c.level_id = wanted_level
    ) then
      perform private.refuse('classMismatch');
    end if;
  end if;
  if wanted_capacity < (
    select count(*) from private.batch_member_details m
    where m.batch_id = saved.id and m.left_on is null
  ) then
    perform private.refuse('capacityTooSmall');
  end if;

  if saved.id is null then
    insert into public.batches (
      name, code, class_id, course_id, level_id, start_date, end_date, capacity, status
    )
    values (
      btrim(details ->> 'name'),
      upper(btrim(details ->> 'code')),
      wanted_class,
      wanted_course,
      wanted_level,
      (details ->> 'startDate')::date,
      (details ->> 'endDate')::date,
      wanted_capacity,
      (details ->> 'status')::public.batch_status
    )
    returning * into saved;
  else
    update public.batches b
    set
      name = btrim(details ->> 'name'),
      code = upper(btrim(details ->> 'code')),
      class_id = wanted_class,
      course_id = wanted_course,
      level_id = wanted_level,
      start_date = (details ->> 'startDate')::date,
      end_date = (details ->> 'endDate')::date,
      capacity = wanted_capacity,
      status = (details ->> 'status')::public.batch_status
    where b.id = saved.id;
  end if;
  -- New dates or a reopened batch can clash with other batches.
  perform private.verify_batch(saved.id);
  return jsonb_build_object('id', saved.id);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
  when unique_violation then
    return jsonb_build_object('problem', 'batchCodeTaken');
end;
$$;

-- Only a batch that never had students. Others can be cancelled.
create function public.delete_batch(batch_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  delete from public.batches b where b.id = delete_batch.batch_id;
  if not found then
    return jsonb_build_object('problem', 'batchNotFound');
  end if;
  return jsonb_build_object('id', batch_id);
exception
  when foreign_key_violation or restrict_violation then
    return jsonb_build_object('problem', 'batchInUse');
end;
$$;

-- Everyone who can be assigned to a batch.
create function public.list_teachers()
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
        jsonb_build_object(
          'id', a.id,
          'name', a.full_name,
          'email', a.email,
          'phone', a.phone,
          'openBatches', (
            select count(*)
            from public.batch_teachers t
            join public.batches b on b.id = t.batch_id
            where t.teacher_id = a.id and b.status in ('upcoming', 'active')
          )
        )
        order by lower(a.full_name), a.id
      ),
      '[]'
    )
    from private.teacher_accounts a
  );
end;
$$;

-- Replaces the teachers of a batch. An empty list is allowed.
create function public.save_batch_teachers(batch_id uuid, teacher_ids uuid[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  wanted uuid[] := array(select distinct w.id from unnest(teacher_ids) as w (id));
begin
  perform private.require_admin();
  perform private.lock_batches();

  if not exists (
    select 1 from public.batches b where b.id = save_batch_teachers.batch_id
  ) then
    perform private.refuse('batchNotFound');
  end if;
  if exists (
    select 1 from unnest(wanted) as w (id)
    where not exists (select 1 from private.teacher_accounts a where a.id = w.id)
  ) then
    perform private.refuse('teacherUnavailable');
  end if;

  delete from public.batch_teachers t
  where t.batch_id = save_batch_teachers.batch_id and t.teacher_id <> all (wanted);
  insert into public.batch_teachers (batch_id, teacher_id)
  select save_batch_teachers.batch_id, w.id from unnest(wanted) as w (id)
  on conflict do nothing;

  perform private.verify_batch(save_batch_teachers.batch_id);
  return jsonb_build_object('id', save_batch_teachers.batch_id);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
end;
$$;

-- Replaces the whole timetable of a batch.
create function public.save_batch_sessions(batch_id uuid, sessions jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  perform private.lock_batches();

  if not exists (
    select 1 from public.batches b where b.id = save_batch_sessions.batch_id
  ) then
    perform private.refuse('batchNotFound');
  end if;

  delete from public.batch_sessions s where s.batch_id = save_batch_sessions.batch_id;
  insert into public.batch_sessions (
    batch_id, weekday, start_time, end_time, mode, location, meeting_url
  )
  select
    save_batch_sessions.batch_id,
    (entry ->> 'weekday')::smallint,
    (entry ->> 'startTime')::time,
    (entry ->> 'endTime')::time,
    (entry ->> 'mode')::public.class_mode,
    -- Only what belongs to the mode.
    case when entry ->> 'mode' = 'physical' then nullif(btrim(entry ->> 'location'), '') end,
    case when entry ->> 'mode' = 'online' then nullif(btrim(entry ->> 'meetingUrl'), '') end
  from jsonb_array_elements(sessions) as entry;

  perform private.verify_batch(save_batch_sessions.batch_id);
  return jsonb_build_object('id', save_batch_sessions.batch_id);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
  when unique_violation then
    return jsonb_build_object('problem', 'sessionsOverlap');
end;
$$;

-- Everyone who is in the batch, then those who left.
create function public.list_batch_students(
  batch_id uuid,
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

  select count(*) into matches
  from private.batch_member_details m
  where m.batch_id = list_batch_students.batch_id;

  shown_page := least(
    greatest(page_number, 1),
    greatest(ceil(matches::numeric / page_length)::integer, 1)
  );

  return jsonb_build_object(
    'matches', matches,
    'page', shown_page,
    'items', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', r.id,
            'joinedOn', r.joined_on,
            'leftOn', r.left_on,
            'student', jsonb_build_object(
              'id', r.student_id,
              'name', r.full_name,
              'number', r.student_number,
              'email', r.email
            )
          )
          order by r.place
        ),
        '[]'
      )
      from (
        select m.*, row_number() over (
          order by m.left_on desc nulls first, lower(m.full_name), m.student_number, m.id
        ) as place
        from private.batch_member_details m
        where m.batch_id = list_batch_students.batch_id
      ) r
      where r.place > (shown_page - 1)::bigint * page_length
        and r.place <= shown_page::bigint * page_length
    )
  );
end;
$$;

-- The first 20 students who match the search and can join the batch.
create function public.find_batch_candidates(batch_id uuid, search text default null)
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
          'id', r.id,
          'name', r.full_name,
          'number', r.student_number,
          'email', r.email,
          'isEnrolled', r.is_enrolled
        )
        order by r.is_enrolled desc, lower(r.full_name), r.student_number
      ),
      '[]'
    )
    from (
      select s.id, s.full_name, s.student_number, s.email, e.is_enrolled
      from public.batches b
      cross join private.student_accounts s
      cross join lateral (
        select exists (
          select 1 from public.enrollments x
          where x.student_id = s.id and x.status in ('pending', 'active')
            and x.course_id = b.course_id and x.level_id = b.level_id
        ) as is_enrolled
      ) e
      where b.id = find_batch_candidates.batch_id
        and s.status <> 'inactive'
        and position(
          needle in lower(concat_ws(E'\n', s.full_name, s.student_number, s.email))
        ) > 0
        -- Not in this batch, nor in another current one for the same course and level.
        and not exists (
          select 1
          from public.batch_students m
          join public.batches o on o.id = m.batch_id
          where m.student_id = s.id and m.left_on is null and (
            o.id = b.id or (
              o.status in ('upcoming', 'active')
              and o.course_id = b.course_id and o.level_id = b.level_id
            )
          )
        )
      order by e.is_enrolled desc, lower(s.full_name), s.student_number
      limit 20
    ) r
  );
end;
$$;

-- Adds all of them or nobody. Whoever has no pending or active enrollment in the
-- course and level gets one, so that a batch never has students outside its course.
create function public.add_batch_students(
  batch_id uuid,
  student_ids uuid[],
  joined_on date
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.batches;
  added uuid;
begin
  perform private.require_admin();
  perform private.lock_batches();

  select * into b from public.batches x where x.id = add_batch_students.batch_id;
  if not found then
    perform private.refuse('batchNotFound');
  end if;
  if b.status not in ('upcoming', 'active') then
    perform private.refuse('batchClosed');
  end if;

  for added in select distinct w.id from unnest(student_ids) as w (id) loop
    if not exists (
      select 1 from private.student_accounts s
      where s.id = added and s.status <> 'inactive'
    ) then
      perform private.refuse('studentUnavailable');
    end if;
    if not exists (
      select 1 from public.enrollments e
      where e.student_id = added and e.status in ('pending', 'active')
        and e.course_id = b.course_id and e.level_id = b.level_id
    ) then
      perform private.require_open_course(b.course_id, b.level_id);
      insert into public.enrollments (
        student_id, course_id, level_id, enrollment_date, status
      )
      values (added, b.course_id, b.level_id, add_batch_students.joined_on, 'active');
    end if;
    insert into public.batch_students (batch_id, student_id, joined_on)
    values (b.id, added, add_batch_students.joined_on);
  end loop;

  perform private.verify_batch(b.id);
  return jsonb_build_object('id', b.id);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
  when unique_violation then
    return jsonb_build_object('problem', 'alreadyInBatch');
end;
$$;

-- The record stays with the date, and so does the enrollment in the course.
create function public.remove_batch_student(member_id uuid, left_on date)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  update public.batch_students m
  set left_on = greatest(m.joined_on, remove_batch_student.left_on)
  where m.id = member_id and m.left_on is null;
  if not found then
    return jsonb_build_object('problem', 'memberNotFound');
  end if;
  return jsonb_build_object('id', member_id);
end;
$$;

-- All batches of a student, current ones first.
create function public.list_student_batches(student_id uuid)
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
        jsonb_build_object(
          'id', m.id,
          'joinedOn', m.joined_on,
          'leftOn', m.left_on,
          'batch', private.batch_to_json(b)
        )
        order by m.left_on desc nulls first, b.start_date desc, b.code
      ),
      '[]'
    )
    from private.batch_member_details m
    join public.batches b on b.id = m.batch_id
    where m.student_id = list_student_batches.student_id
  );
end;
$$;

-- As before, but a class or batch also keeps a level in its course.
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
            -- With any enrollment, also an ended one, or with a class or batch, the
            -- level cannot be removed.
            'isUsed', exists (
              select 1 from public.enrollments e
              where e.course_id = c.id and e.level_id = l.id
            ) or exists (
              select 1 from public.classes x
              where x.course_id = c.id and x.level_id = l.id
            ) or exists (
              select 1 from public.batches b
              where b.course_id = c.id and b.level_id = l.id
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

-- As before, plus classes.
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
  public.list_classes(text, public.catalog_status, uuid, uuid, text, boolean, integer, integer),
  public.get_class(uuid),
  public.save_class(uuid, jsonb),
  public.set_class_status(uuid, public.catalog_status),
  public.delete_class(uuid),
  public.list_class_options(),
  public.list_batches(text, public.batch_status, uuid, uuid, uuid, text, boolean, integer, integer),
  public.get_batch(uuid),
  public.save_batch(uuid, jsonb),
  public.delete_batch(uuid),
  public.list_teachers(),
  public.save_batch_teachers(uuid, uuid[]),
  public.save_batch_sessions(uuid, jsonb),
  public.list_batch_students(uuid, integer, integer),
  public.find_batch_candidates(uuid, text),
  public.add_batch_students(uuid, uuid[], date),
  public.remove_batch_student(uuid, date),
  public.list_student_batches(uuid)
from public, anon, authenticated;

grant execute on function
  public.list_classes(text, public.catalog_status, uuid, uuid, text, boolean, integer, integer),
  public.get_class(uuid),
  public.save_class(uuid, jsonb),
  public.set_class_status(uuid, public.catalog_status),
  public.delete_class(uuid),
  public.list_class_options(),
  public.list_batches(text, public.batch_status, uuid, uuid, uuid, text, boolean, integer, integer),
  public.get_batch(uuid),
  public.save_batch(uuid, jsonb),
  public.delete_batch(uuid),
  public.list_teachers(),
  public.save_batch_teachers(uuid, uuid[]),
  public.save_batch_sessions(uuid, jsonb),
  public.list_batch_students(uuid, integer, integer),
  public.find_batch_candidates(uuid, text),
  public.add_batch_students(uuid, uuid[], date),
  public.remove_batch_student(uuid, date),
  public.list_student_batches(uuid)
to authenticated;

commit;
