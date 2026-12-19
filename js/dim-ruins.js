"use strict";
/* 차원의 유적 (유저 요청 2026.12.19 "북동쪽으로 · 유적 안은 동그랗게 · 시계 방향으로 다른 차원 8개 · 용암 12시 · 새 차원 1시~2시 사이 ·
   섬 여러 개가 둥둥 떠 있고 왔다 갔다 하는 형식")
   - 광장 동쪽 갈림길 세로 길을 파랑 슬라임 원판 위로 늘리고 그 끝에서 서쪽으로 꺾은 길 끝 대리석 원판(1380,1580)의 차원문 → 유적 가운데 섬
   - 그림 img/dimr_bg.webp = tools/build-dim-ruins.py (가운데 섬 + 둘레 섬 8개 + 나무 다리), 광장 원판 img/dimr_pad.png는 hubbg.webp에 그려 넣음
   - 둘레 섬(12시부터 시계 방향 45도마다): 0 용암 지대 · 1 천공의 섬(준비 중) · 2~7 봉인된 차원문
   - 걸을 곳 = 섬 원(disc) + 다리를 따라 작은 원을 줄줄이. 섬 밖(하늘)은 못 감
   chat.js 다음, main.js 앞에 로드 (최상위에서 ZONES·PORTALS·solid에 넣고 drawGround·hubLabel을 감싼다) */

var DRX = 15500,
  DRY = 0,
  DR_W = 1700,
  DR_H = 1700,
  DR_C = { x: DRX + 850, y: DRY + 820 }, // 가운데 섬 (build-dim-ruins.py CX, CY)
  DR_CR = 270, // 가운데 섬 반지름
  DR_RR = 590, // 둘레 섬까지 거리
  DR_IR = 122, // 둘레 섬 반지름
  DR_PAD = { x: 1380, y: 1580 }, // 광장 입구 원판 (build-hub-forks.py DR_PAD)
  DR_IN = { x: DRX + 850, y: DRY + 870 }, // 유적에 들어오면 서는 곳 (가운데 금 문양 아래)
  /* 장식 충돌 상자 (build-dim-ruins.py가 출력한 DR_SOLID, 유적 그림 왼쪽 위 기준) */
  // prettier-ignore
  DR_SOLID = [[741, 630, 34, 22], [925, 630, 34, 22], [820, 704, 60, 24], [628, 770, 14, 10], [1058, 770, 14, 10], [643, 880, 14, 10], [1043, 880, 14, 10], [796, 190, 22, 18], [881, 190, 22, 18], [1213, 362, 22, 18], [1298, 362, 22, 18], [1386, 780, 22, 18], [1471, 780, 22, 18], [1213, 1197, 22, 18], [1298, 1197, 22, 18], [796, 1370, 22, 18], [881, 1370, 22, 18], [379, 1197, 22, 18], [464, 1197, 22, 18], [206, 780, 22, 18], [291, 780, 22, 18], [379, 362, 22, 18], [464, 362, 22, 18]],
  /* 둘레 섬 차원문 (k = 12시부터 시계 방향). 새 차원을 열면 여기 to·off를 바꾼다 */
  DR_GATES = [
    {
      t: "용암 지대",
      l: "용암 지대로",
      lv: "Lv.241~360",
      c: "r",
      to: [2528, 3880, "용암 지대 · 성화 제단"],
      lava: 1,
    },
    { t: "천공의 섬", l: "천공의 섬으로", off: 1 },
    { t: "봉인된 차원문", l: "봉인된 차원문", off: 1 },
    { t: "봉인된 차원문", l: "봉인된 차원문", off: 1 },
    { t: "봉인된 차원문", l: "봉인된 차원문", off: 1 },
    { t: "봉인된 차원문", l: "봉인된 차원문", off: 1 },
    { t: "봉인된 차원문", l: "봉인된 차원문", off: 1 },
    { t: "봉인된 차원문", l: "봉인된 차원문", off: 1 },
  ];
W = Math.max(W, DRX + DR_W + 100);

