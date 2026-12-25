-- 똑딱방학 저장 공간과 1분 알림 만들기 (edu_lab)
-- Supabase 대시보드 → SQL Editor 에 통째로 붙여넣고 Run. 여러 번 실행해도 괜찮습니다.
-- 먼저 Edge Functions 에 tt-push 를 올려 두세요. (Verify JWT 끄기)

create extension if not exists pg_cron;
create extension if not exists pg_net;

create table if not exists public.tt_vapid (id int primary key default 1 check (id = 1), jwk jsonb not null);
create table if not exists public.tt_subs (
  id uuid primary key default gen_random_uuid(),
  endpoint text unique not null,
  p256dh text not null,
  auth text not null,
  starts date not null,
  ends date not null,
  tested_at timestamptz,
  updated_at timestamptz not null default now()
);
create table if not exists public.tt_alarms (
  id bigint generated always as identity primary key,
  sub uuid not null references public.tt_subs(id) on delete cascade,
  minute smallint not null check (minute between 0 and 1439),
  days smallint not null check (days between 1 and 127),
  title text not null check (char_length(title) <= 80),
  body text not null default '' check (char_length(body) <= 120),
  last_on date
);
create index if not exists tt_alarms_minute on public.tt_alarms(minute);
create index if not exists tt_alarms_sub on public.tt_alarms(sub);

-- 표는 밖에서 직접 못 읽고 못 쓴다. 아래 함수로만 드나든다.
alter table public.tt_vapid enable row level security;
alter table public.tt_subs enable row level security;
alter table public.tt_alarms enable row level security;
revoke all on public.tt_vapid, public.tt_subs, public.tt_alarms from anon, authenticated;
grant select, insert on public.tt_vapid to service_role;

