-- Beat School: progress for invited learners, anonymous totals for everyone else.
-- Create your own user first (Authentication > Users > Add user), then paste this into the SQL editor and press Run.
-- Safe to run again: it keeps existing data.

create table if not exists public.bs_owners (uid uuid primary key);
create table if not exists public.bs_learners (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  code_hash text unique, code_until timestamptz,
  token_hash text unique,
  progress jsonb not null default '{}',
  made timestamptz not null default now(), joined timestamptz, seen timestamptz, stopped timestamptz
);
create table if not exists public.bs_events (
  learner uuid not null references public.bs_learners(id) on delete cascade,
  eid text not null, at timestamptz not null, day date not null,
  kind text not null, lesson text not null default '',
  stars int, wrong int, secs int, step int, misses jsonb,
  primary key (learner, eid)
);
create index if not exists bs_events_at on public.bs_events (learner, at desc);
-- Totals hold a day, a kind of event, a lesson and a number. No person, device or address.
create table if not exists public.bs_totals (
  day date not null, kind text not null, lesson text not null default '', n bigint not null default 0,
  primary key (day, kind, lesson)
);

-- Nobody reads or writes the tables directly, only through the functions below.
alter table public.bs_owners enable row level security;
alter table public.bs_learners enable row level security;
alter table public.bs_events enable row level security;
alter table public.bs_totals enable row level security;
revoke all on public.bs_owners, public.bs_learners, public.bs_events, public.bs_totals from public, anon, authenticated;

-- The first user of the project is the owner. Later users never become owners by running this again.
insert into public.bs_owners (uid)
  select id from auth.users where not exists (select 1 from public.bs_owners) order by created_at limit 1;

