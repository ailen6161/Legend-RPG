# Legend RPG — Claude Code 작업 안내

탑다운 픽셀 중세 RPG. **바닐라 JavaScript + Canvas 2D**, 빌드 도구 없음. 저장은 `localStorage`(각자 브라우저). 멀티는 Supabase Realtime(js/net.js).
UI 문구는 모두 **한국어**로 작성한다.

## 실행

- **배포 = GitHub Pages** (main 브랜치를 그대로 서비스). push하면 1~2분 뒤 링크에 반영된다.
  **커밋 전에 항상 `python3 tools/stamp-version.py`** 를 실행한다: index.html의 js/css 주소에 내용 해시(?v=)를 붙이고 version.json을 갱신.
  게임(js/version.js)이 3분마다 version.json을 확인해서 새 버전이면 "새로고침" 띠를 띄운다. `.nojekyll`은 지우지 않는다.

- (예전 방식) 친구 배포용 한 파일: `python3 tools/build-single.py` → `dist/legend-rpg.html` (이미지·음악·코드 전부 포함, 약 19MB).

- `index.html`을 브라우저로 바로 열면 된다 (`file://`에서도 동작하도록 classic `<script>`만 사용).
- 로컬 서버가 편하면: `python3 -m http.server 8000` 또는 `npx serve .` → http://localhost:8000
- 개발자 모드는 삭제했다(친구 배포용). 테스트는 브라우저 콘솔에서 전역 함수로 한다.
- 브라우저 콘솔에서 전역 함수를 바로 부를 수 있다: `teleport(3248,1500,'테스트')`, `spawn('lich')`, `gainXp(5000)`, `statAdd('hp',10)`.

## 파일 구조와 로드 순서 (중요)

```
index.html          HTML 마크업 + 스크립트 로드 순서
css/style.css       모든 스타일 (이미지는 ../img/ 상대경로)
js/core.js          게임 본체: 월드·몬스터·아이템·전투·렌더링·UI·저장·골렘 보스
js/classes.js       직업별 기본 공격 밸런스(CLS), 힐러 원형 공격/회복 스킬
js/stats-potions.js 능력치(레벨당 1포인트) + 물약 3칸 장착/쿨타임
js/settings.js      설정 창(음량, 음소거, 화면 흔들림, 도움말, 데이터 초기화)
js/boss-slime.js    킹 슬라임 (Lv.20 파티 보스, Lv.18 5인 기준) — 초원 동쪽 둥지
js/boss-lich.js     해골 왕 (Lv.30) — 스켈레톤 던전 남쪽 왕좌의 방
js/boss-goblin.js   고블린 족장 (Lv.20) — 고블린 숲 남쪽 전쟁터
js/lava-zone.js     용암 지대(세 번째 차원): 스테이지·성화 제단·봉인된 문·용암 드래곤(보스 ldr, Lv.60)
js/pfx-data.js      pixelfx 이펙트 시트 정보 (tools/build-pfx.py가 만듦, 직접 고치지 않음)
js/pfx.js           pixelfx 이펙트 재생: pfx(이름, x, y, {a, fy, sc, sp, follow, oy})
js/quest-log.js     퀘스트 목록 창 (P 키 · 오른쪽 두루마리 버튼, 배경 img/ui_qscroll.png)
js/restaurant.js    음식점: 주인 NPC(바 위로 상체만), 위쪽 간판, 의자·벤치·스툴에 앉기(E)
js/party-loot.js    파티·몬스터 찜(소유권)·피해 비율 보상·바닥 드랍(F 줍기). 멀티 서버 자리(NET)
js/party-ui.js      파티 초대창(U, #partybtn) · 받은 초대 수락/거절(오른쪽 위 #pinv)
js/vendor/supabase.js  supabase-js v2 UMD (licenses/supabase-js-LICENSE, MIT)
js/net.js           멀티플레이: 접속자·위치·파티 메시지·몬스터 구역 호스트·처치/드랍 동기화
js/main.js          몬스터 초기 배치 + 게임 루프 시작 (반드시 마지막)
img/  audio/        스프라이트·UI·배경·BGM (코드는 SPR 객체 등에서 경로로 참조)
assets-src/         원본 스프라이트 시트·UI 키트 (다시 자를 때 사용)
tools/              시트 자르기(slice-goblin-boss.py, cut-items.py), 배포용 HTML 한 파일 만들기(build-single.py)
dist/               build-single.py 결과물 (git에 넣지 않음)
```

