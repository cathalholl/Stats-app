-- Stats tracker: admin and team-creator roles. Run once in Supabase > SQL Editor > New query > Run (after live.sql).
--
-- BEFORE RUNNING: change the email on the line marked  <<< YOUR EMAIL  to the email you sign in to the app with.
--
-- Rules this sets up:
--   * The admin (you) can create teams, give or remove "can create teams" for anyone, and delete any team.
--   * People you allow ("creators") can create teams and delete only their own teams.
--   * Everyone else can only join teams with a code.

create table if not exists public.app_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role    text not null check (role in ('admin', 'creator')),
  granted_at timestamptz not null default now()
);
alter table public.app_roles enable row level security;
revoke all on public.app_roles from anon, authenticated;  -- only reachable through the functions below

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_roles where user_id = auth.uid() and role = 'admin');
$$;
create or replace function public.can_create_teams() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_roles where user_id = auth.uid());
$$;
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select role from app_roles where user_id = auth.uid()), '');
$$;

-- Creating a team now needs the admin or creator role.
create or replace function public.create_team(p_name text) returns public.teams
language plpgsql security definer set search_path = public as $$
declare t teams;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if not can_create_teams() then raise exception 'Only people the admin allows can create teams'; end if;
  insert into teams (name, code, owner) values (trim(p_name), make_code(), auth.uid()) returning * into t;
  insert into team_members (team_id, user_id, email, role) values (t.id, auth.uid(), auth.jwt() ->> 'email', 'owner');
  return t;
end $$;

-- Deleting: the admin can delete any team; a creator only their own.
create or replace function public.delete_team(p_team uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (is_admin() or (is_owner(p_team) and can_create_teams())) then
    raise exception 'Only the admin, or the team''s creator, can delete a team';
  end if;
  delete from teams where id = p_team;
end $$;

-- Admin screens
create or replace function public.admin_users() returns table (user_id uuid, email text, role text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  return query select u.id, u.email::text, coalesce(r.role, ''), u.created_at
    from auth.users u left join app_roles r on r.user_id = u.id order by u.created_at;
end $$;

create or replace function public.admin_teams() returns table (id uuid, name text, owner_email text, members int, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  return query select t.id, t.name, u.email::text, (select count(*)::int from team_members m where m.team_id = t.id), t.created_at
    from teams t left join auth.users u on u.id = t.owner order by t.created_at;
end $$;

create or replace function public.set_creator(p_user uuid, p_allow boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Only the admin can change permissions'; end if;
  if exists (select 1 from app_roles where user_id = p_user and role = 'admin') then raise exception 'The admin keeps admin rights'; end if;
  if p_allow then
    insert into app_roles (user_id, role) values (p_user, 'creator') on conflict (user_id) do nothing;
  else
    delete from app_roles where user_id = p_user and role = 'creator';
  end if;
end $$;

revoke all on function public.my_role(), public.admin_users(), public.admin_teams(), public.set_creator(uuid, boolean) from public, anon;
grant execute on function public.my_role(), public.admin_users(), public.admin_teams(), public.set_creator(uuid, boolean) to authenticated;

-- Make you the admin.
do $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower('your@email.here');  -- <<< YOUR EMAIL
  if uid is null then raise exception 'No account with that email. Put the email you sign in to the app with on the line marked YOUR EMAIL.'; end if;
  insert into app_roles (user_id, role) values (uid, 'admin') on conflict (user_id) do update set role = 'admin';
end $$;
