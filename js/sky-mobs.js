"use strict";
/* 천공의 섬 사냥터 3곳 (유저 2026.12.19 "아까 올린 몬스터들로 사냥터도 만들어주고, 이렇게 좀 복잡한 느낌" + 참고 그림 assets-src/sky-concept-src
   · "조형물도 다 만들었으니까 자연스럽게 활용" · "구상했던 모션이 아니라도 그림 보고 이렇게 하면 되겠다 하면 그 그림 써서 공격 패턴").
   - 차원의 유적 1시~2시 차원문(dim-ruins.js DR_GATES[1]) → 수정 하피 섬 야영지. 야영지마다 유적 귀환 + 다른 두 섬 차원문
   - 섬 그림 img/sky_<구역>_bg.webp · 걸을 곳 · 큰 장식 자리 js/sky-data.js = tools/build-sky-isles.py (유저 시트 sky-tiles-a/b: 섬 밑 절벽은 시트 섬 조각을 잘라 붙임)
     큰 장식(나무·석상·기둥·정자·분수·수정)은 img/sky_o_*.png를 trees에 넣어 사람과 앞뒤가 맞게 그림(충돌은 걸을 곳 칸에 들어 있음)
   - 몬스터 = 용암 몬스터 틀(lava-mobs.js LVM·lvAI·lvFire·lvDrawMob) 그대로 + 새 특기 rain(목표 둘레 여러 곳에 떨어짐)·shot n(부채꼴 여러 발)
     그림 = tools/cut-sky-mobs.py → img/lv_<sh|st|sc>_<프레임>.png. 화상 없음(bn 0), 트렌트 가시 = 둔화 · 구름 정령 회오리 = 짧은 기절
   - 먼저 때려야 싸움(mobPassive: LVM), 공격력 × LV_DMG 그대로
   lava-mobs.js·dim-ruins.js 다음, main.js 앞에 로드 */
var SKY_OPEN = 1; /* 0이면 유적 차원문·사냥터 닫힘 */
var SKYX = 17100,
  SKY_W = 1600,
  SKY_H = 1280;
// prettier-ignore
var SKYG = [
  { k: "sh", mt: "sharpy", o: { x: SKYX, y: 0 }, n: "수정 하피 섬", lv: 361, rgb: "150,190,255", bg: "img/sky_sh_bg.webp?v=8b0f4ec9" },
  { k: "st", mt: "streant", o: { x: SKYX, y: 1400 }, n: "수정 트렌트 섬", lv: 381, rgb: "140,230,170", bg: "img/sky_st_bg.webp?v=0dfd74a7" },
  { k: "sc", mt: "scloud", o: { x: SKYX, y: 2800 }, n: "구름 정령 섬", lv: 401, rgb: "110,160,255", bg: "img/sky_sc_bg.webp?v=daf1b8b7" },
];
// prettier-ignore
var SKY_MT = {
  sharpy: { name: "수정 하피", lv: 361, hp: 20400, xp: 7300, g: 900, dmg: 320, sp: 86, ad: 260, th: 74, r: 20, z: "sh" },
  streant: { name: "수정 트렌트", lv: 381, hp: 22200, xp: 8000, g: 980, dmg: 335, sp: 50, ad: 230, th: 86, r: 24, z: "st" },
  scloud: { name: "구름 정령", lv: 401, hp: 24000, xp: 8700, g: 1060, dmg: 350, sp: 72, ad: 260, th: 60, r: 20, z: "sc" },
};
/* 실제 체력·공격력: 용암 몬스터 곡선(MOB_BAL)을 그대로 이어서 (체력 +2420·2520·2620, 공격 +126·134·142) */
MOB_BAL.sharpy = [26840, 1205];
MOB_BAL.streant = [29360, 1339];
MOB_BAL.scloud = [31980, 1481];
/* 특기 (그림을 보고 정함):
   하피 = 수정 깃털 세 갈래(shot n) · 바람 초승달 베기 돌진(dash) · 수정 비(rain: 목표 둘레 4곳에 수정 솟음)
   트렌트 = 수정 덩굴 가시(erupt, 둔화) · 뿌리 폭발(slam, 둘레) · 나뭇잎 돌풍(shot)
   구름 정령 = 공기 덩어리(shot) · 돌풍 숨결(breath) · 회오리 셋(rain, 짧은 기절) */
