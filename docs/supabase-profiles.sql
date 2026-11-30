-- Run in YOUR Supabase SQL editor (Criarte Vendas, fase 1)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text, business_name text, segment text, city text,
  credits integer not null default 0, onboarded boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "own profile read" on public.profiles for select using (auth.uid() = id);
create policy "own profile insert" on public.profiles for insert with check (auth.uid() = id);
create policy "own profile update" on public.profiles for update using (auth.uid() = id);
-- credits must only be changed server-side; block client edits:
revoke update (credits) on public.profiles from authenticated;
