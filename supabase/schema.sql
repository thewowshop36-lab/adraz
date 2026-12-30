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
