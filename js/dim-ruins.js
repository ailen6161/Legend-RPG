"use strict";
/* 차원의 유적 (유저 요청 2026.12.19 "북동쪽 · 유적 안은 동그랗게 · 시계 방향으로 다른 차원 8개 · 용암 12시 · 새 차원 1시~2시 사이",
   다시 그림 "차원 이동 유적은 떠 있는 게 아님. 그냥 말 그대로 유적, 지상인데 지하에 있는 느낌")
   - 광장 동쪽 갈림길 세로 길을 파랑 슬라임 원판 위로 늘리고 그 끝에서 서쪽으로 꺾은 길 끝 룬 원판(1380,1580)의 차원문 → 유적 가운데 룬 원판
   - 그림 img/dimr_bg.webp = tools/build-dim-ruins.py (유저 시트 tiles-ruins-golem-src: 동그란 지하 홀 · 가운데 룬 원판 · 둘레 원판 + 무너진 아치 8곳)
     광장 원판 img/dimr_pad.png는 hubbg.webp에 그려 넣음
   - 차원문(12시부터 시계 방향 45도마다): 0 용암 지대 · 1 천공의 섬(준비 중) · 2~7 봉인된 차원문
   - 걸을 곳 = 홀 원 하나(disc). 가운데 룬 원판 = 귀환 포탈
   chat.js 다음, main.js 앞에 로드 (최상위에서 ZONES·PORTALS·solid에 넣고 drawGround·hubLabel을 감싼다) */

var DRX = 15500,
  DRY = 0,
  DR_W = 1500,
  DR_H = 1500,
  DR_C = { x: DRX + 750, y: DRY + 770 }, // 홀 가운데 = 가운데 룬 원판 (build-dim-ruins.py CX, CY)
  DR_HR = 650, // 홀 반지름 (HR)
  DR_GR = 505, // 차원문 원판까지 거리 (GR)
  DR_PAD = { x: 1380, y: 1580 }, // 광장 입구 원판 (build-hub-forks.py DR_PAD)
  DR_IN = { x: DRX + 750, y: DRY + 870 }, // 유적에 들어오면 서는 곳 (가운데 원판 아래)
  /* 장식 충돌 상자 (build-dim-ruins.py가 출력한 DR_SOLID, 유적 그림 왼쪽 위 기준) */
  // prettier-ignore
  DR_SOLID = [[696, 215, 26, 16], [778, 215, 26, 16], [1053, 362, 26, 16], [1135, 362, 26, 16], [1201, 720, 26, 16], [1283, 720, 26, 16], [1053, 1077, 26, 16], [1135, 1077, 26, 16], [696, 1225, 26, 16], [778, 1225, 26, 16], [338, 1077, 26, 16], [420, 1077, 26, 16], [191, 720, 26, 16], [273, 720, 26, 16], [338, 362, 26, 16], [420, 362, 26, 16], [636, 157, 15, 12], [657, 281, 22, 14], [821, 281, 22, 14], [953, 385, 24, 12], [1011, 434, 24, 14], [1178, 436, 30, 14], [603, 447, 40, 18], [856, 447, 40, 18], [660, 566, 22, 14], [1034, 625, 40, 18], [425, 625, 40, 18], [928, 677, 22, 14], [1326, 794, 30, 14], [549, 834, 22, 14], [1034, 878, 40, 18], [425, 878, 40, 18], [324, 908, 24, 12], [817, 945, 22, 14], [856, 1056, 40, 18], [603, 1056, 40, 18], [1011, 1149, 24, 14], [294, 1149, 24, 14], [1178, 1151, 30, 14], [463, 1151, 30, 14], [1036, 1277, 27, 12], [654, 1297, 24, 14], [823, 1299, 30, 14]],
  /* 둘레 섬 차원문 (k = 12시부터 시계 방향). 새 차원을 열면 여기 to·off를 바꾼다 */
  DR_GATES = [
    {
      t: "용암 지대",
      l: "용암 지대로",
      lv: "Lv.241~500",
      c: "r",
      to: [2528, 3880, "용암 지대 · 성화 제단"],
      lava: 1,
    },
    { t: "산", l: "산으로", off: 1 },
    { t: "바다", l: "바다로", off: 1 },
    { t: "천공의 섬", l: "천공의 섬으로", off: 1 },
    { t: "봉인된 차원문", l: "봉인된 차원문", off: 1 },
    { t: "봉인된 차원문", l: "봉인된 차원문", off: 1 },
    { t: "봉인된 차원문", l: "봉인된 차원문", off: 1 },
    { t: "봉인된 차원문", l: "봉인된 차원문", off: 1 },
  ];
