-- Phase 07: courses, levels and enrollments.
-- Adds new objects and the six CEFR levels. It also replaces two functions, so
-- that students and the dashboard show courses. It changes no existing row.

begin;

create type public.catalog_status as enum ('active', 'inactive');
-- Separate from class_mode, because a student or a class is never "hybrid".
create type public.course_mode as enum ('physical', 'online', 'hybrid');
create type public.enrollment_status as enum ('pending', 'active', 'completed', 'cancelled');

create table public.levels (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  -- Always upper case, so that "a1" cannot exist beside "A1".
  code text not null
    constraint levels_code_key unique
    check (code = upper(code) and code ~ '^[A-Z0-9][A-Z0-9.+-]{0,9}$'),
  description text check (char_length(description) <= 500),
  display_order integer not null check (display_order between 1 and 999),
  estimated_weeks integer check (estimated_weeks between 1 and 260),
  status public.catalog_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  code text not null
    constraint courses_code_key unique
    check (code = upper(code) and code ~ '^[A-Z0-9][A-Z0-9._/-]{1,19}$'),
  short_description text not null check (char_length(btrim(short_description)) between 1 and 200),
  description text check (char_length(description) <= 5000),
  category text check (char_length(category) <= 60),
  duration_weeks integer not null check (duration_weeks between 1 and 260),
  fee numeric(12, 2) not null check (fee >= 0),
  currency text not null default 'LKR' check (currency ~ '^[A-Z]{3}$'),
  learning_mode public.course_mode not null,
  status public.catalog_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index courses_name_key on public.courses (lower(name));
create index courses_status_idx on public.courses (status);

create table public.course_levels (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  level_id uuid not null references public.levels (id) on delete restrict,
  created_at timestamptz not null default now(),
  -- Also the index for the levels of a course, and the target of enrollments.
  unique (course_id, level_id)
);

create index course_levels_level_idx on public.course_levels (level_id);

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  course_id uuid not null,
  level_id uuid not null,
  enrollment_date date not null check (enrollment_date >= '1900-01-01'),
  status public.enrollment_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- The level must belong to the course. This also keeps a level in the course,
  -- and the course itself, for as long as there are enrollments.
  constraint enrollments_course_level_fkey foreign key (course_id, level_id)
    references public.course_levels (course_id, level_id) on delete restrict
);

-- The same course and level again is fine once the earlier attempt has ended.
create unique index enrollments_open_key
  on public.enrollments (student_id, course_id, level_id)
  where status in ('pending', 'active');
create index enrollments_student_idx on public.enrollments (student_id);
create index enrollments_course_level_idx on public.enrollments (course_id, level_id);

create trigger levels_set_updated_at
  before update on public.levels
  for each row execute function private.set_updated_at();
create trigger courses_set_updated_at
  before update on public.courses
  for each row execute function private.set_updated_at();
create trigger enrollments_set_updated_at
  before update on public.enrollments
  for each row execute function private.set_updated_at();

-- No policies and no privileges, as for students: the API reaches these tables
-- only through the functions below, which check the caller's role. Nothing here
-- deletes a course, a level or an enrollment.
alter table public.levels enable row level security;
alter table public.courses enable row level security;
alter table public.course_levels enable row level security;
alter table public.enrollments enable row level security;
revoke all on public.levels, public.courses, public.course_levels, public.enrollments
  from public, anon, authenticated, service_role;

-- The duration stays empty, because it depends on the institute.
insert into public.levels (code, name, description, display_order)
values
  ('A1', 'Beginner', 'Understands and uses simple everyday phrases, and can introduce themselves.', 1),
  ('A2', 'Elementary', 'Manages short conversations about familiar topics such as family, shopping and work.', 2),
  ('B1', 'Intermediate', 'Handles most situations in daily life and travel, and describes experiences and plans.', 3),
  ('B2', 'Upper Intermediate', 'Follows complex texts and talks with native speakers fluently and spontaneously.', 4),
  ('C1', 'Advanced', 'Uses the language flexibly and effectively in social, academic and professional life.', 5),
  ('C2', 'Proficiency', 'Understands practically everything and expresses fine shades of meaning precisely.', 6)
