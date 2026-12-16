-- Pavitra · User Profile & Family Vault cloud sync tables with strict RLS
-- Deleting a user in auth.users automatically cascades to both tables.

create table if not exists public.user_profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  profile    jsonb not null default '{}'::jsonb,
  lang       text  not null default 'en',
  updated_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;

revoke all on table public.user_profiles from anon;
grant select, insert, update, delete on table public.user_profiles to authenticated;

drop policy if exists "users can view own profile" on public.user_profiles;
create policy "users can view own profile"
  on public.user_profiles for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "users can insert own profile" on public.user_profiles;
create policy "users can insert own profile"
  on public.user_profiles for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "users can update own profile" on public.user_profiles;
create policy "users can update own profile"
  on public.user_profiles for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "users can delete own profile" on public.user_profiles;
create policy "users can delete own profile"
  on public.user_profiles for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.family_members (
  user_id    uuid not null references auth.users (id) on delete cascade,
  id         text not null,
  name       text not null,
  relation   text not null default '',
  dob        date not null,
  kind       text not null check (kind in ('birthday', 'anniversary', 'shraddha')),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.family_members enable row level security;

revoke all on table public.family_members from anon;
grant select, insert, update, delete on table public.family_members to authenticated;

drop policy if exists "users can view own family members" on public.family_members;
create policy "users can view own family members"
  on public.family_members for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "users can insert own family members" on public.family_members;
create policy "users can insert own family members"
  on public.family_members for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "users can update own family members" on public.family_members;
create policy "users can update own family members"
  on public.family_members for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "users can delete own family members" on public.family_members;
create policy "users can delete own family members"
  on public.family_members for delete
  to authenticated
  using ((select auth.uid()) = user_id);
