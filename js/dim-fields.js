"use strict";
/* 산(Lv.501~750) · 바다(Lv.751~1000) 사냥터 (유저 그림 2026.12.19: 몬스터 9종 + 타일 시트, "아이템이랑 배경 몇 개는 아직 못 만들었으니 간단하게, 너가 만들어서 굳이 붙이지 말고")
   - 순서: 용암(~500) → 산 → 바다 → 천공의 섬(1001~). 사냥터마다 30레벨.
     산 = 바위 멧돼지 501 · 산양 수인 531 · 고블린 광부 561 · 서리 거미 591 · 설인 621 · 천둥 그리핀 651~680 (+ 보스 서리 거인왕 750, 차원문은 그리핀 절벽 끝) / 바다 = 수정 게 751 · 해파리 781 · 해골 해적 811 · 인어 841 · 아귀 871 · 삼지창 기사 901 (+ 크라켄 1000). 2026.12.20 유저가 순서를 바꿈
   - 차원의 유적 1시 반 차원문(DR_GATES[1]) → 고블린 광산 야영지 · 3시(DR_GATES[2]) → 산호초 해안 야영지. 야영지마다 유적 귀환 + 같은 차원 다른 사냥터 차원문
   - 바닥 그림 img/df_<구역>_bg.webp · 걸을 곳 · 장식 자리 js/df-data.js = tools/build-dim-fields.py (유저 시트의 타일·장식만 씀, 산은 시트 b처럼 층진 언덕·절벽·계단)
   - 몬스터 = 용암 몬스터 틀(lava-mobs.js LVM·lvAI·lvDrawMob) 그대로, 그림 = tools/cut-dim-mobs.py → img/lv_<p>_<프레임>.png. 먼저 때려야 싸움, 체력·공격력 = skyBal(lv)
   - 전용 장비·재료는 아직 없음(유저 그림이 오면) → 드랍은 일반 장비 덤 4·5등급(ZG)
   sky-mobs.js 다음, boss-sky.js 앞에 로드 */
/* 받침 따라 "으로" / "로" (받침 없거나 ㄹ이면 "로"): "서리 거미 둥지로" · "빙하로" */
function dfRo(s) {
  var c = s.charCodeAt(s.length - 1) - 0xac00;
  return c < 0 || c > 11171 || c % 28 === 0 || c % 28 === 8 ? "로" : "으로";
}
var DF_OPEN = 1; /* 0이면 유적 차원문·사냥터 닫힘 */
var DFX = 32600,
  DFX2 = 60400 /* 새 산 사냥터 (산 · 바다 · 하늘 입구 방 뒤) */,
  DFX3 = 67000 /* 거꾸로 된 숲 · 별빛 도서관 (nd-data.js). 보스 경기장 앞 82400은 떠다니는 서가 */,
  DFX4 = 100000 /* 2026.12.27 숲 · 도서관 새 사냥터 네 곳 (숨은 방 secret.js 뒤) */,
  DF_W = 2080,
  DF_H = 1664;
// prettier-ignore
var DFG = [
  { k: "mg", d: "m", mt: "mminer", n: "고블린 광산", lv: 561, rgb: "230,170,90" },
  { k: "my", d: "m", mt: "myeti", n: "설인의 설원", lv: 621, rgb: "170,210,255" },
  { k: "mf", d: "m", mt: "mgriff", n: "천둥 그리핀 절벽", lv: 651, rgb: "250,220,110" },
  /* 2026.12.20 새 산 사냥터 3곳: 원래 사냥터 좌표가 안 바뀌게 맨 뒤(하늘 입구 방 다음, DFX2)에 놓음 */
  { k: "mw", d: "m", mt: "mboar", n: "바위 멧돼지 숲", lv: 501, rgb: "200,170,130", x: DFX2 },
  { k: "mk", d: "m", mt: "mgoat", n: "산양 수인 협곡", lv: 531, rgb: "220,190,150", x: DFX2 + 2200 },
  { k: "ms", d: "m", mt: "mspider", n: "서리 거미 둥지", lv: 591, rgb: "140,200,255", x: DFX2 + 4400 },
  { k: "oc", d: "o", mt: "ocrab", n: "산호초 해안", lv: 751, rgb: "120,210,255" },
  { k: "op", d: "o", mt: "opirate", n: "난파선 무덤", lv: 811, rgb: "120,190,255" },
  { k: "oj", d: "o", mt: "ojelly", n: "해파리 숲", lv: 781, rgb: "170,150,255" },
  { k: "om", d: "o", mt: "omaid", n: "해초 숲 유적", lv: 841, rgb: "110,220,230" },
  { k: "oa", d: "o", mt: "oangler", n: "심해 협곡", lv: 871, rgb: "150,110,255" },
  { k: "ot", d: "o", mt: "otrident", n: "가라앉은 신전", lv: 901, rgb: "110,170,255" },
  /* 거꾸로 된 숲 (다섯 번째 차원) · 별빛 도서관 (여섯 번째 차원), 유저 그림 2026.12.24 */
  { k: "fs", d: "f", mt: "fspore", n: "포자 버섯 숲", lv: 1251, rgb: "255,110,90", x: DFX3 },
  { k: "fv", d: "f", mt: "fvine", n: "덩굴 그늘", lv: 1281, rgb: "190,60,70", x: DFX3 + 2200 },
  { k: "fm", d: "f", mt: "fmoth", n: "꿈나방 꽃밭", lv: 1311, rgb: "255,190,110", x: DFX3 + 4400 },
  { k: "fg", d: "f", mt: "froot", n: "뿌리 절벽", lv: 1341, rgb: "255,170,60", x: DFX3 + 6600 },
  { k: "wg", d: "w", mt: "wghost", n: "별빛 거리", lv: 1501, rgb: "160,200,255", x: DFX3 + 8800 },
  { k: "wo", d: "w", mt: "wgolem", n: "천구의 전당", lv: 1531, rgb: "120,190,255", x: DFX3 + 11000 },
  { k: "wl", d: "w", mt: "wlibr", n: "타락한 서고", lv: 1561, rgb: "255,90,90", x: DFX3 + 13200 },
  /* 2026.12.27 숲 · 도서관 남은 자리 다섯 곳 */
  { k: "fd", d: "f", mt: "fstag", n: "붉은 잎 초원", lv: 1371, rgb: "255,190,90", x: DFX4 },
  { k: "fa", d: "f", mt: "fscorp", n: "호박 고치 굴", lv: 1401, rgb: "255,160,40", x: DFX4 + 2200 },
  { k: "wb", d: "w", mt: "wgrim", n: "떠다니는 서가", lv: 1591, rgb: "190,120,255", x: DFX3 + 15400 },
  { k: "wi", d: "w", mt: "wpanther", n: "잉크 서고", lv: 1621, rgb: "255,80,90", x: DFX4 + 4400 },
  { k: "wk", d: "w", mt: "wknight", n: "멈춘 시계탑", lv: 1651, rgb: "255,215,110", x: DFX4 + 6600 },
];
var DF_N0 = 0; /* x를 따로 안 준 사냥터 수 = 예전 9곳 (보스 경기장 DFA_X 자리) */
DFG.forEach(function (q) {
  q.to = q.lv + 29;
  q.o = { x: q.x || DFX + 2200 * DF_N0++, y: 0 };
  q.bg = "img/df_" + q.k + "_bg.webp";
});
/* 레벨 순서로 (유저 2026.12.20 순서 바꿈: 산 = 멧돼지 · 수인 · 광산 · 거미 · 설인 · 그리핀 / 바다 = 게 · 해파리 · 해적 · 인어 · 아귀 · 기사).
   자리(o.x)는 위에서 예전 순서로 정했으니 그대로 → 입구 방 룬 타일 · 여행 카드 · 개발자 이동이 레벨 순서를 따름 */
