-- Run ONLY in the NEW adraz Supabase project. Do not run in old projects.
create extension if not exists pgcrypto;
create table if not exists public.sellers(id uuid primary key default gen_random_uuid(),email text unique not null,store_name text not null,created_at timestamptz default now());
create table if not exists public.products(id uuid primary key default gen_random_uuid(),seller_email text,name text not null,category text not null,price numeric not null,supplier_cost numeric default 0,supplier_link text,image_url text,back_image_url text,colors text[] default '{}',sizes text[] default '{S,M,L,XL}',created_at timestamptz default now());
create table if not exists public.orders(id uuid primary key default gen_random_uuid(),customer_name text,phone text,address text,items jsonb not null,total numeric not null,status text default 'new',created_at timestamptz default now());
alter table public.sellers enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
create policy "public read products" on public.products for select using(true);
create policy "public insert products" on public.products for insert with check(true);
create policy "public insert orders" on public.orders for insert with check(true);
create policy "public insert sellers" on public.sellers for insert with check(true);
alter table public.sellers add column if not exists slug text unique;
alter table public.products add column if not exists store_slug text;
create policy "public read sellers" on public.sellers for select using(true);
-- Dropshipping (Markaz/Shopify): supplier fields are seller-only.
alter table public.products add column if not exists sku text;
alter table public.products add column if not exists supplier text;
alter table public.orders add column if not exists store_slug text;
alter table public.orders add column if not exists profit numeric default 0;
-- orders.status: pending -> forwarded (to Markaz/supplier) -> delivered.
-- NOTE: no public SELECT policy on orders (customer phone/address). Seller
-- order reading across devices needs seller auth; until then the packet
-- dashboard works on the seller's own device + orders insert to Supabase.
-- Customers read products ONLY through this view (no cost/SKU/supplier link).
create or replace view public.public_products as
  select id, name, category, price, image_url, back_image_url, colors, sizes, store_slug, created_at
  from public.products;
drop policy if exists "public read products" on public.products;
grant select on public.public_products to anon, authenticated;
