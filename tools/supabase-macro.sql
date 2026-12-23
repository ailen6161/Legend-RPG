-- Legend RPG: 매크로 의심 보기 (js/macro.js가 기록의 mc 칸에 남긴 것). 보기만 함
select split_part(email, '@', 1) as "학번", nick as "이름", lv as "레벨",
  coalesce((data #>> '{mc,u}')::int, 0) as "가짜 키",
  coalesce((data #>> '{mc,r}')::int, 0) as "똑같은 간격",
  coalesce((data #>> '{mc,a}')::int, 0) as "손 안 댐",
  coalesce((data #>> '{mc,b}')::int, 0) as "보스방에 서 있음",
  coalesce((data #>> '{mc,t}')::int, 0) as "오래 사냥",
  coalesce((data #>> '{mc,o}')::int, 0) as "통과",
  coalesce((data #>> '{mc,f}')::int, 0) as "실패",
  to_char(to_timestamp((data #>> '{mc,d}')::numeric / 1000) at time zone 'Asia/Seoul', 'MM-DD HH24:MI') as "마지막"
from public.saves
where jsonb_typeof(data -> 'mc') = 'object'
order by 4 desc, 5 desc, 10 desc, 7 desc, 6 desc;
