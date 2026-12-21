-- Capitalizes the first letter of each word of the names already stored, as the app
-- now does for new and edited names (capitalizeName in src/lib/names.ts):
-- "nethmi rathnayake" becomes "Nethmi Rathnayake". A word starts at the beginning of
-- the name, after a space or after a hyphen. All other letters stay as entered, so
-- "McDonald" stays "McDonald"; scripts without capital letters stay unchanged.
--
-- Only public.profiles.full_name changes, and only in rows where the result differs.
-- Its updated_at trigger records the change. No row is deleted.
--
-- To see what would change before running it:
--
--   select full_name from public.profiles
--   where full_name ~ '(^|[[:space:]-])[[:lower:]]';

create function private.capitalize_name(given text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  result text := '';
  letter text;
  capital text;
  starts_word boolean := true;
begin
  for i in 1 .. char_length(given) loop
    letter := substr(given, i, 1);
    capital := upper(letter);
    -- A letter whose capital takes more than one letter stays as it is.
    result := result || case when starts_word and char_length(capital) = 1 then capital else letter end;
    starts_word := letter ~ '[[:space:]-]';
  end loop;
  return result;
end;
$$;

update public.profiles
set full_name = private.capitalize_name(full_name)
where full_name is distinct from private.capitalize_name(full_name);

-- Needed only for this update.
drop function private.capitalize_name(text);
