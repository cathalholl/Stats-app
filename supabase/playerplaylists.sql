-- Playlists for chosen players. Run once in the Supabase SQL editor, after playlists.sql (safe to run again).
-- A playlist's "pl" is 0 (coaches only), 1 (every approved player) or 2 (only the players listed in "to").
-- A player never receives a playlist meant for someone else, or the list of who it was sent to.
create or replace function public.player_playlists(p_team uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(p - 'tid' - 'to' order by (p ->> 'u')::numeric desc), '[]'::jsonb)
    from team_matches m, jsonb_array_elements(coalesce(m.data -> 'pls', '[]'::jsonb)) p
   where m.team_id = p_team and m.mid = -2 and not m.deleted
     and coalesce(p ->> 'del', '0') <> '1'
     and (coalesce(p ->> 'pl', '0') = '1'
          or (p ->> 'pl' = '2' and coalesce(p -> 'to', '[]'::jsonb) ? auth.uid()::text))
     and exists (select 1 from team_players t where t.team_id = p_team and t.user_id = auth.uid() and t.status = 'approved');
$$;
revoke all on function public.player_playlists(uuid) from public, anon;
grant execute on function public.player_playlists(uuid) to authenticated;

-- Lets the app know that this script has been run, so it can show the option.
create or replace function public.playlists_version() returns int language sql immutable as $$ select 2 $$;
revoke all on function public.playlists_version() from public, anon;
grant execute on function public.playlists_version() to authenticated;
