"use strict";
/* 사냥터 활동 범위(SZ)를 그 사냥터 위·아래·오른쪽 끝까지 넓힘 (유저 2026.12.18 "사냥터 맨 위랑 맨 아래쪽이 안전지대 취급, 공격 못 함"):
   예전 SZ는 사냥터 사각형보다 위·아래·오른쪽이 48px씩 좁아서, 그 띠에서는 lootCanHit가 "몬스터가 올 수 없는 곳"으로 막았다.
   왼쪽(야영지 쪽) 시작은 그대로. 생성 자리는 spawn이 가장자리에서 60 떨어뜨림. 몬스터를 만들기 전에 해야 함 */
(function () {
  for (var k in SZ) {
    var s = SZ[k];
    if (!s) continue;
    var cx = s.x + s.w / 2,
      cy = s.y + s.h / 2;
    for (var i = 0; i < ZONES.length; i++) {
      var z = ZONES[i];
      if (!CAMPS[z.id] || cx < z.x || cx > z.x + z.w || cy < z.y || cy > z.y + z.h) continue;
      s.y = z.y + 4;
      s.h = z.h - 8;
      s.w = z.x + z.w - 4 - s.x;
      break;
    }
  }
})();
/* 보스 체력·공격력 1.1배 (유저 2026.12.19 "보스들 전체적으로 체력, 공격력 10% 높여줘"): MT 숫자는 그대로 두고 여기서 곱함.
   보스(boss:1)만, 졸개(nor: 드래곤 알·새끼, 해골·고블린 졸개)는 그대로. 보스 패턴 피해는 m.dmg 기준이라 같이 오르고, 경험치는 레벨로 계산이라 그대로 */
var BOSS_UP = 1.1;
/* 궁극기 나온 뒤 보스 체력 (유저 2026.12.21 "궁극기 땜에 dps가 말 안 되게 쌔짐"): 궁극기를 배울 수 있는 Lv.300 이상 보스만 체력 ×BOSS_ULT_HP (공격력은 그대로) */
/* 보스마다 공격력 배율 (유저 2026.12.27 "공격은 방어구 좀 맞추면 딱히 안아픔"): 그 레벨 사냥터 장비 +5로 보통 공격 한 대에 체력 15~18%,
   좋은 장비로도 10% 안팎이 되게 맞춤 (넘치는 방어를 덜 세는 것은 core.js bossDef). 체력은 그대로 */
var BOSS_DMG = {
  sking: 1.2, gbk: 1.6, lich: 1.7, boss: 1.55, ldr: 1.35, migiant: 1.25, okraken: 1.65, sdr: 1.65, ftree: 1.6, wbook: 2.1,
}; // prettier-ignore
var BOSS_ULT_LV = 300,
  BOSS_ULT_HP = 1.5,
  BOSS_STAT_HP = 1.15; /* 공격력 능력치가 생겨 딜이 오른 만큼 모든 보스 체력 (유저 2026.12.22 "이에 맞게 수치 밸런스 조정하자") */
Object.keys(MT).forEach(function (k) {
  var t = MT[k];
  if (!t.boss) return;
  /* 보스 경험치를 레벨로 다시 계산 (party-loot.js와 같은 식). 그 뒤에 로드되는 보스(수호룡·거인왕·크라켄)는
     MT의 임시 숫자(6만)가 그대로 남아 Lv.446이 수호룡을 잡아도 1레벨도 안 올랐음 (유저 2026.12.20) */
  var L = t.lv;
  t.xp = Math.round((5 * (xpNeed(L) + xpNeed(L + 1) + xpNeed(L + 2) + 0.5 * xpNeed(L + 3))) / 100) * 100;
  t.hp = Math.round(t.hp * BOSS_UP * BOSS_STAT_HP * (L >= BOSS_ULT_LV ? BOSS_ULT_HP : 1));
  t.dmg = Math.round(t.dmg * BOSS_UP * (BOSS_DMG[k] || 1));
});
/* 홀 없앰 (유저 2026.12.20): 힐러 무기(cls hea) → 같은 몬스터·같은 등급 마법사 지팡이. 모든 아이템이 만들어진 뒤라 여기서.
   드랍 표는 지팡이로 바꿔 넣고(무기 드랍 전체 확률은 그대로), 아이템·일반 장비 목록·사냥터 표에서는 지움.
   예전 기록의 홀은 loadInv가, 다른 사람(예전 버전) 드랍은 addItem·dropLoot·fitWeapon이 HEA2MAG로 바꿈 */
