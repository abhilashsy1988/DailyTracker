create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  currency text not null default 'INR',
  monthly_budget numeric(12,2) not null default 0,
  subscription_plan text not null default 'free',
  subscription_status text not null default 'inactive',
  updated_at timestamptz not null default now()
);

create table if not exists public.providers (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  category text not null,
  phone text,
  unit_rate numeric(10,2) not null default 0,
  unit_label text default 'unit',
  billing_cycle text default 'monthly',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.daily_entries (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  provider_id text references public.providers(id) on delete set null,
  entry_date date not null,
  category text not null,
  description text,
  quantity numeric(10,2) not null default 1,
  amount numeric(12,2) not null default 0,
  status text not null default 'unpaid',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.utility_bills (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  provider_id text references public.providers(id) on delete set null,
  bill_type text not null,
  billing_month text not null,
  due_date date,
  amount numeric(12,2) not null default 0,
  is_paid boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_providers_user on public.providers(user_id);
create index if not exists idx_entries_user_date on public.daily_entries(user_id, entry_date desc);
create index if not exists idx_bills_user_month on public.utility_bills(user_id, billing_month desc);

alter table public.profiles enable row level security;
alter table public.providers enable row level security;
alter table public.daily_entries enable row level security;
alter table public.utility_bills enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "providers_crud_own" on public.providers
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "entries_crud_own" on public.daily_entries
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "bills_crud_own" on public.utility_bills
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
