"use strict";
/* 산(Lv.501~750) · 바다(Lv.751~1000) 사냥터 (유저 그림 2026.12.19: 몬스터 9종 + 타일 시트, "아이템이랑 배경 몇 개는 아직 못 만들었으니 간단하게, 너가 만들어서 굳이 붙이지 말고")
   - 순서: 용암(~500) → 산 → 바다 → 천공의 섬(1001~). 사냥터마다 30레벨.
     산 = 고블린 광부 501 · 설인 531 · 천둥 그리핀 561 (591~750은 다음 몬스터 그림이 오면) / 바다 = 수정 게 751 · 해골 해적 781 · 해파리 811 · 인어 841 · 아귀 871 · 삼지창 기사 901 (보스 크라켄은 그림이 오면)
   - 차원의 유적 1시 반 차원문(DR_GATES[1]) → 고블린 광산 야영지 · 3시(DR_GATES[2]) → 산호초 해안 야영지. 야영지마다 유적 귀환 + 같은 차원 다른 사냥터 차원문
   - 바닥 그림 img/df_<구역>_bg.webp · 걸을 곳 · 장식 자리 js/df-data.js = tools/build-dim-fields.py (유저 시트의 타일·장식만 씀, 산은 시트 b처럼 층진 언덕·절벽·계단)
   - 몬스터 = 용암 몬스터 틀(lava-mobs.js LVM·lvAI·lvDrawMob) 그대로, 그림 = tools/cut-dim-mobs.py → img/lv_<p>_<프레임>.png. 먼저 때려야 싸움, 체력·공격력 = skyBal(lv)
   - 전용 장비·재료는 아직 없음(유저 그림이 오면) → 드랍은 일반 장비 덤 4·5등급(ZG)
   sky-mobs.js 다음, boss-sky.js 앞에 로드 */
var DF_OPEN = 1; /* 0이면 유적 차원문·사냥터 닫힘 */
var DFX = 32600,
  DF_W = 2080,
  DF_H = 1664;
