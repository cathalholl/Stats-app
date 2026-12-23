-- Stats tracker: let the admin delete an account from the Admin list.
-- Run once in Supabase > SQL Editor > New query > Run (after invites.sql). Safe to run again.
-- Running it deletes nobody. It only adds the functions the Delete button uses.
--
-- What deleting an account does (the same as when someone deletes their own account):
--  * Teams they own that have other coaches are handed to the longest-serving other coach who isn't blocked.
--  * Teams with no other coach to take over are deleted, with their matches.
--  * Their personal matches, memberships, player link, role and last-seen time are deleted.
--  * An admin account can't be deleted.

-- Who takes over a team when p_user goes? Null when nobody can.
create or replace function public.team_heir(p_team uuid, p_user uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select m.user_id from team_members m
   where m.team_id = p_team and m.user_id <> p_user
     and not exists (select 1 from blocked_users b where b.user_id = m.user_id)
   order by m.joined_at, m.user_id limit 1;
$$;

-- Does the work. Can't be called from the app: only by the two functions below.
create or replace function public.remove_account(p_user uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if exists (select 1 from app_roles where user_id = p_user and role = 'admin') then
    raise exception 'The admin account can''t be deleted from the app';
  end if;

  update teams t set owner = team_heir(t.id, p_user)
   where t.owner = p_user and team_heir(t.id, p_user) is not null;

  update team_members m set role = 'owner'
    from teams t
   where t.id = m.team_id and t.owner = m.user_id and m.role <> 'owner';

  update team_matches set updated_by = null where updated_by = p_user;

  -- Cascades to matches, team_members, team_players, app_roles, last_seen and any teams still owned by this user.
  delete from auth.users where id = p_user;
end;
$$;

create or replace function public.delete_account() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  perform remove_account(auth.uid());
end;
$$;

-- What would happen to the teams this person owns? Shown before the admin confirms.
create or replace function public.admin_delete_preview(p_user uuid)
returns table (name text, heir_email text, matches bigint, players bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  return query select t.name::text, (select u.email::text from auth.users u where u.id = team_heir(t.id, p_user)),
    (select count(*) from team_matches x where x.team_id = t.id and x.mid > 0),
    (select count(*) from team_players y where y.team_id = t.id)
    from teams t where t.owner = p_user order by t.name;
end;
$$;

create or replace function public.admin_delete_user(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Only the admin can delete accounts'; end if;
  if not exists (select 1 from auth.users where id = p_user) then raise exception 'That account is already gone'; end if;
  perform remove_account(p_user);
end;
$$;

revoke all on function public.team_heir(uuid, uuid), public.remove_account(uuid) from public, anon, authenticated;
revoke all on function public.delete_account(), public.admin_delete_preview(uuid), public.admin_delete_user(uuid) from public, anon;
grant execute on function public.delete_account(), public.admin_delete_preview(uuid), public.admin_delete_user(uuid) to authenticated;