DFG.sort(function (a, b) {
  return a.lv - b.lv;
});
var DF_BG = {
  mg: "img/df_mg_bg.webp?v=2b2dea89",
  my: "img/df_my_bg.webp?v=bb23398e",
  mf: "img/df_mf_bg.webp?v=e1a2a1ba",
  mw: "img/df_mw_bg.webp?v=27dbe8a3",
  mk: "img/df_mk_bg.webp?v=e23abb16",
  ms: "img/df_ms_bg.webp?v=bc6f9069",
  oc: "img/df_oc_bg.webp?v=e6d8f82b",
  op: "img/df_op_bg.webp?v=4e7fc404",
  oj: "img/df_oj_bg.webp?v=5e99df33",
  om: "img/df_om_bg.webp?v=507bd33c",
  oa: "img/df_oa_bg.webp?v=56ba7344",
  ot: "img/df_ot_bg.webp?v=680f927b",
  fs: "img/df_fs_bg.webp?v=2d2d9c77",
  fv: "img/df_fv_bg.webp?v=8f2b83ee",
  fm: "img/df_fm_bg.webp?v=b7e72de9",
  fg: "img/df_fg_bg.webp?v=f0de000f",
  wg: "img/df_wg_bg.webp?v=d417fa37",
  wo: "img/df_wo_bg.webp?v=9c95e1a7",
  wl: "img/df_wl_bg.webp?v=cd475204",
  fd: "img/df_fd_bg.webp?v=48c10212",
  fa: "img/df_fa_bg.webp?v=832af0f5",
  wb: "img/df_wb_bg.webp?v=65e6200e",
  wi: "img/df_wi_bg.webp?v=cc2b05fc",
  wk: "img/df_wk_bg.webp?v=615dc606",
};
var DF_DIM = {
  m: { n: "산", g: 1, fill: "#2a2e3a", c: "g" },
  o: { n: "바다", g: 2, fill: "#0e2a4a", c: "b" },
  f: { n: "거꾸로 된 숲", g: 4, fill: "#0c1712", c: "r" },
  w: { n: "별빛 도서관", g: 5, fill: "#0b0f22", c: "b" },
};
// prettier-ignore
var DF_MT = {
  mminer: { name: "고블린 광부", lv: 561, hp: 13800, xp: 4600, g: 720, dmg: 210, sp: 78, ad: 250, th: 64, r: 18, z: "mg" },
  myeti: { name: "설인", lv: 621, hp: 15000, xp: 5200, g: 800, dmg: 230, sp: 62, ad: 240, th: 80, r: 24, z: "my" },
  mgriff: { name: "천둥 그리핀", lv: 651, hp: 15500, xp: 5500, g: 840, dmg: 240, sp: 84, ad: 260, th: 76, r: 22, z: "mf" },
  mboar: { name: "바위 멧돼지", lv: 501, hp: 12000, xp: 4000, g: 640, dmg: 190, sp: 86, ad: 250, th: 60, r: 22, z: "mw" },
  mgoat: { name: "산양 수인", lv: 531, hp: 13000, xp: 4300, g: 680, dmg: 200, sp: 80, ad: 260, th: 76, r: 18, z: "mk" },
  mspider: { name: "서리 거미", lv: 591, hp: 14500, xp: 4900, g: 760, dmg: 220, sp: 82, ad: 250, th: 66, r: 24, z: "ms" },
  ocrab: { name: "수정 게", lv: 751, hp: 16000, xp: 5800, g: 950, dmg: 250, sp: 64, ad: 240, th: 56, r: 22, z: "oc" },
  opirate: { name: "해골 해적", lv: 811, hp: 17200, xp: 6200, g: 1030, dmg: 270, sp: 76, ad: 260, th: 68, r: 18, z: "op" },
  ojelly: { name: "해파리", lv: 781, hp: 16600, xp: 6000, g: 990, dmg: 260, sp: 58, ad: 250, th: 64, r: 20, z: "oj" },
  omaid: { name: "인어", lv: 841, hp: 17800, xp: 6400, g: 1070, dmg: 280, sp: 70, ad: 260, th: 70, r: 18, z: "om" },
  oangler: { name: "아귀", lv: 871, hp: 18400, xp: 6600, g: 1110, dmg: 290, sp: 72, ad: 250, th: 62, r: 22, z: "oa" },
  otrident: { name: "삼지창 기사", lv: 901, hp: 19000, xp: 6800, g: 1150, dmg: 300, sp: 80, ad: 260, th: 74, r: 18, z: "ot" },
  fspore: { name: "포자 슬라임", lv: 1251, hp: 25000, xp: 9000, g: 1700, dmg: 400, sp: 74, ad: 250, th: 54, r: 18, z: "fs" },
  fvine: { name: "덩굴 암살자", lv: 1281, hp: 25600, xp: 9200, g: 1760, dmg: 410, sp: 88, ad: 260, th: 72, r: 18, z: "fv" },
  fmoth: { name: "꿈나방", lv: 1311, hp: 26200, xp: 9400, g: 1820, dmg: 420, sp: 80, ad: 260, th: 62, r: 20, z: "fm" },
  froot: { name: "뿌리 거인", lv: 1341, hp: 26800, xp: 9600, g: 1880, dmg: 430, sp: 60, ad: 240, th: 84, r: 24, z: "fg" },
  wghost: { name: "별빛 유령", lv: 1501, hp: 30000, xp: 10800, g: 2200, dmg: 480, sp: 78, ad: 260, th: 72, r: 18, z: "wg" },
  wgolem: { name: "천구의 골렘", lv: 1531, hp: 30600, xp: 11000, g: 2260, dmg: 490, sp: 64, ad: 250, th: 82, r: 22, z: "wo" },
  wlibr: { name: "타락한 사서", lv: 1561, hp: 31200, xp: 11200, g: 2320, dmg: 500, sp: 74, ad: 260, th: 80, r: 18, z: "wl" },
  fstag: { name: "버섯뿔 사슴", lv: 1371, hp: 27400, xp: 9800, g: 1940, dmg: 440, sp: 90, ad: 270, th: 96, r: 24, z: "fd" },
  fscorp: { name: "호박 전갈", lv: 1401, hp: 28000, xp: 10000, g: 2000, dmg: 450, sp: 66, ad: 260, th: 80, r: 24, z: "fa" },
  wgrim: { name: "움직이는 마도서", lv: 1591, hp: 31800, xp: 11400, g: 2380, dmg: 510, sp: 80, ad: 260, th: 74, r: 18, z: "wb" },
  wpanther: { name: "잉크 표범", lv: 1621, hp: 32400, xp: 11600, g: 2440, dmg: 520, sp: 94, ad: 270, th: 66, r: 22, z: "wi" },
  wknight: { name: "모래시계 기사", lv: 1651, hp: 33000, xp: 11800, g: 2500, dmg: 530, sp: 68, ad: 260, th: 94, r: 20, z: "wk" },
};
Object.keys(DF_MT).forEach(function (t) {
  MOB_BAL[t] = skyBal(DF_MT[t].lv);
  /* 숲·도서관은 체력 덤: 세트·레벨 공격력까지 합친 딜이 곧은 선보다 빨리 올라서 (Lv.1251 ×1.09 · 1590 ×1.5), 유저 "완만하게 증가" */
  if (DF_MT[t].lv > 1180) MOB_BAL[t][0] = Math.round(MOB_BAL[t][0] * (1 + (DF_MT[t].lv - 1180) / 820));
  ZG[t] = [
    9, 9,
  ]; /* 전용 장비(core.js ZI)만 떨어뜨림 — 일반 장비 덤 없음(유저 2026.12.20 "다른 거 떨구지 말고") */
});
/* 특기 (그림을 보고 정함):
   고블린 광부 = 광차 돌진(dash) · 시한 폭탄(erupt) · 곡괭이 내려찍기 → 돌 가시(slam, 둔화)
   설인 = 눈덩이(shot) · 포효(slam, 짧은 기절) · 눈사태 얼음 솟음(erupt, 둔화)
   천둥 그리핀 = 급강하 돌진(dash) · 낙뢰(rain 4곳, 짧은 기절) · 날개 돌풍(slam)
   바위 멧돼지 = 돌진(dash) · 땅 구르기(dash, 짧은 기절) · 돌 튀기기(shot)
   산양 수인 = 뿔 돌진(dash, 짧은 기절) · 바위 던지기(shot) · 바위 가시 솟음(erupt, 둔화) · 대지 충격(slam)
   서리 거미 = 얼음 파편 세 갈래(shot) · 거미줄 비(rain 3곳, 둔화) · 얼음 폭발(slam, 짧은 기절) · 얼음 가시(erupt)
   수정 게 = 물 초승달 세 갈래(shot) · 회전 돌진(dash) · 얼음 가시(erupt, 둔화)
   해골 해적 = 권총(shot) · 닻 휘두르기 돌진(dash) · 유령 해골(rain 3곳, 짧은 기절)
   해파리 = 전기 구슬 세 갈래(shot) · 전기 소용돌이(slam, 기절) · 얼음 가시(rain, 둔화)
   인어 = 물 구슬(shot) · 물결(breath) · 매혹의 하트(rain, 기절) · 물기둥(erupt)
   아귀 = 어둠 구슬(shot) · 물어뜯기 돌진(dash) · 미끼 번개(rain 4곳, 기절) · 소용돌이(slam)
   삼지창 기사 = 물 창 세 갈래(shot) · 찌르기 돌진(dash) · 물기둥(erupt) · 회전 베기(slam)
   (거꾸로 된 숲 · 별빛 도서관은 걷기 6장 · 때리는 동작 여러 장 · 쓰러지는 4장이 있어서 mv·idle·mel·tf·af에 그림 목록을 씀)
   포자 슬라임 = 뛰어올라 덮치기(dive) · 포자 뿜기(slam, 둔화) · 버섯 던지기(shot)
   덩굴 암살자 = 땅속 기습(dive, 높이 안 뜸, 기절) · 덩굴 베기 돌진(dash) · 가시 덩굴(erupt, 둔화) · 가시 창 세 갈래(shot)
   꿈나방 = 꿈가루 세 갈래(shot) · 급강하 돌진(dash) · 졸린 꽃가루(rain, 기절) · 날갯바람(slam, 둔화)
   뿌리 거인 = 내려찍기(slam) · 뿌리 솟음(erupt, 둔화) · 바위 던지기(shot) · 지진(rain)
   버섯뿔 사슴 = 뿔 돌진(ram: 나무 · 벽에 박으면 2초 기절) · 포자 울음(slam, 둔화) · 포자 비(rain)
   호박 전갈 = 호박 침(lob: 맞으면 1초 갇힘 + 끈적한 웅덩이) · 집게 돌진(dash) · 체력 절반에 호박 껍질(shell)
   움직이는 마도서 = 도는 광선(sweep) · 종이 날리기(shot 5장) · 물기(dash) · 잉크 비(rain, 둔화)
   잉크 표범 = 잉크 숨기(sink: 부글거리는 웅덩이에서 튀어나옴) · 꼬리 붓질(fan, 둔화) · 할퀴기 돌진(dash)
   모래시계 기사 = 느린 시간(slam, 공격 속도 느려짐) · 시곗바늘(shot) · 찌르기 돌진(dash) · 모래 기둥(rain) · 체력 절반에 되감기(rew)
   별빛 유령 = 등불 휘두르기(slam) · 별 혜성 세 갈래(shot) · 별똥별(rain, 기절) · 사라졌다 나타나기(dive)
   천구의 골렘 = 고리 돌진(dash) · 회전 고리(slam) · 행성 던지기(shot) · 톱니 솟음(erupt, 둔화)
   타락한 사서 = 깃펜 세 자루(shot) · 잉크 획(dash) · 금서 열기(rain, 기절) · 책 내려치기(slam, 둔화) */
