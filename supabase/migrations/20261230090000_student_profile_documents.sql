-- A fuller student profile (personal, academic and German language details, a photo)
-- and My Documents (uploads of certificates and other papers).
--
-- Like payments: the tables have row level security and no grants, files are in a
-- private bucket, and everything goes through functions that check the caller.

begin;

-- 1. More about the student ----------------------------------------------------------

alter table public.students
  add column name_with_initials text check (char_length(name_with_initials) <= 100),
  add column nationality text check (char_length(nationality) <= 80),
  add column whatsapp text check (whatsapp ~ '^\+[1-9][0-9]{7,14}$'),
  add column city text check (char_length(city) <= 80),
  add column district text check (char_length(district) <= 80),
  add column postal_code text check (char_length(postal_code) <= 20),
  add column country text check (char_length(country) <= 80),
  add column emergency_contact_relationship text
    check (char_length(emergency_contact_relationship) <= 60),
  add column highest_qualification text check (char_length(highest_qualification) <= 100),
  add column institution_name text check (char_length(institution_name) <= 150),
  add column ol_year smallint check (ol_year between 1950 and 2100),
  add column ol_results text check (char_length(ol_results) <= 300),
  add column al_year smallint check (al_year between 1950 and 2100),
  add column al_stream text check (char_length(al_stream) <= 80),
  add column al_results text check (char_length(al_results) <= 300),
  add column degree_details text check (char_length(degree_details) <= 1000),
  add column work_experience text check (char_length(work_experience) <= 2000),
  -- Object name in the private bucket "student-documents": "<student id>/photo-<id>.<ext>".
  add column photo_path text;

-- The columns above are not in the view private.student_accounts (it was made from
-- students.* earlier), so they are read from the table.
create function private.student_extras_json(student uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'nameWithInitials', s.name_with_initials,
    'nationality', s.nationality,
    'whatsapp', s.whatsapp,
    'city', s.city,
    'district', s.district,
    'postalCode', s.postal_code,
    'country', s.country,
    'emergencyContactRelationship', s.emergency_contact_relationship,
    'highestQualification', s.highest_qualification,
    'institutionName', s.institution_name,
    'olYear', s.ol_year,
    'olResults', s.ol_results,
    'alYear', s.al_year,
    'alStream', s.al_stream,
    'alResults', s.al_results,
    'degreeDetails', s.degree_details,
    'workExperience', s.work_experience,
    'photoPath', s.photo_path
  )
  from public.students s
  where s.id = student;
$$;

create or replace function public.get_my_profile()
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
      || private.student_extras_json(a.id)
    from private.student_accounts a
    where a.id = me
  );
end;
$$;

-- What students may change about themselves. Returns {"saved": true} or
-- {"problem": key}. Level, status, number and progress are not among them.
create or replace function public.save_my_profile(details jsonb)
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
    emergency_contact_phone = nullif(details ->> 'emergencyContactPhone', ''),
    name_with_initials = nullif(btrim(details ->> 'nameWithInitials'), ''),
    nationality = nullif(btrim(details ->> 'nationality'), ''),
    whatsapp = nullif(details ->> 'whatsapp', ''),
    city = nullif(btrim(details ->> 'city'), ''),
    district = nullif(btrim(details ->> 'district'), ''),
    postal_code = nullif(btrim(details ->> 'postalCode'), ''),
    country = nullif(btrim(details ->> 'country'), ''),
    emergency_contact_relationship =
      nullif(btrim(details ->> 'emergencyContactRelationship'), ''),
    highest_qualification = nullif(btrim(details ->> 'highestQualification'), ''),
    institution_name = nullif(btrim(details ->> 'institutionName'), ''),
    ol_year = nullif(details ->> 'olYear', '')::smallint,
    ol_results = nullif(btrim(details ->> 'olResults'), ''),
    al_year = nullif(details ->> 'alYear', '')::smallint,
    al_stream = nullif(btrim(details ->> 'alStream'), ''),
    al_results = nullif(btrim(details ->> 'alResults'), ''),
    degree_details = nullif(btrim(details ->> 'degreeDetails'), ''),
    work_experience = nullif(btrim(details ->> 'workExperience'), '')
  where id = me;

  return jsonb_build_object('saved', true);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
  when check_violation or not_null_violation or invalid_datetime_format
    or datetime_field_overflow or invalid_text_representation
    or numeric_value_out_of_range then
    return jsonb_build_object('problem', 'invalidInput');
end;
$$;

-- 2. Private storage for photos and documents ---------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'student-documents', 'student-documents', false, 5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- As for the slips: active students add files to their own folder, nobody can
-- overwrite or delete one.
create policy "Active students upload their own documents"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'student-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.get_my_student_status() = 'active'
  );

create policy "Students read their own documents, admins all"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'student-documents'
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

-- Only an uploaded image in the caller's own folder can become the photo.
create function public.set_my_photo(photo_path text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.my_student_id();
begin
  if not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'student-documents'
      and o.name = photo_path
      and (storage.foldername(o.name))[1] = me::text
      and storage.filename(o.name) like 'photo-%'
      and (o.metadata ->> 'mimetype') in ('image/jpeg', 'image/png', 'image/webp')
  ) then
    perform private.refuse('fileMissing');
  end if;

  update public.students s set photo_path = set_my_photo.photo_path where s.id = me;
  return jsonb_build_object('saved', true);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