// prettier-ignore
Object.assign(LVM, {
  sharpy: { p: "sh", bn: 0, mel: "swing", idle: ["i0", "i1", "i2", "i3"], s: [
    { k: "shot", T: 0.55, A: 0.3, cd: 4.5, rmin: 0, rmax: 330, dm: 0.75, tf: "cast", af: "swing", pk: "lv_sh_proj", ps: 300, hr: 12, n: 3, spr: 0.3 },
    { k: "dash", T: 0.65, A: 0.4, cd: 5.5, rmin: 0, rmax: 240, dm: 1.25, L: 260, w: 50, tf: "air", af: "dash" },
    { k: "rain", T: 1.0, A: 0.45, cd: 7, rmin: 0, rmax: 300, dm: 1.2, R: 50, n: 4, d: 86, tf: "cast", af: "land", fk: "lv_sh_erupt" },
  ] },
  streant: { p: "st", bn: 0, mel: "swing", idle: ["i0", "i1", "i2", "i3"], s: [
    { k: "erupt", T: 0.85, A: 0.4, cd: 5, rmin: 0, rmax: 300, dm: 1.35, R: 66, tf: "cast", af: "wind", fk: "lv_st_spike", sl: 1.5 },
    { k: "slam", T: 0.9, A: 0.45, cd: 6, rmin: 0, rmax: 110, dm: 1.3, R: 128, tf: "cast", af: "land", fk: "lv_st_burst" },
    { k: "shot", T: 0.55, A: 0.3, cd: 4.5, rmin: 0, rmax: 330, dm: 1.0, tf: "cast", af: "swing", pk: "lv_st_proj", ps: 260, hr: 16 },
  ] },
  scloud: { p: "sc", bn: 0, mel: "spin", idle: ["i0", "i1", "i2", "i3"], s: [
    { k: "shot", T: 0.5, A: 0.3, cd: 4, rmin: 0, rmax: 340, dm: 0.95, tf: "cast", af: "blow", pk: "lv_sc_proj", ps: 330, hr: 14 },
    { k: "breath", T: 0.7, A: 0.5, cd: 5, rmin: 0, rmax: 200, dm: 1.2, L: 220, w: 60, tf: "cast", af: "blow", fk: "lv_sc_gust" },
    { k: "rain", T: 1.0, A: 0.5, cd: 7, rmin: 0, rmax: 320, dm: 1.3, R: 54, n: 3, d: 96, tf: "spin", af: "spin", fk: "lv_sc_torn", su: 0.6 },
  ] },
});
var SKYZ = {}; /* 구역 id → SKYG 줄 */
LV_KRGB.sh = "150,190,255";
LV_KRGB.st = "120,230,160";
LV_KRGB.sc = "120,170,255";
LV_KDIR.lv_sh_proj = -Math.PI / 4; /* 수정 깃털: 그림이 ↘ 대각선 */
LV_KDIR.lv_st_proj = 0; /* 나뭇잎 돌풍: 오른쪽으로 날아가는 그림 */
W = Math.max(W, SKYX + SKY_W + 100);

/* 걸을 곳 비트 (8px 칸) */
var SKY_MW = SKY_W / 8,
  SKY_MH = SKY_H / 8,
  SKY_BITS = {};