var DF_M6 = ["m0", "m1", "m2", "m3", "m4", "m5"];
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
  mboar: { p: "mw", bn: 0, mel: "rush1", idle: ["i0", "i1", "i2", "i3"], s: [
    { k: "dash", T: 0.65, A: 0.4, cd: 5.5, rmin: 0, rmax: 260, dm: 1.3, L: 300, w: 60, tf: "rush0", af: "rush" },
    { k: "dash", T: 0.75, A: 0.5, cd: 7, rmin: 0, rmax: 240, dm: 1.25, L: 260, w: 72, tf: "roll0", af: "roll", su: 0.5 },
    { k: "shot", T: 0.6, A: 0.35, cd: 4.5, rmin: 0, rmax: 330, dm: 1.0, tf: "dig", af: "kick", pk: "lv_mw_rock", ps: 300, hr: 15 },
  ] },
  mgoat: { p: "mk", bn: 0, mel: "rush1", idle: ["i0", "i1", "i2", "i3"], s: [
    { k: "dash", T: 0.65, A: 0.4, cd: 5.5, rmin: 0, rmax: 250, dm: 1.35, L: 280, w: 56, tf: "rush0", af: "rush", su: 0.5 },
    { k: "shot", T: 0.6, A: 0.35, cd: 4.5, rmin: 0, rmax: 340, dm: 1.0, tf: "wind", af: "throw", pk: "lv_mk_rock", ps: 300, hr: 15 },
    { k: "erupt", T: 0.9, A: 0.45, cd: 6, rmin: 0, rmax: 300, dm: 1.35, R: 70, tf: "hold", af: "rush1", fk: "lv_mk_spire", sl: 1.3 },
    { k: "slam", T: 0.85, A: 0.5, cd: 6.5, rmin: 0, rmax: 120, dm: 1.3, R: 125, tf: "rush0", af: "rush1", fk: "lv_mk_burst" },
  ] },
  mspider: { p: "ms", bn: 0, mel: "bite", idle: ["i0", "i1", "i2", "i3"], s: [
    { k: "shot", T: 0.55, A: 0.3, cd: 4.5, rmin: 0, rmax: 330, dm: 0.78, tf: "webc", af: "claw", pk: "lv_ms_proj", ps: 310, hr: 14, n: 3, spr: 0.26 },
    { k: "rain", T: 1.0, A: 0.5, cd: 7, rmin: 0, rmax: 300, dm: 1.15, R: 52, n: 3, d: 92, tf: "webc", af: "webbed", fk: "lv_ms_web", sl: 1.6 },
    { k: "slam", T: 0.85, A: 0.5, cd: 6.5, rmin: 0, rmax: 120, dm: 1.3, R: 125, tf: "hurt", af: "nova", fk: "lv_ms_burst", su: 0.6 },
    { k: "erupt", T: 0.85, A: 0.45, cd: 6, rmin: 0, rmax: 300, dm: 1.35, R: 66, tf: "bite", af: "sweep", fk: "lv_ms_spike" },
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
  fspore: { p: "fs", bn: 0, mel: ["crouch", "slam"], idle: ["i0", "i1"], if: 420, mv: DF_M6, s: [
    { k: "dive", T: 0.75, A: 0.4, cd: 5, rmin: 0, rmax: 260, dm: 1.35, R: 78, tf: ["crouch", "jump", "jump", "fall"], af: ["slam", "land"], fk: "lv_fs_burst" },
    { k: "slam", T: 0.85, A: 0.5, cd: 6.5, rmin: 0, rmax: 120, dm: 1.2, R: 128, tf: ["puff", "shout"], af: ["shout", "spit"], fk: "lv_fs_cloud", sl: 1.6 },
    { k: "shot", T: 0.6, A: 0.35, cd: 4.5, rmin: 0, rmax: 330, dm: 0.8, tf: ["hold"], af: ["throw", "spit"], pk: "lv_fs_proj", ps: 290, hr: 14, n: 3, spr: 0.3, bk: "lv_fs_dust" },
  ] },
  fvine: { p: "fv", bn: 0, mel: ["slash", "slash2", "slash3"], idle: ["i0"], mv: DF_M6, s: [
    { k: "dive", T: 0.85, A: 0.45, cd: 6, rmin: 60, rmax: 300, dm: 1.4, R: 80, nl: 1, tf: ["sink", "vine", "vine2", "vine"], af: ["rise", "rise2"], fk: "lv_fv_trap", su: 0.5 },
    { k: "dash", T: 0.6, A: 0.4, cd: 5.5, rmin: 0, rmax: 250, dm: 1.3, L: 270, w: 58, tf: ["wind"], af: ["slash", "slash2", "slash3"] },
    { k: "erupt", T: 0.85, A: 0.45, cd: 6, rmin: 0, rmax: 300, dm: 1.3, R: 68, tf: ["vine", "vine2"], af: ["rise2"], fk: "lv_fv_spike", sl: 1.4 },
    { k: "shot", T: 0.55, A: 0.35, cd: 4.5, rmin: 0, rmax: 340, dm: 0.8, tf: ["aim"], af: ["throw", "throw2"], pk: "lv_fv_proj", ps: 360, hr: 13, n: 3, spr: 0.22 },
  ] },
  fmoth: { p: "fm", bn: 0, mel: ["bite0", "bite"], idle: DF_M6, if: 130, mv: DF_M6, s: [
    { k: "shot", T: 0.55, A: 0.35, cd: 4.5, rmin: 0, rmax: 330, dm: 0.78, tf: ["wind0"], af: ["wind", "wind2"], pk: "lv_fm_proj", ps: 310, hr: 14, n: 3, spr: 0.28 },
    { k: "dash", T: 0.6, A: 0.4, cd: 5.5, rmin: 0, rmax: 250, dm: 1.3, L: 280, w: 56, tf: ["dash0"], af: ["dash", "bite"] },
    { k: "rain", T: 1.0, A: 0.5, cd: 7, rmin: 0, rmax: 300, dm: 1.15, R: 52, n: 4, d: 92, tf: ["dust0", "dust"], af: ["dust", "dust2"], fk: "lv_fm_cloud", su: 0.6 },
    { k: "slam", T: 0.85, A: 0.5, cd: 6.5, rmin: 0, rmax: 120, dm: 1.25, R: 126, tf: ["wind0", "wind"], af: ["wind", "wind2"], fk: "lv_fm_whirl", sl: 1.4 },
  ] },
  froot: { p: "fg", bn: 0, mel: ["raise0", "slam2"], idle: ["m0"], mv: DF_M6, mf: 140, s: [
    { k: "slam", T: 0.9, A: 0.5, cd: 5.5, rmin: 0, rmax: 125, dm: 1.4, R: 135, tf: ["raise0", "wind"], af: ["slam", "slam2"], fk: "lv_fg_ring", su: 0.5 },
    { k: "erupt", T: 0.9, A: 0.5, cd: 6, rmin: 0, rmax: 310, dm: 1.35, R: 72, tf: ["root0", "root"], af: ["root", "root2"], fk: "lv_fg_spike", sl: 1.5 },
    { k: "shot", T: 0.7, A: 0.4, cd: 5, rmin: 0, rmax: 340, dm: 1.05, tf: ["hold", "lift"], af: ["throw", "throw2"], pk: "lv_fg_rock", ps: 300, hr: 17, bk: "lv_fg_break" },
    { k: "rain", T: 1.05, A: 0.5, cd: 7.5, rmin: 0, rmax: 300, dm: 1.2, R: 54, n: 4, d: 96, tf: ["root0", "root"], af: ["root2"], fk: "lv_fg_spike" },
  ] },
  wghost: { p: "wg", bn: 0, mel: ["swing0", "swing", "swing2"], idle: DF_M6, if: 170, mv: DF_M6, s: [
    { k: "slam", T: 0.8, A: 0.45, cd: 5.5, rmin: 0, rmax: 115, dm: 1.3, R: 122, tf: ["swing0"], af: ["swing", "swing2"], fk: "lv_wg_ring" },
    { k: "shot", T: 0.55, A: 0.35, cd: 4.5, rmin: 0, rmax: 340, dm: 0.8, tf: ["raise0"], af: ["swing", "swing2"], pk: "lv_wg_proj", ps: 330, hr: 14, n: 3, spr: 0.24 },
    { k: "rain", T: 1.0, A: 0.5, cd: 7, rmin: 0, rmax: 310, dm: 1.2, R: 50, n: 4, d: 92, tf: ["raise0", "star"], af: ["star2", "star"], fk: "lv_wg_burst", su: 0.5 },
    { k: "dive", T: 0.8, A: 0.4, cd: 6.5, rmin: 70, rmax: 290, dm: 1.3, R: 78, nl: 1, tf: ["fade", "fade2", "fade2"], af: ["back", "back"], fk: "lv_wg_puff" },
  ] },
  wgolem: { p: "wo", bn: 0, mel: ["wind", "punch0", "punch"], idle: ["i0"], mv: DF_M6, mf: 130, s: [
    { k: "dash", T: 0.65, A: 0.4, cd: 5.5, rmin: 0, rmax: 240, dm: 1.35, L: 250, w: 62, tf: ["wind", "punch0"], af: ["punch"] },
    { k: "slam", T: 0.85, A: 0.55, cd: 6, rmin: 0, rmax: 125, dm: 1.3, R: 130, tf: ["spin0"], af: ["spin", "spin2", "spin", "spin2"], fk: "lv_wo_blade" },
    { k: "shot", T: 0.7, A: 0.4, cd: 4.8, rmin: 0, rmax: 340, dm: 1.05, tf: ["hold", "hold2"], af: ["throw", "throw2"], pk: "lv_wo_proj", ps: 320, hr: 17, bk: "lv_wo_boom" },
    { k: "erupt", T: 0.9, A: 0.45, cd: 6, rmin: 0, rmax: 300, dm: 1.35, R: 70, tf: ["hold", "hold2"], af: ["hold2"], fk: "lv_wo_spike", sl: 1.4 },
  ] },
  wlibr: { p: "wl", bn: 0, mel: ["stab0", "stab"], idle: ["i0"], mv: DF_M6, s: [
    { k: "shot", T: 0.55, A: 0.35, cd: 4.5, rmin: 0, rmax: 340, dm: 0.8, tf: ["stab0"], af: ["stab", "ink"], pk: "lv_wl_proj", ps: 360, hr: 13, n: 3, spr: 0.22 },
    { k: "dash", T: 0.6, A: 0.4, cd: 5.5, rmin: 0, rmax: 250, dm: 1.3, L: 260, w: 56, tf: ["write0"], af: ["write", "write2"] },
    { k: "rain", T: 1.05, A: 0.5, cd: 7, rmin: 0, rmax: 310, dm: 1.25, R: 52, n: 4, d: 94, tf: ["book0", "book"], af: ["book2"], fk: "lv_wl_burst", su: 0.6 },
    { k: "slam", T: 0.85, A: 0.45, cd: 6.5, rmin: 0, rmax: 120, dm: 1.3, R: 124, tf: ["slam0"], af: ["slam"], fk: "lv_wl_ink", sl: 1.5 },
  ] },
  /* 2026.12.27 다섯 (새 종류 ram · stn · lob · shell · sweep · sink · fan · rew는 nd2-mobs.js). brk 깨질 때 그림 · bt 글 · half 체력 비율 아래에서 half1을 한 번 */
  fstag: { p: "fd", bn: 0, mel: ["gore0", "gore1", "gore2", "gore3"], idle: ["i0"], mv: DF_M6, brk: ["shard", "hit"], s: [
    { k: "ram", T: 1.0, A: 0.45, cd: 5.5, rmin: 60, rmax: 320, dm: 1.55, L: 380, w: 62, su: 0.6, tf: ["stomp2", "stomp", "stomp3", "stomp", "stomp3", "stomp"], af: ["run", "run2", "run", "run2"] },
    { k: "slam", T: 1.0, A: 0.55, cd: 7, rmin: 0, rmax: 130, dm: 1.2, R: 150, tf: ["cry0", "cry1", "cry2", "cry3"], af: ["cry4", "cry5"], fk: "lv_fd_ring", sl: 2 },
    { k: "rain", T: 1.0, A: 0.5, cd: 7, rmin: 0, rmax: 310, dm: 1.15, R: 50, n: 4, d: 94, tf: ["cry0", "cry2", "cry3"], af: ["cry4", "cry5"], fk: "lv_fd_burst" },
    { k: "stn", T: 0, A: 2.2, cd: 99, rmin: 1e9, rmax: 0, af: ["hurt", "hurt2"] },
  ] },
  fscorp: { p: "fa", bn: 0, mel: ["claw0", "claw1", "claw2", "claw3"], idle: ["i0"], mv: DF_M6, brk: ["shard"], bt: "껍질이 깨졌다", half: 0.5, half1: "shell", s: [
    { k: "lob", T: 1.0, A: 0.4, cd: 5, rmin: 0, rmax: 330, dm: 1.05, R: 62, su: 1, fly: 0.5, pt: 4, tf: ["spit0", "spit1", "spit2", "spit3"], af: ["spit4", "spit1"], pk: "lv_fa_proj", fk: "lv_fa_puddle" },
    { k: "dash", T: 0.6, A: 0.4, cd: 5.5, rmin: 0, rmax: 210, dm: 1.35, L: 220, w: 62, tf: ["claw0"], af: ["claw1", "claw2", "claw3"] },
    { k: "shell", T: 5, A: 0.5, cd: 99, rmin: 1e9, rmax: 0, dm: 1.8, R: 150, cut: 0.3, brk: 0.4, tf: ["sh0", "sh1", "sh2", "sh1", "sh2", "sh1", "sh2", "sh1", "sh2", "sh1"], af: ["sh3", "sh4"], fk: "lv_fa_shard" },
    { k: "stn", T: 0, A: 2.4, cd: 99, rmin: 1e9, rmax: 0, af: ["sh3", "sh4", "hurt2", "hurt2", "hurt2", "hurt2"] },
  ] },
  wgrim: { p: "wb", bn: 0, mel: ["bite0", "bite1", "bite2", "bite3"], idle: ["i0"], mv: DF_M6, s: [
    { k: "sweep", T: 1.0, A: 0.9, cd: 6.5, rmin: 0, rmax: 300, dm: 1.4, L: 320, w: 40, sw: 1.7, fs: 1.2, tf: ["ray0", "ray1"], af: ["ray2"], fk: "lv_wb_beam" },
    { k: "shot", T: 0.6, A: 0.4, cd: 4.5, rmin: 0, rmax: 340, dm: 0.75, tf: ["page0", "page1"], af: ["page2", "page3", "page4"], pk: "lv_wb_proj", ps: 340, hr: 13, n: 5, spr: 0.24 },
    { k: "dash", T: 0.5, A: 0.35, cd: 5, rmin: 0, rmax: 190, dm: 1.3, L: 200, w: 52, tf: ["bite0"], af: ["bite1", "bite2", "bite3"] },
    { k: "rain", T: 1.05, A: 0.5, cd: 7.5, rmin: 0, rmax: 310, dm: 1.2, R: 52, n: 4, d: 94, tf: ["ray0", "ray1"], af: ["ray2"], fk: "lv_wb_ink", sl: 1.5 },
  ] },
  wpanther: { p: "wi", bn: 0, mel: ["claw0", "claw1", "claw2", "claw3"], idle: ["i0"], mv: DF_M6, s: [
    { k: "sink", T: 2.4, A: 0.45, cd: 8, rmin: 0, rmax: 330, dm: 1.6, R: 82, n: 4, d: 130, dn: 0.4, hot: 1.15, tf: ["low", "sink", "pool", "pool", "pool", "pool", "pool", "pool"], af: ["leap", "land"], fk: "lv_wi_splash" },
    { k: "fan", T: 0.7, A: 0.4, cd: 5, rmin: 0, rmax: 120, dm: 1.25, R: 140, h: 1.15, sl: 2, tf: ["tail0"], af: ["tail1", "tail2", "tail3", "tail4"], fk: "lv_wi_swirl" },
    { k: "dash", T: 0.5, A: 0.35, cd: 4.5, rmin: 0, rmax: 260, dm: 1.3, L: 280, w: 54, tf: ["low", "claw0"], af: ["claw1", "claw2", "claw3"] },
  ] },
  wknight: { p: "wk", bn: 0, mel: ["stab1", "stab2", "stab3", "stab4"], idle: ["i0"], mv: DF_M6, mf: 125, brk: ["gears", "hit"], bt: "되감기가 끊겼다", half: 0.5, half1: "rew", s: [
    { k: "slam", T: 1.0, A: 0.6, cd: 7, rmin: 0, rmax: 140, dm: 1.15, R: 150, tf: ["ring0", "ring1", "ring2"], af: ["ring3", "ring4", "ring5"], fk: "lv_wk_ring", sl: 103.5 },
    { k: "shot", T: 0.6, A: 0.4, cd: 4.5, rmin: 0, rmax: 360, dm: 0.95, tf: ["stab0", "stab1"], af: ["stab2", "stab3", "stab4"], pk: "lv_wk_proj", ps: 420, hr: 13, n: 3, spr: 0.24 },
    { k: "dash", T: 0.6, A: 0.4, cd: 5.5, rmin: 0, rmax: 240, dm: 1.4, L: 260, w: 48, tf: ["stab0", "stab1"], af: ["stab2", "stab3", "stab4"] },
    { k: "rain", T: 1.05, A: 0.5, cd: 7.5, rmin: 0, rmax: 320, dm: 1.25, R: 52, n: 5, d: 100, tf: ["ring0", "ring1", "ring2"], af: ["ring3", "ring4"], fk: "lv_wk_sand" },
    { k: "rew", T: 1.8, A: 0.4, cd: 99, rmin: 1e9, rmax: 0, brk: 0.12, tf: ["rw0", "rw1", "rw2", "rw3", "rw4", "rw3", "rw2", "rw3", "rw4"], af: ["rw4", "rw0"], fk: "lv_wk_clock" },
    { k: "stn", T: 0, A: 1.6, cd: 99, rmin: 1e9, rmax: 0, af: ["hurt", "hurt2", "hurt2"] },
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
LV_KDIR.lv_ms_proj = (-3 * Math.PI) / 4; /* 얼음 파편: 머리가 ↙ */
LV_KDIR.lv_fv_proj =
  LV_KDIR.lv_fm_proj =
  LV_KDIR.lv_wg_proj =
  LV_KDIR.lv_wo_proj =
    0; /* 오른쪽으로 날아가는 그림 */
LV_KDIR.lv_wl_proj = (-3 * Math.PI) / 4; /* 깃펜: 끝이 ↙ */
LV_KDIR.lv_wb_proj = 0; /* 종이: 오른쪽으로 날아가는 그림 */
LV_KDIR.lv_wk_proj = -0.41; /* 시곗바늘: 끝이 ↘ */
DFG.forEach(function (q) {
  W = Math.max(W, q.o.x + DF_W + 100);
});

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
    mw: [
      "burst",
      "debris",
      "dig",
      "hurt",
      "kick",
      "rock",
      "roll",
      "roll0",
      "roll2",
      "rush",
      "rush0",
      "rush1",
      "spike",
    ],
    mk: [
      "burst",
      "hold",
      "hurt",
      "ring",
      "rock",
      "rush",
      "rush0",
      "rush1",
      "spike",
      "spire",
      "throw",
      "wind",
    ],
    ms: [
      "bite",
      "burst",
      "claw",
      "egg",
      "hurt",
      "nova",
      "proj",
      "spike",
      "sweep",
      "web",
      "webbed",
      "webc",
      "whirl",
    ],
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
  /* 거꾸로 된 숲 · 별빛 도서관 (tools/cut-nd-mobs.py) */
  // prettier-ignore
  var FR2 = {
    fs: "bubble burst cloud crouch dust fall hold i0 i1 jump land proj puddle puff shout slam spit throw",
    fv: "aim arc hit i0 leaf proj rise rise2 sink slash slash2 slash3 spike throw throw2 trap vine vine2 wind",
    fm: "bite bite0 blade cloud dash dash0 dust dust0 dust2 hit proj ring whirl wind wind0 wind2",
    fg: "break dust hold leaf lift raise0 ring rock root root0 root2 slam slam2 spike throw throw2 wind",
    wg: "back burst fade fade2 hit proj puff raise0 ring star star2 stars swing swing0 swing2",
    wo: "blade boom gears hit hold hold2 i0 proj punch punch0 spike spin spin0 spin2 throw throw2 wind",
    wl: "book book0 book2 burst hit i0 ink proj slam slam0 stab stab0 stroke tome write write0 write2",
    fd: "burst cry0 cry1 cry2 cry3 cry4 cry5 dust gore0 gore1 gore2 gore3 hit i0 ring run run2 shard stars stomp stomp2 stomp3",
    fa: "amber claw0 claw1 claw2 claw3 drop hit i0 proj puddle sh0 sh1 sh2 sh3 sh4 shard spit0 spit1 spit2 spit3 spit4",
    wb: "beam bite0 bite1 bite2 bite3 circle hit i0 ink page0 page1 page2 page3 page4 pages proj ray0 ray1 ray2",
    wi: "bubble claw claw0 claw1 claw2 claw3 hit i0 land leap low pool puddle sink splash swirl tail0 tail1 tail2 tail3 tail4",
    wk: "clock gears hit i0 proj ring ring0 ring1 ring2 ring3 ring4 ring5 rw0 rw1 rw2 rw3 rw4 sand stab0 stab1 stab2 stab3 stab4",
  };
  Object.keys(FR2).forEach(function (p) {
    FR[p] = FR2[p].split(" ").concat(DF_M6, ["hurt", "hurt2", "d0", "d1", "d2", "d3"]);
  });
  Object.keys(FR).forEach(function (p) {
    (FR2[p] ? FR[p] : FR[p].concat(["i0", "i1", "i2", "i3", "m0", "m1", "m2", "m3"])).forEach(function (f) {
      var k = "lv_" + p + "_" + f;
      IMG[k] = lzIm("img/" + k + ".png");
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
    q.img = lzIm(DF_BG[q.k]);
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
        IMG[key] = lzIm("img/" + key + ".png");
      }
      trees.push([o.x + t[0], o.y + t[1], key, 0, 6]);
    });
    if (!DF_OPEN) ZONE_OFF[q.k] = 1;
  });
  /* 야영지: 귀환 포탈 하나(df-hub.js가 입구 방으로 바꿈) · 퀘스트 NPC */
  Object.keys(DF_DIM).forEach(function (dk) {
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
      /* 같은 차원 다른 사냥터 차원문은 없앰 (유저 2026.12.20 "안전지대에 귀환 포탈만 남겨줘") → 입구 방 룬 타일로 */
    });
  });
  /* 퀘스트: 처치 수 10·25·40·30(반복) */
  // prettier-ignore
  var QT = {
    mg: [["반짝이는 곡괭이", "고블린 광부 소탕", "광산의 폭탄꾼", "끝없는 광산 (반복)"], "광산 감독관 브론", "gorman", "hue-rotate(20deg) saturate(.9)", "감독관 퀘스트"],
    my: [["눈 속의 발자국", "설인 사냥", "설원의 포효", "끝없는 설원 (반복)"], "설산 사냥꾼 요른", "ethan", "hue-rotate(190deg) saturate(.5) brightness(1.2)", "사냥꾼 퀘스트"],
    mf: [["떨어진 깃털", "천둥 그리핀 사냥", "폭풍의 날개", "끝없는 절벽 (반복)"], "매사냥꾼 카야", "ethan", "hue-rotate(40deg) saturate(1.1)", "매사냥꾼 퀘스트"],
    mw: [["땅이 울리는 소리", "바위 멧돼지 사냥", "구르는 바위", "끝없는 숲 (반복)"], "나무꾼 하겐", "gorman", "hue-rotate(30deg) saturate(.7)", "나무꾼 퀘스트"],
    mk: [["협곡의 뿔피리", "산양 수인 토벌", "바위를 던지는 자", "끝없는 협곡 (반복)"], "협곡 정찰병 리사", "ethan", "hue-rotate(10deg) saturate(.6) brightness(1.05)", "정찰병 퀘스트"],
    ms: [["얼어붙은 거미줄", "서리 거미 퇴치", "얼음 알주머니", "끝없는 둥지 (반복)"], "얼음 약초꾼 에델", "ethan", "hue-rotate(200deg) saturate(.6) brightness(1.15)", "약초꾼 퀘스트"],
    oc: [["모래 위의 집게", "수정 게 잡기", "산호초의 껍데기", "끝없는 해안 (반복)"], "해안 어부 마린", "gorman", "hue-rotate(170deg) saturate(.8)", "어부 퀘스트"],
    op: [["녹슨 닻", "해골 해적 소탕", "유령선의 선원", "끝없는 난파선 (반복)"], "난파선 선장 그레이", "gorman", "saturate(.4) brightness(.95)", "선장 퀘스트"],
    oj: [["빛나는 촉수", "해파리 채집", "전기의 숲", "끝없는 해파리 숲 (반복)"], "해파리 학자 루미", "ethan", "hue-rotate(230deg) saturate(.8) brightness(1.1)", "학자 퀘스트"],
    om: [["노래하는 바다", "인어 달래기", "해초 숲의 노래", "끝없는 해초 숲 (반복)"], "해초 숲 파수꾼 시엘", "ethan", "hue-rotate(150deg) saturate(.8)", "파수꾼 퀘스트"],
    oa: [["어둠 속의 빛", "아귀 사냥", "심해의 이빨", "끝없는 협곡 (반복)"], "심해 잠수부 오토", "gorman", "hue-rotate(240deg) saturate(.6) brightness(.9)", "잠수부 퀘스트"],
    ot: [["바다의 창", "삼지창 기사 토벌", "신전의 수호자", "끝없는 신전 (반복)"], "신전 사제 네레아", "ethan", "hue-rotate(200deg) saturate(.7) brightness(1.1)", "사제 퀘스트"],
    fs: [["터지는 버섯", "포자 슬라임 사냥", "붉은 포자 구름", "끝없는 버섯 숲 (반복)"], "버섯 채집꾼 모루", "gorman", "hue-rotate(-20deg) saturate(1.2)", "채집꾼 퀘스트"],
    fv: [["움직이는 덩굴", "덩굴 암살자 소탕", "땅속의 발소리", "끝없는 그늘 (반복)"], "숲 길잡이 리엔", "ethan", "hue-rotate(80deg) saturate(.7) brightness(.95)", "길잡이 퀘스트"],
    fm: [["잠들지 않는 꽃", "꿈나방 사냥", "졸린 꽃가루", "끝없는 꽃밭 (반복)"], "꿈 기록자 소나", "ethan", "hue-rotate(290deg) saturate(.8) brightness(1.1)", "기록자 퀘스트"],
    fg: [["걸어다니는 뿌리", "뿌리 거인 토벌", "세계수의 팔", "끝없는 절벽 (반복)"], "세계수 파수꾼 오르", "gorman", "hue-rotate(60deg) saturate(.6)", "파수꾼 퀘스트"],
    wg: [["꺼지지 않는 등불", "별빛 유령 사냥", "유령의 거리", "끝없는 거리 (반복)"], "등불지기 벨", "ethan", "hue-rotate(200deg) saturate(.8) brightness(1.1)", "등불지기 퀘스트"],
    wo: [["혼자 도는 톱니바퀴", "천구의 골렘 파괴", "떨어진 행성", "끝없는 전당 (반복)"], "별 관측자 티코", "gorman", "hue-rotate(190deg) saturate(.8)", "관측자 퀘스트"],
    wl: [["번지는 잉크", "타락한 사서 토벌", "금서의 속삭임", "끝없는 서고 (반복)"], "마지막 사서 이리스", "ethan", "hue-rotate(320deg) saturate(.9)", "사서 퀘스트"],
    fd: [["뿔에 핀 버섯", "버섯뿔 사슴 사냥", "나무에 박힌 뿔", "끝없는 초원 (반복)"], "사슴지기 노아", "ethan", "hue-rotate(20deg) saturate(.8)", "사슴지기 퀘스트"],
    fa: [["끈적한 발자국", "호박 전갈 퇴치", "굳어 버린 시간", "끝없는 굴 (반복)"], "호박 세공사 두린", "gorman", "hue-rotate(10deg) saturate(1.2)", "세공사 퀘스트"],
    wb: [["날아다니는 책", "마도서 길들이기", "스스로 읽는 책", "끝없는 서가 (반복)"], "책 수선공 하무", "gorman", "hue-rotate(250deg) saturate(.7)", "수선공 퀘스트"],
    wi: [["젖은 발자국", "잉크 표범 추적", "웅덩이 속의 눈", "끝없는 잉크 (반복)"], "잉크 장수 메이", "ethan", "saturate(.35) brightness(.9)", "잉크 장수 퀘스트"],
    wk: [["멈춘 초침", "모래시계 기사 토벌", "자정 오 분 전", "끝없는 시계탑 (반복)"], "시계공 볼프", "gorman", "hue-rotate(15deg) saturate(.9) brightness(1.1)", "시계공 퀘스트"],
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
      lbl: josa(a[1], "과", "와") + " 대화 (F)",
      tint: a[3],
    });
    if (typeof QL_LV !== "undefined") {
      QL_LV[q.k] = q.lv;
      QL_ZN[q.k] = q.n;
    }
    if (typeof NT_ZN !== "undefined") NT_ZN[q.k] = q.n + " (Lv." + q.lv + "~" + q.to + ")";
  });
})();
/* 유적 1시 반 차원문 → 산 · 3시 → 바다 · 6시 → 거꾸로 된 숲 · 7시 반 → 별빛 도서관 (그 차원 첫 사냥터 야영지) */
(function () {
  Object.keys(DF_DIM).forEach(function (dk) {
    var gi = DF_DIM[dk].g,
      G = DR_GATES[gi],
      L = DFG.filter(function (q) {
        return q.d === dk;
      }),
      q = L[0],
      I = drGate(gi);
    G.t = DF_DIM[dk].n;
    G.l = DF_DIM[dk].n + dfRo(DF_DIM[dk].n);
    G.lv = "Lv." + q.lv + "~" + L[L.length - 1].to;
    G.c = DF_DIM[dk].c;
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
  for (var i = 0; i < DFG.length; i++) {
    var q = DFG[i];
    if (x >= q.o.x && x < q.o.x + DF_W) return q;
  }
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
  terUnder(q, cx, cy, vw, vh);
  var im = imgOn(q.img);
  if (im.complete && im.naturalWidth) {
    var x0 = Math.max(q.o.x, Math.floor(cx)),
      y0 = Math.max(q.o.y, Math.floor(cy)),
      x1 = Math.min(q.o.x + DF_W, Math.ceil(cx + vw)),
      y1 = Math.min(q.o.y + DF_H, Math.ceil(cy + vh));
    if (x1 > x0 && y1 > y0)
      g.drawImage(im, x0 - q.o.x, y0 - q.o.y, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
  }
  terOver(q, cx, cy, vw, vh);
};
var dfLabel0 = hubLabel;
hubLabel = function () {
  var q = dfZoneAt(P.x, P.y);
  if (q && !(typeof DSPEC !== "undefined" && DSPEC.on))
    return P.safe ? q.n + " 야영지 (안전지대)" : q.n + " (Lv." + q.lv + "~" + q.to + ")";
  return dfLabel0();
};

/* 높이가 다른 몬스터의 공격은 안 닿음 (유저 2026.12.21 "위에 있는 몬스터는 날 때림"):
   특기(lvFire 안의 lvHurtMe·lvHitOthers)는 쏜 몬스터 자리와 맞는 사람 자리의 높이를 비교, 투사체는 날아온 처음 자리와 비교 */
var DF_SRC = null;
var dfFire0 = lvFire;
lvFire = function (m, S, host) {
  DF_SRC = m;
  try {
    dfFire0(m, S, host);
  } finally {
    DF_SRC = null;
  }
};
var dfHurtMe0 = lvHurtMe;
lvHurtMe = function (dmg, bn, sl, su) {
  if (DF_SRC && dfApart(DF_SRC.x, DF_SRC.y, P.x, P.y)) return;
  dfHurtMe0(dmg, bn, sl, su);
};
var dfHitOthers0 = lvHitOthers;
lvHitOthers = function (test, dmg, bn, src, sl, su) {
  var m = DF_SRC;
  dfHitOthers0(
    m
      ? function (x, y) {
          return !dfApart(m.x, m.y, x, y) && test(x, y);
        }
      : test,
    dmg,
    bn,
    src,
    sl,
    su,
  );
};
var dfShotHit0 = lvShotHit;
lvShotHit = function (s) {
  if (s.ox !== undefined && dfApart(s.ox, s.oy, P.x, P.y)) return;
  dfShotHit0(s);
};
