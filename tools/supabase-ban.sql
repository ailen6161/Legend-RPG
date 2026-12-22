-- 계정 정지 / 풀기. Supabase 대시보드 → SQL Editor에 붙여넣고 '학번'을 8자리로 바꿔 실행.
-- 서버가 로그인을 거절하므로 예전 한 파일 HTML에서도 막힌다. 기록(saves)은 지우지 않는다.
-- 이 파일(공개 저장소)에는 진짜 학번을 적지 않는다.

-- 정지 (줄이 하나 나오면 성공, 안 나오면 아직 가입 안 한 학번)
update auth.users set banned_until = '2099-01-01'
where email = '학번@hanilgo.cnehs.kr' returning email, banned_until;

-- 이미 로그인해 둔 기기도 풀리게 (늦어도 1시간 안)
delete from auth.sessions
where user_id = (select id from auth.users where email = '학번@hanilgo.cnehs.kr');

-- 정지 풀기
-- update auth.users set banned_until = null where email = '학번@hanilgo.cnehs.kr' returning email;
