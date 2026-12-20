-- Setlog: synchronisatie (CLAUDE.md §6a)
-- Eén tabel met alle records als JSON. Nieuwe velden in de app vragen
-- hierdoor geen wijziging in de database.
-- Uitvoeren in Supabase → SQL Editor. Veilig om opnieuw te draaien.

create table if not exists public.records (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('exercises', 'templates', 'sessions', 'sets')),
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null,
  deleted boolean not null default false,
  server_updated_at timestamptz not null default clock_timestamp(),
  primary key (user_id, kind, id)
);

create index if not exists records_pull_idx on public.records (user_id, server_updated_at);

-- Alleen eigen rijen; verwijderen gebeurt met deleted = true, dus geen delete-policy.
alter table public.records enable row level security;

drop policy if exists "records_select_own" on public.records;
create policy "records_select_own" on public.records
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "records_insert_own" on public.records;
create policy "records_insert_own" on public.records
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "records_update_own" on public.records;
create policy "records_update_own" on public.records
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Supabase geeft standaard alle rechten (ook TRUNCATE, dat langs RLS gaat): eerst intrekken.
revoke all on public.records from anon, authenticated;
grant select, insert, update on public.records to authenticated;

-- Servertijd bij elke wijziging (voor "ophalen sinds") en nooit een
-- nieuwere versie overschrijven met een oudere (laatste wijziging wint).
create or replace function public.records_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return null; -- oudere versie: negeren
  end if;
  new.server_updated_at := clock_timestamp();
  return new;
end;
$$;

drop trigger if exists records_touch on public.records;
create trigger records_touch
  before insert or update on public.records
  for each row execute function public.records_touch();

revoke all on function public.records_touch() from public, anon, authenticated;

-- Eén gebruiker: elke volgende aanmelding wordt geweigerd.
create schema if not exists setlog_private;
revoke all on schema setlog_private from public, anon, authenticated;

create or replace function setlog_private.only_one_account()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from auth.users where id <> new.id) then
    raise exception 'Setlog heeft al een account' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists setlog_only_one_account on auth.users;
create trigger setlog_only_one_account
  before insert on auth.users
  for each row execute function setlog_private.only_one_account();
