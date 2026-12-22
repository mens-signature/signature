-- Men's Signature storefront schema. Apply once in Supabase SQL Editor.
create extension if not exists pgcrypto;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table if not exists private.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table private.admin_users enable row level security;
revoke all on table private.admin_users from public, anon, authenticated;

create table if not exists public.categories (
  id text primary key,
  name text not null check (length(btrim(name)) between 1 and 80),
  parent_id text references public.categories(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  name text not null check (length(btrim(name)) between 1 and 160),
  description text not null default '',
  category_id text not null references public.categories(id) on delete cascade,
  subcategory_id text not null references public.categories(id) on delete cascade,
  price integer not null check (price > 0),
  compare_at integer check (compare_at is null or compare_at > price),
  image text not null default '',
  stock jsonb not null default '{}'::jsonb check (jsonb_typeof(stock) = 'object'),
  is_new boolean not null default false,
  is_featured boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key default ('MS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  created_at timestamptz not null default now(),
  customer_name text not null,
  customer_phone text not null,
  customer_district text not null,
  customer_address text not null,
  subtotal integer not null check (subtotal >= 0),
  shipping integer not null check (shipping >= 0),
  total integer not null check (total = subtotal + shipping),
  payment_method text not null default 'Cash on Delivery' check (payment_method = 'Cash on Delivery'),
  status text not null default 'pending' check (status in ('pending','confirmed','packed','shipped','delivered','cancelled'))
);

create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id text not null references public.orders(id) on delete cascade,
  product_id text not null,
  name text not null,
  image text not null default '',
  size text not null,
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price > 0)
);

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

revoke all on table public.categories, public.products, public.orders, public.order_items from public, anon, authenticated;
grant select on table public.categories to anon, authenticated;
grant select on table public.products to anon, authenticated;
grant select, insert, update, delete on table public.categories, public.products to authenticated;
grant select on table public.orders, public.order_items to authenticated;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.admin_users a where a.user_id = (select auth.uid())
  );
$$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

create or replace function public.is_current_user_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_admin();
$$;
revoke all on function public.is_current_user_admin() from public, anon;
grant execute on function public.is_current_user_admin() to authenticated;

drop policy if exists "categories are readable by storefront visitors" on public.categories;
drop policy if exists "admins manage categories" on public.categories;
create policy "categories are readable by storefront visitors"
on public.categories for select to anon, authenticated using (true);
create policy "admins manage categories"
on public.categories for all to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

drop policy if exists "visitors read active products" on public.products;
drop policy if exists "signed in users read active products" on public.products;
drop policy if exists "admins read every product" on public.products;
drop policy if exists "admins insert products" on public.products;
drop policy if exists "admins update products" on public.products;
drop policy if exists "admins delete products" on public.products;
create policy "visitors read active products"
on public.products for select to anon using (active = true);
create policy "signed in users read active products"
on public.products for select to authenticated using (active = true);
create policy "admins read every product"
on public.products for select to authenticated using ((select private.is_admin()));
create policy "admins insert products"
on public.products for insert to authenticated with check ((select private.is_admin()));
create policy "admins update products"
on public.products for update to authenticated
using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admins delete products"
on public.products for delete to authenticated using ((select private.is_admin()));

drop policy if exists "admins read orders" on public.orders;
drop policy if exists "admins read order items" on public.order_items;
create policy "admins read orders"
on public.orders for select to authenticated using ((select private.is_admin()));
create policy "admins read order items"
on public.order_items for select to authenticated using ((select private.is_admin()));

