-- Legend RPG: 개발자 창 "플레이어 관리" (js/dev-admin.js) — 이름으로 찾아 레벨·아이템·골드·경험치 버프 주기
-- Supabase 대시보드 → SQL Editor → New query → 붙여 넣고 Run. 여러 번 실행해도 괜찮다.
-- (saves 표 = supabase-saves.sql, boosts 표 = supabase-boosts.sql 을 먼저 만들어 둔 상태여야 한다)
--
-- ★ 마지막에 개발자 계정을 넣는다 (학번은 공개 저장소에 적지 않으려고 여기 비워 둠):
--   insert into public.devs (email) values ('내학번@hanilgo.cnehs.kr') on conflict do nothing;
--   → 그 학번으로 로그인한 사람만 서버가 명령을 받아 준다. 게임 개발자 비밀번호만으로는 안 됨
--     (공개 키로 누구나 서버에 요청할 수 있어서, 권한은 서버가 로그인한 메일로 확인한다).

-- 1) 개발자 명단: 아무도 읽거나 쓸 수 없음(대시보드만). 확인은 아래 is_dev() 함수로만.
create table if not exists public.devs (
  email text primary key,
  memo text
);
alter table public.devs enable row level security;
revoke all on public.devs from anon, authenticated;

create or replace function public.is_dev() returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.devs where email = lower(auth.jwt() ->> 'email')) $$;
revoke all on function public.is_dev() from public, anon;
grant execute on function public.is_dev() to authenticated;

-- 2) 개발자는 모든 기록의 닉네임·학번·레벨을 읽을 수 있다 (이름으로 찾기)
drop policy if exists "saves_select_dev" on public.saves;
create policy "saves_select_dev" on public.saves for select to authenticated using (public.is_dev());
grant select, insert, update on public.saves to authenticated;

-- 3) 개발자는 경험치 버프 표(boosts)를 읽고 쓸 수 있다
drop policy if exists "boosts_select_dev" on public.boosts;
drop policy if exists "boosts_insert_dev" on public.boosts;
drop policy if exists "boosts_update_dev" on public.boosts;
drop policy if exists "boosts_delete_dev" on public.boosts;
create policy "boosts_select_dev" on public.boosts for select to authenticated using (public.is_dev());
create policy "boosts_insert_dev" on public.boosts for insert to authenticated with check (public.is_dev());
create policy "boosts_update_dev" on public.boosts for update to authenticated using (public.is_dev()) with check (public.is_dev());
create policy "boosts_delete_dev" on public.boosts for delete to authenticated using (public.is_dev());
grant select, insert, update, delete on public.boosts to authenticated;

-- 4) 개발자 명령: 개발자만 넣고, 받는 사람은 자기 것만 읽고 한 번만 받는다(dev_claim)
create table if not exists public.dev_cmds (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('lv', 'item', 'gold', 'boost')),
  email text not null,
  data jsonb not null default '{}'::jsonb,
  by_email text not null default lower(auth.jwt() ->> 'email'),
  created_at timestamptz not null default now(),
  done_at timestamptz
);
alter table public.dev_cmds enable row level security;
drop policy if exists "dev_cmds_select" on public.dev_cmds;
drop policy if exists "dev_cmds_insert_dev" on public.dev_cmds;
drop policy if exists "dev_cmds_delete_dev" on public.dev_cmds;
create policy "dev_cmds_select" on public.dev_cmds for select to authenticated
  using (email = lower(auth.jwt() ->> 'email') or public.is_dev());
create policy "dev_cmds_insert_dev" on public.dev_cmds for insert to authenticated with check (public.is_dev());
create policy "dev_cmds_delete_dev" on public.dev_cmds for delete to authenticated using (public.is_dev());
grant select, insert, delete on public.dev_cmds to authenticated;

-- 받는 쪽: 아직 안 받은 내 명령을 가져오면서 받음 표시 (두 기기에서 두 번 받지 않게)
create or replace function public.dev_claim() returns setof public.dev_cmds
language sql volatile security definer set search_path = public
as $$
  update public.dev_cmds set done_at = now()
  where email = lower(auth.jwt() ->> 'email') and done_at is null
  returning *
$$;
revoke all on function public.dev_claim() from public, anon;
grant execute on function public.dev_claim() to authenticated;

-- 5) 명령이 들어오면 접속 중인 사람에게 바로 알림 (없어도 20초마다 확인함)
do $$ begin
  alter publication supabase_realtime add table public.dev_cmds;
exception when duplicate_object then null; when undefined_object then null; end $$;