function drIsl(k) {
  var a = ((-90 + 45 * k) * Math.PI) / 180;
  return { x: DR_C.x + DR_RR * Math.cos(a), y: DR_C.y + DR_RR * Math.sin(a), a: a };
}
/* 섬은 세로로 0.92배 납작하고 가장자리가 조금 울퉁불퉁(최소 약 0.9배)이라, 원 여러 개로 안쪽만 */
(function () {
  var disc = [
    { x: DR_C.x, y: DR_C.y, r: 238 },
    { x: DR_C.x - 32, y: DR_C.y, r: 226 },
    { x: DR_C.x + 32, y: DR_C.y, r: 226 },
  ];
  for (var k = 0; k < 8; k++) {
    var I = drIsl(k),
      ux = Math.cos(I.a),
      uy = Math.sin(I.a);
    disc.push({ x: I.x, y: I.y, r: 112 }, { x: I.x - 14, y: I.y, r: 106 }, { x: I.x + 14, y: I.y, r: 106 });
    /* 다리 (폭 44): 몸 반지름 14 + 길 반폭 18 → r 32 원을 10px마다 */
    for (var s = DR_CR - 60; s <= DR_RR - DR_IR + 40; s += 10)
      disc.push({ x: DR_C.x + ux * s, y: DR_C.y + uy * s, r: 32 });
  }
  ZONES.push({ id: "dr", x: DRX, y: DRY, w: DR_W, h: DR_H, i: 0, walk: [], disc: disc });
})();
DR_SOLID.forEach(function (r) {
  solid.push({ x: DRX + r[0], y: DRY + r[1], w: r[2], h: r[3] });
});
/* 광장 → 유적: 늘린 세로 길(파랑 슬라임 원판 위) + 서쪽으로 꺾은 길 + 입구 원판 */
ZONES[4].walk.push({ x: 1590, y: 1532, w: 100, h: 400 }, { x: 1380, y: 1532, w: 310, h: 96 });
ZONES[4].disc.push({ x: DR_PAD.x, y: DR_PAD.y, r: 64 });
PORTALS.push(
  {
    x: DR_PAD.x,
    y: DR_PAD.y,
    l: "차원의 유적으로",
    t: "차원의 유적",
    c: "p",
    to: [DR_IN.x, DR_IN.y, "차원의 유적"],
  },
  {
    x: DR_C.x,
    y: DR_C.y + 190,
    l: "마을 광장으로",
    t: "귀환",
    to: [DR_PAD.x + 100, DR_PAD.y, "마을 광장"],
  },
);
DR_GATES.forEach(function (G, k) {
  var I = drIsl(k);
  PORTALS.push({
    x: Math.round(I.x),
    y: Math.round(I.y + 6),
    l: G.l,
    t: G.t,
    lv: G.lv,
    c: G.c,
    off: G.lava ? (ZONE_OFF && ZONE_OFF.l ? 1 : 0) : G.off,
    to: G.to || [DR_IN.x, DR_IN.y, "차원의 유적"],
  });
});

var DR_IMG = new Image();
DR_IMG.src = "img/dimr_bg.webp?v=c9e6a7ba";
function drIn(x, y) {
  return x >= DRX && x < DRX + DR_W && y >= DRY && y < DRY + DR_H;
}
var drGround0 = drawGround;
drawGround = function (cx, cy, vw, vh) {
  if (!drIn(P.x, P.y) || (typeof DSPEC !== "undefined" && DSPEC.on)) return drGround0(cx, cy, vw, vh);
  g.fillStyle = "#a8c6ec";
  g.fillRect(cx, cy, vw, vh);
  if (DR_IMG.complete && DR_IMG.naturalWidth) g.drawImage(DR_IMG, DRX, DRY);
};
var drLabel0 = hubLabel;
hubLabel = function () {
  if (drIn(P.x, P.y) && !(typeof DSPEC !== "undefined" && DSPEC.on)) return "차원의 유적";
  return drLabel0();
};
