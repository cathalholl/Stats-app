-- Stats tracker: teams. Run once in Supabase > SQL Editor > New query > Run (after setup.sql).
-- A team has one owner and any number of coaches. Coaches join with a code.
-- Team matches live in team_matches, visible to every member of that team.

create table if not exists public.teams (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (length(trim(name)) between 1 and 60),
  code       text not null unique,
  owner      uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.team_members (
  team_id   uuid not null references public.teams (id) on delete cascade,
  user_id   uuid not null references auth.users (id) on delete cascade,
  email     text,
  role      text not null default 'coach' check (role in ('owner', 'coach')),
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);

create table if not exists public.team_matches (
  team_id    uuid   not null references public.teams (id) on delete cascade,
  mid        bigint not null,
  data       jsonb  not null,
  deleted    boolean not null default false,
  updated_by uuid,
  updated_at timestamptz not null default now(),
  primary key (team_id, mid)
);
create index if not exists team_matches_updated on public.team_matches (team_id, updated_at);

-- Helpers (security definer so policies don't loop on themselves)
create or replace function public.is_member(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from team_members where team_id = t and user_id = auth.uid());
$$;
create or replace function public.is_owner(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from teams where id = t and owner = auth.uid());
$$;

-- Server stamps who/when on every team match write; only the owner may delete one.
create or replace function public.team_matches_touch() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.deleted and (tg_op = 'INSERT' or not old.deleted) and not is_owner(new.team_id) then
    raise exception 'Only the team owner can delete matches';
  end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;
drop trigger if exists team_matches_touch on public.team_matches;
create trigger team_matches_touch before insert or update on public.team_matches
  for each row execute function public.team_matches_touch();

-- Row level security
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.team_matches enable row level security;

drop policy if exists "teams: members read" on public.teams;
create policy "teams: members read" on public.teams for select to authenticated using (is_member(id));

drop policy if exists "members: team members read" on public.team_members;
drop policy if exists "members: owner removes, or leave" on public.team_members;
create policy "members: team members read" on public.team_members for select to authenticated using (is_member(team_id));
create policy "members: owner removes, or leave" on public.team_members for delete to authenticated
  using ((is_owner(team_id) and role <> 'owner') or (user_id = (select auth.uid()) and role <> 'owner'));

drop policy if exists "team matches: members read" on public.team_matches;
drop policy if exists "team matches: members add" on public.team_matches;
drop policy if exists "team matches: members edit" on public.team_matches;
create policy "team matches: members read" on public.team_matches for select to authenticated using (is_member(team_id));
create policy "team matches: members add"  on public.team_matches for insert to authenticated with check (is_member(team_id));
create policy "team matches: members edit" on public.team_matches for update to authenticated using (is_member(team_id)) with check (is_member(team_id));

revoke all on public.teams, public.team_members, public.team_matches from anon;
grant select on public.teams to authenticated;
grant select, delete on public.team_members to authenticated;
grant select, insert, update on public.team_matches to authenticated;

-- Actions the app calls
create or replace function public.make_code() returns text
language sql volatile as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + floor(random() * 31)::int, 1), '')
  from generate_series(1, 6);
$$;

create or replace function public.create_team(p_name text) returns public.teams
language plpgsql security definer set search_path = public as $$
declare t teams;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  insert into teams (name, code, owner) values (trim(p_name), make_code(), auth.uid()) returning * into t;
  insert into team_members (team_id, user_id, email, role) values (t.id, auth.uid(), auth.jwt() ->> 'email', 'owner');
  return t;
end $$;

create or replace function public.join_team(p_code text) returns public.teams
language plpgsql security definer set search_path = public as $$
declare t teams;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select * into t from teams where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g'));
  if t.id is null then raise exception 'No team has that code'; end if;
  insert into team_members (team_id, user_id, email) values (t.id, auth.uid(), auth.jwt() ->> 'email')
    on conflict (team_id, user_id) do nothing;
  return t;
end $$;

create or replace function public.new_team_code(p_team uuid) returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not is_owner(p_team) then raise exception 'Only the team owner can do that'; end if;
  update teams set code = make_code() where id = p_team returning code into c;
  return c;
end $$;

create or replace function public.delete_team(p_team uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_owner(p_team) then raise exception 'Only the team owner can do that'; end if;
  delete from teams where id = p_team;
end $$;

revoke all on function public.create_team(text), public.join_team(text), public.new_team_code(uuid), public.delete_team(uuid) from public, anon;
grant execute on function public.create_team(text), public.join_team(text), public.new_team_code(uuid), public.delete_team(uuid) to authenticated;
