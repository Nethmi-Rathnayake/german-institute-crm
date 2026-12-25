-- The reference number printed on the bank slip, so that a payment can be matched with
-- the institute's bank statement. Required for new payments; payments made before this
-- migration have none.

begin;

alter table public.payments
  add column reference_number text
  check (char_length(reference_number) between 3 and 50);

create or replace function private.payment_to_json(p public.payments)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'amount', p.amount,
    'currency', p.currency,
    'referenceNumber', p.reference_number,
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

-- Admins can also search by the reference number.
create or replace function private.find_payments(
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
      or position(term.needle in lower(coalesce(p.reference_number, ''))) > 0
    );
$$;

drop function public.submit_payment(numeric, text, text, text, uuid);

-- Records a slip the caller has uploaded into their own folder, with the reference
-- number from the slip. A corrected slip names the rejected payment it replaces.
-- Returns {"id"} or {"problem": key}.
create function public.submit_payment(
  amount numeric,
  slip_path text,
  slip_name text,
  slip_reference text,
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
  if char_length(btrim(coalesce(slip_reference, ''))) not between 3 and 50 then
    perform private.refuse('invalidInput');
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
    student_id, amount, reference_number, note, slip_path, slip_name, slip_type, slip_size,
    replaces_payment_id
  )
  values (
    me,
    round(amount, 2),
    btrim(slip_reference),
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

revoke all on function public.submit_payment(numeric, text, text, text, text, uuid)
  from public, anon, authenticated;
grant execute on function public.submit_payment(numeric, text, text, text, text, uuid)
  to authenticated;

commit;
