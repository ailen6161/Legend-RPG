-- 계정 정지 / 풀기 (js/account.js, 유저 2026.12.22). Supabase 대시보드 → SQL Editor에 이 파일을 붙여넣고 Run (한 번만).
-- 그다음부터는 한 줄:   select public.ban_user('학번8자리');    풀기:   select public.unban_user('학번8자리');
-- 예전 버전·한 파일 HTML에도 통한다: 로그인 거절 + 켜 둔 게임은 저장이 잠기고, 다시 켜면 불러온 기록으로는 게임이 안 됨.
-- 원래 기록은 bans 표에 보관했다가 풀 때 되돌린다. 이 파일(공개 저장소)에는 진짜 학번을 적지 않는다.

-- 1) 정지 명단 + 원래 기록 보관함 (대시보드에서만 볼 수 있음)
create table if not exists public.bans (email text primary key, lv int, data jsonb, at timestamptz default now());
alter table public.bans enable row level security;
revoke all on public.bans from anon, authenticated;

-- 2) 정지된 사람은 서버 기록을 못 바꾼다 (저장할 때마다 게임이 '다른 기기 기록'으로 잠김)
create or replace function public.ban_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.bans where email = old.email) then
    new := old;
    new.updated_at := clock_timestamp();
  end if;
  return new;
end $$;
drop trigger if exists ban_guard on public.saves;
create trigger ban_guard before update on public.saves for each row execute function public.ban_guard();

-- 3) 정지: 원래 기록을 보관하고, 불러와도 게임이 안 되는 기록으로 바꿈
create or replace function public.ban_user(sid text) returns text
language plpgsql security definer set search_path = public, auth as $$
declare em text := sid || '@hanilgo.cnehs.kr'; b_lv int; b_data jsonb; n int;
begin
  if not exists (select 1 from public.bans where email = em) then
    select lv, data into b_lv, b_data from public.saves where email = em for update;
    update public.saves set lv = 999999, updated_at = clock_timestamp(),
      data = '{"lv": -3794967296, "xp": 0}'::jsonb where email = em;
    insert into public.bans (email, lv, data) values (em, b_lv, b_data);
  end if;
  update auth.users set banned_until = '2099-01-01' where email = em;
  get diagnostics n = row_count;
  delete from auth.sessions where user_id in (select id from auth.users where email = em);
  return case when n > 0 then '정지했어요: ' || sid else '가입한 적 없는 학번이에요: ' || sid end;
end $$;

-- 4) 풀기: 원래 기록을 되돌림
create or replace function public.unban_user(sid text) returns text
language plpgsql security definer set search_path = public, auth as $$
declare em text := sid || '@hanilgo.cnehs.kr'; b public.bans;
begin
  delete from public.bans where email = em returning * into b;
  if b.data is not null then
    update public.saves set lv = b.lv, data = b.data, updated_at = clock_timestamp() where email = em;
  end if;
  update auth.users set banned_until = null where email = em;
  return '풀었어요: ' || sid;
end $$;
revoke all on function public.ban_user(text), public.unban_user(text), public.ban_guard() from public, anon, authenticated;
