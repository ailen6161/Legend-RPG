"use strict";
/* 천공의 섬 사냥터 3곳 (유저 2026.12.19 "아까 올린 몬스터들로 사냥터도 만들어주고, 이렇게 좀 복잡한 느낌" + 참고 그림 assets-src/sky-concept-src
   · "조형물도 다 만들었으니까 자연스럽게 활용" · "구상했던 모션이 아니라도 그림 보고 이렇게 하면 되겠다 하면 그 그림 써서 공격 패턴").
   - 차원의 유적 4시 반 차원문(dim-ruins.js DR_GATES[SKY_GATE=3]) → 수정 하피 섬 야영지. 야영지마다 유적 귀환 + 다른 섬 차원문
   - 섬 그림 img/sky_<구역>_bg.webp · 걸을 곳 · 큰 장식 자리 js/sky-data.js = tools/build-sky-isles.py (유저 시트 sky-tiles-a/b: 섬 밑 절벽은 시트 섬 조각을 잘라 붙임)
     큰 장식(나무·석상·기둥·정자·분수·수정)은 img/sky_o_*.png를 trees에 넣어 사람과 앞뒤가 맞게 그림(충돌은 걸을 곳 칸에 들어 있음)
   - 몬스터 = 용암 몬스터 틀(lava-mobs.js LVM·lvAI·lvFire·lvDrawMob) 그대로 + 새 특기 rain(목표 둘레 여러 곳에 떨어짐)·shot n(부채꼴 여러 발)
     그림 = tools/cut-sky-mobs.py → img/lv_<sh|st|sc>_<프레임>.png. 화상 없음(bn 0), 트렌트 가시 = 둔화 · 구름 정령 회오리 = 짧은 기절
   - 먼저 때려야 싸움(mobPassive: LVM), 공격력 × LV_DMG 그대로
   lava-mobs.js·dim-ruins.js 다음, main.js 앞에 로드 */
var SKY_OPEN = 1; /* 0이면 유적 차원문·사냥터 닫힘 */
var SKY_GATE = 3; /* 유적 차원문 자리(12시부터 시계 방향 45도씩): 4시 반 */
/* 크기: 처음 1600×1280 → 1.3배(SKY_S, 유저 2026.12.19 "공간이 너무 좁아서 사냥하기 불편"). 야영지 좌표는 처음 기준 숫자 × SKY_S(skS) */
var SKYX = 17100,
  SKY_S = 1.3,
  SKY_W = 2080,
  SKY_H = 1664;
function skS(v) {
  return Math.round(v * SKY_S);
}
/* 섬 6곳 (2026.12.19 바람 정령·아기 수정 용 → 섬 5곳, 같은 날 천사 석상 → "새 섬 하나 따로"): 섬마다 30레벨(유저 "1000렙에 맞추지 마, 30렙 기준", 지금은 Lv.1001~ → 아래 레벨 주석): 예전 Lv.501~680.
   마지막 아기 수정 용 섬 동쪽 끝 = 천상의 제단(보스 천상의 용, js/boss-sky.js) 가는 차원문 */
// prettier-ignore
var SKYG = [
  { k: "sh", mt: "sharpy", o: { x: SKYX, y: 0 }, n: "수정 하피 섬", lv: 1031, to: 1060, rgb: "150,190,255", bg: "img/sky_sh_bg.webp?v=d0c09455" },
  { k: "st", mt: "streant", o: { x: SKYX + 2200, y: 0 }, n: "수정 트렌트 섬", lv: 1061, to: 1090, rgb: "140,230,170", bg: "img/sky_st_bg.webp?v=c7b0abc7" },
  { k: "sc", mt: "scloud", o: { x: SKYX + 4400, y: 0 }, n: "구름 정령 섬", lv: 1001, to: 1030, rgb: "110,160,255", bg: "img/sky_sc_bg.webp?v=34523672" },
  { k: "sv", mt: "swind", o: { x: SKYX + 6600, y: 0 }, n: "바람 정령 섬", lv: 1091, to: 1120, rgb: "150,220,235", bg: "img/sky_sv_bg.webp?v=61c7314e" },
  { k: "sn", mt: "sangel", o: { x: SKYX + 8800, y: 0 }, n: "천사 석상 섬", lv: 1121, to: 1150, rgb: "245,225,170", bg: "img/sky_sn_bg.webp?v=517b2120" },
  { k: "sy", mt: "swyrm", o: { x: SKYX + 11000, y: 0 }, n: "수정 용의 둥지", lv: 1151, to: 1180, rgb: "170,190,255", bg: "img/sky_sy_bg.webp?v=819873d1" },
];
/* 레벨 순서로 (유저 2026.12.20: 구름 정령 · 하피 · 트렌트 · 바람 정령 · 천사 석상 · 아기 수정 용). 자리(o.x)는 그대로 */
SKYG.sort(function (a, b) {
  return a.lv - b.lv;
});
/* 보스 경기장 (사냥터 아님: 몬스터·퀘스트·야영지 없음) */
var SKY_ARENA = {
    k: "sd",
    o: { x: SKYX + 13200, y: 0 },
    n: "천상의 제단",
    lv: 1250,
    to: 1250,
    bg: "img/sky_sd_bg.webp?v=1d8acd58",
  },
  SKY_ALL = SKYG.concat([SKY_ARENA]);
