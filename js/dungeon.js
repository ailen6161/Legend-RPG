"use strict";
/* ===== 파티 던전 "금지된 서고" (유저 2026.12.24 "던전 만들고 싶음" → "파티 던전으로 만들기") =====
   1~5명 · 우리 파티만 있는 방 · 한 판 약 10분. 방 4개가 아래에서 위로 이어지고, 깨면 철문이 열려 걸어서 다음 방으로 간다.
     1 열람실: 몰려오는 몬스터 세 번 / 2 별 지도의 방: 몬스터에 보호막 → 색 마법진(gimmick.js) 위에서 때려야 제대로 들어감
     3 수정의 방: 가운데 수정을 1분 지키기(힐러가 곁에 있으면 회복, 수호기사가 곁에 있으면 피해 절반) / 4 봉인된 서고: 보스(체력 70% · 35%에서 보호막 + 졸개)
   난이도(DG_T, k = 공격력 배율)는 레벨대. 몬스터 레벨 = 들어간 사람들의 평균 레벨(그 난이도 범위 안), 체력은 사람 수만큼 늘어남.
   멀티: 판마다 지역 채널이 따로(netAreaKey → "d"+판 번호) → 다른 파티는 서로 안 보임. 서버는 그대로.
     몬스터는 사냥터와 같은 방식(SZ.dg 호스트), 방 진행(DG)도 그 호스트가 정해서 묶음 t에 dg 칸으로 실어 보냄 → 호스트가 나가면 다음 사람이 이어 감.
     모으기만 전체 채널 "dg": ask(파티장) → re(파티원) → go(파티장).
   보상: 보스를 잡고 나온 상자를 각자 엶. 깬 시간에 따라 S·A·B·C.
   지도 = tools/build-dungeon.py(img/dg_bg.webp), 문·수정·보스 그림 = tools/cut-dungeon.py. rune.js 다음, mobile.js 앞에 로드 */
var DGX = 91600,
  DG_W = 1200,
  DG_H = 3260,
  DG_CX = DGX + 600,
  DG_MAX = 20 * 60 /* 한 판 제한 시간(초) */,
  DG_LIFE = 5 /* 파티 목숨 */,
  DG_DAY = 3 /* 하루에 들어갈 수 있는 횟수 (유저 2026.12.24 "던전 하루 3번으로 제한") */,
  DG_LS = "legendrpg_dg_v1",
  DG_GR = [7 * 60, 9 * 60, 12 * 60] /* S · A · B 시간(초) */,
  /* 등급별 보상 S A B C: 경험치(레벨 몇 개) · 골드(사냥터 몬스터 몇 마리) · 룬 수 · 룬 등급표 · 강화 주문서 */
  DG_RW = [
    { x: 20, g: 200, rn: 2, s10: 2, s5: 2 },
    { x: 17, g: 160, rn: 1, s10: 1, s5: 2 },
    { x: 14, g: 120, rn: 1, s10: 0, s5: 2 },
    { x: 10, g: 90, rn: 1, s10: 0, s5: 1 },
  ];
// prettier-ignore
var DG_T = [
  { n: "쉬움", k: 0.72, lo: 100, hi: 499, m: ["lhound", "lbeast", "lgarg"], b: "lreaper", p: "dr", bn: "금서 속의 사신", w: "mid" },
  { n: "보통", k: 0.88, lo: 500, hi: 1099, m: ["mgoat", "ocrab", "opirate"], b: "otrident", p: "dt", bn: "가라앉은 왕의 기사", w: "nd" },
  { n: "어려움", k: 1, lo: 1100, hi: 9999, m: ["fvine", "wghost", "wgolem"], b: "wlibr", p: "db", bn: "봉인된 대사서", w: "gm" },
];
// prettier-ignore
var DG_R = [
  { n: "열람실", t: "몰려오는 몬스터", d: "책에서 튀어나온 몬스터를 세 번 막으세요" },
  { n: "별 지도의 방", t: "색 마법진", d: "마법진 위에서 때려야 보호막이 뚫려요" },
  { n: "수정의 방", t: "수정 지키기", d: "가운데 수정을 1분 동안 지키세요" },
  { n: "봉인된 서고", t: "보스", d: "보호막이 생기면 졸개부터 잡으세요" },
];
/* 균형 숫자: 체력 = 그 레벨 사냥터 몬스터 × h, 공격력 = 그 레벨에 맞춘 값(dgAtk) × a, n = 마릿수(혼자) · 1명 늘 때 더 나오는 수.
   던전 몬스터는 모두 한꺼번에 덤비므로 한 마리의 공격은 약하고, 특기를 쉬는 시간이 길고, 기절 · 둔화가 없음 */
var DGC_N = {
  w0: { n: 8, p: 2, h: 1.6, a: 0.25 },
  w1: { n: 6, p: 2, h: 1.6, a: 0.27 },
  w2: { n: 3, p: 1, h: 0.75, a: 0.25, every: 5, cap: 8 },
  add: { n: 4, p: 1, h: 1, a: 0.25 },
  boss: { h: 34, p: 0.8, a: 0.6 },
};
/* [레벨, 공격력]: 그 레벨 장비 +5인 마법사가 한 대에 체력의 약 6%를 잃는 값 (실측) */
// prettier-ignore
var DG_ATK = [[100, 85], [200, 330], [300, 480], [400, 820], [500, 980], [700, 1550], [900, 2550], [1100, 3700], [1300, 5000], [1500, 7000], [1750, 7800]];
function dgAtk(lv) {
  for (var i = 0; i < DG_ATK.length - 2 && DG_ATK[i + 1][0] < lv;) i++;
  var a = DG_ATK[i],
    b = DG_ATK[i + 1];
  return Math.max(a[1], a[1] + ((b[1] - a[1]) * (lv - a[0])) / (b[0] - a[0]));
}
/* 방 안 장식 [방, x, 방 위쪽에서 y, 그림, 막는 반폭(0 = 안 막음)] — tools/build-dungeon.py의 불빛 자리와 맞춤 */
// prettier-ignore
var DG_DECO = [
  [0, 175, 130, "li7", 54], [0, 1025, 130, "li7", 54], [0, 374, 34, "li26", 12], [0, 826, 34, "li26", 12], [0, 146, 588, "li19", 42], [0, 1052, 588, "li17", 44],
  [1, 112, 200, "li11", 28], [1, 112, 400, "li11", 28], [1, 112, 602, "li11", 28], [1, 1088, 200, "li11", 28], [1, 1088, 400, "li11", 28], [1, 1088, 602, "li11", 28],
  [1, 232, 60, "li12", 26], [1, 968, 60, "li14", 26], [1, 374, 34, "li26", 12], [1, 826, 34, "li26", 12],
  [2, 374, 34, "li26", 12], [2, 826, 34, "li26", 12], [2, 130, 80, "li26", 12], [2, 1070, 80, "li26", 12], [2, 130, 590, "li26", 12], [2, 1070, 590, "li26", 12],
  [2, 118, 330, "li21", 10], [2, 1082, 330, "li21", 10],
  [3, 330, 48, "sr9", 56], [3, 870, 48, "sr11", 54], [3, 126, 330, "li26", 12], [3, 1074, 330, "li26", 12], [3, 126, 590, "li26", 12], [3, 1074, 590, "li26", 12],
  [3, 146, 74, "li19", 42], [3, 1052, 74, "li17", 44],
];
function dgY(i) {
  return 2590 - i * 800;
}
/* i번 방에서 걸을 수 있는 네모 */
function dgRoom(i) {
  return { x: DGX + 94, y: dgY(i) + 22, w: 1012, h: 580 };
}
/* 방에 들어와서 서는 자리 (부활 · 불러오기) */
function dgSpot(i, k) {
  return [DG_CX + (((k | 0) % 5) - 2) * 44, dgY(i) + 560];
}
var DG_ST = dgY(3) - 62; /* 마지막 방 계단: 보스를 잡은 뒤 여기까지 올라가면 나감 (유저 2026.12.24) */
var DG_CRY = { x: DG_CX, y: dgY(2) + 318 } /* 수정 */,
  DG_CHEST = { x: DG_CX, y: dgY(3) + 300 },
  DG_CI = [
    [DGX + 330, dgY(1) + 190],
    [DGX + 870, dgY(1) + 190],
    [DGX + 330, dgY(1) + 440],
    [DGX + 870, dgY(1) + 440],
  ];
