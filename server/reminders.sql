-- Beat School streak reminders. Run server/setup.sql first, and deploy server/remind.ts as an Edge Function named "remind".
-- Then paste this into the SQL editor and press Run. Safe to run again.

create extension if not exists pg_cron;
create extension if not exists pg_net;

create table if not exists public.bs_push (
  learner uuid primary key references public.bs_learners(id) on delete cascade,
  endpoint text not null, p256dh text not null, auth text not null,
  tz text not null, hour int not null check (hour between 7 and 20),
  last date, tries int not null default 0, test boolean not null default false, test_at timestamptz, status int, sent timestamptz
);
-- One row: the signing keys (made by the helper on its first run) and the password the timer uses to call it
create table if not exists public.bs_remind_keys (one boolean primary key default true check (one), pass text not null, pub text, priv jsonb);
insert into public.bs_remind_keys (pass) values (replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict do nothing;
alter table public.bs_push enable row level security;
alter table public.bs_remind_keys enable row level security;
revoke all on public.bs_push, public.bs_remind_keys from public, anon, authenticated;

-- Who needs a nudge now: it's their hour, nothing practiced today, not told yet today, and active in the last 5 days
create or replace function public.bs_due_now() returns setof uuid language sql stable security definer set search_path = '' as $$
  select p.learner from public.bs_push p join public.bs_learners l on l.id = p.learner, lateral (select now() at time zone p.tz as t) x
  where l.token_hash is not null and (p.test or (extract(hour from x.t) between p.hour and p.hour + 1 and p.last is distinct from x.t::date
    and not coalesce(l.progress->'days', '{}') ? to_char(x.t, 'YYYY-MM-DD')
    and exists (select 1 from generate_series(1, 5) g where coalesce(l.progress->'days', '{}') ? to_char(x.t::date - g, 'YYYY-MM-DD'))))
$$;

-- The timer: wakes the helper only when there's something to send
create or replace function public.bs_tick() returns void language plpgsql security definer set search_path = '' as $$
declare k public.bs_remind_keys;
begin
  select * into k from public.bs_remind_keys;
  if k.pub is null or exists (select 1 from public.bs_due_now()) then
    perform net.http_post(url := 'https://zdnonespnlpkgdzugnzk.supabase.co/functions/v1/remind',
      headers := jsonb_build_object('Content-Type', 'application/json', 'apikey', 'sb_publishable_2pVGLSIQA9U2gWtRgWGWTg_6IrDm3jw', 'x-beat-pass', k.pass), body := '{}'::jsonb, timeout_milliseconds := 20000);
  end if;
end $$;

-- Helper only: every call needs the password above
create or replace function public.bs_pass(pass text) returns void language plpgsql stable security definer set search_path = '' as
$$ begin if pass is null or not exists (select 1 from public.bs_remind_keys k where k.pass = bs_pass.pass) then raise exception 'no' using errcode = '42501'; end if; end $$;
create or replace function public.bs_due(pass text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  perform public.bs_pass(pass);
  with d as (select x from public.bs_due_now() x),
  u as (update public.bs_push p set last = case when p.test then p.last else (now() at time zone p.tz)::date end, test = false
        from public.bs_push o where o.learner = p.learner and p.learner in (select x from d) returning p.*, o.test as was_test)
  select jsonb_agg(jsonb_build_object('learner', u.learner, 'endpoint', u.endpoint, 'p256dh', u.p256dh, 'auth', u.auth, 'test', u.was_test, 'today', to_char(now() at time zone u.tz, 'YYYY-MM-DD'), 'days', coalesce(l.progress->'days', '{}')))
    into r from u join public.bs_learners l on l.id = u.learner;
  return jsonb_build_object('due', coalesce(r, '[]'), 'pub', (select pub from public.bs_remind_keys), 'priv', (select priv from public.bs_remind_keys));
end $$;
create or replace function public.bs_keep_keys(pass text, pub text, priv jsonb) returns void language plpgsql security definer set search_path = '' as
$$ begin perform public.bs_pass(pass); update public.bs_remind_keys k set pub = bs_keep_keys.pub, priv = bs_keep_keys.priv where k.pub is null; end $$;
create or replace function public.bs_sent(pass text, learner uuid, status int) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.bs_pass(pass);
  if status in (404, 410) then delete from public.bs_push p where p.learner = bs_sent.learner; return; end if;
  update public.bs_push p set status = bs_sent.status, sent = case when bs_sent.status between 200 and 299 then now() else p.sent end,
    tries = case when bs_sent.status between 200 and 299 then 0 else p.tries + 1 end,
    last = case when bs_sent.status between 200 and 299 or p.tries >= 2 then p.last end where p.learner = bs_sent.learner;
end $$;

-- App
create or replace function public.bs_push_key() returns text language sql stable security definer set search_path = '' as $$ select pub from public.bs_remind_keys $$;
create or replace function public.bs_remind(token text, sub jsonb, tz text default 'UTC', hour int default 18) returns text language plpgsql security definer set search_path = '' as $$
declare who uuid;
begin
  select id into who from public.bs_learners where token_hash = public.bs_hash(token); if who is null then return 'gone'; end if;
  if sub is null or jsonb_typeof(sub) <> 'object' then delete from public.bs_push p where p.learner = who; return 'off'; end if;
  -- Only the real push services, so nobody can point the helper at another address
  if coalesce(sub->>'endpoint', '') !~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/[^[:space:]]+$' or char_length(sub->>'endpoint') > 1000
    or coalesce(sub->>'p256dh', '') !~ '^[A-Za-z0-9_-]{87}$' or coalesce(sub->>'auth', '') !~ '^[A-Za-z0-9_-]{22}$'
    or hour is null or hour not between 7 and 20 or not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = bs_remind.tz) then return 'bad'; end if;
  insert into public.bs_push as p (learner, endpoint, p256dh, auth, tz, hour) values (who, sub->>'endpoint', sub->>'p256dh', sub->>'auth', bs_remind.tz, bs_remind.hour)
    on conflict (learner) do update set endpoint = excluded.endpoint, p256dh = excluded.p256dh, auth = excluded.auth, tz = excluded.tz, hour = excluded.hour, tries = 0;
  return 'on';
end $$;
create or replace function public.bs_remind_test(token text) returns text language plpgsql security definer set search_path = '' as $$
declare who uuid;
begin
  update public.bs_push p set test = true, test_at = now() from public.bs_learners l where l.id = p.learner and l.token_hash = public.bs_hash(token) and (p.test_at is null or p.test_at < now() - interval '20 seconds') returning p.learner into who;
  if who is null then return 'wait'; end if; perform public.bs_tick(); return 'ok';
end $$;
-- Sharing stopped or moved to another device: its reminders stop too
create or replace function public.bs_unpush() returns trigger language plpgsql security definer set search_path = '' as $$ begin delete from public.bs_push where learner = new.id; return new; end $$;
drop trigger if exists bs_unpush on public.bs_learners;
create trigger bs_unpush after update of token_hash on public.bs_learners for each row when (old.token_hash is distinct from new.token_hash) execute function public.bs_unpush();

-- Owner page
create or replace function public.bs_reminders() returns jsonb language plpgsql stable security definer set search_path = '' as
$$ begin perform public.bs_owner(); return coalesce((select jsonb_object_agg(learner, jsonb_build_object('hour', hour, 'sent', sent, 'status', status)) from public.bs_push), '{}'); end $$;

revoke execute on function public.bs_due_now(), public.bs_tick(), public.bs_pass(text), public.bs_due(text), public.bs_keep_keys(text, text, jsonb), public.bs_sent(text, uuid, int), public.bs_push_key(), public.bs_remind(text, jsonb, text, int), public.bs_remind_test(text), public.bs_unpush(), public.bs_reminders() from public, anon, authenticated;
grant execute on function public.bs_due(text), public.bs_keep_keys(text, text, jsonb), public.bs_sent(text, uuid, int), public.bs_push_key(), public.bs_remind(text, jsonb, text, int), public.bs_remind_test(text) to anon, authenticated;
grant execute on function public.bs_reminders() to authenticated;

-- Look every 10 minutes, and wake the helper once now so it can make its keys
select cron.schedule('beat-school-reminders', '*/10 * * * *', 'select public.bs_tick()');
select public.bs_tick();
select 'Reminders are set up.' as result;