- 모든 JS는 **전역 스코프를 공유**하는 classic script다. 파일마다 `"use strict"`.
- **로드 순서가 중요하다.** 파일의 *최상위에서 바로 실행되는 코드*는 앞서 로드된 파일의 함수/변수만 쓸 수 있다.
  함수 안에서 쓰는 것은 런타임에 호출되므로 순서 상관없다. 새 파일을 만들면 `index.html`의 `<script>` 목록에 순서를 맞춰 추가.
- 전역을 공유하므로 **새 최상위 변수/함수 이름이 기존 것과 겹치지 않게** 주의 (예: `R`, `P`, `g`, `T`, `W`, `H`는 이미 사용 중). 보스별 코드는 접두사를 쓴다: `sk*`(킹 슬라임), `lk*`(해골 왕), `gb*`(고블린 족장), `gw*`(골렘 충격파).

## 월드 좌표

- 월드 5760×4100, 타일 32px. 화면 세로는 항상 월드 448px(`VIEW`)이 보이도록 확대(`sc`).
- `ZONES`(core.js): 구역 사각형 + `walk`(걸을 수 있는 사각형 목록). `blocked()`가 이걸로 이동을 막는다. `zoneOf()`가 현재 구역.
  - `a` 슬라임 초원 x0–1728: 야영지(x0–216) → 사냥터 → 통로 → **킹 슬라임 둥지**(x1090–1690)
  - `b` 고블린 숲 x1792–2720, y0–832 → 남쪽 통로(x2400–2528) → **고블린 족장 전쟁터**(x1856–2656, y960–1696)
  - `c` 스켈레톤 던전 x2784–3712, y0–832 → 남쪽 통로 → **해골 왕 왕좌의 방**(y960–1696)
  - `d` 골렘 유적 x3776–5760 (동쪽 끝 골렘 보스방)
  - `h` 마을 광장 (중심 900,2100, 반경 ~476 원형, 다리 4개) · `r` 음식점 x0–634, y3200–3658
  · `l` 용암 지대 x2000–3056, y2200–3960 (js/lava-zone.js, `LZX/LZY`)
    (배경 `img/restbg.webp` = `tools/build-restaurant.py`가 원본 `assets-src/restbg-orig.webp`를 0.55배로 줄인 것. 원본 가구가 너무 커서 줄였고, 0.5배는 너무 작다고 해서 0.55배)
- `SZ`: 몬스터 종류별 활동 범위. `CAMPS`: 안전지대(몬스터 접근 불가).
- 광장 건물: `HB`(위치) + `HSOL`(충돌) + `SHOPX/INNX/...`(대화 위치) — 물가를 따라 원형 배치.

## 핵심 데이터/함수 (core.js)

| 이름 | 역할 |
|---|---|
| `P` | 플레이어 (hp/max, mp/mm, st=능력치, peq=장착 물약, eq/eqW 장비, job) |
| `MT` | 몬스터 정의 (lv, hp, xp, g, dmg, sp, r, z=활동범위 키, `boss:1`, `nor:1`=재생성 안 함) |
| `mobs` | 살아있는 몬스터 배열. `spawn(type)`, `hitMob(m,dmg,kb)` |
| `ITEMS` / `DROPS` / `rollDrops()` | 아이템, 몬스터별 드랍 |
| `JOBS` / `CLS` | 직업 설명·장단점 / 기본 공격 배율(dm)·간격(cd)·사거리(R) |
| `SPR` → `IMG` | 이미지 경로 → Image 객체 (`IMG[key]`). 새 이미지는 `img/`에 넣고 `SPR.key="img/파일"` 추가 |
| `MUS` / `wantTrack()` | BGM과 구역별 음악 선택 |
| `update(dt)` / `draw()` | 매 프레임 로직 / 렌더링 |
| `applySave()` / `snapSave()` | 저장 불러오기/쓰기 (`legendrpg_save_v1`) |

## 보스 추가 패턴 (킹 슬라임·해골 왕과 동일하게)

