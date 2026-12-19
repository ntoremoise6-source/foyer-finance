-- FoyerBIF — Schéma Supabase (PostgreSQL + RLS + Realtime)
-- Exécutez ce script une seule fois dans l'éditeur SQL de votre projet Supabase.

create extension if not exists "pgcrypto";

-- 1. Foyers (2 personnes par foyer)
create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Notre Foyer',
  invite_code text unique not null default upper(substr(md5(random()::text), 1, 8)),
  currency text not null default 'BIF',
  created_at timestamptz not null default now()
);

-- 2. Profils des membres (liés à auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  household_id uuid not null references public.households(id) on delete cascade,
  display_name text not null,
  color text not null default '#0F766E',
  bg_color text not null default '#CCFBF1',
  role text not null default 'member',
  created_at timestamptz not null default now()
);

-- 3. Comptes / Portefeuilles (en BIF entiers)
create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  initial_balance bigint not null default 0,
  created_at timestamptz not null default now()
);

-- 4. Catégories & plafonds mensuels
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  slug text not null,
  name text not null,
  monthly_limit bigint not null default 0,
  color text not null default '#0D9488',
  icon text not null default 'tag',
  type text not null check (type in ('expense', 'income')),
  unique (household_id, slug)
);

-- 5. Transactions (dépenses et revenus)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  type text not null check (type in ('expense', 'income')),
  amount bigint not null check (amount > 0),
  label text not null,
  category_id uuid not null references public.categories(id) on delete restrict,
  account_id uuid not null references public.accounts(id) on delete restrict,
  member_id uuid not null references public.profiles(id) on delete restrict,
  scope text not null check (scope in ('shared', 'personal')) default 'shared',
  tx_date date not null default current_date,
  created_at timestamptz not null default now()
);

-- 6. Factures et dépenses récurrentes
create table if not exists public.recurring_bills (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  amount bigint not null check (amount > 0),
  due_day int not null check (due_day between 1 and 31),
  category_id uuid not null references public.categories(id) on delete restrict,
  last_paid_month text, -- ex: '2026-12'
  created_at timestamptz not null default now()
);

-- 7. Objectifs d'épargne partagés
create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  target_amount bigint not null check (target_amount > 0),
  current_amount bigint not null default 0 check (current_amount >= 0),
  deadline text not null, -- ex: '2027-06'
  color text not null default '#0F766E',
  created_at timestamptz not null default now()
);

-- 8. Remboursements entre les deux membres
create table if not exists public.settlements (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  from_member_id uuid not null references public.profiles(id) on delete restrict,
  to_member_id uuid not null references public.profiles(id) on delete restrict,
  amount bigint not null check (amount > 0),
  note text,
  settled_date date not null default current_date,
  created_at timestamptz not null default now()
);

-- Fonction utilitaire : récupère le household_id de l'utilisateur connecté
create or replace function public.my_household_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select household_id from public.profiles where id = auth.uid() limit 1;
$$;

