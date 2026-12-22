-- Stats tracker: invite-only sign-up, invite codes and blocking accounts.
-- Run once in Supabase > SQL Editor > New query > Run (after players.sql). Safe to run again.
--
-- What it sets up:
--   * A new account needs a coach code, a player code or an invite code. The database checks it, so it can't be skipped.
--   * The admin can create and cancel invite codes. Each works once and lasts 7 days.
--   * The admin can block an account and unblock it again.
--   * Existing accounts are not affected.
--
-- To go back to open sign-up:  drop trigger if exists signup_needs_code on auth.users;
-- (People added by hand in Supabase > Authentication are also stopped while this is on.)

create table if not exists public.invites (
  code       text primary key,
  note       text not null default '',
  creator    boolean not null default false,          -- the new account may create teams
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  used_at    timestamptz,
  used_by    uuid references auth.users (id) on delete set null
);
create table if not exists public.blocked_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  blocked_at timestamptz not null default now()
);
alter table public.invites enable row level security;        -- no policies: only the functions below can touch them
alter table public.blocked_users enable row level security;
revoke all on public.invites, public.blocked_users from anon, authenticated;

-- Which kind of code is it? '' when it isn't valid. Used by the sign-up screen before an account exists.
create or replace function public.check_code(p_code text) returns text
language sql stable security definer set search_path = public as $$
  with c as (select upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')) as k)
  select case
    when k = '' then ''
    when exists (select 1 from teams where code = k) then 'coach'
    when exists (select 1 from teams where player_code = k) then 'player'
    when exists (select 1 from invites where code = k and used_at is null and expires_at > now()) then 'invite'
    else '' end from c;
$$;

-- Runs whenever an account is created: no valid code, no account.
create or replace function public.signup_needs_code() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  k  text := upper(regexp_replace(coalesce(new.raw_user_meta_data ->> 'code', ''), '[^A-Za-z0-9]', '', 'g'));
  nm text := trim(coalesce(new.raw_user_meta_data ->> 'name', ''));
  t  teams;
  i  invites;
begin
  if k = '' then raise exception 'A code is needed to create an account'; end if;
  select * into t from teams where code = k;
  if t.id is not null then
    insert into team_members (team_id, user_id, email) values (t.id, new.id, new.email);
    return new;
  end if;
  select * into t from teams where player_code = k;
  if t.id is not null then
    if length(nm) < 2 or length(nm) > 60 then raise exception 'Enter your name as it appears on the team sheet'; end if;
    insert into team_players (team_id, user_id, name, email) values (t.id, new.id, nm, new.email);
    return new;
  end if;
  update invites set used_at = now(), used_by = new.id
   where code = k and used_at is null and expires_at > now() returning * into i;
  if i.code is null then raise exception 'That code is not valid'; end if;
  if i.creator then insert into app_roles (user_id, role) values (new.id, 'creator') on conflict (user_id) do nothing; end if;
  return new;
end $$;
revoke all on function public.signup_needs_code() from public, anon, authenticated;
drop trigger if exists signup_needs_code on auth.users;
create trigger signup_needs_code after insert on auth.users for each row execute function public.signup_needs_code();

-- Invites (admin only)
create or replace function public.admin_invites() returns table (code text, note text, creator boolean, created_at timestamptz, expires_at timestamptz, used_at timestamptz, used_email text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  return query select i.code, i.note, i.creator, i.created_at, i.expires_at, i.used_at, u.email::text
    from invites i left join auth.users u on u.id = i.used_by
   where i.used_at is null or i.used_at > now() - interval '30 days' order by i.created_at desc;
end $$;

create or replace function public.create_invite(p_note text, p_creator boolean) returns text
language plpgsql security definer set search_path = public as $$
declare k text;
begin
  if not is_admin() then raise exception 'Only the admin can create invites'; end if;
  delete from invites where used_at is null and expires_at < now() - interval '30 days';
  k := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into invites (code, note, creator) values (k, left(trim(coalesce(p_note, '')), 60), coalesce(p_creator, false));
  return k;
end $$;

create or replace function public.cancel_invite(p_code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Only the admin can cancel invites'; end if;
  delete from invites where code = p_code and used_at is null;
end $$;

-- Blocking. A blocked account loses its team data straight away and can't sign in again.
create or replace function public.is_blocked() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from blocked_users where user_id = auth.uid());
$$;
create or replace function public.is_member(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from team_members where team_id = t and user_id = auth.uid()) and not is_blocked();
$$;
create or replace function public.is_owner(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from teams where id = t and owner = auth.uid()) and not is_blocked();
$$;
create or replace function public.can_create_teams() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_roles where user_id = auth.uid()) and not is_blocked();
$$;
drop policy if exists "not blocked" on public.matches;
create policy "not blocked" on public.matches as restrictive for all to authenticated
  using (not is_blocked()) with check (not is_blocked());

-- A blocked account can't join or re-join a team while its old sign-in runs out (up to an hour).
create or replace function public.refuse_blocked() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from blocked_users where user_id = new.user_id) then raise exception 'This account is blocked'; end if;
  return new;
end $$;
revoke all on function public.refuse_blocked() from public, anon, authenticated;
drop trigger if exists refuse_blocked on public.team_members;
create trigger refuse_blocked before insert on public.team_members for each row execute function public.refuse_blocked();
drop trigger if exists refuse_blocked on public.team_players;
create trigger refuse_blocked before insert on public.team_players for each row execute function public.refuse_blocked();

create or replace function public.set_blocked(p_user uuid, p_block boolean) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not is_admin() then raise exception 'Only the admin can block accounts'; end if;
  if exists (select 1 from app_roles where user_id = p_user and role = 'admin') then raise exception 'The admin account can''t be blocked'; end if;
  if p_block then
    insert into blocked_users (user_id) values (p_user) on conflict (user_id) do nothing;
    delete from team_players where user_id = p_user;               -- a player has to be approved again if unblocked
    update auth.users set banned_until = now() + interval '100 years' where id = p_user;
    delete from auth.sessions where user_id = p_user;              -- signs them out everywhere
  else
    delete from blocked_users where user_id = p_user;
    update auth.users set banned_until = null where id = p_user;
  end if;
end $$;

-- The admin's list of people now also says who is blocked.
drop function if exists public.admin_users();
create function public.admin_users() returns table (user_id uuid, email text, role text, created_at timestamptz, last_seen timestamptz, blocked boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  return query select u.id, u.email::text, coalesce(r.role, ''), u.created_at,
    greatest(s.seen_at, u.last_sign_in_at,
      (select max(m.updated_at) from matches m where m.user_id = u.id),
      (select max(t.updated_at) from team_matches t where t.updated_by = u.id)),
    exists (select 1 from blocked_users b where b.user_id = u.id)
    from auth.users u left join app_roles r on r.user_id = u.id left join last_seen s on s.user_id = u.id
    order by u.created_at;
end $$;

revoke all on function public.check_code(text), public.is_blocked(), public.admin_invites(), public.create_invite(text, boolean),
  public.cancel_invite(text), public.set_blocked(uuid, boolean), public.admin_users() from public, anon;
grant execute on function public.check_code(text) to anon, authenticated;
grant execute on function public.is_blocked(), public.admin_invites(), public.create_invite(text, boolean),
  public.cancel_invite(text), public.set_blocked(uuid, boolean), public.admin_users() to authenticated;