1. `MT`에 `boss:1`로 정의, `SZ`에 보스방 범위, `spawn()`에 고정 좌표 + `xxInit()` 호출.
2. 보스 파일에 `xxInit / xxAI / xxTick / xxDie / drawXX / drawXXFx(바닥) / drawXXTop(공중)` 작성.
3. core.js의 훅에 연결: `update()`의 몬스터 루프(AI), `skTick` 옆(틱), `draw()`의 몬스터 루프(그리기),
   `drawExtras()`(바닥 이펙트), `drawSKTop()` 옆(공중 이펙트), `hitMob()` 사망 처리·재생성 시간, `rollDrops()`, 보스바 `BR` 목록.
4. 피격 판정이 큰 보스는 `BHB`(boss-lich.js)에 몸통 타원 `[rx, ry, y오프셋]` 추가.
5. `main.js`에 `spawn('새보스')` 추가.
6. 보스방이 y≥900에 있으면 `P.y >= 900`을 마을로 보는 곳들을 확인: 퀘스트 구역 키, `hubLabel()`, `wantTrack()`.
   구역에 `walk`를 주면 `drawZone()`의 벽 계산(`ring`)에 그 구역 id도 추가.

### 킹 슬라임 밸런스 (Lv.18 5인 파티 기준)
- 체력 15000 · 피해 55 · 경험치 2400 · 골드 400 (첫 버전: 2800 · 26 · 1200 · 150). 소환하는 졸개 없음.
- 기준: Lv.18, 2등급 장비 +0~2, 5직업 1명씩 → 파티 순수 DPS 약 230, 패턴 피하며 실제 약 130 → 약 2분.
- 체력 200 · 방어 7 플레이어 기준 실측: 점프 51(26%), 돌진 39(20%), 잠복 기습 58(29%), 던지기 한 방울 23(12%).
- 고블린 족장을 5인 기준(체력 36000)으로 올렸을 때 "너무 어렵다"는 피드백이 있었으니, 파티 보스는 2분 안팎을 목표로 한다.

### 고블린 족장 패턴 (boss-goblin.js)
- 내려찍기(c): 앞쪽 부채꼴 경고 → 피해 ×1.3. 분노 시 다시 겨눠 2연타.
- 돌진(d): 직선 경고 → 벽까지 돌진, 부딪히면 피해 ×1.4 + 밀려남. 분노 시 2연속.
- 전쟁의 함성(r): 범위 경고 → 음파 피해 ×0.7 + 둔화 2.5초, 친위대(`gbmin`) 2마리(분노 3) 소환, 최대 4마리.
- 도끼 투척(a): 부메랑 도끼(갈 때·올 때 모두 피해 ×0.8). 분노 시 3개.
- 체력 50% 미만이면 분노(이동·공격 빨라짐). 재등장 3시간.
- 밸런스: 첫 버전(체력 4500·피해 40·경험치 2400·골드 350)의 1.2배 → 체력 5400 · 피해 48 · 경험치 2880 · 골드 420.
  친위대는 첫 버전 그대로(Lv.18 체력 260 · 피해 16). 5인 파티 기준(체력 36000)은 너무 어려워서 되돌림.

### 고블린 족장 첫 공격
- 플레이어가 방 밖에 있으면 쿨타임을 첫 등장 값으로 되돌리고(`m.open`), 들어오면 첫 공격은 거리 170 안이면 내려찍기, 멀면 도끼 투척. 돌진은 6초 뒤부터.
  (입장하자마자 돌진부터 박아서 난해하다는 피드백)

### 보스 이동 (공통)
- `bossMove(m, dt, noSlide)`(core.js): 정면이 막히면 각도를 틀어 옆으로 비켜 감 → 담장·토템에 끼지 않음.
  돌진처럼 직선으로만 가야 하는 패턴은 `noSlide=1`(고블린 돌진, 킹 슬라임 돌진).

### 골렘 보스 수정 충격파
- 8방향(분노 12방향)으로 뻗는 수정: `GW_HIT`(맞는 반경 40), `GW_SC`(그림 배율 1.15). 처음 버전은 28 / 0.55.

### 골렘 유적 사냥터 배치
- 무작위 배치(장애물 42개 + 바닥 바위 40개)를 손으로 정한 배치로 바꿈: 석주 6 · 수정 5 · 바위 5 + 바닥 자갈 8.
  귀환 포탈(3852,400) 위 석순은 삭제. 동쪽 보스방 통로 앞(y360~472)은 비워 둔다.