// prettier-ignore
var SKY_MT = {
  sharpy: { name: "수정 하피", lv: 1031, hp: 22200, xp: 8000, g: 1670, dmg: 335, sp: 86, ad: 260, th: 74, r: 20, z: "sh" },
  streant: { name: "수정 트렌트", lv: 1061, hp: 24000, xp: 8700, g: 2090, dmg: 350, sp: 50, ad: 230, th: 86, r: 24, z: "st" },
  scloud: { name: "구름 정령", lv: 1001, hp: 20400, xp: 7300, g: 1250, dmg: 320, sp: 72, ad: 260, th: 60, r: 20, z: "sc" },
  swind: { name: "바람 정령", lv: 1091, hp: 25800, xp: 9400, g: 2400, dmg: 365, sp: 78, ad: 260, th: 72, r: 20, z: "sv" },
  sangel: { name: "천사 석상", lv: 1121, hp: 26700, xp: 9700, g: 2550, dmg: 372, sp: 66, ad: 250, th: 80, r: 22, z: "sn" },
  swyrm: { name: "아기 수정 용", lv: 1151, hp: 27600, xp: 10100, g: 2700, dmg: 380, sp: 74, ad: 250, th: 70, r: 22, z: "sy" },
};
/* 레벨 (유저 2026.12.19 "신규 차원 몬스터 시작 레벨 500부터, 첫 번째 차원은 500렙까지, 두 번째 차원은 1000렙, 세 번째 차원은 1500렙")
   → 처음엔 Lv.501~1000을 섬마다 나눴다가 유저 "1000렙에 맞추지 마, 30렙 기준으로(501~530, 531~560 …), 2번째 차원 최종 보스는 권장 750렙,
     만렙 상한은 일단 1000렙(3번째 차원 만들 것)" → 섬 6곳 501~680 · 천상의 수호룡 Lv.750
   → 다시 유저 2026.12.19 "산 갔다가 바다 갔다가 하늘: 산 750렙 · 바다 1000렙 · 하늘 1250렙까지, 하늘은 1001렙부터 30렙씩"
     → 섬 6곳 1001~1180 · 천상의 수호룡 Lv.1250 · LV_MAX(core.js) 1250. 산(501~750)·바다(751~1000)는 아직 없음.
   실제 체력·공격력: 용암 사신(Lv.341)까지의 곡선(MOB_BAL) 끝 기울기(레벨당 체력 +126 · 공격 +6.7)로 곧게 이어서 (전용 장비가 생기면 다시 맞춤) */
