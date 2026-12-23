-- Announcements: admins write them, save them as drafts, publish, unpublish and
-- delete them. Active students read the published ones, newest first.
--
-- Like students and payments, the table has row level security with no policies and
-- no grants, so nobody reaches it through the API. Everything goes through the
-- security definer functions below, which check the caller themselves:
-- private.require_admin() for admins, private.my_student_id() for active students.
-- A student function never returns a draft.
--
-- Adds a table, a type and functions. Changes and deletes nothing else.

begin;

create type public.announcement_status as enum ('draft', 'published');

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  content text not null check (char_length(btrim(content)) between 1 and 10000),
  -- The date shown with the announcement, chosen by the admin.
  announcement_date date not null,
  status public.announcement_status not null default 'draft',
  -- When it was last published. Null while it is a draft.
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint announcements_published_check
    check ((status = 'published') = (published_at is not null))
);

create index announcements_status_idx
  on public.announcements (status, announcement_date desc, created_at desc);

create trigger announcements_set_updated_at
  before update on public.announcements
  for each row execute function private.set_updated_at();

alter table public.announcements enable row level security;
revoke all on public.announcements from public, anon, authenticated, service_role;

create function private.announcement_to_json(a public.announcements)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', a.id,
    'title', a.title,
    'content', a.content,
    'announcementDate', a.announcement_date,
    'status', a.status,
    'publishedAt', a.published_at,
    'createdAt', a.created_at,
    'updatedAt', a.updated_at,
    'createdBy', (select p.full_name from public.profiles p where p.id = a.created_by),
    'updatedBy', (select p.full_name from public.profiles p where p.id = a.updated_by)
  );
$$;

-- What a student sees: never the status, nor which admin wrote it.
create function private.my_announcement_to_json(a public.announcements)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', a.id,
    'title', a.title,
    'content', a.content,
    'announcementDate', a.announcement_date,
    'publishedAt', a.published_at,
    'updatedAt', a.updated_at
  );
$$;

-- Announcements whose title or content contains the search term.
create function private.find_announcements(
  search text,
  with_status public.announcement_status
)
returns setof public.announcements
language sql
stable
set search_path = ''
as $$
  with term as (select lower(btrim(coalesce(search, ''))) as needle)
  select a.*
  from public.announcements a
  cross join term
  where (with_status is null or a.status = with_status)
    and (
      position(term.needle in lower(a.title)) > 0
      or position(term.needle in lower(a.content)) > 0
    );
$$;