## pixelfx 이펙트 (MIT, licenses/ 참고)
- `tools/build-pfx.py`가 pixelfx 저장소(`../pixelfx` 또는 `PIXELFX=경로`)의 이펙트를 스프라이트 시트로 뽑아
  `img/pfx_<이름>.webp` + `js/pfx-data.js`를 만든다. 이펙트 추가 = 그 파일의 `FX` 표에 한 줄 추가 후 실행.
- 지금 쓰는 곳: slash(검사 기본 공격) · dslash(암살자 기본 공격) · spark(피격) · crit(치명타, `pfxCrit`) ·
  heal(힐러 스킬) · blast(마법사 화염 폭발) · lvup(레벨 업) · poof(몬스터 처치).
- pixelfx 그림은 옆에서 본 시점이라, 회전하는 베기는 `oy`로 축을 몸 가운데로 옮겨 돌린다.

## 아이템 그림
- 아이템 아이콘 시트: `assets-src/items-sheet1~3.webp` (검은 배경 + 이름표). `tools/cut-items.py`의 표(칸 좌표·파일 이름·회전)로 잘라 `img/`에 저장.
- 무기 그림은 손에 들 때 **손잡이=왼쪽, 끝=오른쪽 가로** 그림이어야 한다(UI에서는 -45° 돌려 보여줌). 대각선 원본은 회전값으로 맞춘다.
- 몬스터별 추가 드랍 아이템은 core.js의 `NEWITEMS`와 바로 아래 드랍 확률 목록에 있다.
- 아직 전용 그림이 없는 것: 암살자 단검 3~5, 마법사 지팡이 1~5(힐러 그림 사용), 골렘 재료 3종(맵 장식 그림 사용).

## 무기 강화 (대장간)
- +1~+10, 골드 100+50×(단계-1), 성공 확률 110-10×단계 %. 실패하면 골드·재료만 사라짐.
- 재료는 `smMats(it, n)`(core.js): 등급 기본 재료(SM_BASE, 모든 단계) + 직업 재료(SM_JOB, +4부터) + 등급 귀한 재료(SM_RARE, +7부터) + 보스 전리품(SM_BOSS, +10). 개수는 `SM_Q`.
- 개수는 처음 안의 1/3로 줄임(유저 요청: 너무 많음). +10까지 합계: 기본 48 · 직업 17 · 귀한 7 · 보스 1.

## 조작
- 이동 방향키/WASD · 기본 공격 **J** (예전 스페이스) · 스킬 Q · 물약 1~3 · 능력치 O · 가방 I · 퀘스트 P · 상호작용 E · 설정 Esc

## 현재 밸런스 요약

- 레벨 상한 500, 레벨업마다 능력치 1포인트: 체력 +15 · 마나 +8 · 이동속도 +0.3%(100pt=×1.3) · 재생력 +0.03%/s(100pt=5%/s).
- 스킬 마나 = 20 + 레벨×0.4. 물약: 체력 15/25/40% (10초 쿨), 공격력/공속 +8/15/25% 1분.
- 보스 보상 = 그 레벨 5명이 피해 비율로 나눠 1인당 약 3~4레벨(필요 경험치 45×레벨): 경험치 800×보스 레벨, 골드도 같은 배율로 올림.
  킹 슬라임·고블린 족장 16000/2650G, 해골 왕 24000/4000G, 골렘 40000/10000G, 용암 드래곤 48000/12000G. 아이템은 5번 굴려 바닥에 떨어뜨린다.
  1인 상한(`SOLO_CAP_LV`=7, party-loot.js `bossXpCap`): 한 사람 몫은 보스 레벨에서 7레벨 오를 경험치까지(Lv.20 보스 7245). 넘으면 골드도 같은 비율로 깎음.

## 작업 시 주의

- 픽셀아트는 `image-rendering: pixelated` / `imageSmoothingEnabled=false` 유지.
- 이미지 파일명 대부분은 코드의 키 이름과 같다. `img/asset1~6.png`은 이름을 못 붙인 UI 조각(참조 위치는 grep으로 확인).
- 큰 데이터 배열은 `// prettier-ignore`로 한 줄 유지 중. 포맷터: `npx prettier --print-width 110 --write js/*.js`.
- 콘솔에서 테스트 코드를 돌릴 때 `var R=...`처럼 기존 전역 이름을 덮어쓰지 않게 조심.