// prettier-ignore
var DFG = [
  { k: "mg", d: "m", mt: "mminer", n: "고블린 광산", lv: 501, rgb: "230,170,90" },
  { k: "my", d: "m", mt: "myeti", n: "설인의 설원", lv: 531, rgb: "170,210,255" },
  { k: "mf", d: "m", mt: "mgriff", n: "천둥 그리핀 절벽", lv: 561, rgb: "250,220,110" },
  { k: "oc", d: "o", mt: "ocrab", n: "산호초 해안", lv: 751, rgb: "120,210,255" },
  { k: "op", d: "o", mt: "opirate", n: "난파선 무덤", lv: 781, rgb: "120,190,255" },
  { k: "oj", d: "o", mt: "ojelly", n: "해파리 숲", lv: 811, rgb: "170,150,255" },
  { k: "om", d: "o", mt: "omaid", n: "해초 숲 유적", lv: 841, rgb: "110,220,230" },
  { k: "oa", d: "o", mt: "oangler", n: "심해 협곡", lv: 871, rgb: "150,110,255" },
  { k: "ot", d: "o", mt: "otrident", n: "가라앉은 신전", lv: 901, rgb: "110,170,255" },
];
DFG.forEach(function (q, i) {
  q.to = q.lv + 29;
  q.o = { x: DFX + 2200 * i, y: 0 };
  q.bg = "img/df_" + q.k + "_bg.webp";
});
var DF_BG = {
  mg: "img/df_mg_bg.webp?v=818bf574",
  my: "img/df_my_bg.webp?v=6e5fd289",
  mf: "img/df_mf_bg.webp?v=5cd85235",
  oc: "img/df_oc_bg.webp?v=3935830e",
  op: "img/df_op_bg.webp?v=0d368f24",
  oj: "img/df_oj_bg.webp?v=d03b94f8",
  om: "img/df_om_bg.webp?v=a1cc10ca",
  oa: "img/df_oa_bg.webp?v=442e9a07",
  ot: "img/df_ot_bg.webp?v=214f1de6",
};
var DF_DIM = {
  m: { n: "산", g: 1, fill: "#2a2e3a" },
  o: { n: "바다", g: 2, fill: "#0e2a4a" },
};
// prettier-ignore
var DF_MT = {
  mminer: { name: "고블린 광부", lv: 501, hp: 12000, xp: 4000, g: 640, dmg: 190, sp: 78, ad: 250, th: 64, r: 18, z: "mg" },
  myeti: { name: "설인", lv: 531, hp: 13000, xp: 4300, g: 680, dmg: 200, sp: 62, ad: 240, th: 80, r: 24, z: "my" },
  mgriff: { name: "천둥 그리핀", lv: 561, hp: 13800, xp: 4600, g: 720, dmg: 210, sp: 84, ad: 260, th: 76, r: 22, z: "mf" },
  ocrab: { name: "수정 게", lv: 751, hp: 16000, xp: 5800, g: 950, dmg: 250, sp: 64, ad: 240, th: 56, r: 22, z: "oc" },
  opirate: { name: "해골 해적", lv: 781, hp: 16600, xp: 6000, g: 990, dmg: 260, sp: 76, ad: 260, th: 68, r: 18, z: "op" },
  ojelly: { name: "해파리", lv: 811, hp: 17200, xp: 6200, g: 1030, dmg: 270, sp: 58, ad: 250, th: 64, r: 20, z: "oj" },
  omaid: { name: "인어", lv: 841, hp: 17800, xp: 6400, g: 1070, dmg: 280, sp: 70, ad: 260, th: 70, r: 18, z: "om" },
  oangler: { name: "아귀", lv: 871, hp: 18400, xp: 6600, g: 1110, dmg: 290, sp: 72, ad: 250, th: 62, r: 22, z: "oa" },
  otrident: { name: "삼지창 기사", lv: 901, hp: 19000, xp: 6800, g: 1150, dmg: 300, sp: 80, ad: 260, th: 74, r: 18, z: "ot" },
};
Object.keys(DF_MT).forEach(function (t) {
  MOB_BAL[t] = skyBal(DF_MT[t].lv);
  ZG[t] = [
    9, 9,
  ]; /* 전용 장비(core.js ZI)만 떨어뜨림 — 일반 장비 덤 없음(유저 2026.12.20 "다른 거 떨구지 말고") */
});
/* 특기 (그림을 보고 정함):
   고블린 광부 = 광차 돌진(dash) · 시한 폭탄(erupt) · 곡괭이 내려찍기 → 돌 가시(slam, 둔화)
   설인 = 눈덩이(shot) · 포효(slam, 짧은 기절) · 눈사태 얼음 솟음(erupt, 둔화)
   천둥 그리핀 = 급강하 돌진(dash) · 낙뢰(rain 4곳, 짧은 기절) · 날개 돌풍(slam)
   수정 게 = 물 초승달 세 갈래(shot) · 회전 돌진(dash) · 얼음 가시(erupt, 둔화)
   해골 해적 = 권총(shot) · 닻 휘두르기 돌진(dash) · 유령 해골(rain 3곳, 짧은 기절)
   해파리 = 전기 구슬 세 갈래(shot) · 전기 소용돌이(slam, 기절) · 얼음 가시(rain, 둔화)
   인어 = 물 구슬(shot) · 물결(breath) · 매혹의 하트(rain, 기절) · 물기둥(erupt)
   아귀 = 어둠 구슬(shot) · 물어뜯기 돌진(dash) · 미끼 번개(rain 4곳, 기절) · 소용돌이(slam)
   삼지창 기사 = 물 창 세 갈래(shot) · 찌르기 돌진(dash) · 물기둥(erupt) · 회전 베기(slam) */