/* 지금 판. on 0이면 던전 밖.
   r 방 번호 · s 0 기다림 1 싸움 2 깸 3 실패 · w 몇 번째 무리 · t 남은 시간 · c 수정 체력 · l 남은 목숨 · ph 보스 단계 · sh 보호막 */
var DG = { on: 0 },
  DG_ASK = null /* 내가(파티장) 모으는 중 */,
  DG_INV = null /* 받은 물음 */,
  DG_PAD = { x: 1520, y: 1745 } /* 광장 쪽 입구 원판 */,
  DG_OUT = [1640, 1745] /* 나왔을 때 서는 자리 (입구 앞 길) */,
  DG_TG = {
    id: "dgc",
    x: DG_CRY.x,
    y: DG_CRY.y,
    vx: 0,
    vy: 0,
    last: 0,
  } /* 몬스터가 노리는 수정 (다른 사람처럼 생긴 과녁) */,
  DG_GA = [0, 0, 0] /* 철문이 열린 정도 0~1 */,
  DG_STT = 0,
  dgIm = {
    bg: lzIm("img/dg_bg.webp"),
    bar: lzIm("img/dg_bar.png"),
    ch: lzIm("img/pc_chest_gold.webp"),
    op: lzIm("img/pc_chest_open.webp"),
  };
function dgIs(m) {
  return MT[m.type] && MT[m.type].z === "dg";
}
function dgMobs() {
  return mobs.filter(function (m) {
    return !m.dead && dgIs(m);
  });
}
function dgIn(x, y) {
  return x >= DGX && x < DGX + DG_W && y >= 0 && y < DG_H;
}
function dgInRoom(x, y, i) {
  var R = dgRoom(i);
  return x > R.x && x < R.x + R.w && y > R.y && y < R.y + R.h;
}
function dgHost() {
  return netHostOf("dg") === MY_ID;
}
function dgEl() {
  return DG.fin || (performance.now() - DG.t0) / 1000;
}
function dgClock(s) {
  s = Math.max(0, Math.floor(s));
  return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
}

/* ---------- 구역 · 장식 · 몬스터 자리 등록 ---------- */
(function () {
  W = Math.max(W, DGX + DG_W + 200);
  var walk = [];
  for (var i = 0; i < 4; i++) {
    walk.push(dgRoom(i));
    if (i < 3) walk.push({ x: DG_CX - 47, y: dgY(i) - 250, w: 94, h: 320 }); /* 철문 지나는 길 */
  }
  walk.push({ x: DG_CX - 47, y: DG_ST - 60, w: 94, h: 200 }); /* 마지막 방 위쪽 계단 (깬 뒤에만 열림) */
  ZONES.push({ id: "dg", x: DGX, y: 0, w: DG_W, h: DG_H, i: 0, sky: 1, walk: walk });
  SZ.dg = { x: DGX + 80, y: 200, w: DG_W - 160, h: DG_H - 240 };
  DG_DECO.forEach(function (d) {
    var k = "df_o_" + d[3];
    if (!(k in IMG)) IMG[k] = lzIm("img/" + k + ".png");
    var x = DGX + d[1],
      y = dgY(d[0]) + d[2];
    trees.push([x, y, k, 0, 6]);
    if (d[4]) solid.push({ x: x - d[4], y: y - d[4] * 0.6, w: d[4] * 2, h: d[4] * 0.6 + 4 });
  });
  IMG.dg_gate = lzIm("img/dg_gate.png");
  IMG.dg_crys = lzIm("img/dg_crys.png");
  for (i = 0; i < 3; i++) trees.push([DG_CX - 32, dgY(i) + 8, "dg_gate", 0, 6]);
  trees.push([DG_CRY.x, DG_CRY.y + 6, "dg_crys", 0, 6]);
  solid.push({ x: DG_CRY.x - 15, y: DG_CRY.y - 8, w: 30, h: 14 });
  /* 큰 보스 그림: 원래 몬스터 그림 이름 그대로, 접두사만 다름 */
  DG_T.forEach(function (T) {
    var a = "lv_" + LVM[T.b].p + "_",
      b = "lv_" + T.p + "_";
    Object.keys(IMG).forEach(function (k) {
      if (k.indexOf(a) === 0) IMG[k.replace(a, b)] = lzIm("img/" + k.replace(a, b) + ".png");
    });
    [LV_KRGB, LV_KDIR].forEach(function (o) {
      Object.keys(o).forEach(function (k) {
        if ((k + "_").indexOf(a) === 0) o[(k + "_").replace(a, b).slice(0, -1)] = o[k];
      });
    });
  });
  ["dga", "dgb", "dgc", "dgx"].forEach(function (t) {
    MT[t] = {
      name: "",
      lv: 1,
      hp: 1,
      xp: 0,
      g: 0,
      dmg: 1,
      sp: 70,
      ad: 9999,
      th: 60,
      r: 18,
      z: "dg",
      nor: 1,
      sync: 1,
    };
  });
  BHB.dgx = [50, 58, 56]; /* 큰 몸 판정 (발까지 닿게) */
  dgSetup(0, 100, 1);
  dgTab = null;
  /* 입구: 광장에서 차원의 유적으로 가는 세로 길 왼쪽 원판 (유저 2026.12.24 "차원의 유적 가는 길에 놔주고", 처음엔 유적 안 10시 반 차원문).
     원판 그림은 tools/build-hub-forks.py DG_PAD. 원판과 길 사이에 몸이 끼지 않게 잇는 칸도 넣음 */
  ZONES[4].disc.push({ x: DG_PAD.x, y: DG_PAD.y, r: 64 });
  ZONES[4].walk.push({ x: DG_PAD.x, y: DG_PAD.y - 48, w: 100, h: 112 });
  PORTALS.push({
    x: DG_PAD.x,
    y: DG_PAD.y,
    l: "파티 던전 들어가기",
    t: "파티 던전",
    lv: "Lv." + DG_T[0].lo + "부터 · 1~5명",
    c: "p",
    dg: 1,
  });
  IMG.dg_candle = lzIm("img/dg_candle.png");
  [-52, 52].forEach(function (dx) {
    trees.push([DG_PAD.x + dx, DG_PAD.y - 44, "dg_candle", 0, 4]);
  });
})();

