-- 서버 이사: 정한 시각에 저절로 게임을 닫고 기록을 얼린다 (js/move.js, 유저 2026.12.23 "12시 30분부터 서버 닫고 이때 저장된 기록으로 cloudflare로")
-- Supabase 대시보드 → SQL Editor에 통째로 붙여 넣고 Run. 미리 실행해 두면 그 시각에 저절로 닫힌다. 여러 번 실행해도 괜찮다.
--   닫힌 뒤: 새로 시작 못 함(min_ver) · 멀티 안 됨 · 학생이 기록을 올려도 안 바뀜. 대시보드에서는 그대로 고칠 수 있다.
--   다시 열기:  select public.set_close(null);      시각 바꾸기:  select public.set_close('2026-12-23 13:00+09');
-- (supabase-guard.sql을 다시 실행하면 min_ver·net_gate·can_play가 예전 것으로 돌아가므로 그 뒤에는 이 파일도 다시 실행)
begin;
create or replace function public.close_left() returns int
language sql stable security definer set search_path = public as $$
  select (v - extract(epoch from now()))::int from public.game_cfg where k = 'close_at' $$;
create or replace function public.is_closed() returns boolean
language sql stable security definer set search_path = public as $$ select coalesce(public.close_left() <= 0, false) $$;
create or replace function public.set_close(t timestamptz) returns text
language plpgsql security definer set search_path = public as $$
begin
  delete from public.game_cfg where k = 'close_at';
  if t is null then return '서버를 다시 열었어요'; end if;
  insert into public.game_cfg values ('close_at', extract(epoch from t)::bigint);
  return to_char(t at time zone 'Asia/Seoul', 'MM"월" DD"일" HH24"시" MI"분"') || '에 서버를 닫아요';
end $$;

create or replace function public.min_ver() returns bigint
language sql stable security definer set search_path = public as $$
  select case when public.is_closed() then 99999999 else (select v from public.game_cfg where k = 'min_ver') end $$;
create or replace function public.can_play() returns boolean
language sql stable security definer set search_path = public as $$
  select not public.is_closed()
     and exists (select 1 from public.members where user_id = auth.uid() and email = lower(auth.jwt() ->> 'email'))
     and not exists (select 1 from public.bans where email = lower(auth.jwt() ->> 'email'))
$$;
create or replace function public.net_gate() returns text
language sql stable security definer set search_path = public as $$
  select case
    when auth.uid() is null then 'login'
    when public.is_closed() then 'no'
    when exists (select 1 from public.bans where email = lower(auth.jwt() ->> 'email')) then 'no'
    when public.can_play() then 'ok'
    else 'wait' end
$$;

create or replace function public.close_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and public.is_closed() then raise exception 'server closed'; end if;
  return new;
end $$;
drop trigger if exists a_close_guard on public.saves;
create trigger a_close_guard before insert or update on public.saves for each row execute function public.close_guard();

revoke all on function public.close_left(), public.is_closed(), public.set_close(timestamptz), public.close_guard()
  from public, anon, authenticated;
grant execute on function public.close_left() to anon, authenticated;
commit;
notify pgrst, 'reload schema';

select public.set_close('2026-12-23 12:30+09') as "결과";
