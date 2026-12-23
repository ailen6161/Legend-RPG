-- 서버 이사: 새 서버(Cloudflare)로 가져갈 것을 한 번에 뽑기. 보기만 하고 아무것도 안 바꾼다.
-- SQL Editor에 붙여 넣기 → "Limit 100 rows"를 "No limit"으로 → Run → Export → Download CSV → 새 서버의 /admin에서 그 파일 넣기
-- ★ 이 파일에는 학번과 (암호로 바뀐) 비밀번호가 들어 있다. 아무에게도 보내지 말고 다 옮기면 지울 것.
with a as (
  select 1 o, 'user' t, jsonb_build_object('id', u.id, 'email', lower(u.email), 'hash', u.encrypted_password, 'at', u.created_at,
           'last', u.last_sign_in_at, 'ok', exists (select 1 from public.members m where m.user_id = u.id)) r
    from auth.users u where u.email is not null
  union all select 2, 'ban', to_jsonb(b) || jsonb_build_object('nick', (select nick from public.saves s where s.email = b.email)) from public.bans b
  union all select 3, 'save', to_jsonb(s) from public.saves s
  union all select 4, 'dev', to_jsonb(d) from public.devs d
  union all select 5, 'boost', to_jsonb(b) from public.boosts b where b.until > now()
  union all select 6, 'cmd', to_jsonb(c) from public.dev_cmds c where c.done_at is null
  union all select 7, 'log', to_jsonb(l) from public.lv_log l
)
select d from (
  select 0 o, jsonb_build_object('t', 'count', 'r', jsonb_build_object('n', (select count(*) from a))) d
  union all select o, jsonb_build_object('t', t, 'r', r) from a
) x order by o;
