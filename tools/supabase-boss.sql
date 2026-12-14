-- Legend RPG: 보스 상태 표 (js/net.js bossSync/bossSave) — 서버에 보스 하나
-- Supabase 대시보드 → SQL Editor → New query → 붙여 넣고 Run. 여러 번 실행해도 괜찮다.
create table if not exists public.boss_state (
  type text primary key,
  dead_until timestamptz not null default now(),
  ep int not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.boss_state enable row level security;
drop policy if exists "boss_read" on public.boss_state;
drop policy if exists "boss_insert" on public.boss_state;
drop policy if exists "boss_update" on public.boss_state;
create policy "boss_read" on public.boss_state for select to anon, authenticated using (true);
create policy "boss_insert" on public.boss_state for insert to authenticated with check (true);
create policy "boss_update" on public.boss_state for update to authenticated using (true) with check (true);
grant select on public.boss_state to anon, authenticated;
grant insert, update on public.boss_state to authenticated;
