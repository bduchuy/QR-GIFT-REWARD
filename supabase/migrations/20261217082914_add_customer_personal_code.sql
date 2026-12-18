create or replace function public.gen_personal_code() returns text language plpgsql set search_path=public as $$
declare chars constant text:='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; v text; i int; b bytea;
begin
 loop
  b:=uuid_send(gen_random_uuid()); v:='';
  for i in 0..7 loop v:=v||substr(chars,(get_byte(b,i)&31)+1,1); end loop;
  exit when not exists(select 1 from customers where personal_code=v);
 end loop;
 return v;
end;$$;
alter table public.customers add column if not exists personal_code text;
update public.customers set personal_code=public.gen_personal_code() where personal_code is null;
alter table public.customers alter column personal_code set default public.gen_personal_code();
alter table public.customers alter column personal_code set not null;
create unique index if not exists customers_personal_code_key on public.customers(personal_code);
revoke all on function public.gen_personal_code() from public;
create or replace function public.get_customer_by_token(p_token uuid) returns jsonb language sql security definer set search_path=public as $$ select jsonb_build_object('name',c.name,'gift_name',g.name,'created_at',c.created_at,'redeemed',c.redeemed,'code',c.personal_code) from customers c join gifts g on g.id=c.gift_id where c.qr_token=p_token $$;
revoke all on function public.get_customer_by_token(uuid) from public;
grant execute on function public.get_customer_by_token(uuid) to service_role;