create or replace function public.bs_hash(t text) returns text language sql immutable set search_path = '' as
$$ select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;
create or replace function public.bs_owner() returns void language plpgsql stable security definer set search_path = '' as
$$ begin if auth.uid() is null or not exists (select 1 from public.bs_owners where uid = auth.uid()) then raise exception 'not the owner' using errcode = '42501'; end if; end $$;
create or replace function public.bs_int(v jsonb, hi int) returns int language sql immutable set search_path = '' as
$$ select case when jsonb_typeof(v) = 'number' then least(greatest(floor((v #>> '{}')::numeric), 0), hi)::int end $$;

-- App: trade a one-time invite code for a private key that stays on the learner's device
create or replace function public.bs_join(code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.bs_learners; t text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  update public.bs_learners set token_hash = public.bs_hash(t), code_hash = null, code_until = null, joined = now(), stopped = null
    where code_hash = public.bs_hash(upper(regexp_replace(coalesce(code, ''), '[^A-Za-z0-9]', '', 'g'))) and code_until > now() returning * into r;
  if r.id is null then return null; end if;
  return jsonb_build_object('token', t);
end $$;

-- App: an invited learner's device sends its progress and what happened since last time
create or replace function public.bs_report(token text, progress jsonb, events jsonb default '[]') returns text language plpgsql security definer set search_path = '' as $$
declare who uuid; e jsonb; d date; t timestamptz;
begin
  if token is null or octet_length(coalesce(progress, '{}')::text) > 40000 or octet_length(coalesce(events, '[]')::text) > 40000 then return 'bad'; end if;
  update public.bs_learners l set seen = now(), progress = case when jsonb_typeof(bs_report.progress) = 'object' then bs_report.progress else l.progress end
    where l.token_hash = public.bs_hash(token) returning l.id into who;
  if who is null then return 'gone'; end if;
  if jsonb_typeof(events) = 'array' then
    for e in select x from jsonb_array_elements(events) x limit 60 loop
      continue when jsonb_typeof(e) <> 'object' or coalesce(e->>'kind', '') not in ('start', 'finish', 'quit', 'skip', 'mission', 'time')
        or coalesce(e->>'lesson', '') !~ '^(l[0-9]{1,2})?$' or coalesce(e->>'eid', '') !~ '^[a-z0-9]{6,24}$' or coalesce(e->>'day', '') !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$' or jsonb_typeof(e->'at') is distinct from 'number';
      begin d := (e->>'day')::date; t := to_timestamp((e->>'at')::numeric / 1000); exception when others then continue; end;
      continue when t > now() + interval '2 days' or t < now() - interval '400 days' or abs(d - t::date) > 2;
      insert into public.bs_events (learner, eid, at, day, kind, lesson, stars, wrong, secs, step, misses)
        values (who, e->>'eid', t, d, e->>'kind', coalesce(e->>'lesson', ''), public.bs_int(e->'stars', 3), public.bs_int(e->'wrong', 999), public.bs_int(e->'secs', 7200), public.bs_int(e->'step', 99),
          case when jsonb_typeof(e->'misses') = 'object' and octet_length((e->'misses')::text) < 600 then e->'misses' end)
        on conflict do nothing;
    end loop;
  end if;
  return 'ok';
end $$;

-- App: stop sharing. The key stops working at once.
create or replace function public.bs_leave(token text) returns void language sql security definer set search_path = '' as
$$ update public.bs_learners set token_hash = null, stopped = now() where token_hash = public.bs_hash(token) $$;

-- App: add to the anonymous totals
create or replace function public.bs_count(events jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_typeof(events) is distinct from 'array' or octet_length(events::text) > 6000 then return; end if;
  insert into public.bs_totals as b (day, kind, lesson, n)
    select (now() at time zone 'America/Los_Angeles')::date, x->>'k', coalesce(x->>'l', ''), least(count(*), 20)
    from (select x from jsonb_array_elements(events) x where jsonb_typeof(x) = 'object' limit 60) q
    where x->>'k' in ('new', 'active', 'account', 'start', 'finish', 'quit', 'mission') and coalesce(x->>'l', '') ~ '^(l[0-9]{1,2}(:[0-9]{1,2})?)?$'
    group by 2, 3 order by 2, 3
  on conflict (day, kind, lesson) do update set n = b.n + excluded.n;
end $$;

-- Owner page
create or replace function public.bs_invite(name text, learner uuid default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare a constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; c text := ''; b bytea; i int; who uuid;
begin
  perform public.bs_owner();
  -- 248 = 8 x 31: skipping higher bytes keeps every letter equally likely
  while char_length(c) < 10 loop
    b := sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text, 'UTF8'));
    for i in 0..31 loop if get_byte(b, i) < 248 and char_length(c) < 10 then c := c || substr(a, get_byte(b, i) % 31 + 1, 1); end if; end loop;
  end loop;
  if learner is null then insert into public.bs_learners (name, code_hash, code_until) values (trim(bs_invite.name), public.bs_hash(c), now() + interval '7 days') returning id into who;
  else update public.bs_learners l set code_hash = public.bs_hash(c), code_until = now() + interval '7 days' where l.id = learner returning l.id into who; end if;
  return jsonb_build_object('id', who, 'code', substr(c, 1, 5) || '-' || substr(c, 6));
end $$;
create or replace function public.bs_remove(learner uuid) returns void language plpgsql security definer set search_path = '' as
$$ begin perform public.bs_owner(); delete from public.bs_learners where id = learner; end $$;
create or replace function public.bs_dashboard() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.bs_owner();
  return jsonb_build_object(
    'learners', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'name', l.name, 'progress', l.progress, 'joined', l.joined, 'seen', l.seen, 'stopped', l.stopped, 'waiting', l.code_until > now(), 'linked', l.token_hash is not null,
        'time', coalesce((select jsonb_object_agg(day, s) from (select day, sum(secs) s from public.bs_events where learner = l.id and kind = 'time' group by day) t), '{}'),
        'events', coalesce((select jsonb_agg(to_jsonb(v) - 'learner' - 'eid' order by v.at desc) from (select * from public.bs_events where learner = l.id and kind <> 'time' order by at desc limit 400) v), '[]')) order by l.made) from public.bs_learners l), '[]'),
    'totals', coalesce((select jsonb_agg(to_jsonb(t)) from public.bs_totals t where t.day > current_date - 90), '[]'),
    'ever', coalesce((select jsonb_object_agg(kind, s) from (select kind, sum(n) s from public.bs_totals group by kind) z), '{}'));
end $$;

revoke execute on function public.bs_hash(text), public.bs_owner(), public.bs_int(jsonb, int), public.bs_join(text), public.bs_report(text, jsonb, jsonb), public.bs_leave(text), public.bs_count(jsonb), public.bs_invite(text, uuid), public.bs_remove(uuid), public.bs_dashboard() from public, anon, authenticated;
grant execute on function public.bs_join(text), public.bs_report(text, jsonb, jsonb), public.bs_leave(text), public.bs_count(jsonb) to anon, authenticated;
grant execute on function public.bs_invite(text, uuid), public.bs_remove(uuid), public.bs_dashboard() to authenticated;

select case when exists (select 1 from public.bs_owners) then 'Ready. The owner is set.' else 'Almost: add your user under Authentication > Users, then run this again.' end as result;