-- Fonction RPC pour créer un nouveau foyer lors de la première inscription
create or replace function public.create_household_and_profile(
  p_household_name text,
  p_display_name text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_household_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentification requise';
  end if;

  if exists (select 1 from public.profiles where id = auth.uid()) then
    select household_id into v_household_id from public.profiles where id = auth.uid();
    return v_household_id;
  end if;

  insert into public.households (name) values (coalesce(nullif(trim(p_household_name), ''), 'Notre Foyer'))
  returning id into v_household_id;

  insert into public.profiles (id, household_id, display_name, color, bg_color, role)
  values (auth.uid(), v_household_id, coalesce(nullif(trim(p_display_name), ''), 'Moi'), '#0F766E', '#CCFBF1', 'owner');

  insert into public.accounts (household_id, name, initial_balance) values
    (v_household_id, 'Caisse commune', 0),
    (v_household_id, 'Compte bancaire', 0),
    (v_household_id, 'Mobile Money', 0),
    (v_household_id, 'Espèces maison', 0);

  insert into public.categories (household_id, slug, name, monthly_limit, color, icon, type) values
    (v_household_id, 'food', 'Alimentation', 600000, '#0D9488', 'shopping-basket', 'expense'),
    (v_household_id, 'housing', 'Logement & charges', 550000, '#4F46E5', 'home', 'expense'),
    (v_household_id, 'transport', 'Transport', 250000, '#D97706', 'car', 'expense'),
    (v_household_id, 'health', 'Santé', 180000, '#E11D48', 'heart-pulse', 'expense'),
    (v_household_id, 'leisure', 'Loisirs & sorties', 200000, '#7C3AED', 'coffee', 'expense'),
    (v_household_id, 'telecom', 'Internet & téléphone', 120000, '#0284C7', 'wifi', 'expense'),
    (v_household_id, 'savings_cat', 'Épargne', 500000, '#059669', 'piggy-bank', 'expense'),
    (v_household_id, 'salary', 'Revenus / salaire', 0, '#10B981', 'briefcase', 'income'),
    (v_household_id, 'side', 'Autres revenus', 0, '#14B8A6', 'coins', 'income');

  return v_household_id;
end;
$$;

-- Fonction RPC pour rejoindre un foyer existant avec le code d'invitation
create or replace function public.join_household_with_code(
  p_invite_code text,
  p_display_name text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_household_id uuid;
  v_member_count int;
begin
  if auth.uid() is null then
    raise exception 'Authentification requise';
  end if;

  select id into v_household_id
  from public.households
  where upper(invite_code) = upper(trim(p_invite_code))
  limit 1;

  if v_household_id is null then
    raise exception 'Code d''invitation invalide';
  end if;

  select count(*) into v_member_count from public.profiles where household_id = v_household_id;
  if v_member_count >= 2 then
    raise exception 'Ce foyer compte déjà 2 membres';
  end if;

  insert into public.profiles (id, household_id, display_name, color, bg_color, role)
  values (auth.uid(), v_household_id, coalesce(nullif(trim(p_display_name), ''), 'Partenaire'), '#9D174D', '#FCE7F3', 'member')
  on conflict (id) do nothing;

  return v_household_id;
end;
$$;

-- Activer Row Level Security (RLS) sur toutes les tables
alter table public.households enable row level security;
alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.recurring_bills enable row level security;
alter table public.savings_goals enable row level security;
alter table public.settlements enable row level security;

-- Politiques RLS : accès strictement limité aux membres du même foyer
create policy "household_select" on public.households
  for select using (id = public.my_household_id());

create policy "profiles_select" on public.profiles
  for select using (household_id = public.my_household_id());
create policy "profiles_update" on public.profiles
  for update using (household_id = public.my_household_id());

create policy "accounts_all" on public.accounts
  for all using (household_id = public.my_household_id())
  with check (household_id = public.my_household_id());

create policy "categories_all" on public.categories
  for all using (household_id = public.my_household_id())
  with check (household_id = public.my_household_id());

create policy "transactions_all" on public.transactions
  for all using (household_id = public.my_household_id())
  with check (household_id = public.my_household_id());

create policy "recurring_bills_all" on public.recurring_bills
  for all using (household_id = public.my_household_id())
  with check (household_id = public.my_household_id());

create policy "savings_goals_all" on public.savings_goals
  for all using (household_id = public.my_household_id())
  with check (household_id = public.my_household_id());

create policy "settlements_all" on public.settlements
  for all using (household_id = public.my_household_id())
  with check (household_id = public.my_household_id());

-- Activer Supabase Realtime sur les tables clés
alter publication supabase_realtime add table public.transactions;
alter publication supabase_realtime add table public.categories;
alter publication supabase_realtime add table public.recurring_bills;
alter publication supabase_realtime add table public.savings_goals;
alter publication supabase_realtime add table public.settlements;
alter publication supabase_realtime add table public.profiles;