on conflict (code) do nothing;

-- Enrollments with the names the screens show. Staff are left out, as everywhere.
create view private.enrollment_details as
select
  e.*,
  s.full_name,
  s.student_number,
  c.name as course_name,
  c.code as course_code,
  l.name as level_name,
  l.code as level_code,
  l.display_order as level_order
from public.enrollments e
join private.student_accounts s on s.id = e.student_id
join public.courses c on c.id = e.course_id
join public.levels l on l.id = e.level_id;

create function private.enrollment_to_json(e private.enrollment_details)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', e.id,
    'status', e.status,
    'enrollmentDate', e.enrollment_date,
    'student', jsonb_build_object(
      'id', e.student_id, 'name', e.full_name, 'number', e.student_number
    ),
    'course', jsonb_build_object(
      'id', e.course_id, 'name', e.course_name, 'code', e.course_code
    ),
    'level', jsonb_build_object(
      'id', e.level_id, 'name', e.level_name, 'code', e.level_code
    )
  );
$$;

create function private.course_to_json(c public.courses)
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
            -- With any enrollment, also an ended one, the level cannot be removed.
            'isUsed', exists (
              select 1 from public.enrollments e
              where e.course_id = c.id and e.level_id = l.id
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

-- One page of courses, with the number of matches and the overall counts.
create function public.list_courses(
  search text default null,
  with_status public.catalog_status default null,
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
  matches integer;
  shown_page integer;
  items jsonb;
begin
  perform private.require_admin();

  select count(*) into matches
  from public.courses c
  where (with_status is null or c.status = with_status)
    and position(needle in lower(concat_ws(E'\n', c.name, c.code, c.category))) > 0;

  shown_page := least(
    greatest(page_number, 1),
    greatest(ceil(matches::numeric / page_length)::integer, 1)
  );

  select coalesce(jsonb_agg(private.course_to_json(ranked.course) order by ranked.place), '[]')
  into items
  from (
    select keyed.course, row_number() over (
      order by
        case when descending then keyed.text_key end desc,
        case when not descending then keyed.text_key end,
        case when descending then keyed.number_key end desc,
        case when not descending then keyed.number_key end,
        (keyed.course).code
    ) as place
    from (
      select
        c as course,
        case sort_by
          when 'code' then c.code
          when 'status' then c.status::text
          -- Amounts in different currencies cannot be compared.
          when 'fee' then c.currency
          when 'duration' then ''
          when 'students' then ''
          else lower(c.name)
        end as text_key,
        case sort_by
          when 'fee' then c.fee
          when 'duration' then c.duration_weeks
          when 'students' then (
            select count(distinct e.student_id)
            from private.enrollment_details e
            where e.course_id = c.id and e.status = 'active'
          )
        end as number_key
      from public.courses c
      where (with_status is null or c.status = with_status)
        and position(needle in lower(concat_ws(E'\n', c.name, c.code, c.category))) > 0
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
      'active', count(*) filter (where c.status = 'active'),
      'inactive', count(*) filter (where c.status = 'inactive'),
      'students', (
        select count(distinct e.student_id)
        from private.enrollment_details e
        where e.status = 'active'
      )
    )
    from public.courses c
  );
end;
$$;

-- Null if there is no such course.
create function public.get_course(course_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return (
    select private.course_to_json(c) from public.courses c where c.id = get_course.course_id
  );
end;
$$;

-- Suggestions for the form.
create function public.list_course_categories()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return (
    select coalesce(jsonb_agg(distinct c.category), '[]')
    from public.courses c
    where c.category is not null
  );
end;
$$;

-- Creates a course, or replaces all details of an existing one, in one step with
-- its levels. Returns {"id"}, or {"problem"} and changes nothing.
create function public.save_course(course_id uuid, details jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved_id uuid := course_id;
  wanted uuid[];
  violated text;
begin
  perform private.require_admin();

  wanted := array(
    select distinct value::uuid from jsonb_array_elements_text(details -> 'levelIds')
  );

  if course_id is not null then
    perform 1 from public.courses c where c.id = saved_id for update;
    if not found then
      return jsonb_build_object('problem', 'courseNotFound');
    end if;
  end if;
  if cardinality(wanted) = 0 then
    return jsonb_build_object('problem', 'invalidInput');
  end if;
  -- An inactive level may stay in a course, but not be added to one.
  if exists (
    select 1
    from unnest(wanted) as w (id)
    left join public.levels l on l.id = w.id
    where l.id is null
      or (l.status = 'inactive' and not exists (
        select 1 from public.course_levels cl
        where cl.course_id = saved_id and cl.level_id = w.id
      ))
  ) then
    return jsonb_build_object('problem', 'levelUnavailable');
  end if;

  if saved_id is null then
    insert into public.courses (
      name, code, short_description, description, category, duration_weeks, fee,
      currency, learning_mode, status
    )
    values (
      btrim(details ->> 'name'),
      upper(btrim(details ->> 'code')),
      btrim(details ->> 'shortDescription'),
      nullif(btrim(details ->> 'description'), ''),
      nullif(btrim(details ->> 'category'), ''),
      (details ->> 'durationWeeks')::integer,
      (details ->> 'fee')::numeric,
      details ->> 'currency',
      (details ->> 'learningMode')::public.course_mode,
      (details ->> 'status')::public.catalog_status
    )
    returning id into saved_id;
  else
    update public.courses c
    set
      name = btrim(details ->> 'name'),
      code = upper(btrim(details ->> 'code')),
      short_description = btrim(details ->> 'shortDescription'),
      description = nullif(btrim(details ->> 'description'), ''),
      category = nullif(btrim(details ->> 'category'), ''),
      duration_weeks = (details ->> 'durationWeeks')::integer,
      fee = (details ->> 'fee')::numeric,
      currency = details ->> 'currency',
      learning_mode = (details ->> 'learningMode')::public.course_mode,
      status = (details ->> 'status')::public.catalog_status
    where c.id = saved_id;
  end if;

  delete from public.course_levels cl
  where cl.course_id = saved_id and cl.level_id <> all (wanted);
  insert into public.course_levels (course_id, level_id)
  select saved_id, w.id from unnest(wanted) as w (id)
  on conflict do nothing;

  return jsonb_build_object('id', saved_id);
exception
  when unique_violation then
    get stacked diagnostics violated = constraint_name;
    return jsonb_build_object(
      'problem',
      case violated when 'courses_name_key' then 'courseNameTaken' else 'courseCodeTaken' end
    );
  -- A level with enrollments cannot leave the course.
  when foreign_key_violation or restrict_violation then
    return jsonb_build_object('problem', 'levelInUse');
end;
$$;

-- Changes nothing else: levels and enrollments stay.
create function public.set_course_status(course_id uuid, new_status public.catalog_status)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  update public.courses c set status = new_status where c.id = set_course_status.course_id;
  return found;
end;
$$;

-- All levels that match, in display order. There are never many.
create function public.list_levels(
  search text default null,
  with_status public.catalog_status default null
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
          'id', l.id,
          'name', l.name,
          'code', l.code,
          'description', l.description,
          'displayOrder', l.display_order,
          'estimatedWeeks', l.estimated_weeks,
          'status', l.status,
          'courses', coalesce(
            (
              select jsonb_agg(
                jsonb_build_object('id', c.id, 'name', c.name, 'code', c.code)
                order by lower(c.name)
              )
              from public.course_levels cl
              join public.courses c on c.id = cl.course_id
              where cl.level_id = l.id
            ),
            '[]'
          )
        )
        order by l.display_order, l.code
      ),
      '[]'
    )
    from public.levels l
    where (with_status is null or l.status = with_status)
      and position(needle in lower(concat_ws(E'\n', l.name, l.code, l.description))) > 0
  );
end;
$$;

-- Creates or replaces a level. Returns {"id"} or {"problem"}.
create function public.save_level(level_id uuid, details jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved_id uuid := level_id;
begin
  perform private.require_admin();

  if saved_id is null then
    insert into public.levels (
      name, code, description, display_order, estimated_weeks, status
    )
    values (
      btrim(details ->> 'name'),
      upper(btrim(details ->> 'code')),
      nullif(btrim(details ->> 'description'), ''),
      (details ->> 'displayOrder')::integer,
      nullif(details ->> 'estimatedWeeks', '')::integer,
      (details ->> 'status')::public.catalog_status
    )
    returning id into saved_id;
  else
    update public.levels l
    set
      name = btrim(details ->> 'name'),
      code = upper(btrim(details ->> 'code')),
      description = nullif(btrim(details ->> 'description'), ''),
      display_order = (details ->> 'displayOrder')::integer,
      estimated_weeks = nullif(details ->> 'estimatedWeeks', '')::integer,
      status = (details ->> 'status')::public.catalog_status
    where l.id = saved_id;
    if not found then
      return jsonb_build_object('problem', 'levelNotFound');
    end if;
  end if;
  return jsonb_build_object('id', saved_id);
exception
  when unique_violation then
    return jsonb_build_object('problem', 'levelCodeTaken');
end;
$$;

-- An inactive level stays in its courses, but takes no new enrollments.
create function public.set_level_status(level_id uuid, new_status public.catalog_status)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  update public.levels l set status = new_status where l.id = set_level_status.level_id;
  return found;
end;
$$;

-- What a student can be enrolled in: active courses with their active levels.
create function public.list_enrollment_options()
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
          'id', o.id, 'name', o.name, 'code', o.code, 'levels', o.levels
        )
        order by lower(o.name)
      ),
      '[]'
    )
    from (
      select c.id, c.name, c.code, jsonb_agg(
        jsonb_build_object('id', l.id, 'name', l.name, 'code', l.code)
        order by l.display_order, l.code
      ) as levels
      from public.courses c
      join public.course_levels cl on cl.course_id = c.id
      join public.levels l on l.id = cl.level_id and l.status = 'active'
      where c.status = 'active'
      group by c.id
    ) o
  );
