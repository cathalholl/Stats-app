-- Stats tracker: match day helpers. Run once in Supabase > SQL Editor > New query > Run (after live.sql and invites.sql).
-- A coach splits a team match between volunteers. Each helper has a code for that one match and no account.
-- * Helpers never touch the tables: they only reach helper_sync, which checks the code every time.
-- * They get the team sheet, the clock and the score, and can only add or undo the stats they were given.
-- * Only the helper with the clock can change the clock, full time and substitutions.
-- * A code stops at full time. Stats still waiting on a phone with no signal are taken for 12 hours after that.

create table if not exists public.match_helpers (
  code       text primary key,
  team_id    uuid not null references public.teams (id) on delete cascade,
  mid        bigint not null,
  slot       int not null check (slot between 1 and 6),
  stats      jsonb not null default '[]'::jsonb,       -- the stats they log now
  was        jsonb not null default '[]'::jsonb,       -- every stat they have had, so late uploads still count
  clock      boolean not null default false,
  name       text not null default '',
  dev        text,                                     -- the phone using the code
  seen_at    timestamptz,
  created_at timestamptz not null default now(),
  unique (team_id, mid, slot)
);
alter table public.match_helpers enable row level security;   -- no policies: only the functions below can touch it
revoke all on public.match_helpers from public, anon, authenticated;

-- Full time now follows the clock too, so a phone with an older copy of the match can't undo it.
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
    r := (r - 'ft') || jsonb_strip_nulls(jsonb_build_object('host', o->'host', 'hostEmail', o->'hostEmail',
      'cs', o->'cs', 'cu', o->'cu', 'run', o->'run', 'per', o->'per', 'ft', o->'ft', 'h1', o->'h1'));
  end if;
  return r;
end $$;

create or replace function public.helper_num(p jsonb, k text, lo numeric, hi numeric) returns numeric
language sql immutable as $$
  select case when jsonb_typeof(p->k) = 'number' then least(hi, greatest(lo, (p->>k)::numeric)) end;
$$;

-- Coaches: the helpers on one match, with their codes and how much each has logged.
create or replace function public.helper_list(p_team uuid, p_mid bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare d jsonb;
begin
  if not is_member(p_team) then raise exception 'Only coaches on the team can do that'; end if;
  select data into d from team_matches where team_id = p_team and mid = p_mid and not deleted;
  return (select coalesce(jsonb_agg(jsonb_build_object('slot', h.slot, 'code', h.code, 'stats', h.stats, 'clock', h.clock,
      'name', h.name, 'joined', h.dev is not null, 'seen', h.seen_at,
      'n', (select count(*) from jsonb_array_elements(coalesce(d->'ev', '[]'::jsonb)) e where e->'hp' = to_jsonb(h.slot))) order by h.slot), '[]'::jsonb)
    from match_helpers h where h.team_id = p_team and h.mid = p_mid);
end $$;

-- Coaches: save the split. p_list is [{slot, stats:[names], clock}]. Helpers left out lose their access.
create or replace function public.helper_set(p_team uuid, p_mid bigint, p_list jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb; x jsonb; st jsonb; sl int; ck boolean; had boolean; ckn text; now_ms numeric := floor(extract(epoch from clock_timestamp()) * 1000); cksl int;
begin
  if not is_member(p_team) then raise exception 'Only coaches on the team can do that'; end if;
  if jsonb_typeof(p_list) <> 'array' or jsonb_array_length(p_list) > 6 then raise exception 'Up to 6 helpers'; end if;
  select data into d from team_matches where team_id = p_team and mid = p_mid and not deleted for update;
  if d is null then raise exception 'Save the match first'; end if;
  delete from match_helpers where created_at < now() - interval '30 days';
  delete from match_helpers where team_id = p_team and mid = p_mid
    and slot not in (select (e->>'slot')::int from jsonb_array_elements(p_list) e);
  select slot into cksl from match_helpers where team_id = p_team and mid = p_mid and clock;
  for x in select e from jsonb_array_elements(p_list) e loop
    sl := (x->>'slot')::int; ck := coalesce((x->>'clock')::boolean, false);
    select coalesce(jsonb_agg(s->'n' order by i), '[]'::jsonb) into st from jsonb_array_elements(coalesce(d->'stats', '[]'::jsonb)) with ordinality z(s, i)
      where coalesce(x->'stats', '[]'::jsonb) ? (s->>'n');
    insert into match_helpers as h (code, team_id, mid, slot, stats, was, clock)
      values (upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)), p_team, p_mid, sl, st, st, ck)
      on conflict (team_id, mid, slot) do update set stats = excluded.stats, clock = excluded.clock,
        was = (select coalesce(jsonb_agg(distinct v), '[]'::jsonb) from jsonb_array_elements(h.was || excluded.stats) v)
      returning h.name into ckn;
    -- Giving someone the clock hands it over as it stands, running or not.
    if ck and cksl is distinct from sl then
      update team_matches set data = data || jsonb_build_object('host', 'h' || sl, 'hostEmail', coalesce(nullif(ckn, ''), 'Helper ' || sl), 'cu', greatest(now_ms, coalesce((data->>'cu')::numeric, 0) + 1),
        'cs', coalesce((data->>'cs')::numeric, (data->>'sec')::numeric, 0)
          + case when (data->>'run')::boolean and data ? 'cu' then greatest(0, now_ms - (data->>'cu')::numeric) / 1000 else 0 end)
        where team_id = p_team and mid = p_mid;
    end if;
  end loop;
  return helper_list(p_team, p_mid);
