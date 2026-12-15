-- Legend RPG: 경험치 버프 표 (js/account.js acctBoostLoad)
-- Supabase 대시보드 → SQL Editor → New query → 붙여 넣고 Run. 여러 번 실행해도 괜찮다.
--
-- 버프 주기: 대시보드 → Table Editor → boosts → Insert row
--   sid   = 학번 8자리 (예: 20261234). * 를 넣으면 모든 학생 (이벤트)
--   xp    = 경험치 배율 (2 = 2배, 1.5도 됨, 1~10)
--   until = 끝나는 시각 (예: 2026-12-22 23:59:00+09)
--   memo  = 메모 (선택. 그 학생 본인은 읽을 수 있으니 비밀은 적지 않기)
-- 버프 끝내기: until을 지난 시각으로 바꾸거나 줄을 지운다. 게임은 시작할 때와 5분마다 다시 읽는다.
-- 같은 학생에게 줄이 여러 개면 가장 높은 배율 하나만 쓴다. 힐러는 원래 2배라 버프 2배면 4배.
create table if not exists public.boosts (
  id bigint generated always as identity primary key,
  sid text not null check (sid = '*' or sid ~ '^202[0-9]{5}$'),
  xp numeric not null default 2 check (xp >= 1 and xp <= 10),
  until timestamptz not null,
  memo text,
  created_at timestamptz not null default now()
);
alter table public.boosts enable row level security;

-- 학생은 자기 학번 줄과 * 줄만 읽을 수 있다. 쓰기 정책은 없음 → 대시보드(관리자)만 넣고 고칠 수 있다.
drop policy if exists "boosts_select_own" on public.boosts;
create policy "boosts_select_own" on public.boosts for select to authenticated
  using (
    sid = '*'
    or lower(auth.jwt() ->> 'email') = sid || '@hanilgo.cnehs.kr'
  );

-- 로그인한 학생이 읽을 수 있게 권한 주기 (이 프로젝트는 새 표에 권한이 저절로 안 붙음. 읽기만, 위 정책이 자기 줄만 보이게 거름)
grant select on public.boosts to authenticated;
