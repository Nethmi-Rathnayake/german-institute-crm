# Supabase setup

## 1. Run the migrations

Open the SQL Editor in the Supabase Dashboard and run each file in `migrations/`
once, oldest first. With the Supabase CLI, `supabase db push` does the same.

Never edit a migration that has been run. Add a new file instead.

### The simplification migration deletes data

`20261226090000_simplify_student_admin.sql` reduces the CRM to students, admins,
German levels, progress and bank slip payments. **Before running it, take a backup**
(Database > Backups, or `pg_dump`). It cannot be undone. It:

- copies each student's current level from their enrollments (the latest open one,
  otherwise the latest completed one);
- drops courses, course levels, enrollments, classes, batches, timetables, exams,
  registrations, results, grade rules and attendance, with all their data;
- removes the teacher role from every account (the accounts stay; people who
  registered keep the student role), and turns super_admin into admin;
- makes every pending student active, and drops the column `learning_mode`;
- creates the tables `payments` and `payment_events` and the private storage
  bucket `payment-slips` with its access rules.

It stops without changing anything if more than two accounts have the role admin or
super_admin. Take the role away from the others first (section 3).

Migrations 07 to 10 stay in the folder because they have run on existing databases.
On a new database, run all of them in order; the simplification removes what they
created.

## 2. Configure Auth

In **Authentication > URL Configuration**:

- Site URL: the address of the live website (`http://localhost:3000` until then).
- Redirect URLs, for every address the site runs on:
  - `http://localhost:3000/auth/confirm`
  - `http://localhost:3000/auth/recovery`
  - `http://localhost:3000/de/auth/confirm`
  - `http://localhost:3000/de/auth/recovery`

In **Authentication > Sign In / Providers > Email**: keep "Confirm email" on, and
set the password minimum to 8 characters with letters and digits, as in the forms.

Set up your own SMTP server under **Authentication > Emails**. The built-in email
service is for testing: it only delivers to members of your Supabase project and
sends very few emails per hour.

### Optional: links that work in any browser

By default, email links must be opened in the browser that requested them. To lift
that limit, change the link address in these email templates:

| Template       | Link address                                   |
| -------------- | ---------------------------------------------- |
| Confirm signup | `{{ .RedirectTo }}?token_hash={{ .TokenHash }}` |
| Reset password | `{{ .RedirectTo }}?token_hash={{ .TokenHash }}` |

## 3. Choose the two admins

There are two roles: `student` and `admin`. Everyone who registers becomes a
student. The admin role can only be assigned here, in the SQL Editor, and the
database refuses a third admin. Both admins have the same rights. The person
registers first; then run:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin' from public.profiles where email = 'person@example.com'
on conflict (user_id, role) do nothing;
```

It must report one inserted row. An admin keeps the student role from registration
but is no longer treated as a student. To see the admins, or to take the role away:

```sql
select p.email from public.user_roles r join public.profiles p on p.id = r.user_id
where r.role = 'admin';

delete from public.user_roles
where role = 'admin'
  and user_id = (select id from public.profiles where email = 'person@example.com');
```

The app needs no Supabase secret key. If `.env.local` still has
`SUPABASE_SECRET_KEY` from an earlier version, delete that line.

Both take effect the next time that person opens a page.
