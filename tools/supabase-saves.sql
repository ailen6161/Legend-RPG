-- Legend RPG: 학교 계정 기록 저장 표 (js/account.js)
-- Supabase 대시보드 → SQL Editor → 붙여 넣고 Run. 여러 번 실행해도 괜찮다.
create table if not exists public.saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  nick text,
  lv int not null default 1,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.saves enable row level security;

-- 각자 자기 기록만 읽고 쓸 수 있다. 학교 메일(@hanilgo.cnehs.kr)만 쓸 수 있다.
drop policy if exists "saves_select_own" on public.saves;
drop policy if exists "saves_insert_own" on public.saves;
drop policy if exists "saves_update_own" on public.saves;
create policy "saves_select_own" on public.saves for select to authenticated
  using (auth.uid() = user_id);
create policy "saves_insert_own" on public.saves for insert to authenticated
  with check (auth.uid() = user_id and lower(auth.jwt() ->> 'email') like '%@hanilgo.cnehs.kr');
create policy "saves_update_own" on public.saves for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and lower(auth.jwt() ->> 'email') like '%@hanilgo.cnehs.kr');
