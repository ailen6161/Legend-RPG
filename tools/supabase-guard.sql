-- 멀티 잠그기 + 가입 승인 (js/net.js netGate · js/dev-admin.js, 유저 2026.12.22)
-- Supabase 대시보드 → SQL Editor에 이 파일을 통째로 붙여넣고 Run. 여러 번 실행해도 괜찮다.
-- (supabase-saves.sql · supabase-dev.sql 을 먼저 실행해 둔 상태여야 한다)
--   · 멀티 채널에는 로그인했고, 승인됐고, 정지되지 않은 사람만 들어온다. 게임 코드를 고쳐도 서버가 막는다.
--   · 지금까지 가입한 사람은 모두 저절로 승인. 이 SQL을 실행한 뒤에 새로 가입한 사람은 개발자 창에서 승인해야 멀티가 된다.

-- 1) 승인 명단: 계정(user_id)마다 한 줄. 계정을 지우고 같은 학번으로 다시 가입하면 다시 승인받아야 한다.
create table if not exists public.members (
  user_id uuid primary key,
  email text not null,
  at timestamptz not null default now(),
  by_email text
);
alter table public.members enable row level security;
revoke all on public.members from anon, authenticated;
-- 처음 실행할 때만 지금 있는 계정을 모두 승인
insert into public.members (user_id, email, by_email)
  select id, lower(email), '처음 실행' from auth.users
  where email is not null and not exists (select 1 from public.members);

-- 정지 명단 (supabase-ban.sql과 같은 표. 아직 안 만들었어도 되게)
create table if not exists public.bans (email text primary key, lv int, data jsonb, at timestamptz default now());
alter table public.bans enable row level security;
revoke all on public.bans from anon, authenticated;

-- 2) 멀티를 해도 되는 사람인지
create or replace function public.can_play() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where user_id = auth.uid() and email = lower(auth.jwt() ->> 'email'))
     and not exists (select 1 from public.bans where email = lower(auth.jwt() ->> 'email'))
$$;
-- 게임이 물어보는 것: ok = 들어와도 됨 · wait = 승인 기다림 · no = 안 됨 · login = 로그인 안 함
create or replace function public.net_gate() returns text
language sql stable security definer set search_path = public as $$
  select case
    when auth.uid() is null then 'login'
    when exists (select 1 from public.bans where email = lower(auth.jwt() ->> 'email')) then 'no'
    when public.can_play() then 'ok'
    else 'wait' end
$$;
revoke all on function public.can_play(), public.net_gate() from public, anon, authenticated;
grant execute on function public.can_play() to authenticated;
grant execute on function public.net_gate() to anon, authenticated;

-- 3) 비공개 멀티 채널: 위 사람만 듣고 보낼 수 있다 (legend-test- 로 시작하는 채널은 개발 테스트용)
drop policy if exists "legend_read" on realtime.messages;
drop policy if exists "legend_write" on realtime.messages;
drop policy if exists "legend_test_read" on realtime.messages;
drop policy if exists "legend_test_write" on realtime.messages;
create policy "legend_read" on realtime.messages for select to authenticated using ((select public.can_play()));
create policy "legend_write" on realtime.messages for insert to authenticated with check ((select public.can_play()));
create policy "legend_test_read" on realtime.messages for select to anon, authenticated
  using ((select realtime.topic()) like 'legend-test-%');
create policy "legend_test_write" on realtime.messages for insert to anon, authenticated
  with check ((select realtime.topic()) like 'legend-test-%');

-- 4) 개발자 창 "가입 승인" (devs 표에 있는 학번만)
create or replace function public.dev_pending()
returns table (user_id uuid, email text, nick text, lv int, at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_dev() then raise exception 'not dev'; end if;
  return query
    select u.id, lower(u.email::text), s.nick, s.lv, u.created_at
    from auth.users u left join public.saves s on s.email = lower(u.email)
    where u.email is not null
      and not exists (select 1 from public.members m where m.user_id = u.id)
      and not exists (select 1 from public.bans b where b.email = lower(u.email))
    order by u.created_at limit 100;
end $$;
create or replace function public.dev_approve(uid uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_dev() then raise exception 'not dev'; end if;
  insert into public.members (user_id, email, by_email)
    select id, lower(email), lower(auth.jwt() ->> 'email') from auth.users where id = uid and email is not null
    on conflict do nothing;
  return found;
end $$;
-- 거절: 그 계정을 지워서 진짜 학번 주인이 다시 가입할 수 있게 한다.
-- 예전에 승인된 적 있는 학번이면 게임 기록(saves)은 남긴다.
create or replace function public.dev_reject(uid uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare em text;
begin
  if not public.is_dev() then raise exception 'not dev'; end if;
  if exists (select 1 from public.members where user_id = uid) then return false; end if;
  select lower(email) into em from auth.users where id = uid;
  if em is null then return false; end if;
  if not exists (select 1 from public.members where email = em) then
    delete from public.saves where email = em;
  end if;
  delete from auth.users where id = uid;
  return true;
end $$;
revoke all on function public.dev_pending(), public.dev_approve(uuid), public.dev_reject(uuid) from public, anon;
grant execute on function public.dev_pending(), public.dev_approve(uuid), public.dev_reject(uuid) to authenticated;

notify pgrst, 'reload schema';

-- 5) 확인: 아래 표가 나오면 끝
select (select count(*) from public.members) as "승인된 사람",
       (select count(*) from public.bans) as "정지된 사람",
       (select count(*) from pg_policies where schemaname = 'realtime' and policyname like 'legend%') as "채널 규칙(4면 정상)";
