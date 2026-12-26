create table if not exists public.showrooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9-]{2,60}$'),
  name text not null check (char_length(name) between 2 and 100),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Chỉ server (service role) được truy cập.
alter table public.showrooms enable row level security;
revoke all privileges on table public.showrooms from anon, authenticated;
grant all privileges on table public.showrooms to service_role;

insert into public.showrooms (code, name, sort_order) values
  ('tien-giang', 'Showroom Tiền Giang', 1),
  ('can-tho', 'Showroom Cần Thơ', 2),
  ('go-dau', 'Showroom Gò Dầu', 3),
  ('811-tran-hung-dao', 'Showroom 811 Trần Hưng Đạo', 4),
  ('40-pham-ngoc-thach', 'Showroom 40 Phạm Ngọc Thạch', 5),
  ('quang-trung', 'Showroom Quang Trung', 6),
  ('bao-loc-center', 'Showroom Bảo Lộc Center', 7),
  ('bvdk-qt-hue', 'Showroom BVĐK QT Huế', 8),
  ('da-nang', 'Showroom Đà Nẵng', 9),
  ('47-le-thanh-ton', 'Showroom 47 Lê Thánh Tôn', 10),
  ('pho-hue-ha-noi', 'Showroom Phố Huế (Hà Nội)', 11)
on conflict (code) do nothing;

alter table public.customers
  add column if not exists showroom_id uuid references public.showrooms(id);
create index if not exists customers_showroom_id_idx on public.customers (showroom_id);

-- Thêm tham số p_showroom_code (có mặc định, nên lời gọi 3 tham số cũ vẫn chạy).
drop function if exists public.register_gift_customer(text, text, uuid);

create or replace function public.register_gift_customer(
  p_name text,
  p_phone text,
  p_gift_id uuid,
  p_showroom_code text default null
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

  if exists (select 1 from public.customers where phone_normalized = v_phone) then
    raise exception 'PHONE_EXISTS';
  end if;

  update public.gifts
  set stock = stock - 1
  where id = p_gift_id and active = true and stock > 0;
  if not found then
    raise exception 'GIFT_UNAVAILABLE';
  end if;

  insert into public.customers (name, phone, phone_normalized, gift_id, showroom_id)
  values (
    trim(p_name), v_phone, v_phone, p_gift_id,
    (select id from public.showrooms where code = p_showroom_code and active)
  )
  returning qr_token into v_token;

  return v_token;
exception
  when unique_violation then
    raise exception 'PHONE_EXISTS';
end;
$$;

revoke all on function public.register_gift_customer(text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.register_gift_customer(text, text, uuid, text) to service_role;
