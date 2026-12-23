-- Legend RPG: 학번 계정 기록 저장 표 (js/account.js)
-- Supabase 대시보드 → SQL Editor → New query → 붙여 넣고 Run. 여러 번 실행해도 괜찮다.
-- 기록은 메일 주소 기준: 계정을 지우고 같은 학번으로 다시 가입해도 기록이 남는다.
create table if not exists public.saves (
  email text primary key,
  user_id uuid,
  nick text,
  lv int not null default 1,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.saves enable row level security;

-- 각자 자기 메일 줄만 읽고 쓸 수 있다. 있을 수 있는 학번 메일(tools/supabase-id.sql)만 쓸 수 있다.
drop policy if exists "saves_select_own" on public.saves;
drop policy if exists "saves_insert_own" on public.saves;
drop policy if exists "saves_update_own" on public.saves;
create policy "saves_select_own" on public.saves for select to authenticated
  using (email = lower(auth.jwt() ->> 'email'));
create policy "saves_insert_own" on public.saves for insert to authenticated
  with check (email = lower(auth.jwt() ->> 'email') and email ~ '^202[4-7][1-3][1-5](0[1-9]|1[0-9]|2[0-6])@hanilgo\.cnehs\.kr$');
create policy "saves_update_own" on public.saves for update to authenticated
  using (email = lower(auth.jwt() ->> 'email'))
  with check (email = lower(auth.jwt() ->> 'email') and email ~ '^202[4-7][1-3][1-5](0[1-9]|1[0-9]|2[0-6])@hanilgo\.cnehs\.kr$');

-- 표 권한 (2026.12.20 "permission denied for table saves": 정책만 있고 GRANT가 없으면 로그인한 사람도 못 읽음)
grant select, insert, update on public.saves to authenticated;