-- 알림 켜기·고치기: 이 폰의 알림을 통째로 바꾼다
create or replace function public.tt_save(p_endpoint text, p_p256dh text, p_auth text, p_from date, p_to date, p_alarms jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_n int; v_now timestamp := now() at time zone 'Asia/Seoul';
begin
  if char_length(p_endpoint) > 1000 or p_endpoint !~ '^https://([a-z0-9-]+\.)*(googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)/' then
    raise exception 'bad endpoint';
  end if;
  if p_p256dh !~ '^[A-Za-z0-9_-]{80,100}$' or p_auth !~ '^[A-Za-z0-9_-]{16,40}$' then raise exception 'bad key'; end if;
  if p_from > p_to or p_to > p_from + 120 or p_to < v_now::date then raise exception 'bad dates'; end if;
  if jsonb_typeof(p_alarms) <> 'array' or jsonb_array_length(p_alarms) > 120 then raise exception 'bad alarms'; end if;
  insert into tt_subs(endpoint, p256dh, auth, starts, ends) values (p_endpoint, p_p256dh, p_auth, p_from, p_to)
    on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, starts = excluded.starts, ends = excluded.ends, updated_at = now()
    returning id into v_id;
  delete from tt_alarms where sub = v_id;
  -- 오늘 이미 지난 시간은 보낸 것으로 쳐서 뒤늦게 울리지 않게 한다
  insert into tt_alarms(sub, minute, days, title, body, last_on)
    select v_id, x.minute, x.days, x.title, coalesce(x.body, ''),
      case when x.minute <= extract(hour from v_now) * 60 + extract(minute from v_now) then v_now::date end
    from jsonb_to_recordset(p_alarms) as x(minute smallint, days smallint, title text, body text);
  get diagnostics v_n = row_count;
  return v_n;
end $$;

-- 알림 끄기
create or replace function public.tt_off(p_endpoint text) returns void
language sql security definer set search_path = public as $$ delete from tt_subs where endpoint = p_endpoint $$;

-- 지금 울려야 할 알림 (3분까지 늦은 것도 챙긴다)
create or replace function public.tt_due() returns setof bigint
language sql stable security definer set search_path = public as $$
  select a.id from tt_alarms a join tt_subs s on s.id = a.sub,
    lateral (select (now() at time zone 'Asia/Seoul') as t) n,
    lateral (select (extract(hour from n.t) * 60 + extract(minute from n.t))::int as m) c
  where a.minute between c.m - 3 and c.m
    and n.t::date between s.starts and s.ends
    and (a.days >> extract(dow from n.t)::int) & 1 = 1
    and a.last_on is distinct from n.t::date
$$;

-- 보낼 알림을 가져가며 '오늘 보냄' 표시 (두 번 울리지 않게)
create or replace function public.tt_claim()
returns table (endpoint text, p256dh text, auth text, title text, body text)
language sql security definer set search_path = public as $$
  with got as (
    update tt_alarms a set last_on = (now() at time zone 'Asia/Seoul')::date
    where a.id in (select x.id from tt_alarms x where x.id in (select tt_due()) for update skip locked)
      and a.last_on is distinct from (now() at time zone 'Asia/Seoul')::date
    returning a.sub, a.title, a.body
  )
  select s.endpoint, s.p256dh, s.auth, g.title, g.body from got g join tt_subs s on s.id = g.sub
$$;

-- 시험 알림: 등록된 폰에만, 10초에 한 번
create or replace function public.tt_test(p_endpoint text)
returns table (endpoint text, p256dh text, auth text)
language sql security definer set search_path = public as $$
  update tt_subs s set tested_at = now()
  where s.endpoint = p_endpoint and (s.tested_at is null or s.tested_at < now() - interval '10 seconds')
  returning s.endpoint, s.p256dh, s.auth
$$;

revoke all on function public.tt_save(text, text, text, date, date, jsonb), public.tt_off(text), public.tt_due(), public.tt_claim(), public.tt_test(text) from public, anon, authenticated;
grant execute on function public.tt_save(text, text, text, date, date, jsonb), public.tt_off(text) to anon, authenticated;
grant execute on function public.tt_off(text), public.tt_claim(), public.tt_test(text) to service_role;

-- 1분마다: 울릴 알림이 있을 때만 tt-push 를 부른다
select cron.schedule('tt-push', '* * * * *', $$
  select net.http_post(url := 'https://lqajnsqoovngfgabalkj.supabase.co/functions/v1/tt-push', body := '{}'::jsonb)
  where exists (select 1 from public.tt_due())
$$);
-- 날마다 새벽: 방학이 끝나고 7일 지난 기록과 이 앱의 실행 기록 지우기
select cron.schedule('tt-clean', '10 18 * * *', $$
  delete from public.tt_subs where ends < (now() at time zone 'Asia/Seoul')::date - 7;
  delete from cron.job_run_details where end_time < now() - interval '2 days'
    and jobid in (select jobid from cron.job where jobname in ('tt-push', 'tt-clean'));
$$);
select jobname, schedule, active from cron.job where jobname like 'tt-%';

-- ───────────── 선생님 화면 ─────────────
create extension if not exists pgcrypto with schema extensions;
create table if not exists public.tt_config (id int primary key default 1 check (id = 1), pw_hash text, setup text);
create table if not exists public.tt_class (year int primary key check (year between 2026 and 2100), code text unique not null);
create table if not exists public.tt_plans (
  id uuid primary key default gen_random_uuid(),
  year int not null references public.tt_class(year),
  season text not null check (season in ('summer', 'winter')),
  key_hash text not null,
  who text not null check (char_length(who) between 1 and 8),
  data text not null check (char_length(data) <= 9000 and data ~ '^[A-Za-z0-9_-]+$'),
  updated_at timestamptz not null default now(),
  unique (year, season, key_hash)
);
alter table public.tt_config enable row level security;
alter table public.tt_class enable row level security;
alter table public.tt_plans enable row level security;
revoke all on public.tt_config, public.tt_class, public.tt_plans from anon, authenticated;
insert into public.tt_config(id, setup) values (1, encode(extensions.gen_random_bytes(6), 'hex')) on conflict do nothing;

-- 아이: 반 코드로 계획표 보내기 (다시 보내면 자기 것만 바뀐다)
create or replace function public.tt_submit(p_code text, p_season text, p_who text, p_key text, p_data text)
returns int language plpgsql security definer set search_path = public, extensions as $$
declare v_year int; v_key text := encode(digest(p_key, 'sha256'), 'hex');
begin
  select year into v_year from tt_class where code = upper(p_code);
  if v_year is null then perform pg_sleep(0.5); raise exception 'no class'; end if;
  if char_length(p_key) < 20 then raise exception 'bad key'; end if;
  if not exists (select 1 from tt_plans where year = v_year and season = p_season and key_hash = v_key)
     and (select count(*) from tt_plans where year = v_year and season = p_season) >= 150 then raise exception 'full'; end if;
  insert into tt_plans(year, season, key_hash, who, data) values (v_year, p_season, v_key, btrim(p_who), p_data)
    on conflict (year, season, key_hash) do update set who = excluded.who, data = excluded.data, updated_at = now();
  return v_year;
end $$;
-- 아이: 보낸 것 거두기
create or replace function public.tt_unsubmit(p_season text, p_key text) returns void
language sql security definer set search_path = public, extensions as $$
  delete from tt_plans where season = p_season and key_hash = encode(digest(p_key, 'sha256'), 'hex')
    and updated_at > now() - interval '200 days'
$$;

create or replace function public.tt_is_teacher(p_pw text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare ok boolean;
begin
  select pw_hash is not null and pw_hash = crypt(p_pw, pw_hash) into ok from tt_config where id = 1;
  if not coalesce(ok, false) then perform pg_sleep(1); return false; end if;
  return true;
end $$;
-- 선생님: 처음 한 번, 준비 코드로 비밀번호 정하기 (정하면 준비 코드는 사라진다)
create or replace function public.tt_teacher_setup(p_setup text, p_pw text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  if char_length(p_pw) < 8 then raise exception 'short'; end if;
  update tt_config set pw_hash = crypt(p_pw, gen_salt('bf', 10)), setup = null where id = 1 and setup is not null and setup = p_setup;
  if not found then perform pg_sleep(1); return false; end if;
  return true;
end $$;
-- 선생님: 한 해 것 모두 보기. 그해 반 코드는 처음 열 때 저절로 생긴다
create or replace function public.tt_teacher_list(p_pw text, p_year int) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v_code text;
begin
  if not tt_is_teacher(p_pw) then return null; end if;
  if p_year not between 2026 and extract(year from now())::int + 3 then raise exception 'bad year'; end if;
  insert into tt_class(year, code) values (p_year,
    (select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + get_byte(gen_random_bytes(1), 0) % 31, 1), '') from generate_series(1, 6) g where p_year is not null))
    on conflict (year) do nothing;
  select code into v_code from tt_class where year = p_year;
  return jsonb_build_object('code', v_code, 'plans', coalesce((select jsonb_agg(jsonb_build_object(
    'id', id, 'season', season, 'who', who, 'data', data, 'at', updated_at) order by who, updated_at) from tt_plans where year = p_year), '[]'::jsonb));
end $$;
create or replace function public.tt_teacher_delete(p_pw text, p_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not tt_is_teacher(p_pw) then return false; end if;
  delete from tt_plans where id = p_id; return found;
end $$;

revoke all on function public.tt_submit(text, text, text, text, text), public.tt_unsubmit(text, text), public.tt_is_teacher(text),
  public.tt_teacher_setup(text, text), public.tt_teacher_list(text, int), public.tt_teacher_delete(text, uuid) from public, anon, authenticated;
grant execute on function public.tt_submit(text, text, text, text, text), public.tt_unsubmit(text, text),
  public.tt_teacher_setup(text, text), public.tt_teacher_list(text, int), public.tt_teacher_delete(text, uuid) to anon, authenticated;
notify pgrst, 'reload schema';
-- 아래 결과에 나오는 '준비 코드'로 선생님 비밀번호를 한 번 정합니다: 주소 뒤에 #teacher=준비코드
select coalesce(setup, '이미 비밀번호를 정했습니다') as "준비 코드" from public.tt_config;
