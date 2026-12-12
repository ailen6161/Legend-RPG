# Legend RPG — Claude Code 작업 안내

탑다운 픽셀 중세 RPG. **바닐라 JavaScript + Canvas 2D**, 빌드 도구 없음. 오프라인 싱글 플레이, 저장은 `localStorage`.
UI 문구는 모두 **한국어**로 작성한다.

## 실행

- `index.html`을 브라우저로 바로 열면 된다 (`file://`에서도 동작하도록 classic `<script>`만 사용).
- 로컬 서버가 편하면: `python3 -m http.server 8000` 또는 `npx serve .` → http://localhost:8000
- 개발자 모드: 게임 중 **F2** 또는 **`** 키 (텔레포트, 레벨 설정, 보스 소환/패턴 강제, 무적 등).
- 브라우저 콘솔에서 전역 함수를 바로 부를 수 있다: `teleport(3248,1500,'테스트')`, `spawn('lich')`, `gainXp(5000)`, `statAdd('hp',10)`.

## 파일 구조와 로드 순서 (중요)

```
index.html          HTML 마크업 + 스크립트 로드 순서
css/style.css       모든 스타일 (이미지는 ../img/ 상대경로)
js/core.js          게임 본체: 월드·몬스터·아이템·전투·렌더링·UI·저장·개발자 모드·골렘 보스
js/classes.js       직업별 기본 공격 밸런스(CLS), 힐러 원형 공격/회복 스킬
js/stats-potions.js 능력치(레벨당 1포인트) + 물약 3칸 장착/쿨타임
js/settings.js      설정 창(음량, 음소거, 화면 흔들림, 도움말, 데이터 초기화)
js/boss-slime.js    킹 슬라임 (Lv.10) — 초원 동쪽 둥지
js/boss-lich.js     해골 왕 (Lv.30) — 스켈레톤 던전 남쪽 왕좌의 방
js/main.js          몬스터 초기 배치 + 게임 루프 시작 (반드시 마지막)
img/  audio/        스프라이트·UI·배경·BGM (코드는 SPR 객체 등에서 경로로 참조)
assets-src/         원본 스프라이트 시트·UI 키트 (다시 자를 때 사용)
```

- 모든 JS는 **전역 스코프를 공유**하는 classic script다. 파일마다 `"use strict"`.
- **로드 순서가 중요하다.** 파일의 *최상위에서 바로 실행되는 코드*는 앞서 로드된 파일의 함수/변수만 쓸 수 있다.
  함수 안에서 쓰는 것은 런타임에 호출되므로 순서 상관없다. 새 파일을 만들면 `index.html`의 `<script>` 목록에 순서를 맞춰 추가.
- 전역을 공유하므로 **새 최상위 변수/함수 이름이 기존 것과 겹치지 않게** 주의 (예: `R`, `P`, `g`, `T`, `W`, `H`는 이미 사용 중). 보스별 코드는 접두사를 쓴다: `sk*`(킹 슬라임), `lk*`(해골 왕), `gw*`(골렘 충격파).

## 월드 좌표

- 월드 5760×4100, 타일 32px. 화면 세로는 항상 월드 448px(`VIEW`)이 보이도록 확대(`sc`).
- `ZONES`(core.js): 구역 사각형 + `walk`(걸을 수 있는 사각형 목록). `blocked()`가 이걸로 이동을 막는다. `zoneOf()`가 현재 구역.
  - `a` 슬라임 초원 x0–1728: 야영지(x0–216) → 사냥터 → 통로 → **킹 슬라임 둥지**(x1090–1690)
  - `b` 고블린 숲 x1792–2720
  - `c` 스켈레톤 던전 x2784–3712, y0–832 → 남쪽 통로 → **해골 왕 왕좌의 방**(y960–1696)
  - `d` 골렘 유적 x3776–5760 (동쪽 끝 골렘 보스방)
  - `h` 마을 광장 (중심 900,2100, 반경 ~476 원형, 다리 4개) · `r` 음식점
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
5. `main.js`에 `spawn('새보스')` 추가. 개발자 모드 버튼은 core.js의 dev 패널에 추가.

## 현재 밸런스 요약

- 레벨 상한 500, 레벨업마다 능력치 1포인트: 체력 +15 · 마나 +8 · 이동속도 +0.3%(100pt=×1.3) · 재생력 +0.03%/s(100pt=5%/s).
- 스킬 마나 = 20 + 레벨×0.4. 물약: 체력 15/25/40% (10초 쿨), 공격력/공속 +8/15/25% 1분.
- 보스 경험치 = 해당 레벨 필요 경험치 × 약 2.67 (킹 슬라임 1200, 해골 왕 3600, 골렘 6000).

## 작업 시 주의

- 픽셀아트는 `image-rendering: pixelated` / `imageSmoothingEnabled=false` 유지.
- 이미지 파일명 대부분은 코드의 키 이름과 같다. `img/asset1~6.png`은 이름을 못 붙인 UI 조각(참조 위치는 grep으로 확인).
- 큰 데이터 배열은 `// prettier-ignore`로 한 줄 유지 중. 포맷터: `npx prettier --print-width 110 --write js/*.js`.
- 콘솔에서 테스트 코드를 돌릴 때 `var R=...`처럼 기존 전역 이름을 덮어쓰지 않게 조심.
