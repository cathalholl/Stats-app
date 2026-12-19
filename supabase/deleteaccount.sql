-- Stats tracker: let a signed-in user delete their own account (GDPR / App Store requirement).
-- Run once in Supabase > SQL Editor > New query > Run.
--
-- What it does:
--  * Teams this user owns that have other coaches are handed to the longest-serving other coach,
--    so nobody else loses a team or its matches.
--  * Teams with no other coaches are deleted, with their matches.
--  * Their personal matches, memberships, role and last-seen time are deleted.
--  * Their name is removed from "last updated by" on team matches.
--  * The admin account can't delete itself here (so the app is never left without an admin).

create or replace function public.delete_account() returns void
language plpgsql security definer set search_path = public, auth as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if exists (select 1 from app_roles where user_id = uid and role = 'admin') then
    raise exception 'The admin account can''t be deleted from the app';
  end if;

  update teams t
     set owner = (select m.user_id from team_members m
                   where m.team_id = t.id and m.user_id <> uid
                   order by m.joined_at limit 1)
   where t.owner = uid
     and exists (select 1 from team_members m where m.team_id = t.id and m.user_id <> uid);

  update team_members m set role = 'owner'
    from teams t
   where t.id = m.team_id and t.owner = m.user_id and m.role <> 'owner';

  update team_matches set updated_by = null where updated_by = uid;

  -- Cascades to matches, team_members, app_roles, last_seen and any teams still owned by this user.
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
