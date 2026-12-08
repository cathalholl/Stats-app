-- Stats tracker: "last online" for the admin. Run once in Supabase > SQL Editor > New query > Run (after admin.sql).
-- Each phone records when it was last open (about every 5 minutes while the app is in use).
-- Only the admin can see it, in the Admin card on the Teams tab.

create table if not exists public.last_seen (
  user_id uuid primary key references auth.users(id) on delete cascade,
  seen_at timestamptz not null default now()
);
alter table public.last_seen enable row level security;  -- no policies: only the functions below can touch it

create or replace function public.touch_seen() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  insert into last_seen (user_id, seen_at) values (auth.uid(), now())
    on conflict (user_id) do update set seen_at = now();
end $$;

-- admin_users now also returns when each person was last online.
drop function if exists public.admin_users();
create function public.admin_users() returns table (user_id uuid, email text, role text, created_at timestamptz, last_seen timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  return query select u.id, u.email::text, coalesce(r.role, ''), u.created_at,
    greatest(s.seen_at, u.last_sign_in_at,
      (select max(m.updated_at) from matches m where m.user_id = u.id),
      (select max(t.updated_at) from team_matches t where t.updated_by = u.id))
    from auth.users u left join app_roles r on r.user_id = u.id left join last_seen s on s.user_id = u.id
    order by u.created_at;
end $$;

revoke all on function public.touch_seen(), public.admin_users() from public, anon;
grant execute on function public.touch_seen(), public.admin_users() to authenticated;
