-- Run after the migration with Supabase CLI: supabase test db
create extension if not exists pgtap with schema extensions;
begin;
select plan(12);

-- Seed one hidden row so the visitor RLS policy is tested against real data.
insert into public.products(id, name, category_id, subcategory_id, price, stock, active)
values ('pgtap-hidden', 'pgTAP hidden product', 'panjabi', 'panjabi-solid', 1, '{}'::jsonb, false);

select ok(has_table_privilege('anon', 'public.categories', 'select'), 'visitors can read categories');
select ok(has_table_privilege('anon', 'public.products', 'select'), 'visitors can query products under RLS');
select ok(not has_table_privilege('anon', 'public.products', 'insert,update,delete'), 'visitors cannot mutate products');
select ok(not has_table_privilege('anon', 'public.orders', 'select,insert,update,delete'), 'visitors cannot access orders directly');
select ok(not has_table_privilege('authenticated', 'public.orders', 'insert,update,delete'), 'signed-in non-admin users cannot mutate orders directly');
select ok(has_table_privilege('authenticated', 'public.orders', 'select'), 'admin order reads are granted and filtered by RLS');
select ok(has_function_privilege('anon', 'public.place_cod_order(jsonb,jsonb)', 'execute'), 'COD checkout RPC is available to visitors');
select ok(not has_function_privilege('anon', 'public.admin_set_order_status(text,text)', 'execute'), 'visitors cannot call order status RPC');
select ok(has_function_privilege('authenticated', 'public.admin_set_order_status(text,text)', 'execute'), 'signed-in users reach status RPC whose body enforces admin role');
select ok(not has_table_privilege('authenticated', 'private.admin_users', 'select,insert,update,delete'), 'admin allowlist is not directly accessible');

set local role anon;
select is((select count(*) from public.products where id = 'pgtap-hidden'), 0::bigint, 'RLS hides inactive products from visitors');
reset role;

set local role authenticated;
select is((select count(*) from public.orders), 0::bigint, 'RLS hides orders from signed-in non-admin users');
reset role;

select * from finish();
rollback;
