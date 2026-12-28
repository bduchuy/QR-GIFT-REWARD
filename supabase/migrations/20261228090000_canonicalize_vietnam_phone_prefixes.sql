create or replace function public.normalize_vietnam_phone(p_phone text)
returns text
language plpgsql
immutable
set search_path = pg_catalog, public
as $$
declare
  v_phone text;
begin
  v_phone := regexp_replace(coalesce(p_phone, ''), '[[:space:].()-]', '', 'g');

  -- +84, 0084, 84 (kể cả còn thừa số 0 phía sau) đều quy về 0xxxxxxxxx.
  if v_phone ~ '^(\+84|0084)[0-9]+$' or v_phone ~ '^840?[0-9]{9,10}$' then
    v_phone := '0' || regexp_replace(v_phone, '^(\+84|0084|84)0?', '');
  end if;

  if v_phone !~ '^0[0-9]{9,10}$' then
    return null;
  end if;

  return v_phone;
end;
$$;