end;
$$;

-- 3. My Documents -------------------------------------------------------------------

create type public.document_category as enum (
  'cv', 'passport', 'nic', 'ol_certificate', 'al_certificate',
  'degree_certificate', 'german_certificate', 'work_certificate', 'other'
);

create table public.student_documents (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  category public.document_category not null,
  -- What it is, when the category alone does not say, e.g. "BSc in IT".
  title text check (char_length(title) <= 100),
  -- Object name in the private bucket "student-documents": "<student id>/doc-<id>.<ext>".
  file_path text not null unique,
  file_name text not null check (char_length(file_name) between 1 and 200),
  file_type text,
  file_size bigint,
  uploaded_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index student_documents_student_idx
  on public.student_documents (student_id, category, uploaded_at desc);

create trigger student_documents_set_updated_at
  before update on public.student_documents
  for each row execute function private.set_updated_at();

alter table public.student_documents enable row level security;
revoke all on public.student_documents from public, anon, authenticated, service_role;

-- The caller's documents, newest first, with the path of each file.
create function public.get_my_documents()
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
        jsonb_build_object(
          'id', d.id,
          'category', d.category,
          'title', d.title,
          'fileName', d.file_name,
          'fileType', d.file_type,
          'fileSize', d.file_size,
          'filePath', d.file_path,
          'uploadedAt', d.uploaded_at
        )
        order by d.uploaded_at desc, d.id
      ),
      '[]'
    )
    from public.student_documents d
    where d.student_id = me
  );
end;
$$;

-- Records a file the caller has uploaded into their own folder. CV, passport, NIC and
-- the O/L and A/L certificates can be added once; replace them instead. Returns
-- {"id"} or {"problem": key}.
create function public.add_my_document(
  category text,
  file_path text,
  file_name text,
  title text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.my_student_id();
  kind public.document_category := category::public.document_category;
  object record;
  saved_id uuid;
begin
  select o.metadata ->> 'mimetype' as type, (o.metadata ->> 'size')::bigint as size
  into object
  from storage.objects o
  where o.bucket_id = 'student-documents'
    and o.name = file_path
    and (storage.foldername(o.name))[1] = me::text
    and storage.filename(o.name) like 'doc-%';
  if not found
    or exists (select 1 from public.student_documents d where d.file_path = add_my_document.file_path)
  then
    perform private.refuse('fileMissing');
  end if;

  if kind in ('cv', 'passport', 'nic', 'ol_certificate', 'al_certificate')
    and exists (
      select 1 from public.student_documents d where d.student_id = me and d.category = kind
    )
  then
    perform private.refuse('alreadyAdded');
  end if;
  if (select count(*) from public.student_documents d where d.student_id = me) >= 40 then
    perform private.refuse('tooMany');
  end if;

  insert into public.student_documents (
    student_id, category, title, file_path, file_name, file_type, file_size
  )
  values (
    me, kind, nullif(btrim(title), ''), file_path, btrim(file_name), object.type, object.size
  )
  returning id into saved_id;
  return jsonb_build_object('id', saved_id);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
  when check_violation or not_null_violation or invalid_text_representation then
    return jsonb_build_object('problem', 'invalidInput');
end;
$$;

-- Puts a new file in place of the one of a document. The old file stays in storage,
-- unused, because nobody may delete from the bucket.
create function public.replace_my_document(
  document_id uuid,
  file_path text,
  file_name text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := private.my_student_id();
  object record;
begin
  perform 1 from public.student_documents d
  where d.id = document_id and d.student_id = me
  for update;
  if not found then
    perform private.refuse('notFound');
  end if;

  select o.metadata ->> 'mimetype' as type, (o.metadata ->> 'size')::bigint as size
  into object
  from storage.objects o
  where o.bucket_id = 'student-documents'
    and o.name = file_path
    and (storage.foldername(o.name))[1] = me::text
    and storage.filename(o.name) like 'doc-%';
  if not found
    or exists (select 1 from public.student_documents d where d.file_path = replace_my_document.file_path)
  then
    perform private.refuse('fileMissing');
  end if;

  update public.student_documents d
  set
    file_path = replace_my_document.file_path,
    file_name = btrim(replace_my_document.file_name),
    file_type = object.type,
    file_size = object.size,
    uploaded_at = now()
  where d.id = document_id;
  return jsonb_build_object('saved', true);
exception
  when sqlstate 'NB001' then
    return jsonb_build_object('problem', sqlerrm);
  when check_violation or not_null_violation then
    return jsonb_build_object('problem', 'invalidInput');
end;
$$;

-- 4. Privileges ---------------------------------------------------------------------

revoke all on all functions in schema private from public, anon, authenticated;

revoke all on function
  public.set_my_photo(text),
  public.get_my_documents(),
  public.add_my_document(text, text, text, text),
  public.replace_my_document(uuid, text, text)
from public, anon, authenticated;

grant execute on function
  public.set_my_photo(text),
  public.get_my_documents(),
  public.add_my_document(text, text, text, text),
  public.replace_my_document(uuid, text, text)
to authenticated;

commit;
