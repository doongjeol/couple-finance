-- Run this once in the Supabase project's SQL Editor (Supabase dashboard > SQL Editor > New query).
-- Re-running is safe: objects are created with IF NOT EXISTS / OR REPLACE where possible.

create extension if not exists "pgcrypto";

-- A couple's shared space. Each user belongs to exactly one household.
create table if not exists households (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 8),
  created_by uuid not null references auth.users(id) on delete cascade,
  -- Discord channel this household's shared-expense messages are synced from, and a
  -- cursor (last processed Discord message id) so the sync job only fetches new ones.
  discord_channel_id text check (discord_channel_id ~ '^[0-9]{5,25}$'),
  discord_last_message_id text check (discord_last_message_id ~ '^[0-9]{5,25}$'),
  created_at timestamptz not null default now()
);

-- Migration for databases created from an earlier version of this file.
alter table households add column if not exists discord_channel_id text;
alter table households add column if not exists discord_last_message_id text;
alter table households drop constraint if exists households_discord_channel_id_check;
alter table households add constraint households_discord_channel_id_check
  check (discord_channel_id ~ '^[0-9]{5,25}$');
alter table households drop constraint if exists households_discord_last_message_id_check;
alter table households add constraint households_discord_last_message_id_check
  check (discord_last_message_id ~ '^[0-9]{5,25}$');

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  household_id uuid references households(id) on delete set null,
  display_name text check (char_length(display_name) <= 60),
  -- Discord numeric user id, so the sync job can map "who posted this message" to a
  -- household member. Unique so one Discord account can't be linked to two profiles.
  discord_user_id text unique check (discord_user_id ~ '^[0-9]{5,25}$'),
  created_at timestamptz not null default now()
);

alter table profiles add column if not exists discord_user_id text;
alter table profiles drop constraint if exists profiles_discord_user_id_check;
alter table profiles add constraint profiles_discord_user_id_check
  check (discord_user_id ~ '^[0-9]{5,25}$');
alter table profiles drop constraint if exists profiles_discord_user_id_key;
alter table profiles add constraint profiles_discord_user_id_key unique (discord_user_id);

-- Budget categories mirror the household's own "예산 대비 실제" sheet tab.
-- '기타' is kept as a catch-all for spending that doesn't map to a budget line.
create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  -- sanity bound, not just a storage limit: stops fat-fingered/garbage amounts (max 1억원)
  amount numeric(12, 0) not null check (amount > 0 and amount <= 100000000),
  category text not null default '기타'
    check (category in (
      '점심식비', '저녁식비', '생필품', '용돈', '경조사비',
      '예비비', '회복비', '병원', '화목비', '기타'
    )),
  memo text check (char_length(memo) <= 200),
  occurred_on date not null default current_date,
  -- 'discord' rows are written by the sync cron job (see api/cron/discord-sync), never
  -- by a signed-in user directly. 'banksalad' rows come from the xlsx import at
  -- /dashboard/import (personal spending, not reflected in Discord).
  source text not null default 'manual' check (source in ('manual', 'discord', 'banksalad')),
  source_message_id text,
  created_at timestamptz not null default now()
);

-- Migration for databases created from an earlier version of this file
-- (safe to re-run; no-ops once the constraint already matches).
alter table transactions drop constraint if exists transactions_category_check;
alter table transactions add constraint transactions_category_check
  check (category in (
    '점심식비', '저녁식비', '생필품', '용돈', '경조사비',
    '예비비', '회복비', '병원', '화목비', '기타'
  ));
alter table transactions add column if not exists source text not null default 'manual';
alter table transactions drop constraint if exists transactions_source_check;
alter table transactions add constraint transactions_source_check check (source in ('manual', 'discord', 'banksalad'));
alter table transactions add column if not exists source_message_id text;

create index if not exists transactions_household_id_idx on transactions(household_id);
-- Idempotency: the same Discord message (or the same BankSalad row, keyed by its own
-- date/time/amount/content) is never imported twice, even on re-upload or if the sync
-- job's cursor update fails after a partial batch insert and it re-fetches overlap.
create unique index if not exists transactions_household_source_message_idx
  on transactions(household_id, source_message_id)
  where source_message_id is not null;