end $$;

-- Coaches: a new code for one helper (sent to the wrong person, or someone else is taking over).
create or replace function public.helper_new_code(p_team uuid, p_mid bigint, p_slot int) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not is_member(p_team) then raise exception 'Only coaches on the team can do that'; end if;
  update match_helpers set code = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)), dev = null, name = '', seen_at = null
    where team_id = p_team and mid = p_mid and slot = p_slot;
  return helper_list(p_team, p_mid);
end $$;

-- Helpers: send what this phone logged and get the match back. This is the only thing a helper can call.
create or replace function public.helper_sync(p_code text, p_dev text, p_name text, p_take boolean, p_in jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  h match_helpers; d jsonb; o jsonb; x jsonb; s jsonb; nev jsonb := '[]'; ndel jsonb := '[]'; nsub jsonb := '[]'; nsdel jsonb := '[]';
  c jsonb := p_in->'clock'; ft numeric; now_ms numeric := floor(extract(epoch from clock_timestamp()) * 1000); mine boolean; at timestamptz;
begin
  select * into h from match_helpers where code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'))
    and created_at > now() - interval '30 days';
  if h.code is null then return '{"state":"bad"}'; end if;
  if coalesce(length(p_dev), 0) not between 4 and 40 then raise exception 'Bad request'; end if;
  select data, updated_at into d, at from team_matches where team_id = h.team_id and mid = h.mid and not deleted for update;
  if d is null then return '{"state":"bad"}'; end if;
  o := d;
  ft := case when coalesce((d->>'run')::boolean, false) then null else (d->>'ft')::numeric end;
  mine := h.dev is not distinct from p_dev;

  if p_in is not null and (ft is null or ft > now_ms - 12 * 3600000) and jsonb_array_length(coalesce(d->'ev', '[]'::jsonb)) < 4000 then
    if greatest(jsonb_array_length(coalesce(p_in->'ev', '[]')), jsonb_array_length(coalesce(p_in->'del', '[]')), jsonb_array_length(coalesce(p_in->'subs', '[]')), jsonb_array_length(coalesce(p_in->'sdel', '[]'))) > 500 then raise exception 'Too much at once'; end if;
    for x in select e from jsonb_array_elements(coalesce(p_in->'ev', '[]')) e loop
      select z into s from jsonb_array_elements(coalesce(d->'stats', '[]')) z where z->'n' = x->'stat' limit 1;
      continue when s is null or not (h.was @> jsonb_build_array(x->'stat')) or jsonb_typeof(x->'id') is distinct from 'number'
        or exists (select 1 from jsonb_array_elements(coalesce(d->'ev', '[]')) e where e->'id' = x->'id');
      nev := nev || jsonb_strip_nulls(jsonb_build_object('id', x->'id', 'sec', coalesce(helper_num(x, 'sec', 0, 12000), 0), 'per', coalesce(round(helper_num(x, 'per', 1, 4)), 1),
        'team', coalesce(round(helper_num(x, 'team', 0, 1)), 0), 'num', coalesce(round(helper_num(x, 'num', 0, 30)), 0), 'stat', x->'stat', 'p', coalesce(s->'p', '0'::jsonb),
        'x', helper_num(x, 'x', 0, 1), 'y', helper_num(x, 'y', 0, 1), 'tx', helper_num(x, 'tx', 0, 1), 'ty', helper_num(x, 'ty', 0, 1),
        'res', case when x->>'res' in ('won', 'lost') then x->'res' end, 'ret', case when x->>'ret' in ('retained', 'lost') then x->'ret' end,
        'how', case when x->>'how' in ('clean', 'break') then x->'how' end, 'src', case when x->>'src' = 'free' then x->'src' end,
        'dv', left(p_dev, 12), 'by', '', 'hp', h.slot));
    end loop;
    -- They can only undo their own.
    select coalesce(jsonb_agg(e->>'id'), '[]') into ndel from jsonb_array_elements(coalesce(d->'ev', '[]') || nev) e
      where e->'hp' = to_jsonb(h.slot) and coalesce(p_in->'del', '[]') ? (e->>'id');
    if h.clock and mine then
      for x in select e from jsonb_array_elements(coalesce(p_in->'subs', '[]')) e loop
        continue when jsonb_typeof(x->'id') is distinct from 'number' or helper_num(x, 'on', 1, 30) is null or helper_num(x, 'off', 1, 30) is null or helper_num(x, 'slot', 1, 15) is null
          or exists (select 1 from jsonb_array_elements(coalesce(d->'subs', '[]')) e where e->'id' = x->'id');
        nsub := nsub || jsonb_build_object('id', x->'id', 'dv', left(p_dev, 12), 'sec', coalesce(helper_num(x, 'sec', 0, 12000), 0), 'per', coalesce(round(helper_num(x, 'per', 1, 4)), 1),
          'team', coalesce(round(helper_num(x, 'team', 0, 1)), 0), 'on', round(helper_num(x, 'on', 1, 30)), 'off', round(helper_num(x, 'off', 1, 30)), 'slot', round(helper_num(x, 'slot', 1, 15)), 'hp', h.slot);
      end loop;
      select coalesce(jsonb_agg(e->>'id'), '[]') into nsdel from jsonb_array_elements(coalesce(d->'subs', '[]') || nsub) e
        where e->'hp' = to_jsonb(h.slot) and coalesce(p_in->'sdel', '[]') ? (e->>'id');
      if jsonb_typeof(c) = 'object' and helper_num(c, 'cu', 0, now_ms + 60000) > coalesce((d->>'cu')::numeric, 0) then
        d := (d - 'ft') || jsonb_strip_nulls(jsonb_build_object('host', 'h' || h.slot, 'hostEmail', coalesce(nullif(h.name, ''), 'Helper ' || h.slot),
          'cu', helper_num(c, 'cu', 0, now_ms + 60000), 'cs', coalesce(helper_num(c, 'cs', 0, 12000), 0), 'run', coalesce(c->'run' = 'true'::jsonb, false),
          'per', coalesce(round(helper_num(c, 'per', 1, 4)), 1), 'h1', helper_num(c, 'h1', 0, 12000), 'ft', helper_num(c, 'ft', 0, now_ms + 60000)));
      end if;
    end if;
    d := d || jsonb_build_object('ev', coalesce(d->'ev', '[]') || nev, 'del', coalesce(d->'del', '[]') || ndel, 'subs', coalesce(d->'subs', '[]') || nsub, 'sdel', coalesce(d->'sdel', '[]') || nsdel);
  end if;

  -- Stats from the old phone are kept above; after that a code works on one phone at a time.
  if h.dev is not null and not mine and not coalesce(p_take, false) then
    if jsonb_array_length(nev) + jsonb_array_length(ndel) > 0 then update team_matches set data = d where team_id = h.team_id and mid = h.mid; end if;
    return jsonb_build_object('state', 'busy', 'name', h.name);
  end if;
  if not mine or h.seen_at is null or h.seen_at < now() - interval '30 seconds' or coalesce(trim(p_name), '') not in ('', h.name) then
    update match_helpers set dev = p_dev, name = coalesce(nullif(left(trim(coalesce(p_name, '')), 40), ''), name), seen_at = now() where code = h.code returning * into h;
  end if;
  if h.clock and d->>'host' = 'h' || h.slot and h.name <> '' and d->>'hostEmail' is distinct from h.name then d := d || jsonb_build_object('hostEmail', h.name); end if;
  if d is distinct from o || jsonb_build_object('ev', coalesce(o->'ev', '[]'), 'del', coalesce(o->'del', '[]'), 'subs', coalesce(o->'subs', '[]'), 'sdel', coalesce(o->'sdel', '[]')) then
    update team_matches set data = d where team_id = h.team_id and mid = h.mid returning data, updated_at into d, at;
  end if;
  ft := case when coalesce((d->>'run')::boolean, false) then null else (d->>'ft')::numeric end;

  return jsonb_build_object('state', case when ft is null then 'ok' else 'ended' end, 'slot', h.slot, 'name', h.name, 'stats', h.stats, 'clock', h.clock, 'at', at,
    -- nothing new since last time: don't send the match again
    'match', case when p_in->>'at' is not null and (p_in->>'at')::timestamptz = at then null else jsonb_strip_nulls(jsonb_build_object('mid', d->'mid', 'comp', d->'comp', 'stats', d->'stats', 'pitch', d->'pitch', 'h1', d->'h1',
      'teams', (select jsonb_agg(jsonb_build_object('name', t->'name', 'players', coalesce(t->'players', '[]'))) from jsonb_array_elements(d->'teams') t),
      'per', d->'per', 'run', d->'run', 'cs', d->'cs', 'cu', d->'cu', 'sec', d->'sec', 'ft', d->'ft', 'host', case when d->>'host' like 'h_' then d->>'host' else 'coach' end,
      'hostEmail', case when d->>'host' like 'h_' then d->>'hostEmail' else 'a coach' end,
      'subs', coalesce(d->'subs', '[]'),
      -- their own stats in full, and everyone's scores so the score is right
      'ev', (select coalesce(jsonb_agg(case when e->'hp' = to_jsonb(h.slot) then e
          else jsonb_build_object('id', e->'id', 'team', e->'team', 'num', e->'num', 'stat', e->'stat', 'p', e->'p', 'per', e->'per', 'sec', e->'sec') end), '[]')
        from jsonb_array_elements(coalesce(d->'ev', '[]')) e where e->'hp' = to_jsonb(h.slot) or (e->>'p')::numeric > 0))) end);
end $$;

revoke all on function public.helper_num(jsonb, text, numeric, numeric), public.helper_list(uuid, bigint), public.helper_set(uuid, bigint, jsonb),
  public.helper_new_code(uuid, bigint, int), public.helper_sync(text, text, text, boolean, jsonb) from public, anon, authenticated;
grant execute on function public.helper_list(uuid, bigint), public.helper_set(uuid, bigint, jsonb), public.helper_new_code(uuid, bigint, int) to authenticated;
grant execute on function public.helper_sync(text, text, text, boolean, jsonb) to anon, authenticated;
notify pgrst, 'reload schema';
