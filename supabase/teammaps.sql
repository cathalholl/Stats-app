-- Stats tracker: team maps for players, without names. Run once in Supabase > SQL Editor > New query > Run.
-- Needs players.sql first. If players.sql is ever run again, run this again after it.
--
-- * A coach can let players see their team's shots, puckouts and deliveries as dots on the pitch.
--   It is off until a coach turns it on (Teams > Players).
-- * Names and numbers of other players are removed here, before anything is sent to a player.
--   This now applies to team stats too: players get the totals, not who did what.
-- * The one exception is "Whole team" clips, which list who is in each clip. If a coach chooses
--   that along with team stats, matches with a YouTube video still carry names and numbers.

alter table public.teams alter column pset set default '{"team":false,"clips":"own","maps":false,"hidden":[]}'::jsonb;
update public.teams set pset = pset || '{"maps":false}'::jsonb where not pset ? 'maps';

-- Server-side trim of one match for one player
create or replace function public.player_trim(d jsonb, nm text, show_team boolean, clips text, show_maps boolean) returns jsonb
language plpgsql immutable set search_path = public as $$
declare k int; num int; arr jsonb; teams_out jsonb := '[]'::jsonb; ev jsonb; subs jsonb; v jsonb; own_ids text[]; extra jsonb;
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

  extra := jsonb_build_object('me', jsonb_build_object('team', k, 'num', num), 'clips', coalesce(clips, 'none'), 'maps', show_maps)
           || case when v is null then '{}'::jsonb else jsonb_build_object('vid', v) end;

  -- whole team clips show who is in each clip, so those matches keep the names
  if show_team and clips = 'team' and v is not null then
    return (d - 'del' - 'sdel' - 'vid' - 'host' - 'hostEmail' - 'cs' - 'cu' - 'run' - 'squads') || extra;
  end if;

  for k2 in 0..1 loop
    arr := coalesce(d -> 'teams' -> k2 -> 'players', '[]'::jsonb);
    teams_out := teams_out || jsonb_build_array(jsonb_build_object(
      'name', d -> 'teams' -> k2 -> 'name',
      'players', (select coalesce(jsonb_agg(case when k2 = k and n = num then a.v else to_jsonb(''::text) end order by n), '[]'::jsonb)
                    from jsonb_array_elements(arr) with ordinality a(v, n))));
  end loop;

  -- own events in full; others without a number or name, and with a place on the pitch only for team maps
  select coalesce(jsonb_agg(case when x.mine then x.e else
           jsonb_build_object('id', x.e -> 'id', 'team', x.e -> 'team', 'per', x.e -> 'per', 'sec', x.e -> 'sec', 'stat', x.e -> 'stat', 'p', x.e -> 'p')
           || case when x.map then jsonb_strip_nulls(jsonb_build_object('x', x.e -> 'x', 'y', x.e -> 'y', 'tx', x.e -> 'tx', 'ty', x.e -> 'ty',
                'res', x.e -> 'res', 'ret', x.e -> 'ret', 'how', x.e -> 'how')) else '{}'::jsonb end
         end order by x.n), '[]'::jsonb)
    into ev
    from (select e, n,
                 (k is not null and (e ->> 'team')::int = k and coalesce((e ->> 'num')::int = num, false)) as mine,
                 (show_maps and k is not null and (e ->> 'team')::int = k and (e ? 'x' or e ? 'res' or e ? 'ret')) as map
            from jsonb_array_elements(coalesce(d -> 'ev', '[]'::jsonb)) with ordinality t(e, n)) x
   where show_team or x.mine or x.map or lower(x.e ->> 'stat') = 'goal' or coalesce((x.e ->> 'p')::numeric, 0) > 0;

  select coalesce(jsonb_agg(s), '[]'::jsonb) into subs
    from jsonb_array_elements(coalesce(d -> 'subs', '[]'::jsonb)) s
   where k is not null and (s ->> 'team')::int = k and ((s ->> 'on')::int = num or (s ->> 'off')::int = num);

  return jsonb_build_object('mid', d -> 'mid', 'teams', teams_out, 'ev', ev, 'subs', subs, 'stats', d -> 'stats',
    'per', d -> 'per', 'sec', d -> 'sec', 'h1', d -> 'h1', 'ft', d -> 'ft', 'comp', d -> 'comp', 'u', d -> 'u') || extra;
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
    select m.mid, player_trim(m.data, tp.name, coalesce((st ->> 'team')::boolean, false), coalesce(st ->> 'clips', 'own'), coalesce((st ->> 'maps')::boolean, false)), m.updated_at
      from team_matches m
     where m.team_id = p_team and not m.deleted and m.mid >= 0
       and not coalesce(st -> 'hidden', '[]'::jsonb) ? m.mid::text
     order by m.mid desc;
end $$;

create or replace function public.set_player_settings(p_team uuid, p_set jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_member(p_team) then raise exception 'Only coaches on this team can do that'; end if;
  update teams set pset = jsonb_build_object('team', coalesce((p_set ->> 'team')::boolean, false),
                                             'clips', case when p_set ->> 'clips' in ('none', 'own', 'team') then p_set ->> 'clips' else 'own' end,
                                             'maps', coalesce((p_set ->> 'maps')::boolean, false),
                                             'hidden', coalesce(p_set -> 'hidden', '[]'::jsonb)) where id = p_team;
end $$;

revoke all on function public.player_trim(jsonb, text, boolean, text, boolean), public.player_matches(uuid), public.set_player_settings(uuid, jsonb) from public, anon;
revoke all on function public.player_trim(jsonb, text, boolean, text, boolean) from authenticated;
grant execute on function public.player_matches(uuid), public.set_player_settings(uuid, jsonb) to authenticated;