-- Recurring monthly income/expense lines, e.g. 월급, 월세, 통신비, 구독.
-- Each row belongs to one spouse (couples with a shared cost just add one row per
-- person for their half, the same way the source spreadsheet records it).
create table if not exists fixed_items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  label text not null check (char_length(label) between 1 and 60),
  amount numeric(12, 0) not null check (amount > 0 and amount <= 100000000),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists fixed_items_household_id_idx on fixed_items(household_id);

-- One monthly budget ceiling per spouse per discretionary-spending category.
create table if not exists budgets (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in (
    '점심식비', '저녁식비', '생필품', '용돈', '경조사비',
    '예비비', '회복비', '병원', '화목비'
  )),
  monthly_amount numeric(12, 0) not null check (monthly_amount >= 0 and monthly_amount <= 100000000),
  created_at timestamptz not null default now(),
  unique (user_id, category)
);

create index if not exists budgets_household_id_idx on budgets(household_id);

-- Simple manual net-worth tracker (assets/liabilities), mirroring the "대시보드" tab.
create table if not exists net_worth_items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('asset', 'liability')),
  category text not null check (char_length(category) between 1 and 60),
  amount numeric(14, 0) not null check (amount >= 0 and amount <= 10000000000),
  created_at timestamptz not null default now()
);

create index if not exists net_worth_items_household_id_idx on net_worth_items(household_id);

-- Savings goals, mirroring the "목표저축" tab (비상금/내 집 마련/여행자금/...).
create table if not exists savings_goals (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  target_amount numeric(14, 0) not null check (target_amount > 0 and target_amount <= 10000000000),
  current_amount numeric(14, 0) not null default 0
    check (current_amount >= 0 and current_amount <= 10000000000),
  target_date date,
  memo text check (char_length(memo) <= 200),
  created_at timestamptz not null default now()
);

create index if not exists savings_goals_household_id_idx on savings_goals(household_id);

-- Card income-deduction (소득공제) tracker, mirroring the "절세 관리" tab. Every rate/
-- limit is a plain editable number rather than hardcoded tax law, because these
-- figures change and the household's own sheet already treats them as inputs, not
-- constants. This is a reference estimate only, not tax advice.
create table if not exists tax_trackers (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  year int not null check (year between 2000 and 2100),
  annual_salary numeric(14, 0) not null default 0 check (annual_salary >= 0 and annual_salary <= 10000000000),
  threshold_rate numeric(5, 4) not null default 0.25 check (threshold_rate between 0 and 1),
  credit_rate numeric(5, 4) not null default 0.15 check (credit_rate between 0 and 1),
  check_cash_rate numeric(5, 4) not null default 0.30 check (check_cash_rate between 0 and 1),
  basic_limit numeric(14, 0) not null default 3000000 check (basic_limit >= 0 and basic_limit <= 10000000000),
  marginal_tax_rate numeric(5, 4) not null default 0.165 check (marginal_tax_rate between 0 and 1),
  medical_threshold_rate numeric(5, 4) not null default 0.03 check (medical_threshold_rate between 0 and 1),
  medical_rate numeric(5, 4) not null default 0 check (medical_rate between 0 and 1),
  credit_usage numeric(14, 0) not null default 0 check (credit_usage >= 0 and credit_usage <= 10000000000),
  check_cash_usage numeric(14, 0) not null default 0 check (check_cash_usage >= 0 and check_cash_usage <= 10000000000),
  medical_usage numeric(14, 0) not null default 0 check (medical_usage >= 0 and medical_usage <= 10000000000),
  created_at timestamptz not null default now(),
  unique (user_id, year)
);

create index if not exists tax_trackers_household_id_idx on tax_trackers(household_id);

alter table households enable row level security;
alter table profiles enable row level security;
alter table transactions enable row level security;
alter table fixed_items enable row level security;
alter table budgets enable row level security;
alter table net_worth_items enable row level security;
alter table savings_goals enable row level security;
alter table tax_trackers enable row level security;

-- Belt-and-suspenders: even the table owner (postgres) must honor RLS.
-- Without this, anything run with elevated privileges (e.g. a future admin
-- script) could accidentally read/write across households.
alter table households force row level security;
alter table profiles force row level security;
alter table transactions force row level security;
alter table fixed_items force row level security;
alter table budgets force row level security;
alter table net_worth_items force row level security;
alter table savings_goals force row level security;
alter table tax_trackers force row level security;

