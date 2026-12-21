-- Phase 05: figures for the admin dashboard.
-- Only adds one function. It changes no table, policy or row.

begin;

-- Row Level Security lets people read only their own profile, and that stays so.
-- This function runs with the rights of its owner instead, therefore it checks
-- the caller's role itself and returns no more than the dashboard shows.
create function public.get_admin_dashboard(time_zone text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  this_month timestamp;
begin
  if not exists (
    select 1
    from public.user_roles
    where user_id = (select auth.uid()) and role in ('admin', 'super_admin')
  ) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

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
      )
    )
  );
end;
$$;

revoke all on function public.get_admin_dashboard(text) from public, anon, authenticated;
grant execute on function public.get_admin_dashboard(text) to authenticated;

commit;