(function () {
  /* 그림 */
  var FR = {
    sh: ["air", "cast", "dash", "erupt", "hurt", "land", "proj", "swing"],
    st: ["burst", "cast", "hurt", "land", "proj", "spike", "swing", "wind"],
    sc: ["blow", "cast", "gust", "hurt", "proj", "ring", "spin", "torn"],
  };
  Object.keys(FR).forEach(function (p) {
    FR[p].concat(["i0", "i1", "i2", "i3", "m0", "m1", "m2", "m3"]).forEach(function (f) {
      var k = "lv_" + p + "_" + f,
        im = new Image();
      im.src = "img/" + k + ".png";
      IMG[k] = im;
    });
  });
  var objIm = {};
  SKYG.forEach(function (q, qi) {
    var o = q.o,
      D = SKY_DATA[q.k];
    SKYZ[q.k] = q;
    MT[q.mt] = SKY_MT[q.mt];
    var bin = atob(D.m),
      b = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    SKY_BITS[q.k] = b;
    q.img = new Image();
    q.img.src = q.bg;
    ZONES.push({
      id: q.k,
      x: o.x,
      y: o.y,
      w: SKY_W,
      h: SKY_H,
      i: 0,
      sky: 1,
      walk: [{ x: o.x, y: o.y, w: SKY_W, h: SKY_H }],
    });
    SZ[q.k] = { x: o.x + 330, y: o.y + 48, w: SKY_W - 380, h: SKY_H - 96 };
    CAMPS[q.k] = { x: o.x + 20, y: o.y + 400, w: 310, h: 480 };
    /* 큰 장식: trees에 넣어 사람과 앞뒤를 맞춤 (충돌 반지름 0 = 걸을 곳 칸이 막음) */
    D.o.forEach(function (t) {
      var key = "sky_o_" + t[2];
      if (!objIm[key]) {
        objIm[key] = 1;
        var im = new Image();
        im.src = "img/" + key + ".png";
        IMG[key] = im;
      }
      trees.push([o.x + t[0], o.y + t[1], key, 0, 6]);
    });
  });
  if (!SKY_OPEN)
    SKYG.forEach(function (q) {
      ZONE_OFF[q.k] = 1;
    });
  /* 야영지: 유적 귀환 · 다른 두 섬 차원문 */
  var g1 = drGate(1),
    back = {
      x: Math.round(DR_C.x + (DR_GR - 95) * Math.cos(g1.a)),
      y: Math.round(DR_C.y + (DR_GR - 95) * Math.sin(g1.a)),
    };
  SKYG.forEach(function (q, qi) {
    var o = q.o;
    PORTALS.push({
      x: o.x + 110,
      y: o.y + 640,
      l: "차원의 유적으로",
      t: "귀환",
      c: "p",
      to: [back.x, back.y, "차원의 유적"],
    });
    var others = SKYG.filter(function (v) {
      return v !== q;
    });
    others.forEach(function (v, i) {
      PORTALS.push({
        x: o.x + 200,
        y: o.y + (i ? 810 : 470),
        l: v.n + "으로",
        t: v.n,
        lv: "Lv." + v.lv + "~" + (v.lv + 19),
        off: SKY_OPEN ? 0 : 1,
        to: [v.o.x + 175, v.o.y + 700, v.n],
      });
    });
  });
  /* 퀘스트: 처치 수 10·25·40·30(반복) */
  // prettier-ignore
  var QT = {
    sh: [["하늘의 깃털", "수정 하피 토벌", "폭풍 날개", "끝없는 하늘 (반복)"], "하늘 순례자 엘라", "ethan", "hue-rotate(180deg) saturate(.9) brightness(1.1)", "순례자 퀘스트"],
    st: [["움직이는 숲", "수정 트렌트 벌목", "고목의 분노", "끝없는 숲 (반복)"], "숲의 정원사 토린", "gorman", "hue-rotate(70deg) saturate(1.2)", "정원사 퀘스트"],
    sc: [["떠도는 구름", "구름 정령 사냥", "폭풍의 눈", "끝없는 구름 (반복)"], "구름 관측자 미라", "ethan", "hue-rotate(200deg) saturate(.6) brightness(1.2)", "관측자 퀘스트"],
  };
  SKYG.forEach(function (q) {
    var m = SKY_MT[q.mt],
      a = QT[q.k];
    QD[q.k] = {
      list: [10, 25, 40, 30].map(function (n, i) {
        return { t: a[0][i], n: n, g: Math.round(n * m.g * 0.8), x: Math.round(n * m.xp * 0.5) };
      }),
      mon: [q.mt],
      lbl: q.n + " (천공의 섬)",
      title: a[4],
      off: SKY_OPEN ? 0 : 1,
    };
    QPK[q.k] = [q.k + "i", q.k + "k"];
    P[q.k + "i"] = 0;
    P[q.k + "k"] = 0;
    NPCS.push({
      k: q.k,
      x: q.o.x + 250,
      y: q.o.y + 640,
      pre: a[2],
      name: a[1],
      lbl: a[1] + "와 대화 (F)",
      tint: a[3],
    });
    if (typeof QL_LV !== "undefined") {
      QL_LV[q.k] = q.lv;
      QL_ZN[q.k] = q.n;
    }
    if (typeof NT_ZN !== "undefined") NT_ZN[q.k] = q.n + " (Lv." + q.lv + "~" + (q.lv + 19) + ")";
  });
})();
/* 유적 1시~2시 차원문 → 수정 하피 섬 */
(function () {
  var G = DR_GATES[1],
    q = SKYG[0],
    I = drGate(1);
  G.lv = "Lv." + SKYG[0].lv + "~" + (SKYG[2].lv + 19);
  G.c = "b";
  G.off = SKY_OPEN ? 0 : 1;
  G.to = [q.o.x + 175, q.o.y + 700, q.n];
  for (var i = 0; i < PORTALS.length; i++) {
    var p = PORTALS[i];
    if (Math.abs(p.x - Math.round(I.x)) < 2 && Math.abs(p.y - Math.round(I.y)) < 2) {
      p.lv = G.lv;
      p.c = G.c;
      p.off = G.off;
      p.to = G.to;
    }
  }
})();