/* 그 레벨 사냥터 몬스터의 [체력, 골드] (표 사이는 이어서) */
var dgTab;
function dgBal(lv) {
  if (!dgTab)
    dgTab = Object.keys(MOB_BAL)
      .filter(function (t) {
        return MT[t] && !MT[t].boss && !MT[t].nor && SZ[MT[t].z];
      })
      .map(function (t) {
        return [MT[t].lv, MOB_BAL[t][0], MT[t].g];
      })
      .sort(function (a, b) {
        return a[0] - b[0];
      });
  var i = 0;
  while (i < dgTab.length - 2 && dgTab[i + 1][0] < lv) i++;
  var a = dgTab[i],
    b = dgTab[i + 1],
    k = Math.max(0, Math.min(1, (lv - a[0]) / (b[0] - a[0] || 1)));
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}
/* 판이 시작될 때 몬스터 네 종류를 난이도 · 레벨 · 사람 수에 맞춤 (같은 판이면 모든 화면이 같은 값) */
function dgSetup(tr, ml, n) {
  var T = DG_T[tr],
    B = dgBal(ml),
    A = (dgAtk(ml) * T.k) / LV_DMG,
    xp = xpNeed(ml) / ((typeof xpKills === "function" ? xpKills(ml) : 5) * XP_GAIN) / 2,
    hn = 1 + 0.35 * (n - 1);
  ["dga", "dgb", "dgc"].forEach(function (t, i) {
    var q = MT[T.m[i]];
    LVM[t] = JSON.parse(JSON.stringify(LVM[T.m[i]]));
    LVM[t].bn = 0; /* 여럿이 한꺼번에 덤비니 화상도 없음 */
    LVM[t].s.forEach(function (s) {
      s.cd *= 1.5;
      s.su = s.sl = 0;
    });
    Object.assign(MT[t], { name: q.name, lv: ml, sp: Math.max(70, q.sp), th: q.th, r: q.r, b: T.m[i] });
    MT[t].xp = Math.round(xp);
    MT[t].g = Math.round(B[1] / 2);
    MOB_BAL[t] = [Math.round(B[0] * hn), A];
  });
  /* 보스: 같은 특기를 더 크고 넓게 */
  var q = MT[T.b],
    a = "lv_" + LVM[T.b].p + "_",
    L = JSON.parse(
      JSON.stringify(LVM[T.b])
        .split(a)
        .join("lv_" + T.p + "_"),
    );
  L.p = T.p;
  L.bn = (L.bn || 0) / 2;
  L.s.forEach(function (s) {
    ["R", "L", "w", "hr"].forEach(function (k) {
      if (s[k]) s[k] = Math.round(s[k] * (k === "R" ? 1.35 : 1.5));
    });
    s.rmax = Math.round(s.rmax * 1.7);
    s.T *= 1.15;
    s.cd *= 0.8;
    if (s.n) s.n += s.k === "rain" ? 3 : 2;
    if (s.d) s.d = Math.round(s.d * 1.5);
  });
  LVM.dgx = L;
  Object.assign(MT.dgx, {
    name: T.bn,
    lv: ml,
    sp: Math.max(76, q.sp),
    th: Math.round(q.th * 1.75),
    r: 34,
    b: T.b,
  });
  MT.dgx.xp = 0;
  MT.dgx.g = 0;
  MOB_BAL.dgx = [Math.round(B[0] * DGC_N.boss.h * (1 + DGC_N.boss.p * (n - 1))), A * DGC_N.boss.a];
}