drop policy if exists "members can view own household" on households;
drop policy if exists "any signed-in user can create a household" on households;
drop policy if exists "users can view own profile" on profiles;
drop policy if exists "household members can view profiles" on profiles;
drop policy if exists "users can upsert own profile" on profiles;
drop policy if exists "users can update own profile" on profiles;
drop policy if exists "household members can view transactions" on transactions;
drop policy if exists "household members can insert transactions" on transactions;
drop policy if exists "household members can delete transactions" on transactions;
drop policy if exists "owners can delete their transactions" on transactions;
drop policy if exists "household members can view fixed items" on fixed_items;
drop policy if exists "owners can insert their fixed items" on fixed_items;
drop policy if exists "owners can delete their fixed items" on fixed_items;
drop policy if exists "household members can view budgets" on budgets;
drop policy if exists "owners can upsert their budgets" on budgets;
drop policy if exists "owners can update their budgets" on budgets;
drop policy if exists "owners can delete their budgets" on budgets;
drop policy if exists "household members can view net worth items" on net_worth_items;
drop policy if exists "owners can insert their net worth items" on net_worth_items;
drop policy if exists "owners can delete their net worth items" on net_worth_items;
drop policy if exists "household members can view savings goals" on savings_goals;
drop policy if exists "owners can insert their savings goals" on savings_goals;
drop policy if exists "owners can update their savings goals" on savings_goals;
drop policy if exists "owners can delete their savings goals" on savings_goals;
drop policy if exists "household members can view tax trackers" on tax_trackers;
drop policy if exists "owners can upsert their tax trackers" on tax_trackers;
drop policy if exists "owners can update their tax trackers" on tax_trackers;
drop policy if exists "owners can delete their tax trackers" on tax_trackers;

-- Looks up the caller's own household_id as a SECURITY DEFINER function so
-- policies can use it without querying `profiles` directly. A policy that
-- subqueries the very table it protects (or a table whose own policy does)
-- makes Postgres re-evaluate that policy for the subquery, which re-runs the
-- same subquery again — infinite recursion (error 42P17). Routing the lookup
-- through a definer-rights function breaks that cycle.
create or replace function my_household_id()
returns uuid
language sql
security definer
stable
set search_path = public, pg_temp
as $$
  select household_id from profiles where id = auth.uid();
$$;

revoke all on function my_household_id() from public;
grant execute on function my_household_id() to authenticated;

-- Members can read their own household row. There is intentionally NO insert/update
-- policy here: all writes go through the SECURITY DEFINER functions below, so the
-- app's client-side Supabase key (which only ever acts as the signed-in user) can
-- never create a household for someone else or move a partner's household_id around.
create policy "members can view own household" on households
  for select using (id = my_household_id());

-- Profiles: a user can read their own row, plus their household partner's row (so the
-- UI can show "이재훈"/"김다인" instead of raw emails). No direct insert/update policy
-- exists on purpose — see create_household()/join_household()/update_display_name() below.
create policy "household members can view profiles" on profiles
  for select using (
    id = auth.uid()
    or household_id = my_household_id()
  );

-- Transactions: both partners can see every transaction in their shared household,
-- but each entry can only be added/deleted by the spouse who logged it.
create policy "household members can view transactions" on transactions
  for select using (household_id = my_household_id());

create policy "household members can insert transactions" on transactions
  for insert with check (
    user_id = auth.uid()
    and household_id = my_household_id()
  );

create policy "owners can delete their transactions" on transactions
  for delete using (user_id = auth.uid());

-- Fixed items/budgets: both partners can see each other's numbers (that's the point
-- of a shared household budget), but each row can only be written by the spouse it
-- belongs to — never by their partner.
create policy "household members can view fixed items" on fixed_items
  for select using (household_id = my_household_id());

create policy "owners can insert their fixed items" on fixed_items
  for insert with check (
    user_id = auth.uid()
    and household_id = my_household_id()
  );

create policy "owners can delete their fixed items" on fixed_items
  for delete using (user_id = auth.uid());

create policy "household members can view budgets" on budgets
  for select using (household_id = my_household_id());

create policy "owners can upsert their budgets" on budgets
  for insert with check (
    user_id = auth.uid()
    and household_id = my_household_id()
  );

create policy "owners can update their budgets" on budgets
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "owners can delete their budgets" on budgets
  for delete using (user_id = auth.uid());

create policy "household members can view net worth items" on net_worth_items
  for select using (household_id = my_household_id());