function skyZoneAt(x, y) {
  if (x < SKYX || x >= SKYX + SKY_W) return null;
  for (var i = 0; i < SKYG.length; i++) {
    var o = SKYG[i].o;
    if (y >= o.y && y < o.y + SKY_H) return SKYG[i];
  }
  return null;
}
function skyCell(q, x, y) {
  var cx = Math.floor((x - q.o.x) / 8),
    cy = Math.floor((y - q.o.y) / 8);
  if (cx < 0 || cy < 0 || cx >= SKY_MW || cy >= SKY_MH) return false;
  var i = cy * SKY_MW + cx;
  return (SKY_BITS[q.k][i >> 3] >> (i & 7)) & 1;
}
/* 섬·다리 밖은 막힘: 발 가운데 + 좌우·위아래 몸 끝 */
var skyBlocked0 = blocked;
blocked = function (x, y, r) {
  var q = skyZoneAt(x, y);
  if (q) {
    var rx = r * 0.7,
      ry = r * 0.4;
    if (
      !skyCell(q, x, y) ||
      !skyCell(q, x - rx, y) ||
      !skyCell(q, x + rx, y) ||
      !skyCell(q, x, y - ry) ||
      !skyCell(q, x, y + ry)
    )
      return true;
  }
  return skyBlocked0(x, y, r);
};
var skyGround0 = drawGround;
drawGround = function (cx, cy, vw, vh) {
  var q = skyZoneAt(P.x, P.y);
  if (!q || (typeof DSPEC !== "undefined" && DSPEC.on)) return skyGround0(cx, cy, vw, vh);
  g.fillStyle = "#a8c8ee";
  g.fillRect(cx, cy, vw, vh);
  var im = q.img;
  if (im.complete && im.naturalWidth) {
    var x0 = Math.max(q.o.x, Math.floor(cx)),
      y0 = Math.max(q.o.y, Math.floor(cy)),
      x1 = Math.min(q.o.x + SKY_W, Math.ceil(cx + vw)),
      y1 = Math.min(q.o.y + SKY_H, Math.ceil(cy + vh));
    if (x1 > x0 && y1 > y0)
      g.drawImage(im, x0 - q.o.x, y0 - q.o.y, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
  }
};
var skyLabel0 = hubLabel;
hubLabel = function () {
  var q = skyZoneAt(P.x, P.y);
  if (q && !(typeof DSPEC !== "undefined" && DSPEC.on))
    return P.safe ? q.n + " 야영지 (안전지대)" : q.n + " (Lv." + q.lv + "~" + (q.lv + 19) + ")";
  return skyLabel0();
};
