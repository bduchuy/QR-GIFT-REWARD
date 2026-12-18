begin;

revoke all privileges on table public.customers from anon, authenticated;
revoke all privileges on table public.gifts from anon, authenticated;
grant select on table public.gifts to anon, authenticated;

revoke all on function public.register_gift_customer(text, text, uuid) from public, anon, authenticated;
grant execute on function public.register_gift_customer(text, text, uuid) to service_role;
revoke all on function public.get_customer_by_token(uuid) from public, anon, authenticated;
grant execute on function public.get_customer_by_token(uuid) to service_role;
revoke all on function public.redeem_gift(uuid) from public, anon, authenticated;
grant execute on function public.redeem_gift(uuid) to service_role;

alter function public.get_customer_by_token(uuid) set search_path = pg_catalog, public;
alter function public.redeem_gift(uuid) set search_path = pg_catalog, public;

create index if not exists customers_gift_id_idx on public.customers(gift_id);

commit;