// prettier-ignore
Object.assign(LVM, {
  mminer: { p: "mg", bn: 0, mel: "smash", idle: ["i0", "i1", "i2", "i3"], s: [
    { k: "dash", T: 0.7, A: 0.45, cd: 5.5, rmin: 0, rmax: 260, dm: 1.3, L: 280, w: 60, tf: "cart0", af: "cart" },
    { k: "erupt", T: 0.95, A: 0.45, cd: 6, rmin: 0, rmax: 300, dm: 1.35, R: 70, tf: "hold", af: "throw", fk: "lv_mg_boom" },
    { k: "slam", T: 0.85, A: 0.45, cd: 6, rmin: 0, rmax: 110, dm: 1.3, R: 120, tf: "wind", af: "smash2", fk: "lv_mg_spike", sl: 1.2 },
  ] },
  myeti: { p: "my", bn: 0, mel: "slam", idle: ["i0", "i1", "i2", "i3"], s: [
    { k: "shot", T: 0.6, A: 0.35, cd: 4.5, rmin: 0, rmax: 330, dm: 1.0, tf: "hold", af: "throw", pk: "lv_my_proj", ps: 280, hr: 16 },
    { k: "slam", T: 0.9, A: 0.5, cd: 6.5, rmin: 0, rmax: 120, dm: 1.25, R: 130, tf: "roar0", af: "roar", fk: "lv_my_cloud", su: 0.7 },
    { k: "erupt", T: 0.9, A: 0.45, cd: 6, rmin: 0, rmax: 300, dm: 1.35, R: 70, tf: "crouch", af: "slam", fk: "lv_my_ice", sl: 1.5 },
  ] },
  mgriff: { p: "mf", bn: 0, mel: "dive0", idle: ["i0", "i1", "i2", "i3"], s: [
    { k: "dash", T: 0.65, A: 0.4, cd: 5.5, rmin: 0, rmax: 250, dm: 1.3, L: 270, w: 54, tf: "dive0", af: "dive" },
    { k: "rain", T: 1.0, A: 0.5, cd: 7, rmin: 0, rmax: 300, dm: 1.2, R: 48, n: 4, d: 92, tf: "charge", af: "charge", fk: "lv_mf_bolt", su: 0.5 },
    { k: "slam", T: 0.85, A: 0.5, cd: 6.5, rmin: 0, rmax: 120, dm: 1.3, R: 128, tf: "cast", af: "storm", fk: "lv_mf_ring" },
  ] },
  ocrab: { p: "oc", bn: 0, mel: "pinch", idle: ["i0", "i1", "i2", "i3"], s: [
    { k: "shot", T: 0.55, A: 0.3, cd: 4.5, rmin: 0, rmax: 330, dm: 0.78, tf: "cast", af: "swing", pk: "lv_oc_proj", ps: 300, hr: 14, n: 3, spr: 0.26 },
    { k: "dash", T: 0.65, A: 0.45, cd: 5.5, rmin: 0, rmax: 240, dm: 1.25, L: 240, w: 58, tf: "pinch", af: "spin" },
    { k: "erupt", T: 0.85, A: 0.4, cd: 5.5, rmin: 0, rmax: 300, dm: 1.35, R: 66, tf: "cast", af: "swing", fk: "lv_oc_spike", sl: 1.2 },
  ] },
  opirate: { p: "op", bn: 0, mel: "swing", idle: ["i0", "i1", "i2", "i3"], s: [
    { k: "shot", T: 0.55, A: 0.3, cd: 4, rmin: 0, rmax: 340, dm: 1.0, tf: "aim", af: "shoot", pk: "lv_op_proj", ps: 340, hr: 12 },
    { k: "dash", T: 0.65, A: 0.4, cd: 5.5, rmin: 0, rmax: 240, dm: 1.28, L: 250, w: 56, tf: "anch", af: "sweep" },
    { k: "rain", T: 1.0, A: 0.5, cd: 7, rmin: 0, rmax: 300, dm: 1.25, R: 50, n: 3, d: 90, tf: "aura", af: "ghost", fk: "lv_op_skull", su: 0.6 },
  ] },
  ojelly: { p: "oj", bn: 0, mel: "blow", idle: ["i0", "i1", "i2", "i3"], s: [
    { k: "shot", T: 0.55, A: 0.3, cd: 4.5, rmin: 0, rmax: 330, dm: 0.75, tf: "cast", af: "blow", pk: "lv_oj_proj", ps: 300, hr: 13, n: 3, spr: 0.28 },
    { k: "slam", T: 0.9, A: 0.5, cd: 6.5, rmin: 0, rmax: 120, dm: 1.25, R: 125, tf: "aura", af: "aura2", fk: "lv_oj_whirl", su: 0.6 },
    { k: "rain", T: 1.0, A: 0.45, cd: 7, rmin: 0, rmax: 300, dm: 1.25, R: 50, n: 3, d: 90, tf: "cast", af: "blow", fk: "lv_oj_spike", sl: 1.2 },
  ] },
  omaid: { p: "om", bn: 0, mel: "spin", idle: ["i0", "i1", "i2", "i3"], s: [
    { k: "shot", T: 0.55, A: 0.3, cd: 4.5, rmin: 0, rmax: 330, dm: 1.0, tf: "raise", af: "shoot", pk: "lv_om_proj", ps: 300, hr: 15 },
    { k: "breath", T: 0.7, A: 0.5, cd: 5, rmin: 0, rmax: 200, dm: 1.2, L: 220, w: 60, tf: "cast", af: "spin", fk: "lv_om_wave" },
    { k: "rain", T: 1.0, A: 0.5, cd: 7.5, rmin: 0, rmax: 300, dm: 1.2, R: 50, n: 3, d: 90, tf: "sing", af: "sing", fk: "lv_om_heart", su: 0.6 },
    { k: "erupt", T: 0.85, A: 0.45, cd: 6, rmin: 0, rmax: 300, dm: 1.35, R: 64, tf: "sing", af: "cast", fk: "lv_om_geyser" },
  ] },
  oangler: { p: "oa", bn: 0, mel: "bite", idle: ["i0", "i1", "i2", "i3"], s: [
    { k: "shot", T: 0.6, A: 0.3, cd: 4.5, rmin: 0, rmax: 330, dm: 1.0, tf: "charge", af: "shoot", pk: "lv_oa_proj", ps: 320, hr: 14 },
    { k: "dash", T: 0.6, A: 0.4, cd: 5.5, rmin: 0, rmax: 250, dm: 1.3, L: 250, w: 58, tf: "open", af: "crunch" },
    { k: "rain", T: 1.0, A: 0.5, cd: 7, rmin: 0, rmax: 300, dm: 1.2, R: 48, n: 4, d: 90, tf: "lure", af: "lure2", fk: "lv_oa_bolt", su: 0.5 },
    { k: "slam", T: 0.85, A: 0.5, cd: 6.5, rmin: 0, rmax: 120, dm: 1.3, R: 120, tf: "open", af: "bite", fk: "lv_oa_whirl" },
  ] },
  otrident: { p: "ot", bn: 0, mel: "thrust", idle: ["i0", "i1", "i2", "i3"], s: [
    { k: "shot", T: 0.55, A: 0.3, cd: 4.5, rmin: 0, rmax: 340, dm: 0.8, tf: "cast", af: "throw", pk: "lv_ot_proj", ps: 360, hr: 14, n: 3, spr: 0.22 },
    { k: "dash", T: 0.6, A: 0.4, cd: 5.5, rmin: 0, rmax: 250, dm: 1.3, L: 260, w: 56, tf: "lunge", af: "slash" },
    { k: "erupt", T: 0.85, A: 0.45, cd: 6, rmin: 0, rmax: 300, dm: 1.35, R: 66, tf: "smash", af: "smash", fk: "lv_ot_geyser" },
    { k: "slam", T: 0.85, A: 0.5, cd: 6.5, rmin: 0, rmax: 120, dm: 1.3, R: 130, tf: "spin0", af: "spin", fk: "lv_ot_whirl" },
  ] },
});
var DFZ = {}; /* 구역 id → DFG 줄 */
var DF_IN = { x: 156, y: 988 }; /* 도착 자리 (구역 왼쪽 위 기준, 야영지 안, 천공의 섬 SKY_IN과 같은 자리) */
DFG.forEach(function (q) {
  LV_KRGB[q.k] = q.rgb;
});
LV_KDIR.lv_ot_proj = Math.PI / 4; /* 물 창: 그림 끝이 ↗ */
LV_KDIR.lv_oj_proj = 0; /* 전기 구슬: 오른쪽으로 날아가는 그림 */
LV_KDIR.lv_my_proj = 0; /* 눈덩이: 오른쪽으로 날아가는 그림 */
W = Math.max(W, DFG[DFG.length - 1].o.x + DF_W + 100);