(function () {
  var ids = Object.keys(ITEMS);
  ids.forEach(function (id) {
    var it = ITEMS[id];
    if (it.t !== "w" || it.cls !== "hea") return;
    var to = ids.filter(function (j) {
      var w = ITEMS[j];
      return w.t === "w" && w.cls === "mag" && w.r === it.r && w.from === it.from;
    })[0];
    if (!to) to = "w_mag" + Math.min(5, it.r);
    HEA2MAG[id] = to;
  });
  Object.keys(DROPS).forEach(function (k) {
    (DROPS[k] || []).forEach(function (d) {
      if (HEA2MAG[d[0]]) d[0] = HEA2MAG[d[0]];
    });
  });
  for (var g in GEN)
    GEN[g] = GEN[g].filter(function (id) {
      return !HEA2MAG[id];
    });
  for (var z in ZI) if (ZI[z] && ZI[z].w) delete ZI[z].w.hea;
  for (var id in HEA2MAG) delete ITEMS[id];
})();
/* 시작: 모든 파일이 로드된 뒤 몬스터를 배치하고 게임 루프를 돌립니다 */
/* 사냥터 몬스터 경험치: 그 몬스터 레벨에서 xpKills(레벨)마리 잡으면 1레벨 (유저 2026.12.17 "처음엔 4마리에 1렙, 나중엔 좀 느려도 5마리에 1렙").
   Lv.1 4마리 → Lv.61 약 4.3 → Lv.121 약 4.5 → Lv.241 약 4.8 → Lv.341 5마리.
   경험치 배율 XP_GAIN을 곱한 뒤 값이 되게 나눠 둠. 보스·보스 졸개(nor)는 그대로. 용암 몬스터까지 MT에 다 들어온 뒤라 여기서 */
function xpKills(lv) {
  return 4 + Math.pow(Math.min(1, Math.max(0, (lv - 1) / 340)), 0.7);
}
/* 용암 사신은 Lv.341~500, 160레벨을 혼자 맡아서 다른 곳보다 오래 걸림(레벨당 평균 7.6마리) → 20% 덜 잡게 (2026.12.22 전체 밸런스) */
var XP_LONG = { lreaper: 0.8 };
Object.keys(MT).forEach(function (k) {
  var t = MT[k];
  if (!t.boss && !t.nor && t.lv)
    t.xp = Math.max(
      1,
      Math.ceil(xpNeed(t.lv) / (xpKills(t.lv) * (XP_LONG[k] || 1) * XP_GAIN)),
    ); /* 올림: 반올림하면 한 마리 더 필요할 때가 있음 */
});
for (var i = 0; i < 17; i++) spawn("slime");
for (i = 0; i < 17; i++) spawn("bslime");
for (i = 0; i < 17; i++) spawn("rslime");
for (i = 0; i < 21; i++) spawn("goblin");
for (i = 0; i < 20; i++) spawn("gknife");
for (i = 0; i < 17; i++) spawn("orc");
for (i = 0; i < 20; i++) spawn("skel");
for (i = 0; i < 17; i++) spawn("archer");
for (i = 0; i < 14; i++) spawn("sgiant");
for (i = 0; i < 10; i++) spawn("golem1");
for (i = 0; i < 9; i++) spawn("golem2");
for (i = 0; i < 9; i++) spawn("golem3");
/* 용암 사냥터 5곳 (lava-mobs.js) */
for (i = 0; i < 12; i++) spawn("lslime");
for (i = 0; i < 12; i++) spawn("lhound");
for (i = 0; i < 11; i++) spawn("lbeast");
for (i = 0; i < 10; i++) spawn("lgolem");
for (i = 0; i < 10; i++) spawn("lgarg");
for (i = 0; i < 10; i++) spawn("lreaper");
/* 천공의 섬 5곳 (sky-mobs.js) */
for (i = 0; i < 16; i++) spawn("sharpy"); /* 섬 1.3배라 몬스터도 늘림 (12·11·11 → 16·15·15) */
for (i = 0; i < 15; i++) spawn("streant");
for (i = 0; i < 15; i++) spawn("scloud");
for (i = 0; i < 15; i++) spawn("swind");
for (i = 0; i < 15; i++) spawn("sangel");
for (i = 0; i < 15; i++) spawn("swyrm");
/* 산 6곳 · 바다 6곳 (dim-fields.js) */
[
  "mminer",
  "myeti",
  "mgriff",
  "mboar",
  "mgoat",
  "mspider",
  "ocrab",
  "opirate",
  "ojelly",
  "omaid",
  "oangler",
  "otrident",
  /* 거꾸로 된 숲 · 별빛 도서관 */
  "fspore",
  "fvine",
  "fmoth",
  "froot",
  "wghost",
  "wgolem",
  "wlibr",
  "fstag",
  "fscorp",
  "wgrim",
  "wpanther",
  "wknight",
].forEach(function (t) {
  for (var k = 0; k < 15; k++) spawn(t);
});
spawn("boss");
spawn("sking");
spawn("lich");
spawn("gbk");
spawn("ldr");
spawn("sdr");
spawn("migiant");
spawn("okraken");
spawn("ftree");
spawn("wbook");

dxInit(); /* 도감에 넣을 아이템 목록 (dex.js): 옛 무기를 지운 뒤라 여기서 */
requestAnimationFrame(loop);