/* ---------- 감싸기: 막힘 · 바닥 · 이름 · 특기 색 · 채널 ---------- */
/* 철문 i = i번 방과 다음 방 사이. 그 방을 깨고 다음 방 싸움이 시작되기 전까지만 열림 */
function dgOpened(i) {
  return !!DG.on && DG.s === 0 && DG.r === i + 1;
}
var dgBlocked0 = blocked;
blocked = function (x, y, r) {
  if (x >= DGX && dgIn(x, y) && Math.abs(x - DG_CX) < 60)
    for (var i = 0; i < 3; i++) {
      var y0 = dgY(i);
      if (y - r * 0.4 < y0 + 16 && y + r * 0.4 > y0 - 194 && !dgOpened(i)) return true;
    }
  if (x >= DGX && DG.s !== 2 && y - r * 0.4 < dgY(3) + 16 && dgIn(x, y)) return true;
  return dgBlocked0(x, y, r);
};
var dgGround0 = drawGround;
drawGround = function (cx, cy, vw, vh) {
  if (!dgIn(P.x, P.y) || (typeof DSPEC !== "undefined" && DSPEC.on)) return dgGround0(cx, cy, vw, vh);
  g.fillStyle = "#0a0d1c";
  g.fillRect(cx, cy, vw, vh);
  var im = imgOn(dgIm.bg);
  if (!im.complete || !im.naturalWidth) return;
  var x0 = Math.max(DGX, Math.floor(cx)),
    y0 = Math.max(0, Math.floor(cy)),
    x1 = Math.min(DGX + DG_W, Math.ceil(cx + vw)),
    y1 = Math.min(DG_H, Math.ceil(cy + vh));
  if (x1 > x0 && y1 > y0) g.drawImage(im, x0 - DGX, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
};
var dgLabel0 = hubLabel;
hubLabel = function () {
  if (!DG.on || (typeof DSPEC !== "undefined" && DSPEC.on)) return dgLabel0();
  return "금지된 서고 · " + DG_T[DG.tr].n;
};
var dgRGB0 = lvRGB;
lvRGB = function (m) {
  return dgIs(m) ? dgRGB0({ type: MT[m.type].b }) : dgRGB0(m);
};
var dgPassive0 = mobPassive;
mobPassive = function (t) {
  return MT[t] && MT[t].z === "dg" ? false : dgPassive0(t); /* 던전 몬스터는 먼저 덤빔 */
};
var dgKey0 = netAreaKey;
netAreaKey = function (x, y) {
  return DG.on && dgIn(x, y) ? "d" + DG.id : dgKey0(x, y); /* 판마다 따로 → 다른 파티는 안 보임 */
};

/* ---------- 색 마법진 (둘째 방) ---------- */
var DG_Z = { k: "dg", f: false, sw: [], ci: DG_CI },
  dgHere0 = gmHere,
  dgCol0 = gmColNow;
gmHere = function () {
  if (DG.on) return DG.r === 1 && dgInRoom(P.x, P.y, 1) ? DG_Z : null;
  return dgHere0();
};
/* 넷이 한꺼번에 바뀌고, 빨강 · 파랑은 늘 하나 넘게 있음. 셋에 한 번은 하나가 금색 */
function dgCol(i, s) {
  if (s % 3 === 2 && (s * 7) % 4 === i) return 2;
  return (i + (i > 1 ? 1 : 0) + s) & 1;
}
gmColNow = function (Z, i) {
  if (Z !== DG_Z) return dgCol0(Z, i);
  var t = Date.now() / 1000 / GM.ci.slot,
    s = Math.floor(t);
  return { c: dgCol(i, s), f: t - s, n: dgCol(i, s + 1) };
};

/* ---------- 피해: 보호막 ---------- */
/* 둘째 방: 마법진 밖 ×0.35 · 내 색이 아닌 진 ×0.6 · 내 색 ×1.35 · 금색 ×1.5 (뒤의 둘은 gimmick.js atkMul이 이미 곱함) */
function dgDmg(m, dmg) {
  if (m.type === "dgx") {
    if (DG.sh) {
      if (!dgDmg.t || performance.now() - dgDmg.t > 700) {
        dgDmg.t = performance.now();
        fx.push({ x: m.x, y: m.y - m.th, t: 0.9, s: "보호막! 졸개부터", c: "#a9d2ff" });
      }
      return 0;
    }
    return dgHost() ? dgCap(m, dmg) : dmg;
  }
  if (DG.r !== 1) return dmg;
  if (gmBuf.t <= 0) return Math.max(1, Math.round(dmg * 0.35));
  return gmMul(gmBuf.c) < 1 ? Math.max(1, Math.round((dmg * 0.6) / GM.ci.diff)) : dmg;
}
/* 큰 한 방에 보호막 단계를 건너뛰지 않게 그 체력에서 멈춤 */
function dgCap(m, dmg) {
  var to = DG.ph === 0 ? 0.7 : DG.ph === 1 ? 0.35 : 0;
  return to ? Math.max(0, Math.min(dmg, Math.ceil(m.hp - m.max * to))) : dmg;
}
var dgHit0 = hitMob;
hitMob = function (m, dmg, kb) {
  if (DG.on && !m.pvp && !m.dead && dgIs(m)) {
    dmg = dgDmg(m, dmg);
    if (dmg <= 0) return;
    if (m.type === "dgx") kb = 0;
  }
  return dgHit0(m, dmg, kb);
};
var dgNHit0 = NETH.hit;
NETH.hit = function (f, n, d) {
  var m = DG.on && netById(d.n);
  if (m && m.type === "dgx") {
    if (DG.sh) return;
    d.dmg = dgCap(m, d.dmg | 0);
    if (d.dmg <= 0) return;
  }
  return dgNHit0(f, n, d);
};
var dgDie0 = mobDie;
mobDie = function (m, ext) {
  dgDie0(m, ext);
  if (DG.on && m.type === "dgx") DG.bk = 1;
};

/* ---------- 수정 노리기 (셋째 방) ---------- */
var dgTg0 = netTarget;
netTarget = function (m, pin, d) {
  if (DG.on && DG.r === 2 && DG.s === 1 && dgIs(m))
    return DG_TG; /* 맞거나 도발되면 8초 동안은 때린 사람을 쫓음 (core.js pv) */
  return dgTg0(m, pin, d);
};
var dgNHurt0 = netHurt;
netHurt = function (tg, dmg, slow, src, bn, stun) {
  if (tg === DG_TG) return dgCrys(0.4);
  return dgNHurt0(tg, dmg, slow, src, bn, stun);
};
var dgFire0 = lvFire;
lvFire = function (m, S, host) {
  if (host && DG.on && DG.r === 2 && DG.s === 1 && dgIs(m) && !(m.prov > 0)) dgCrys(1);
  return dgFire0(m, S, host);
};
function dgNear(job, r) {
  return dgPeople().some(function (p) {
    return !p.dead && p.job === job && Math.hypot(p.x - DG_CRY.x, p.y - DG_CRY.y) < r;
  });
}
function dgCrys(n) {
  if (DG.s !== 1 || DG.r !== 2) return;
  DG.c = Math.max(0, DG.c - n * (dgNear("grd", 200) ? 0.5 : 1));
}

/* ---------- 들어가기 · 나오기 ---------- */
function dgPeople() {
  var now = performance.now(),
    L = [{ id: MY_ID, x: P.x, y: P.y, dead: P.dead, job: P.job }];
  Object.keys(others).forEach(function (id) {
    var o = others[id];
    if (now - o.last < 8000 && dgIn(o.x, o.y)) L.push(o);
  });
  return L;
}
function dgWipe(pf) {
  mobs = mobs.filter(function (m) {
    if (!dgIs(m)) return true;
    if (pf && !m.dead) pfx("poof", m.x, m.y + 14, { sc: 0.75, sp: 1.3 });
    return false;
  });
}
function dgEnter(R) {
  if (DG.on) return;
  DG = {
    on: 1,
    id: R.id,
    tr: R.tr,
    ml: R.ml,
    n: R.n,
    r: 0,
    s: 0,
    w: 0,
    t: 5,
    c: 100,
    l: DG_LIFE,
    ph: 0,
    sh: 0,
    q: 0,
    bk: 0,
    t0: performance.now(),
    fin: 0,
    pr: -1,
    ps: -1,
    dd: {},
    got: 0,
  };
  DG_GA = [0, 0, 0];
  dgSetup(R.tr, R.ml, R.n);
  dgWipe();
  loot = loot.filter(function (l) {
    return !dgIn(l.x, l.y);
  });
  var k = Math.max(0, (R.ids || []).indexOf(MY_ID)),
    s = dgSpot(0, [2, 1, 3, 0, 4][k % 5]);
  if (P.dead) {
    P.dead = false;
    $("dead").style.display = "none";
  }
  P.x = s[0];
  P.y = s[1];
  P.hp = P.max;
  P.mp = P.mm;
  P.slow = P.stun = P.burn = 0;
  P.sit = null;
  shots = [];
  ["dga", "dgb", "dgc", "dgx"].forEach(plMob);
  dgShow(false);
  toggleParty(false);
  $("stage").classList.add("dgon");
  $("bossintro").classList.remove("on"); /* 들어오기 직전에 뜨던 보스 이름이 나갈 때 다시 나오지 않게 */
  setDisp(dgHud, "flex");
  try {
    localStorage.setItem(DG_LS, JSON.stringify({ R: R, t: Date.now() }));
  } catch (e) {}
  /* 들어갈 때 오늘 횟수 1번. 끊겨서 같은 판에 다시 들어온 것은 안 셈 */
  if (!P.dg || P.dg.r !== R.id) {
    P.dg = { d: dqDay(), n: DG_DAY - dgLeft() + 1, b: (P.dg && P.dg.b) || [0, 0, 0], r: R.id };
    saveNow(true);
  }
}
/* 판 끝내기. 던전 안이면 입구 앞 길로 내보냄 */
function dgLeave(msg, c) {
  if (!DG.on) return;
  DG = { on: 0 };
  dgWipe();
  shots = [];
  $("stage").classList.remove("dgon");
  setDisp(dgHud, "none");
  setDisp(dgBigEl, "none");
  setDisp(dgRw, "none");
  if (P.dead) {
    P.dead = false;
    P.hp = P.max;
    P.mp = P.mm;
    $("dead").style.display = "none";
  }
  if (dgIn(P.x, P.y)) {
    P.x = DG_OUT[0];
    P.y = DG_OUT[1];
  }
  if (msg) fx.push({ x: P.x, y: P.y - 40, t: 2.4, s: msg, c: c || "#ffe28a" });
}
/* 새로고침하거나 끊긴 사람이 다시 들어갈 수 있는 판 (파티원이 아직 안에 있을 때) */
function dgBack() {
  try {
    var o = JSON.parse(localStorage.getItem(DG_LS) || "null");
    if (!o || !o.R || !DG_T[o.R.tr] || Date.now() - o.t > DG_MAX * 1000) return null;
    return Object.keys(NET.players).some(function (id) {
      return id !== MY_ID && NET.players[id].z === "d" + o.R.id;
    })
      ? o.R
      : null;
  } catch (e) {
    return null;
  }
}

/* ---------- 죽음 · 부활 ---------- */
var dgDead0 = die;
die = function () {
  dgDead0.apply(this, arguments);
  if (!DG.on || !P.dead) return;
  P.dt = 8;
  DG.ok = DG.l > 0 || DG.s === 2; /* 남은 목숨이 있으면 부활 */
};
var dgRes0 = respawn;
respawn = function () {
  if (!DG.on) return dgRes0();
  if (!P.dead || P.dt > 0 || !DG.ok) return;
  dgRise(1);
};
function dgRise(full) {
  var s = dgSpot(DG.r, (Math.random() * 5) | 0);
  P.dead = false;
  P.dt = 0;
  P.nd = 0;
  P.hp = Math.round(P.max * (full ? 1 : 0.6));
  P.mp = P.mm;
  if (full) {
    P.x = s[0];
    P.y = s[1];
  }
  $("dead").style.display = "none";
  pfx("lvup", P.x, P.y + 12, { follow: 1 });
}
/* 죽음 창 아래 글 (core.js hud) */
function dgDeadTxt(r) {
  if (!DG.on) return "";
  if (DG.s === 3) return "목숨을 다 썼어요. 잠시 뒤 밖으로 나가요";
  if (!DG.ok) return "남은 목숨이 없어요. 파티원이 이 방을 깨면 일어나요";
  return r > 0 ? r + "초 후 이 방에서 부활할 수 있어요" : "부활 버튼을 누르면 이 방에서 일어나요";
}

/* ---------- 진행 (호스트) ---------- */
function dgSpawn(t, x, y) {
  var n = mobs.length,
    R = dgRoom(DG.r);
  spawn(t);
  var m = mobs[n];
  if (!m) return null;
  for (var k = 0; k < 40 && x === undefined; k++) {
    var x1 = R.x + 50 + Math.random() * (R.w - 100),
      y1 = R.y + 40 + Math.random() * (R.h - 80);
    if (
      !mobBlocked(x1, y1, m.r + 4) &&
      dgPeople().every(function (p) {
        return p.dead || Math.hypot(p.x - x1, p.y - y1) > 190 - k * 2;
      })
    ) {
      x = x1;
      y = y1;
    }
  }
  m.x = x === undefined ? DG_CX : x;
  m.y = y === undefined ? R.y + 80 : y;
  dgFit(m);
  m.hp = m.max;
  spBorn(m, 1); /* 빨간 동그라미 1초 뒤 나옴 (spawn.js) */
  return m;
}
/* 처음 본 던전 몬스터를 그 방에 맞춤: 활동 범위 · 체력 · 공격력 (남이 만든 것도 내 화면에서 같은 값이 되게) */
function dgFit(m) {
  var i = 0;
  while (i < 3 && !dgInRoom(m.x, m.y, i)) i++;
  var C = m.type === "dgx" ? { h: 1, a: 1 } : [DGC_N.w0, DGC_N.w1, DGC_N.w2, DGC_N.add][i];
  m.dgz = 1;
  m.z = dgRoom(i);
  m.max = Math.round(m.max * C.h);
  m.dmg = Math.round(m.dmg * C.a);
  pfx("poof", m.x, m.y + 14, { sc: m.type === "dgx" ? 1.6 : 0.7, sp: 1.3 });
}
function dgPack(C, n) {
  n = n || C.n + C.p * (DG.n - 1);
  for (var i = 0; i < n; i++) dgSpawn(["dga", "dgb", "dgc"][(i + DG.w) % 3]);
}
function dgStart() {
  DG.s = 1;
  DG.w = 1;
  DG.t = 0;
  DG.q = 0;
  if (DG.r === 0) dgPack(DGC_N.w0);
  else if (DG.r === 1) dgPack(DGC_N.w1);
  else if (DG.r === 2) {
    DG.t = 60;
    DG.c = 100;
    DG.q = 1;
  } else dgBossUp(1);
}
function dgBossUp(k) {
  var m = dgSpawn("dgx", DG_CX, dgY(3) + 170);
  if (m) m.hp = Math.round(m.max * k);
}
function dgClear() {
  dgWipe(1);
  if (DG.r === 3) {
    DG.fin = dgEl();
    DG.s = 2;
    DG.t = 90;
    return;
  }
  DG.r++;
  DG.s = 0;
  DG.t = 15;
  DG.w = 0;
}
function dgFail() {
  dgWipe(1);
  DG.fin = dgEl();
  DG.s = 3;
  DG.t = 5;
}
function dgHostTick(dt) {
  var L = dgPeople(),
    up = 0,
    inn = 0;
  /* 쓰러진 사람을 세어 목숨을 줄임 */
  L.forEach(function (p) {
    if (p.dead && !DG.dd[p.id] && DG.s < 2 && DG.l > 0) DG.l--;
    DG.dd[p.id] = p.dead;
    if (p.dead) return;
    up++;
    if (dgInRoom(p.x, p.y, DG.r)) inn++;
  });
  if (DG.s >= 2) return;
  if (dgEl() > DG_MAX) return dgFail();
  if (!up && DG.l <= 0) return dgFail(); /* 모두 쓰러지고 목숨도 없음 */
  if (DG.s === 0) {
    if (DG.r && !inn) return; /* 아무도 다음 방에 안 들어감 */
    if (DG.r && inn >= up) DG.t = Math.min(DG.t, 1.2);
    DG.t -= dt;
    if (DG.t <= 0) dgStart();
    return;
  }
  var A = dgMobs();
  if (DG.r < 2) {
    if (A.length) DG.t = 0;
    else if ((DG.t += dt) > 1.6) {
      DG.t = 0;
      if (DG.w >= 3) return dgClear();
      DG.w++;
      dgPack(DG.r ? DGC_N.w1 : DGC_N.w0);
    }
  } else if (DG.r === 2) {
    var C = DGC_N.w2;
    DG.t -= dt;
    DG.q -= dt;
    if (dgNear("hea", 200)) DG.c = Math.min(100, DG.c + 1.2 * dt);
    if (DG.q <= 0) {
      DG.q = C.every;
      if (A.length < C.cap + 3 * (DG.n - 1)) dgPack(C);
    }
    if (DG.c <= 0) {
      /* 수정이 깨짐: 목숨 하나를 잃고 처음부터 */
      if (DG.l <= 0) return dgFail();
      DG.l--;
      dgWipe(1);
      DG.t = 60;
      DG.c = 100;
      DG.q = 3;
      DG.w++;
    } else if (DG.t <= 0) dgClear();
  } else {
    var b = A.filter(function (m) {
      return m.type === "dgx";
    })[0];
    if (!b) {
      if (DG.bk) return dgClear();
      return dgBossUp([1, 0.7, 0.35][DG.ph]); /* 호스트가 바뀌는 틈에 보스를 못 받았을 때 */
    }
    if (DG.sh) {
      if (A.length < 2) DG.sh = 0;
    } else if (DG.ph < 2 && b.hp <= b.max * (DG.ph ? 0.35 : 0.7) + 1) {
      DG.ph++;
      DG.sh = 1;
      dgPack(DGC_N.add);
    }
  }
}

/* ---------- 진행 나누기 (묶음 t의 dg 칸) ---------- */
var dgSend0 = NET.send;
NET.send = function (ev, d) {
  if (ev === "t" && DG.on && dgHost())
    d.dg = [
      DG.id,
      DG.r,
      DG.s,
      DG.w,
      Math.round(DG.t * 10),
      Math.round(DG.c * 10),
      DG.l,
      Math.round(dgEl() * 10),
      DG.ph,
      DG.sh,
      Math.round(DG.q * 10),
    ];
  return dgSend0(ev, d);
};
var dgT0 = NETH.t;
NETH.t = function (f, n, d) {
  dgT0(f, n, d);
  var a = d.dg;
  if (!DG.on || !Array.isArray(a) || a[0] !== DG.id || netHostOf("dg") !== f) return;
  DG.r = Math.max(0, Math.min(3, a[1] | 0));
  DG.s = Math.max(0, Math.min(3, a[2] | 0));
  DG.w = a[3] | 0;
  DG.t = (+a[4] || 0) / 10;
  DG.c = (+a[5] || 0) / 10;
  DG.l = a[6] | 0;
  var el = (+a[7] || 0) / 10;
  if (Math.abs(dgEl() - el) > 1.5) DG.t0 = performance.now() - el * 1000;
  DG.fin = DG.s >= 2 ? el : 0;
  DG.ph = a[8] | 0;
  DG.sh = a[9] | 0;
  DG.q = (+a[10] || 0) / 10;
};

/* ---------- 매 프레임 (모든 화면) ---------- */
function dgTick(dt) {
  if (!started) return;
  var inz = dgIn(P.x, P.y);
  if (!DG.on) {
    if (inz) {
      P.x = DG_OUT[0];
      P.y = DG_OUT[1];
    }
    return;
  }
  if (!inz) return dgLeave("던전에서 나왔어요"); /* 순간이동 · 결투 */
  mobs.forEach(function (m) {
    if (!m.dgz && dgIs(m)) dgFit(m);
  });
  if (dgHost()) dgHostTick(dt);
  else {
    if (DG.t > 0 && (DG.r === 2 || DG.s !== 1)) DG.t -= dt;
    /* 방장이 나가 내가 이어받을 때, 이미 센 사람의 목숨을 또 깎지 않게 누가 쓰러져 있는지 적어 둠 */
    dgPeople().forEach(function (p) {
      DG.dd[p.id] = p.dead;
    });
  }
  if (DG.r !== DG.pr || DG.s !== DG.ps) dgChange();
  for (var i = 0; i < 3; i++) DG_GA[i] = Math.max(0, Math.min(1, DG_GA[i] + (dgOpened(i) ? dt : -dt * 3)));
  if (
    DG.s === 1 &&
    !P.dead &&
    !P.asc &&
    !dgInRoom(P.x, P.y, DG.r) &&
    !(Math.abs(P.y - dgY(DG.r) - 312) < 296)
  ) {
    var s = dgSpot(DG.r, (Math.random() * 5) | 0);
    P.x = s[0];
    P.y = s[1];
  }
  if (DG.s === 2) {
    if (dgHost()) DG.t -= dt;
    if (!DG.got && !P.dead && Math.hypot(P.x - DG_CHEST.x, P.y - DG_CHEST.y) < 58) dgReward();
    if (!P.dead && P.y < DG_ST) {
      if (DG.got) return dgLeave("던전에서 나왔어요");
      P.y = DG_ST + 14;
      if (performance.now() - DG_STT > 1500) {
        DG_STT = performance.now();
        fx.push({ x: P.x, y: P.y - 34, t: 1.4, s: "상자를 먼저 여세요", c: "#ffe9a8" });
      }
    }
    if (DG.t <= 0) return dgLeave("던전에서 나왔어요");
  } else if (DG.s === 3) {
    if (dgHost()) DG.t -= dt;
    if (DG.t <= 0) return dgLeave("던전 실패… 다시 도전해 보세요", "#ff9a8a");
  }
  dgHudTick();
}
/* 방이 바뀌거나 싸움이 시작 · 끝났을 때 (화면마다 한 번) */
function dgChange() {
  var r = DG.r,
    s = DG.s,
    first = DG.pr < 0;
  DG.pr = r;
  DG.ps = s;
  if (s === 0 && r > 0 && !first) {
    dgBig("문이 열렸어요", "위쪽 철문으로 들어가세요");
    if (P.dead) dgRise(0);
    else P.hp = Math.min(P.max, P.hp + Math.round(P.max * 0.4));
    shk = Math.max(shk, 4);
  } else if (s === 0 && r === 0) dgBig("금지된 서고", DG_T[DG.tr].n + " · 몬스터 Lv." + DG.ml);
  else if (s === 1) {
    dgBig(r === 3 ? DG_T[DG.tr].bn : DG_R[r].t, DG_R[r].d);
    if (r === 1) {
      var mine = GM_PHY[atkJob() || "war"] ? "붉은" : "푸른";
      ptMsg("내 직업은 " + mine + " 마법진이에요 (금색은 누구나)", "#ffe28a");
    }
  } else if (s === 2) {
    dgBig("봉인 성공! " + dgClock(dgEl()), "가운데 상자를 열어 보상을 받으세요");
    if (P.dead) dgRise(0);
    shk = Math.max(shk, 8);
  } else if (s === 3) dgBig("실패", dgEl() > DG_MAX ? "20분이 지났어요" : "목숨을 다 썼어요");
}
(function () {
  var u = update;
  update = function (dt) {
    u(dt);
    dgTick(dt);
  };
})();
/* 위쪽 보스 체력 줄 (core.js) */
function dgBoss() {
  if (!DG.on || DG.r !== 3) return null;
  for (var i = 0; i < mobs.length; i++) if (mobs[i].type === "dgx" && !mobs[i].dead) return mobs[i];
  return null;
}

/* ---------- 그림 ---------- */
(function () {
  var e0 = drawExtras,
    t0 = drawSDTop;
  drawExtras = function () {
    e0.apply(this, arguments);
    if (DG.on) dgDrawLow();
  };
  drawSDTop = function () {
    t0.apply(this, arguments);
    if (DG.on) dgDrawTop();
  };
})();
function dgDrawLow() {
  var im = imgOn(dgIm.bar);
  if (im.complete && im.naturalWidth)
    for (var i = 0; i < 3; i++) {
      var y = dgY(i) + 14 - 209;
      if (Math.abs(y + 100 - CCY) < 560) {
        /* 창살: 열리면 위로 올라가 아치 안으로 사라짐 */
        g.save();
        g.beginPath();
        g.rect(DG_CX - 48, y + 60, 96, 140);
        g.clip();
        g.drawImage(im, DG_CX - 160, Math.round(y - DG_GA[i] * 136));
        g.restore();
      }
      /* 싸우는 동안 들어온 길(방 아래쪽)도 낮은 창살로 막힘 */
      if (DG.s === 1 && DG.r === i + 1 && Math.abs(dgY(i) - 190 - CCY) < 520)
        g.drawImage(im, 110, 150, 100, 50, DG_CX - 50, dgY(i) - 214, 100, 50);
    }
  if (DG.r === 2 && DG.s === 1) glow(DG_CRY.x, DG_CRY.y - 60, 90, "150,190,255", 0.2 + 0.2 * (DG.c / 100));
  if (DG.s === 2) {
    /* 나가는 계단: 은은한 빛 + 글자 */
    glow(DG_CX, dgY(3) - 50, 100, "150,190,255", DG.got ? 0.34 : 0.16);
    if (DG.got) {
      g.textAlign = "center";
      g.font = "12px DungGeunMo, sans-serif";
      g.fillStyle = "rgba(0,0,0,.6)";
      g.fillText("나가기", DG_CX + 1, dgY(3) - 17);
      g.fillStyle = "#e6efff";
      g.fillText("나가기", DG_CX, dgY(3) - 18);
    }
    im = imgOn(DG.got ? dgIm.op : dgIm.ch);
    if (im.complete && im.naturalWidth) {
      var w = 92,
        h = (im.height * w) / im.width;
      if (!DG.got) glow(DG_CHEST.x, DG_CHEST.y - 30, 90, "255,220,130", 0.3);
      g.fillStyle = "rgba(0,0,0,.25)";
      g.beginPath();
      g.ellipse(DG_CHEST.x, DG_CHEST.y + 2, 42, 12, 0, 0, 6.28);
      g.fill();
      g.drawImage(im, DG_CHEST.x - w / 2, DG_CHEST.y + 8 - h, w, h);
    }
  }
}
function dgDrawTop() {
  if (DG.r === 2 && DG.s === 1) {
    var x = DG_CRY.x,
      y = DG_CRY.y - 156;
    R("rgba(0,0,0,.6)", x - 42, y, 84, 8);
    R(DG.c > 35 ? "#7fb8ff" : "#ff8a6a", x - 40, y + 2, 80 * (DG.c / 100), 4);
  }
  var b = DG.sh && dgBoss();
  if (b) {
    var p = 0.5 + 0.5 * Math.sin(performance.now() / 260);
    g.save();
    g.beginPath();
    g.ellipse(b.x, b.y + 12 - b.th * 0.5, b.th * 0.62, b.th * 0.66, 0, 0, 6.28);
    g.fillStyle = "rgba(130,180,255," + (0.12 + 0.06 * p) + ")";
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = "rgba(190,220,255," + (0.45 + 0.25 * p) + ")";
    g.stroke();
    g.restore();
  }
}

/* ---------- 화면 위 진행 표시 ---------- */
function dgEl2(id, html) {
  var e = document.createElement("div");
  e.id = id;
  e.innerHTML = html;
  $("shop").parentNode.appendChild(e);
  return e;
}
var dgHud = dgEl2(
    "dghud",
    '<b id="dgrn"></b><span id="dgst"></span><span id="dglf"></span><span id="dgtm"></span><button id="dgquit">나가기</button>',
  ),
  dgBigEl = dgEl2("dgbig", '<b id="dgb1"></b><small id="dgb2"></small>'),
  dgAskEl = dgEl2(
    "dgask",
    '<div id="dgatx"></div><div class="pinvb"><button id="dgaok">수락</button><button id="dgano">거절</button></div><div class="pinvbar"><i id="dgat"></i></div>',
  ),
  dgWin = dgEl2(
    "dgw",
    '<button id="dgx" class="wx" aria-label="닫기">×</button><h2><span>금지된 서고</span></h2><div id="dgb"></div>',
  ),
  dgRw = dgEl2(
    "dgrw",
    '<button id="dgrx" class="wx" aria-label="닫기">×</button><h2><span>던전 보상</span></h2><div id="dgrb"></div>',
  ),
  dgHT = 0,
  dgBigT = 0;
function dgBig(a, b) {
  setT("dgb1", a);
  setT("dgb2", b || "");
  dgBigEl.classList.remove("on");
  setDisp(dgBigEl, "block");
  void dgBigEl.offsetWidth;
  dgBigEl.classList.add("on");
  clearTimeout(dgBigT);
  dgBigT = setTimeout(function () {
    setDisp(dgBigEl, "none");
  }, 3400);
}
function dgHudTick() {
  var now = performance.now();
  if (now - dgHT < 200) return;
  dgHT = now;
  var n = dgMobs().length,
    s = "";
  if (DG.s === 0)
    s =
      DG.r === 0
        ? Math.max(1, Math.ceil(DG.t)) + "초 뒤 시작"
        : "위쪽 철문으로" + (DG.t < 14.5 ? " · " + Math.max(1, Math.ceil(DG.t)) + "초" : "");
  else if (DG.s === 1)
    s =
      DG.r < 2
        ? DG.w + "/3번째 · 남은 몬스터 " + n
        : DG.r === 2
          ? "남은 시간 " + Math.max(0, Math.ceil(DG.t)) + "초 · 수정 " + Math.ceil(DG.c) + "%"
          : DG.sh
            ? "보호막! 졸개 " + Math.max(0, n - 1) + "마리"
            : "보스를 잡으세요";
  else
    s =
      DG.s === 2
        ? (DG.got ? "위쪽 계단으로 나가세요 · " : "상자를 여세요 · ") + Math.max(0, Math.ceil(DG.t)) + "초"
        : "실패";
  setT("dgrn", DG.r + 1 + "/4 " + DG_R[DG.r].n);
  setT("dgst", s);
  setT("dglf", "♥ " + DG.l);
  setT("dgtm", dgClock(dgEl()));
}
$("dgquit").addEventListener("click", function () {
  this.blur();
  if (DG.s === 2 && DG.got) return dgLeave("던전에서 나왔어요");
  askYes(
    DG.s === 2 ? "아직 상자를 안 열었어요. 나갈까요?" : "던전에서 나갈까요? 이번 판 보상은 못 받아요.",
    "나가기",
    "계속하기",
  ).then(function (ok) {
    if (ok) dgLeave("던전에서 나왔어요");
  });
});

/* ---------- 던전 창 (유적 가는 길 옆 원판 · 파티 창 버튼) ---------- */
/* 오늘 더 들어갈 수 있는 횟수 (한국 시각 자정에 다시 참) */
function dgLeft() {
  return P.dg && P.dg.d === dqDay() ? Math.max(0, DG_DAY - (P.dg.n | 0)) : DG_DAY;
}
function dgShow(on) {
  setDisp(dgWin, on ? "block" : "none");
  if (on) {
    dgRender();
    clearInterval(dgShow.iv);
    dgShow.iv = setInterval(function () {
      if (dgWin.style.display !== "block") return clearInterval(dgShow.iv);
      dgRender();
    }, 500);
  }
}
var DG_GN = ["S", "A", "B", "C"];
function dgGrade(sec) {
  for (var i = 0; i < 3; i++) if (sec <= DG_GR[i]) return i;
  return 3;
}
function dgRender() {
  var lead = PARTY.members.length < 2 || PARTY.leader === MY_ID,
    bk = dgBack(),
    left = dgLeft(),
    h = '<p class="dgp">방 네 개를 차례로 깨고 보스를 잡아 책을 다시 봉인하세요. 1~5명 · 약 10분</p>';
  if (DG_ASK) {
    h += '<div class="dgm">';
    DG_ASK.to.forEach(function (id) {
      var a = DG_ASK.re[id];
      h +=
        "<p><b>" +
        ptEsc(ptName(id)) +
        "</b> <span>" +
        (!a ? "기다리는 중…" : a.ok ? "수락" : ptEsc(DG_WHY[a.why] || "거절")) +
        "</span></p>";
    });
    h +=
      '</div><p class="mt">' +
      Math.max(0, Math.ceil((DG_ASK.end - performance.now()) / 1000)) +
      '초 안에 대답한 파티원과 들어가요</p><button class="dgbk" data-c="1">취소</button>';
    return setH("dgb", h);
  }
  if (bk) h += '<button class="dgbk" data-b="1">하던 던전에 다시 들어가기 (' + DG_T[bk.tr].n + ")</button>";
  DG_T.forEach(function (T, i) {
    var ok = P.lv >= T.lo,
      b = P.dg && P.dg.b && P.dg.b[i];
    h +=
      '<button class="dgt d' +
      i +
      '" data-t="' +
      i +
      '"' +
      (ok && lead && left ? "" : " disabled") +
      "><b>" +
      T.n +
      "</b><span>Lv." +
      T.lo +
      (T.hi < 9999 ? "~" + T.hi : "부터") +
      " · 보스 " +
      T.bn +
      "</span><small>" +
      (ok
        ? b
          ? "내 기록 " + DG_GN[dgGrade(b)] + " · " + dgClock(b)
          : "아직 기록 없음"
        : "Lv." + T.lo + "부터 갈 수 있어요") +
      "</small></button>";
  });
  h +=
    '<p class="mt">' +
    (left
      ? "오늘 " + left + "/" + DG_DAY + "번 남음 (들어갈 때 1번 줄어요)"
      : "오늘 던전은 " + DG_DAY + "번 다 갔어요. 내일 다시 갈 수 있어요") +
    "<br>빨리 깰수록 보상이 좋아져요 (" +
    dgClock(DG_GR[0]) +
    " 안이면 S)<br>" +
    (lead
      ? PARTY.members.length > 1
        ? "난이도를 누르면 파티원 " + (PARTY.members.length - 1) + "명에게 물어봐요"
        : "혼자서도 갈 수 있고, 파티를 맺으면 함께 들어가요"
      : "파티장(" + ptEsc(ptName(PARTY.leader)) + ")이 난이도를 고르면 물어봐요") +
    "</p>";
  setH("dgb", h);
}
$("dgx").addEventListener("click", function () {
  dgShow(false);
});
$("dgrx").addEventListener("click", function () {
  setDisp(dgRw, "none");
});
$("dgb").addEventListener("click", function (e) {
  var b = e.target.closest("button");
  if (!b || b.disabled) return;
  if (b.dataset.c) {
    dgAskEnd(true);
    dgRender();
  } else if (b.dataset.b) {
    var R = dgBack();
    if (R && dgCan(R.tr, R.id)) dgEnter(R);
  } else dgBegin(+b.dataset.t);
});
/* 지금 들어갈 수 있나 (안 되면 까닭) */
var DG_WHY = {
  lv: "레벨이 모자라요",
  bz: "결투 중이에요",
  dd: "쓰러져 있어요",
  in: "다른 던전에 있어요",
  no: "거절했어요",
  day: "오늘 " + DG_DAY + "번을 다 갔어요",
};
/* id = 다시 들어가려는 판 (이미 센 판이면 횟수가 없어도 됨) */
function dgNo(tr, id) {
  if (P.lv < DG_T[tr].lo) return "lv";
  if (typeof duelOn === "function" && duelOn()) return "bz";
  if (P.dead) return "dd";
  if (DG.on) return "in";
  if (!dgLeft() && !(id && P.dg.r === id)) return "day";
  return "";
}
function dgCan(tr, id) {
  var w = dgNo(tr, id);
  if (w)
    ptMsg(
      w === "lv"
        ? "Lv." + DG_T[tr].lo + "부터 갈 수 있어요"
        : w === "day"
          ? "오늘 던전은 " + DG_DAY + "번 다 갔어요"
          : "지금은 " + DG_WHY[w],
      "#ff9a8a",
    );
  return !w;
}
/* 몬스터 레벨 = 들어가는 사람들 평균 (난이도 범위 안) */
function dgRun(tr, ids) {
  var s = 0;
  ids.forEach(function (id) {
    s += id === MY_ID ? P.lv : (NET.players[id] && NET.players[id].lv) || P.lv;
  });
  return {
    id: Math.random().toString(36).slice(2, 8),
    tr: tr,
    ml: Math.max(DG_T[tr].lo, Math.min(DG_T[tr].hi, LV_MAX, Math.round(s / ids.length))),
    n: ids.length,
    ids: ids,
  };
}
function dgBegin(tr) {
  if (DG_ASK || !DG_T[tr] || !dgCan(tr)) return;
  var to = PARTY.members.filter(function (id) {
    return id !== MY_ID && NET.players[id];
  });
  if (PARTY.members.length > 1 && PARTY.leader !== MY_ID)
    return ptMsg("파티장만 시작할 수 있어요", "#ff9a8a");
  if (!to.length || !NET.online) return dgEnter(dgRun(tr, [MY_ID]));
  DG_ASK = {
    id: Math.random().toString(36).slice(2, 8),
    tr: tr,
    to: to,
    re: {},
    end: performance.now() + 20000,
  };
  NET.send("dg", { k: "ask", to: to, id: DG_ASK.id, tr: tr });
  DG_ASK.iv = setInterval(dgAskTick, 300);
  dgRender();
}
function dgAskEnd(cancel) {
  if (!DG_ASK) return;
  clearInterval(DG_ASK.iv);
  if (cancel) NET.send("dg", { k: "off", to: DG_ASK.to, id: DG_ASK.id });
  DG_ASK = null;
}
function dgAskTick() {
  var A = DG_ASK;
  if (!A) return;
  var left = A.to.filter(function (id) {
    return !A.re[id];
  }).length;
  if (left && performance.now() < A.end) return;
  var ids = [MY_ID].concat(
    A.to.filter(function (id) {
      return A.re[id] && A.re[id].ok;
    }),
  );
  dgAskEnd(false);
  if (!dgCan(A.tr)) return dgRender();
  if (ids.length > 1) {
    var R = dgRun(A.tr, ids);
    NET.send("dg", { k: "go", to: ids, id: A.id, R: R });
    return dgEnter(R);
  }
  dgRender();
  askYes("수락한 파티원이 없어요. 혼자 들어갈까요?", "혼자 가기", "그만두기").then(function (ok) {
    if (ok && dgCan(A.tr)) dgEnter(dgRun(A.tr, [MY_ID]));
  });
}
NETH.dg = function (f, n, d) {
  if (d.k === "re") {
    if (d.to === MY_ID && DG_ASK && DG_ASK.id === d.id && DG_ASK.to.indexOf(f) >= 0)
      DG_ASK.re[f] = { ok: !!d.ok, why: String(d.why || "no") };
    return;
  }
  if (!Array.isArray(d.to) || d.to.indexOf(MY_ID) < 0 || !inMyParty(f)) return;
  if (d.k === "ask") {
    if (!DG_T[d.tr]) return;
    var w = dgNo(d.tr);
    if (w) {
      if (w === "lv") ptMsg("파티 던전(" + DG_T[d.tr].n + ")은 Lv." + DG_T[d.tr].lo + "부터예요", "#ff9a8a");
      if (w === "day") ptMsg("파티가 던전에 가지만, 오늘 " + DG_DAY + "번을 다 갔어요", "#ff9a8a");
      return NET.send("dg", { k: "re", to: f, id: d.id, ok: 0, why: w });
    }
    DG_INV = { f: f, id: d.id, end: performance.now() + 19000 };
    setH("dgatx", "<b>" + ptEsc(n) + "</b>님이 파티 던전<br>금지된 서고(" + DG_T[d.tr].n + ")에 가자고 해요");
    setDisp(dgAskEl, "block");
    clearInterval(dgAnswer.iv);
    dgAnswer.iv = setInterval(function () {
      var k = DG_INV ? (DG_INV.end - performance.now()) / 19000 : 0;
      $("dgat").style.width = Math.max(0, k * 100) + "%";
      if (k <= 0) dgAnswer(0);
    }, 500);
  } else if (d.k === "off") {
    if (DG_INV && DG_INV.id === d.id) dgAnswer(-1);
  } else if (d.k === "go") {
    var R = d.R;
    if (dgAnswer.ok !== d.id || !R || !DG_T[R.tr] || !/^[a-z0-9]{1,6}$/.test(R.id)) return;
    dgAnswer.ok = "";
    if (dgNo(R.tr)) return;
    dgEnter({
      id: R.id,
      tr: R.tr | 0,
      ml: Math.max(1, Math.min(LV_MAX, R.ml | 0)),
      n: Math.max(1, Math.min(PARTY_MAX, R.n | 0)),
      ids: Array.isArray(R.ids) ? R.ids : [],
    });
  }
};
/* 1 수락 · 0 거절 · -1 파티장이 그만둠 */
function dgAnswer(v) {
  clearInterval(dgAnswer.iv);
  setDisp(dgAskEl, "none");
  var I = DG_INV;
  DG_INV = null;
  if (!I || v < 0) return;
  dgAnswer.ok = v ? I.id : "";
  NET.send("dg", { k: "re", to: I.f, id: I.id, ok: v ? 1 : 0, why: "no" });
  if (v) ptMsg("곧 던전에 들어가요");
}
$("dgaok").addEventListener("click", function () {
  dgAnswer(1);
});
$("dgano").addEventListener("click", function () {
  dgAnswer(0);
});
var dgPortal0 = usePortal;
usePortal = function (p) {
  if (!p.dg) return dgPortal0(p);
  dgShow(dgWin.style.display !== "block");
};
/* 파티 창에도 버튼 (어디서든 열 수 있음) */
(function () {
  var b = document.createElement("button");
  b.id = "ptdg";
  b.textContent = "파티 던전";
  $("ptleave").parentNode.parentNode.appendChild(b); /* .ptwrap */
  b.addEventListener("click", function () {
    this.blur();
    if (DG.on) return ptMsg("이미 던전 안이에요");
    toggleParty(false);
    dgShow(true);
  });
})();

/* ---------- 보상 상자 ---------- */
function dgReward() {
  DG.got = 1;
  var sec = dgEl(),
    gr = dgGrade(sec),
    W_ = DG_RW[gr],
    T = DG_T[DG.tr],
    L = [],
    old = P.dg && P.dg.b ? P.dg.b.slice() : [0, 0, 0];
  var best = !old[DG.tr] || sec < old[DG.tr];
  if (best) old[DG.tr] = Math.round(sec);
  try {
    localStorage.removeItem(DG_LS); /* 상자를 연 판에는 다시 못 들어감 (같은 판에서 두 번 받던 것) */
  } catch (e) {}
  if (!P.dg) P.dg = { d: dqDay(), n: 1, r: DG.id };
  P.dg.b = old;
  pfx("lvup", DG_CHEST.x, DG_CHEST.y, {});
  var lv = Math.min(P.lv, DG.ml),
    x = 0;
  for (var i = 0; i < W_.x; i++) x += xpNeed(Math.min(LV_MAX - 1, lv + i));
  var gd = Math.round(dgBal(DG.ml)[1] * W_.g);
  gainXp(x / XP_GAIN);
  P.gold += gd;
  L.push(
    ["", "경험치", "+" + Math.round(x * xpMul()).toLocaleString()],
    ["", "골드", "+" + gd.toLocaleString()],
  );
  for (i = 0; i < W_.rn; i++) {
    var id = runePick(gr === 0 && DG.tr === 2 ? "hi" : T.w);
    addItem(id, 1);
    L.push([id, ITEMS[id].n, "[" + GN[ITEMS[id].r] + "]"]);
  }
  [
    ["sm_scr10", W_.s10],
    ["sm_scr5", W_.s5],
  ].forEach(function (q) {
    if (!q[1] || !ITEMS[q[0]]) return;
    addItem(q[0], q[1]);
    L.push([q[0], ITEMS[q[0]].n, "×" + q[1]]);
  });
  var h =
    '<div class="dgg g' +
    gr +
    '">' +
    DG_GN[gr] +
    '</div><p class="dgp">' +
    T.n +
    " · " +
    dgClock(sec) +
    (best ? " · 내 최고 기록!" : "") +
    "</p>";
  h += '<div class="dgl2">';
  L.forEach(function (q) {
    h +=
      "<p>" +
      (q[0] && SPR["ic_" + q[0]] ? '<img src="' + SPR["ic_" + q[0]] + '" alt="">' : "<i></i>") +
      "<span>" +
      q[1] +
      "</span><b>" +
      q[2] +
      "</b></p>";
  });
  h += '</div><p class="mt">오늘 던전 ' + dgLeft() + "번 남음</p>";
  setH("dgrb", h);
  setDisp(dgRw, "block");
  saveNow(true);
}
(function () {
  var ss = snapSave,
    as = applySave;
  snapSave = function () {
    var s = ss();
    if (!P.dg) return s;
    var o = JSON.parse(s);
    o.dg = P.dg;
    return JSON.stringify(o);
  };
  applySave = function (s) {
    var r = as.apply(this, arguments);
    var d = s && s.dg;
    P.dg =
      d && typeof d === "object"
        ? {
            d: String(d.d || ""),
            n: d.n | 0,
            b: [0, 1, 2].map(function (i) {
              return Math.max(0, (d.b && d.b[i]) | 0);
            }),
            r: String(d.r || ""),
          }
        : null;
    return r;
  };
})();
