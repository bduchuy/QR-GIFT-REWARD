create extension if not exists pgcrypto;
create table if not exists public.gifts(id uuid primary key default gen_random_uuid(),name text not null,description text not null default '',stock integer not null default 0 check(stock>=0),active boolean not null default true,sort_order integer not null default 0,created_at timestamptz not null default now());
create table if not exists public.customers(id uuid primary key default gen_random_uuid(),name text not null check(char_length(name) between 2 and 100),phone text not null unique,gift_id uuid not null references public.gifts(id),qr_token uuid not null unique default gen_random_uuid(),redeemed boolean not null default false,redeemed_at timestamptz,created_at timestamptz not null default now());
create index if not exists customers_created_at_idx on public.customers(created_at desc);
insert into public.gifts(name,description,stock,sort_order) select v.name,v.description,v.stock,v.sort_order from (values ('Bình giữ nhiệt','Thiết kế tiện dụng, đồng hành mỗi ngày.',100,1),('Túi canvas','Gọn nhẹ, thân thiện và dễ phối đồ.',100,2),('Voucher ưu đãi','Ưu đãi dành riêng cho khách tham gia.',100,3),('Bộ quà đặc biệt','Một món quà nhỏ với nhiều bất ngờ.',50,4)) v(name,description,stock,sort_order) where not exists(select 1 from public.gifts);
alter table public.gifts enable row level security;alter table public.customers enable row level security;
drop policy if exists "Public can view active gifts" on public.gifts;
create policy "Public can view active gifts" on public.gifts for select to anon,authenticated using(active=true);
create or replace function public.register_gift_customer(p_name text,p_phone text,p_gift_id uuid) returns uuid language plpgsql security definer set search_path=public as $$ declare v_token uuid; begin if exists(select 1 from customers where phone=p_phone) then raise exception 'PHONE_EXISTS';end if;update gifts set stock=stock-1 where id=p_gift_id and active=true and stock>0;if not found then raise exception 'GIFT_UNAVAILABLE';end if;insert into customers(name,phone,gift_id) values(trim(p_name),p_phone,p_gift_id) returning qr_token into v_token;return v_token;exception when unique_violation then raise exception 'PHONE_EXISTS';end;$$;
create or replace function public.get_customer_by_token(p_token uuid) returns jsonb language sql security definer set search_path=public as $$ select jsonb_build_object('name',c.name,'gift_name',g.name,'created_at',c.created_at,'redeemed',c.redeemed) from customers c join gifts g on g.id=c.gift_id where c.qr_token=p_token $$;
revoke all on function public.register_gift_customer(text,text,uuid) from public;grant execute on function public.register_gift_customer(text,text,uuid) to service_role;revoke all on function public.get_customer_by_token(uuid) from public;grant execute on function public.get_customer_by_token(uuid) to service_role;

create or replace function public.redeem_gift(p_token uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_customer customers%rowtype; v_gift gifts%rowtype;
begin
 select * into v_customer from customers where qr_token=p_token for update;
 if not found then raise exception 'INVALID_QR'; end if;
 if v_customer.redeemed then raise exception 'ALREADY_REDEEMED'; end if;
 update customers set redeemed=true,redeemed_at=now() where id=v_customer.id;
 select * into v_gift from gifts where id=v_customer.gift_id;
 return jsonb_build_object('id',v_customer.id,'name',v_customer.name,'phone',v_customer.phone,'gift_name',v_gift.name,'redeemed',true);
end;$$;
revoke all on function public.redeem_gift(uuid) from public;
grant execute on function public.redeem_gift(uuid) to service_role;
