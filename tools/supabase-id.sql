-- 있을 수 없는 학번 막기 (유저 2026.12.23 "202* 는 4,5,6,7 / 학년 1~3 / 반 1~5 / 번호 26까지")
-- Supabase 대시보드 → SQL Editor에 통째로 붙여 넣고 Run. 여러 번 실행해도 괜찮다. 계정이나 기록을 지우지는 않는다.
--   있을 수 없는 학번은 기록을 서버에 올릴 수 없고 멀티도 안 된다. 맨 아래 표 = 걸리는 계정.
begin;
create or replace function public.id_ok(e text) returns boolean
language sql immutable as $$
  select coalesce(e ~ '^202[4-7][1-3][1-5](0[1-9]|1[0-9]|2[0-6])@hanilgo\.cnehs\.kr$', false) $$;
grant execute on function public.id_ok(text) to anon, authenticated;

drop policy if exists "saves_insert_own" on public.saves;
drop policy if exists "saves_update_own" on public.saves;
create policy "saves_insert_own" on public.saves for insert to authenticated
  with check (email = lower(auth.jwt() ->> 'email') and public.id_ok(email));
create policy "saves_update_own" on public.saves for update to authenticated
  using (email = lower(auth.jwt() ->> 'email'))
  with check (email = lower(auth.jwt() ->> 'email') and public.id_ok(email));

-- 멀티 채널: 원래 규칙(supabase-guard.sql)에 더해 학번도 맞아야 함
drop policy if exists "id_only_read" on realtime.messages;
drop policy if exists "id_only_write" on realtime.messages;
create policy "id_only_read" on realtime.messages as restrictive for select to authenticated
  using ((select public.id_ok(lower(auth.jwt() ->> 'email'))) or (select realtime.topic()) like 'legend-test-%');
create policy "id_only_write" on realtime.messages as restrictive for insert to authenticated
  with check ((select public.id_ok(lower(auth.jwt() ->> 'email'))) or (select realtime.topic()) like 'legend-test-%');
commit;

select split_part(lower(u.email), '@', 1) as "계정", s.nick as "이름", s.lv as "레벨",
       to_char(u.created_at at time zone 'Asia/Seoul', 'MM-DD HH24:MI') as "가입",
       to_char(u.last_sign_in_at at time zone 'Asia/Seoul', 'MM-DD HH24:MI') as "마지막 로그인",
       to_char(s.updated_at at time zone 'Asia/Seoul', 'MM-DD HH24:MI') as "마지막 저장"
from auth.users u left join public.saves s on s.email = lower(u.email)
where not public.id_ok(lower(u.email)) order by s.lv desc nulls last;
