-- Playlists for players. Run once in the Supabase SQL editor (safe to run again).
-- Coaches' playlists are stored in team_matches as one row per team with mid = -2.
-- A player only gets the ones a coach has switched to "Players too", and only on a team that has approved them.
create or replace function public.player_playlists(p_team uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(p - 'tid' order by (p ->> 'u')::numeric desc), '[]'::jsonb)
    from team_matches m, jsonb_array_elements(coalesce(m.data -> 'pls', '[]'::jsonb)) p
   where m.team_id = p_team and m.mid = -2 and not m.deleted
     and coalesce(p ->> 'pl', '0') = '1' and coalesce(p ->> 'del', '0') <> '1'
     and exists (select 1 from team_players t where t.team_id = p_team and t.user_id = auth.uid() and t.status = 'approved');
$$;
revoke all on function public.player_playlists(uuid) from public, anon;
grant execute on function public.player_playlists(uuid) to authenticated;
