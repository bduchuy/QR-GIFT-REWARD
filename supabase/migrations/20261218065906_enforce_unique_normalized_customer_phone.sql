begin;

alter table public.customers
  add column if not exists phone_normalized text;

create or replace function public.normalize_vietnam_phone(p_phone text)
returns text
language plpgsql
immutable
set search_path = pg_catalog, public
as $$
declare
  v_phone text;
begin
  v_phone := regexp_replace(coalesce(p_phone, ''), '[[:space:].-]', '', 'g');

  if left(v_phone, 3) = '+84' then
    v_phone := '0' || substring(v_phone from 4);
  end if;

  if v_phone !~ '^0[0-9]{9,10}$' then
    return null;
  end if;

  return v_phone;
end;
$$;

-- Preserve every existing customer. In the rare case of legacy numbers that
-- normalize to the same value, the earliest customer receives the unique key.
with ranked as (
  select
    id,
    public.normalize_vietnam_phone(phone) as normalized_phone,
    row_number() over (
      partition by public.normalize_vietnam_phone(phone)
      order by created_at asc, id asc
    ) as row_num
  from public.customers
  where public.normalize_vietnam_phone(phone) is not null
)
update public.customers as c
set phone_normalized = case
  when ranked.row_num = 1 then ranked.normalized_phone
  else null
end
from ranked
where c.id = ranked.id;

create unique index if not exists customers_phone_normalized_uidx
  on public.customers (phone_normalized)
  where phone_normalized is not null;

create or replace function public.set_customer_normalized_phone()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
declare
  v_phone text;
begin
  v_phone := public.normalize_vietnam_phone(new.phone);
  if v_phone is null then
    raise exception 'PHONE_INVALID';
  end if;

  new.phone := v_phone;
  new.phone_normalized := v_phone;
  return new;
end;
$$;

drop trigger if exists customers_normalize_phone on public.customers;
create trigger customers_normalize_phone
before insert or update of phone on public.customers
for each row
execute function public.set_customer_normalized_phone();

create or replace function public.register_gift_customer(
  p_name text,
  p_phone text,
  p_gift_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_token uuid;
  v_phone text;
begin
  v_phone := public.normalize_vietnam_phone(p_phone);

  if v_phone is null then
    raise exception 'PHONE_INVALID';
  end if;

  if exists (
    select 1
    from public.customers
    where phone_normalized = v_phone
  ) then
    raise exception 'PHONE_EXISTS';
  end if;

  update public.gifts
  set stock = stock - 1
  where id = p_gift_id
    and active = true
    and stock > 0;

  if not found then
    raise exception 'GIFT_UNAVAILABLE';
  end if;

  insert into public.customers (name, phone, phone_normalized, gift_id)
  values (trim(p_name), v_phone, v_phone, p_gift_id)
  returning qr_token into v_token;

  return v_token;
exception
  when unique_violation then
    -- The unique normalized-phone index protects concurrent requests too.
    raise exception 'PHONE_EXISTS';
end;
$$;

-- This function is called by the server-side API using the service role key.
revoke all on function public.register_gift_customer(text, text, uuid) from public, anon, authenticated;
grant execute on function public.register_gift_customer(text, text, uuid) to service_role;

revoke all on function public.normalize_vietnam_phone(text) from public, anon, authenticated;
grant execute on function public.normalize_vietnam_phone(text) to service_role, postgres;

commit;