end;
$$;

-- Enrollments of one student or of one course, current ones first.
create function public.list_enrollments(
  for_student uuid default null,
  for_course uuid default null,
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
  from private.enrollment_details e
  where e.student_id = for_student or e.course_id = for_course;

  shown_page := least(
    greatest(page_number, 1),
    greatest(ceil(matches::numeric / page_length)::integer, 1)
  );

  return jsonb_build_object(
    'matches', matches,
    'page', shown_page,
    'items', (
      select coalesce(
        jsonb_agg(private.enrollment_to_json(ranked.enrollment) order by ranked.place), '[]'
      )
      from (
        select e as enrollment, row_number() over (
          order by
            array_position(
              array['active', 'pending', 'completed', 'cancelled'], e.status::text
            ),
            e.enrollment_date desc, e.created_at desc, e.id
        ) as place
        from private.enrollment_details e
        where e.student_id = for_student or e.course_id = for_course
      ) ranked
      where ranked.place > (shown_page - 1)::bigint * page_length
        and ranked.place <= shown_page::bigint * page_length
    )
  );
end;
$$;

-- Creates an enrollment, or changes the level, date and status of an existing one.
-- Its student and course never change. Returns {"id"} or {"problem"}.
create function public.save_enrollment(enrollment_id uuid, details jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  saved public.enrollments;
  wanted_level uuid;
  wanted_course uuid;
begin
  perform private.require_admin();

  wanted_level := (details ->> 'levelId')::uuid;

  if enrollment_id is null then
    wanted_course := (details ->> 'courseId')::uuid;
    if not exists (
      select 1 from private.student_accounts s where s.id = (details ->> 'studentId')::uuid
    ) then
      return jsonb_build_object('problem', 'studentNotFound');
    end if;
  else
    select * into saved from public.enrollments e where e.id = enrollment_id for update;
    if not found or not exists (
      select 1 from private.student_accounts s where s.id = saved.student_id
    ) then
      return jsonb_build_object('problem', 'enrollmentNotFound');
    end if;
    wanted_course := saved.course_id;
  end if;

  if not exists (
    select 1 from public.course_levels cl
    where cl.course_id = wanted_course and cl.level_id = wanted_level
  ) then
    return jsonb_build_object('problem', 'levelNotInCourse');
  end if;
  -- An existing enrollment can be completed or corrected even after its course or
  -- level was deactivated.
  if saved.level_id is distinct from wanted_level and not exists (
    select 1
    from public.courses c, public.levels l
    where c.id = wanted_course and c.status = 'active'
      and l.id = wanted_level and l.status = 'active'
  ) then
    return jsonb_build_object('problem', 'courseUnavailable');
  end if;

  if enrollment_id is null then
    insert into public.enrollments (
      student_id, course_id, level_id, enrollment_date, status
    )
    values (
      (details ->> 'studentId')::uuid,
      wanted_course,
      wanted_level,
      (details ->> 'enrollmentDate')::date,
      (details ->> 'status')::public.enrollment_status
    )
    returning * into saved;
  else
    update public.enrollments e
    set
      level_id = wanted_level,
      enrollment_date = (details ->> 'enrollmentDate')::date,
      status = (details ->> 'status')::public.enrollment_status
    where e.id = enrollment_id;
  end if;
  return jsonb_build_object('id', saved.id);
exception
  when unique_violation then
    return jsonb_build_object('problem', 'alreadyEnrolled');
  -- The level left the course in the same moment.
  when foreign_key_violation then
    return jsonb_build_object('problem', 'levelNotInCourse');
end;
$$;

-- As before, plus the current enrollments, for the list, the export and the profile.
create or replace function private.student_to_json(s private.student_accounts)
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
    'updatedAt', s.updated_at,
    'enrollments', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object('course', c.name, 'courseCode', c.code, 'level', l.code)
          order by e.status desc, e.enrollment_date desc, e.created_at desc
        ),
        '[]'
      )
      from public.enrollments e
      join public.courses c on c.id = e.course_id
      join public.levels l on l.id = e.level_id
      where e.student_id = s.id and e.status in ('pending', 'active')
    )
  );
$$;

-- As before, plus courses, levels and recent enrollments.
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
  public.list_courses(text, public.catalog_status, text, boolean, integer, integer),
  public.get_course(uuid),
  public.list_course_categories(),
  public.save_course(uuid, jsonb),
  public.set_course_status(uuid, public.catalog_status),
  public.list_levels(text, public.catalog_status),
  public.save_level(uuid, jsonb),
  public.set_level_status(uuid, public.catalog_status),
  public.list_enrollment_options(),
  public.list_enrollments(uuid, uuid, integer, integer),
  public.save_enrollment(uuid, jsonb)
from public, anon, authenticated;

grant execute on function
  public.list_courses(text, public.catalog_status, text, boolean, integer, integer),
  public.get_course(uuid),
  public.list_course_categories(),
  public.save_course(uuid, jsonb),
  public.set_course_status(uuid, public.catalog_status),
  public.list_levels(text, public.catalog_status),
  public.save_level(uuid, jsonb),
  public.set_level_status(uuid, public.catalog_status),
  public.list_enrollment_options(),
  public.list_enrollments(uuid, uuid, integer, integer),
  public.save_enrollment(uuid, jsonb)
to authenticated;

commit;
