-- Stats tracker: player access (view only). Run once in Supabase > SQL Editor > New query > Run.
-- teammaps.sql replaces player_matches, player_trim and set_player_settings: run it again after this file.
--
-- * Each team gets a separate PLAYER code. Players join with it, type their name, and wait.
-- * A coach on the team approves them (and can correct the name to match the team sheet).
-- * Players are NOT team members: they can never read team_matches directly or change anything.
--   They only get data through player_matches(), which trims each match on the server:
--   unless the team allows "team stats", a player gets only their own events, the scores,
--   and no other player names.

alter table public.teams add column if not exists player_code text unique default public.make_code();
alter table public.teams add column if not exists pset jsonb not null default '{"team":false,"clips":"own","hidden":[]}'::jsonb;
update public.teams set player_code = public.make_code() where player_code is null;

create table if not exists public.team_players (
  team_id     uuid not null references public.teams (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  name        text not null check (length(trim(name)) between 1 and 60),
  email       text,
  status      text not null default 'pending' check (status in ('pending', 'approved')),
  created_at  timestamptz not null default now(),
  approved_at timestamptz,
  primary key (team_id, user_id)
);
alter table public.team_players enable row level security;   -- no policies: only the functions below reach it
revoke all on public.team_players from anon, authenticated;

-- Player: join a team with its player code
create or replace function public.join_as_player(p_code text, p_name text) returns table (team_id uuid, team_name text, status text)
language plpgsql security definer set search_path = public as $$
declare t teams; nm text := trim(coalesce(p_name, ''));
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if length(nm) < 2 or length(nm) > 60 then raise exception 'Enter your name as it appears on the team sheet'; end if;
  select * into t from teams where player_code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if t.id is null then raise exception 'No team has that player code'; end if;
  if exists (select 1 from team_members m where m.user_id = auth.uid()) or exists (select 1 from app_roles r where r.user_id = auth.uid()) then
    raise exception 'This is a coach account. Players need their own account to join with a player code.';
  end if;
  insert into team_players (team_id, user_id, name, email) values (t.id, auth.uid(), nm, auth.jwt() ->> 'email')
    on conflict on constraint team_players_pkey do update set name = excluded.name
      where team_players.status = 'pending';
  return query select t.id, t.name, tp.status from team_players tp where tp.team_id = t.id and tp.user_id = auth.uid();
end $$;

-- Player: my teams and whether I'm approved
create or replace function public.player_teams() returns table (team_id uuid, team_name text, name text, status text, show_team boolean)
language sql stable security definer set search_path = public as $$
  select t.id, t.name, tp.name, tp.status, coalesce((t.pset ->> 'team')::boolean, false)
    from team_players tp join teams t on t.id = tp.team_id
   where tp.user_id = auth.uid()
   order by tp.created_at;
$$;

create or replace function public.player_leave(p_team uuid) returns void
language sql security definer set search_path = public as $$
  delete from team_players where team_id = p_team and user_id = auth.uid();
$$;

-- Server-side trim of one match for one player
drop function if exists public.player_trim(jsonb, text, boolean);
-- clips: 'none' | 'own' | 'team'. Only YouTube videos are shared (a video file lives on the coach's phone).
create or replace function public.player_trim(d jsonb, nm text, show_team boolean, clips text) returns jsonb
language plpgsql immutable set search_path = public as $$
declare k int; num int; i int; arr jsonb; teams_out jsonb := '[]'::jsonb; ev jsonb; subs jsonb; v jsonb; own_ids text[];
begin
  for k2 in 0..1 loop
    arr := coalesce(d -> 'teams' -> k2 -> 'players', '[]'::jsonb);
    for i in 0 .. jsonb_array_length(arr) - 1 loop
      if lower(btrim(arr ->> i)) = lower(btrim(nm)) and btrim(arr ->> i) <> '' then k := k2; num := i + 1; exit; end if;
    end loop;
    exit when k is not null;
  end loop;

  v := d -> 'vid';
  if clips not in ('own', 'team') or v is null or coalesce(v ->> 'src', '') <> 'yt' then v := null;
  elsif clips = 'own' then
    select coalesce(array_agg(e ->> 'id'), '{}') into own_ids from jsonb_array_elements(coalesce(d -> 'ev', '[]'::jsonb)) e
     where k is not null and (e ->> 'team')::int = k and (e ->> 'num')::int = num;
    v := (v - 'cl') || jsonb_build_object('cl', coalesce((select jsonb_object_agg(c.key, c.value) from jsonb_each(coalesce(v -> 'cl', '{}'::jsonb)) c where c.key = any(own_ids)), '{}'::jsonb));
  end if;

  if show_team then
    return (d - 'del' - 'sdel' - 'vid' - 'host' - 'hostEmail' - 'cs' - 'cu' - 'run' - 'squads')
           || jsonb_build_object('me', jsonb_build_object('team', k, 'num', num), 'clips', coalesce(clips, 'none'))
           || case when v is null then '{}'::jsonb else jsonb_build_object('vid', v) end;
  end if;

  for k2 in 0..1 loop
    arr := coalesce(d -> 'teams' -> k2 -> 'players', '[]'::jsonb);
    teams_out := teams_out || jsonb_build_array(jsonb_build_object(
      'name', d -> 'teams' -> k2 -> 'name',
      'players', (select coalesce(jsonb_agg(case when k2 = k and n = num then a.v else to_jsonb(''::text) end order by n), '[]'::jsonb)
                    from jsonb_array_elements(arr) with ordinality a(v, n))));
  end loop;

  select coalesce(jsonb_agg(case
           when k is not null and (e ->> 'team')::int = k and (e ->> 'num')::int = num then e
           else jsonb_build_object('id', e -> 'id', 'team', e -> 'team', 'per', e -> 'per', 'sec', e -> 'sec', 'stat', e -> 'stat', 'p', e -> 'p')
         end), '[]'::jsonb)
    into ev
    from jsonb_array_elements(coalesce(d -> 'ev', '[]'::jsonb)) e
   where (k is not null and (e ->> 'team')::int = k and (e ->> 'num')::int = num)
      or lower(e ->> 'stat') = 'goal' or coalesce((e ->> 'p')::numeric, 0) > 0;

  select coalesce(jsonb_agg(s), '[]'::jsonb) into subs
    from jsonb_array_elements(coalesce(d -> 'subs', '[]'::jsonb)) s
   where k is not null and (s ->> 'team')::int = k and ((s ->> 'on')::int = num or (s ->> 'off')::int = num);

  return jsonb_build_object('mid', d -> 'mid', 'teams', teams_out, 'ev', ev, 'subs', subs, 'stats', d -> 'stats',
    'per', d -> 'per', 'sec', d -> 'sec', 'h1', d -> 'h1', 'ft', d -> 'ft', 'comp', d -> 'comp', 'u', d -> 'u',
    'me', jsonb_build_object('team', k, 'num', num), 'clips', coalesce(clips, 'none'))
    || case when v is null then '{}'::jsonb else jsonb_build_object('vid', v) end;
end $$;

-- Player: the team's matches, trimmed
create or replace function public.player_matches(p_team uuid) returns table (mid bigint, data jsonb, updated_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare tp team_players; st jsonb;
begin
  select * into tp from team_players where team_id = p_team and user_id = auth.uid() and status = 'approved';
  if tp.user_id is null then raise exception 'Waiting for a coach to approve you'; end if;
  select pset into st from teams where id = p_team;
  return query
    select m.mid, player_trim(m.data, tp.name, coalesce((st ->> 'team')::boolean, false), coalesce(st ->> 'clips', 'own')), m.updated_at
      from team_matches m
     where m.team_id = p_team and not m.deleted and m.mid >= 0
       and not coalesce(st -> 'hidden', '[]'::jsonb) ? m.mid::text
     order by m.mid desc;
end $$;

-- Coaches: players on my teams, codes and settings
create or replace function public.team_players_admin() returns table (team_id uuid, player_code text, pset jsonb, players jsonb)
language sql stable security definer set search_path = public as $$
  select t.id, t.player_code, t.pset,
         coalesce((select jsonb_agg(jsonb_build_object('user_id', p.user_id, 'name', p.name, 'email', p.email, 'status', p.status, 'created_at', p.created_at) order by p.status, p.created_at)
                     from team_players p where p.team_id = t.id), '[]'::jsonb)
    from teams t where is_member(t.id);
$$;

create or replace function public.approve_player(p_team uuid, p_user uuid, p_name text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_member(p_team) then raise exception 'Only coaches on this team can do that'; end if;
  if length(trim(coalesce(p_name, ''))) < 1 then raise exception 'Enter the player''s name as on the team sheet'; end if;
  update team_players set status = 'approved', name = trim(p_name), approved_at = now() where team_id = p_team and user_id = p_user;
end $$;

create or replace function public.remove_player(p_team uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_member(p_team) then raise exception 'Only coaches on this team can do that'; end if;
  delete from team_players where team_id = p_team and user_id = p_user;
end $$;

create or replace function public.set_player_settings(p_team uuid, p_set jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_member(p_team) then raise exception 'Only coaches on this team can do that'; end if;
  update teams set pset = jsonb_build_object('team', coalesce((p_set ->> 'team')::boolean, false),
                                             'clips', case when p_set ->> 'clips' in ('none', 'own', 'team') then p_set ->> 'clips' else 'own' end,
                                             'hidden', coalesce(p_set -> 'hidden', '[]'::jsonb)) where id = p_team;
end $$;

create or replace function public.new_player_code(p_team uuid) returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not is_owner(p_team) then raise exception 'Only the team owner can do that'; end if;
  update teams set player_code = make_code() where id = p_team returning player_code into c;
  return c;
end $$;

-- Coaches and players are kept apart: an account that is a player can't join as a coach.
create or replace function public.join_team(p_code text) returns public.teams
language plpgsql security definer set search_path = public as $$
declare t teams;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if exists (select 1 from team_players p where p.user_id = auth.uid()) then
    raise exception 'This is a player account. Coaches need their own account to join with a coach code.';
  end if;
  select * into t from teams where code = upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g'));
  if t.id is null then raise exception 'No team has that code'; end if;
  insert into team_members (team_id, user_id, email) values (t.id, auth.uid(), auth.jwt() ->> 'email')
    on conflict (team_id, user_id) do nothing;
  return t;
end $$;

revoke all on function public.join_as_player(text, text), public.player_teams(), public.player_leave(uuid), public.player_matches(uuid),
  public.team_players_admin(), public.approve_player(uuid, uuid, text), public.remove_player(uuid, uuid),
  public.set_player_settings(uuid, jsonb), public.new_player_code(uuid), public.player_trim(jsonb, text, boolean, text) from public, anon;
grant execute on function public.join_as_player(text, text), public.player_teams(), public.player_leave(uuid), public.player_matches(uuid),
  public.team_players_admin(), public.approve_player(uuid, uuid, text), public.remove_player(uuid, uuid),
  public.set_player_settings(uuid, jsonb), public.new_player_code(uuid) to authenticated;