W = Math.max(W, DRX + DR_W + 100);

function drGate(k) {
  var a = ((-90 + 45 * k) * Math.PI) / 180;
  return { x: DR_C.x + DR_GR * Math.cos(a), y: DR_C.y + DR_GR * Math.sin(a), a: a };
}
ZONES.push({
  id: "dr",
  x: DRX,
  y: DRY,
  w: DR_W,
  h: DR_H,
  i: 0,
  walk: [],
  disc: [{ x: DR_C.x, y: DR_C.y, r: DR_HR - 10 }],
});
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
    y: DR_C.y,
    l: "마을 광장으로",
    t: "귀환",
    to: [DR_PAD.x + 100, DR_PAD.y, "마을 광장"],
  },
);
/* 차원 입장 레벨 (유저 2026.12.20 "새로운 차원들은 레벨 241 · 500 · 750 · 1000 아니면 못 들어가게"): 용암 · 산 · 바다 · 천공의 섬 · 거꾸로 된 숲 · 별빛 도서관. core usePortal이 확인 */
var DR_NEED = [241, 500, 750, 1000, 1250, 1500];
DR_GATES.forEach(function (G, k) {
  var I = drGate(k);
  PORTALS.push({
    x: Math.round(I.x),
    y: Math.round(I.y),
    l: G.l,
    t: G.t,
    lv: G.lv,
    c: G.c,
    off: G.lava ? (ZONE_OFF && ZONE_OFF.l ? 1 : 0) : G.off,
    to: G.to || [DR_IN.x, DR_IN.y, "차원의 유적"],
    need: DR_NEED[k] || 0,
  });
});

/* 용암 지대 귀환 포탈 → 유적 12시 용암 차원문 앞 (광장 용암 포탈을 지워서, 2026.12.19) */
(function () {
  var I = drGate(0),
    bx = Math.round(DR_C.x + (DR_GR - 95) * Math.cos(I.a)),
    by = Math.round(DR_C.y + (DR_GR - 95) * Math.sin(I.a));
  PORTALS.forEach(function (p) {
    if (p.x === LZX + 528 && p.y === LZY + 1745) {
      p.l = "차원의 유적으로";
      p.to = [bx, by, "차원의 유적"];
    }
  });
})();
var DR_IMG = new Image();
DR_IMG.src = "img/dimr_bg.webp?v=e5c7e2dd";
function drIn(x, y) {
  return x >= DRX && x < DRX + DR_W && y >= DRY && y < DRY + DR_H;
}
var drGround0 = drawGround;
drawGround = function (cx, cy, vw, vh) {
  if (!drIn(P.x, P.y) || (typeof DSPEC !== "undefined" && DSPEC.on)) return drGround0(cx, cy, vw, vh);
  g.fillStyle = "#141210";
  g.fillRect(cx, cy, vw, vh);
  if (DR_IMG.complete && DR_IMG.naturalWidth) g.drawImage(DR_IMG, DRX, DRY);
};
var drLabel0 = hubLabel;
hubLabel = function () {
  if (drIn(P.x, P.y) && !(typeof DSPEC !== "undefined" && DSPEC.on)) return "차원의 유적";
  return drLabel0();
};