create policy "owners can insert their net worth items" on net_worth_items
  for insert with check (
    user_id = auth.uid()
    and household_id = my_household_id()
  );

create policy "owners can delete their net worth items" on net_worth_items
  for delete using (user_id = auth.uid());

create policy "household members can view savings goals" on savings_goals
  for select using (household_id = my_household_id());

create policy "owners can insert their savings goals" on savings_goals
  for insert with check (
    user_id = auth.uid()
    and household_id = my_household_id()
  );

create policy "owners can update their savings goals" on savings_goals
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "owners can delete their savings goals" on savings_goals
  for delete using (user_id = auth.uid());

create policy "household members can view tax trackers" on tax_trackers
  for select using (household_id = my_household_id());

create policy "owners can upsert their tax trackers" on tax_trackers
  for insert with check (
    user_id = auth.uid()
    and household_id = my_household_id()
  );

create policy "owners can update their tax trackers" on tax_trackers
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "owners can delete their tax trackers" on tax_trackers
  for delete using (user_id = auth.uid());

-- Creates a new household for the signed-in user and attaches their profile to it,
-- atomically. SECURITY DEFINER + a pinned search_path (so no one can shadow
-- `households`/`profiles` by sneaking a same-named table earlier in the path) is what
-- lets this bypass the (intentionally) write-less RLS policies above, safely.
create or replace function create_household()
returns table (household_id uuid, invite_code text)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  new_household_id uuid;
  new_invite_code text;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  insert into households (created_by)
  values (auth.uid())
  returning households.id, households.invite_code into new_household_id, new_invite_code;

  insert into profiles (id, household_id)
  values (auth.uid(), new_household_id)
  on conflict (id) do update set household_id = excluded.household_id;

  return query select new_household_id, new_invite_code;
end;
$$;

-- Lets a user join a partner's household by invite code without ever exposing
-- other households through a direct SELECT (the households policy above only
-- lets members read their own row).
create or replace function join_household(code text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  target_household_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if code is null or length(trim(code)) = 0 then
    raise exception 'invalid invite code';
  end if;

  select id into target_household_id
  from households
  where invite_code = trim(code);

  if target_household_id is null then
    raise exception 'invalid invite code';
  end if;

  insert into profiles (id, household_id)
  values (auth.uid(), target_household_id)
  on conflict (id) do update set household_id = excluded.household_id;
end;
$$;

-- Lets a user set their own display name (e.g. "이재훈") without opening a general
-- UPDATE policy on profiles that could otherwise be used to move household_id.
create or replace function update_display_name(name text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if name is null or length(trim(name)) = 0 or char_length(trim(name)) > 60 then
    raise exception 'invalid display name';
  end if;

  update profiles set display_name = trim(name) where id = auth.uid();
end;
$$;

-- Lets any household member set (or clear, with null) the shared Discord channel the
-- sync job reads from. There is no direct UPDATE policy on households — this is the
-- only write path, same reasoning as the functions above.
create or replace function set_household_discord_channel(channel_id text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  my_household_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if channel_id is not null and channel_id !~ '^[0-9]{5,25}$' then
    raise exception 'invalid discord channel id';
  end if;

  select household_id into my_household_id from profiles where id = auth.uid();
  if my_household_id is null then
    raise exception 'no household';
  end if;

  update households set discord_channel_id = channel_id where id = my_household_id;
end;
$$;

-- Lets a user link (or unlink, with null) their own Discord account, so the sync job
-- can attribute imported messages to the right spouse.
create or replace function set_my_discord_user_id(discord_id text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  if discord_id is not null and discord_id !~ '^[0-9]{5,25}$' then
    raise exception 'invalid discord user id';
  end if;

  update profiles set discord_user_id = discord_id where id = auth.uid();
exception
  when unique_violation then
    raise exception 'that discord account is already linked to another profile';
end;
$$;

-- Only signed-in app users should be able to call these — not the anonymous role.
revoke all on function create_household() from public;
revoke all on function join_household(text) from public;
revoke all on function update_display_name(text) from public;
revoke all on function set_household_discord_channel(text) from public;
revoke all on function set_my_discord_user_id(text) from public;
grant execute on function create_household() to authenticated;
grant execute on function join_household(text) to authenticated;
grant execute on function update_display_name(text) to authenticated;
grant execute on function set_household_discord_channel(text) to authenticated;
grant execute on function set_my_discord_user_id(text) to authenticated;