## 용암 지대 · 세 번째 차원 (js/lava-zone.js)
- 원본: 친구가 준 `최종장 스테이지 테스트` HTML의 모듈(코드만 `assets-src/final-stage-module.txt`에 보관). 독립 좌표 0~1056×0~1760을
  월드 (`LZX`=2000, `LZY`=2200)로 옮겨 `ZONES`에 `l` 구역(walk 사각형 + disc 원)으로 넣는다. 그림 `img/lava_*.webp`, 음악 `audio/lava.mp3`(112kbps로 다시 인코딩).
- 남쪽 원형 제단의 성화를 E(또는 `#lzbtn`)로 밝히면 북쪽 문(`LZ.gate`)이 열린다. 성화 상태는 저장하지 않는다(새로 켜면 다시 꺼져 있음).
- 용암 드래곤 `ldr`: 체력은 `mobs`의 몹이 기준이고, 움직임·패턴은 `lzD` 상태가 한다. `lzTick`이 매 프레임 서로 맞춘다(m.x/y, 잠복 중 `m.hide`).
  - 패턴: 밟기(원) · 꼬리(반원) · 브레스(직선, 0.2초마다) · 화염 폭발(플레이어 위치 3/분노 5) · 잠복 기습(따라오다 솟구침). 체력 50% 미만 분노.
  - 피해 = 몹 피해 150 × `LZ_MUL`(밟기 1.2 · 꼬리 1.0 · 폭발 1.13 · 브레스 0.3 · 잠복 1.47). 체력 20000 · 경험치 10800 · 골드 2700 · 재등장 12시간.
  - 둥지에 아무도 없으면 제자리로 돌아가고, 플레이어가 용암 지대를 떠나 있으면 체력이 초당 5% 회복된다.
- 음악: 드래곤 둥지 안에서만 `MUS.lava`, 나머지 용암 지대는 조용함(원본 모듈과 같음).
- 여행 안내인 창: 간판·LORE·ENTER는 통일된 디자인 시트 `assets-src/travel-ui-src.webp`를 `tools/cut-travel-ui.py`로 자른 `img/ui_t_{s,l,e}_{sl,gob,skel,gol,lava}.webp`.
  LORE를 누르면 지역 설명 + (퀘스트가 있는 초원·숲·유적은) 진행 중 퀘스트가 나온다. 용암 지대는 맨 아래 "새로운 차원" 구분선 아래 어두운 용암 카드.

## 마법사 스프라이트
- 앞·오른쪽 = `assets-src/mage-sheet-src.webp`의 Idle·Walk(3/4 정면)를 `tools/cut-mage-front.py`로 잘라 만든 것, 왼쪽 = 좌우 반전, 뒤 = 예전 뒷모습(`c_mag_back*.png`).
  공격·시전(`c_mag_atk*`, `c_mag_cast*`)은 아직 예전 뒷모습 그림.

## 보스 재등장
- `hitMob()`: 용암 드래곤 12시간, 나머지 보스(골렘·킹 슬라임·해골 왕·고블린 족장) 3시간. 타이머는 setTimeout이라 새로고침하면 보스가 다시 생긴다.

## 글꼴 (둥근모꼴)
- 모든 글자는 픽셀 글꼴 **둥근모꼴(DungGeunMo, 퍼블릭 도메인)**. `fonts/DungGeunMo.woff2`는 원본 TTF(7.3MB)에서 한글 11172자·자모·영문·기호만 남긴 것(약 0.58MB, `pyftsubset`).
- CSS는 `"DungGeunMo", sans-serif`, 캔버스는 `g.font = "12px DungGeunMo, sans-serif"`처럼 쓴다. 굵기(700 등)는 쓰지 않는다 — 한 굵기뿐이라 가짜 굵게가 번진다(`font-synthesis: none`).
- 이모지(🔥⚔ 등)는 글꼴에 없어서 시스템 이모지 글꼴로 나온다.
- `tools/build-single.py`가 `fonts/` 파일도 data URI로 넣는다.

## 레벨 공격력
- `lvAtk()`: 1~100렙은 5렙마다 +1, 그 뒤는 10렙마다 +1 (100렙 +20, 500렙 +60). `baseDmg()`에서 무기 공격(`atkB()`)에 더한다. 위쪽 상태줄 "공격"은 둘을 합친 값, 가방은 "공격 +무기 (레벨 +N)".

