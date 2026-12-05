-- Stats tracker: several phones on one team match. Run once in Supabase > SQL Editor > New query > Run (after teams.sql).
-- When a phone saves a team match, the server combines it with what is already stored
-- (every phone's stats, subs and deletions are kept) instead of overwriting it.

create or replace function public.merge_match(o jsonb, n jsonb) returns jsonb
language plpgsql immutable as $$
declare
  del jsonb; sdel jsonb; ev jsonb; subs jsonb; r jsonb := n;
begin
  if o is null or n is null or o = '{}'::jsonb or n = '{}'::jsonb then return n; end if;

  select coalesce(jsonb_agg(distinct x), '[]'::jsonb) into del from (
    select jsonb_array_elements_text(coalesce(o->'del', '[]'::jsonb)) x
    union select jsonb_array_elements_text(coalesce(n->'del', '[]'::jsonb))) q;
  select coalesce(jsonb_agg(distinct x), '[]'::jsonb) into sdel from (
    select jsonb_array_elements_text(coalesce(o->'sdel', '[]'::jsonb)) x
    union select jsonb_array_elements_text(coalesce(n->'sdel', '[]'::jsonb))) q;

  select coalesce(jsonb_agg(e order by (e->>'per')::numeric, (e->>'sec')::numeric, (e->>'id')::numeric), '[]'::jsonb) into ev from (
    select distinct on (e->>'id') e from (
      select e, 0 pri from jsonb_array_elements(coalesce(n->'ev', '[]'::jsonb)) e
      union all select e, 1 from jsonb_array_elements(coalesce(o->'ev', '[]'::jsonb)) e) a
    order by e->>'id', pri) b
  where not (del ? (e->>'id'));

  select coalesce(jsonb_agg(s order by (s->>'per')::numeric, (s->>'sec')::numeric, (s->>'id')::numeric), '[]'::jsonb) into subs from (
    select distinct on (s->>'id') s from (
      select s, 0 pri from jsonb_array_elements(coalesce(n->'subs', '[]'::jsonb)) s
      union all select s, 1 from jsonb_array_elements(coalesce(o->'subs', '[]'::jsonb)) s) a
    order by s->>'id', pri) b
  where not (sdel ? (s->>'id'));

  r := r || jsonb_build_object('ev', ev, 'del', del, 'subs', subs, 'sdel', sdel);

  -- The clock follows whichever phone changed it last.
  if coalesce((o->>'cu')::numeric, 0) > coalesce((n->>'cu')::numeric, 0) then
    r := r || jsonb_strip_nulls(jsonb_build_object('host', o->'host', 'hostEmail', o->'hostEmail',
      'cs', o->'cs', 'cu', o->'cu', 'run', o->'run', 'per', o->'per'));
  end if;
  return r;
end $$;

create or replace function public.team_matches_touch() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.deleted and (tg_op = 'INSERT' or not old.deleted) and not is_owner(new.team_id) then
    raise exception 'Only the team owner can delete matches';
  end if;
  if tg_op = 'UPDATE' and not new.deleted and not old.deleted then
    new.data := merge_match(old.data, new.data);
  end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;