-- Admins: one page of announcements, newest first, with the count of each status.
create function public.list_announcements(
  search text default null,
  with_status public.announcement_status default null,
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

  select count(*) into matches from private.find_announcements(search, with_status);
  shown_page := least(
    greatest(page_number, 1),
    greatest(ceil(matches::numeric / page_length)::integer, 1)
  );

  return jsonb_build_object(
    'items', (
      select coalesce(jsonb_agg(paged.item order by paged.place), '[]')
      from (
        select
          row_number() over (
            order by f.announcement_date desc, f.created_at desc, f.id
          ) as place,
          private.announcement_to_json(f) as item
        from private.find_announcements(search, with_status) as f
        order by f.announcement_date desc, f.created_at desc, f.id
        offset (shown_page - 1)::bigint * page_length
        limit page_length
      ) paged
    ),
    'matches', matches,
    'page', shown_page,
    'drafts', (select count(*) from public.announcements a where a.status = 'draft'),
    'published', (select count(*) from public.announcements a where a.status = 'published')
  );
end;
$$;

-- Admins: one announcement, draft or published. Null if not found.
create function public.get_announcement(announcement_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return (
    select private.announcement_to_json(a)
    from public.announcements a
    where a.id = announcement_id
  );
end;
$$;

-- Admins: creates an announcement (without an id) or changes one, as a draft or
-- published. Records who did it. Returns {"id"} or {"problem": key}.
create function public.save_announcement(
  title text,
  content text,
  announcement_date date,
  new_status public.announcement_status,
  announcement_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  saved_id uuid;
begin
  perform private.require_admin();
  if new_status is null or save_announcement.announcement_date is null
    or coalesce(btrim(save_announcement.title), '') = ''
    or coalesce(btrim(save_announcement.content), '') = '' then
    perform private.refuse('invalidInput');
  end if;

  if announcement_id is null then
    insert into public.announcements (
      title, content, announcement_date, status, published_at, created_by, updated_by
    )
    values (
      btrim(save_announcement.title),
      btrim(save_announcement.content),
      save_announcement.announcement_date,
      new_status,
      case when new_status = 'published' then now() end,
      me,
      me
    )
    returning id into saved_id;
  else
    update public.announcements a
    set
      title = btrim(save_announcement.title),
      content = btrim(save_announcement.content),
      announcement_date = save_announcement.announcement_date,
      status = new_status,
      -- Publishing again keeps the first time; unpublishing clears it.
      published_at = case when new_status = 'published' then coalesce(a.published_at, now()) end,
      updated_by = me
    where a.id = announcement_id
    returning a.id into saved_id;
    if saved_id is null then
      perform private.refuse('notFound');
    end if;
  end if;
  return jsonb_build_object('id', saved_id);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
  when check_violation or not_null_violation then
    return jsonb_build_object('problem', 'invalidInput');
end;
$$;

-- Admins: publishes or unpublishes. Returns {"saved": true} or {"problem": key}.
create function public.set_announcement_status(
  announcement_id uuid,
  new_status public.announcement_status
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_status public.announcement_status;
begin
  perform private.require_admin();
  select a.status into current_status
  from public.announcements a
  where a.id = announcement_id
  for update;

  if current_status is null then
    perform private.refuse('notFound');
  end if;
  if new_status is null then
    perform private.refuse('invalidInput');
  end if;
  if new_status = current_status then
    perform private.refuse('unchanged');
  end if;

  update public.announcements a
  set
    status = new_status,
    published_at = case when new_status = 'published' then now() end,
    updated_by = (select auth.uid())
  where a.id = announcement_id;
  return jsonb_build_object('saved', true);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
end;
$$;

-- Admins: deletes an announcement for good. Returns {"saved": true} or {"problem"}.
create function public.delete_announcement(announcement_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  delete from public.announcements a where a.id = announcement_id;
  if not found then
    perform private.refuse('notFound');
  end if;
  return jsonb_build_object('saved', true);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
end;
$$;

-- Active students: the published announcements, newest first. All of them, or the
-- newest max_count.
create function public.get_my_announcements(max_count integer default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.my_student_id();
  return (
    select coalesce(jsonb_agg(n.item order by n.place), '[]')
    from (
      select
        private.my_announcement_to_json(a) as item,
        row_number() over (
          order by a.announcement_date desc, a.published_at desc, a.id
        ) as place
      from public.announcements a
      where a.status = 'published'
      order by a.announcement_date desc, a.published_at desc, a.id
      limit case when max_count is null then null else greatest(max_count, 0) end
    ) n
  );
end;
$$;

-- Active students: one published announcement. Null for a draft or a missing one,
-- so that a student cannot tell them apart.
create function public.get_my_announcement(announcement_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.my_student_id();
  return (
    select private.my_announcement_to_json(a)
    from public.announcements a
    where a.id = announcement_id and a.status = 'published'
  );
end;
$$;

-- Privileges -----------------------------------------------------------------------

revoke all on function
  private.announcement_to_json(public.announcements),
  private.my_announcement_to_json(public.announcements),
  private.find_announcements(text, public.announcement_status)
from public, anon, authenticated;

revoke all on function
  public.list_announcements(text, public.announcement_status, integer, integer),
  public.get_announcement(uuid),
  public.save_announcement(text, text, date, public.announcement_status, uuid),
  public.set_announcement_status(uuid, public.announcement_status),
  public.delete_announcement(uuid),
  public.get_my_announcements(integer),
  public.get_my_announcement(uuid)
from public, anon, authenticated;

grant execute on function
  public.list_announcements(text, public.announcement_status, integer, integer),
  public.get_announcement(uuid),
  public.save_announcement(text, text, date, public.announcement_status, uuid),
  public.set_announcement_status(uuid, public.announcement_status),
  public.delete_announcement(uuid),
  public.get_my_announcements(integer),
  public.get_my_announcement(uuid)
to authenticated;

commit;