## 파티 초대창 (js/party-ui.js)
- U / #partybtn → #party: 검색(#ptq) · 접속자 목록(#ptlist, NET.players) · 파티원(#ptmem, 최대 5) · 초대(#ptinv, 파티장만) · 파티 나가기.
- 받은 초대는 #pinv(오른쪽 위)에 20초 뜨고 지나면 자동 거절. 이미 파티 중이면 자동 거절.
- 서버가 부를 함수: netPlayers(map), netInvite(from,name,party), netInviteReply(from,name,ok), netParty(party).
- 보내는 메시지: NET.send("pinvite"|"preply"|"pupdate"|"pleave", …). 파티장이 수락을 받으면 PARTY에 넣고 pupdate로 알린다.
- 주의: #ptbtn 은 포탈 버튼 id. 파티 버튼은 #partybtn.

## 파티 · 찜 · 드랍 (js/party-loot.js)
- 몬스터를 처음 때린 파티(혼자면 나)가 찜(`m.own` = `partyKey()`). 다른 파티는 못 때리고("다른 플레이어의 몬스터") 보상도 없다.
  20초(보스 60초) 동안 아무도 안 때리면 찜 해제 + 체력 회복.
- `m.dmgBy[플레이어id]`에 실제로 깎은 피해를 쌓고, 처치 시 `lootReward()`가 내 몫(비율)만큼 경험치·골드를 준다(100% 아니면 "(40%)"처럼 표시).
- 아이템은 `rollDrops()` → `dropLoot()`로 바닥에 튀어나와 떨어짐. F 또는 `#pkbtn`으로 가장 가까운 것 하나씩 줍기(거리 44). 찜한 파티만 주울 수 있고 2분 뒤 사라짐(마지막 10초 깜빡임). 3등급 이상은 빛 기둥.
- `MY_ID`(localStorage `legendrpg_pid_v1`), `PARTY`, `NET`은 멀티 서버를 붙일 자리. 지금은 혼자 파티. 서버가 붙으면 몬스터·드랍·피해 기록을 서버(또는 방장) 기준으로 맞춰야 한다.

## 멀티플레이 (js/net.js, Supabase Realtime)
- 프로젝트 `skhkywvonaewrwyksjej.supabase.co`, publishable(공개용) 키가 코드에 들어 있다. **secret / service_role 키는 절대 코드에 넣지 않는다.**
- 채널 `legend-world-v1` 하나. DB 표 없음. Presence = 접속자(이름·레벨·직업) → `NET.players`, Broadcast 이벤트:
  `pos`(위치·모습, 움직이면 ~7/초, 가만히 2초마다) · `mob`(호스트의 구역 몬스터 상태, 4/초, 근처에 다른 사람이 있을 때만) ·
  `hit`(호스트 아닌 사람의 공격) · `kill`(처치: 피해 기록 + 드랍) · `pick`(줍기) · `hurt`/`heal`(원격 피해·회복) · `shot`(화살 그림) · 파티 4종.
- 다른 플레이어는 `others[id]`(core.js의 예전 변수 재사용), `netDrawOthers()`가 P 값을 잠깐 바꿔 `drawPlayer`로 그린다. 파티원은 ★ + 체력 바.
- 일반 몬스터: 구역(MT.z) 근처 플레이어 중 id가 가장 작은 사람이 호스트(`netHosts`). 호스트만 AI를 돌리고(가장 가까운 플레이어를 노림, `netTarget`),
  나머지는 `netMirror` → 받은 위치로 보간. 몬스터 id `m.nid`는 `spawn` 감싸기로 붙인다(보스는 "B"+종류).
- 보스: 패턴이 복잡해 **각자 화면에서 따로 움직이고**(자기를 쫓아옴), 체력·찜·처치만 호스트 기준. 호스트는 자기 쪽 보스가 잠복 중이어도 원격 공격을 받는다.
  보스방에 다른 플레이어가 있으면 보스 체력 회복을 멈춘다(`netBossBusy`). 보스 졸개(nor:1)는 동기화하지 않음.
- 처치 처리: `mobDie(m, ext)`(core.js). ext가 있으면(원격 처치) 드랍을 굴리지 않고 받은 목록을 놓는다. 보상·퀘스트는 피해 기록에 내 몫이 있을 때만.
- 테스트: Playwright로 브라우저 컨텍스트 2개(각자 localStorage)를 열어 실제 서버로 확인.