function skyBal(lv) {
  /* 공격력은 Lv.700부터 조금씩 더(Lv.1001 ×1.35 · 1560 ×2): 뒤로 갈수록 방어가 세져서 같은 레벨 한 대가 체력의 7% → 2%로 줄었음 (유저 2026.12.24 "전체적으로 밸런스") */
  return [
    Math.round((26840 + 126 * (lv - 361)) / 10) * 10,
    Math.round((1205 + 6.7 * (lv - 361)) * (1 + Math.max(0, lv - 700) / 860)),
  ];
}
MOB_BAL.sharpy = skyBal(1031);
MOB_BAL.streant = skyBal(1061);
MOB_BAL.scloud = skyBal(1001);
MOB_BAL.swind = skyBal(1091);
MOB_BAL.sangel = skyBal(1121);
MOB_BAL.swyrm = skyBal(1151);
/* 특기 (그림을 보고 정함):
   하피 = 수정 깃털 세 갈래(shot n) · 바람 초승달 베기 돌진(dash) · 수정 비(rain: 목표 둘레 4곳에 수정 솟음)
   트렌트 = 수정 덩굴 가시(erupt, 둔화) · 뿌리 폭발(slam, 둘레) · 나뭇잎 돌풍(shot)
   구름 정령 = 공기 덩어리(shot) · 돌풍 숨결(breath) · 회오리 셋(rain, 짧은 기절)
   바람 정령 = 바람 구슬 다섯 갈래(shot n 5) · 큰 회오리(erupt, 기절) · 폭풍 회전(slam, 둘레 빛 고리)
   천사 석상 = 깃털 세 갈래(shot n 3) · 날개 돌진(dash) · 빛의 낙인(rain: 목표 둘레 4곳 금빛 원, 기절) · 날개 회오리(slam, 둘레 빛 고리)
   아기 수정 용 = 수정 숨결(shot n 3) · 초승달 물기 돌진(dash) · 수정 가시 솟음(rain: 목표 둘레 3곳) */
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
  swind: { p: "sv", bn: 0, mel: "blow", idle: ["i0", "i1", "i2", "i3"], s: [
    { k: "shot", T: 0.55, A: 0.3, cd: 4.5, rmin: 0, rmax: 340, dm: 0.7, tf: "cast", af: "blow", pk: "lv_sv_proj", ps: 320, hr: 13, n: 5, spr: 0.26 },
    { k: "erupt", T: 0.9, A: 0.5, cd: 6, rmin: 0, rmax: 300, dm: 1.35, R: 70, tf: "cast", af: "spin", fk: "lv_sv_torn", su: 0.8 },
    { k: "slam", T: 0.85, A: 0.5, cd: 6.5, rmin: 0, rmax: 120, dm: 1.3, R: 132, tf: "cast", af: "spin", fk: "lv_sv_ring" },
  ] },
  sangel: { p: "sn", bn: 0, mel: "swing", idle: ["i0", "i1", "i2", "i3"], s: [
    { k: "shot", T: 0.55, A: 0.3, cd: 4.5, rmin: 0, rmax: 330, dm: 0.78, tf: "cast", af: "cast", pk: "lv_sn_proj", ps: 300, hr: 13, n: 3, spr: 0.28 },
    { k: "dash", T: 0.65, A: 0.4, cd: 5.5, rmin: 0, rmax: 240, dm: 1.28, L: 260, w: 54, tf: "wing", af: "dash" },
    { k: "rain", T: 1.05, A: 0.5, cd: 7, rmin: 0, rmax: 300, dm: 1.25, R: 52, n: 4, d: 90, tf: "holy", af: "holy", fk: "lv_sn_burst", su: 0.6 },
    { k: "slam", T: 0.85, A: 0.5, cd: 6.5, rmin: 0, rmax: 120, dm: 1.3, R: 130, tf: "wing", af: "spin", fk: "lv_sn_ring" },
  ] },
  swyrm: { p: "sy", bn: 0, mel: "bite", idle: ["i0", "i1", "i2", "i3"], s: [
    { k: "shot", T: 0.55, A: 0.3, cd: 4.5, rmin: 0, rmax: 330, dm: 0.8, tf: "cast", af: "shot", pk: "lv_sy_proj", ps: 310, hr: 14, n: 3, spr: 0.22 },
    { k: "dash", T: 0.6, A: 0.4, cd: 5.5, rmin: 0, rmax: 240, dm: 1.3, L: 260, w: 56, tf: "cast", af: "dash" },
    { k: "rain", T: 1.0, A: 0.45, cd: 7, rmin: 0, rmax: 300, dm: 1.25, R: 52, n: 3, d: 92, tf: "cast", af: "bite", fk: "lv_sy_spike", sl: 1.2 },
  ] },
});
var SKYZ = {}; /* 구역 id → SKYG 줄 */
var SKY_IN = { x: skS(120), y: skS(760) }; /* 섬에 도착하는 자리 (구역 왼쪽 위 기준, 야영지 안) */
LV_KRGB.sh = "150,190,255";
LV_KRGB.st = "120,230,160";
LV_KRGB.sc = "120,170,255";
LV_KRGB.sv = "150,230,240";
LV_KRGB.sy = "170,200,255";
LV_KRGB.sn = "255,235,180";
LV_KDIR.lv_sy_proj = 0; /* 수정 숨결: 오른쪽으로 날아가는 그림 */
LV_KDIR.lv_sh_proj = -Math.PI / 4; /* 수정 깃털: 그림이 ↘ 대각선 */
LV_KDIR.lv_sn_proj = (3 * Math.PI) / 4; /* 천사 깃털: 그림 끝이 ↖ */
LV_KDIR.lv_st_proj = 0; /* 나뭇잎 돌풍: 오른쪽으로 날아가는 그림 */
W = Math.max(W, SKY_ARENA.o.x + SKY_W + 100);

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
    sv: ["blow", "cast", "hurt", "pill", "proj", "ring", "spin", "torn"],
    sy: ["bite", "burst", "cast", "dash", "fount", "hurt", "proj", "ring", "shot", "spike"],
    sn: ["burst", "cast", "dash", "holy", "hurt", "proj", "ring", "seal", "spin", "swing", "wing"],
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
  SKY_ALL.forEach(function (q, qi) {
    var o = q.o,
      D = SKY_DATA[q.k];
    SKYZ[q.k] = q;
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
    if (q.mt) {
      MT[q.mt] = SKY_MT[q.mt];
      MT[q.mt].span = (q.to || q.lv + 29) - q.lv;
      SZ[q.k] = { x: o.x + skS(330), y: o.y + 48, w: SKY_W - skS(330) - 50, h: SKY_H - 96 };
      CAMPS[q.k] = { x: o.x + skS(20), y: o.y + skS(400), w: skS(310), h: skS(480) };
    }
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
    SKY_ALL.forEach(function (q) {
      ZONE_OFF[q.k] = 1;
    });
  /* 야영지: 유적 귀환 · 다른 다섯 섬 차원문 (오른쪽에 세로로 다섯, 퀘스트 NPC는 그 오른쪽, 도착 자리 SKY_IN은 왼쪽 아래) */
  var g1 = drGate(SKY_GATE),
    back = {
      x: Math.round(DR_C.x + (DR_GR - 95) * Math.cos(g1.a)),
      y: Math.round(DR_C.y + (DR_GR - 95) * Math.sin(g1.a)),
    };
  SKYG.forEach(function (q, qi) {
    var o = q.o;
    PORTALS.push({
      x: o.x + skS(110),
      y: o.y + skS(640),
      l: "차원의 유적으로",
      t: "귀환",
      c: "p",
      to: [back.x, back.y, "차원의 유적"],
    });
    /* 다른 섬 차원문은 없앰 (유저 2026.12.20 "안전지대에 귀환 포탈만") → 입구 방 룬 타일로 */
  });
  /* 퀘스트: 처치 수 10·25·40·30(반복) */
  // prettier-ignore
  var QT = {
    sh: [["하늘의 깃털", "수정 하피 토벌", "폭풍 날개", "끝없는 하늘 (반복)"], "하늘 순례자 엘라", "ethan", "hue-rotate(180deg) saturate(.9) brightness(1.1)", "순례자 퀘스트"],
    st: [["움직이는 숲", "수정 트렌트 벌목", "고목의 분노", "끝없는 숲 (반복)"], "숲의 정원사 토린", "gorman", "hue-rotate(70deg) saturate(1.2)", "정원사 퀘스트"],
    sc: [["떠도는 구름", "구름 정령 사냥", "폭풍의 눈", "끝없는 구름 (반복)"], "구름 관측자 미라", "ethan", "hue-rotate(200deg) saturate(.6) brightness(1.2)", "관측자 퀘스트"],
    sv: [["바람의 속삭임", "바람 정령 잠재우기", "폭풍의 춤", "끝없는 바람 (반복)"], "바람지기 세린", "gorman", "hue-rotate(150deg) saturate(.7) brightness(1.15)", "바람지기 퀘스트"],
    sn: [["깨어난 석상", "천사 석상 부수기", "신전의 파수꾼", "끝없는 신전 (반복)"], "신전 사제 루시엘", "ethan", "hue-rotate(20deg) saturate(.5) brightness(1.25)", "사제 퀘스트"],
    sy: [["반짝이는 비늘", "아기 수정 용 길들이기", "둥지의 수호자", "끝없는 둥지 (반복)"], "용 연구가 아르덴", "ethan", "hue-rotate(220deg) saturate(.8) brightness(1.05)", "연구가 퀘스트"],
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
      x: q.o.x + skS(295),
      y: q.o.y + skS(640),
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
/* 유적 4시 반 차원문 → 수정 하피 섬 (2026.12.19 유저: 시계 방향으로 용암 → 산 → 바다 → 하늘) */
(function () {
  var G = DR_GATES[SKY_GATE],
    q = SKYG[0],
    I = drGate(SKY_GATE);
  G.lv = "Lv." + SKYG[0].lv + "~" + SKYG[SKYG.length - 1].to;
  G.c = "b";
  G.off = SKY_OPEN ? 0 : 1;
  G.to = [q.o.x + SKY_IN.x, q.o.y + SKY_IN.y, q.n];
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
  if (x < SKYX || y < 0 || y >= SKY_H) return null;
  for (var i = 0; i < SKY_ALL.length; i++) {
    var o = SKY_ALL[i].o;
    if (x >= o.x && x < o.x + SKY_W) return SKY_ALL[i];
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
  if (q && !(typeof DSPEC !== "undefined" && DSPEC.on)) {
    if (!q.mt) return q.n + " (보스 · 천상의 수호룡 Lv." + q.lv + ")";
    return P.safe ? q.n + " 야영지 (안전지대)" : q.n + " (Lv." + q.lv + "~" + q.to + ")";
  }
  return skyLabel0();
};