create or replace function public.place_cod_order(p_customer jsonb, p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_phone text;
  v_district text;
  v_address text;
  v_product_id text;
  v_line record;
  v_product public.products%rowtype;
  v_order_id text;
  v_available integer;
  v_subtotal integer := 0;
  v_shipping integer;
begin
  if p_customer is null or p_items is null then
    raise exception 'অর্ডারের তথ্য সঠিক নয়';
  end if;
  if jsonb_typeof(p_customer) <> 'object' or jsonb_typeof(p_items) <> 'array' then
    raise exception 'অর্ডারের তথ্য সঠিক নয়';
  end if;
  if jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 50 then
    raise exception 'অর্ডারের তথ্য সঠিক নয়';
  end if;

  v_name := btrim(coalesce(p_customer->>'name', ''));
  v_phone := btrim(coalesce(p_customer->>'phone', ''));
  v_district := btrim(coalesce(p_customer->>'district', ''));
  v_address := btrim(coalesce(p_customer->>'address', ''));
  if length(v_name) < 2 or length(v_name) > 100
     or length(v_phone) < 10 or length(v_phone) > 17 or v_phone !~ '^[+0-9 ()-]+$'
     or length(v_district) < 2 or length(v_district) > 80
     or length(v_address) < 8 or length(v_address) > 300 then
    raise exception 'নাম, ফোন, জেলা বা ঠিকানার তথ্য সঠিক নয়';
  end if;
  if exists (
    select 1
    from jsonb_to_recordset(p_items) as x(product_id text, size text, quantity integer, expected_price integer)
    where x.product_id is null or length(x.product_id) > 100
       or x.size is null or length(x.size) < 1 or length(x.size) > 40
       or x.quantity is null or x.quantity < 1 or x.quantity > 20
       or x.expected_price is null or x.expected_price < 1
  ) then
    raise exception 'পণ্যের পরিমাণ বা সাইজ সঠিক নয়';
  end if;

  -- Lock product rows in a stable order so simultaneous checkouts cannot oversell.
  for v_product_id in
    select distinct x.product_id
    from jsonb_to_recordset(p_items) as x(product_id text, size text, quantity integer, expected_price integer)
    order by x.product_id
  loop
    perform 1 from public.products p where p.id = v_product_id and p.active for update;
    if not found then
      raise exception 'একটি পণ্য আর বিক্রির জন্য উপলভ্য নেই';
    end if;
  end loop;

  if exists (
    select 1
    from jsonb_to_recordset(p_items) as x(product_id text, size text, quantity integer, expected_price integer)
    join public.products p on p.id = x.product_id
    where p.price <> x.expected_price or not p.active
  ) then
    raise exception 'পণ্যের দাম বদলে গেছে; আপডেট হওয়া দাম দেখে আবার চেষ্টা করুন';
  end if;

  if exists (
    select 1
    from (
      select x.product_id, x.size, sum(x.quantity)::integer as quantity
      from jsonb_to_recordset(p_items) as x(product_id text, size text, quantity integer, expected_price integer)
      group by x.product_id, x.size
      having sum(x.quantity) > 20
    ) requested
    join public.products p on p.id = requested.product_id
    where coalesce(p.stock->>requested.size, '') !~ '^[0-9]+$'
       or (p.stock->>requested.size)::integer < requested.quantity
  ) then
    raise exception 'একটি সাইজের স্টক বদলে গেছে; কার্ট আপডেট করে আবার চেষ্টা করুন';
  end if;

  v_shipping := case when v_district = 'ঢাকা' then 80 else 130 end;
  insert into public.orders(customer_name, customer_phone, customer_district, customer_address, subtotal, shipping, total)
  values (v_name, v_phone, v_district, v_address, 0, v_shipping, v_shipping)
  returning id into v_order_id;

  for v_line in
    select x.product_id, x.size, sum(x.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as x(product_id text, size text, quantity integer, expected_price integer)
    group by x.product_id, x.size
    order by x.product_id, x.size
  loop
    select * into v_product from public.products p where p.id = v_line.product_id for update;
    v_available := (v_product.stock->>v_line.size)::integer;
    v_subtotal := v_subtotal + v_product.price * v_line.quantity;
    update public.products
    set stock = jsonb_set(v_product.stock, array[v_line.size], to_jsonb(v_available - v_line.quantity), false),
        updated_at = now()
    where id = v_line.product_id;
    insert into public.order_items(order_id, product_id, name, image, size, quantity, unit_price)
    values (v_order_id, v_product.id, v_product.name, v_product.image, v_line.size, v_line.quantity, v_product.price);
  end loop;

  update public.orders
  set subtotal = v_subtotal, total = v_subtotal + v_shipping
  where id = v_order_id;

  return jsonb_build_object('id', v_order_id, 'total', v_subtotal + v_shipping);
end;
$$;
revoke all on function public.place_cod_order(jsonb, jsonb) from public;
grant execute on function public.place_cod_order(jsonb, jsonb) to anon, authenticated;

create or replace function public.admin_set_order_status(p_order_id text, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current text;
  v_line record;
  v_product public.products%rowtype;
  v_available integer;
begin
  if not private.is_admin() then
    raise exception 'অ্যাডমিন অনুমতি প্রয়োজন';
  end if;
  if p_status is null or p_status not in ('pending','confirmed','packed','shipped','delivered','cancelled') then
    raise exception 'অর্ডার স্ট্যাটাস সঠিক নয়';
  end if;
  select status into v_current from public.orders where id = p_order_id for update;
  if not found then raise exception 'অর্ডারটি পাওয়া যায়নি'; end if;
  if v_current in ('cancelled','delivered') then
    raise exception 'এই অর্ডার আর পরিবর্তন করা যাবে না';
  end if;
  if p_status <> 'cancelled' and not (
    (v_current = 'pending' and p_status = 'confirmed') or
    (v_current = 'confirmed' and p_status = 'packed') or
    (v_current = 'packed' and p_status = 'shipped') or
    (v_current = 'shipped' and p_status = 'delivered')
  ) then
    raise exception 'অর্ডারের পরবর্তী ধাপ নির্বাচন করুন';
  end if;

  if p_status = 'cancelled' then
    for v_line in
      select product_id, size, sum(quantity)::integer as quantity
      from public.order_items where order_id = p_order_id
      group by product_id, size order by product_id, size
    loop
      select * into v_product from public.products where id = v_line.product_id for update;
      if found then
        v_available := case when coalesce(v_product.stock->>v_line.size, '') ~ '^[0-9]+$'
          then (v_product.stock->>v_line.size)::integer else 0 end;
        update public.products
        set stock = jsonb_set(v_product.stock, array[v_line.size], to_jsonb(v_available + v_line.quantity), true),
            updated_at = now()
        where id = v_line.product_id;
      end if;
    end loop;
  end if;
  update public.orders set status = p_status where id = p_order_id;
end;
$$;
revoke all on function public.admin_set_order_status(text, text) from public, anon;
grant execute on function public.admin_set_order_status(text, text) to authenticated;

-- Seed catalog is illustrative; replace these products and images with real inventory before selling.
insert into public.categories(id, name, parent_id) values
  ('panjabi','পাঞ্জাবি',null), ('panjabi-solid','সলিড কালার','panjabi'), ('panjabi-embroidered','এম্ব্রয়ডারি','panjabi'),
  ('shirt','শার্ট',null), ('shirt-casual','ক্যাজুয়াল','shirt'), ('shirt-formal','স্মার্ট ফরমাল','shirt'),
  ('polo','পোলো টি-শার্ট',null), ('polo-cotton','কটন পোলো','polo'), ('polo-textured','টেক্সচার্ড পোলো','polo'),
  ('jacket','জ্যাকেট',null), ('jacket-bomber','বোম্বার','jacket'), ('jacket-overshirt','ওভারশার্ট','jacket')
on conflict (id) do nothing;

insert into public.products(id,name,description,category_id,subcategory_id,price,compare_at,image,stock,is_new,is_featured,active) values
('ms-panjabi-01','Heritage Cotton Panjabi','নরম প্রিমিয়াম কটন, পরিষ্কার সেলাই আর স্বাচ্ছন্দ্যের কাট। উৎসব ও প্রতিদিনের পরিপাটি সাজে মানানসই।','panjabi','panjabi-solid',1890,2250,'/manus-storage/public/async-images/LyHpdXAm2tOofpYN1Cl96h/image-1.webp','{"M":6,"L":8,"XL":5,"XXL":2}',true,true,true),
('ms-panjabi-02','Signature Embroidered Panjabi','কলারে সূক্ষ্ম কাজ, হালকা কাপড় এবং সাবলীল ঐতিহ্যবাহী সিলুয়েট।','panjabi','panjabi-embroidered',2190,null,'/manus-storage/public/async-images/LyHpdXAm2tOofpYN1Cl96h/image-1.webp','{"M":3,"L":6,"XL":4,"XXL":1}',true,true,true),
('ms-shirt-01','Everyday Oxford Shirt','শ্বাস-প্রশ্বাস চলাচল করে এমন কটন, আরামদায়ক কলার এবং স্মার্ট রেগুলার ফিট।','shirt','shirt-casual',1490,1690,'/manus-storage/public/async-images/LyHpdXAm2tOofpYN1Cl96h/image-2.webp','{"M":5,"L":7,"XL":4,"XXL":2}',false,true,true),
('ms-shirt-02','Sandstone Formal Shirt','কাজের দিন থেকে সন্ধ্যার আড্ডা—পরিষ্কার কাটের বহুমুখী শার্ট।','shirt','shirt-formal',1590,null,'/manus-storage/public/async-images/LyHpdXAm2tOofpYN1Cl96h/image-2.webp','{"M":2,"L":5,"XL":4,"XXL":1}',true,false,true),
('ms-polo-01','Forest Knit Polo','নরম পিকে-কটন ফ্যাব্রিক, ক্লাসিক কলার আর হালকা স্ট্রেচের আরাম।','polo','polo-cotton',990,1190,'/manus-storage/public/async-images/LyHpdXAm2tOofpYN1Cl96h/image-3.webp','{"M":8,"L":10,"XL":7,"XXL":3}',false,true,true),
('ms-polo-02','Textured Classic Polo','টেক্সচার্ড নিট আর মিনিমাল ফিনিশে প্রতিদিনের সহজ স্টাইল।','polo','polo-textured',1150,null,'/manus-storage/public/async-images/LyHpdXAm2tOofpYN1Cl96h/image-3.webp','{"M":4,"L":6,"XL":5,"XXL":1}',true,false,true),
('ms-jacket-01','Olive Signature Bomber','হালকা বোম্বার জ্যাকেট; নরম আস্তর, মজবুত জিপ এবং আরামদায়ক রিবড কাফ।','jacket','jacket-bomber',2650,2990,'/manus-storage/public/async-images/LyHpdXAm2tOofpYN1Cl96h/image-4.webp','{"M":2,"L":4,"XL":4,"XXL":2}',true,true,true),
('ms-jacket-02','Deep Green Overshirt','জ্যাকেটের মতো পরুন, শার্টের মতো আরাম—লেয়ারিংয়ের জন্য সহজ একটি পছন্দ।','jacket','jacket-overshirt',2250,null,'/manus-storage/public/async-images/LyHpdXAm2tOofpYN1Cl96h/image-4.webp','{"M":3,"L":5,"XL":3,"XXL":1}',false,false,true)
on conflict (id) do nothing;