var DF_MW = DF_W / 8,
  DF_MH = DF_H / 8,
  DF_BITS = {},
  DF_HGT = {}; /* 산: 8px 칸마다 높이 0 바닥 · 1 고원 · 2 위 고원 · 3 계단 (칸마다 2비트) */
(function () {
  /* 몬스터 그림 */
  var FR = {
    mg: ["boom", "cart", "cart0", "hold", "hurt", "rock", "smash", "smash2", "spike", "throw", "wind"],
    my: ["cloud", "crouch", "hold", "hurt", "ice", "proj", "roar", "roar0", "slam", "throw"],
    mf: ["bolt", "burst", "cast", "charge", "dive", "dive0", "hurt", "ring", "storm"],
    oc: ["cast", "hurt", "pinch", "proj", "ring", "spike", "spin", "swing"],
    op: ["aim", "anch", "aura", "ghost", "hurt", "proj", "raise", "shoot", "skull", "sweep", "swing", "wave"],
    oj: ["aura", "aura2", "blow", "cast", "hurt", "proj", "spike", "whirl"],
    om: ["cast", "geyser", "heart", "hurt", "proj", "raise", "shoot", "sing", "spin", "wave"],
    oa: ["bite", "bolt", "charge", "crunch", "hurt", "lure", "lure2", "open", "proj", "shoot", "whirl"],
    ot: [
      "cast",
      "geyser",
      "hurt",
      "lunge",
      "proj",
      "slash",
      "smash",
      "spin",
      "spin0",
      "throw",
      "thrust",
      "whirl",
    ],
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
  DFG.forEach(function (q) {
    var o = q.o,
      D = DF_DATA[q.k];
    DFZ[q.k] = q;
    var bin = atob(D.m),
      b = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    DF_BITS[q.k] = b;
    if (D.h) {
      var hb = atob(D.h),
        h = new Uint8Array(hb.length);
      for (i = 0; i < hb.length; i++) h[i] = hb.charCodeAt(i);
      DF_HGT[q.k] = h;
    }
    q.img = new Image();
    q.img.src = DF_BG[q.k];
    ZONES.push({
      id: q.k,
      x: o.x,
      y: o.y,
      w: DF_W,
      h: DF_H,
      i: 0,
      sky: 1,
      walk: [{ x: o.x, y: o.y, w: DF_W, h: DF_H }],
    });
    MT[q.mt] = DF_MT[q.mt];
    MT[q.mt].span = q.to - q.lv;
    SZ[q.k] = { x: o.x + 429, y: o.y + 48, w: DF_W - 429 - 50, h: DF_H - 96 };
    CAMPS[q.k] = { x: o.x + 26, y: o.y + 520, w: 403, h: 624 };
    /* 장식: trees에 넣어 사람과 앞뒤를 맞춤 (충돌은 걸을 곳 칸) */
    D.o.forEach(function (t) {
      var key = "df_o_" + t[2];
      if (!objIm[key]) {
        objIm[key] = 1;
        var im = new Image();
        im.src = "img/" + key + ".png";
        IMG[key] = im;
      }
      trees.push([o.x + t[0], o.y + t[1], key, 0, 6]);
    });
    if (!DF_OPEN) ZONE_OFF[q.k] = 1;
  });
  /* 야영지: 유적 귀환 · 같은 차원 다른 사냥터 차원문 (오른쪽에 세로로) · 퀘스트 NPC */
  ["m", "o"].forEach(function (dk) {
    var I = drGate(DF_DIM[dk].g),
      back = {
        x: Math.round(DR_C.x + (DR_GR - 95) * Math.cos(I.a)),
        y: Math.round(DR_C.y + (DR_GR - 95) * Math.sin(I.a)),
      },
      L = DFG.filter(function (q) {
        return q.d === dk;
      });
    L.forEach(function (q) {
      var o = q.o;
      PORTALS.push({
        x: o.x + 143,
        y: o.y + 832,
        l: "차원의 유적으로",
        t: "귀환",
        c: "p",
        to: [back.x, back.y, "차원의 유적"],
      });
      L.filter(function (v) {
        return v !== q;
      }).forEach(function (v, i) {
        PORTALS.push({
          x: o.x + 267,
          y: o.y + 559 + 146 * i,
          l: v.n + "으로",
          t: v.n,
          lv: "Lv." + v.lv + "~" + v.to,
          off: DF_OPEN ? 0 : 1,
          to: [v.o.x + DF_IN.x, v.o.y + DF_IN.y, v.n],
        });
      });
    });
  });
  /* 퀘스트: 처치 수 10·25·40·30(반복) */
  // prettier-ignore
  var QT = {
    mg: [["반짝이는 곡괭이", "고블린 광부 소탕", "광산의 폭탄꾼", "끝없는 광산 (반복)"], "광산 감독관 브론", "gorman", "hue-rotate(20deg) saturate(.9)", "감독관 퀘스트"],
    my: [["눈 속의 발자국", "설인 사냥", "설원의 포효", "끝없는 설원 (반복)"], "설산 사냥꾼 요른", "ethan", "hue-rotate(190deg) saturate(.5) brightness(1.2)", "사냥꾼 퀘스트"],
    mf: [["떨어진 깃털", "천둥 그리핀 사냥", "폭풍의 날개", "끝없는 절벽 (반복)"], "매사냥꾼 카야", "ethan", "hue-rotate(40deg) saturate(1.1)", "매사냥꾼 퀘스트"],
    oc: [["모래 위의 집게", "수정 게 잡기", "산호초의 껍데기", "끝없는 해안 (반복)"], "해안 어부 마린", "gorman", "hue-rotate(170deg) saturate(.8)", "어부 퀘스트"],
    op: [["녹슨 닻", "해골 해적 소탕", "유령선의 선원", "끝없는 난파선 (반복)"], "난파선 선장 그레이", "gorman", "saturate(.4) brightness(.95)", "선장 퀘스트"],
    oj: [["빛나는 촉수", "해파리 채집", "전기의 숲", "끝없는 해파리 숲 (반복)"], "해파리 학자 루미", "ethan", "hue-rotate(230deg) saturate(.8) brightness(1.1)", "학자 퀘스트"],
    om: [["노래하는 바다", "인어 달래기", "해초 숲의 노래", "끝없는 해초 숲 (반복)"], "해초 숲 파수꾼 시엘", "ethan", "hue-rotate(150deg) saturate(.8)", "파수꾼 퀘스트"],
    oa: [["어둠 속의 빛", "아귀 사냥", "심해의 이빨", "끝없는 협곡 (반복)"], "심해 잠수부 오토", "gorman", "hue-rotate(240deg) saturate(.6) brightness(.9)", "잠수부 퀘스트"],
    ot: [["바다의 창", "삼지창 기사 토벌", "신전의 수호자", "끝없는 신전 (반복)"], "신전 사제 네레아", "ethan", "hue-rotate(200deg) saturate(.7) brightness(1.1)", "사제 퀘스트"],
  };
  DFG.forEach(function (q) {
    var m = DF_MT[q.mt],
      a = QT[q.k];
    QD[q.k] = {
      list: [10, 25, 40, 30].map(function (n, i) {
        return { t: a[0][i], n: n, g: Math.round(n * m.g * 0.8), x: Math.round(n * m.xp * 0.5) };
      }),
      mon: [q.mt],
      lbl: q.n + " (" + DF_DIM[q.d].n + ")",
      title: a[4],
      off: DF_OPEN ? 0 : 1,
    };
    QPK[q.k] = [q.k + "i", q.k + "k"];
    P[q.k + "i"] = 0;
    P[q.k + "k"] = 0;
    NPCS.push({
      k: q.k,
      x: q.o.x + 384,
      y: q.o.y + 832,
      pre: a[2],
      name: a[1],
      lbl: a[1] + "와 대화 (F)",
      tint: a[3],
    });
    if (typeof QL_LV !== "undefined") {
      QL_LV[q.k] = q.lv;
      QL_ZN[q.k] = q.n;
    }
    if (typeof NT_ZN !== "undefined") NT_ZN[q.k] = q.n + " (Lv." + q.lv + "~" + q.to + ")";
  });
})();
/* 유적 1시 반 차원문 → 산 · 3시 → 바다 (그 차원 첫 사냥터 야영지) */
(function () {
  ["m", "o"].forEach(function (dk) {
    var gi = DF_DIM[dk].g,
      G = DR_GATES[gi],
      L = DFG.filter(function (q) {
        return q.d === dk;
      }),
      q = L[0],
      I = drGate(gi);
    G.t = DF_DIM[dk].n;
    G.l = DF_DIM[dk].n + "으로";
    G.lv = "Lv." + q.lv + "~" + L[L.length - 1].to;
    G.c = dk === "m" ? "g" : "b";
    G.off = DF_OPEN ? 0 : 1;
    G.to = [q.o.x + DF_IN.x, q.o.y + DF_IN.y, q.n];
    for (var i = 0; i < PORTALS.length; i++) {
      var p = PORTALS[i];
      if (Math.abs(p.x - Math.round(I.x)) < 2 && Math.abs(p.y - Math.round(I.y)) < 2) {
        p.t = G.t;
        p.l = G.l;
        p.lv = G.lv;
        p.c = G.c;
        p.off = G.off;
        p.to = G.to;
      }
    }
  });
})();

function dfZoneAt(x, y) {
  if (x < DFX || y < 0 || y >= DF_H) return null;
  var i = Math.floor((x - DFX) / 2200);
  var q = DFG[i];
  if (q && x < q.o.x + DF_W) return q;
  return null;
}
function dfCell(q, x, y) {
  var cx = Math.floor((x - q.o.x) / 8),
    cy = Math.floor((y - q.o.y) / 8);
  if (cx < 0 || cy < 0 || cx >= DF_MW || cy >= DF_MH) return false;
  var i = cy * DF_MW + cx;
  return (DF_BITS[q.k][i >> 3] >> (i & 7)) & 1;
}
/* 높이 (산 고원): 계단(3)은 어느 높이와도 이어짐 */
function dfHgt(q, x, y) {
  var H = DF_HGT[q.k];
  if (!H) return 0;
  var cx = Math.floor((x - q.o.x) / 8),
    cy = Math.floor((y - q.o.y) / 8);
  if (cx < 0 || cy < 0 || cx >= DF_MW || cy >= DF_MH) return 0;
  var i = cy * DF_MW + cx;
  return (H[i >> 2] >> ((i & 3) * 2)) & 3;
}
/* 두 자리가 서로 다른 높이인가 (절벽 위 몬스터 ↔ 아래 사람) — 유저 2026.12.19 "몬스터가 절벽 위에 있는데 아래에서 공격이 맞는 게 이상" */
function dfApart(ax, ay, bx, by) {
  var q = dfZoneAt(ax, ay);
  if (!q || !DF_HGT[q.k] || dfZoneAt(bx, by) !== q) return false;
  var a = dfHgt(q, ax, ay),
    b = dfHgt(q, bx, by);
  return a !== 3 && b !== 3 && a !== b;
}
/* 내 공격: 높이가 다르면 안 맞음 */
var dfCanHit0 = lootCanHit;
lootCanHit = function (m) {
  if (m && !MT[m.type].boss && dfApart(P.x, P.y, m.x, m.y)) {
    if (!dfCanHit0.t || performance.now() - dfCanHit0.t > 900) {
      dfCanHit0.t = performance.now();
      fx.push({ x: P.x, y: P.y - 34, t: 1, s: "높이가 달라서 닿지 않아요", c: "#ffb27a" });
    }
    return false;
  }
  return dfCanHit0(m);
};
/* 막히면 옆으로 비껴 가기 (비탈진 절벽·장식 끝에 걸려 멈추지 않게) */
var dfMove0 = move;
move = function (o, dx, dy, mb) {
  var x0 = o.x,
    y0 = o.y;
  dfMove0(o, dx, dy, mb);
  if (o !== P || o.x !== x0 || o.y !== y0 || !(dx || dy) || !dfZoneAt(o.x, o.y)) return;
  var A = [0.5, -0.5, 0.95, -0.95];
  for (var i = 0; i < A.length; i++) {
    var c = Math.cos(A[i]),
      sn = Math.sin(A[i]),
      nx = (dx * c - dy * sn) * 0.85,
      ny = (dx * sn + dy * c) * 0.85;
    if (!blocked(o.x + nx, o.y + ny, o.r)) {
      o.x += nx;
      o.y += ny;
      return;
    }
  }
};
/* 걸을 곳 밖은 막힘: 발 가운데 + 좌우·위아래 몸 끝 */
var dfBlocked0 = blocked;
blocked = function (x, y, r) {
  var q = dfZoneAt(x, y);
  if (q) {
    var rx = r * 0.7,
      ry = r * 0.4;
    if (
      !dfCell(q, x, y) ||
      !dfCell(q, x - rx, y) ||
      !dfCell(q, x + rx, y) ||
      !dfCell(q, x, y - ry) ||
      !dfCell(q, x, y + ry)
    )
      return true;
  }
  return dfBlocked0(x, y, r);
};
var dfGround0 = drawGround;
drawGround = function (cx, cy, vw, vh) {
  var q = dfZoneAt(P.x, P.y);
  if (!q || (typeof DSPEC !== "undefined" && DSPEC.on)) return dfGround0(cx, cy, vw, vh);
  g.fillStyle = DF_DIM[q.d].fill;
  g.fillRect(cx, cy, vw, vh);
  var im = q.img;
  if (im.complete && im.naturalWidth) {
    var x0 = Math.max(q.o.x, Math.floor(cx)),
      y0 = Math.max(q.o.y, Math.floor(cy)),
      x1 = Math.min(q.o.x + DF_W, Math.ceil(cx + vw)),
      y1 = Math.min(q.o.y + DF_H, Math.ceil(cy + vh));
    if (x1 > x0 && y1 > y0)
      g.drawImage(im, x0 - q.o.x, y0 - q.o.y, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
  }
};
var dfLabel0 = hubLabel;
hubLabel = function () {
  var q = dfZoneAt(P.x, P.y);
  if (q && !(typeof DSPEC !== "undefined" && DSPEC.on))
    return P.safe ? q.n + " 야영지 (안전지대)" : q.n + " (Lv." + q.lv + "~" + q.to + ")";
  return dfLabel0();
};
