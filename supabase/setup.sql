-- Stats tracker: run once in Supabase > SQL Editor > New query > Run.
-- One row per match, owned by the signed-in user. Nobody can read anyone else's rows.

create table if not exists public.matches (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  mid        bigint      not null,          -- the app's match id
  data       jsonb       not null,          -- the whole match
  deleted    boolean     not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, mid)
);

create index if not exists matches_user_updated on public.matches (user_id, updated_at);

-- The server sets updated_at on every write, so phones with wrong clocks still sync correctly.
create or replace function public.matches_touch() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  new.user_id := auth.uid();
  return new;
end $$;

drop trigger if exists matches_touch on public.matches;
create trigger matches_touch before insert or update on public.matches
  for each row execute function public.matches_touch();

alter table public.matches enable row level security;

drop policy if exists "own matches: read"   on public.matches;
drop policy if exists "own matches: insert" on public.matches;
drop policy if exists "own matches: update" on public.matches;
drop policy if exists "own matches: delete" on public.matches;
create policy "own matches: read"   on public.matches for select to authenticated using (user_id = (select auth.uid()));
create policy "own matches: insert" on public.matches for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own matches: update" on public.matches for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own matches: delete" on public.matches for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.matches from anon;
grant select, insert, update, delete on public.matches to authenticated;
