"use strict";
/* 휴대폰 · 태블릿(손가락이 주된 입력). 터치되는 크롬북은 아님(마우스가 먼저). 그리기 가볍게 · 뒤로 가기 · 화면 켜 두기에 씀 */
var PHONE = !!(window.matchMedia && matchMedia("(pointer: coarse)").matches);
var cv = document.getElementById("c"),
  g = cv.getContext("2d");
var DEV = { god: false, ohk: false, spd: 1, nocd: false };
/* 개발자 모드: 닉네임이 '개발자'이고 비밀번호가 맞을 때만 (비밀번호는 SHA-256 해시만 코드에 둔다) */
var DEV_OK = false,
  DEV_HASH = "5452907a3e7e7be8572bea55d887a7c0c5594ca9c168612ae86998c0bdda3103";
function isDevName(n) {
  return String(n || "").replace(/\s/g, "") === "개발자";
}
var T = 32,
  W = 15400,
  H = 4100,
  VIEW = 448,
  sc = 1;
var PLAZA = { x: 32, y: 128, w: 608, h: 576 };
var FIELD = { x: 800, y: 32, w: 896, h: 736 };
/* 파랑·빨강 슬라임 초원의 왼쪽 위 (초록 초원 zone a 의 (0,0)과 같은 모양을 옮겨 놓음) */
var SLB = { x: 6016, y: 0 },
  SLR = { x: 6016, y: 1152 };
/* 칼 고블린·오크 숲의 왼쪽 위 (고블린 숲 zone b 의 숲 부분 (1792,0)~(2720,832)과 같은 모양을 옮겨 놓음) */
var GKB = { x: 7296, y: 0 },
  GOB = { x: 7296, y: 1152 };
/* 스켈레톤 궁수·거대 스켈레톤 던전의 왼쪽 위 (스켈레톤 던전 zone c 의 위쪽 (2784,0)~(3712,832)과 같은 모양을 옮겨 놓음) */
var SKA = { x: 6016, y: 2304 },
  SKG = { x: 7296, y: 2304 };
/* 원래 사냥터 3곳(초록 슬라임 a·고블린 b·스켈레톤 c)도 1.3배로 (유저 요청 "Widen originals too"): 같은 방식으로 넓힌 복사본(na·nb·nc)을 3번째 열에 만들고
   몬스터·퀘스트 NPC·광장 포탈·여행을 그리로 옮김. 보스방(킹 슬라임 둥지·고블린 족장 전쟁터·해골 왕 왕좌)은 원래 자리 그대로 → 새 사냥터 안 "보스방으로" 포탈 */
var NA = { x: 8576, y: 0 },
  NB = { x: 8576, y: 1152 },
  NC = { x: 8576, y: 2304 };
/* 골렘 유적 3곳 (유저 요청 "골렘도 3개로 나눠줘", Lv.181·201·221): 이끼 골렘 nd · 흑요석 골렘 ga · 푸른 균열 골렘 gn = 골렘 유적 d 앞쪽(3776,0~4704,832)을 같은 방식으로 넓힌 복사본.
   골렘 보스방은 원래 자리(유적 동쪽 끝) → nd 안 포탈. 원래 유적 d 앞쪽은 보스 가는 길. 아직 닫혀 있음(ZONE_OFF) */
var GLD = { x: 9856, y: 0 },
  GLA = { x: 9856, y: 1152 },
  GLN = { x: 9856, y: 2304 };
/* 새 사냥터 6곳 크기: 원래 모양(928×832)을 1.3배로 (유저 요청: "사냥터 1.3배 넓혀줘").
   원래 장식을 복사하면서 가운데에 띠(가로 NZ_BX · 세로 NZ_BY)를 끼워 넣는다: 띠 왼쪽(위쪽)은 그대로, 오른쪽(아래쪽)은 띠만큼 밀고,
   띠 바로 앞 같은 너비의 장식을 한 번 더 복사해 빈 띠를 채운다 → 간격·울타리·숲 가장자리가 끊기지 않음. 세계 오른쪽 빈 땅(x≥6016)에 2열 3줄. */
var NZ_W = 1216,
  NZ_H = 1088,
  NZ_BX = NZ_W - 928,
  NZ_BY = NZ_H - 832,
  NZ_XB = 600 /* 가로 띠를 끼우는 곳 (원래 사냥터 왼쪽에서) */,
  NZ_YB = 600; /* 세로 띠를 끼우는 곳 (야영지 모닥불 535보다 아래) */
function nzOut(v, b, B) {
  return v < b ? (v >= b - B ? [v, v + B] : [v]) : [v + B];
}
/* 몬스터 공격력 배율 (유저 요청: "애들 전체적으로 공격력이 너무 쌔다" → 0.7배). spawn 때 MT.dmg에 곱한다 (보스 패턴도 m.dmg 기준) */
var MOB_DMG_MUL = 0.7,
  MOB_FIELD_DMG = 2.3 /* 사냥터 일반 몬스터만 공격력 (1.15 → 유저 "너무 쉽게 잡음" ×2, 보스·보스 졸개 제외) */,
  MOB_TYPE_MUL = {
    goblin: 0.75,
    gknife: 0.75,
    orc: 0.75,
  } /* 종류별 공격력·체력 추가 배율 (유저 "고블린들 너프") */,
  MOB_FIELD_HP = 1.7; /* 사냥터 일반 몬스터만 체력 (0.85 → ×2, 초록 슬라임·보스·졸개 제외) */
/* 몬스터 체력 0.7배 (유저 요청 "사냥터 몹들 체력이 너무 많음" → "초록 슬라임 나두고 … 보스는 놔두고 보스가 소환하는 몹들 0.7배").
   초록 슬라임·보스는 그대로, 나머지 사냥터 몬스터와 보스 졸개(skmin·gbmin)는 0.7배. MT 숫자는 원래 값 */
var MOB_HP_MUL = 0.7,
  MOB_HP_KEEP = { slime: 2 }; /* 값 = 원래 체력에 곱할 배율 (초록 슬라임: 유저 "초록 슬라임도 2배") */
/* 사냥터 몬스터 레벨 곡선 (유저 "전체로 올려 버리니 레벨대별 밸런스가 안 맞음, 완만하게 증가하게"): [실제 체력, 실제 공격력].
   이 표에 있는 종류는 위 배율들(MOB_HP_MUL·FIELD·TYPE_MUL·KEEP·MOB_DMG_MUL)을 안 쓰고 이 값을 그대로 씀. 보스·졸개는 예전 방식.
   만든 법: 그 레벨 · 그 사냥터 장비 +0 풀세트 5직업 실측 DPS와 (체력 × 방어 효과)를 레벨에 매끈한 곡선으로 맞추고,
   처치 시간 = 1초(Lv.1, 유저 "초록 슬라임 체력 35에 맞춰서") → 40초(Lv.341) (t0 + (40-t0) × ((Lv-1)/340)^0.7, t0 ≈ 1.06), 한 대 = 실효 체력의 7% → 11% (레벨에 따라 고르게) */
// prettier-ignore
/* 먼저 때리기 전에는 안 쫓아오는 몬스터: 용암 몬스터(LVM) + 스켈레톤 궁수(유저 2026.12.18 "화살 쏘는 거 밸런스 안 맞음, 공격했을 때만"). 맞은 뒤 LV_PROV(15초) 동안 쫓아옴 */
function mobPassive(t) {
  return t === "archer" || (typeof LVM !== "undefined" && !!LVM[t]);
}
var MOB_BAL = {
  slime: [35, 6],
  bslime: [420, 19],
  rslime: [960, 39],
  goblin: [1670, 64],
  gknife: [2520, 94],
  orc: [3500, 131],
  skel: [4620, 174],
  archer: [5870, 223],
  sgiant: [7230, 278],
  golem1: [8710, 339],
  golem2: [10310, 407],
  golem3: [12010, 481],
  lslime: [13820, 563],
  lhound: [15740, 651],
  lbeast: [17760, 747],
  lgolem: [19880, 850],
  lgarg: [22100, 961],
  lreaper: [24420, 1079],
};
function mobHpOf(type) {
  var t = MT[type];
  if (t.boss) return t.hp;
  if (MOB_BAL[type]) return MOB_BAL[type][0];
  if (MOB_HP_KEEP[type]) return Math.round(t.hp * MOB_HP_KEEP[type]);
  /* 사냥터 일반 몬스터는 ×0.85 더 (유저 요청 "체력도 0.85배", 보스 졸개 nor은 제외) */
  return Math.max(1, Math.round(t.hp * MOB_HP_MUL * (t.nor ? 1 : MOB_FIELD_HP) * (MOB_TYPE_MUL[type] || 1)));
}
/* 일반 몬스터가 알아채고 쫓아오는 거리(MT.ad) 배율 (유저 요청: 어그로 범위 줄이기). 보스(9999)는 그대로, 궁수는 활 쏘는 거리 때문에 최소 240 */
var MOB_AGGRO_MUL = 0.65;
/* 골렘 내려찍기 범위·색 (이끼 · 흑요석 · 푸른 균열) */
var GL_SR = { golem1: 78, golem2: 96, golem3: 110 },
  GL_RC = { golem1: "255,200,110", golem2: "120,240,255", golem3: "110,150,255" };
var solid = [];
var walls = [];
var fountain = { x: 900, y: 2100, r: 54 };
// prettier-ignore
var trees=[[2138,20,"ft2",0,10],[2544,20,"ft0",0,10],[2482,21,"ft1",0,10],[2510,21,"ft2",0,10],[1934,22,"ft1",0,10],[2106,22,"ft0",0,10],[2315,22,"ft2",0,10],[1835,23,"ft2",0,10],[1905,23,"ft0",0,10],[2001,23,"ft0",0,10],[2077,23,"ft1",0,10],[2576,23,"ft2",0,10],[2649,23,"ft0",0,10],[1803,24,"ft2",0,10],[2172,25,"ft1",0,10],[2236,25,"ft1",0,10],[2345,25,"ft2",0,10],[2449,25,"ft0",0,10],[2275,26,"ft2",0,10],[2406,26,"ft0",0,10],[2617,26,"ft0",0,10],[2690,26,"ft0",0,10],[1867,27,"ft0",0,10],[1973,27,"ft0",0,10],[2209,27,"ft2",0,10],[2384,27,"ft0",0,10],[2035,28,"ft2",0,10],[1806,34,"ft1",0,10],[2704,36,"ft1",0,10],[2537,70,"ft1",14,10],[1806,78,"ft1",0,10],[2707,81,"ft2",0,10],[2985,82,"rn1",10,8],[1230,90,2],[2285,90,"ft1",14,10],[830,100,0],[2660,107,"lg0",12,10],[1995,107,"rk1",9,8],[2160,110,"ft0",14,10],[3050,110,"gs3",9,8],[1809,113,"ft1",0,10],[2704,113,"ft1",0,10],[3509,121,"fence",12,10],[3173,130,"sarc",22,10],[3256,131,"rn0",10,8],[1650,140,4],[1806,143,"ft1",0,10],[2708,144,"ft2",0,10],[2483,163,"ft1",14,10],[2914,169,"gs0",9,8],[3322,172,"dt0",14,12],[2326,180,"rk2",9,8],[1811,183,"ft0",0,10],[2701,185,"ft1",0,10],[3617,188,"gs0",9,8],[2260,190,"hut",32,14],[2621,191,"lg0",12,10],[1884,194,"ft2",14,10],[700,200,4],[3066,213,"gs5",9,8],[2153,216,"ft1",14,10],[2708,219,"ft0",0,10],[1812,226,"ft2",0,10],[2005,230,"ft2",14,10],[1100,240,3],[3607,254,"gs3",9,8],[2883,260,"gs1",9,8],[1809,261,"ft2",0,10],[2700,262,"ft1",0,10],[2558,271,"rk3",9,8],[3221,276,"altar",22,10],[3538,283,"fence",12,10],[2704,293,"ft1",0,10],[1809,294,"ft2",0,10],[1500,300,1],[2610,305,"rk3",9,8],[3438,306,"sarc",22,10],[3644,316,"fence",12,10],[1808,327,"ft2",0,10],[2702,331,"ft0",0,10],[2420,340,"tower",16,12],[2860,350,"crypt",34,12],[2167,359,"lg2",12,10],[2018,362,"lg1",12,10],[1811,366,"ft1",0,10],[3090,366,"gs2",9,8],[2705,368,"ft1",0,10],[2488,373,"rk0",14,10],[3331,377,"dt1",14,12],[1811,398,"ft2",0,10],[2983,398,"altar",22,10],[2705,399,"ft1",0,10],[1340,420,6],[2335,428,"rk0",14,10],[2705,432,"ft2",0,10],[3590,436,"gs5",9,8],[1809,441,"ft1",0,10],[2411,448,"ft1",14,10],[2103,452,"ft0",14,10],[3489,454,"gs2",9,8],[3245,457,"gs1",9,8],[2585,458,"ft1",14,10],[2708,468,"ft2",0,10],[1811,471,"ft1",0,10],[2218,485,"ft1",14,10],[3111,487,"rn1",10,8],[3348,503,"rn1",10,8],[1806,505,"ft1",0,10],[2707,506,"ft2",0,10],[2657,507,"rk4",9,8],[1580,520,7],[2496,524,"ft0",14,10],[2706,540,"ft2",0,10],[1805,549,"ft2",0,10],[3038,549,"fence",12,10],[3599,549,"fence",12,10],[2254,557,"rk4",9,8],[2029,559,"rk4",9,8],[1230,560,2],[720,560,2],[2883,563,"sarc",22,10],[2578,568,"rk1",9,8],[3531,573,"cx",9,8],[900,580,5],[2704,583,"ft2",0,10],[1812,584,"ft1",0,10],[2418,594,"ft1",14,10],[3220,599,"gs0",9,8],[2160,600,"hut",32,14],[2703,612,"ft2",0,10],[1808,621,"ft0",0,10],[3301,622,"rn1",10,8],[3005,635,"dt1",14,12],[2520,640,"hut",32,14],[2251,647,"ft1",14,10],[3381,648,"fence",12,10],[2702,649,"ft2",0,10],[1811,655,"ft2",0,10],[3456,657,"gs1",9,8],[2022,680,"ft2",14,10],[2700,689,"ft0",0,10],[1806,692,"ft2",0,10],[2423,698,"ft1",14,10],[1040,700,1],[1450,700,3],[3153,716,"gs3",9,8],[1806,718,"ft0",0,10],[840,720,7],[2701,723,"ft0",0,10],[3008,739,"dt0",14,12],[3342,747,"dt1",14,12],[1811,757,"ft2",0,10],[2700,760,"ft1",0,10],[3647,767,"fence",12,10],[2905,769,"fence",12,10],[600,775,2],[200,780,0],[430,790,5],[1809,796,"ft2",0,10],[2701,799,"ft0",0,10],[1966,822,"ft0",0,10],[2070,822,"ft1",0,10],[2204,822,"ft1",0,10],[2610,822,"ft1",0,10],[1932,823,"ft0",0,10],[2104,823,"ft1",0,10],[2307,823,"ft0",0,10],[1828,824,"ft0",0,10],[2655,824,"ft2",0,10],[1907,825,"ft1",0,10],[2042,825,"ft0",0,10],[2000,826,"ft1",0,10],[2445,826,"ft2",0,10],[2510,826,"ft1",0,10],[2144,827,"ft0",0,10],[2175,827,"ft0",0,10],[2381,827,"ft1",0,10],[2409,827,"ft2",0,10],[2484,827,"ft1",0,10],[2585,827,"ft1",0,10],[2680,828,"ft1",0,10],[2270,829,"ft0",0,10],[1799,830,"ft0",0,10],[1868,830,"ft0",0,10],[2236,830,"ft1",0,10],[2343,830,"ft1",0,10],[2551,830,"ft1",0,10]];
// prettier-ignore
var DEC=[[1521,50,3],[1160,65,6],[888,67,8],[1115,80,1],[880,86,3],[1034,103,7],[1164,139,4],[1410,152,0],[1072,153,0],[1396,160,6],[1596,170,2],[1607,184,6],[1318,231,5],[1632,240,1],[1392,242,7],[1421,244,2],[1341,245,6],[840,265,2],[969,268,7],[1596,285,8],[1544,310,5],[820,326,8],[930,347,6],[1475,351,7],[1277,360,2],[1479,442,1],[1204,456,6],[1104,466,8],[1224,480,3],[1154,501,9],[907,518,5],[881,526,7],[1282,570,8],[1643,574,7],[1020,581,3],[1671,591,1],[1283,623,8],[894,629,5],[1642,656,4],[862,659,6],[1067,664,0],[1223,666,5],[981,688,0],[1283,719,6],[304,723,6],[288,723,6],[116,733,4],[146,735,0],[504,738,8],[1023,741,4],[234,742,4],[1649,760,5],[343,771,2],[120,775,0],[303,775,8],[340,788,3],[273,800,4],[284,812,7],[2390,430,"camp"],[1976,185,"bs1"],[2479,721,"bs0"],[2579,197,"bs2"],[2572,508,"bs1"],[2037,685,"bs1"],[2273,225,"bs0"],[2487,278,"bs0"],[2418,170,"fn0"],[2613,133,"bs2"],[1908,644,"fn1"],[2488,197,"bs0"],[2292,153,"bs2"],[2551,674,"fn0"],[2351,421,"bs2"],[1907,201,"bs2"],[2004,642,"fn1"],[2147,628,"fn1"],[2485,285,"bs2"],[1914,624,"bs1"],[2110,350,"fn1"],[1986,300,"bs2"],[2314,458,"bn0"],[1984,79,"bn2"],[2199,147,"bn2"],[2533,96,"bn0"],[1977,578,"bn2"],[2314,304,"bn1"],[2323,551,"bn1"],[1960,603,"bn0"],[2405,453,"sh"],[2004,499,"sh"],[2822,376,"torch"],[2900,376,"torch"],[3206,72,"bnA"],[3438,694,"bnA"],[3584,157,"bnB"],[3383,680,"bnA"],[3485,207,"bnB"],[3623,504,"bnB"],[3164,516,"bnA"],[3312,670,"bnB"],[3015,512,"bnA"],[3625,744,"bnA"],[3385,544,"bnB"],[3450,61,"bnA"],[3541,113,"rkd"],[2841,93,"rkd"],[3333,422,"rkd"],[3315,280,"rkd"],[3123,265,"rkd"],[3415,588,"rkd"],[3622,307,"rkd"],[3200,314,"rkd"],[3532,566,"torch"],[3257,206,"torch"],[3144,561,"torch"],[2938,156,"torch"],[3306,161,"torch"]];

/* ===== 허브 광장 (4방향 다리) ===== */
// prettier-ignore
var HUB={x:0,y:940,w:1800,h:2100,cx:900,cy:2100},HB=[{"k": "hb_shop", "x": 742, "y": 1852, "l": "상점"}, {"k": "hb_tav", "x": 572, "y": 2036, "l": "여관"}, {"k": "hb_pot", "x": 1058, "y": 1858, "l": "물약 상점"}, {"k": "hb_arm", "x": 1228, "y": 2041, "l": "방어구 상점"}, {"k": "hb_food", "x": 725, "y": 2490, "l": "음식점"}, {"k": "smithy", "x": 1222, "y": 2305, "l": "대장간"}, {"k": "tw_arena", "x": 610, "y": 2300, "l": "결투장"}, {"k": "tw_travel", "x": 1040, "y": 2290, "l": "여행 안내소"}, {"k": "tw_tower", "x": 1118, "y": 2478, "l": "전직 교관의 탑"}, {"k": "tw_pet", "x": 766, "y": 1470, "l": "펫 조련사의 집"}, {"k": "tw_tent", "x": 555, "y": 1502, "l": "빠칭코 가게"}],HSOL=[{"x": 670, "y": 1730, "w": 144, "h": 122}, {"x": 503, "y": 1902, "w": 138, "h": 134}, {"x": 990, "y": 1718, "w": 136, "h": 140}, {"x": 1159, "y": 1906, "w": 138, "h": 135}, {"x": 656, "y": 2357, "w": 138, "h": 133}, {"x": 1151, "y": 2169, "w": 142, "h": 136}, {"x": 502, "y": 2196, "w": 216, "h": 104}, {"x": 978, "y": 2180, "w": 124, "h": 110}, {"x": 1077, "y": 2382, "w": 82, "h": 96}, {"x": 700, "y": 1344, "w": 132, "h": 126}, {"x": 481, "y": 1362, "w": 148, "h": 140}, {"x": 210, "y": 3291, "w": 213, "h": 101}, {"x": 85, "y": 3373, "w": 106, "h": 42}, {"x": 442, "y": 3373, "w": 106, "h": 42}, {"x": 85, "y": 3477, "w": 106, "h": 42}, {"x": 442, "y": 3477, "w": 106, "h": 42}, {"x": 37, "y": 3290, "w": 24, "h": 29}, {"x": 571, "y": 3290, "w": 24, "h": 29}, {"x": 65, "y": 3301, "w": 24, "h": 28}, {"x": 543, "y": 3304, "w": 24, "h": 28}],HDEC=[];
/* 말을 거는 자리 (문 앞) · TRX,TRY = 여행 안내인. 건물 그림 = tools/cut-town.py, 소품과 결투장 문 = js/town.js */
var SMX = 1229,
  SMY = 2331,
  INNX = 572,
  INNY = 2064,
  JOBX = 1118,
  JOBY = 2492,
  ARMX = 1228,
  ARMY = 2069,
  POTX = 1075,
  POTY = 1886,
  TRX = 1021,
  TRY = 2310;
function HUBINIT() {
  trees = trees.filter(function (t) {
    return t[0] > 760;
  });
  DEC = DEC.filter(function (d) {
    return d[0] > 760;
  });
  HB.forEach(function (b) {
    trees.push([b.x, b.y, b.k, 0, 0]);
  });
  HDEC.forEach(function (d) {
    trees.push(d);
  });
  HSOL.forEach(function (r) {
    solid.push(r);
  });
}
HUBINIT();
var CAMPS = {
  a: { x: 800, y: 0, w: 216, h: 832 },
  b: { x: 1840, y: 48, w: 200, h: 736 },
  c: { x: 2832, y: 48, w: 200, h: 736 },
  d: { x: 3824, y: 48, w: 200, h: 736 },
};
(function () {
  function inR(x, y) {
    for (var k in CAMPS) {
      var c = CAMPS[k];
      if (x >= c.x + 5 && x <= c.x + c.w + 30 && y >= 55 && y <= 780) return true;
    }
    return false;
  }
  trees = trees.filter(function (t) {
    return !(t[3] > 0 && inR(t[0], t[1]));
  });
  DEC = DEC.filter(function (d) {
    return !inR(d[0], d[1]);
  });
  function A(x, y, k, r) {
    trees.push([x, y, k, r, 0]);
  }
  var y;
  /* 초원 야영지: 울타리 + 입구 기둥(문) + 모닥불 */
  for (y = 36; y <= 290; y += 24) A(1016, y, "fence", 10);
  A(1016, 336, "oc_post_l", 16);
  A(1016, 470, "oc_post_r", 16);
  for (y = 500; y <= 812; y += 24) A(1016, y, "fence", 10);
  A(930, 545, "oc_fire", 14);
  A(905, 640, "oc_crates", 26);
  A(860, 150, "t3", 12);
  A(985, 130, "t5", 12);
  A(870, 720, "t5", 12);
  A(985, 740, "t3", 12);
  /* 고블린 야영지: 나무 울타리 + 입구 기둥(문) */
  for (y = 96; y <= 264; y += 24) A(2040, y, "oc_fence", 12);
  A(2040, 336, "oc_post_l", 16);
  A(2040, 470, "oc_post_r", 16);
  for (y = 500; y <= 776; y += 24) A(2040, y, "oc_fence", 12);
  A(1882, 236, "oc_totem_big", 10);
  A(1862, 110, "oc_totem_b", 6);
  A(1995, 112, "oc_totem_a", 6);
  A(1900, 690, "oc_totem_c", 8);
  A(1932, 160, "oc_banner0", 6);
  A(2002, 215, "oc_banner1", 6);
  A(2002, 640, "oc_banner2", 6);
  A(1950, 545, "oc_fire", 14);
  A(1905, 640, "oc_crates", 26);
  A(1890, 748, "oc_spikes", 16);
  A(1995, 748, "oc_spikes2", 16);
  /* 묘지 야영지: 철 울타리 + 석문 + 푸른 불꽃 화로 */
  for (y = 96; y <= 256; y += 20) A(3032, y, "gy_fence", 10);
  A(3032, 336, "gy_pil_l", 14);
  A(3032, 470, "gy_pil_r", 14);
  for (y = 510; y <= 776; y += 20) A(3032, y, "gy_fence", 10);
  A(3032, 84, "gy_post", 10);
  A(3032, 216, "gy_post", 10);
  A(3032, 610, "gy_post", 10);
  A(3032, 776, "gy_post", 10);
  A(3000, 326, "brzA", 14);
  A(3000, 486, "brzB", 14);
  A(2918, 300, "brzB", 14);
  A(2860, 130, "gy_t0", 10);
  A(2910, 120, "gy_t1", 10);
  A(2965, 135, "gy_t2", 10);
  A(2880, 215, "gy_cross0", 10);
  A(2860, 690, "gy_t3", 10);
  A(2915, 700, "gy_t4", 10);
  A(2975, 685, "gy_t2", 10);
  A(2990, 610, "gy_cross1", 10);
  A(2905, 600, "gy_sarc", 16);
  A(2930, 545, "gy_bones0", 0);
  A(2850, 530, "gy_bones1", 0);
  A(2955, 250, "gy_bones2", 0);
  A(2985, 520, "gy_sk0", 0);
  A(2890, 480, "gy_sk2", 0);
  A(2940, 430, "gy_sk1", 0);
  /* 골렘 유적 야영지: 고대 석주 울타리 + 입구 기둥 + 화로 */
  var sd = 11;
  function rr() {
    sd = (sd * 16807) % 2147483647;
    return sd / 2147483647;
  }
  for (y = 110; y <= 270; y += 30) A(4024, y, "rn_pil", 14);
  A(4024, 330, "rn_pil2", 14);
  A(4024, 480, "rn_pil2", 14);
  for (y = 510; y <= 780; y += 30) A(4024, y, "rn_pil", 14);
  A(4000, 322, "rn_torch", 8);
  A(4000, 490, "rn_torch", 8);
  A(3900, 150, "rn_arch", 20);
  A(3870, 210, "rn_crys", 10);
  A(3880, 640, "rn_crys", 10);
  A(3950, 700, "rn_rock", 10);
  /* 사냥터(x4060~4650): 무너진 석주 3쌍 + 수정 무더기 + 바위 — 사냥 동선이 막히지 않게 가장자리 위주로 배치.
     동쪽 보스방 통로(y360~472) 앞은 비워 둠 */
  [
    [4170, 150, "rn_pil"],
    [4170, 690, "rn_pil2"],
    [4410, 120, "rn_pil2"],
    [4410, 720, "rn_pil"],
    [4610, 200, "rn_pil"],
    [4610, 650, "rn_pil2"],
  ].forEach(function (q) {
    A(q[0], q[1], q[2], 14);
  });
  [
    [4300, 260, "rn_crys"],
    [4540, 300, "rn_stal"],
    [4260, 580, "rn_stal"],
    [4500, 570, "rn_crys"],
    [4120, 420, "rn_crys"],
  ].forEach(function (q) {
    A(q[0], q[1], q[2], 10);
  });
  [
    [4090, 230, "rn_rock"],
    [4330, 760, "rn_rock2"],
    [4560, 90, "rn_rock2"],
    [4640, 760, "rn_rock"],
    [4100, 620, "rn_rock2"],
  ].forEach(function (q) {
    A(q[0], q[1], q[2], 11);
  });
  /* 바닥 자갈(충돌 없음) */
  var ks = ["rn_rock", "rn_rock2"];
  for (var i2 = 0; i2 < 8; i2++) DEC.push([4080 + rr() * 560, 90 + rr() * 660, ks[i2 % 2]]);
})();
(function () {
  function out(t) {
    return !(t[0] > 4540 && t[1] > 300 && t[1] < 540);
  }
  trees = trees.filter(out);
  DEC = DEC.filter(out);
  function A(x, y, k, r) {
    trees.push([x, y, k, r, 0]);
  }
  var cx = 5360,
    cy = 420,
    i;
  for (i = 0; i < 8; i++) {
    var a = (i * Math.PI) / 4 + Math.PI / 8;
    A(
      Math.round(cx + Math.cos(a) * 290),
      Math.round(cy + Math.sin(a) * 270),
      i % 2 ? "rn_pil2" : "rn_pil",
      14,
    );
  }
  A(4975, 350, "rn_pil", 0);
  A(4975, 490, "rn_pil", 0);
  A(5020, 344, "rn_torch", 0);
  A(5020, 498, "rn_torch", 0);
  [
    [5035, 86],
    [5685, 86],
    [5035, 744],
    [5685, 744],
  ].forEach(function (p, j) {
    A(p[0], p[1], j % 2 ? "rn_crys" : "rn_stal", 10);
  });
  solid.push(
    { x: 4990, y: 40, w: 36, h: 32 },
    { x: 5694, y: 40, w: 36, h: 32 },
    { x: 4990, y: 760, w: 36, h: 32 },
    { x: 5694, y: 760, w: 36, h: 32 },
  );
})();
/* 슬라임 초원(야영지+사냥터)을 서쪽으로 800px 이동: 동쪽에 킹 슬라임 둥지를 잇기 위함 */
(function () {
  function sh(o) {
    if (o[1] < 900 && o[0] > 760 && o[0] < 1760) o[0] -= 800;
  }
  trees.forEach(sh);
  DEC.forEach(sh);
  CAMPS.a.x = 0;
  FIELD.x = 0;
  FIELD.w = 860;
})();
/* 파랑·빨강 슬라임 초원: 초록 초원(야영지 울타리·모닥불·나무·풀 장식)을 그대로 복사 + 안전지대 */
(function () {
  var tt = trees.filter(function (t) {
      return t[0] < 928 && t[1] < 832;
    }),
    dd = DEC.filter(function (d) {
      return d[0] < 928 && d[1] < 832;
    });
  /* 원래 사냥터(왼쪽 위 sx,sy)의 장식을 새 사냥터(o)에 띠를 끼워 복사 */
  function nzCopy(list, out, sx, sy, o, tree) {
    list.forEach(function (t) {
      nzOut(t[0] - sx, NZ_XB, NZ_BX).forEach(function (x) {
        nzOut(t[1] - sy, NZ_YB, NZ_BY).forEach(function (y) {
          out.push(tree ? [x + o.x, y + o.y, t[2], t[3], t[4]] : [x + o.x, y + o.y, t[2]]);
        });
      });
    });
  }
  [SLB, SLR, NA].forEach(function (o) {
    nzCopy(tt, trees, 0, 0, o, 1);
    nzCopy(dd, DEC, 0, 0, o, 0);
  });
  CAMPS.sb = { x: SLB.x, y: SLB.y, w: 216, h: NZ_H };
  CAMPS.sr = { x: SLR.x, y: SLR.y, w: 216, h: NZ_H };
  CAMPS.na = { x: NA.x, y: NA.y, w: 216, h: NZ_H };
  /* 칼 고블린·오크 숲: 고블린 숲(야영지 울타리·토템·깃발·모닥불·나무·풀 장식) 복사. 족장 전쟁터로 가는 남쪽 통로는 없음(아래 나무 줄이 막음) */
  var gt = trees.filter(function (t) {
      return t[0] >= 1792 && t[0] < 2720 && t[1] < 832;
    }),
    gd = DEC.filter(function (d) {
      return d[0] >= 1792 && d[0] < 2720 && d[1] < 832;
    });
  [GKB, GOB, NB].forEach(function (o) {
    nzCopy(gt, trees, 1792, 0, o, 1);
    nzCopy(gd, DEC, 1792, 0, o, 0);
  });
  CAMPS.gk = { x: GKB.x + 48, y: GKB.y + 48, w: 200, h: NZ_H - 96 };
  CAMPS.go = { x: GOB.x + 48, y: GOB.y + 48, w: 200, h: NZ_H - 96 };
  CAMPS.nb = { x: NB.x + 48, y: NB.y + 48, w: 200, h: NZ_H - 96 };
  /* 스켈레톤 궁수·거대 스켈레톤 던전: 스켈레톤 던전 위쪽(묘비·관·제단·울타리·야영지) 복사. 해골 왕 통로는 없음 */
  var st = trees.filter(function (t) {
      return t[0] >= 2784 && t[0] < 3712 && t[1] < 832;
    }),
    sd = DEC.filter(function (d) {
      return d[0] >= 2784 && d[0] < 3712 && d[1] < 832;
    });
  [SKA, SKG, NC].forEach(function (o) {
    nzCopy(st, trees, 2784, 0, o, 1);
    nzCopy(sd, DEC, 2784, 0, o, 0);
  });
  CAMPS.sa = { x: SKA.x + 48, y: SKA.y + 48, w: 200, h: NZ_H - 96 };
  CAMPS.sg = { x: SKG.x + 48, y: SKG.y + 48, w: 200, h: NZ_H - 96 };
  CAMPS.nc = { x: NC.x + 48, y: NC.y + 48, w: 200, h: NZ_H - 96 };
  /* 골렘 유적 3곳: 유적 앞쪽(석주 울타리·화로·석주·수정·바위) 복사. 동쪽 보스방 통로는 없음 */
  var lt = trees.filter(function (t) {
      return t[0] >= 3776 && t[0] < 4704 && t[1] < 832;
    }),
    ld = DEC.filter(function (d) {
      return d[0] >= 3776 && d[0] < 4704 && d[1] < 832;
    });
  [
    ["nd", GLD],
    ["ga", GLA],
    ["gn", GLN],
  ].forEach(function (q) {
    nzCopy(lt, trees, 3776, 0, q[1], 1);
    nzCopy(ld, DEC, 3776, 0, q[1], 0);
    CAMPS[q[0]] = { x: q[1].x + 48, y: q[1].y + 48, w: 200, h: NZ_H - 96 };
  });
})();

var P = {
  x: 900,
  y: 2300,
  r: 14,
  gold: 0,
  mm: 60,
  st: { hp: 0, atk: 0, mp: 0, spd: 0, reg: 0 } /* 능력치 5가지 (stats-potions.js) */,
  peq: { hp: null, at: null, sp: null, mp: null, mv: null },
  wp: 0,
  qi: 0,
  qk: 0,
  bi: 0,
  bk: 0,
  ci: 0,
  ck: 0,
  di: 0,
  dk: 0,
  qon: "" /* 지금 맡은 퀘스트 (quest-talk.js) */,
  slow: 0,
  hfx: 0,
  inv: {},
  eq: { head: null, body: null, feet: null, ring: null, neck: null },
  enh: {} /* 장착 중인 장비의 강화 단계 */,
  enb: {} /* 가방 속 같은 장비 칸별 강화 단계 (enbLv) */,
  lk: {} /* 장착 중인 장비 잠금 */,
  lkb: {} /* 가방 속 칸별 잠금 (lockOn) */,
  smp: {} /* 강화 실패 보정: 장비 id → 다음 시도에 더하는 확률(%p) */,
  job: "",
  mp: 50,
  nd: 0,
  dead: false,
  dt: 0,
  sk: 0,
  crit: 0,
  buf: {},
  eqW: null,
  hp: 50,
  max: 50,
  lv: 1,
  xp: 0,
  face: { x: 1, y: 0 },
  cd: 0,
  hit: 0,
  swing: 0,
  tx: null,
  ty: null,
};
var mobs = [],
  fx = [],
  keys = {},
  t0 = 0;
function rnd(a, b) {
  return a + Math.random() * (b - a);
}
// prettier-ignore
var ZONES=[{id:'a',x:868,y:0,w:860,h:832,i:0,walk:[{x:868,y:384,w:280,h:104},{x:1090,y:56,w:600,h:720}]},{id:'b',x:1792,y:736,w:928,h:992,i:0,walk:[{x:2400,y:768,w:128,h:224},{x:1856,y:960,w:800,h:736}]},{id:'c',x:2784,y:736,w:928,h:992,i:0,walk:[{x:3456,y:768,w:128,h:224},{x:2848,y:960,w:800,h:736}]},{id:'d',x:4568,y:0,w:1192,h:832,i:32,walk:[{x:4600,y:360,w:450,h:112},{x:4990,y:40,w:740,h:752}]},{"id":"h","x":0,"y":940,"w":1800,"h":2100,"i":0,"walk":[{"x":1252,"y":2052,"w":546,"h":96},{"x":2,"y":2052,"w":546,"h":96},{"x":852,"y":2452,"w":96,"h":556},{"x":852,"y":1352,"w":96,"h":416},{"x":852,"y":1352,"w":216,"h":96},{"x":972,"y":1212,"w":96,"h":236},{"x":732,"y":1212,"w":336,"h":96},{"x":732,"y":1072,"w":96,"h":236},{"x":732,"y":1072,"w":216,"h":96},{"x":852,"y":952,"w":96,"h":216}],"disc":[{"x":900,"y":2100,"r":476}]},{"id":"r","x":0,"y":3200,"w":634,"h":458,"i":0,"walk":[{"x":31,"y":3285,"w":572,"h":351},{"x":275,"y":3585,"w":84,"h":69}]}];
/* 슬라임 사냥터 3곳 (유저 요청: 사냥터마다 3단계, 20레벨 간격). 초록 = zone a(0,0), 파랑·빨강은 사냥터 부분만 같은 모양으로 오른쪽 아래 빈 땅에.
   킹 슬라임 둥지는 원래 자리(초록 초원 동쪽) 그대로 (유저 요청: 보스는 원래 있던 곳) */
ZONES.push(
  { id: "sb", x: SLB.x, y: SLB.y, w: NZ_W, h: NZ_H, i: 0, walk: [{ x: SLB.x, y: SLB.y, w: NZ_W, h: NZ_H }] },
  { id: "sr", x: SLR.x, y: SLR.y, w: NZ_W, h: NZ_H, i: 0, walk: [{ x: SLR.x, y: SLR.y, w: NZ_W, h: NZ_H }] },
  { id: "na", x: NA.x, y: NA.y, w: NZ_W, h: NZ_H, i: 0, walk: [{ x: NA.x, y: NA.y, w: NZ_W, h: NZ_H }] },
);
/* 고블린 숲 3곳: 칼 고블린(gk)·오크(go) 숲 = 고블린 숲의 야영지·숲 부분과 같은 모양 (족장 전쟁터는 원래 숲에만) */
[
  ["gk", GKB],
  ["go", GOB],
  ["nb", NB],
].forEach(function (q) {
  var o = q[1];
  ZONES.push({
    id: q[0],
    x: o.x,
    y: o.y,
    w: NZ_W,
    h: NZ_H,
    i: 0,
    walk: [{ x: o.x + 32, y: o.y + 32, w: NZ_W - 64, h: NZ_H - 64 }],
  });
});
/* 스켈레톤 던전 3곳: 궁수(sa)·거대 스켈레톤(sg) 던전 = 스켈레톤 던전 위쪽과 같은 모양 (해골 왕의 방은 원래 던전에만) */
[
  ["sa", SKA],
  ["sg", SKG],
  ["nc", NC],
  ["nd", GLD],
  ["ga", GLA],
  ["gn", GLN],
].forEach(function (q) {
  var o = q[1];
  ZONES.push({
    id: q[0],
    x: o.x,
    y: o.y,
    w: NZ_W,
    h: NZ_H,
    i: 0,
    walk: [{ x: o.x + 32, y: o.y + 32, w: NZ_W - 64, h: NZ_H - 64 }],
  });
});
/* 광장 서쪽 갈림길: 세로 흙길 + 위(궁수)·아래(거대 스켈레톤) 포탈 원판 (그림 tools/build-hub-forks.py) */
ZONES[4].walk.push({ x: 146, y: 1912, w: 108, h: 374 });
ZONES[4].disc.push({ x: 200, y: 1912, r: 64 }, { x: 200, y: 2286, r: 64 });
/* 북쪽 다리 건너 왼쪽 골목: 펫 조련사의 집 · 빠칭코 가게 앞 (유저 새 건물 2026.12.27, 길 그림 = hub-parts/walk.json) */
ZONES[4].walk.push({ x: 600, y: 1468, w: 300, h: 74 }, { x: 462, y: 1502, w: 188, h: 76 });
/* 광장 남쪽 갈림길: 가로 흙길 + 왼쪽(칼 고블린)·오른쪽(오크) 포탈 원판 (그림 tools/build-hub-forks.py) */
ZONES[4].walk.push({ x: 740, y: 2772, w: 320, h: 96 });
ZONES[4].disc.push({ x: 740, y: 2820, r: 64 }, { x: 1060, y: 2820, r: 64 });
/* 광장 동쪽 갈림길: 세로 흙길 + 위(파랑)·아래(빨강) 포탈 원판 (그림 tools/build-hub-forks.py) */
ZONES[4].walk.push({
  x: 1590,
  y: 1890,
  w: 100,
  h: 396,
}); /* 위쪽 유적 길(dim-ruins.js)과 겹치게 (파랑 원판을 옮긴 뒤 y 1920 근처 틈) */
/* 광장 북쪽 꼬불꼬불한 길: 굽은 곳마다 길 바로 옆 풀밭에 골렘 포탈 (아래부터 이끼 · 흑요석 · 푸른 균열, 맨 위 길 끝 = 용암 지대). 원판 그림 build-hub-forks.py GPADS. 예전 좌우 갈래·원판은 없앰 */
ZONES[4].disc.push({ x: 1136, y: 1400, r: 72 }, { x: 664, y: 1260, r: 72 }, { x: 664, y: 1120, r: 72 });
/* 길 → 원판 잇는 칸 (원판 r72와 길 사이에 몸 반지름만큼 틈이 생겨 못 들어가던 문제, 유저 2026.12.18 "골렘 포탈 못 탐") */
ZONES[4].walk.push(
  { x: 1040, y: 1360, w: 100, h: 80 },
  { x: 660, y: 1220, w: 100, h: 80 },
  { x: 660, y: 1080, w: 100, h: 80 },
);
/* 파랑 원판은 세로 길 오른쪽 풀밭(유저 2026.12.19 "슬라임 포탈을 뚫고 지나가야 차원의 문이 나오는 게 이상함") + 길과 잇는 칸 */
ZONES[4].disc.push({ x: 1734, y: 1968, r: 64 }, { x: 1640, y: 2286, r: 64 });
ZONES[4].walk.push({ x: 1660, y: 1928, w: 80, h: 80 });
var SZ = {
  lk: { x: 2848, y: 960, w: 800, h: 736 },
  gb: { x: 1856, y: 960, w: 800, h: 736 },
  sk: { x: 1090, y: 56, w: 600, h: 720 },
  a: { x: NA.x, y: NA.y + 32, w: 860 + NZ_BX, h: 736 + NZ_BY },
  sb: { x: SLB.x, y: SLB.y + 32, w: 860 + NZ_BX, h: 736 + NZ_BY },
  sr: { x: SLR.x, y: SLR.y + 32, w: 860 + NZ_BX, h: 736 + NZ_BY },
  gk: { x: GKB.x + 48, y: GKB.y + 48, w: 832 + NZ_BX, h: 736 + NZ_BY },
  go: { x: GOB.x + 48, y: GOB.y + 48, w: 832 + NZ_BX, h: 736 + NZ_BY },
  sa: { x: SKA.x + 48, y: SKA.y + 48, w: 832 + NZ_BX, h: 736 + NZ_BY },
  sg: { x: SKG.x + 48, y: SKG.y + 48, w: 832 + NZ_BX, h: 736 + NZ_BY },
  b: { x: NB.x + 48, y: NB.y + 48, w: 832 + NZ_BX, h: 736 + NZ_BY },
  c: { x: NC.x + 48, y: NC.y + 48, w: 832 + NZ_BX, h: 736 + NZ_BY },
  d: { x: GLD.x + 48, y: GLD.y + 48, w: 832 + NZ_BX, h: 736 + NZ_BY },
  ga: { x: GLA.x + 48, y: GLA.y + 48, w: 832 + NZ_BX, h: 736 + NZ_BY },
  gn: { x: GLN.x + 48, y: GLN.y + 48, w: 832 + NZ_BX, h: 736 + NZ_BY },
  e: { x: 4990, y: 40, w: 740, h: 752 },
};
// prettier-ignore
/* 보스 레벨 패치(유저 "슬라임 60 · 고블린 120 · 스켈레톤 180 · 골렘 240, 권장 레벨 5명이 10분"): 체력 = 그 레벨 그 사냥터 장비 +0 풀세트 5직업 실측 DPS 합 × 0.6(피하는 시간) × 600초,
   피해 = 보통 공격(×1) 한 대가 그 레벨 평균 체력의 약 15% (보스방 방어 계수 6 기준). 졸개(gbmin·skmin)도 보스 레벨에 맞춤 */
var MT={slime:{name:'초록 슬라임',lv:1,hp:20,xp:14,g:1,dmg:3,sp:60,ad:130,th:22,r:14,z:'a'},goblin:{name:'고블린',lv:61,hp:2210,xp:400,g:60,dmg:90,sp:76,ad:160,th:30,r:14,z:'b'},skel:{name:'스켈레톤 병사',lv:121,hp:6200,xp:1050,g:150,dmg:160,sp:62,ad:180,th:40,r:15,z:'c'},boss:{name:'고대 룬 골렘 · 유적의 수호자',lv:240,hp:510000,xp:40000,g:60000,dmg:2590,sp:68,ad:9999,th:150,r:36,z:'e',boss:1},sking:{name:'킹 슬라임 · 초원의 폭군',lv:60,hp:150000,xp:16000,g:15000,dmg:220,sp:58,ad:9999,th:120,r:40,z:'sk',boss:1},lich:{name:'해골 왕 · 망자의 군주',lv:180,hp:390000,xp:24000,g:45000,dmg:1540,sp:62,ad:9999,th:150,r:34,z:'lk',boss:1},skmin:{name:'해골 졸개',lv:178,hp:8000,xp:700,g:0,dmg:660,sp:66,ad:9999,th:40,r:15,z:'lk',nor:1,sync:1},archer:{name:'스켈레톤 궁수',lv:141,hp:6800,xp:1350,g:190,dmg:150,sp:55,ad:330,th:40,r:15,z:'sa'},golem1:{name:'이끼 낀 화강암 골렘',lv:181,hp:11000,xp:2100,g:290,dmg:215,sp:46,ad:200,th:58,r:20,z:'d'},golem2:{name:'과부하된 흑요석 룬 골렘',lv:201,hp:12800,xp:2550,g:340,dmg:235,sp:52,ad:230,th:64,r:22,z:'ga'},golem3:{name:'푸른 균열 골렘',lv:221,hp:15000,xp:3000,g:400,dmg:255,sp:54,ad:240,th:74,r:24,z:'gn'},gbk:{name:'고블린 족장 · 피도끼 그론',lv:120,hp:270000,xp:16000,g:30000,dmg:840,sp:72,ad:9999,th:140,r:32,z:'gb',boss:1},gbmin:{name:'고블린 친위대',lv:118,hp:4000,xp:300,g:0,dmg:400,sp:80,ad:9999,th:30,r:14,z:'gb',nor:1,sync:1},bslime:{name:'파랑 슬라임',lv:21,hp:272,xp:150,g:14,dmg:26,sp:66,ad:150,th:30,r:16,z:'sb'},rslime:{name:'빨강 슬라임',lv:41,hp:1445,xp:270,g:42,dmg:72,sp:70,ad:170,th:36,r:18,z:'sr'},gknife:{name:'칼 고블린',lv:81,hp:3230,xp:580,g:85,dmg:110,sp:84,ad:180,th:40,r:15,z:'gk'},orc:{name:'오크',lv:101,hp:4590,xp:800,g:115,dmg:135,sp:70,ad:190,th:54,r:22,z:'go'},sgiant:{name:'거대 스켈레톤',lv:161,hp:9500,xp:1700,g:240,dmg:195,sp:56,ad:200,th:66,r:24,z:'sg'}};
var SKX = 1390,
  SKY = 420,
  LKX = 3248,
  LKY = 1290,
  GBX = 2256,
  GBY = 1330;
var shots = [],
  rings = [];
/* 기절 (2026.12.19 용암 드래곤 비행 돌진): 움직임·공격·스킬 못 함 */
function applyStun(s) {
  if (P.dead || (typeof DEV !== "undefined" && DEV.god)) return;
  if (!(P.stun > 0)) fx.push({ x: P.x, y: P.y - 44, t: 1.1, s: "기절!", c: "#ffe066" });
  P.stun = Math.max(P.stun || 0, s);
}
function applySlow(s) {
  if (hidMiss()) return;
  var was = P.slow > 0;
  P.slow = Math.max(P.slow, s);
  if (!was) fx.push({ x: P.x, y: P.y - 34, t: 1.1, s: "둔화! 이동속도 50%", c: "#8fd8ff" });
}
/* 나중 파일에서 붙이는 보스 (js/boss-df.js 산·바다 보스): {x, y 첫 자리, init(m), ai(m, dt, pin, d, dx, dy), draw(m), die(m), room 보스방 사각형} */
var BOSS_EXT = {};
function spawn(type) {
  if (
    MT[type].boss &&
    mobs.some(function (q) {
      return q.type === type && !q.dead;
    })
  )
    return;
  var t = MT[type],
    z = SZ[t.z],
    x,
    y,
    n = 0;
  do {
    x = rnd(z.x + 60 + 140, z.x + z.w - 60);
    y = rnd(z.y + 60, z.y + z.h - 60);
    if (type === "boss") {
      x = 5360;
      y = 420;
    }
    if (type === "sking") {
      x = SKX;
      y = SKY;
    }
    if (type === "lich") {
      x = LKX;
      y = LKY;
    }
    if (type === "gbk") {
      x = GBX;
      y = GBY;
    }
    if (type === "ldr") {
      x = LZ.dragonRoom.spawn.x;
      y = LZ.dragonRoom.spawn.y;
      break;
    }
    if (type === "sdr") {
      x = SDX;
      y = SDY;
      break;
    }
    if (BOSS_EXT[type]) {
      x = BOSS_EXT[type].x;
      y = BOSS_EXT[type].y;
      break;
    }
    n++;
  } while (n < 30 && mobBlocked(x, y, t.r + 4));
  mobs.push({
    type: type,
    name: t.name,
    lv: t.lv,
    xp: t.xp,
    g: t.g,
    dmg: MOB_BAL[type]
      ? Math.round(MOB_BAL[type][1] * (typeof LVM !== "undefined" && LVM[type] ? LV_DMG : 1))
      : Math.round(t.dmg * MOB_DMG_MUL * (t.boss || t.nor ? 1 : MOB_FIELD_DMG) * (MOB_TYPE_MUL[type] || 1)),
    sp: t.sp,
    ad: t.ad >= 9999 ? t.ad : Math.max(type === "archer" ? 240 : 0, Math.round(t.ad * MOB_AGGRO_MUL)),
    th: t.th,
    z: z,
    x: x,
    y: y,
    r: t.r,
    hp: mobHpOf(type),
    max: mobHpOf(type),
    vx: 0,
    vy: 0,
    wt: 0,
    cd: 0,
    atk: 0,
    wind: 0,
    flash: 0,
  });
  if (type === "boss") {
    var bm = mobs[mobs.length - 1];
    bm.st = "idle";
    bm.tm = 0;
    bm.tT = 1;
    bm.cd1 = 2;
    bm.cd2 = 7;
    bm.cd3 = 4;
    bm.enr = false;
  }
  if (type === "sking") skInit(mobs[mobs.length - 1]);
  if (type === "lich") lkInit(mobs[mobs.length - 1]);
  if (type === "gbk") gbInit(mobs[mobs.length - 1]);
  if (type === "ldr") ldInit(mobs[mobs.length - 1]);
  if (type === "sdr") sdInit(mobs[mobs.length - 1]);
  if (BOSS_EXT[type]) BOSS_EXT[type].init(mobs[mobs.length - 1]);
}

var nearShop = false,
  nearNpc = false,
  nearTravel = false,
  nearPortal = false;
// prettier-ignore
var NEWSPR={"w_arc1": "img/w_arc1.png", "w_arc2": "img/w_arc2.png", "w_arc3": "img/w_arc3.png", "w_arc4": "img/w_arc4.png", "w_arc5": "img/w_arc5.png", "w_hea1": "img/w_hea1.png", "w_hea2": "img/w_hea2.png", "w_hea3": "img/w_hea3.png", "w_hea4": "img/w_hea4.png", "w_hea5": "img/w_hea5.png", "w_war1": "img/w_war1.png", "w_war2": "img/w_war2.png", "w_war3": "img/w_war3.png", "w_war4": "img/w_war4.png", "w_war5": "img/w_war5.png", "w_ass1": "img/w_ass1.png", "w_ass2": "img/w_ass2.png", "w_ass3": "img/w_war3.png", "w_ass4": "img/w_war4.png", "w_ass5": "img/w_war5.png", "i_head1": "img/i_head1.png", "i_head2": "img/i_head2.png", "i_head3": "img/i_head3.png", "i_head4": "img/i_head4.png", "i_head5": "img/i_head5.png", "i_body1": "img/i_body1.png", "i_body2": "img/i_body2.png", "i_body3": "img/i_body3.png", "i_body4": "img/i_body4.png", "i_body5": "img/i_body5.png", "i_feet1": "img/i_feet1.png", "i_feet2": "img/i_feet2.png", "i_feet3": "img/i_feet3.png", "i_feet4": "img/i_feet4.png", "i_feet5": "img/i_feet5.png", "i_ring1": "img/i_ring1.png", "i_ring2": "img/i_ring2.png", "i_ring3": "img/i_ring3.png", "i_ring4": "img/i_ring4.png", "i_ring5": "img/i_ring5.png", "i_neck1": "img/i_neck1.png", "i_neck2": "img/i_neck2.png", "i_neck3": "img/i_neck3.png", "i_neck4": "img/i_neck4.png", "i_neck5": "img/i_neck5.png", "smithy": "img/tw_smithy.png", "p_hp1": "img/p_hp1.png", "p_hp2": "img/p_hp2.png", "p_hp3": "img/p_hp3.png", "p_at1": "img/p_at1.png", "p_at2": "img/p_at2.png", "p_at3": "img/p_at3.png", "p_sp1": "img/p_sp1.png", "p_sp2": "img/p_sp2.png", "p_sp3": "img/p_sp3.png", "anvil": "img/anvil.png", "btn_up": "img/btn_up.png", "btn_resp": "img/asset4.png", "fire": "img/fire.png", "master": "img/master.png", "fx_spin": "img/fx_spin.png", "fx_fan": "img/fx_fan.png", "fx_heal": "img/fx_heal.png", "fx_shadow": "img/fx_shadow.png", "fx_dbl": "img/fx_dbl.png", }; // prettier-ignore
var SPR = {
  leo_front: "img/leo_front.png",
  leo_back: "img/leo_back.png",
  leo_left: "img/leo_left.png",
  leo_right: "img/leo_right.png",
  leo_left_w1: "img/leo_left_w1.png",
  leo_left_w2: "img/leo_left_w2.png",
  leo_right_w1: "img/leo_right_w1.png",
  leo_right_w2: "img/leo_right_w2.png",
  gorman_front: "img/gorman_front_b.png",
  gorman_back: "img/gorman_back_b.png",
  gorman_left: "img/gorman_left_b.png",
  gorman_right: "img/gorman_right_b.png",
  shop: "img/shop.png",
  inn: "img/inn.png",
  sw1: "img/sw1.png",
  sw2: "img/sw2.png",
  sw3: "img/sw3.png",
  sw4: "img/sw4.png",
  sl0: "img/sl0.png",
  sl1: "img/sl1.png",
  sl2: "img/sl2.png",
  t0: "img/t0.png",
  t1: "img/t1.png",
  t2: "img/t2.png",
  t3: "img/t3.png",
  t4: "img/t4.png",
  t5: "img/t5.png",
  t6: "img/t6.png",
  t7: "img/t7.png",
  d0: "img/d0.png",
  d1: "img/d1.png",
  d2: "img/d2.png",
  d3: "img/d3.png",
  d4: "img/d4.png",
  d5: "img/d5.png",
  d6: "img/d6.png",
  d7: "img/d7.png",
  d8: "img/d8.png",
  d9: "img/d9.png",
  g0: "img/g0.png",
  g1: "img/g1.png",
  g2: "img/g2.png",
  g3: "img/g3.png",
  g4: "img/g4.png",
  g5: "img/g5.png",
  g6: "img/g6.png",
  g7: "img/g7.png",
  f0: "img/f0.png",
  f1: "img/f1.png",
  f2: "img/f2.png",
  f3: "img/f3.png",
  f4: "img/f4.png",
  p1: "img/p1.png",
  p2: "img/p2.png",
  cTL: "img/cTL.png",
  cTR: "img/cTR.png",
  cBL: "img/cBL.png",
  cBR: "img/cBR.png",
  sT: "img/sT.png",
  sB: "img/sB.png",
  sL: "img/sL.png",
  sR: "img/sR.png",
  med: "img/med.png",
  df0: "img/df0.png",
  gl1: "img/gl1.png",
  ft3: "img/ft3.png",
  gs5: "img/gs5.png",
  ft1: "img/ft1.png",
  df5: "img/df5.png",
  ft2: "img/ft2.png",
  rn1: "img/rn1.png",
  fl0: "img/fl0.png",
  bs2: "img/bs2.png",
  rk1: "img/rk1.png",
  gl2: "img/gl2.png",
  ss2: "img/ss2.png",
  rk2: "img/rk2.png",
  bnB: "img/bnB.png",
  crypt: "img/crypt.png",
  gs0: "img/gs0.png",
  tn_front: "img/tn_front_b.png",
  df3: "img/df3.png",
  wl: "img/wl.png",
  camp: "img/camp.png",
  sa0: "img/sa0.png",
  fn0: "img/fn0.png",
  gs3: "img/gs3.png",
  rk0: "img/rk0.png",
  sa3: "img/sa3.png",
  rn0: "img/rn0.png",
  torch: "img/torch.png?v=4a408d67",
  bn2: "img/bn2.png",
  fn1: "img/fn1.png",
  df7: "img/df7.png",
  gl3: "img/gl3.png",
  fw: "img/fw.png",
  gd0: "img/gd0.png",
  bn0: "img/bn0.png",
  sarc: "img/sarc.png",
  tn_back: "img/tn_back_b.png",
  bnA: "img/bnA.png",
  gl0: "img/gl0.png",
  lg0: "img/lg0.png",
  fl1: "img/fl1.png",
  fl2: "img/fl2.png",
  df1: "img/df1.png",
  bs0: "img/bs0.png",
  gd1: "img/gd1.png",
  rk4: "img/rk4.png",
  gd2: "img/gd2.png",
  dt1: "img/dt1.png",
  fence: "img/fence.png",
  fl3: "img/fl3.png",
  ga: "img/ga.png",
  hut: "img/hut.png",
  lg1: "img/lg1.png",
  lg2: "img/lg2.png",
  sas: "img/sas.png",
  sa2: "img/sa2.png",
  sa1: "img/sa1.png",
  tower: "img/tower.png",
  ss1: "img/ss1.png",
  gs2: "img/gs2.png",
  sh: "img/sh.png",
  ssa: "img/ssa.png",
  df6: "img/df6.png",
  df2: "img/df2.png",
  df4: "img/df4.png",
  dt0: "img/dt0.png",
  gd3: "img/gd3.png",
  ss3: "img/ss3.png",
  rkd: "img/rkd.png",
  ft0: "img/ft0.png",
  rk3: "img/rk3.png",
  gs4: "img/gs4.png",
  gs1: "img/gs1.png",
  cx: "img/cx.png",
  bs1: "img/bs1.png",
  altar: "img/altar.png",
  bn1: "img/bn1.png",
  ss0: "img/ss0.png",
  oc_spikes: "img/oc_spikes.png",
  oc_totem_big: "img/oc_totem_big.png",
  oc_spikes2: "img/oc_spikes2.png",
  oc_totem_c: "img/oc_totem_c.png",
  gy_bones2: "img/gy_bones2.png",
  gy_post: "img/gy_post.png",
  gy_t2: "img/gy_t2.png",
  oc_post_r: "img/oc_post_r.png",
  oc_banner0: "img/oc_banner0.png",
  gy_cross0: "img/gy_cross0.png",
  oc_fence: "img/oc_fence.png",
  gy_t4: "img/gy_t4.png",
  oc_fire: "img/oc_fire.png",
  gy_bones1: "img/gy_bones1.png",
  gy_cross1: "img/gy_cross1.png",
  gy_t3: "img/gy_t3.png",
  oc_banner2: "img/oc_banner2.png",
  oc_totem_a: "img/oc_totem_a.png",
  gy_sk1: "img/gy_sk1.png",
  gy_pil_r: "img/gy_pil_r.png",
  gy_pil_l: "img/gy_pil_l.png",
  gy_brz0: "img/gy_brz0.png",
  gy_sk0: "img/gy_sk0.png",
  gy_sk2: "img/gy_sk2.png",
  oc_post_l: "img/oc_post_l.png",
  gy_brz1: "img/gy_brz1.png",
  gy_t0: "img/gy_t0.png",
  gy_fence: "img/gy_fence.png",
  oc_crates: "img/oc_crates.png",
  oc_totem_b: "img/oc_totem_b.png",
  oc_banner1: "img/oc_banner1.png",
  gy_sarc: "img/gy_sarc.png",
  gy_bones0: "img/gy_bones0.png",
  gy_t1: "img/gy_t1.png",
  brak_front: "img/brak_front_b.png",
  brak_back: "img/brak_back_b.png",
  brak_left: "img/brak_left_b.png",
  brak_right: "img/brak_right_b.png",
  ethan_front: "img/ethan_front_b.png",
  ethan_back: "img/ethan_back_b.png",
  ethan_left: "img/ethan_left_b.png",
  ethan_right: "img/ethan_right_b.png",
  nil: "img/nil.png",
  ic_slime_jelly: "img/ic_slime_jelly.png",
  wp_bone: "img/wp_bone.png",
  ic_helm_skel: "img/ic_helm_skel.png",
  ic_goblin_leather: "img/ic_goblin_leather.png",
  ic_arrowhead: "img/ic_arrowhead.png",
  ic_hood_slime: "img/ic_hood_slime.png",
  wp_goblin: "img/wp_goblin.png",
  ic_bone_shard: "img/ic_bone_shard.png",
  ic_armor_goblin: "img/ic_armor_goblin.png",
  ic_wraith_dust: "img/ic_wraith_dust.png",
  wp_jelly: "img/wp_jelly.png",
  ic_armor_skel: "img/ic_armor_skel.png",
  ic_helm_goblin: "img/ic_helm_goblin.png",
  ic_goblin_tooth: "img/ic_goblin_tooth.png",
  ic_slime_core: "img/ic_slime_core.png",
  ic_cloak_wraith: "img/ic_cloak_wraith.png",
  wp_spirit: "img/wp_spirit.png",
  ic_bowstring: "img/ic_bowstring.png",
};
Object.assign(SPR, NEWSPR);
/* 마나 물약(mp)·이동 속도 물약(mv) 그림 = 체력 물약 색만 바꿈 (2026.12.18 유저 "마나 회복 포션, 이동속도 증가 포션") */
[1, 2, 3].forEach(function (i) {
  SPR["p_mp" + i] = "img/p_mp" + i + ".png";
  SPR["p_mv" + i] = "img/p_mv" + i + ".png";
});
var BLD = [],
  SHOPX = 751,
  SHOPY = 1880;
/* 그림은 처음 쓸 때 받는다 (예전엔 켤 때 3천 장 · 67MB를 한꺼번에 받아서 켤 때도 느리고 게임하는 동안에도 끊겼음, 유저 2026.12.24 "슬슬 렉 걸리던데").
   lzIm(주소) = 아직 안 받은 그림, imgOn(그림) = 받기 시작. IMG[이름]으로 꺼내면 저절로 받음.
   구역마다 쓸 그림은 들어가기 조금 전에 미리 받음(preload.js) */
function lzIm(u) {
  var im = new Image();
  im.lz = u;
  return im;
}
function imgOn(im) {
  if (!im) return im;
  if (im.lz) {
    var u = im.lz;
    im.lz = "";
    if (BIG_RE.test(u) && typeof createImageBitmap === "function") bigLoad(im, u);
    else imgLoad(im, u);
  }
  if (im.bm) im.ut = performance.now();
  return im.bm || im;
}
function imgLoad(im, u) {
  var n = 0;
  /* 인터넷이 잠깐 끊겨 못 받았으면 4 · 8 · 16초 뒤 다시 */
  im.onerror = function () {
    if (n++ < 3)
      setTimeout(function () {
        im.src = u;
      }, 2000 << n);
  };
  im.src = u;
}
/* 큰 그림(바닥 · 보스 · 효과 시트)은 뒤에서 풀어 둠: 그냥 쓰면 처음 그리는 순간 화면이 40~90ms 멈췄음
   (유저 2026.12.28 "사양이 높아도 렉이 좀 걸리는 듯"). decode()는 도화지에 그릴 때 소용없었고 createImageBitmap(blob)만 안 멈춤.
   다 풀리면 imgOn(im) · IMG[이름]이 풀린 그림(im.bm)을 돌려줌 → 큰 그림은 lzIm에 넣고 꼭 이 둘로 꺼내 쓸 것.
   푸는 동안은 complete가 false. 안 되면 예전처럼 받음 */
var BIG_RE = /img\/(\w+_bg|br_\w+|hubbg|sec_\w+|\w*atlas|lava_dragon|pfx_\w+|sx_\w+)\.webp/,
  BIG_BG = /_bg\.|\/br_|\/sec_/ /* 구역 바닥: 요즘 쓴 BIG_N장만 풀어 둠 (한 장 약 14MB) */,
  BIG_N = 3,
  bigL = [];
/* 한 파일 HTML이면 파일 안의 그림(tools/launcher.js __B · __A)에서, 아니면 인터넷(받아 둔 것)에서 */
function bigBlob(u) {
  var k = u.replace(/\?v=\w*$/, "");
  if (typeof __B === "object" && __B && __B[k]) return Promise.resolve(__B[k]);
  if (typeof __A === "object" && __A && Object.prototype.hasOwnProperty.call(__A, k))
    u = "data:image/webp;base64," + __A[k];
  return fetch(u).then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.blob();
  });
}
function bigLoad(im, u) {
  Object.defineProperty(im, "complete", { value: false, configurable: true });
  bigBlob(u)
    .then(function (b) {
      return createImageBitmap(b);
    })
    .then(function (bm) {
      bm.complete = true;
      bm.naturalWidth = bm.width;
      bm.naturalHeight = bm.height;
      im.bm = bm;
      im.ut = performance.now();
      if (!BIG_BG.test(u)) return;
      if (bigL.length >= BIG_N) {
        bigL.sort(function (a, b) {
          return b.im.ut - a.im.ut;
        });
        var o = bigL.pop();
        o.im.bm.close();
        o.im.bm = null; /* 다시 쓰면 그때 다시 풂 */
        o.im.lz = o.u;
      }
      bigL.push({ im: im, u: u });
    })
    .catch(function () {
      delete im.complete;
      imgLoad(im, u);
    });
}
var IMG = new Proxy(
  {},
  {
    get: function (o, k) {
      var im = o[k];
      return im && (im.lz || im.bm) ? imgOn(im) : im;
    },
  },
);
SPR.ic_boss_crystal = "img/ic_boss_crystal.png";
/* 대장간 강화 연출 (tools/cut-smith-fx.py) */
SPR.sm_hammer = "img/sm_hammer.webp";
SPR.sm_spark = "img/sm_spark.webp";
SPR.sm_ok = "img/sm_ok.webp";
SPR.sm_fail = "img/sm_fail.webp";
SPR.hb_tav = "img/tw_inn.png";
SPR.hb_food = "img/tw_food.png";
SPR.hb_pot = "img/tw_potion.png";
SPR.hb_arm = "img/tw_armor.png";
SPR.hb_shop = "img/tw_shop.png";
SPR.tw_arena = "img/tw_arena.png";
SPR.tw_travel = "img/tw_travel.png";
SPR.tw_tower = "img/tw_tower.png";
SPR.tw_pet = "img/tw_pet.png";
SPR.tw_tent = "img/tw_tent.png";
SPR.hubbg = "img/hubbg.webp?v=9ddf44bd";
SPR.restbg = "img/restbg.webp";
SPR.rest_owner = "img/rest_owner.png";
SPR.fx_mag_c = "img/fx_mag_c.png";
SPR.fx_mag_b = "img/fx_mag_b.png";
SPR.fx_mag = "img/fx_mag.png";
SPR.fx_slash = "img/fx_slash.png";
SPR.sk_atlas = "img/sk_atlas.webp";
SPR.ic_king_crown = "img/ic_king_crown.png";
SPR.lk_atlas = "img/lk_atlas.webp";
SPR.portal = "img/portal.png";
SPR.portal_g = "img/portal_g.png";
SPR.portal_r = "img/portal_r.png";
SPR.portal_p = "img/portal_p.png";
/* 칼 고블린·오크 (tools/cut-goblin-tiers.py): gk 줄 0 정면 · 1 걷기 · 3 공격 · 4 맞음 / go 줄 0 정면 · 1 걷기 · 2 공격 · 3 맞음 */
var GTN = { gk: { 0: 9, 1: 9, 3: 8, 4: 9 }, go: { 0: 8, 1: 8, 2: 7, 3: 7 } };
Object.keys(GTN).forEach(function (k) {
  Object.keys(GTN[k]).forEach(function (row) {
    for (var i = 0; i < GTN[k][row]; i++)
      SPR[k + "_" + row + "_" + i] = "img/" + k + "_" + row + "_" + i + ".png";
  });
});
/* 거대 스켈레톤 (tools/cut-skel-giant.py): 줄 0 가만히 · 1 걷기 · 2 휘두르기 · 4 맞음, 그림은 오른쪽을 봄 */
var SGN = { 0: 7, 1: 8, 2: 8, 4: 2 };
Object.keys(SGN).forEach(function (row) {
  for (var i = 0; i < SGN[row]; i++) SPR["sg_" + row + "_" + i] = "img/sg_" + row + "_" + i + ".png";
});
/* 파랑·빨강 슬라임 (tools/cut-color-slimes.py): 줄 0 = 통통 튀기, 2 = 덮치기(공격), 4 = 맞음 */
var SLC_N = { b: [7, 0, 6, 0, 6], r: [7, 0, 5, 0, 6] };
["b", "r"].forEach(function (c) {
  [0, 2, 4].forEach(function (row) {
    for (var i = 0; i < SLC_N[c][row]; i++)
      SPR["sl" + c + "_" + row + "_" + i] = "img/sl" + c + "_" + row + "_" + i + ".png";
  });
});
SPR.ic_lich = "img/ic_lich.png";
SPR.gb_atlas = "img/gb_atlas.webp";
SPR.gb_axe = "img/gb_axe.png";
SPR.ic_gb_helm = "img/ic_gb_helm.png";
/* 몬스터별 추가 드랍 아이템 그림 (assets-src/items-sheet1~3.webp → tools/cut-items.py) */
[
  "ic_boots_slime",
  "ic_ring_jelly",
  "ic_jelly_rainbow",
  "wp_sling",
  "ic_neck_shaman",
  "ic_boots_goblin",
  "ic_coin_goblin",
  "ic_boots_skel",
  "wp_mace_grave",
  "ic_tomb_shard",
  "wp_bow_wraith",
  "ic_hood_archer",
  "wp_hammer_granite",
  "ic_boots_moss",
  "wp_dagger_obsidian",
  "wp_staff_rune",
  "ic_neck_rune",
  "ic_crown_jelly",
  "ic_helm_chief",
  "wp_staff_dead",
  "ic_ring_lich",
  "ic_armor_guardian",
].forEach(function (k) {
  SPR[k] = "img/" + k + ".png";
});
for (var _i = 1; _i <= 5; _i++) SPR["w_mag" + _i] = SPR["w_hea" + _i];
/* 새 캐릭터 그림 (유저 2026.12.20, tools/cut-chars.py → img/ch_<직업>_<프레임>.png). 무기는 그림에 없어서 drawWeapon이 손에 그림 */
var CH_FR = [
  "front",
  "front2",
  "back",
  "back2",
  "right",
  "right_w1",
  "right_w2",
  "left",
  "left_w1",
  "left_w2",
];
["war", "arc", "hea", "mag", "ass"].forEach(function (j) {
  CH_FR.forEach(function (k) {
    SPR["ch_" + j + "_" + k] = "img/ch_" + j + "_" + k + ".png?v=4";
  });
});
Object.keys(SPR).forEach(function (k) {
  IMG[k] = lzIm(SPR[k]);
  if (!/^(ic_|wp_)/.test(k)) imgOn(IMG[k]); /* 아이템 그림은 바닥에 떨어질 때 */
});
IMG.batlas = lzIm("img/batlas.webp");
var STORY = ["img/story0.webp", "img/story1.webp", "img/story2.webp", "img/story3.webp"];
IMG.brzA = IMG.gy_brz0;
IMG.brzB = IMG.gy_brz1;
// prettier-ignore
var XS={"gol_sign":"img/ui_sign_s_gol.png","gol_enter":"img/ui_e_gol.png","gol_quest":"img/ui_qbt_gq.png","q_banner":"img/ui_qban.png","q_btn_ok":"img/ui_qdone.png","q_btn_close":"img/ui_qclose.png","q_scroll":"img/q_scroll.png","q_coin":"img/q_coin.png","q_star":"img/q_star.png","q_medal":"img/q_medal.png","fountain":"img/tw_ft0.png","gm_idle":"img/gm_idle.png","g3_wind":"img/g3_wind.png","g3_slam":"img/g3_slam.png","g3_hit":"img/g3_hit.png","gm_wind":"img/gm_wind.png","gm_up":"img/gm_up.png","gm_slam":"img/gm_slam.png","go_idle":"img/go_idle.png","go_idle2":"img/go_idle2.png","go_slam":"img/go_slam.png","rf0":"img/rf0.png","rf1":"img/rf1.png","rf2":"img/rf2.png","rf3":"img/rf3.png","rf4":"img/rf4.png","rf5":"img/rf5.png","rf6":"img/rf6.png","rw":"img/rw.png","rn_pil":"img/rn_pil.png","rn_pil2":"img/rn_pil2.png","rn_arch":"img/rn_arch.png","rn_crys":"img/rn_crys.png?v=530050f8","rn_torch":"img/rn_torch.png","rn_rock":"img/rn_rock.png","rn_rock2":"img/rn_rock2.png","rn_stal":"img/rn_stal.png"};
/* 새 골렘(golem3) 가만히 0~6 · 걷기 0~7 (tools/cut-golem3.py) */
for (var g3i = 0; g3i < 8; g3i++) {
  if (g3i < 7) XS["g3_0_" + g3i] = "img/g3_0_" + g3i + ".png";
  XS["g3_1_" + g3i] = "img/g3_1_" + g3i + ".png";
}
Object.keys(XS).forEach(function (k) {
  var im = new Image();
  im.src = XS[k];
  IMG[k] = im;
});
SPR.ic_moss_stone = XS.rn_rock;
SPR.ic_rune_shard = XS.rn_crys;
SPR.ic_obsidian_core = XS.rn_stal;
/* 바닥 드랍 그림: 위 셋은 IMG를 만든 뒤에 SPR만 넣어서 바닥에서 등급 색 네모로 보였음(유저 제보 2026.12.20) */
IMG.ic_moss_stone = IMG.rn_rock;
IMG.ic_rune_shard = IMG.rn_crys;
IMG.ic_obsidian_core = IMG.rn_stal;
var QUESTS = [
  { t: "초원의 불청객", n: 5, g: 10, x: 30 },
  { t: "슬라임 떼 소탕", n: 15, g: 30, x: 90 },
  { t: "초원 수호자", n: 30, g: 80, x: 220 },
  { t: "끝없는 소탕 (반복)", n: 20, g: 40, x: 100 },
];
var QB = [
  { t: "숲의 불청객", n: 10, g: 480, x: 2000 },
  { t: "고블린 소탕전", n: 25, g: 1200, x: 5000 },
  { t: "숲의 수호자", n: 40, g: 1920, x: 8000 },
  { t: "끝없는 소탕 (반복)", n: 30, g: 1440, x: 6000 },
];
var QE = [
  { t: "깨어난 파수꾼", n: 10, g: 2320, x: 10500 },
  { t: "유적의 균열", n: 25, g: 5800, x: 26250 },
  { t: "이끼 골렘 토벌", n: 40, g: 9280, x: 42000 },
  { t: "끝없는 파괴 (반복)", n: 30, g: 6960, x: 31500 },
];
var QGA = [
  { t: "검은 룬의 울림", n: 10, g: 2720, x: 12750 },
  { t: "흑요석 골렘 토벌", n: 25, g: 6800, x: 31875 },
  { t: "과부하된 심장", n: 40, g: 10880, x: 51000 },
  { t: "끝없는 파괴 (반복)", n: 30, g: 8160, x: 38250 },
];
var QGN = [
  { t: "푸른 균열", n: 10, g: 3200, x: 15000 },
  { t: "균열 골렘 토벌", n: 25, g: 8000, x: 37500 },
  { t: "깨어난 고대 거인", n: 40, g: 12800, x: 60000 },
  { t: "끝없는 파괴 (반복)", n: 30, g: 9600, x: 45000 },
];
var QC = [
  { t: "잠들지 못한 병사들", n: 10, g: 1200, x: 5250 },
  { t: "묘지 정화", n: 25, g: 3000, x: 13100 },
  { t: "망자의 수호자", n: 40, g: 4800, x: 21000 },
  { t: "끝없는 정화 (반복)", n: 30, g: 3600, x: 15750 },
];
/* 새 사냥터 퀘스트 (유저 요청: 지역마다 퀘스트). 보상 = 처치 수 × 몬스터 경험치 0.5 · 골드 0.8 */
var QSB = [
  { t: "푸른 불청객", n: 10, g: 110, x: 750 },
  { t: "파랑 슬라임 소탕", n: 25, g: 280, x: 1900 },
  { t: "푸른 초원 수호자", n: 40, g: 450, x: 3000 },
  { t: "끝없는 소탕 (반복)", n: 30, g: 340, x: 2250 },
];
var QSR = [
  { t: "붉은 불청객", n: 10, g: 340, x: 1350 },
  { t: "빨강 슬라임 소탕", n: 25, g: 840, x: 3400 },
  { t: "노을 초원 수호자", n: 40, g: 1340, x: 5400 },
  { t: "끝없는 소탕 (반복)", n: 30, g: 1010, x: 4050 },
];
var QGK = [
  { t: "칼잡이 정찰", n: 10, g: 680, x: 2900 },
  { t: "칼 고블린 소탕전", n: 25, g: 1700, x: 7250 },
  { t: "독 칼날 꺾기", n: 40, g: 2720, x: 11600 },
  { t: "끝없는 소탕 (반복)", n: 30, g: 2040, x: 8700 },
];
var QGO = [
  { t: "오크 척후 처치", n: 10, g: 920, x: 4000 },
  { t: "오크 전쟁대 소탕", n: 25, g: 2300, x: 10000 },
  { t: "전쟁 북을 멈춰라", n: 40, g: 3680, x: 16000 },
  { t: "끝없는 소탕 (반복)", n: 30, g: 2760, x: 12000 },
];
var QSA = [
  { t: "망령 궁수 처치", n: 10, g: 1520, x: 6750 },
  { t: "화살비 멈추기", n: 25, g: 3800, x: 16900 },
  { t: "망령 사냥꾼", n: 40, g: 6080, x: 27000 },
  { t: "끝없는 정화 (반복)", n: 30, g: 4560, x: 20250 },
];
var QSG = [
  { t: "거인의 발소리", n: 10, g: 1920, x: 8500 },
  { t: "거대 스켈레톤 토벌", n: 25, g: 4800, x: 21250 },
  { t: "거인의 무덤", n: 40, g: 7680, x: 34000 },
  { t: "끝없는 토벌 (반복)", n: 30, g: 5760, x: 25500 },
];

var RARC = { 1: "#6b5a45", 2: "#1f6fd1", 3: "#c46a00", 4: "#8a2be2", 5: "#c79a00", 6: "#d6338f" },
  FXC = { 1: "#e8e8e8", 2: "#7cc4ff", 3: "#ffb347", 4: "#d6a3ff", 5: "#ffe066", 6: "#ff7ad6" },
  SLOTN = { head: "머리", body: "몸통", feet: "신발", ring: "반지", neck: "목걸이" };
// prettier-ignore
var ITEMS={
 slime_jelly:{n:'슬라임 젤리',t:'m',r:1,v:2,i:'ic_slime_jelly',from:'슬라임',d:'말랑말랑한 젤리. 상점에 팔 수 있어요.'},
 slime_core:{n:'말랑한 핵',t:'m',r:2,v:15,i:'ic_slime_core',from:'슬라임',d:'슬라임 몸속에서 빛나는 작은 핵.'},
 club_jelly:{n:'젤리 곤봉',t:'w',r:1,v:40,b:3,s:'wp_jelly',from:'슬라임',d:'탱글탱글한 젤리가 뭉친 곤봉.'},
 hood_slime:{n:'슬라임 두건',t:'a',slot:'head',r:1,v:25,df:1,i:'ic_hood_slime',from:'슬라임',d:'굳은 젤리로 만든 초록 두건.'},
 goblin_tooth:{n:'고블린 이빨',t:'m',r:1,v:6,i:'ic_goblin_tooth',from:'고블린',d:'누렇게 닳은 뾰족한 이빨.'},
 goblin_leather:{n:'질긴 가죽',t:'m',r:1,v:10,i:'ic_goblin_leather',from:'고블린',d:'고블린이 두르던 질긴 가죽 조각.'},
 dagger_goblin:{n:'고블린 단검',t:'w',r:2,v:120,b:9,s:'wp_goblin',from:'고블린',d:'녹슬었지만 날카로운 단검.'},
 helm_goblin:{n:'고블린 투구',t:'a',slot:'head',r:1,v:90,df:2,i:'ic_helm_goblin',from:'고블린',d:'작은 뿔이 달린 쇠 투구.'},
 armor_goblin:{n:'고블린 가죽 갑옷',t:'a',slot:'body',r:2,v:130,df:3,i:'ic_armor_goblin',from:'고블린',d:'가죽을 덧대 만든 조끼.'},
 bone_shard:{n:'뼛조각',t:'m',r:1,v:12,i:'ic_bone_shard',from:'스켈레톤 병사',d:'오래된 스켈레톤의 뼛조각.'},
 wraith_dust:{n:'망령의 가루',t:'m',r:2,v:30,i:'ic_wraith_dust',from:'스켈레톤 병사',d:'쓰러진 망자에게서 흩어진 보랏빛 가루.'},
 sword_bone:{n:'해골 대검',t:'w',r:3,v:300,b:16,s:'wp_bone',from:'스켈레톤 병사',d:'뼈를 깎아 만든 거대한 톱니 검.'},
 helm_skel:{n:'해골 투구',t:'a',slot:'head',r:2,v:220,df:4,i:'ic_helm_skel',from:'스켈레톤 병사',d:'해골 모양의 단단한 투구.'},
 armor_skel:{n:'해골 흉갑',t:'a',slot:'body',r:3,v:350,df:7,i:'ic_armor_skel',from:'스켈레톤 병사',d:'갈비뼈 문양이 새겨진 강철 흉갑.'},
 arrowhead:{n:'부러진 화살촉',t:'m',r:1,v:12,i:'ic_arrowhead',from:'스켈레톤 궁수',d:'녹슨 화살촉.'},
 bowstring:{n:'질긴 활시위',t:'m',r:2,v:24,i:'ic_bowstring',from:'스켈레톤 궁수',d:'아직도 팽팽한 활시위.'},
 blade_spirit:{n:'망령의 단검',t:'w',r:3,v:320,b:17,s:'wp_spirit',from:'스켈레톤 궁수',d:'푸른 영기가 감도는 단검.'},
 cloak_wraith:{n:'망령의 망토',t:'a',slot:'body',r:3,v:260,df:5,i:'ic_cloak_wraith',from:'스켈레톤 궁수',d:'바람 없이도 나부끼는 보랏빛 망토.'}
};
// prettier-ignore
var DROPS={
 lich:[['lich_skull',1],['wraith_dust',1],['wraith_dust',.7],['bone_shard',1],['bowstring',.5],['sword_bone',.08],['blade_spirit',.08]],
 gbk:[['gb_helm',1],['goblin_tooth',1],['goblin_tooth',.7],['goblin_leather',1],['goblin_leather',.6],['helm_goblin',.25],['armor_goblin',.15],['dagger_goblin',.12]],
 sking:[['king_crown',1],['slime_core',1],['slime_core',.6],['slime_jelly',1],['slime_jelly',.8],['hood_slime',.25],['club_jelly',.12]],
 slime:[['slime_jelly',.45],['slime_core',.08],['club_jelly',.02],['hood_slime',.03]],
 bslime:[['slime_jelly',.6],['slime_core',.16],['ring_jelly',.02],['boots_slime',.03]],
 rslime:[['slime_jelly',.7],['slime_core',.28],['jelly_rainbow',.04]],
 gknife:[['goblin_tooth',.5],['goblin_leather',.3],['coin_goblin',.3],['dagger_goblin',.04]],
 orc:[['goblin_leather',.5],['goblin_tooth',.4],['coin_goblin',.45],['helm_goblin',.05],['armor_goblin',.05]],
 goblin:[['goblin_tooth',.40],['goblin_leather',.22],['dagger_goblin',.025],['helm_goblin',.04],['armor_goblin',.025]],
 skel:[['bone_shard',.40],['wraith_dust',.12],['sword_bone',.02],['helm_skel',.03],['armor_skel',.02]],
 archer:[['arrowhead',.40],['bowstring',.15],['blade_spirit',.02],['cloak_wraith',.03]],
  sgiant:[['bone_shard',.5],['wraith_dust',.2],['tomb_shard',.3],['sword_bone',.02],['armor_skel',.02]],
  golem1:[['moss_stone',.45],['rune_shard',.06]],
  golem2:[['rune_shard',.40],['obsidian_core',.12]],
   boss:[['boss_crystal',1],['rune_shard',1],['rune_shard',.7],['obsidian_core',.8],['obsidian_core',.3]]
};
ITEMS.moss_stone = {
  n: "이끼 낀 돌덩이",
  t: "m",
  r: 1,
  v: 40,
  i: "ic_moss_stone",
  from: "이끼 낀 화강암 골렘",
  d: "골렘 몸에서 떨어진 이끼 낀 돌덩이.",
};
ITEMS.rune_shard = {
  n: "룬 조각",
  t: "m",
  r: 2,
  v: 120,
  i: "ic_rune_shard",
  from: "골렘 (유적)",
  d: "청록빛 룬이 희미하게 빛나는 조각.",
};
ITEMS.boss_crystal = {
  n: "수호자의 수정 핵",
  t: "m",
  r: 4,
  v: 2500,
  i: "ic_boss_crystal",
  from: "고대 룬 골렘 (보스)",
  d: "유적의 수호자 몸속에서 빛나던 거대한 수정 핵.",
};
ITEMS.obsidian_core = {
  n: "흑요석 룬 핵",
  t: "m",
  r: 3,
  v: 320,
  i: "ic_obsidian_core",
  from: "과부하된 흑요석 룬 골렘",
  d: "과부하된 골렘의 몸속에서 굳은 검은 핵.",
};
ITEMS.lich_skull = {
  n: "해골 왕의 불꽃 해골",
  t: "m",
  r: 4,
  v: 900,
  i: "ic_lich",
  from: "해골 왕 (보스)",
  d: "망자의 군주에게서 떨어진, 보랏빛 불꽃이 꺼지지 않는 해골.",
};
ITEMS.gb_helm = {
  n: "피도끼 그론의 뿔 투구",
  t: "m",
  r: 3,
  v: 500,
  i: "ic_gb_helm",
  from: "고블린 족장 (보스)",
  d: "고블린 족장이 쓰던 검은 강철 뿔 투구. 숲의 고블린들이 두려워하던 상징이에요.",
};
/* ===== 몬스터별 추가 드랍 아이템 =====
   능력치는 같은 등급의 기존 아이템 수치에 맞춤. 확률은 DROPS 끝에 추가 */
// prettier-ignore
var NEWITEMS={
 boots_slime:{n:'끈적이 장화',t:'a',slot:'feet',r:1,v:30,df:1,i:'ic_boots_slime',from:'슬라임',d:'젤리가 흘러내리는 낡은 가죽 장화.'},
 ring_jelly:{n:'젤리 반지',t:'x',slot:'ring',r:1,v:40,ak:2,mr:5,i:'ic_ring_jelly',from:'슬라임',d:'푸른 젤리가 굳어 보석처럼 박힌 반지.'},
 jelly_rainbow:{n:'무지개 젤리',t:'m',r:2,v:150,i:'ic_jelly_rainbow',from:'슬라임 (아주 드묾)',d:'무지갯빛으로 반짝이는 희귀한 젤리. 상점에 비싸게 팔 수 있어요.'},
 sling_goblin:{n:'고블린 새총',t:'w',r:2,v:120,b:9,s:'wp_sling',cls:'arc',from:'고블린',d:'나뭇가지와 질긴 끈으로 만든 새총.'},
 neck_shaman:{n:'주술사 뼈 목걸이',t:'x',slot:'neck',r:2,v:140,hl:10,mr:10,i:'ic_neck_shaman',from:'고블린',d:'고블린 주술사가 걸던 해골과 송곳니 목걸이.'},
 boots_goblin:{n:'고블린 장화',t:'a',slot:'feet',r:1,v:60,df:1,i:'ic_boots_goblin',from:'고블린',d:'발목을 접어 신는 투박한 가죽 장화.'},
 coin_goblin:{n:'녹슨 고블린 금화',t:'m',r:1,v:15,i:'ic_coin_goblin',from:'고블린',d:'고블린 얼굴이 새겨진 녹슨 금화. 상점에 팔 수 있어요.'},
 boots_skel:{n:'해골 장화',t:'a',slot:'feet',r:2,v:160,df:3,i:'ic_boots_skel',from:'스켈레톤 병사',d:'해골 장식이 박힌 검은 쇠 장화. 해골 투구·흉갑과 한 벌이에요.'},
 mace_grave:{n:'녹슨 묘지기 메이스',t:'w',r:2,v:140,b:9,s:'wp_mace_grave',cls:'hea',from:'스켈레톤 병사',d:'묘지기가 쓰던 가시 철퇴. 힐러가 쓸 수 있어요.'},
 tomb_shard:{n:'묘비 조각',t:'m',r:1,v:14,i:'ic_tomb_shard',from:'스켈레톤 병사',d:'십자가가 새겨진 깨진 묘비 조각.'},
 bow_wraith:{n:'망령의 장궁',t:'w',r:3,v:320,b:17,s:'wp_bow_wraith',cls:'arc',from:'스켈레톤 궁수',d:'보랏빛 영기가 타오르는 뼈 장궁.'},
 hood_archer:{n:'궁수의 해진 두건',t:'a',slot:'head',r:2,v:150,df:3,i:'ic_hood_archer',from:'스켈레톤 궁수',d:'끝이 찢어진 보라색 두건.'},
 hammer_granite:{n:'화강암 망치',t:'w',r:4,v:700,b:30,s:'wp_hammer_granite',cls:'war',from:'이끼 낀 화강암 골렘',d:'골렘의 몸에서 떨어진 화강암으로 만든 거대한 망치.'},
 boots_moss:{n:'이끼 바위 장화',t:'a',slot:'feet',r:4,v:600,df:6,i:'ic_boots_moss',from:'이끼 낀 화강암 골렘',d:'이끼 낀 바위로 된 무거운 장화.'},
 dagger_obsidian:{n:'흑요석 단검',t:'w',r:4,v:800,b:27,s:'wp_dagger_obsidian',cls:'ass',from:'과부하된 흑요석 룬 골렘',d:'흑요석을 깎아 만든 검은 단검.'},
 staff_rune:{n:'과부하 룬 지팡이',t:'w',r:4,v:800,b:26,s:'wp_staff_rune',cls:'mag',from:'과부하된 흑요석 룬 골렘',d:'보랏빛 룬 핵이 박혀 지지직거리는 지팡이.'},
 neck_rune:{n:'룬 각인 목걸이',t:'x',slot:'neck',r:4,v:900,hl:24,mr:22,i:'ic_neck_rune',from:'과부하된 흑요석 룬 골렘',d:'푸른 룬이 새겨진 수정 목걸이.'},
 crown_jelly:{n:'끈적한 왕관',t:'a',slot:'head',r:3,v:300,df:4,i:'ic_crown_jelly',from:'킹 슬라임 (보스)',d:'보랏빛 젤리가 흘러내리는 킹 슬라임의 왕관. 머리에 쓸 수 있어요.'},
 helm_chief:{n:'족장의 뿔 투구',t:'a',slot:'head',r:3,v:400,df:5,i:'ic_helm_chief',from:'고블린 족장 (보스)',d:'굽은 뿔이 달린 해골 투구.'},
 staff_dead:{n:'망자의 지팡이',t:'w',r:4,v:1000,b:28,s:'wp_staff_dead',cls:'mag',from:'해골 왕 (보스)',d:'보랏빛 불꽃 해골이 달린 해골 왕의 지팡이.'},
 ring_lich:{n:'해골 왕의 인장 반지',t:'x',slot:'ring',r:4,v:1000,ak:11,mr:22,i:'ic_ring_lich',from:'해골 왕 (보스)',d:'해골 왕의 문장이 새겨진 인장 반지.'},
 armor_guardian:{n:'수호자의 핵 갑옷',t:'a',slot:'body',r:5,v:3000,df:17,i:'ic_armor_guardian',from:'고대 룬 골렘 (보스)',d:'푸른 룬 핵이 박힌 고대 수호자의 갑옷.'}
};
Object.keys(NEWITEMS).forEach(function (k) {
  ITEMS[k] = NEWITEMS[k];
});
// prettier-ignore
[['slime','boots_slime',.03],['slime','ring_jelly',.02],['slime','jelly_rainbow',.005],
 ['goblin','sling_goblin',.025],['goblin','neck_shaman',.02],['goblin','boots_goblin',.04],['goblin','coin_goblin',.3],
 ['skel','boots_skel',.03],['skel','mace_grave',.02],['skel','tomb_shard',.35],
 ['archer','bow_wraith',.02],['archer','hood_archer',.03],
 ['sking','crown_jelly',.2],['gbk','helm_chief',.2],['lich','staff_dead',.12],['lich','ring_lich',.12],['boss','armor_guardian',.08]
].forEach(function (d) {
  DROPS[d[0]].push([d[1], d[2]]);
});
ITEMS.king_crown = {
  n: "킹 슬라임의 왕관",
  t: "m",
  r: 3,
  v: 250,
  i: "ic_king_crown",
  from: "킹 슬라임 (보스)",
  d: "초원의 폭군이 쓰고 있던 끈적한 황금 왕관. 상점에 비싸게 팔 수 있어요.",
};

var $ = function (i) {
  return document.getElementById(i);
};
/* 매 프레임 부르는 곳용: 값이 바뀔 때만 style.display를 쓴다 (스타일 다시 계산 줄이기) */
function setDisp(el, v) {
  if (typeof el === "string") el = $(el);
  if (el && el.style.display !== v) el.style.display = v;
}
var HI = {
  sw: "img/sw.png",
  sh: "img/sh_2.png",
  weap: "img/weap.png",
  armor: "img/armor.png",
  items: "img/items.png",
};
/* 등급: 6 신화 = 용암 드래곤(Lv.400) 고유 장비용 종결 등급 (유저 요청 "신화 등급 만들기"). 칸 테두리는 무지개 빛(css .r6) */
var GN = ["", "일반", "희귀", "초희귀", "영웅", "전설", "신화"];
// prettier-ignore
var JOBS={war:{n:'검사',s:'전 방향 베기',d:'주변 모든 적에게 2배 피해',ic:'fx_spin',p:'한 방이 강하고, 기본 공격이 앞쪽 여러 적을 한꺼번에 베요 · 받는 피해 -20% (패시브) · 대신 공격 속도가 느려요'},arc:{n:'궁수',s:'화살 난사',d:'부채꼴로 화살 7발 발사, 화살마다 적 5마리까지 꿰뚫어요 (기본 공격 사거리도 길어요)',ic:'fx_fan',p:'멀리서 자동 조준 · 화살이 적 5마리까지 꿰뚫어요 · 가만히 서서 쏘면 치명타 50% (패시브)'},hea:{n:'힐러',s:'치유의 빛',d:'나와 주변 동료 모두 최대 체력의 34% 회복 · 같은 범위 안 적에게는 2.4배 피해 (결투 중에는 10%만 회복)',ic:'fx_heal',p:'기본 공격은 내 주변 원형 마법(범위 안 모든 적) · 경험치 1.2배 (패시브) · 체력 물약 회복량은 절반 · 파티 사냥 때 피해가 적어도 아이템을 따로 받아요 · 대신 피해가 낮아요'},ass:{n:'암살자',s:'단검 난사',d:'사방으로 단검 12개를 던져요. 단검마다 한 번은 꼭 튕기고, 40% 확률로 한 번 더 튕겨요 (1.5배 피해 · 치명타 확률 +3%)',ic:'fx_shadow',p:'한 마리에게 주는 피해가 가장 높아요 · 이동 속도 +15% · 공격 15% 회피 (패시브) · 대신 근접이라 붙어서 싸워야 해요'},mag:{n:'마법사',s:'화염 폭발',d:'가까운 적 하나를 지정해 불꽃 마법진을 펼치고, 폭발로 주변 모든 적에게 광역 피해 (원거리)',ic:'fx_mag',p:'원거리 · 공격 속도가 가장 빠르고, 가장 가까운 적을 노려요 · 마법 구슬이 맞은 자리 주변 적에게도 70% 피해로 터져요 · 대신 한 방 피해가 낮아요'}};
var WN = {
  war: ["녹슨 검", "강철 검", "흑철 톱날검", "독사 송곳니 검", "심연의 불꽃검"],
  arc: ["사냥꾼의 활", "보강된 활", "은빛 수정 활", "푸른 날개 활", "황금 용의 활"],
  hea: ["나뭇가지 지팡이", "나무 고리 지팡이", "수정 지팡이", "신록의 지팡이", "태양의 홀"],
  ass: ["녹슨 단검", "강철 단검", "흑철 단검", "독사 단검", "혈월 단검"],
  mag: ["견습 마법봉", "불꽃 수정 지팡이", "홍련의 지팡이", "용암심장 지팡이", "태초의 화염 홀"],
};
var AN = {
  head: ["가죽 투구", "사슬 투구", "은빛 투구", "영웅의 깃 투구", "황금 날개 투구"],
  body: ["가죽 조끼", "사슬 갑옷", "강철 흉갑", "사자 문장 갑옷", "태양 갑옷"],
  feet: ["보강 가죽 장화", "사슬 장화", "강철 장화", "금장 사슬 장화", "황금 장화"],
  ring: ["구리 반지", "청옥 반지", "금 진주 반지", "백금 반지", "왕관 반지"],
  neck: ["뼈 목걸이", "청옥 목걸이", "녹옥 금목걸이", "푸른 수정 목걸이", "태양의 목걸이"],
};
var WF = { war: 1, arc: 0.95, hea: 0.7, ass: 0.9, mag: 0.85, nec: 0.85 },
  BA = [0, 5, 10, 18, 30, 50],
  BD = [0, 1, 2, 4, 7, 11],
  PV = [0, 40, 200, 700],
  AK = [0, 2, 4, 7, 11, 16],
  HL = [0, 5, 10, 16, 24, 35],
  MR = [0, 5, 10, 15, 22, 30],
  SV = [0, 0, 0, 0, 1200, 3500];
var GEN = { 1: [], 2: [], 3: [], 4: [], 5: [] };
/* ===== 사냥터 장비 (유저 요청: 사냥터마다 5직업 무기 · 방어구 세트 · 장신구 · 전용 재료) =====
   드랍 확률(ch): 유저 요청 "무기랑 방어구 2%로" → 무기는 5종 합 2% 이상(한 종 0.4%, 내 직업으로 바뀌어 떨어짐) · 방어구는 부위마다 2%. 장신구는 그대로. 드래곤은 따로
   그림: assets-src/items-z1~z7-*.webp → tools/cut-zone-items.py → img/wp_<id>.png(무기) · img/ic_<id>.png
   ZI: 사냥터(몬스터)별 [사냥터 키, 등급, 검사 기준 공격력, 무기 {직업: [id, 이름, 설명]}, 방어구 [[id, 이름, 방어]×3], 세트, 장신구, 재료, 드랍 확률]
   이미 있던 아이템(젤리 곤봉·고블린 단검·새총·고블린 방어구 등)은 이름·그림을 두고 능력치만 그 사냥터에 맞춤 */
var ZW_V = [
    0, 40, 150, 350, 500, 800, 1100, 1400, 1700, 2200, 2700, 3200, 3800, 4400, 5000, 5600, 6200, 6800, 7400,
    9000, 10000, 11000, 12000, 13000, 14000, 15000, 20000, /* 27~35 산 · 바다 */ 7700, 8000, 8300, 8600, 8800,
    9000, 9200, 9400, 9600, /* 36~38 새 산 3곳 */ 8350, 8400, 8450,
    /* 39·40 서리 거인왕 · 크라켄 신화 */ 16000, 18000,
    /* 41~47 거꾸로 된 숲 · 별빛 도서관 */ 16000, 17000, 18000, 19000, 20000, 21000, 22000,
    /* 48·49 세계수의 그림자 · 금서의 수호자 신화 */ 26000, 30000,
    /* 50~54 사슴 · 전갈 / 마도서 · 표범 · 기사 */ 19400, 19700, 23000, 24000, 25000,
  ],
  ZA_V = [
    0, 25, 120, 300, 420, 650, 900, 1100, 1350, 1700, 2100, 2500, 3000, 3500, 4000, 4500, 5000, 5500, 6000,
    7500, 8000, 8500, 9000, 9500, 10000, 10500, 13000, /* 27~35 산 · 바다 */ 6150, 6300, 6450, 6600, 6750,
    6900, 7050, 7200, 7350, /* 36~38 */ 6480, 6510, 6540, /* 39·40 */ 10500, 11800,
    /* 41~47 */ 11000, 11500, 12000, 12500, 13000, 13500, 14000, /* 48·49 */ 16000, 18000,
    /* 50~54 */ 12600, 12800, 14300, 14600, 15000,
  ];
// prettier-ignore
var ZI = {
 slime:{zn:'a',r:1,at:6,vi:1,from:'초록 슬라임',
  w:{war:['club_jelly'],arc:['bow_sprout','새싹 활','덩굴과 새잎이 감긴 나뭇가지 활.'],hea:['stick_dew','이슬 나뭇가지','맑은 이슬방울이 맺힌 나뭇가지.'],ass:['awl_jelly','젤리 송곳','굳은 초록 젤리를 뾰족하게 뭉친 송곳.'],mag:['wand_sprout','새싹 마법봉','초록 구슬이 박힌 덩굴 마법봉.']},
  a:[['hood_slime','',1],['vest_jelly','젤리 조끼',2,'말랑한 초록 젤리를 굳혀 만든 조끼.'],['boots_slime','',1]],
  set:['gsl','초록 젤리 세트',{hp:30},{sp:0.05}],
  x:[['ring_jelly']], m:[['slime_jelly',0.45],['slime_core',0.08],['jelly_rainbow',0.005]], ch:{w:0.005,a:0.02,x:0.015}},
 bslime:{zn:'sb',r:2,at:12,vi:2,from:'파랑 슬라임',
  w:{war:['sword_bsl','푸른 슬라임 대검','푸른 젤리가 흘러내리는 넓은 대검.'],arc:['bow_bsl','푸른 슬라임 활','젤리 방울이 맺힌 푸른 활.'],hea:['rod_bsl','푸른 슬라임 홀','푸른 젤리 구슬을 덩굴이 감싼 홀.'],ass:['dagger_bsl','푸른 슬라임 단검','차갑게 굳은 푸른 젤리 단검.'],mag:['staff_bsl','푸른 슬라임 지팡이','소용돌이치는 푸른 구슬 지팡이.']},
  a:[['head_bsl','푸른 젤리 투구',3,'푸른 젤리가 뚝뚝 흐르는 투구.'],['body_bsl','푸른 젤리 갑옷',4,'푸른 젤리를 겹겹이 굳힌 갑옷.'],['feet_bsl','푸른 젤리 장화',2,'말랑하지만 단단한 푸른 장화.']],
  set:['bsl','푸른 슬라임 세트',{hp:80},{dr:0.06}],
  x:[['neck_frost','서리 목걸이',{hl:11,mr:11},'푸른 보석이 박힌 차가운 목걸이.'],['ring_frost','서리 반지',{ak:5,mr:11},'푸른 보석이 박힌 은빛 반지.']],
  m:[['jelly_blue',0.45,'푸른 젤리',1,18,'파랑 슬라임의 시원한 젤리.'],['core_blue',0.12,'푸른 핵',2,45,'파랑 슬라임 몸속의 푸른 핵.'],['crys_blue',0.012,'푸른 결정',3,180,'푸른 젤리가 오래 굳어 생긴 결정. 아주 드물어요.']], ch:{w:0.005,a:0.02,x:0.008}},
 rslime:{zn:'sr',r:3,at:20,vi:3,from:'빨강 슬라임',
  w:{war:['sword_rsl','빨간 슬라임 대검','붉은 젤리가 흘러내리는 넓은 대검.'],arc:['bow_rsl','빨간 슬라임 활','젤리 방울이 맺힌 붉은 활.'],hea:['rod_rsl','빨간 슬라임 홀','붉은 젤리 구슬을 덩굴이 감싼 홀.'],ass:['dagger_rsl','빨간 슬라임 단검','뜨겁게 굳은 붉은 젤리 단검.'],mag:['staff_rsl','빨간 슬라임 지팡이','소용돌이치는 붉은 구슬 지팡이.']},
  a:[['head_rsl','빨간 젤리 투구',4,'붉은 젤리가 뚝뚝 흐르는 투구.'],['body_rsl','빨간 젤리 갑옷',6,'붉은 젤리를 겹겹이 굳힌 갑옷.'],['feet_rsl','빨간 젤리 장화',3,'뜨끈하고 단단한 붉은 장화.']],
  set:['rsl','빨간 슬라임 세트',{ak:0.05},{cr:0.05}],
  x:[['ring_flame','화염 반지',{ak:8,mr:16},'붉은 보석이 박힌 금빛 반지.'],['neck_flame','화염 목걸이',{hl:18,mr:16},'붉은 보석이 박힌 금빛 목걸이.']],
  m:[['jelly_red',0.45,'빨간 젤리',1,35,'빨강 슬라임의 뜨끈한 젤리.'],['core_red',0.12,'빨간 핵',2,90,'빨강 슬라임 몸속의 붉은 핵.'],['crys_red',0.012,'빨간 결정',3,320,'붉은 젤리가 오래 굳어 생긴 결정. 아주 드물어요.']], ch:{w:0.005,a:0.02,x:0.008}},
 goblin:{zn:'b',r:3,at:25,vi:4,from:'고블린',
  w:{war:['axe_goblin','고블린 넓적도끼','고블린 머리 장식이 달린 커다란 도끼.'],arc:['sling_goblin'],hea:['rod_shaman','주술사 해골 홀','보랏빛 불꽃 해골이 달린 주술사의 홀.'],ass:['dagger_goblin'],mag:['staff_goblin','고블린 주술 지팡이','초록 독구슬을 송곳니로 붙잡은 지팡이.']},
  a:[['helm_goblin','',6],['armor_goblin','',9],['boots_goblin','',5]],
  set:['gob','고블린 약탈자 세트',{gd:0.15},{sp:0.08}],
  x:[['neck_shaman','',{hl:17,mr:16}]],
  m:[['goblin_tooth',0.4],['goblin_leather',0.22],['coin_goblin',0.3],['bag_goblin',0.015,'고블린 약탈 주머니',3,10000,'금화와 보석이 든 고블린의 약탈품. 상점에 비싸게 팔 수 있어요.']], ch:{w:0.005,a:0.02,x:0.01}},
 gknife:{zn:'gk',r:4,at:33,vi:5,from:'칼 고블린',
  w:{war:['blade_knife','칼잡이 대도','붉은 천이 감긴 거친 쇠 대도.'],arc:['bow_poison','독침 활','독이 뚝뚝 흐르는 가시 활.'],hea:['staff_herb','독초 지팡이','독초와 덩굴이 감긴 초록 구슬 지팡이.'],ass:['dagger_twin','쌍날 독 단도','초록 독이 묻은 한 쌍의 단도.'],mag:['staff_mist','독안개 지팡이','보랏빛 안개가 피어오르는 해골 지팡이.']},
  a:[['head_knife','칼잡이 투구',8,'붉은 안감을 댄 쇠 두건.'],['body_knife','칼잡이 갑옷',11,'가죽과 쇠를 덧댄 칼잡이의 갑옷.'],['feet_knife','칼잡이 장화',6,'붉은 끈을 묶은 튼튼한 장화.']],
  set:['knf','칼잡이 세트',{cr:0.05},{as:0.1}],
  x:[['ring_poison','독 반지',{ak:12,mr:22},'독이 흘러내리는 초록 구슬 반지.'],['neck_poison','독 목걸이',{hl:24,mr:22},'독이 흘러내리는 초록 구슬 목걸이.']],
  m:[['blade_broken',0.45,'부러진 칼날',1,60,'칼 고블린이 쓰던 이 빠진 칼날.'],['cloth_poison',0.12,'독 묻은 천',2,130,'초록 독이 스며든 낡은 천.'],['fang_poison',0.01,'독니 송곳',3,480,'독이 맺힌 날카로운 송곳니. 아주 드물어요.']], ch:{w:0.004,a:0.02,x:0.006}},
 orc:{zn:'go',r:4,at:40,vi:6,from:'오크',
  w:{war:['hammer_orc','오크 전쟁 망치','가시 박힌 쇠뭉치 전쟁 망치.'],arc:['bow_tusk','엄니 장궁','엄니와 뼈를 엮어 만든 장궁.'],hea:['totem_blood','핏빛 토템','붉은 눈의 해골이 타오르는 토템.'],ass:['dagger_tusk','엄니 단검','커다란 엄니를 갈아 만든 단검.'],mag:['totem_war','전쟁 주술 홀','뿔 사이로 불꽃이 타오르는 주술 홀.']},
  a:[['head_orc','오크 전쟁군주 투구',10,'굽은 뿔이 달린 무쇠 투구.'],['body_orc','오크 전쟁군주 갑옷',15,'가시 어깨받이가 달린 무쇠 갑옷.'],['feet_orc','오크 전쟁군주 장화',8,'가시 박힌 무쇠 장화.']],
  set:['orc','오크 전쟁군주 세트',{hp:400},{dr:0.1}],
  x:[['neck_tusk','엄니 목걸이',{hl:28,mr:24},'커다란 엄니를 꿴 가죽 목걸이.'],['ring_tusk','엄니 반지',{ak:14,mr:24},'엄니 발톱이 감싼 반지.']],
  m:[['tusk_orc',0.45,'오크 엄니',1,80,'오크의 누런 엄니.'],['iron_chunk',0.12,'무쇠 조각',2,170,'오크 갑옷에서 떨어진 무쇠 덩이.'],['drum_hide',0.01,'전쟁 북 가죽',3,650,'오크 전쟁 북에 씌우던 질긴 가죽. 아주 드물어요.']], ch:{w:0.004,a:0.02,x:0.006}},
 skel:{zn:'c',r:4,at:45,vi:7,from:'스켈레톤 병사',
  w:{war:['sword_bone'],arc:['bow_rib','갈비뼈 활','갈비뼈를 붉은 끈으로 엮어 만든 활.'],hea:['mace_grave'],ass:['awl_bone','뼈 송곳 단검','해골 장식이 달린 톱니 뼈 단검.'],mag:['staff_soul','푸른 혼불 지팡이','푸른 혼불이 타오르는 비틀린 지팡이.']},
  a:[['helm_skel','',11],['armor_skel','',16],['boots_skel','',9]],
  set:['skl','해골 기사 세트',{hp:450},{ak:0.08}],
  x:[['ring_skull','해골 반지',{ak:16,mr:26},'푸른 눈의 해골이 박힌 반지.'],['neck_bone','뼈 목걸이',{hl:31,mr:26},'작은 해골과 송곳니를 꿴 목걸이.']],
  m:[['bone_shard',0.45],['wraith_dust',0.12],['tomb_shard',0.3]], ch:{w:0.004,a:0.02,x:0.006}},
 archer:{zn:'sa',r:4,at:50,vi:8,from:'스켈레톤 궁수',
  w:{war:['sword_wknight','망령 기사 장검','차가운 영기가 서린 푸른 장검.'],arc:['bow_wraith'],hea:['rod_lantern','망령 등불 홀','푸른 혼불이 갇힌 등불을 매단 홀.'],ass:['blade_spirit'],mag:['staff_shadow','그림자 해골 지팡이','보랏빛 해골이 얹힌 뒤틀린 지팡이.']},
  a:[['hood_archer','',12],['cloak_wraith','',17],['feet_wraith','망령 장화',10,'푸른 혼불이 감도는 뼈 장식 장화.']],
  set:['wrt','망령 궁수 세트',{cr:0.06},{as:0.12}],
  x:[['ring_wraith','망령 반지',{ak:18,mr:28},'푸른 혼불 보석이 박힌 뼈 반지.'],['neck_fletch','화살깃 목걸이',{hl:34,mr:28},'망령 깃털을 늘어뜨린 목걸이.']],
  m:[['arrowhead',0.45],['bowstring',0.15],['feather_wraith',0.01,'망령 깃털',3,900,'푸른 혼불에 휩싸인 깃털. 아주 드물어요.']], ch:{w:0.004,a:0.02,x:0.006}},
 sgiant:{zn:'sg',r:5,at:56,vi:9,from:'거대 스켈레톤',
  w:{war:['axe_giant','거인 뼈 도끼','거인의 뼈를 깎아 만든 커다란 도끼.'],arc:['bow_spine','거인 척추 장궁','거인의 척추뼈를 휘어 만든 장궁.'],hea:['rod_gskull','거인 두개골 홀','뿔 달린 거인 두개골을 매단 홀.'],ass:['dagger_fang','거인 송곳니 단검','붉은 보석이 박힌 거인 송곳니 단검.'],mag:['staff_redeye','붉은 눈 해골 지팡이','붉은 눈이 빛나는 해골 지팡이.']},
  a:[['head_giant','거인 두개골 투구',13,'굽은 뿔이 달린 거인 두개골 투구.'],['body_giant','거인 갈비뼈 갑옷',19,'거인의 갈비뼈로 짠 가시 갑옷.'],['feet_giant','거인 뼈 장화',11,'가시 뼈를 덧댄 무거운 장화.']],
  set:['gnt','거인 뼈 세트',{hp:700},{dr:0.12}],
  x:[['ring_giant','거인 반지',{ak:21,mr:30},'붉은 보석을 뼈가 감싼 반지.'],['neck_giant','거인 뼈 목걸이',{hl:38,mr:30},'거인의 송곳니를 꿴 목걸이.']],
  m:[['bone_giant',0.45,'거대한 뼈마디',1,110,'거대 스켈레톤의 굵은 뼈마디.'],['marrow_giant',0.12,'거인의 골수',2,240,'붉게 빛나는 거인의 골수가 든 병.'],['skull_giant',0.01,'고대 거인 두개골',3,1200,'오래된 거인의 두개골. 아주 드물어요.']], ch:{w:0.004,a:0.02,x:0.005}},
 /* 골렘 유적 3곳 (유저 그림 z11·z12). 예전 골렘 아이템(화강암 망치·이끼 바위 장화·흑요석 단검·과부하 룬 지팡이·룬 각인 목걸이)은 이름·그림 그대로 */
 golem1:{zn:'d',r:5,at:62,vi:10,from:'이끼 낀 화강암 골렘',
  w:{war:['hammer_granite'],arc:['bow_moss','이끼 덩굴 장궁','이끼 덩굴을 감은 돌 장궁.'],hea:['rod_mossslab','이끼 석판 홀','초록 보석이 박힌 이끼 석판을 매단 홀.'],ass:['dagger_granite','화강암 송곳 단검','날카롭게 쪼갠 화강암 단검.'],mag:['staff_mosscrys','이끼 수정 지팡이','끝에 초록 수정이 자라난 덩굴 지팡이.']},
  a:[['helm_granite','화강암 투구',15,'이끼 낀 돌 투구.'],['armor_granite','화강암 흉갑',22,'이끼 낀 돌판을 이어 붙인 흉갑.'],['boots_moss','',13]],
  set:['grn','화강암 세트',{hp:900},{dr:0.14}],
  x:[['ring_moss','이끼 돌 반지',{ak:23,mr:32},'초록 보석을 이끼 낀 돌이 감싼 반지.'],['neck_granite','화강암 부적 목걸이',{hl:42,mr:32},'초록 보석을 단 돌 사슬 목걸이.']],
  m:[['moss_stone',0.45],['granite_heart',0.12,'화강암 심장석',2,300,'초록빛이 흐르는 골렘의 심장 돌.'],['moss_crystal',0.01,'고대 이끼 결정',3,1500,'유적 깊은 곳에서 자란 초록 결정. 아주 드물어요.']], ch:{w:0.004,a:0.02,x:0.004}},
 golem2:{zn:'ga',r:5,at:68,vi:11,from:'과부하된 흑요석 룬 골렘',
  w:{war:['sword_obsidian','흑요석 대검','보라 룬이 흐르는 검은 대검.'],arc:['bow_obsidian','룬 흑요석 활','흑요석 활대에 보랏빛 룬이 새겨진 활.'],hea:['rod_obsidian','흑요석 룬 홀','보랏빛 핵을 흑요석 고리가 감싼 홀.'],ass:['dagger_obsidian'],mag:['staff_rune']},
  a:[['helm_obsidian','흑요석 룬 투구',16,'뿔이 달리고 이마에 룬이 빛나는 투구.'],['armor_obsidian','흑요석 룬 갑옷',24,'갈라진 틈으로 보랏빛이 새는 갑옷.'],['boots_obsidian','흑요석 장화',14,'보라 룬이 박힌 흑요석 장화.']],
  set:['obs','흑요석 룬 세트',{cr:0.07},{as:0.14}],
  x:[['ring_overload','과부하 룬 반지',{ak:25,mr:34},'보랏빛 불꽃이 타오르는 흑요석 반지.'],['neck_rune','',{hl:46,mr:34}]],
  m:[['rune_shard',0.45],['obsidian_core',0.12],['core_overload',0.01,'과부하 룬 핵',3,1800,'보랏빛 힘이 넘쳐흐르는 룬 핵. 아주 드물어요.']], ch:{w:0.004,a:0.02,x:0.004}},
 golem3:{zn:'gn',r:5,at:75,vi:12,from:'푸른 균열 골렘',
  w:{war:['gaunt_crack','균열 거인 건틀릿','푸른 균열이 흐르는 돌 손톱 건틀릿.'],arc:['bow_crack','푸른 번개 장궁','활대를 따라 푸른 번개가 흐르는 장궁.'],hea:['rod_crack','균열 핵 홀','푸른 핵이 갈라져 빛나는 홀.'],ass:['dagger_crack','균열 파편 단검','푸른 파편을 갈아 만든 단검.'],mag:['staff_crack','푸른 균열 지팡이','푸른 균열 핵을 감싼 돌 지팡이.']},
  a:[['helm_crack','균열 거인 투구',17,'푸른 결정이 솟은 투구.'],['armor_crack','균열 거인 갑옷',26,'가슴에 푸른 균열이 빛나는 갑옷.'],['boots_crack','균열 거인 장화',15,'푸른 결정이 박힌 무거운 장화.']],
  set:['crk','푸른 균열 세트',{hp:1000},{ak:0.12}],
  x:[['ring_crack','푸른 균열 반지',{ak:28,mr:36},'푸른 결정이 솟은 돌 반지.'],['neck_crack','균열 핵 목걸이',{hl:50,mr:36},'푸른 핵을 단 돌 사슬 목걸이.']],
  m:[['shard_crack',0.45,'푸른 균열 파편',1,140,'푸른 빛이 새는 골렘의 파편.'],['crys_crack',0.12,'균열 에너지 결정',2,340,'균열의 힘이 뭉친 푸른 결정.'],['heart_golem',0.01,'고대 골렘의 심장',3,2000,'푸른 균열이 뛰는 고대 골렘의 심장. 아주 드물어요.']], ch:{w:0.004,a:0.02,x:0.004}},
 /* 용암 사냥터 6곳 + 용암 드래곤 (유저 그림 z13~z16). 슬라임 지팡이 그림은 마법사·힐러, 늑대 첫 칸(시위 달린 검)은 검사·궁수가 같이 씀 */
 lslime:{zn:'ls',r:5,at:82,vi:13,from:'용암 슬라임',
  w:{war:['ls_sword','용암 젤리 대검','용암이 흘러내리는 넓은 칼날.'],arc:['ls_bow','끓는 젤리 활','활대에서 용암 방울이 끓는 활.'],hea:['ls_rod','용암 방울 홀','끝에 끓는 용암 구슬이 달린 홀.'],ass:['ls_dagger','녹은 송곳 단검','녹아내린 용암을 굳혀 만든 송곳 단검.'],mag:['ls_staff','용암 핵 지팡이','용암 핵이 이글거리는 지팡이.']},
  a:[['ls_head','용암 젤리 투구',18,'뜨거운 젤리가 흘러내리는 투구.'],['ls_body','용암 젤리 조끼',28,'굳은 용암 젤리로 만든 조끼.'],['ls_feet','용암 젤리 장화',16,'용암 방울이 맺힌 장화.']],
  set:['lsl','용암 젤리 세트',{hp:1100},{dr:0.15}],
  x:[['ls_ring','끓는 방울 반지',{ak:31,mr:38},'용암 방울이 맺힌 반지.'],['ls_neck','용암 핵 목걸이',{hl:54,mr:38},'작은 용암 핵을 단 목걸이.']],
  m:[['ls_m1',0.45,'용암 젤리 조각',1,150,'식어서 굳은 용암 젤리 조각.'],['ls_m2',0.12,'끓는 용암 핵',2,360,'아직도 부글부글 끓는 용암 핵.'],['ls_m3',0.01,'식지 않는 불씨',3,2200,'꺼지지 않고 타오르는 불씨. 아주 드물어요.']], ch:{w:0.004,a:0.02,x:0.004}},
 lhound:{zn:'lh',r:5,at:89,vi:14,from:'불꽃 늑대',
  w:{war:['lh_sword','불꽃 송곳니 검','불꽃 송곳니를 깎아 만든 검.'],arc:['lh_bow','불꽃 갈기 활','불꽃 갈기가 타오르는 칼날 활.'],hea:['lh_rod','늑대 두개골 홀','불길에 휩싸인 늑대 두개골 홀.'],ass:['lh_dagger','불꽃 발톱 단검','불꽃 늑대의 발톱 단검.'],mag:['lh_staff','불씨 꼬리 지팡이','불씨 꼬리가 흩날리는 지팡이.']},
  a:[['lh_head','불꽃 늑대 투구',19,'늑대 머리 모양의 불꽃 투구.'],['lh_body','불꽃 늑대 가죽 갑옷',30,'그을린 늑대 털가죽 갑옷.'],['lh_feet','불꽃 발 장화',17,'불꽃 털이 덮인 장화.']],
  set:['lhd','불꽃 늑대 세트',{sp:0.1},{cr:0.08}],
  x:[['lh_ring','늑대 송곳니 반지',{ak:34,mr:40},'송곳니가 감싼 반지.'],['lh_neck','불꽃 갈기 목걸이',{hl:58,mr:40},'불꽃 송곳니를 꿴 목걸이.']],
  m:[['lh_m1',0.45,'그을린 늑대 털',1,160,'불에 그을린 검은 늑대 털.'],['lh_m2',0.12,'불꽃 송곳니',2,380,'끝이 타오르는 늑대 송곳니.'],['lh_m3',0.01,'불꽃 우두머리의 심장',3,2400,'우두머리 늑대의 타오르는 심장. 아주 드물어요.']], ch:{w:0.004,a:0.02,x:0.004}},
 lbeast:{zn:'lr',r:5,at:96,vi:15,from:'용암 바위 짐승',
  w:{war:['lr_sword','바위 뿔 도끼','짐승의 뿔을 박은 현무암 도끼.'],arc:['lr_bow','현무암 장궁','갈라진 틈으로 용암이 흐르는 장궁.'],hea:['lr_rod','분화구 홀','분화구 핵이 이글거리는 홀.'],ass:['lr_dagger','흑요석 발톱 단검','흑요석 발톱을 갈아 만든 단검.'],mag:['lr_staff','분출 지팡이','끝에서 용암이 분출하는 지팡이.']},
  a:[['lr_head','현무암 뿔 투구',20,'뿔 달린 현무암 투구.'],['lr_body','바위 등껍질 갑옷',32,'짐승의 바위 등껍질 갑옷.'],['lr_feet','현무암 장화',18,'무거운 현무암 장화.']],
  set:['lbs','용암 바위 짐승 세트',{ak:0.08},{dr:0.16}],
  x:[['lr_ring','분출석 반지',{ak:37,mr:42},'분출석이 박힌 반지.'],['lr_neck','짐승 이빨 목걸이',{hl:62,mr:42},'짐승 이빨을 꿴 목걸이.']],
  m:[['lr_m1',0.45,'현무암 조각',1,170,'용암이 식어 굳은 현무암 조각.'],['lr_m2',0.12,'분출 결정',2,400,'분출할 때 생긴 붉은 결정.'],['lr_m3',0.01,'짐승의 용암 심장',3,2600,'바위 짐승의 용암 심장. 아주 드물어요.']], ch:{w:0.004,a:0.02,x:0.004}},
 lgolem:{zn:'lm',r:5,at:104,vi:16,from:'용암 골렘',
  w:{war:['lm_sword','화산 망치','화산석을 깎아 만든 커다란 망치.'],arc:['lm_bow','마그마 장궁','마그마가 흐르는 장궁.'],hea:['lm_rod','화산 핵 홀','화산 핵이 타오르는 홀.'],ass:['lm_dagger','마그마 단검','마그마를 굳혀 만든 단검.'],mag:['lm_staff','분화 지팡이','끝에서 불꽃이 분화하는 지팡이.']},
  a:[['lm_head','화산 골렘 투구',21,'불꽃 볏이 달린 화산석 투구.'],['lm_body','마그마 판금 갑옷',34,'마그마가 흐르는 판금 갑옷.'],['lm_feet','화산석 장화',19,'단단한 화산석 장화.']],
  set:['lgm','용암 골렘 세트',{hp:1400},{ak:0.14}],
  x:[['lm_ring','마그마 핵 반지',{ak:40,mr:44},'마그마 핵이 박힌 반지.'],['lm_neck','화산 심장 목걸이',{hl:66,mr:44},'화산 심장석을 단 목걸이.']],
  m:[['lm_m1',0.45,'식은 화산석',1,180,'식어서 굳은 검은 화산석.'],['lm_m2',0.12,'마그마 핵',2,420,'골렘 가슴에서 빛나던 마그마 핵.'],['lm_m3',0.01,'화산의 심장',3,2800,'화산 깊은 곳의 심장. 아주 드물어요.']], ch:{w:0.004,a:0.02,x:0.004}},
 lgarg:{zn:'lw',r:5,at:112,vi:17,from:'불꽃 가고일',
  w:{war:['lw_sword','가고일 날개 대검','박쥐 날개 모양의 대검.'],arc:['lw_bow','박쥐 날개 활','박쥐 날개를 펼친 활.'],hea:['lw_rod','악마 뿔 홀','악마의 눈을 뿔이 감싼 홀.'],ass:['lw_dagger','가고일 발톱 단검','가고일의 발톱 단검.'],mag:['lw_staff','지옥불 지팡이','지옥불이 타오르는 지팡이.']},
  a:[['lw_head','가고일 뿔 투구',22,'악마 뿔이 솟은 투구.'],['lw_body','가고일 날개 갑옷',36,'날개를 펼친 가고일 갑옷.'],['lw_feet','가고일 발굽 장화',20,'가시 박힌 발굽 장화.']],
  set:['lgr','불꽃 가고일 세트',{cr:0.08},{as:0.16}],
  x:[['lw_ring','지옥불 반지',{ak:43,mr:46},'붉은 악마의 눈이 박힌 반지.'],['lw_neck','가고일 눈 목걸이',{hl:70,mr:46},'가고일의 눈을 단 목걸이.']],
  m:[['lw_m1',0.45,'가고일 날개 조각',1,190,'찢어진 가고일 날개.'],['lw_m2',0.12,'지옥불 결정',2,440,'지옥불이 굳어 생긴 결정.'],['lw_m3',0.01,'불꽃 가고일의 눈',3,3000,'타오르는 가고일의 눈. 아주 드물어요.']], ch:{w:0.004,a:0.02,x:0.004}},
 lreaper:{zn:'lp',r:5,at:120,vi:18,from:'용암 사신',
  w:{war:['lp_sword','심판의 낫검','사슬이 감긴 거대한 낫검.'],arc:['lp_bow','저승불 활','보랏빛 저승불이 타오르는 활.'],hea:['lp_rod','명계의 등불 지팡이','저승불이 갇힌 등불을 매단 지팡이.'],ass:['lp_dagger','영혼 베기 단검','해골이 박힌 영혼 베기 단검.'],mag:['lp_staff','사신의 해골 지팡이','뿔 달린 해골이 얹힌 지팡이.']},
  a:[['lp_head','사신의 두건',23,'사슬과 해골로 장식된 두건.'],['lp_body','사신의 망토',38,'저승불이 피어오르는 망토.'],['lp_feet','사신의 장화',21,'해골이 박힌 검은 장화.']],
  set:['lrp','사신 세트',{hp:1600},{cr:0.1}],
  x:[['lp_ring','영혼 수확자의 반지',{ak:46,mr:48},'해골과 저승불이 감싼 반지.'],['lp_neck','저승불 목걸이',{hl:74,mr:48},'보랏빛 보석을 단 사슬 목걸이.']],
  m:[['lp_m1',0.45,'그을린 천 조각',1,200,'사신의 망토에서 찢어진 천.'],['lp_m2',0.12,'사신의 낫 조각',2,460,'부러진 사신의 낫 날.'],['lp_m3',0.01,'꺼지지 않는 영혼불',3,3200,'영원히 타오르는 보랏빛 영혼불. 아주 드물어요.']], ch:{w:0.004,a:0.02,x:0.004}},
 /* 용암 드래곤 고유 장비 = 신화(6). 무기는 용염 각인(brn: 때린 적에게 3초 동안 1초마다 그 피해의 15%), 세트 3개 = 화상 면역(bi).
    드랍은 한 번 굴릴 때(혼자 5번): 무기 1.2%씩(내 직업으로 바뀌어 합 6%) · 방어구 8% · 장신구 5% · 비늘 100% · 심장 15% · 핵 2% */
 /* 드래곤 신화 장비 ×1.15 (2026.12.20 유저 "다음 지역 템이 더 셈", 예전 공격 135 · 방어 25/40/23 · 반지 50/50 · 목걸이 80/50): 강화 +10이면 산 마지막 전설 +10보다 셈 */
 ldr:{zn:'l',r:6,at:155,vi:19,from:'용암 드래곤',
  w:{war:['dr_sword','불꽃 군주의 대검','드래곤 송곳니를 벼린 칼날.'],arc:['dr_bow','용익 장궁','드래곤 날개뼈로 만든 활대.'],hea:['dr_rod','용의 눈 홀','끝에 드래곤의 눈이 타오르는 홀.'],ass:['dr_dagger','용조 단검','드래곤 발톱 단검.'],mag:['dr_staff','용의 숨결 지팡이','드래곤의 불꽃 숨결이 깃든 지팡이.']},
  a:[['dr_head','용린 투구',29,'드래곤 뿔이 솟은 비늘 투구.'],['dr_body','용린 갑옷',46,'드래곤 비늘을 겹겹이 두른 갑옷.'],['dr_feet','용린 장화',26,'드래곤 비늘 장화.']],
  set:['drg','불꽃 군주 세트',{hp:2000,ak:0.15},{dr:0.15,cr:0.1,bi:1}],
  x:[['dr_ring','용심 반지',{ak:58,mr:58},'드래곤 심장석이 박힌 반지.'],['dr_neck','용의 비늘 목걸이',{hl:92,mr:58},'드래곤 비늘 보석 목걸이.']],
  m:[['dr_m1',1,'용암 드래곤의 비늘',2,800,'용암 드래곤의 단단한 비늘. 용암 장비 +10 강화에 써요.'],['dr_m2',0.15,'드래곤의 심장',3,3000,'아직 뜨겁게 뛰는 드래곤의 심장.'],['dr_m3',0.02,'불꽃 군주의 핵',3,9000,'불꽃 군주의 힘이 담긴 핵. 아주 드물어요.']], ch:{w:0.012,a:0.08,x:0.05}},
 /* 천공의 섬 장비 (유저 그림 2026.12.19 items-z17~z19, tools/cut-sky-items.py). 섬 6곳 = 전설(5), 섬마다 30레벨, 공격·방어·장신구는 용암 장비 곡선(레벨당 공격 약 0.38)을 그대로 이어:
    처음 Lv.501~680: 공격 181~238 · 수호룡(Lv.750) 275 → 유저 "산 750 · 바다 1000 · 하늘 1250, 하늘은 1001렙부터 30렙씩"으로 같은 곡선에서 500레벨 뒤:
    공격 371·382·394·405·417(천사 석상)·428 · 천상의 수호룡(권장 Lv.1250) = 신화(6, 465). 산·바다 장비가 그 사이(Lv.501~1000)를 채울 자리.
    셋째 재료(하늘 보석·고목의 심장·폭풍의 눈·순풍의 핵·바람 결정·축복의 돌)는 천상의 수호룡 제단 입장 재료 (각 2개, boss-sky.js) */
 sharpy:{zn:'sh',r:5,at:382,vi:21,from:'수정 하피',
  w:{war:['sh_sword','수정 깃 대검','수정 깃털이 겹겹이 돋은 대검.'],arc:['sh_bow','수정 깃 장궁','수정 깃털을 엮은 활.'],hea:['sh_rod','수정 깃 홀','수정 날개가 감싼 푸른 구슬 홀.'],ass:['sh_dagger','수정 깃 단검','깃털처럼 가벼운 수정 단검.'],mag:['sh_staff','수정 깃 지팡이','끝에 수정 깃털 다발이 달린 지팡이.']},
  a:[['sh_head','수정 깃 관',60,'수정 깃털이 날개처럼 펼쳐진 관.'],['sh_body','수정 깃 갑옷',107,'푸른 수정 깃털을 겹쳐 두른 갑옷.'],['sh_feet','수정 깃 장화',58,'발목에 수정 날개가 달린 장화.']],
  set:['skh','수정 깃 세트',{sp:0.12},{cr:0.1}],
  x:[['sh_ring','수정 깃 반지',{ak:152,mr:117},'수정 깃털이 감싼 반지.'],['sh_neck','수정 깃 목걸이',{hl:212,mr:117},'수정 날개 모양 목걸이.']],
  m:[['sh_m1',0.45,'하피 깃털',2,650,'수정 하피의 하얀 깃털.'],['sh_m2',0.12,'수정 깃',3,1500,'수정으로 굳은 하피의 깃.'],['sh_m3',0.05,'하늘 보석',4,5200,'하피 둥지에서 빛나던 푸른 보석. 천상의 수호룡 제단에 2개 바쳐요.']], ch:{w:0.004,a:0.02,x:0.004}},
 streant:{zn:'st',r:5,at:394,vi:22,from:'수정 트렌트',
  w:{war:['st_sword','고목 대검','덩굴이 감긴 고목 대검.'],arc:['st_bow','고목 장궁','살아 있는 덩굴 가지로 만든 활.'],hea:['st_rod','고목 홀','덩굴 고리 안에 빛나는 씨앗이 든 홀.'],ass:['st_dagger','고목 단검','잎이 돋은 고목 단검.'],mag:['st_staff','고목 지팡이','가지 끝에 수정 열매가 맺힌 지팡이.']},
  a:[['st_head','고목 관',61,'잎이 돋은 덩굴 관.'],['st_body','고목 갑옷',110,'고목 껍질과 덩굴로 짠 갑옷.'],['st_feet','고목 장화',59,'뿌리가 감긴 장화.']],
  set:['skt','고목 세트',{hp:2400},{dr:0.18}],
  x:[['st_ring','고목 반지',{ak:156,mr:120},'덩굴이 감긴 반지.'],['st_neck','고목 목걸이',{hl:218,mr:120},'고목 가지 목걸이.']],
  m:[['st_m1',0.45,'수정 수액',2,700,'수정 트렌트에서 흐르는 푸른 수액.'],['st_m2',0.12,'꼬인 덩굴',3,1600,'단단하게 꼬인 트렌트 덩굴.'],['st_m3',0.05,'고목의 심장',4,5400,'트렌트 몸속에서 빛나는 심장. 천상의 수호룡 제단에 2개 바쳐요.']], ch:{w:0.004,a:0.02,x:0.004}},
 scloud:{zn:'sc',r:5,at:371,vi:20,from:'구름 정령',
  w:{war:['sc_sword','뭉게구름 대검','구름이 감싼 대검.'],arc:['sc_bow','뭉게구름 장궁','구름 송이가 달린 활.'],hea:['sc_rod','뭉게구름 홀','구름에 둘러싸인 푸른 구슬 홀.'],ass:['sc_dagger','뭉게구름 단검','구름이 피어나는 단검.'],mag:['sc_staff','뭉게구름 지팡이','구름 구슬이 얹힌 지팡이.']},
  a:[['sc_head','뭉게구름 관',58,'구름이 피어오르는 관.'],['sc_body','뭉게구름 갑옷',104,'폭신한 구름을 두른 갑옷.'],['sc_feet','뭉게구름 장화',56,'구름 위를 걷는 장화.']],
  set:['skc','뭉게구름 세트',{hp:2000},{as:0.16}],
  x:[['sc_ring','뭉게구름 반지',{ak:147,mr:114},'구름 송이가 얹힌 반지.'],['sc_neck','뭉게구름 목걸이',{hl:206,mr:114},'구름 방울 목걸이.']],
  m:[['sc_m1',0.45,'구름 솜',2,600,'구름 정령이 남긴 폭신한 솜.'],['sc_m2',0.12,'정전기 핵',3,1400,'찌릿한 정전기가 맺힌 핵.'],['sc_m3',0.05,'폭풍의 눈',4,5000,'작은 폭풍이 갇힌 구슬. 천상의 수호룡 제단에 2개 바쳐요.']], ch:{w:0.004,a:0.02,x:0.004}},
 swind:{zn:'sv',r:5,at:405,vi:23,from:'바람 정령',
  w:{war:['sv_sword','회오리 대검','바람이 휘감아 도는 대검.'],arc:['sv_bow','회오리 장궁','회오리가 감긴 활.'],hea:['sv_rod','회오리 홀','회오리 속 푸른 구슬 홀.'],ass:['sv_dagger','회오리 단검','바람을 가르는 단검.'],mag:['sv_staff','회오리 지팡이','회오리가 솟는 지팡이.']},
  a:[['sv_head','회오리 관',63,'바람이 감도는 관.'],['sv_body','회오리 갑옷',113,'회오리를 두른 갑옷.'],['sv_feet','회오리 장화',61,'바람을 타는 장화.']],
  set:['skv','회오리 세트',{sp:0.14},{as:0.18}],
  x:[['sv_ring','회오리 반지',{ak:161,mr:123},'바람이 휘도는 반지.'],['sv_neck','회오리 목걸이',{hl:224,mr:123},'회오리 고리 목걸이.']],
  m:[['sv_m1',0.45,'바람 조각',2,750,'굳어 버린 바람 조각.'],['sv_m2',0.12,'정령의 고리',3,1700,'바람 정령을 묶던 금빛 고리.'],['sv_m3',0.05,'순풍의 핵',4,5600,'순한 바람이 맴도는 핵. 천상의 수호룡 제단에 2개 바쳐요.']], ch:{w:0.004,a:0.02,x:0.004}},
 /* 천사 석상 섬 (2026.12.19 유저가 천사 석상 몬스터 그림을 줌 → "새 섬 하나 따로") */
 sangel:{zn:'sn',r:5,at:417,vi:24,from:'천사 석상',
  w:{war:['an_sword','천사 석상 대검','하얀 날개가 달린 대검.'],arc:['an_bow','천사 석상 장궁','깃털 날개 활.'],hea:['an_rod','천사 석상 홀','광륜과 날개가 감싼 구슬 홀.'],ass:['an_dagger','천사 석상 단검','날개 달린 단검.'],mag:['an_staff','천사 석상 지팡이','광륜과 날개가 얹힌 지팡이.']},
  a:[['an_head','천사 석상 관',64,'광륜이 떠 있는 날개 관.'],['an_body','천사 석상 갑옷',116,'하얀 날개를 단 갑옷.'],['an_feet','천사 석상 장화',62,'날개 달린 장화.']],
  set:['san','천사 석상 세트',{hp:2500,gd:0.2},{dr:0.15,ak:0.1}],
  x:[['an_ring','천사 석상 반지',{ak:165,mr:126},'광륜 반지.'],['an_neck','천사 석상 목걸이',{hl:230,mr:126},'날개 목걸이.']],
  m:[['an_m1',0.45,'대리석 조각',2,780,'부서진 천사 석상 조각.'],['an_m2',0.12,'석상 날개',3,1750,'천사 석상의 돌 날개.'],['an_m3',0.05,'축복의 돌',4,5700,'축복이 깃든 돌. 천상의 수호룡 제단에 2개 바쳐요.']], ch:{w:0.004,a:0.02,x:0.004}},
 swyrm:{zn:'sy',r:5,at:428,vi:25,from:'아기 수정 용',
  w:{war:['sy_sword','석룡 비늘 대검','수정 비늘이 돋은 대검.'],arc:['sy_bow','석룡 비늘 장궁','수정 비늘을 엮은 활.'],hea:['sy_rod','석룡 비늘 홀','수정 송이 홀.'],ass:['sy_dagger','석룡 비늘 단검','수정 비늘 단검.'],mag:['sy_staff','석룡 비늘 지팡이','수정 가시가 솟은 지팡이.']},
  a:[['sy_head','석룡 비늘 관',66,'수정 비늘이 솟은 관.'],['sy_body','석룡 비늘 갑옷',119,'돌과 수정 비늘을 겹친 갑옷.'],['sy_feet','석룡 비늘 장화',64,'수정 비늘 장화.']],
  set:['syd','석룡 비늘 세트',{ak:0.12},{dr:0.18}],
  x:[['sy_ring','석룡 비늘 반지',{ak:170,mr:129},'수정 비늘이 박힌 반지.'],['sy_neck','석룡 비늘 목걸이',{hl:236,mr:129},'수정 비늘 목걸이.']],
  m:[['sy_m1',0.45,'돌 비늘',2,800,'단단한 돌 비늘.'],['sy_m2',0.12,'석룡 이빨',3,1800,'수정이 박힌 날카로운 이빨.'],['sy_m3',0.05,'바람 결정',4,5800,'용의 숨결이 굳은 푸른 결정. 천상의 수호룡 제단에 2개 바쳐요.']], ch:{w:0.004,a:0.02,x:0.004}},
 /* 천상의 수호룡 고유 장비 = 신화(6) */
 sdr:{zn:'sd',r:6,at:465,vi:26,from:'천상의 수호룡',
  w:{war:['gd_sword','천공 수호자 대검','수호룡의 별 광륜이 감싼 대검.'],arc:['gd_bow','천공 수호자 장궁','별빛 시위를 건 금빛 활.'],hea:['gd_rod','천공 수호자 홀','두 겹 금빛 고리 안 별 수정 홀.'],ass:['gd_dagger','천공 수호자 단검','별 수정이 박힌 단검.'],mag:['gd_staff','천공 수호자 지팡이','금빛 고리가 도는 별 지팡이.']},
  a:[['gd_head','천공 수호자 관',72,'별 수정이 솟은 왕관.'],['gd_body','천공 수호자 갑옷',130,'수호룡 비늘로 만든 하얀 갑옷.'],['gd_feet','천공 수호자 장화',69,'별빛 금테 장화.']],
  set:['gds','천공 수호자 세트',{hp:3500,ak:0.18},{dr:0.2,cr:0.12,as:0.12}],
  x:[['gd_ring','천공 수호자 반지',{ak:184,mr:140},'별 수정 반지.'],['gd_neck','천공 수호자 목걸이',{hl:256,mr:140},'별 수정 목걸이.']],
  m:[['gd_m1',1,'수호룡 비늘',3,2000,'천상의 수호룡의 비늘. 천공의 섬 장비 +10 강화에 써요.'],['gd_m2',0.15,'수호룡 날개',4,6000,'수호룡의 빛나는 날개 깃.'],['gd_m3',0.02,'천공의 핵',5,20000,'하늘을 지키던 힘이 담긴 핵. 아주 드물어요.']], ch:{w:0.012,a:0.08,x:0.05}}
};
/* 산 · 바다 사냥터 장비 (유저 2026.12.20 "다른 거 떨구지 말고 그 몬스터 드랍템, 그림만 올리면 반영되게, 그림 없으면 등급 색 바탕만").
   전설(5), 용암 사신(Lv.341) ~ 수정 하피(Lv.1001) 장비 사이를 레벨로 곧게 이음(공격 = 120 + 0.38 × (레벨 - 341)).
   그림 자리: img/wp_<id>.png(무기, 가로·손잡이 왼쪽) · img/ic_<id>.png(방어구·장신구·재료). 없으면 등급 색 칸(iconHtml · lootIm).
   표: [몬스터, 몬스터 이름, 사냥터 이름, 사냥터, 레벨, 접두사, 장비 이름, 세트 키, 세트 2개, 세트 3개, 재료 3개 이름, 재료 설명 3개] */
/* 판매 값 칸: 레벨 순서대로 (2026.12.20 순서 바꿈) */
var DF_VI = {
  mboar: 27,
  mgoat: 28,
  mminer: 29,
  mspider: 36,
  myeti: 37,
  mgriff: 38,
  ocrab: 30,
  ojelly: 31,
  opirate: 32,
  omaid: 33,
  oangler: 34,
  otrident: 35,
  fspore: 41,
  fvine: 42,
  fmoth: 43,
  froot: 44,
  wghost: 45,
  wgolem: 46,
  wlibr: 47,
  fstag: 50,
  fscorp: 51,
  wgrim: 52,
  wpanther: 53,
  wknight: 54,
};
// prettier-ignore
[
  ["mminer","고블린 광부","고블린 광산","mg",561,"mg","광산 강철","dmg",{hp:1800},{dr:0.12},["광석 덩어리","광부의 등불","깊은 광맥 보석"],["고블린 광부가 캐던 광석.","아직 불씨가 남은 낡은 등불.","광산 가장 깊은 곳의 보석. 아주 드물어요."]],
  ["myeti","설인","설인의 설원","my",621,"my","설인 모피","dmy",{hp:2000},{sp:0.1},["하얀 털뭉치","설인의 송곳니","만년설 결정"],["설인의 두툼한 털.","얼음처럼 차가운 송곳니.","녹지 않는 눈의 결정. 아주 드물어요."]],
  ["mgriff","천둥 그리핀","천둥 그리핀 절벽","mf",651,"mf","천둥 깃","dmf",{as:0.12},{cr:0.1},["그리핀 깃털","번개 발톱","천둥의 핵"],["찌릿한 그리핀 깃털.","번개가 맺힌 발톱.","천둥이 갇힌 핵. 아주 드물어요."]],
  ["ocrab","수정 게","산호초 해안","oc",751,"oc","산호 껍질","doc",{dr:0.12},{hp:2200},["게 껍데기","수정 집게","바다 진주"],["단단한 게 껍데기.","수정으로 굳은 집게.","산호초에서 자란 진주. 아주 드물어요."]],
  ["opirate","해골 해적","난파선 무덤","op",811,"op","해적 선장","dop",{gd:0.2},{ak:0.1},["저주받은 금화","부러진 닻","유령선 나침반"],["해적이 숨겨 둔 녹슨 금화.","난파선의 부러진 닻 조각.","유령선을 이끌던 나침반. 아주 드물어요."]],
  ["ojelly","해파리","해파리 숲","oj",781,"oj","해파리 비단","doj",{as:0.14},{sp:0.1},["해파리 젤리","전기 촉수","심해 발광석"],["말랑한 해파리 젤리.","전기가 흐르는 촉수.","깊은 바다에서 빛나는 돌. 아주 드물어요."]],
  ["omaid","인어","해초 숲 유적","om",841,"om","인어 비늘","dom",{hp:2200},{cr:0.1},["인어 비늘","인어의 눈물","노래하는 조개"],["무지갯빛 인어 비늘.","진주가 된 인어의 눈물.","바다의 노래가 들리는 조개. 아주 드물어요."]],
  ["oangler","아귀","심해 협곡","oa",871,"oa","심해 아귀","doa",{ak:0.1},{cr:0.1},["아귀 이빨","미끼 등불","심연의 핵"],["바늘 같은 아귀 이빨.","아귀 머리의 빛나는 미끼.","빛이 닿지 않는 곳의 핵. 아주 드물어요."]],
  ["otrident","삼지창 기사","가라앉은 신전","ot",901,"ot","신전 기사","dot",{hp:2500},{dr:0.15},["신전 조각","삼지창 조각","해신의 인장"],["가라앉은 신전의 돌 조각.","부러진 삼지창 날.","바다 신의 인장. 아주 드물어요."]],
  /* 2026.12.20 새 산 사냥터 3곳 (맨 뒤에 붙여 판매 값 칸 36~38) */
  ["mboar","바위 멧돼지","바위 멧돼지 숲","mw",501,"mw","바위 엄니","dmw",{hp:2100},{dr:0.13},["멧돼지 엄니","바위 등껍질","대지의 심장석"],["바위 멧돼지의 휘어진 엄니.","멧돼지 등에 돋은 바위 껍질.","대지의 힘이 뭉친 돌. 아주 드물어요."]],
  ["mgoat","산양 수인","산양 수인 협곡","mk",531,"mk","산양 뿔","dmk",{ak:0.1},{sp:0.1},["꼬인 산양 뿔","협곡 바위 조각","수인의 부적"],["산양 수인의 꼬인 뿔.","협곡에서 떨어진 단단한 바위.","수인 전사가 지니던 부적. 아주 드물어요."]],
  ["mspider","서리 거미","서리 거미 둥지","ms",591,"ms","서리 거미 비단","dms",{cr:0.1},{as:0.12},["얼음 거미줄","서리 독니","얼음 알주머니"],["얼어붙어 단단한 거미줄.","차가운 독이 맺힌 이빨.","얼음 속에 잠든 알주머니. 아주 드물어요."]],
  /* 거꾸로 된 숲 Lv.1251~ · 별빛 도서관 Lv.1501~ (유저 그림 2026.12.24 items-z28~z32, tools/cut-nd-items.py). 같은 곡선을 그대로 이음. 셋째 재료 = 그 차원 보스 입장 재료 */
  ["fspore","포자 슬라임","포자 버섯 숲","fs",1251,"fs","붉은 포자","nfs",{hp:2800},{dr:0.15},["포자 주머니","끈적한 포자즙","얼룩 버섯 갓"],["툭 치면 포자가 터지는 주머니.","빨갛고 끈적한 즙.","포자 숲에서 가장 오래된 버섯의 갓. 세계수의 그림자에게 가는 문에 2개 바쳐요."]],
  ["fvine","덩굴 암살자","덩굴 그늘","fv",1281,"fv","가시 덩굴","nfv",{as:0.14},{cr:0.1},["가시 잎","덩굴 송곳니","핏빛 덩굴"],["칼날처럼 날카로운 잎.","덩굴 암살자의 하얀 송곳니.","스스로 꿈틀거리는 붉은 덩굴. 세계수의 그림자에게 가는 문에 2개 바쳐요."]],
  ["fmoth","꿈나방","꿈나방 꽃밭","fm",1311,"fm","꿈나방","nfm",{sp:0.12},{ak:0.12},["나방 날개 조각","꿈실 타래","빛나는 더듬이"],["눈 무늬가 있는 날개 조각.","꿈을 자아낸 실 한 타래.","끝이 등불처럼 빛나는 더듬이. 세계수의 그림자에게 가는 문에 2개 바쳐요."]],
  ["froot","뿌리 거인","뿌리 절벽","fg",1341,"fg","뿌리 거인","nfg",{dr:0.15},{hp:3200},["나무 눈 옹이","거인의 뿌리 조각","붉은 세계수 잎"],["누군가 보고 있는 것 같은 옹이.","뿌리 거인의 팔에서 떨어진 조각.","땅으로 자라는 세계수의 붉은 잎. 세계수의 그림자에게 가는 문에 2개 바쳐요."]],
  ["wghost","별빛 유령","별빛 거리","wg",1501,"wg","별빛","nwg",{ak:0.12},{as:0.14},["별 조각","꺼지지 않는 별등불","별무늬 천"],["하늘에서 떨어진 별 조각.","유령이 들고 다니던 등불.","별자리가 움직이는 천. 금서의 수호자에게 가는 문에 2개 바쳐요."]],
  ["wgolem","천구의 골렘","천구의 전당","wo",1531,"wo","천구","nwo",{hp:3500},{dr:0.18},["황금 톱니바퀴","작은 행성","궤도의 알"],["아직도 혼자 도는 톱니바퀴.","천구의에서 떨어진 작은 행성.","고리가 도는 금빛 알. 금서의 수호자에게 가는 문에 2개 바쳐요."]],
  ["wlibr","타락한 사서","타락한 서고","wl",1561,"wl","붉은 사서","nwl",{cr:0.12},{ak:0.14},["사서의 깃펜","붉은 봉인","찢긴 금서 조각"],["잉크가 마르지 않는 깃펜.","아무도 열면 안 되는 책의 봉인.","태워도 타지 않는 금서 조각. 금서의 수호자에게 가는 문에 2개 바쳐요."]],
  /* 2026.12.27 숲 · 도서관 남은 다섯 (유저 그림 items-z33~z34) */
  ["fstag","버섯뿔 사슴","붉은 잎 초원","fd",1371,"fd","버섯뿔","nfd",{hp:3300},{sp:0.12},["빛나는 뿔 조각","사슴 이끼털","버섯 등불"],["사슴이 나무에 박고 떨어뜨린 뿔 조각.","이끼와 버섯이 자라는 하얀 털.","버섯 속에서 불이 자라는 등불. 세계수의 그림자에게 가는 문에 2개 바쳐요."]],
  ["fscorp","호박 전갈","호박 고치 굴","fa",1401,"fa","호박 전갈","nfa",{dr:0.16},{ak:0.12},["굳은 호박","전갈 집게","호박 독침"],["무엇이든 가두고 굳어 버리는 호박.","호박이 번들거리는 집게.","끝에 호박이 맺힌 독침. 세계수의 그림자에게 가는 문에 2개 바쳐요."]],
  ["wgrim","움직이는 마도서","떠다니는 서가","wb",1591,"wb","마도서","nwb",{ak:0.13},{cr:0.11},["책 모서리 쇠장식","봉인된 책장","붉은 잉크병"],["마도서가 물어뜯다 떨어뜨린 쇠장식.","읽으려 하면 글자가 도망가는 낱장.","혼자 글을 쓰는 붉은 잉크. 금서의 수호자에게 가는 문에 2개 바쳐요."]],
  ["wpanther","잉크 표범","잉크 서고","wi",1621,"wi","잉크 표범","nwi",{cr:0.13},{as:0.14},["살아 있는 잉크","표범 꼬리붓","검은 유리 눈"],["병 속에서도 꿈틀거리는 잉크.","한 번 휘두르면 획이 남는 붉은 꼬리털.","어둠 속에서도 이쪽을 보는 눈. 금서의 수호자에게 가는 문에 2개 바쳐요."]],
  ["wknight","모래시계 기사","멈춘 시계탑","wk",1651,"wk","시간의 기사","nwk",{hp:3800},{as:0.15},["시간의 모래","부러진 시곗바늘","금 톱니"],["떨어지지 않고 떠 있는 모래.","자정 오 분 전을 가리키던 바늘.","거꾸로도 도는 금빛 톱니. 금서의 수호자에게 가는 문에 2개 바쳐요."]],
].forEach(function (d, i) {
  var nm = d[1],
    zn = d[2];
  d = [d[0]].concat(d.slice(3));
  var L = d[2],
    f = (L - 341) / 660,
    lin = function (a, b) {
      return Math.round(a + (b - a) * f);
    },
    p = d[3],
    N = d[4],
    m1 = Math.round((L > 1001 ? 800 + (L - 1151) * 0.6 : 200 + (L - 341) * 0.6) / 10) * 10;
  ZI[d[0]] = {
    zn: d[1], r: 5, at: lin(120, 371), vi: DF_VI[d[0]], from: nm,
    w: {
      war: [p + "_sword", N + " 대검", zn + "에서 나온 대검."],
      arc: [p + "_bow", N + " 장궁", zn + "에서 나온 활."],
      hea: [p + "_rod", N + " 홀", zn + "에서 나온 홀."],
      ass: [p + "_dagger", N + " 단검", zn + "에서 나온 단검."],
      mag: [p + "_staff", N + " 지팡이", zn + "에서 나온 지팡이."],
    },
    a: [
      [p + "_head", N + " 투구", lin(23, 58), zn + "에서 나온 투구."],
      [p + "_body", N + " 갑옷", lin(38, 104), zn + "에서 나온 갑옷."],
      [p + "_feet", N + " 장화", lin(21, 56), zn + "에서 나온 장화."],
    ],
    set: [d[5], N + " 세트", d[6], d[7]],
    x: [
      [p + "_ring", N + " 반지", { ak: lin(46, 147), mr: lin(48, 114) }, zn + "에서 나온 반지."],
      [p + "_neck", N + " 목걸이", { hl: lin(74, 206), mr: lin(48, 114) }, zn + "에서 나온 목걸이."],
    ],
    m: [
      [p + "_m1", 0.45, d[8][0], 2, m1, d[9][0]],
      [p + "_m2", 0.12, d[8][1], 3, Math.round(m1 * 2.3), d[9][1]],
      [p + "_m3", 0.05, d[8][2], 4, m1 * 7, d[9][2]],
    ],
    ch: { w: 0.004, a: 0.02, x: 0.004 },
  };
});
/* 산 · 바다 보스 고유 장비 = 신화(6) (유저 그림 2026.12.20 items-z25-df-boss-src, tools/cut-df-items.py)
   수치: 천공 수호자(Lv.750 때 공격 275 → Lv.1250 465)를 레벨로 이음. 드랍 비율은 수호룡과 같음, 입장 재료 15%는 boss-df.js에서 더함 */
// prettier-ignore
Object.assign(ZI, {
 migiant:{zn:'mb',r:6,at:275,vi:39,from:'서리 거인왕',
  w:{war:['fz_sword','빙하 군주 대검','얼음 결정이 솟은 거대한 검.'],arc:['fz_bow','빙하 군주 장궁','서리가 낀 얼음 활.'],hea:['fz_rod','빙하 군주 홀','얼음 수정 구슬이 달린 홀.'],ass:['fz_dagger','빙하 군주 단검','고드름 모양 단검.'],mag:['fz_staff','빙하 군주 지팡이','눈보라가 감도는 지팡이.']},
  a:[['fz_head','빙하 군주 왕관',45,'얼음 뿔이 솟은 왕관.'],['fz_body','빙하 군주 갑옷',80,'푸른 얼음 판과 털을 덧댄 갑옷.'],['fz_feet','빙하 군주 장화',42,'털과 얼음으로 감싼 장화.']],
  set:['fzs','빙하 군주 세트',{hp:2500,ak:0.14},{dr:0.16,cr:0.1,as:0.1}],
  x:[['fz_ring','빙하 군주 반지',{ak:107,mr:90},'눈꽃 결정 반지.'],['fz_neck','빙하 군주 목걸이',{hl:156,mr:90},'얼음 심장 펜던트.']],
  m:[['fz_m1',1,'거인왕의 서리 조각',3,1500,'서리 거인왕의 몸에서 떨어진 얼음 조각. 산 장비 +10 강화에 써요.'],['fz_m2',0.15,'거인왕의 얼음 결정',4,4500,'거인왕의 어깨에 솟아 있던 얼음 결정.'],['fz_m3',0.02,'만년 빙하의 핵',5,15000,'녹지 않는 서리가 감도는 핵. 아주 드물어요.']], ch:{w:0.012,a:0.08,x:0.05}},
 okraken:{zn:'ob',r:6,at:370,vi:40,from:'크라켄',
  w:{war:['ab_sword','심연 지배자 대검','촉수가 감긴 검은 바다빛 검.'],arc:['ab_bow','심연 지배자 장궁','촉수 활대에 빛나는 시위를 건 활.'],hea:['ab_rod','심연 지배자 홀','심연의 구슬을 촉수가 감싼 홀.'],ass:['ab_dagger','심연 지배자 단검','크라켄 이빨로 만든 단검.'],mag:['ab_staff','심연 지배자 지팡이','크라켄의 눈이 박힌 지팡이.']},
  a:[['ab_head','심연 지배자 투구',58,'문어 머리 모양 투구.'],['ab_body','심연 지배자 갑옷',105,'빨판 무늬 비늘 갑옷.'],['ab_feet','심연 지배자 장화',55,'촉수가 감긴 장화.']],
  set:['abs','심연 지배자 세트',{hp:3000,ak:0.16},{dr:0.18,cr:0.11,as:0.11}],
  x:[['ab_ring','심연 지배자 반지',{ak:145,mr:115},'검은 진주 반지.'],['ab_neck','심연 지배자 목걸이',{hl:206,mr:115},'크라켄의 눈 펜던트.']],
  m:[['ab_m1',1,'크라켄 촉수',3,1800,'크라켄의 잘린 촉수. 바다 장비 +10 강화에 써요.'],['ab_m2',0.15,'크라켄 먹물 주머니',4,5400,'칠흑 같은 먹물이 든 주머니.'],['ab_m3',0.02,'심연의 핵',5,18000,'깊은 바다의 소용돌이가 갇힌 핵. 아주 드물어요.']], ch:{w:0.012,a:0.08,x:0.05}},
});
/* 거꾸로 된 숲 · 별빛 도서관 보스 고유 장비 = 신화(6) (유저 그림 2026.12.24). 천공 수호자(Lv.1250 465)에서 같은 기울기로 이음 */
// prettier-ignore
Object.assign(ZI, {
 ftree:{zn:'fb',r:6,at:560,vi:48,from:'세계수의 그림자',
  w:{war:['yt_sword','세계수 대검','하얀 뿌리가 심장을 감싼 대검.'],arc:['yt_bow','세계수 장궁','하얀 가지가 저절로 휜 활.'],hea:['yt_rod','세계수 홀',''],ass:['yt_dagger','세계수 단검','붉은 잎이 돋은 하얀 단검.'],mag:['yt_staff','세계수 지팡이','가지 끝에서 심장이 뛰는 지팡이.']},
  a:[['yt_head','세계수 뿔관',86,'하얀 가지가 뿔처럼 자란 관.'],['yt_body','세계수 갑옷',156,'가슴에 호박 심장이 박힌 갑옷.'],['yt_feet','세계수 장화',83,'붉은 잎이 돋은 하얀 장화.']],
  set:['nyt','세계수 세트',{hp:4000,ak:0.2},{dr:0.22,cr:0.13,as:0.13}],
  x:[['yt_ring','세계수 반지',{ak:222,mr:165},'심장을 가지가 감싼 반지.'],['yt_neck','세계수 목걸이',{hl:306,mr:165},'호박 심장 목걸이.']],
  m:[['yt_m1',1,'세계수의 호박석',4,2300,'세계수의 그림자가 흘린 호박. 거꾸로 된 숲 장비 +10 강화에 써요.'],['yt_m2',0.15,'하얀 세계수 가지',5,7000,'빛을 잃지 않는 하얀 가지.'],['yt_m3',0.02,'세계수의 눈물',5,24000,'세계수의 힘이 맺힌 한 방울. 아주 드물어요.']], ch:{w:0.012,a:0.08,x:0.05}},
 wbook:{zn:'wx',r:6,at:655,vi:49,from:'금서의 수호자',
  w:{war:['kb_sword','금서 수호자 대검','읽을 수 없는 글자가 새겨진 대검.'],arc:['kb_bow','금서 수호자 장궁','빛의 시위를 건 금빛 활.'],hea:['kb_rod','금서 수호자 홀',''],ass:['kb_dagger','금서 수호자 단검','봉인을 끊는 단검.'],mag:['kb_staff','금서 수호자 지팡이','작은 태양을 가둔 지팡이.']},
  a:[['kb_head','금서 수호자 투구',100,'금빛 날개가 달린 투구.'],['kb_body','금서 수호자 갑옷',182,'날개깃을 겹친 하얀 갑옷.'],['kb_feet','금서 수호자 장화',97,'날개가 달린 하얀 장화.']],
  set:['nkb','금서 수호자 세트',{hp:4500,ak:0.22},{dr:0.24,cr:0.14,as:0.14}],
  x:[['kb_ring','금서 수호자 반지',{ak:260,mr:190},'작은 태양이 도는 반지.'],['kb_neck','금서 수호자 목걸이',{hl:356,mr:190},'여덟 갈래 별 목걸이.']],
  m:[['kb_m1',1,'금서의 낱장',4,2600,'별 지도가 그려진 금서의 낱장. 별빛 도서관 장비 +10 강화에 써요.'],['kb_m2',0.15,'끊어진 봉인 사슬',5,8000,'수호자를 묶고 있던 사슬.'],['kb_m3',0.02,'금서의 눈',5,28000,'책 속에서 이쪽을 보고 있던 눈. 아주 드물어요.']], ch:{w:0.012,a:0.08,x:0.05}},
});
/* 세트 효과 이름 (setBon의 키) */
var SET_N = {
    hp: ["최대 체력", "", 1],
    sp: ["이동 속도", "%", 100],
    dr: ["받는 피해", "%", -100],
    ak: ["공격력", "%", 100],
    cr: ["치명타 확률", "%", 100],
    as: ["공격 속도", "%", 100],
    gd: ["골드 획득", "%", 100],
    bi: ["화상 면역", "", 0],
  },
  SETS = {},
  ZMAT = {};
function ziImg(k, f) {
  SPR[k] = "img/" + f + ".png";
  IMG[k] = lzIm(SPR[k]);
}
Object.keys(ZI).forEach(function (mob) {
  var z = ZI[mob],
    dr = [];
  z.m.forEach(function (m) {
    if (m[2]) {
      ITEMS[m[0]] = { n: m[2], t: "m", r: m[3], v: m[4], i: "ic_" + m[0], from: z.from, d: m[5] };
      ziImg("ic_" + m[0], "ic_" + m[0]);
    }
    dr.push([m[0], m[1]]);
  });
  ZMAT[z.zn] = [z.m[0][0], z.m[1][0]];
  Object.keys(z.w).forEach(function (cls) {
    var w = z.w[cls],
      it = ITEMS[w[0]] || (ITEMS[w[0]] = { t: "w", s: "wp_" + w[0], n: w[1], d: w[2] });
    if (w[1] && cls !== "hea") ziImg("wp_" + w[0], "wp_" + w[0]); /* 홀은 없어짐 (main.js HEA2MAG) */
    it.cls = cls;
    it.r = z.r;
    it.b = Math.round(z.at * WF[cls]);
    it.v = ZW_V[z.vi];
    it.zn = z.zn;
    it.from = z.from;
    dr.push([w[0], z.ch.w]);
  });
  var SL = ["head", "body", "feet"],
    pcs = [];
  z.a.forEach(function (a, i) {
    var it = ITEMS[a[0]] || (ITEMS[a[0]] = { t: "a", slot: SL[i], i: "ic_" + a[0], n: a[1], d: a[3] });
    if (a[1]) ziImg("ic_" + a[0], "ic_" + a[0]);
    it.r = z.r;
    it.df = a[2];
    it.v = ZA_V[z.vi];
    it.zn = z.zn;
    it.from = z.from;
    it.set = z.set[0];
    pcs.push(a[0]);
    dr.push([a[0], z.ch.a]);
  });
  SETS[z.set[0]] = { n: z.set[1], p: pcs, b2: z.set[2], b3: z.set[3] };
  z.x.forEach(function (x) {
    var it = ITEMS[x[0]];
    if (!it) {
      it = ITEMS[x[0]] = {
        t: "x",
        slot: /^ring|_ring$/.test(x[0])
          ? "ring"
          : "neck" /* 예전엔 ring으로 시작할 때만 반지라 ls_ring·dr_ring 등 용암 반지가 목걸이 칸에 들어감 */,
        i: "ic_" + x[0],
        n: x[1],
        d: x[3],
      };
      ziImg("ic_" + x[0], "ic_" + x[0]);
    }
    if (x[2]) {
      delete it.ak;
      delete it.hl;
      Object.keys(x[2]).forEach(function (k) {
        it[k] = x[2][k];
      });
      it.r = z.r;
      it.v = ZA_V[z.vi] + 60;
    }
    it.zn = z.zn;
    it.from = z.from;
    dr.push([x[0], z.ch.x]);
  });
  DROPS[mob] = dr;
});
/* 용암 드래곤 무기: 용염 각인 (때린 적에게 3초 동안 1초마다 그 피해의 15%, ybrnTick) */
Object.keys(ZI.ldr.w).forEach(function (c) {
  var it = ITEMS[ZI.ldr.w[c][0]];
  it.brn = 0.15;
  it.d += " [용염 각인] 때린 적이 3초 동안 1초마다 피해의 15%만큼 불타요.";
});
/* 지금 입은 세트 효과의 합: k = hp(최대 체력) · sp(이동 속도) · dr(받는 피해 감소) · ak(공격력) · cr(치명타) · as(공격 속도) · gd(골드) */
function setCnt(s) {
  return SETS[s].p.filter(function (id) {
    return P.eq.head === id || P.eq.body === id || P.eq.feet === id;
  }).length;
}
/* 세트 효과 배율 (유저 "세트 효과가 개사기" → 0.5배). 표(set:)의 숫자는 원래 값, 화염 면역(bi)은 그대로 */
var SET_MUL = 0.8; /* 세트 효과 배율: 0.5("세트 효과가 개사기") → 0.8(2026.12.17 유저 "방어구가 너무 약해짐") */
function setBon(k) {
  var t = 0;
  Object.keys(SETS).forEach(function (s) {
    var n = setCnt(s);
    if (n >= 2) t += SETS[s].b2[k] || 0;
    if (n >= 3) t += SETS[s].b3[k] || 0;
  });
  return k === "bi" ? t : t * SET_MUL;
}
function setBonTxt(b) {
  return Object.keys(b)
    .map(function (k) {
      var q = SET_N[k];
      if (k === "bi") return q[0];
      return q[0] + (q[2] < 0 ? " -" : " +") + Math.round(b[k] * SET_MUL * Math.abs(q[2])) + q[1];
    })
    .join(", ");
}
/* 아이템 설명에 붙는 세트 글: 이름 (입은 개수/3) + 2개·3개 효과 (켜진 것은 밝게) */
function setTxt(it) {
  var s = it.set && SETS[it.set];
  if (!s) return "";
  var n = setCnt(it.set);
  return (
    '<br><span class="setx">' +
    s.n +
    " (" +
    n +
    "/3)</span><br>" +
    '<span class="' +
    (n >= 2 ? "seton" : "setoff") +
    '">2개: ' +
    setBonTxt(s.b2) +
    "</span><br>" +
    '<span class="' +
    (n >= 3 ? "seton" : "setoff") +
    '">3개: ' +
    setBonTxt(s.b3) +
    "</span>"
  );
}
function mkShop(id, pr, g) {
  var it = ITEMS[id];
  if (g <= 3) {
    it.pr = pr;
    it.v = Math.round(pr * 0.4);
  } else it.v = SV[g];
}
["war", "arc", "hea", "ass", "mag"].forEach(function (k) {
  for (var g = 1; g <= 5; g++) {
    var id = "w_" + k + g;
    ITEMS[id] = {
      n: WN[k][g - 1],
      t: "w",
      r: g,
      b: Math.round(BA[g] * WF[k]),
      s: id,
      ws: k === "ass" ? 0.75 : 1,
      cls: k,
      from: "몬스터 드랍" + (g <= 3 ? " · 상점" : ""),
      d: clsName(k) + "용 무기예요. 대장간에서 강화할 수 있어요.",
    };
    mkShop(id, PV[g], g);
    GEN[g].push(id);
  }
});
var DF = { head: 1, body: 1.5, feet: 0.8 },
  DP = { head: 0.7, body: 1.2, feet: 0.6 };
["head", "body", "feet"].forEach(function (sl) {
  for (var g = 1; g <= 5; g++) {
    var id = "a_" + sl + g;
    ITEMS[id] = {
      n: AN[sl][g - 1],
      t: "a",
      slot: sl,
      r: g,
      df: Math.max(1, Math.round(BD[g] * DF[sl])),
      i: "i_" + sl + g,
      from: "몬스터 드랍" + (g <= 3 ? " · 상점" : ""),
      d: "튼튼한 " + SLOTN[sl] + " 방어구.",
    };
    mkShop(id, Math.round(PV[g] * DP[sl]), g);
    GEN[g].push(id);
  }
});
["ring", "neck"].forEach(function (sl) {
  for (var g = 1; g <= 5; g++) {
    var id = "x_" + sl + g;
    ITEMS[id] = {
      n: AN[sl][g - 1],
      t: "x",
      slot: sl,
      r: g,
      mr: MR[g],
      i: "i_" + sl + g,
      from: "몬스터 드랍" + (g <= 3 ? " · 상점" : ""),
      d: "마법이 깃든 " + SLOTN[sl] + ".",
    };
    if (sl === "ring") ITEMS[id].ak = AK[g];
    else ITEMS[id].hl = HL[g];
    mkShop(id, Math.round(PV[g] * 1.5), g);
    GEN[g].push(id);
  }
});
/* 물약 값 ×3 (유저 2026.12.18 "포션 가격 3배"): 아래 표 숫자는 예전 값, 파는 값(40%)도 같이 오름 */
var POT_PRICE_MUL = 3;
[
  [
    "hp",
    "체력 물약",
    [0.15, 0.25, 0.4],
    [20, 70, 200],
    "체력을 최대 체력의 %s% 회복해요. (다시 마시려면 10초)",
  ],
  [
    "at",
    "공격력 물약",
    [0.08, 0.15, 0.25],
    [80, 200, 450],
    "1분 동안 공격력 +%s%. (효과 중엔 다시 못 마셔요)",
  ],
  [
    "sp",
    "공격 속도 물약",
    [0.08, 0.15, 0.25],
    [80, 200, 450],
    "1분 동안 공격 속도 +%s%. (효과 중엔 다시 못 마셔요)",
  ],
  [
    "mp",
    "마나 물약",
    [0.2, 0.35, 0.6],
    [30, 100, 260],
    "마나를 최대 마나의 %s% 회복해요. (다시 마시려면 10초)",
  ],
  [
    "mv",
    "이동 속도 물약",
    [0.1, 0.2, 0.3],
    [80, 200, 450],
    "1분 동안 이동 속도 +%s%. (효과 중엔 다시 못 마셔요)",
  ],
].forEach(function (p) {
  ["소형", "중형", "대형"].forEach(function (z, i) {
    var id = "p_" + p[0] + (i + 1);
    ITEMS[id] = {
      n: z + " " + p[1],
      t: "p",
      k: p[0],
      val: p[2][i],
      r: i + 1,
      i: id,
      from: "상점",
      d: p[4].replace("%s", Math.round(p[2][i] * 100)),
    };
    mkShop(id, p[3][i] * POT_PRICE_MUL, 1);
  });
});
var ZG = {
    lslime: [4, 5],
    lhound: [4, 5],
    lbeast: [4, 5],
    lgolem: [4, 5],
    lgarg: [4, 5],
    lreaper: [4, 5],
    slime: [1, 2],
    bslime: [2, 3],
    rslime: [3, 4],
    goblin: [3, 4],
    gknife: [4, 5],
    orc: [4, 5],
    skel: [4, 5],
    archer: [4, 5],
    sgiant: [4, 5],
    golem1: [4, 5],
    golem2: [4, 5],
    golem3: [4, 5],
  },
  GCH = [0, 0.025, 0.018, 0.011, 0.006, 0.002];
var parr = [],
  sfx = [],
  nearSmith = false,
  nearJob = false,
  nearInn = false,
  smMsg = "";
/* 돈 글자: 1234567 → 1,234,567 */
function won(n) {
  return String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g, ",");
}
function sellOK() {
  return nearShop || nearInn;
}
function loadInv(sv) {
  /* 예전 홀(힐러 무기) → 같은 곳 지팡이 (가방·장착·강화 단계 모두) */
  var hm = function (id) {
    return HEA2MAG[id] || id;
  };
  var inv0 = sv.inv && typeof sv.inv === "object" ? sv.inv : {};
  ["enb", "inv", "enh", "smp"].forEach(function (k) {
    var src = sv[k];
    if (!src || typeof src !== "object") return;
    var dst = {};
    Object.keys(src).forEach(function (id) {
      var t = hm(id);
      if (k === "inv") dst[t] = (dst[t] | 0) + (src[id] | 0);
      else if (k === "enb") {
        /* 칸 단계는 앞에서부터라, 합치기 전에 그 장비 개수만큼 0으로 채움 */
        var a = Array.isArray(src[id]) ? src[id].slice(0, inv0[id] | 0) : [];
        while (a.length < (inv0[id] | 0)) a.push(0);
        dst[t] = (dst[t] || []).concat(a);
      } else dst[t] = Math.max(dst[t] | 0, src[id] | 0);
    });
    sv[k] = dst;
  });
  if (sv.eqW) sv.eqW = hm(sv.eqW);
  var o = {};
  if (sv.inv && typeof sv.inv === "object")
    Object.keys(sv.inv).forEach(function (k) {
      var n = sv.inv[k] | 0;
      if (ITEMS[k] && n > 0) o[k] = Math.min(n, 9999);
    });
  P.inv = o;
  var e = { head: null, body: null, feet: null, ring: null, neck: null };
  if (sv.eq)
    Object.keys(sv.eq).forEach(function (sl) {
      var id = sv.eq[sl];
      if (!id || !ITEMS[id]) return;
      var it = ITEMS[id];
      if (e.hasOwnProperty(sl) && (it.t === "a" || it.t === "x") && it.slot === sl) e[sl] = id;
      else if ((it.t === "a" || it.t === "x") && e.hasOwnProperty(it.slot) && !e[it.slot] && !sv.eq[it.slot])
        e[it.slot] = id; /* 다른 칸에 잘못 끼워져 있던 것(용암 반지 → 목걸이 칸)은 맞는 칸으로 */
      else addItem(id, 1);
    });
  P.eq = e;
  P.eqW = sv.eqW && ITEMS[sv.eqW] && ITEMS[sv.eqW].t === "w" ? sv.eqW : null;
  P.enh = sv.enh && typeof sv.enh === "object" ? sv.enh : {};
  P.lkb = {};
  P.lk = {};
  if (sv.lkb && typeof sv.lkb === "object")
    Object.keys(sv.lkb).forEach(function (id) {
      var a = sv.lkb[id];
      if (!Array.isArray(a) || !P.inv[id] || !invOne(ITEMS[id])) return;
      a = a.slice(0, P.inv[id]).map(function (v) {
        return v ? 1 : 0;
      });
      if (a.some(Boolean)) P.lkb[id] = a;
    });
  if (sv.lk && typeof sv.lk === "object")
    eqIds()
      .concat(P.eqW || [])
      .forEach(function (id) {
        if (sv.lk[id]) P.lk[id] = 1;
      });
  P.enb = {};
  if (sv.enb && typeof sv.enb === "object")
    Object.keys(sv.enb).forEach(function (id) {
      var a = sv.enb[id];
      if (!Array.isArray(a) || !P.inv[id]) return;
      a = a.slice(0, P.inv[id]).map(function (v) {
        return Math.max(0, Math.min(10, v | 0));
      });
      if (a.some(Boolean)) P.enb[id] = a;
    });
  /* P.enh = 장착 중인 그 한 개의 강화 단계. 장착 안 한 id의 강화(예전 기록: 같은 장비 전부가 같이 강화됨)는 가방 한 개로 옮김 */
  Object.keys(P.enh).forEach(function (id) {
    var on = P.eqW === id || eqIds().indexOf(id) >= 0;
    if (on && P.enh[id] > 0) return;
    if (!on && P.enh[id] > 0 && P.inv[id]) enbPut(id, P.enh[id] | 0);
    delete P.enh[id];
  });
  P.smp = sv.smp && typeof sv.smp === "object" ? sv.smp : {};
  P.job = JOBS[sv.job] ? sv.job : "";
  wpnFix();
  if (sv.wp > 0 && !sv.mig) addItem("w_war" + [0, 1, 1, 2, 3][Math.min(sv.wp | 0, 4)], 1);
}
/* 가방 속 같은 장비 여러 개의 강화 단계: P.enb[id] = [k번째 칸 단계, ...] (뒤쪽 빈 칸은 +0). 장착 중인 것은 P.enh[id]
   (유저 제보 "무기 하나 올리면 그 종류 전체가 강화됨": 예전엔 강화가 id마다 하나라 같은 장비 전부가 같이 올라갔다) */
function enbLv(id, k) {
  return (P.enb[id] || [])[k | 0] | 0 || 0;
}
function enbTake(id, k) {
  var a = P.lkb && P.lkb[id];
  if (a) {
    a.splice(k, 1); /* 잠금도 같은 칸 번호라 같이 당김 */
    if (!a.some(Boolean)) delete P.lkb[id];
  }
  a = P.enb[id];
  if (!a || k >= a.length) return 0;
  var v = a.splice(k, 1)[0] | 0;
  if (!a.some(Boolean)) delete P.enb[id];
  return v;
}
/* 방금 addItem으로 늘린 한 개의 단계(l)와 잠금(lk). 강화된 것은 맨 앞 칸, +0은 맨 뒤 칸 */
function enbPut(id, l, lk) {
  if (l > 0) (P.enb[id] = P.enb[id] || []).unshift(l);
  var a = P.lkb && P.lkb[id];
  if (!lk && !a) return;
  if (!a) a = (P.lkb = P.lkb || {})[id] = [];
  if (l > 0) a.unshift(lk ? 1 : 0);
  else if (lk) {
    while (a.length < (P.inv[id] | 0) - 1) a.push(0);
    a[(P.inv[id] | 0) - 1] = 1;
  }
}
/* 장비 잠금 (유저 2026.12.24 편의 기능): 잠근 장비는 안 팔리고 성화 제단에도 안 쓰임.
   가방 = P.lkb[id][칸번호] (강화 단계 P.enb와 같은 칸 번호) · 장착 중 = P.lk[id] */
function lockOn(id, k) {
  return !!((P.lkb && P.lkb[id]) || [])[k | 0];
}
function lockSet(id, k, on) {
  var a = (P.lkb = P.lkb || {})[id] || (P.lkb[id] = []);
  while (a.length < k) a.push(0);
  a[k] = on ? 1 : 0;
  if (!a.some(Boolean)) delete P.lkb[id];
}
/* 안 잠긴 개수 / 안 잠긴 것 하나 쓰기 (강화가 낮은 것부터) */
function lockFree(id) {
  var n = P.inv[id] | 0,
    c = 0;
  for (var k = 0; k < n; k++) if (!lockOn(id, k)) c++;
  return c;
}
function lockUse(id) {
  var b = -1;
  for (var k = (P.inv[id] | 0) - 1; k >= 0; k--)
    if (!lockOn(id, k) && (b < 0 || enbLv(id, k) < enbLv(id, b))) b = k;
  if (b < 0) return;
  enbTake(id, b);
  P.inv[id]--;
  if (P.inv[id] <= 0) delete P.inv[id];
}
function addItem(id, n) {
  id = HEA2MAG[id] || id;
  P.inv[id] = (P.inv[id] | 0) + n;
  var it = ITEMS[id];
  if (it && it.t === "p" && P.peq && (!P.peq[it.k] || !P.inv[P.peq[it.k]])) P.peq[it.k] = id;
}
/* 강화된 수치: id 아이템의 f 능력치를 l강 기준으로 (l 생략 = 지금 강화 단계)
   무기 공격 b: ×(1+0.12강) + 강 · 방어 df: ×(1+0.1강) + 강/2 · 장신구 %(ak·hl·mr): ×(1+0.08강) + 강/2 */
function enhStat(id, f, l) {
  var it = ITEMS[id],
    v = it && it[f];
  if (!v) return 0;
  if (l === undefined) l = P.enh[id] | 0;
  /* 신화(6등급)는 강화 계수를 2배쯤 (유저 2026.12.20 "얻고 강화하기 빡센데 다음 지역 템이 더 셈"):
     무기 ×(1+0.25강)+2강 · 방어 ×(1+0.2강)+강 · 장신구 ×(1+0.16강)+강 → +10이면 다음 지역 전설 +10보다 셈 */
  if (it.r === 6) {
    if (f === "b") return Math.round(v * (1 + 0.25 * l)) + 2 * l;
    if (f === "df") return Math.round(v * (1 + 0.2 * l)) + l;
    return Math.round(v * (1 + 0.16 * l)) + l;
  }
  if (f === "b") return Math.round(v * (1 + 0.12 * l)) + l;
  if (f === "df") return Math.round(v * (1 + 0.1 * l)) + Math.floor(l / 2);
  return Math.round(v * (1 + 0.08 * l)) + Math.floor(l / 2);
}
function eqIds() {
  return Object.keys(P.eq)
    .map(function (k) {
      return P.eq[k];
    })
    .filter(function (id) {
      return id && ITEMS[id];
    });
}
function accSum(f) {
  var t = 0;
  eqIds().forEach(function (id) {
    t += enhStat(id, f);
  });
  return t / 100;
}
function wAtk(id) {
  return ITEMS[id] ? enhStat(id, "b") : 0;
}
function lvAtk() {
  // 1~100렙: 4렙마다 +1, 그 뒤: 8렙마다 +1  (100렙 +25, 500렙 +75, 1000렙 +137)
  return P.lv <= 100 ? Math.floor(P.lv / 4) : 25 + Math.floor((P.lv - 100) / 8);
}
function atkB() {
  return P.eqW ? Math.round(wAtk(P.eqW) * heaWMul()) : 0;
}
function defTot() {
  var t = 0;
  eqIds().forEach(function (id) {
    t += enhStat(id, "df");
  });
  return t;
}
function curW() {
  return P.eqW ? ITEMS[P.eqW] : { n: "맨손", s: "", c: "#fff" };
}
function atkMul() {
  return (
    (1 + accSum("ak") + setBon("ak")) * (P.buf.at ? P.buf.at.m : 1) * (P.bz > 0 ? 1.3 : 1)
  ); /* 광분화 (job2.js) */
}
function healMul() {
  return 1 + accSum("hl");
}
/* 드랍 굴리기. job = 무기를 맞춰 줄 직업(없으면 = 전직 전이라 아무 무기나 그대로)
   보스는 5번 굴린다(피해를 준 사람마다 각자). 아이템은 바닥에 떨어지고 위를 지나가면 줍는다 (party-loot.js) */
function rollDrops(m, job) {
  if (m.type === "skmin" || m.type === "gbmin" || LDM[m.type] || MT[m.type].z === "dg") return;
  var rolls = MT[m.type].boss ? 5 : 1,
    c = { n: 0, job: job || null };
  for (var i = 0; i < rolls; i++) rollDropsOnce(m, c);
}
/* 무기 드랍을 직업에 맞게: 다른 직업 전용 무기면 같은 등급의 그 직업 무기로 바꾼다.
   그 몬스터가 원래 떨어뜨리는 그 직업 무기가 있으면 그걸, 없으면 일반 무기(w_직업등급). 전용이 아닌 무기는 그대로 */
function fitWeapon(id, job, type) {
  id = HEA2MAG[id] || id;
  job = wJob(job);
  var it = ITEMS[id];
  if (!job || !it || it.t !== "w" || !it.cls || it.cls === job) return id;
  var own = (DROPS[type] || []).filter(function (d) {
    var w = ITEMS[d[0]];
    return w && w.t === "w" && w.cls === job && w.r === it.r;
  });
  if (own.length) return own[0][0];
  return ITEMS["w_" + job + it.r] ? "w_" + job + it.r : id;
}
/* 아이템 주인(피해 1등, lootTop)의 직업. 전직 전이면 "" */
function lootJob(m) {
  var id = lootTop(m);
  if (id === MY_ID) return P.job || "";
  var o = others[id] || NET.players[id];
  return (o && (o.job || o.j)) || "";
}
/* 보스 전설 장비 확률 (한 번 굴릴 때. 혼자 잡으면 5번 굴림). 레벨이 낮을수록 낮게:
   킹 슬라임·고블린 족장 0.6% · 해골 왕 1.5% · 골렘 10% (보스 레벨 패치로 지금은 Lv.60·120·180·240, 확률은 그대로) · 용암 드래곤(Lv.400) 20% (골렘·드래곤은 예전 값 그대로) */
var BOSS_LEG = {
  sking: 0.006,
  gbk: 0.006,
  lich: 0.015,
  boss: 0.1,
  ldr: 0,
}; /* 드래곤은 고유 신화 장비가 생겨서 무작위 전설은 없앰 */
function bossLegCh(type) {
  if (BOSS_LEG[type] != null) return BOSS_LEG[type];
  var lv = (MT[type] && MT[type].lv) || 1; /* 표에 없는 새 보스: 레벨로 계산 */
  return Math.max(0.003, Math.min(0.2, 0.006 * Math.pow(lv / 20, 3)));
}
function rollDropsOnce(m, cnt) {
  var list = (DROPS[m.type] || []).slice(),
    gr = ZG[m.type] || [1, 2];
  if (m.type === "boss") {
    [4].forEach(function (g) {
      if (Math.random() < 0.4) {
        var pl = GEN[g];
        list.push([pl[Math.floor(Math.random() * pl.length)], 1]);
      }
    });
    gr = [9, 9];
  } else if (m.type === "lich") {
    [3, 4].forEach(function (g) {
      if (Math.random() < (g === 3 ? 0.4 : 0.08)) {
        var pl = GEN[g];
        list.push([pl[Math.floor(Math.random() * pl.length)], 1]);
      }
    });
    gr = [9, 9];
  } else if (m.type === "ldr" || m.type === "sdr" || BOSS_EXT[m.type]) {
    [4].forEach(function (g) {
      if (Math.random() < 0.6) {
        var pl = GEN[g];
        list.push([pl[Math.floor(Math.random() * pl.length)], 1]);
      }
    });
    gr = [9, 9];
  } else if (m.type === "gbk") {
    [2, 3].forEach(function (g) {
      if (Math.random() < (g === 2 ? 0.5 : 0.25)) {
        var pl = GEN[g];
        list.push([pl[Math.floor(Math.random() * pl.length)], 1]);
      }
    });
    gr = [9, 9];
  } else if (m.type === "sking") {
    [2, 3].forEach(function (g) {
      if (Math.random() < (g === 2 ? 0.6 : 0.2)) {
        var pl = GEN[g];
        list.push([pl[Math.floor(Math.random() * pl.length)], 1]);
      }
    });
    gr = [9, 9];
  }
  /* 모든 보스: 무작위 전설(5등급) 장비. 낮은 레벨 보스일수록 확률이 낮다 (BOSS_LEG, 한 번 굴릴 때) */
  if (MT[m.type].boss && Math.random() < bossLegCh(m.type)) {
    var lp = GEN[5];
    if (lp.length) list.push([lp[Math.floor(Math.random() * lp.length)], 1]);
  }
  for (var g = gr[0]; g <= gr[1]; g++)
    if (Math.random() < GCH[g]) {
      var pl = GEN[g];
      list.push([pl[Math.floor(Math.random() * pl.length)], 1]);
    }
  list.forEach(function (d) {
    if (Math.random() < d[1]) dropLoot(m, fitWeapon(d[0], cnt.job, m.type), cnt.n++);
  });
}
/* 전직 전(초보자)은 모든 무기를 쓸 수 있다. 전직하면 그 직업 무기만 */
/* 개발자 모드: 보스 체력을 비율로 맞춤 (보스 체력은 피해 합계로 계산되니 내 피해로 채운다) */
function devBossHp(m, frac) {
  if (!m.dmgBy) m.dmgBy = {};
  var other = 0;
  for (var k in m.dmgBy) if (k !== MY_ID) other += m.dmgBy[k];
  m.dmgBy[MY_ID] = Math.max(m.dmgBy[MY_ID] || 0, m.max * (1 - frac) - other);
  bossRecalc(m);
}
/* 홀 없앰 (유저 2026.12.20 "홀이랑 지팡이 나누는 거 개힘듦, 홀 없애고 지팡이를 힐러·마법사 둘 다"):
   힐러 무기(cls hea)는 main.js가 같은 몬스터·같은 등급 마법사 지팡이로 바꿔 지움(HEA2MAG). 힐러가 쓰는 무기 종류 = 마법사 지팡이 */
var HEA2MAG = {};
function wJob(j) {
  return j === "hea"
    ? "mag"
    : j === "grd"
      ? "war"
      : j; /* 네크로맨서는 전용 낫만 (necro.js), 수호기사는 검사 무기 */
}
function clsName(c) {
  return c === "mag" ? "마법사·힐러" : c === "war" ? "검사·수호기사" : JOBS[c] ? JOBS[c].n : "";
}
/* 힐러가 지팡이를 들면 공격력 = 지팡이 × 힐러 계수/마법사 계수 (예전 홀 공격력과 같게, 0.7/0.85) */
function heaWMul() {
  return P.job === "hea" ? WF.hea / WF.mag : 1;
}
function canUse(it) {
  return it.t !== "w" || !it.cls || !P.job || it.cls === P.job || it.cls === wJob(P.job);
}
ITEMS.club_jelly.cls = "war";
ITEMS.sword_bone.cls = "war";
ITEMS.dagger_goblin.cls = "ass";
ITEMS.blade_spirit.cls = "ass";
/* 지금 직업이 못 쓰는 무기는 가방으로 (강화 단계도 같이) */
function wpnFix() {
  var id = P.eqW;
  if (!id || canUse(ITEMS[id])) return;
  addItem(id, 1);
  enbPut(id, P.enh[id] | 0, P.lk[id]);
  delete P.enh[id];
  delete P.lk[id];
  P.eqW = null;
}
function equip(id, k) {
  var it = ITEMS[id];
  if (!it || !P.inv[id]) return;
  if (k === undefined || k >= P.inv[id]) k = P.inv[id] - 1; /* 칸을 안 정하면 맨 뒤(강화 안 된 것) */
  if (!canUse(it)) {
    fx.push({ x: P.x, y: P.y - 30, t: 1.3, s: clsName(it.cls) + " 전용 무기예요", c: "#ff8a7a" });
    return;
  }
  if (it.t !== "w" && it.t !== "a" && it.t !== "x") return;
  var lk = lockOn(id, k),
    lv = enbTake(id, k),
    old = it.t === "w" ? P.eqW : P.eq[it.slot];
  P.inv[id]--;
  if (P.inv[id] <= 0) delete P.inv[id];
  if (old) {
    addItem(old, 1);
    enbPut(old, P.enh[old] | 0, P.lk[old]);
    delete P.enh[old];
    delete P.lk[old];
  }
  if (it.t === "w") P.eqW = id;
  else P.eq[it.slot] = id;
  if (lv) P.enh[id] = lv;
  if (lk) P.lk[id] = 1;
  recalc();
}
function unequip(k) {
  var id = k === "w" ? P.eqW : P.eq[k];
  if (id) {
    addItem(id, 1);
    enbPut(id, P.enh[id] | 0, P.lk[id]);
    delete P.enh[id];
    delete P.lk[id];
    if (k === "w") P.eqW = null;
    else P.eq[k] = null;
  }
  recalc();
}
/* n개 팔기 (장비는 늘 k번 칸 하나) */
function sellItem(id, n, k) {
  n = invOne(ITEMS[id]) ? 1 : Math.min(n, P.inv[id]);
  var g = ITEMS[id].v * n;
  P.gold += g;
  if (invOne(ITEMS[id])) enbTake(id, k | 0);
  P.inv[id] -= n;
  if (P.inv[id] <= 0) {
    delete P.inv[id];
    delete P.enb[id];
    delete P.lkb[id];
  }
  fx.push({ x: P.x, y: P.y - 30, t: 1.2, s: "+" + g + " G", c: "#ffd84d" });
}
var QD = {
  a: { list: QUESTS, mon: ["slime"], lbl: "초원의 슬라임", title: "촌장 퀘스트" },
  sb: { list: QSB, mon: ["bslime"], lbl: "푸른 초원의 파랑 슬라임", title: "순찰대원 퀘스트" },
  sr: { list: QSR, mon: ["rslime"], lbl: "노을 초원의 빨강 슬라임", title: "순찰대장 퀘스트" },
  b: { list: QB, mon: ["goblin"], lbl: "숲의 고블린", title: "토벌대장 퀘스트" },
  gk: { list: QGK, mon: ["gknife"], lbl: "숲의 칼 고블린", title: "정찰병 퀘스트" },
  go: { list: QGO, mon: ["orc"], lbl: "숲의 오크", title: "전쟁 대장 퀘스트" },
  c: { list: QC, mon: ["skel"], lbl: "던전의 스켈레톤 병사", title: "묘지기 퀘스트" },
  sa: { list: QSA, mon: ["archer"], lbl: "던전의 스켈레톤 궁수", title: "사냥꾼 퀘스트" },
  sg: { list: QSG, mon: ["sgiant"], lbl: "던전의 거대 스켈레톤", title: "퇴마사 퀘스트" },
  d: { list: QE, mon: ["golem1"], lbl: "유적의 이끼 골렘", title: "유적 관리인 퀘스트" },
  ga: { list: QGA, mon: ["golem2"], lbl: "유적의 흑요석 골렘", title: "룬 학자 퀘스트" },
  gn: { list: QGN, mon: ["golem3"], lbl: "유적의 푸른 균열 골렘", title: "광부 퀘스트" },
};
/* 저장 칸: 예전 네 곳은 qi/qk·bi/bk·ci/ck·di/dk, 새 곳은 <키>i/<키>k */
var QPK = { a: ["qi", "qk"], b: ["bi", "bk"], c: ["ci", "ck"], d: ["di", "dk"] };
Object.keys(QD).forEach(function (k) {
  if (!QPK[k]) QPK[k] = [k + "i", k + "k"];
  P[QPK[k][0]] = P[QPK[k][0]] | 0;
  P[QPK[k][1]] = P[QPK[k][1]] | 0;
});
var NPCS = [
  { k: "a", x: NA.x + 150, y: NA.y + 310, pre: "gorman", name: "촌장 고르만", lbl: "촌장과 대화 (F)" },
  {
    k: "sb",
    x: SLB.x + 150,
    y: SLB.y + 310,
    pre: "gorman",
    name: "순찰대원 하린",
    lbl: "순찰대원 하린과 대화 (F)",
    tint: "hue-rotate(190deg)",
  },
  {
    k: "sr",
    x: SLR.x + 150,
    y: SLR.y + 310,
    pre: "gorman",
    name: "순찰대장 도윤",
    lbl: "순찰대장 도윤과 대화 (F)",
    tint: "hue-rotate(-35deg) saturate(1.3)",
  },
  {
    k: "b",
    x: NB.x + 188,
    y: NB.y + 310,
    pre: "brak",
    name: "토벌대장 브락",
    lbl: "토벌대장 브락과 대화 (F)",
  },
  {
    k: "gk",
    x: GKB.x + 188,
    y: GKB.y + 310,
    pre: "brak",
    name: "정찰병 카일",
    lbl: "정찰병 카일과 대화 (F)",
    tint: "hue-rotate(240deg)",
  },
  {
    k: "go",
    x: GOB.x + 188,
    y: GOB.y + 310,
    pre: "brak",
    name: "전쟁 대장 그롬",
    lbl: "전쟁 대장 그롬과 대화 (F)",
    tint: "hue-rotate(-30deg) saturate(1.4)",
  },
  { k: "c", x: NC.x + 188, y: NC.y + 310, pre: "ethan", name: "묘지기 에단", lbl: "묘지기 에단과 대화 (F)" },
  {
    k: "sa",
    x: SKA.x + 188,
    y: SKA.y + 310,
    pre: "ethan",
    name: "사냥꾼 리안",
    lbl: "사냥꾼 리안과 대화 (F)",
    tint: "hue-rotate(70deg)",
  },
  {
    k: "sg",
    x: SKG.x + 188,
    y: SKG.y + 310,
    pre: "ethan",
    name: "퇴마사 세라",
    lbl: "퇴마사 세라와 대화 (F)",
    tint: "hue-rotate(160deg) saturate(1.2)",
  },
  {
    k: "d",
    x: GLD.x + 184,
    y: GLD.y + 310,
    pre: "ethan",
    name: "유적 관리인 로웬",
    lbl: "유적 관리인 로웬과 대화 (F)",
    tint: "hue-rotate(150deg) saturate(.8)",
  },
  {
    k: "ga",
    x: GLA.x + 184,
    y: GLA.y + 310,
    pre: "ethan",
    name: "룬 학자 미라",
    lbl: "룬 학자 미라와 대화 (F)",
    tint: "hue-rotate(250deg) saturate(1.2)",
  },
  {
    k: "gn",
    x: GLN.x + 184,
    y: GLN.y + 310,
    pre: "brak",
    name: "광부 두란",
    lbl: "광부 두란과 대화 (F)",
    tint: "hue-rotate(180deg) saturate(.9)",
  },
];
function qNpcName(k) {
  var n = NPCS.filter(function (q) {
    return q.k === k;
  })[0];
  return n ? n.name : "";
}
var qctx = "a",
  npcLbl = "";
function qIdx(k) {
  return P[QPK[k][0]] | 0;
}
function qKills(k) {
  return P[QPK[k][1]] | 0;
}
function questKill(type) {
  /* 맡은 퀘스트 하나만 셈 (P.qon, quest-talk.js) */
  var d = QD[P.qon],
    p = QPK[P.qon];
  if (!d || d.mon.indexOf(type) < 0) return;
  if (P[p[1]] < d.list[P[p[0]]].n) P[p[1]]++;
}
function inCampXY(x, y) {
  for (var k in CAMPS) {
    var c = CAMPS[k];
    if (x >= c.x && x <= c.x + c.w + 10 && y >= c.y && y <= c.y + c.h) return true;
  }
  return false;
}
/* 새 차원 사냥터 q의 처치 퀘스트 (10 · 25 · 40 · 30마리 반복, 보상 = 처치 수 × 경험치 0.5 · 골드 0.8)와 의뢰인.
   m 몬스터, a [퀘스트 이름 넷, 의뢰인 이름, 모습, 색, 창 제목], lbl 퀘스트 창에 나올 지역 이름, open 열린 지역인가 (lava-mobs · sky-mobs · dim-fields) */
function dimQuest(q, m, a, lbl, open, x, y) {
  QD[q.k] = {
    list: [10, 25, 40, 30].map(function (n, i) {
      return { t: a[0][i], n: n, g: Math.round(n * m.g * 0.8), x: Math.round(n * m.xp * 0.5) };
    }),
    mon: [q.mt],
    lbl: lbl,
    title: a[4],
    off: open ? 0 : 1,
  };
  QPK[q.k] = [q.k + "i", q.k + "k"];
  P[q.k + "i"] = P[q.k + "k"] = 0;
  NPCS.push({
    k: q.k,
    x: x,
    y: y,
    pre: a[2],
    name: a[1],
    lbl: josa(a[1], "과", "와") + " 대화 (F)",
    tint: a[3],
  });
  QL_LV[q.k] = q.lv;
  QL_ZN[q.k] = q.n;
  NT_ZN[q.k] = q.n + " (Lv." + q.lv + "~" + q.to + ")";
}
/* 걸을 곳 지도: 8칸마다 1비트 (산 · 바다 등 dim-fields, 하늘섬 sky-mobs, 입구 방 df-hub, 보스 경기장 boss-df가 같이 씀).
   b 비트, w × h칸, o 왼쪽 위 */
function bitCell(b, w, h, o, x, y) {
  var cx = Math.floor((x - o.x) / 8),
    cy = Math.floor((y - o.y) / 8);
  if (cx < 0 || cy < 0 || cx >= w || cy >= h) return false;
  var i = cy * w + cx;
  return (b[i >> 3] >> (i & 7)) & 1;
}
/* 걸을 곳 밖인가: 발 가운데 + 좌우 · 위아래 몸 끝 */
function bitWall(b, w, h, o, x, y, r) {
  var rx = r * 0.7,
    ry = r * 0.4;
  return (
    !bitCell(b, w, h, o, x, y) ||
    !bitCell(b, w, h, o, x - rx, y) ||
    !bitCell(b, w, h, o, x + rx, y) ||
    !bitCell(b, w, h, o, x, y - ry) ||
    !bitCell(b, w, h, o, x, y + ry)
  );
}
/* 몬스터가 못 들어가는 야영지. 길 재기에서 수만 번 부르므로 512px 칸마다 둘레의 야영지만 봄 (켤 때 다 정해지고 안 바뀜) */
var mexC = null;
function inMex(x, y, r) {
  if (!mexC) {
    if (!started) return inMexL(Object.values(CAMPS), x, y, r);
    mexC = new Map();
  }
  var i = Math.floor(x / 512),
    j = Math.floor(y / 512),
    k = i * 4096 + j,
    L = mexC.get(k);
  if (!L) {
    L = Object.values(CAMPS).filter(function (c) {
      return (
        c.x < i * 512 + 640 &&
        c.x + c.w + 30 > i * 512 - 128 &&
        c.y < j * 512 + 640 &&
        c.y + c.h > j * 512 - 128
      );
    });
    mexC.set(k, L);
  }
  return inMexL(L, x, y, r);
}
function inMexL(L, x, y, r) {
  for (var i = 0; i < L.length; i++) {
    var c = L[i];
    if (x + r > c.x && x - r < c.x + c.w + 30 && y + r > c.y && y - r < c.y + c.h) return true;
  }
  return false;
}
function mobBlocked(x, y, r) {
  return (
    blocked(x, y, r) || inMex(x, y, r) || (y < 900 && x + r > 4560 && x - r < 4990)
  ); /* 골렘 보스방 통로 (아래쪽 빨강 초원은 상관없음) */
}
function campTint(px, py, h) {
  var cx = px + 16,
    cy = py + 16;
  for (var k in CAMPS) {
    var c = CAMPS[k];
    if (cx > c.x && cx < c.x + c.w && cy > c.y && cy < c.y + c.h) {
      g.fillStyle =
        k === "a" || k === "sb" || k === "sr" || k === "na"
          ? "rgba(214,226,140," + (0.16 + ((h >>> 5) % 4) * 0.03) + ")"
          : k === "b" || k === "gk" || k === "go" || k === "nb"
            ? "rgba(122,84,44," + (0.26 + ((h >>> 5) % 4) * 0.05) + ")"
            : k === "d" || k === "nd" || k === "ga" || k === "gn"
              ? "rgba(70,130,140," + (0.22 + ((h >>> 5) % 4) * 0.04) + ")"
              : LVZ[k]
                ? "rgba(120,60,40," + (0.26 + ((h >>> 5) % 4) * 0.04) + ")"
                : "rgba(70,74,96," + (0.3 + ((h >>> 5) % 4) * 0.04) + ")";
      g.fillRect(px, py, 32, 32);
      return;
    }
  }
}
/* 부드러운 빛: 색마다 한 번 그려 두고 늘려 붙임 (예전엔 매번 그라데이션을 새로 만듦) */
var GLOWC = {};
function glow(x, y, r, rgb, a) {
  if (Math.abs(x - P.x) > 560 || Math.abs(y - P.y) > 380) return;
  var c = GLOWC[rgb];
  if (!c) {
    c = GLOWC[rgb] = document.createElement("canvas");
    c.width = c.height = 128;
    var q = c.getContext("2d"),
      gr = q.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(" + rgb + ",1)");
    gr.addColorStop(1, "rgba(" + rgb + ",0)");
    q.fillStyle = gr;
    q.fillRect(0, 0, 128, 128);
  }
  var a0 = g.globalAlpha,
    s0 = g.imageSmoothingEnabled;
  g.globalAlpha = a0 * Math.min(1, a);
  g.imageSmoothingEnabled = true;
  g.drawImage(c, x - r, y - r, r * 2, r * 2);
  g.globalAlpha = a0;
  g.imageSmoothingEnabled = s0;
}
/* 스킬 버튼 쿨타임 원 (css --cd) */
function skRing(b, deg) {
  b.style.setProperty(
    "--cd",
    deg ? "conic-gradient(rgba(6,4,12,.66) " + deg + "deg,transparent 0)" : "linear-gradient(transparent,transparent)",
  );
  b.classList.toggle("cool", deg > 0);
}
function drawCampFx(t) {
  var fl = 0.85 + 0.15 * Math.sin(t / 110) + 0.05 * Math.sin(t / 37);
  [
    SLB,
    SLR,
    NA,
    { x: GKB.x - 1792 + 1820, y: GKB.y },
    { x: GOB.x - 1792 + 1820, y: GOB.y },
    { x: NB.x - 1792 + 1820, y: NB.y },
  ].forEach(function (o) {
    glow(o.x + 130, o.y + 535, 72 * fl, "255,170,70", 0.3);
    if (Math.abs(P.x - o.x - 216) < 560 && Math.abs(P.y - o.y - 300) < 380) {
      g.textAlign = "center";
      g.font = "12px DungGeunMo, sans-serif";
      g.lineWidth = 3;
      g.strokeStyle = "rgba(0,0,0,.6)";
      g.fillStyle = "#d6f0b8";
      g.strokeText("안전지대", o.x + 120, o.y + 252);
      g.fillText("안전지대", o.x + 120, o.y + 252);
    }
  });
  lvCampFx(fl); /* 용암 사냥터 5곳 (lava-mobs.js) */
  [GLD, GLA, GLN].forEach(function (o, i) {
    var rgb = ["255,170,70", "190,110,255", "110,160,255"][i];
    glow(o.x + 224, o.y + 322, 54 * fl, rgb, 0.3);
    glow(o.x + 224, o.y + 490, 54 * fl, rgb, 0.3);
  });
  [SKA, SKG, NC].forEach(function (o, i) {
    var dx = o.x - 2784,
      rgb = ["190,110,255", "255,110,70", "110,170,255"][i];
    glow(3000 + dx, 316 + o.y, 58 * fl, rgb, 0.28);
    glow(3000 + dx, 476 + o.y, 58 * fl, rgb, 0.28);
    glow(2918 + dx, 290 + o.y, 58 * fl, rgb, 0.28);
    if (Math.abs(P.x - 3032 - dx) < 560 && Math.abs(P.y - 300 - o.y) < 380) {
      g.textAlign = "center";
      g.font = "12px DungGeunMo, sans-serif";
      g.lineWidth = 3;
      g.strokeStyle = "rgba(0,0,0,.6)";
      g.fillStyle = "#c6dcff";
      g.strokeText("안전지대", 2934 + dx, 252 + o.y);
      g.fillText("안전지대", 2934 + dx, 252 + o.y);
    }
  });
}
/* 색 바꾼 그림은 한 번만 만들어 둠 (매 프레임 g.filter는 느림).
   사파리(아이폰)는 도화지 filter가 없어서 점마다 직접 계산 (tintPix) */
var TINTC = {};
function tintImg(im, f) {
  if (!im || !im.complete || !im.naturalWidth) return im;
  var key = im.src + "|" + f,
    c = TINTC[key];
  if (!c) {
    c = document.createElement("canvas");
    c.width = im.naturalWidth;
    c.height = im.naturalHeight;
    var cx = c.getContext("2d"),
      ok = "filter" in cx;
    if (ok) cx.filter = f;
    cx.drawImage(im, 0, 0);
    try {
      if (!ok) tintPix(cx, c.width, c.height, f);
    } catch (e) {
      c = im; /* 점을 못 읽는 그림 */
    }
    if (c !== im) c.complete = true; /* 그림인 줄 알고 다 받았는지 묻는 곳(포탈)이 있음 */
    TINTC[key] = c;
  }
  return c;
}
/* css filter 글(hue-rotate · saturate · sepia · brightness · grayscale)을 색 계산으로 */
function tintPix(cx, w, h, f) {
  var d = cx.getImageData(0, 0, w, h),
    D = d.data,
    M = [];
  f.replace(/([a-z-]+)\(([-.\d]+)(deg)?\)/g, function (_, n, v) {
    v = +v;
    var c = Math.cos((v * Math.PI) / 180),
      s = Math.sin((v * Math.PI) / 180),
      k = 1 - v;
    if (n === "grayscale") {
      n = "saturate";
      v = k;
    }
    if (n === "brightness") M.push([v, 0, 0, 0, v, 0, 0, 0, v]);
    else if (n === "saturate")
      M.push([0.213 + 0.787 * v, 0.715 - 0.715 * v, 0.072 - 0.072 * v, 0.213 - 0.213 * v, 0.715 + 0.285 * v, 0.072 - 0.072 * v, 0.213 - 0.213 * v, 0.715 - 0.715 * v, 0.072 + 0.928 * v]);
    else if (n === "sepia")
      M.push([0.393 + 0.607 * k, 0.769 - 0.769 * k, 0.189 - 0.189 * k, 0.349 - 0.349 * k, 0.686 + 0.314 * k, 0.168 - 0.168 * k, 0.272 - 0.272 * k, 0.534 - 0.534 * k, 0.131 + 0.869 * k]);
    else if (n === "hue-rotate")
      M.push([0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283, 0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072]);
  });
  function lim(x) {
    return x < 0 ? 0 : x > 255 ? 255 : x;
  }
  for (var i = 0; i < D.length; i += 4) {
    if (!D[i + 3]) continue;
    var r = D[i],
      e = D[i + 1],
      b = D[i + 2];
    for (var j = 0; j < M.length; j++) {
      var m = M[j],
        r1 = lim(r * m[0] + e * m[1] + b * m[2]),
        e1 = lim(r * m[3] + e * m[4] + b * m[5]);
      b = lim(r * m[6] + e * m[7] + b * m[8]);
      r = r1;
      e = e1;
    }
    D[i] = r;
    D[i + 1] = e;
    D[i + 2] = b;
  }
  cx.putImageData(d, 0, 0);
}
/* 가만히 서 있는 사람들(퀘스트 · 여행 안내인 · 전직 교관 · 펫 조련사): 발 높이(y)에 맞춰 건물 · 나무 · 나와 앞뒤로 그림.
   예전엔 늘 나보다 뒤에 그려서, 내가 문 위쪽에 서면 건물이 사람 머리를 덮었음 (유저 2026.12.27 "전직 교관, 펫 조련사가 건물에 짤림") */
var STAND = [];
function standAt(y, f, a) {
  STAND.push([y, f, a]);
}
/* 장식 · 건물(tv) 가운데 y0 < 발 높이 <= y1인 것을, 그 사이에 선 사람과 차례를 맞춰 그림 */
function standTrees(tv, y0, y1) {
  for (;;) {
    var p = STAND.length && STAND[0][0] <= y1 ? STAND.shift() : null,
      y = p ? p[0] : y1;
    for (var i = 0; i < tv.length; i++) if (tv[i][1] > y0 && tv[i][1] <= y) dT(tv[i]);
    if (!p) return;
    p[1](p[2]);
    y0 = y;
  }
}
function standAll() {
  STAND.length = 0;
  if (Math.abs(P.x - TRX) < 560 && Math.abs(P.y - TRY) < 380) standAt(TRY, drawGuide);
  drawCampNpcs();
  drawTownNpcs();
  STAND.sort(function (a, b) {
    return a[0] - b[0];
  });
}
function drawGuide() {
  var im = IMG[P.y < TRY - 10 ? "tn_back" : "tn_front"];
  footSha(TRX, TRY + 11, 14);
  sunAdd(im, TRX, TRY + 13, 0);
  g.drawImage(im, Math.round(TRX - im.width / 2), TRY + 13 - im.height);
  lbl("여행 안내인", TRX, TRY + 28, 10.5, "#fff");
}
function drawCampNpcs() {
  NPCS.forEach(function (n) {
    if (n.pre && Math.abs(n.x - P.x) < 560 && Math.abs(n.y - P.y) < 380) standAt(n.y, drawCampNpc, n);
  });
}
function drawCampNpc(n) {
  footSha(n.x, n.y + 11, 14);
  var nd =
    Math.abs(P.x - n.x) > Math.abs(P.y - n.y)
      ? P.x < n.x
        ? "left"
        : "right"
      : P.y < n.y
        ? "back"
        : "front";
  var im = n.tint ? tintImg(IMG[n.pre + "_" + nd], n.tint) : IMG[n.pre + "_" + nd];
  var top = n.y + 13 - im.height;
  sunAdd(im, n.x, n.y + 13, 0);
  g.drawImage(im, Math.round(n.x - im.width / 2), top);
  /* ! 받을 수 있음(다른 퀘스트 중이면 흐리게) · … 진행 중 · ? 완료 */
  var on = P.qon === n.k,
    done = on && qKills(n.k) >= QD[n.k].list[qIdx(n.k)].n;
  var dim = !done && !on && P.qon;
  if (dim) g.globalAlpha = 0.55;
  lbl(done ? "?" : on ? "…" : "!", n.x, top - 2, 17, done ? "#7fe08a" : on ? "#d8d8d8" : "#ffd84d");
  g.globalAlpha = 1;
  lbl(n.name, n.x, n.y + 28, 10.5, "#fff");
}
function applySave(sv) {
  if (!sv) return;
  P.gold = Math.max(0, Math.floor(+sv.gold || 0)); /* | 0은 21억이 넘으면 음수가 됨 (아래 경험치와 같은 버그) */
  P.lv = sv.lv || 1;
  /* sv.xp | 0은 21억이 넘으면 음수로 넘어감 (유저 2026.12.21 "500렙 상한 때 경험치 모은 애들 레벨이 안 오름") → 넘어간 값은 2^32를 더해 되돌림 */
  P.xp = Math.max(0, Math.floor(+sv.xp || 0));
  if (sv.xp < 0 && sv.xp >= -2147483648) P.xp = Math.floor(sv.xp) + 4294967296;
  P.wp = sv.wp | 0;
  Object.keys(QPK).forEach(function (k) {
    var p = QPK[k];
    P[p[0]] = Math.min(sv[p[0]] | 0, QD[k].list.length - 1);
    P[p[1]] = sv[p[1]] | 0;
  });
  qOnLoad(sv); /* 지금 맡은 퀘스트 (quest-talk.js) */
  P.j2 = sv.j2 ? 1 : 0;
  P.j3 = sv.j3 ? 1 : 0; /* 3차 전직 궁극기 (job3.js) */
  loadInv(sv);
  loadStats(sv);
  recalc();
  P.hp = P.max;
  P.mp = P.mm;
}
function snapSave() {
  var o = {
    gold: P.gold,
    lv: P.lv,
    xp: P.xp,
    wp: P.wp,
    inv: P.inv,
    eq: P.eq,
    eqW: P.eqW,
    job: P.job,
    enh: P.enh,
    enb: P.enb,
    lk: P.lk,
    lkb: P.lkb,
    smp: P.smp,
    j2: P.j2 ? 1 : 0,
    j3: P.j3 ? 1 : 0,
    mig: 1,
    st: statOld(),
    s2: P.st,
    peq: P.peq,
    qon: P.qon || "",
  };
  Object.keys(QPK).forEach(function (k) {
    o[QPK[k][0]] = P[QPK[k][0]] | 0;
    o[QPK[k][1]] = P[QPK[k][1]] | 0;
  });
  return JSON.stringify(o);
}
function rectHit(x, y, r, b) {
  return x + r > b.x && x - r < b.x + b.w && y + r > b.y && y - r < b.y + b.h;
}
var blkZ = 0;
function blocked(x, y, r) {
  var okz = false,
    zi = 0;
  /* 방금 물은 구역부터 (거의 늘 같은 구역이라 60곳을 다 돌지 않음) */
  for (var zn = -1; zn < ZONES.length; zn++) {
    zi = zn < 0 ? blkZ : zn;
    var Z = ZONES[zi];
    if (Z.walk) {
      for (var wi = 0; wi < Z.walk.length; wi++) {
        var Wk = Z.walk[wi];
        if (x >= Wk.x + r && x <= Wk.x + Wk.w - r && y >= Wk.y + r && y <= Wk.y + Wk.h - r) {
          okz = true;
          break;
        }
      }
      if (!okz && Z.disc) {
        for (wi = 0; wi < Z.disc.length; wi++) {
          var Dk = Z.disc[wi];
          if (Math.hypot(x - Dk.x, y - Dk.y) <= Dk.r - r) {
            okz = true;
            break;
          }
        }
      }
      if (okz) break;
    } else if (
      x >= Z.x + Z.i + r &&
      x <= Z.x + Z.w - Z.i - r &&
      y >= Z.y + Z.i + r &&
      y <= Z.y + Z.h - Z.i - r
    ) {
      okz = true;
      break;
    }
  }
  if (!okz) return true;
  blkZ = zi;
  if (lzBlocked(x, y, r)) return true;
  var rs = r * 0.55,
    i;
  for (i = 0; i < solid.length; i++) if (rectHit(x, y, rs, solid[i])) return true;
  for (i = 0; i < walls.length; i++) if (rectHit(x, y, rs, walls[i])) return true;
  var dx = x - fountain.x,
    dy = y - fountain.y;
  if (dx * dx + dy * dy < Math.pow(fountain.r * 0.92 + rs, 2)) return true;
  /* 나무·장식 충돌: 128px 칸 격자로 근처 것만 (예전엔 매번 나무 수천 개를 다 봐서 몬스터가 많으면 느렸음) */
  var cl = treeGrid()[((Math.floor(x / TG_C) & 1023) << 10) | (Math.floor(y / TG_C) & 1023)];
  if (cl)
    for (i = 0; i < cl.length; i++) {
      var T = cl[i];
      dx = x - T[0];
      dy = y - T[1];
      if (dx * dx + dy * dy < (T[2] + rs) * (T[2] + rs)) return true;
    }
  return false;
}
/* 사냥터 장식 중 "누가 봐도 막힐 것"(나무·큰 바위·기둥·석순·수정·건물·석관·제단)만 막고 나머지는 밟고 지나감
   (유저 요청 2026.12.16): 울타리·말뚝·토템·깃발·상자·모닥불·통나무·작은 돌·비석·십자가·뼈·횃불·화로·잔해 */
var WALK_THRU =
  /^(fence|oc_fence|gy_fence|gy_post|oc_post|oc_spikes|oc_fire|oc_crates|oc_totem|oc_banner|lg\d|rk[1-4]|gs\d|cx|gy_t\d|gy_cross|gy_bones|gy_sk|brz|rn_torch|rn\d|rn_arch)/;
var TG_C = 128,
  tgSrc = null,
  tgLen = -1,
  tgCol = null /* 충돌용: 칸 → [x, y, 반지름] */,
  tgDraw = null; /* 그리기용: 칸 → 나무 */
function treeGrid() {
  if (tgSrc === trees && tgLen === trees.length) return tgCol;
  tgSrc = trees;
  tgLen = trees.length;
  tgCol = {};
  tgDraw = {};
  trees.forEach(function (T, ti) {
    var k = ((Math.floor(T[0] / TG_C) & 1023) << 10) | (Math.floor(T[1] / TG_C) & 1023);
    (tgDraw[k] || (tgDraw[k] = [])).push(ti);
    var tr = T[3] === undefined ? 16 : T[3];
    if (tr <= 0) return;
    if (typeof T[2] === "string" && WALK_THRU.test(T[2])) return; /* 밟고 지나감 (유저 요청) */
    if (!(typeof T[2] === "string" && /fence|post|pil/.test(T[2]))) tr *= 0.6;
    /* 원래 검사 범위(48px) 안이면 닿을 수 있으니 둘레 칸에도 넣음 */
    var x0 = Math.floor((T[0] - 48) / TG_C),
      x1 = Math.floor((T[0] + 48) / TG_C),
      y0 = Math.floor((T[1] - 48) / TG_C),
      y1 = Math.floor((T[1] + 48) / TG_C);
    for (var gx = x0; gx <= x1; gx++)
      for (var gy = y0; gy <= y1; gy++) {
        var c = ((gx & 1023) << 10) | (gy & 1023);
        (tgCol[c] || (tgCol[c] = [])).push([T[0], T[1], tr]);
      }
  });
  return tgCol;
}
/* 화면 근처 나무만 (그리기용, 위에서 아래 순서 유지) */
var tvList = [],
  tvKey = "";
function treesVisible() {
  treeGrid();
  var x0 = Math.floor((CCX - 560) / TG_C),
    x1 = Math.floor((CCX + 560) / TG_C),
    y0 = Math.floor((CCY - 380) / TG_C),
    y1 = Math.floor((CCY + 380) / TG_C),
    key = x0 + "," + y0 + "," + tgLen + brIn();
  if (key === tvKey) return tvList;
  tvKey = key;
  tvList = [];
  for (var gx = x0; gx <= x1 + 1; gx++)
    for (var gy = y0; gy <= y1 + 1; gy++) {
      var c = tgDraw[((gx & 1023) << 10) | (gy & 1023)];
      if (c) for (var i = 0; i < c.length; i++) if (trHere(trees[c[i]])) tvList.push(c[i]);
    }
  tvList.sort(function (a, b) {
    return a - b;
  });
  for (var j = 0; j < tvList.length; j++) tvList[j] = trees[tvList[j]];
  return tvList;
}
/* 나를 때린 사람(m.provId)이 아직 이 몬스터 활동 범위 안에 살아 있으면 그 사람 */
function mobProvTg(m) {
  var z = m.z,
    id = m.tauT > performance.now() ? m.tauId : m.provId; /* 수호기사 도발 중이면 그 사람 (guardian.js) */
  if (!id || id === MY_ID)
    return !P.safe && !P.dead && !(P.hid3 > 0) && P.x > z.x && P.x < z.x + z.w && P.y > z.y && P.y < z.y + z.h
      ? P
      : null;
  var o = others[id];
  if (!o || o.dead || o.safe || performance.now() - o.last > 3000 || o.hid3T > performance.now()) return null;
  var ox = netPX(o),
    oy = netPY(o);
  return ox > z.x && ox < z.x + z.w && oy > z.y && oy < z.y + z.h ? o : null;
}
var FAR_N = 8,
  farI = 0;
function mobFar(m, e) {
  for (var i = 0; i < e.length; i += 2)
    if (Math.abs(m.x - e[i]) < 1100 && Math.abs(m.y - e[i + 1]) < 800) return false;
  return true;
}
function move(o, dx, dy, mb) {
  var B = mb ? mobBlocked : blocked;
  if (!B(o.x + dx, o.y, o.r)) o.x += dx;
  if (!B(o.x, o.y + dy, o.r)) o.y += dy;
}
/* 피해 숫자: 치명타면 빨갛고 크게 */
function dmgFx(m, dmg) {
  return pfxCrit
    ? { x: m.x, y: m.y - 22, t: 0.9, s: "-" + dmg + "!", c: "#ff2a2a", big: 1 }
    : { x: m.x, y: m.y - 14, t: 0.7, s: "-" + dmg, c: "#fff" };
}
function hitMob(m, dmg, kb) {
  if (m.hide || m.dead) return;
  if (!lootCanHit(m)) return; /* 안전지대 안에서는 못 때림 (party-loot.js) */
  if (MT[m.type].boss)
    bossLocalHit(m, dmg); /* 보스: 각자 입힌 피해 합계를 나눠 갖고 체력 = 최대 - 합계 (net.js) */
  else {
    if (netRemoteHit(m, dmg)) return; /* 다른 사람이 이 구역 호스트 → 호스트에게 보냄 (net.js) */
    m.hp -= dmg;
    lootOnHit(m, dmg);
    m.prov = mobPassive(m.type)
      ? LV_PROV
      : 8; /* 용암 몬스터는 15초(LV_PROV) · 맞으면 8초 동안은 어그로 거리 밖에서도 때린 사람을 쫓아옴 (멀리서 때리고 안 맞는 꼼수 방지) */
    m.provId = MY_ID;
  }
  m.flash = 0.12;
  if (hitMob.dot) {
    fx.push({
      x: m.x + 8,
      y: m.y - 20,
      t: 0.7,
      s: "-" + dmg,
      c: hitMob.dot === 2 ? "#ffb0a0" : "#ff9a3c",
    }); /* 용염 각인 틱 · 2 = 펫 */
    if (m.hp <= 0 && !m.dead) mobDie(m);
    return;
  }
  var wb = P.eqW && ITEMS[P.eqW] && ITEMS[P.eqW].brn;
  if (wb && dmg > 0) {
    var bd = Math.max(1, Math.round(dmg * wb));
    if (!m.ybrn || m.ybrn.d <= bd) m.ybrn = { t: 3, k: 1, d: bd };
    else m.ybrn.t = 3;
  }
  fx.push(dmgFx(m, dmg));
  /* pixelfx 피격 불꽃 / 치명타 */
  var ha = Math.atan2(m.y - P.y, m.x - P.x),
    big = MT[m.type].boss ? 1.3 : 1;
  if (pfxCrit) pfx("crit", m.x, m.y + 12, { sc: 0.7 * big, sp: 1.2 });
  else pfx("spark", m.x - Math.cos(ha) * m.r * 0.6, m.y - 8, { a: ha, sc: 0.7 * big, sp: 1.2 });
  pfxCrit = false;
  if (kb && !MT[m.type].boss) {
    var d = Math.hypot(m.x - P.x, m.y - P.y) || 1;
    move(m, ((m.x - P.x) / d) * kb, ((m.y - P.y) / d) * kb, true);
  }
  if (m.hp <= 0 && !m.dead) mobDie(m);
}
/* 몬스터 처치. ext = 멀티에서 호스트가 보낸 드랍 목록(있으면 내가 굴리지 않음) */
/* 용염 각인 틱 (tickPlayer에서): 내 화면에서 내가 붙인 것만 */
function ybrnTick(dt) {
  for (var i = 0; i < mobs.length; i++) {
    var m = mobs[i],
      b = m.ybrn;
    if (!b) continue;
    if (m.dead || m.hide || P.dead) {
      m.ybrn = null;
      continue;
    }
    b.t -= dt;
    b.k -= dt;
    if (b.k <= 0) {
      b.k += 1;
      hitMob.dot = 1;
      pfxCrit = false;
      try {
        hitMob(m, b.d, 0);
      } finally {
        hitMob.dot = 0;
      }
    }
    if (b.t <= 0) m.ybrn = null;
  }
}
/* 파티 사냥 퀘스트 (유저 2026.12.21 "파티로 잡으면 한 명만 오름"): 같은 파티원이 때린 몬스터면
   내 피해가 기록되지 않았어도(호스트가 먼저 잡아 내 공격 묶음이 버려짐 등) 그 사냥터 안에 있으면 처치 수를 셈 */
function partyQk(m) {
  if (P.dead) return false;
  var b = m.dmgBy || {},
    ok =
      typeof netQ !== "undefined" &&
      m.nid &&
      netQ.h[m.nid] &&
      netQ.h[m.nid].dmg > 0; /* 아직 안 보낸 내 공격 */
  if (PARTY.members.length > 1) for (var k in b) if (b[k] > 0 && k !== MY_ID && inMyParty(k)) ok = true;
  if (!ok) return false;
  var z = m.z || SZ[(MT[m.type] || {}).z];
  if (z) return P.x > z.x && P.x < z.x + z.w && P.y > z.y && P.y < z.y + z.h;
  return Math.hypot(P.x - m.x, P.y - m.y) < 900;
}
function mobDie(m, ext) {
  var isBoss = MT[m.type] && MT[m.type].boss,
    mine = isBoss ? !!(m.dmgBy && m.dmgBy[MY_ID] > 0) : !ext || (m.dmgBy && m.dmgBy[MY_ID] > 0);
  if (isBoss && !m.late) {
    if (!m.ghost)
      netBossDied(m.type, Date.now()); /* 처치 시각을 모두와 나눔 → 재등장 시각이 같아짐 (net.js) */
    netBossFinal(m); /* 마지막 피해 합계를 바로 알려서 모두의 화면에서 같이 쓰러지게 */
    bossEpochUp(m.type); /* 다음 등장부터 새 피해 기록 */
  }
  if (mine) lootReward(m); /* 입힌 피해 비율만큼 경험치·골드 (party-loot.js) */
  m.dead = true;
  if (!m.ghost) {
    pfx("poof", m.x, m.y + 14, { sc: MT[m.type].boss ? 1.6 : 0.75, sp: 1.3 });
    if (m.st && m.st.f > 0) sxIceBreak(m.x, m.y, mobBR(m), m); /* 얼어 있었으면 얼음째 깨짐 (skfx.js) */
    if (m.type === "boss") {
      fx.push({ x: m.x, y: m.y - 100, t: 2.6, s: "수호자 처치!", c: "#9fe8ff" });
      shk = 14;
    }
    if (m.type === "sking") skDie(m);
    if (m.type === "lich") lkDie(m);
    if (m.type === "gbk") gbDie(m);
    if (m.type === "ldr") ldDie(m);
    if (m.type === "sdr") sdDie(m);
    if (BOSS_EXT[m.type]) BOSS_EXT[m.type].die(m);
  }
  if (mine || (!isBoss && partyQk(m))) questKill(m.type);
  var n0 = loot.length;
  if (ext)
    ext.forEach(function (l) {
      loot.push({ k: l.k, id: l.id, x: l.x, y: l.y, sx: m.x, sy: m.y, t: 0, own: l.own, d: l.d || 0 });
    });
  else if (isBoss) {
    if (mine)
      rollDrops(
        m,
        P.job,
      ); /* 보스 아이템은 피해를 준 모두가 각자 5번씩, 내 직업에 맞춰 (자기 화면에서 굴림, 내 것으로) */
  } else {
    rollDrops(m, lootJob(m)); /* 일반 몬스터: 아이템 주인(피해 1등)의 직업에 맞는 무기 */
    lootHealers(m).forEach(function (h) {
      /* 같은 파티 힐러는 피해가 적어도 자기 몫을 한 번 더 (party-loot.js) */
      LOOT_OWN = h;
      rollDrops(m, "hea");
      LOOT_OWN = null;
    });
    netKillSend(m, loot.slice(n0));
  }
  if (!m.ghost && !MT[m.type].nor) netRespawn(m.type);
}
var bossTmTxt = "";
var pfxCrit = false; // 이번 공격이 치명타(2배)인지 — hitMob에서 치명타 이펙트로 씀
/* 치명타: 기본 5% + 세트 효과(cr), 피해 5배, 숫자는 빨간색 (유저 요청 2026.12.16, 예전 세트 효과만 2배) */
var CRIT_CH = 0.05,
  CRIT_MUL = 5,
  ARC_STILL_CR = 0.5 /* 궁수가 가만히 서서 쏘면 치명타 50% (2026.12.17 유저) — 기본 공격만 (2026.12.21 "스킬은 적용 안 되게") */,
  ARC_SKL = 0,
  ASS_SKL = 0;
/* 궁수 스킬(Q·E·R) 피해: 서서 쏘기 치명타 50%를 빼고 계산 */
function sklDmg() {
  ARC_SKL = 1;
  var d = baseDmg();
  ARC_SKL = 0;
  return d;
}
/* 암살자 스킬(Q 단검 · E 연격)과 은신 중 모든 공격은 치명타 확률 +ASS_SK_CR (classes.js, 결투는 빼고) */
function assDmg() {
  ASS_SKL = 1;
  var d = baseDmg();
  ASS_SKL = 0;
  return d;
}
function assCr() {
  return P.job === "ass" && (ASS_SKL || P.hid3 > 0) && !(typeof duelOn === "function" && duelOn()) ? ASS_SK_CR : 0;
}
function baseDmg() {
  var d = (rnd(7, 10) + atkB() + lvAtk() + stAtk()) * atkMul() * clsOf().dm;
  pfxCrit = false;
  if (P.crit > 0) {
    d *= CRIT_MUL;
    P.crit--;
    pfxCrit = true;
  } else if (
    Math.random() <
    Math.max(CRIT_CH + setBon("cr") + assCr(), P.job === "arc" && !P.mv && !ARC_SKL ? ARC_STILL_CR : 0)
  ) {
    d *= CRIT_MUL;
    pfxCrit = true;
  }
  return Math.round(DEV.ohk ? 999999 : d);
}
/* 방금 baseDmg가 치명타였는지 꺼내고 지움 — 화살·구슬·범위 공격은 이 값을 들고 있다가 맞힐 때 pfxCrit에 넣는다
   (예전엔 전역 하나라 날아가는 동안 다른 타격이 가져가서 치명타 표시가 엇갈림, 2026.12.17 유저 제보) */
function critTake() {
  var c = pfxCrit;
  pfxCrit = false;
  return c;
}
/* 자동 조준에서 뺄 몬스터: 산 고원에서 높이가 다른 곳(절벽 위·아래) — 유저 2026.12.21 "공격할 수 없는 위 몬스터에 끌림" */
function aimOff(m) {
  return typeof dfApart === "function" && !MT[m.type].boss && dfApart(P.x, P.y, m.x, m.y);
}
/* 자동 조준: 큰 보스(BHB)는 발밑이 아니라 몸통 가운데를 노리고, 거리도 몸통 가장자리까지로 잰다
   (유저 2026.12.22 "자동으로 대상 지정하는 공격이 보스 히트박스에 안 맞음": 발밑을 노려 몸통 아래로 지나갔음) */
function aimAng(m, sy) {
  var b = BHB[m.type];
  return b ? Math.atan2(m.y - b[2] - (P.y + sy), m.x - P.x) : Math.atan2(m.y - P.y, m.x - P.x);
}
function aimDist(m, x, y) {
  var b = BHB[m.type];
  if (!b) return Math.hypot(m.x - x, m.y - y);
  var dx = x - m.x,
    dy = y - 8 - (m.y - b[2]),
    d = Math.hypot(dx, dy);
  return d < 1 ? 0 : Math.max(0, d - d / Math.hypot(dx / b[0], dy / b[1]));
}
function arrowShot() {
  var fl = Math.hypot(P.face.x, P.face.y) || 1,
    fx0 = P.face.x / fl,
    fy0 = P.face.y / fl,
    best = null,
    bd = 320;
  mobs.forEach(function (m) {
    if (m.dead || m.hide || aimOff(m)) return;
    var d = aimDist(m, P.x, P.y),
      an = aimAng(m, -4);
    if (d < bd && Math.cos(an) * fx0 + Math.sin(an) * fy0 > 0.35) {
      bd = d;
      best = m;
    }
  });
  var a = best ? aimAng(best, -4) : Math.atan2(fy0, fx0);
  P.aim = 0.2;
  P.aa = a;
  P.face = { x: Math.cos(a), y: Math.sin(a) };
  netFx(["ar", P.x, P.y, a]);
  parr.push({
    x: P.x + Math.cos(a) * 10,
    y: P.y - 4 + Math.sin(a) * 10,
    vx: Math.cos(a) * 460,
    vy: Math.sin(a) * 460,
    t: 0.75,
    d: baseDmg(),
    cr: critTake(),
    hs: [],
    pn: ARC_PN /* 꿰뚫는 수 (classes.js) */,
  });
}
/* 몬스터 몸 가운데 높이와 몸 반지름 (그림 높이 th 기준) */
function mobCY(m) {
  var t = MT[m.type];
  return m.y + 6 - (t && t.th ? t.th : 24) * 0.45;
}
function mobBR(m) {
  var t = MT[m.type];
  return Math.max(m.r || 12, (t && t.th ? t.th : 24) * 0.32);
}
function safeNo() {
  if (!P.safe) return false;
  if (!safeNo.t || performance.now() - safeNo.t > 900) {
    safeNo.t = performance.now();
    fx.push({ x: P.x, y: P.y - 34, t: 0.9, s: "안전지대에서는 공격할 수 없어요", c: "#9fe8ff" });
  }
  return true;
}
/* 근접 베기 그림 크기 [검사, 암살자] = 실제 닿는 거리(CLS R)까지. net.js도 같이 씀 · 네크로맨서는 NEC_SLASH.
   바닥에 닿는 부채꼴을 칠해 봤다가(2026.12.22) 유저 2026.12.24 "너무 거추장스러움"으로 뺌 → 다시 넣지 말 것 */
var SLASH_SC = [1.35, 1.2];
/* 스킬 쿨타임 길이(쿨 원 그리기): 네크로맨서는 따로 (necro.js NEC_CD) */
function skCdMax(k) {
  if (P.job === "nec") return NEC_CD[k];
  if (P.job === "grd" && k === 1) return GRD_CD1;
  return k === 1 ? 5 : k === 2 ? J2_CD : J3_CD;
}
/* 공격 방식 직업: 전직했으면 그 직업, 전직 전이면 장착한 무기 종류 (유저 2026.12.20 "10렙 전에 활을 장착하면 활로 때리지 말고 쏘게, 지팡이면 마법사 공격")
   패시브(검사 피해 감소·암살자 회피 등)·스킬은 그대로 전직해야 생김 */
function atkJob() {
  if (P.job) return P.job;
  var w = P.eqW && ITEMS[P.eqW];
  return w && w.cls === "nec" ? "mag" : (w && w.cls) || ""; /* 전직 전 낫 = 마법사 공격 (소환수가 없어서) */
}
function attack() {
  if (P.dead || P.cd > 0 || P.stun > 0 || P.asc || safeNo()) return;
  var C = clsOf(),
    J = atkJob();
  P.cd =
    C.cd /
    (P.buf.sp ? P.buf.sp.m : 1) /
    (1 + setBon("as")) /
    (P.bz > 0 ? 1.5 : 1) /
    (P.hb3 > 0 ? J3_HEA_AS : 1); /* 힐러 궁극기 버프 (job3.js) */
  var R = C.R,
    hits = [];
  if (J === "hea") {
    heaPulse();
    return;
  }
  if (J === "arc") {
    arrowShot();
    return;
  }
  if (J === "mag") {
    magBolt();
    return;
  }
  P.swing = 0.25;
  if (J === "war" || J === "nec") {
    var sa = Math.atan2(P.face.y, P.face.x);
    P.wc = !P.wc;
    /* pixelfx 칼 베기 (예전 fx_slash) */
    pfx("slash", P.x, P.y - 8, { a: sa, fy: P.wc, oy: 40, sc: J === "nec" ? NEC_SLASH : SLASH_SC[0], sp: 1.3 });
    netFx(["w", P.x, P.y, sa, (P.wc ? 1 : 0) | (J === "nec" ? 2 : 0)]); /* 2 = 네크로맨서 큰 베기 */
  }
  if (J === "grd") {
    var sa3 = Math.atan2(P.face.y, P.face.x);
    grdFxPlay(2, P.x, P.y, sa3);
    netFx(["G", P.x, P.y, sa3, 2]);
  }
  if (J === "ass") {
    var sa2 = Math.atan2(P.face.y, P.face.x);
    P.wc = !P.wc;
    pfx("dslash", P.x, P.y - 8, { a: sa2, fy: P.wc, oy: 36, sc: SLASH_SC[1], sp: 1.6 });
    netFx(["s", P.x, P.y, sa2, P.wc ? 1 : 0]);
  }
  /* 판정은 발끝이 아니라 "몸 가운데"끼리 잰다 → 위·아래·좌우 사거리가 같다 */
  var pcx = P.x,
    pcy = P.y - 8;
  mobs.sort(function (a, b) {
    return Math.hypot(a.x - pcx, mobCY(a) - pcy) - Math.hypot(b.x - pcx, mobCY(b) - pcy);
  });
  mobs.forEach(function (m) {
    var dx = m.x - pcx,
      dy = mobCY(m) - pcy,
      d = Math.hypot(dx, dy);
    if (
      hits.length < C.n &&
      !m.dead &&
      !m.hide &&
      (BHB[m.type] ? bHit(m, pcx, pcy, R - 30) : d < R + mobBR(m) - 16) &&
      (dx * P.face.x + dy * P.face.y) / (d || 1) > C.cone
    ) {
      hits.push(m);
      hitMob(
        m,
        J === "ass" ? Math.round(baseDmg() * ASS_ATK) : baseDmg(),
        J === "grd" ? 0 : 14,
      );
    }
  });
  if (J === "nec") necHit(hits); /* 네크로맨서: 맞힌 적만 소환수가 공격 (necro.js) */
  mobs = mobs.filter(function (m) {
    return !m.dead;
  });
}
function magBolt() {
  var fl = Math.hypot(P.face.x, P.face.y) || 1,
    fx0 = P.face.x / fl,
    fy0 = P.face.y / fl,
    best = null,
    bd = 300;
  mobs.forEach(function (m) {
    if (m.dead || m.hide || aimOff(m)) return;
    var d = aimDist(m, P.x, P.y);
    if (d < bd) {
      /* 바라보는 방향 상관없이 가장 가까운 적 (2026.12.17 유저 "가는 방향 말고 가까이 있는 애한테") */
      bd = d;
      best = m;
    }
  });
  var a = best ? aimAng(best, -8) : Math.atan2(fy0, fx0);
  P.aim = 0.2;
  P.aa = a;
  P.face = { x: Math.cos(a), y: Math.sin(a) };
  netFx(["mo", P.x, P.y, a]);
  parr.push({
    x: P.x + Math.cos(a) * 10,
    y: P.y - 8 + Math.sin(a) * 10,
    vx: Math.cos(a) * 300,
    vy: Math.sin(a) * 300,
    t: 1 /* 300 안을 노리므로 300까지 날아가게 (예전 0.9초 = 270) */,
    d: baseDmg(),
    cr: critTake(),
    orb: 1,
    sd: tnHandAt(tnNow(), pdir())[2] /* 지팡이를 든 쪽 */,
  });
}
var mcast = [];
function magCast() {
  var best = null,
    bd = 340;
  mobs.forEach(function (m) {
    if (m.dead || m.hide || aimOff(m)) return;
    var d = aimDist(m, P.x, P.y);
    if (d < bd) {
      bd = d;
      best = m;
    }
  });
  if (!best) {
    fx.push({ x: P.x, y: P.y - 30, t: 1, s: "대상이 없어요", c: "#ffb27a" });
    return false;
  }
  var a = aimAng(best, -8);
  P.aim = 0.4; /* 시전 자세 잠깐 */
  P.aa = a;
  P.face = { x: Math.cos(a), y: Math.sin(a) };
  netFx(["M", best.x, best.y, a]);
  mcast.push({
    tg: best,
    x: best.x,
    y: best.y,
    t: 0.2,
    T: 0.2 /* 0.2초 동안 마법진이 커지다 폭발 (유저 요청. 처음 0.8초 → 즉발 → 0.2초) */,
    R: 95,
    d: Math.round(
      baseDmg() * 7.5,
    ) /* 2.4 → 4.8 (유저 "마법사 스킬 딜 2배") → 6 (2026.12.19 "마법사 스킬 딜 좀 높여줘") → 7.5 (2026.12.21 "마법사 좀 더 버프") */,
    cr: critTake(),
    done: false,
  });
  return true;
}
function skill() {
  if (!P.job || P.dead || P.sk > 0 || P.stun > 0) return;
  if (P.job !== "hea" && safeNo()) return; /* 힐러 회복은 안전지대에서도 (공격 부분은 lootCanHit이 막음) */
  var cost = skCost();
  if (P.mp < cost) {
    fx.push({ x: P.x, y: P.y - 30, t: 1, s: "마나 부족", c: "#8fb4ff" });
    return;
  }
  P.mp -= cost;
  P.sk = skCdMax(1);
  var j = P.job,
    fl = Math.hypot(P.face.x, P.face.y) || 1,
    fxv = P.face.x / fl,
    fyv = P.face.y / fl;
  if (j === "war") {
    sxWarQ(P.x, P.y); /* 그림은 skfx-job.js */
    netFx(["W", P.x, P.y, 0]);
    mobs.forEach(function (m) {
      /* 몸 가운데끼리 + 몸 반지름 (큰 보스는 BHB 타원) — 발끝 거리로 재면 큰 보스에 안 맞았다 */
      if (m.dead || m.hide || aimOff(m)) return;
      var sx = m.x - P.x,
        sy = mobCY(m) - (P.y - 8);
      if (BHB[m.type] ? bHit(m, P.x, P.y - 8, 62) : Math.hypot(sx, sy) < 92 + mobBR(m) - 16)
        hitMob(
          m,
          Math.round(baseDmg() * 2 * (1.128 / CLS.war.dm)),
          18,
        ); /* 스킬은 그대로 (기본 공격만 강화, 2026.12.17) */
    });
  } else if (j === "arc") {
    var a0 = Math.atan2(fyv, fxv);
    netFx(["A", P.x, P.y, a0]);
    for (var i = -3; i <= 3; i++) {
      var a = a0 + i * 0.17;
      parr.push({
        x: P.x,
        y: P.y - 4,
        vx: Math.cos(a) * 380,
        vy: Math.sin(a) * 380,
        t: 1.05 /* 사거리 224 → 400 (2026.12.18 유저 "궁수 q 더 멀리") */,
        d: Math.round(sklDmg() * ARC_QM) /* 1.1 → 1.4 (2026.12.17 궁수 버프) */,
        cr: critTake(),
        sl: SLOW_Q /* 둔화 (유저 요청) */,
        hs: [],
        pn: ARC_PN,
      });
    }
    sxArcQ(P.x, P.y, a0);
  } else if (j === "mag") {
    if (!magCast()) {
      P.mp += cost;
      P.sk = 0;
      return;
    }
  } else if (j === "hea") {
    healAura();
  } else if (j === "nec") {
    necSummon();
  } else if (j === "grd") {
    grdBlock(P.x, P.y);
  } else {
    /* 암살자: 사방으로 단검 12개 (꿰뚫고 지나감, 적마다 한 번씩) */
    var a1 = Math.atan2(fyv, fxv);
    netFx(["D", P.x, P.y, a1]);
    for (var di = 0; di < ASS_KN; di++) {
      var da = a1 + (di / ASS_KN) * 6.283,
        dd = Math.round(assDmg() * 1.5) /* 치명타는 단검마다 따로 (예전엔 12개가 한꺼번에) */,
        dcr = critTake();
      parr.push({
        x: P.x,
        y: P.y - 6,
        vx: Math.cos(da) * 400,
        vy: Math.sin(da) * 400,
        t: 1.1 /* 뒤로 날아간 단검도 돌아와 앞의 적에게 닿게 (유저 "유도 더 되게") */,
        d: dd,
        cr: dcr,
        dg: 1,
        hs: [],
        hm: 1 /* 적당히 따라감 (유저 "해골 왕 보스처럼 적당히 유도") */,
      });
    }
    sxAssQ(P.x, P.y);
  }
  mobs = mobs.filter(function (m) {
    return !m.dead;
  });
}
/* 암살자 스킬 단검 유도: 340 안 가장 가까운 적(아직 안 맞은, 방향 상관없음)으로 초당 11라디안까지 돌아감 */
function dagCY(m) {
  return BHB[m.type] ? m.y - BHB[m.type][2] : mobCY(m);
}
function dagHome(a, dt) {
  var best = null,
    bd = 340,
    c = Math.atan2(a.vy, a.vx);
  for (var i = 0; i < mobs.length; i++) {
    var m = mobs[i];
    if (m.dead || m.hide || m.pvp || aimOff(m) || (a.hs && a.hs.indexOf(m) >= 0)) continue;
    var dx = m.x - a.x,
      dy = dagCY(m) - a.y,
      d = Math.hypot(dx, dy);
    if (d < bd) {
      bd = d;
      best = m;
    }
  }
  if (!best) return;
  var t = Math.atan2(dagCY(best) - a.y, best.x - a.x),
    dd = Math.atan2(Math.sin(t - c), Math.cos(t - c)),
    sp = Math.hypot(a.vx, a.vy);
  c += Math.max(-11 * dt, Math.min(11 * dt, dd)); /* 초당 11라디안: 뒤로 간 단검도 0.3초면 돌아옴 */
  a.vx = Math.cos(c) * sp;
  a.vy = Math.sin(c) * sp;
}
/* 마법사 기본 공격 고정 피해: 대상 최대 체력의 0.5% (유저 요청). 보스는 체력이 수십만이라 빼 둠 */
var MAG_PCT = 0.005;
function magPct(m) {
  return MT[m.type].boss || m.pvp ? 0 : Math.round((m.max || 0) * MAG_PCT);
}
function tickPlayer(dt) {
  if (P.aim > 0) P.aim -= dt;
  if (P.slow > 0) P.slow -= dt;
  if (P.stun > 0) P.stun -= dt;
  lvBurnTick(dt); /* 화상 (lava-mobs.js) */
  ybrnTick(dt); /* 용염 각인 (드래곤 무기) */
  P.hfx = Math.max(0, P.hfx - dt * 2.2);
  nearSmith = !P.dead && Math.hypot(P.x - SMX, P.y - SMY) < 80;
  nearJob = !P.dead && Math.hypot(P.x - JOBX, P.y - JOBY) < 80;
  nearInn = !P.dead && Math.hypot(P.x - INNX, P.y - INNY) < 80;
  setDisp("innbtn", nearInn ? "block" : "none");
  setDisp("smbtn", nearSmith ? "block" : "none");
  if (!nearSmith) setDisp("smith", "none");
  setDisp("jobbtn", nearJob ? "block" : "none");
  if (!nearJob) setDisp("job", "none");
  if (P.dead) {
    P.dt -= dt;
    return;
  }
  P.nd += dt;
  if (P.nd >= regenWait() && P.hp < P.max)
    P.hp = Math.min(P.max, P.hp + P.max * regenRate() * dt);
  if (P.job && P.mp < P.mm) P.mp = Math.min(P.mm, P.mp + mpRegen() * dt);
  P.sk -= dt;
  j2Tick(dt); /* 2차 전직 스킬 (job2.js) */
  Object.keys(P.buf).forEach(function (k) {
    P.buf[k].t -= dt;
    if (P.buf[k].t <= 0) delete P.buf[k];
  });
  parr.forEach(function (a) {
    if (a.hm && !a.rm) dagHome(a, dt);
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.t -= dt;
    if (blocked(a.x, a.y, 1)) {
      a.t = 0;
      return;
    }
    if (a.rm) {
      rmShotStep(a);
      return;
    }
    for (var i = 0; i < mobs.length; i++) {
      var m = mobs[i];
      if (
        !m.dead &&
        !m.hide &&
        (BHB[m.type] ? bHit(m, a.x, a.y, 4) : Math.hypot(m.x - a.x, m.y - a.y) < m.r + 6)
      ) {
        if (a.hs) {
          /* 꿰뚫는 단검·화살: 같은 적은 한 번만, 화살은 pn마리까지 (2026.12.17 궁수 버프) */
          if (a.hs.indexOf(m) >= 0) continue;
          a.hs.push(m);
          pfxCrit = !!a.cr;
          hitMob(m, a.d, 6);
          if (a.sl) mobStatus(m, "s", a.sl);
          if (a.dg && (a.hs.length >= 3 || (a.hs.length === 2 && Math.random() >= ASS_BOUNCE2))) {
            /* 암살자 단검: 첫 번째 튕김은 꼭, 두 번째 튕김은 ASS_BOUNCE2 확률 → 최대 3마리 (2026.12.18 유저 "1번 무조건, 2번은 40%") */
            a.t = 0;
            break;
          }
          if (a.pn && a.hs.length >= a.pn) {
            a.t = 0;
            break;
          }
          continue;
        }
        pfxCrit = !!a.cr;
        hitMob(m, a.d + (a.orb ? magPct(m) : 0), 6);
        if (a.sl) mobStatus(m, "s", a.sl);
        if (a.orb) {
          /* 마법사 구슬: 맞은 자리 주변 적에게도 50% */
          var ox = a.x,
            oy = a.y;
          sxOrbHit(ox, oy);
          for (var j = 0; j < mobs.length; j++) {
            var q = mobs[j];
            if (
              q !== m &&
              !q.dead &&
              !q.hide &&
              Math.hypot(q.x - ox, mobCY(q) - oy) < MAG_SPL[0] + mobBR(q)
            ) {
              pfxCrit = !!a.cr;
              hitMob(q, Math.round(a.d * MAG_SPL[1]), 4);
            }
          }
        }
        a.t = 0;
        break;
      }
    }
  });
  parr = parr.filter(function (a) {
    return a.t > 0;
  });
  mcast.forEach(function (c) {
    if (c.tg && !c.tg.dead) {
      c.x = c.tg.x;
      c.y = c.tg.y;
    }
    c.t -= dt;
    if (!c.done && c.t > 0) sxBlastIn(c); /* 불씨가 모임 */
    if (!c.done && c.t <= 0) {
      c.done = true;
      c.t = 0.5;
      c.T = 0.5;
      sxBlast(c); /* 불기둥 · 바닥 불길 (skfx.js) */
      if (c.rm) return; /* 다른 사람 스킬: 그림만 */
      mobs.forEach(function (m) {
        if (m.dead) return;
        if (Math.hypot(m.x - c.x, m.y - c.y) < c.R + m.r * 0.5) {
          pfxCrit = !!c.cr;
          hitMob(m, m === c.tg ? c.d : Math.round(c.d * 0.7), 18);
        }
      });
    }
  });
  mcast = mcast.filter(function (c) {
    return !(c.done && c.t <= 0);
  });
  sfx.forEach(function (f) {
    f.t -= dt;
  });
  sfx = sfx.filter(function (f) {
    return f.t > 0;
  });
  if (
    mobs.some(function (m) {
      return m.dead;
    })
  )
    mobs = mobs.filter(function (m) {
      return !m.dead;
    });
}
/* 다른 사람 화살·구슬·단검 (그림만, 피해 없음): 몬스터나 사람에 닿으면 멈춤 (단검은 꿰뚫음) */
function rmShotStep(a) {
  if (a.dg) return;
  var hit = Math.hypot(P.x - a.x, P.y - 4 - a.y) < 14 && !P.dead;
  for (var i = 0; !hit && i < mobs.length; i++) {
    var m = mobs[i];
    if (m.dead || m.hide || m.pvp) continue;
    if (BHB[m.type] ? bHit(m, a.x, a.y, 4) : Math.hypot(m.x - a.x, m.y - a.y) < m.r + 6) hit = true;
  }
  if (!hit) return;
  if (a.orb) sxOrbHit(a.x, a.y);
  a.t = 0;
}
function drawSfx() {
  mcast.forEach(function (c) {
    if (c.done) return;
    var im = IMG.fx_mag_c,
      p = 1 - c.t / c.T,
      s = 0.45 + 0.55 * p; /* 짧아진 만큼 커지는 폭을 넓혀 잘 보이게 */
    g.save();
    g.globalAlpha = 0.35 + 0.65 * p;
    g.drawImage(
      im,
      Math.round(c.x - (im.width * s) / 2),
      Math.round(c.y - im.height * s + 0.14 * im.width * s),
      Math.round(im.width * s),
      Math.round(im.height * s),
    );
    g.restore();
  });
  sfx.forEach(function (f) {
    if (f.g) {
      var im2 = IMG[f.k];
      g.save();
      g.globalAlpha = Math.max(0, Math.min(1, (f.t / f.T) * 1.6));
      g.drawImage(im2, Math.round(f.x - im2.width / 2), Math.round(f.y - im2.height + 0.14 * im2.width));
      g.restore();
      return;
    }
    var im = IMG[f.k],
      p = 1 - f.t / f.T,
      sc = (f.sc || 1) * (f.spin ? 0.6 + 0.5 * p : 1) * (f.grow ? 0.75 + 0.35 * p : 1);
    g.save();
    g.globalAlpha = Math.max(0, Math.min(1, (f.t / f.T) * 1.4));
    g.translate(f.x, f.y);
    g.rotate((f.a || 0) + (f.spin ? p * 6.28 : 0));
    if (f.fy) g.scale(1, -1);
    if (f.red) im = tintImg(im, "hue-rotate(250deg) saturate(2.2)"); /* 힐러 스킬이 적에게: 빨간 빛 */
    g.drawImage(im, (-im.width * sc) / 2, (-im.height * sc) / 2, im.width * sc, im.height * sc);
    g.restore();
  });
  parr.forEach(function (a) {
    if (a.dg) {
      /* 암살자 단검: 손잡이=왼쪽, 끝=오른쪽 그림을 날아가는 방향으로 돌린다 */
      var di = IMG.w_ass1;
      sxKnifeTail(a);
      g.save();
      g.translate(a.x, a.y);
      g.rotate(Math.atan2(a.vy, a.vx));
      if (di && di.complete && di.width) {
        var dsc = 22 / di.width;
        g.drawImage(di, -11, (-di.height * dsc) / 2, 22, di.height * dsc);
      } else {
        g.fillStyle = "#dcdcf0";
        g.fillRect(-8, -1.5, 16, 3);
      }
      g.restore();
      return;
    }
    if (a.orb) {
      /* 처음 0.16초는 지팡이 끝에서 나와 제 길로 모임 (보이는 자리만, 맞는 자리 a.x·a.y는 그대로) */
      var ok = Math.max(0, (a.t - 0.84) / 0.16),
        ox = a.x + ((a.sd || (a.vx < 0 ? -1 : 1)) * 10 - a.vx / 30) * ok,
        oy = a.y - (20 + a.vy / 30) * ok;
      sxOrb(ox, oy, Math.atan2(a.vy, a.vx)); /* 불덩이 (skfx.js) */
      return;
    }
    sxArrow(a);
  });
}
function drawTownNpcs() {
  if (Math.abs(P.x - JOBX) < 560 && Math.abs(P.y - JOBY) < 380) standAt(JOBY, drawMaster);
}
function drawMaster() {
  footSha(JOBX, JOBY + 12, 14);
  var im = IMG.master;
  sunAdd(im, JOBX, JOBY + 14, 0);
  g.drawImage(im, Math.round(JOBX - im.width / 2), Math.round(JOBY + 14 - im.height));
  if (P.lv >= 10 && !P.job) lbl("!", JOBX, JOBY + 14 - im.height - 4, 17, "#ffd84d");
  lbl("전직 교관", JOBX, JOBY + 30, 10.5, "#fff");
}
function nameTag(n, x, y) {
  lbl(n || "", x, y, 11, "#fff");
}
function drawPlayer(pd) {
  var t = performance.now(),
    mvw = P.mv && (pd === "left" || pd === "right"),
    fk = pd + (mvw ? (Math.floor(t / 140) % 2 ? "_w1" : "_w2") : ""),
    bob = P.mv && !mvw ? Math.abs(Math.sin(t / 90)) * 2 : 0,
    sh = P.hit > 0 ? rnd(-2, 2) : 0,
    ty = P.y - 20 - bob;
  if (P.dead) g.globalAlpha = 0.4;
  else if (P.asc) g.globalAlpha = 0.15; /* 그림자 연격 중 (job2.js) */
  else if (P.hid3 > 0) g.globalAlpha = 0.3; /* 암살자 궁극기 은신 (job3.js) */
  if (P.job && P.mv && (pd === "front" || pd === "back") && Math.floor(t / 180) % 2)
    fk =
      pd +
      (Math.floor(t / 360) % 2 && IMG["ch_" + evCh() + "_" + pd + "3"]
        ? "3"
        : "2"); /* 반대쪽 발 그림이 있으면 번갈아 */
  var tn = tnNow(), /* 8방향 그림 (turn.js) */
    ch = P.job && !tn && IMG["ch_" + evCh() + "_" + fk]; /* 진화했으면 진화 그림 (evolve.js) */
  if (tn) ty = tnDraw(tn, sh);
  else if (ch && ch.complete && ch.width) {
    /* 발끝을 P.y+12에 맞춤, 무기는 drawWeapon */
    ty = P.y + 12 - ch.height - bob;
    if (!P.sit) sunAdd(ch, P.x, P.y + 12, bob);
    g.drawImage(ch, Math.round(P.x - ch.width / 2 + sh), Math.round(ty));
  } else {
    var leo = IMG["leo_" + (P.job ? pd : fk)];
    if (!P.sit) sunAdd(leo, P.x, P.y + 12, bob, false, 32 / (leo.width || 32));
    g.drawImage(leo, Math.round(P.x - 16 + sh), Math.round(P.y - 20 - bob), 32, 32);
  }
  g.globalAlpha = 1;
  nameTag(myName, P.x, ty - 4);
}
/* 글자가 바뀔 때만 씀. textContent는 같은 글을 넣어도 글 칸을 새로 만들어서, 매 프레임 넣으면 화면 배치를 매번 다시 계산했음 */
function setT(id, s) {
  var e = $(id);
  s = String(s);
  if (e._tx !== s) {
    e._tx = s;
    e.textContent = s;
  }
}
function setH(id, h) {
  var e = $(id);
  if (e._h !== h) {
    e._h = h;
    e.innerHTML = h;
  }
}
/* 버프 줄: 글("이름 값 남은 시간", 두 칸 띄어 나눔) → 아이콘 + 남은 시간. 아이콘이 없는 것은 글 그대로 */
var BUF_IC = [
  [/^공격력 \+|마법진|^강화 /, "uatk"],
  [/^이동 \+/, "uspd"],
  [/^공속 \+/, "uas"],
  [/^광분화|^무아지경/, "rage"],
  [/^축복|^천사의 노래/, "bless"],
  [/^은신/, "hide"],
  [/^막기|성역/, "def"],
  [/경험치/, "xp"],
  [/^이동속도 -|느려/, "slow"],
  [/^기절/, "stun"],
  [/^화상/, "burn"],
  [/^독/, "poison"],
];
function buffHtml(bt) {
  return bt
    .split(/\s{2,}/)
    .filter(Boolean)
    .map(function (s) {
      var c = BUF_IC.find(function (q) {
          return q[0].test(s);
        }),
        m = /(\d+:\d\d|(?:\d+시간 )?\d+분|\d+초)$/.exec(s);
      if (!c) return '<span class="bfx tx">' + s + "</span>";
      return (
        '<span class="bfx" title="' +
        s +
        '"><img src="img/u4_s_' +
        c[1] +
        '.png" alt="' +
        s +
        '"><b>' +
        (m ? m[1].replace(/시간 .*/, "시간").replace("초", "") : "") +
        "</b></span>"
      );
    })
    .join("");
}
var hpI = document.querySelector("#hp2 i"),
  xpI = document.querySelector("#xp2 i"),
  mpI = document.querySelector("#mpw i");
function hudUpdate() {
  setT("lv", P.lv);
  var lr = P.hp / P.max,
    lowp = !P.dead && lr < 0.3 ? (0.2 + 0.14 * Math.sin(performance.now() / 170)) * (1.4 - lr / 0.3) : 0;
  $("hurtfx").style.opacity = P.dead ? 0 : Math.min(1, Math.max(P.hfx * 0.95, lowp));
  $("hp2").style.filter = P.hfx > 0.45 ? "brightness(1.7) saturate(1.3)" : "";
  hpI.style.clipPath = "inset(0 " + (100 - Math.max(0, (P.hp / P.max) * 100)) + "% 0 0)";
  xpI.style.clipPath = "inset(0 " + (100 - Math.min(100, (P.xp / xpNeed(P.lv)) * 100)) + "% 0 0)";
  setT("ht", Math.ceil(Math.max(0, P.hp)) + "/" + P.max);
  setT("xt", P.xp + "/" + xpNeed(P.lv));
  $("mpw").style.display = P.job ? "block" : "none";
  mpI.style.width = (100 - Math.min(1, P.mp / P.mm) * 100) * 0.88 + "%";
  setT("mt", Math.floor(P.mp) + "/" + P.mm);
  var sa = statAvail(),
    sb = $("statbtn");
  if (sb._a !== sa) {
    sb._a = sa;
    sb.classList.toggle("has", sa > 0);
    $("stbadge").textContent = sa;
    if ($("stat").style.display === "block") renderStat(); /* 창을 연 채로 레벨이 오르면 버튼 상태 갱신 */
  }
  setT("gold", won(P.gold));
  var w = curW(),
    l = P.eqW && P.enh[P.eqW] ? " +" + P.enh[P.eqW] : "";
  setH(
    "wpn",
    '<img class="hi" src="' +
      HI.sw +
      '" alt="">' +
      w.n +
      l +
      " · 공격 " +
      Math.floor(atkB() + lvAtk() + stAtk()) +
      ' <img class="hi" src="' +
      HI.sh +
      '" alt="">' +
      defTot(),
  );
  setH("job2", jobNm());
  var bt = "";
  Object.keys(P.buf).forEach(function (k) {
    var b = P.buf[k],
      sec = Math.ceil(b.t);
    bt +=
      (k === "at" ? "공격력 +" : k === "mv" ? "이동 +" : "공속 +") +
      Math.round((b.m - 1) * 100) +
      "% " +
      Math.floor(sec / 60) +
      ":" +
      ("0" + (sec % 60)).slice(-2) +
      "  ";
  });
  if (P.slow > 0) bt += "이동속도 -50% " + Math.ceil(P.slow) + "초  ";
  if (P.stun > 0) bt += "기절 " + Math.ceil(P.stun) + "초  ";
  if (P.burn > 0) bt += "화상 " + Math.ceil(P.burn) + "초  ";
  bt += j2BuffTxt();
  if (typeof acctBoostXp === "function" && acctBoostXp() > 1)
    bt += "경험치 ×" + acctBoostXp() + " " + acctBoostLeft() + "  "; /* 경험치 버프 (account.js) */
  setH("buffs", buffHtml(bt));
  var sk = $("skl");
  setDisp(sk, P.job ? "flex" : "none");
  sk.classList.toggle("nomp", !!P.job && P.mp < skCost()); /* 마나가 모자라면 흐리게 */
  if (P.job) {
    setH(
      "skl",
      '<img src="' +
        SPR[skIc(1)] +
        '" alt=""><span>' +
        (P.sk > 0 ? Math.ceil(P.sk) : kbL("sk1")) +
        "</span>",
    );
    /* 쿨타임 원: 1도 단위로만 바꿔 쓴다 */
    var deg = P.sk > 0 ? Math.round((P.sk / skCdMax(1)) * 360) : 0;
    if (sk._deg !== deg) {
      sk._deg = deg;
      skRing(sk, deg);
    }
  }
  j2Hud();
  updPQ();
  if (P.dead) {
    var r = Math.max(0, Math.ceil(P.dt));
    var dgt = dgDeadTxt(r); /* 파티 던전 (dungeon.js) */
    setT("rt", dgt || (r > 0 ? r + "초 후 부활할 수 있어요" : "부활 버튼을 눌러 광장으로 돌아가세요"));
    $("resp").classList.toggle("ok", r <= 0 && (!dgt || DG.ok));
  }
}
/* 레벨업에 필요한 경험치. 예전 45×레벨은 너무 쉬워서 레벨이 오를수록 더 가파르게 (XP_K로 조절)
   Lv.1 50 · Lv.10 900 · Lv.20 2700 · Lv.30 5400 · Lv.60 18900 */
var XP_K = 10;
function xpNeed(lv) {
  return Math.round(45 * lv * (1 + lv / XP_K));
}
/* 만렙 (유저 2026.12.19): 용암 500 → 산 750 → 바다 1000 → 하늘(천공의 섬, 1001~) 1250 → 거꾸로 된 숲 1500 → 별빛 도서관 1750.
   서버(server/src/index.js 저장 검사)의 lv 상한도 같이 바꿀 것 */
var LV_MAX = 1750;
var XP_GAIN = 5; /* 모든 경험치 1.5배 (유저 "레벨이 너무 안 올라", 2026.12.16) → 3배 ("2배 늘려줘") → 5배 (2026.12.17 "기존의 5배") */
function gainXp(n) {
  n = Math.round(n * xpMul() * XP_GAIN); /* 패시브: 힐러 1.2배 · 수호기사 1.3배 (party-loot.js) */
  P.xp += n;
  var need = xpNeed(P.lv);
  while (P.xp >= need && P.lv < LV_MAX) {
    P.xp -= need;
    P.lv++;
    recalc();
    P.hp = P.max;
    P.mp = P.mm;
    need = xpNeed(P.lv);
    fx.push({ x: P.x, y: P.y - 30, t: 1.6, s: "레벨 업! 능력치 +" + ST_PER + " (O)", c: "#7fd67f" });
    if (
      !pfxList.some(function (e) {
        return e.k === "pfx_lvup";
      })
    )
      pfx("lvup", P.x, P.y + 12, { follow: 1 });
  }
  if (P.lv !== gainXp.lv0) {
    gainXp.lv0 = P.lv;
    if (typeof saveNow === "function") saveNow(true);
  }
}
function die() {
  shots = [];
  parr = [];
  P.dead = true;
  P.dt = 10;
  P.crit = 0;
  P.hp = 0;
  P.slow = 0;
  P.stun = 0;
  P.burn = 0;
  $("dead").style.display = "flex";
}
function respawn() {
  if (!P.dead || P.dt > 0) return;
  P.dead = false;
  P.hp = P.max;
  P.mp = P.mm;
  P.nd = 0;
  P.x = 900;
  P.y = 2300;
  $("dead").style.display = "none";
  fx.push({ x: P.x, y: P.y - 30, t: 1.4, s: "광장에서 부활", c: "#fff" });
}
function update(dt) {
  var _f = Math.floor(performance.now() / 220) % 2;
  IMG.brzA = IMG["gy_brz" + _f];
  IMG.brzB = IMG["gy_brz" + (1 - _f)];
  shk = Math.max(0, shk - dt * 20);
  quakeTick(dt);
  pfxTick(dt);
  skTick(dt);
  lkTick(dt);
  gbTick(dt);
  sdTick(dt);
  lzTick(dt);
  lootTick(dt);
  netTick(dt);
  pcTick();
  tickPlayer(dt);
  rsTick();
  var ix = 0,
    iy = 0;
  if ((keys.j || atkHold) && !P.dead && P.cd <= 0) attack(); /* J·공격 버튼을 누르고 있으면 계속 */
  if (keys.ArrowLeft || keys.a) ix--;
  if (keys.ArrowRight || keys.d) ix++;
  if (keys.ArrowUp || keys.w) iy--;
  if (keys.ArrowDown || keys.s) iy++;
  if (typeof JOY !== "undefined" && JOY.on) {
    /* 모바일 조이스틱 (mobile.js) */
    ix += JOY.x;
    iy += JOY.y;
  }
  /* 의자에 앉아 있으면 움직이지 않음 — 이동키를 누르거나 화면을 탭하면 일어남 */
  if (P.sit) {
    if (ix || iy) rsStand();
    ix = iy = 0;
  }
  if (P.dead || P.stun > 0) {
    ix = 0;
    iy = 0;
  }
  var l = Math.hypot(ix, iy);
  P.mv = l > 0;
  if (l) {
    ix /= l;
    iy /= l;
    P.face = { x: ix, y: iy };
    var sm = P.slow > 0 ? 0.5 : 1;
    var stp = 150 * sm * spdMul() * DEV.spd * dt;
    walkP(ix * stp, iy * stp); /* 모서리에 걸리면 옆으로 비껴 감 (steer.js) */
  }
  P.safe = inCampXY(P.x, P.y);
  if (P.safe && !P.ws) fx.push({ x: P.x, y: P.y - 30, t: 1.3, s: "안전지대 (어그로 해제)", c: "#9fe3a0" });
  P.ws = P.safe;
  P.cd -= dt;
  P.swing -= dt;
  P.hit -= dt;
  /* 나와 다른 사람 모두에게서 멀리 있는 몬스터는 돌아다니지 않음 (안 보이는 곳 계산 줄이기) */
  var eyes = [P.x, P.y],
    fdt = FAR_N * dt;
  farI = (farI + 1) % FAR_N;
  for (var oid in others)
    if (others[oid] && others[oid].x !== undefined) eyes.push(others[oid].x, others[oid].y);
  mobs.forEach(function (m, mi) {
    if (m.pvp) return; /* 결투 상대 자리 과녁 (duel.js): 움직이지 않음 */
    if (m.born > 0 && spBornTick(m, dt)) return; /* 아직 빨간 동그라미 (spawn.js) */
    /* 아무도 근처에 없고 하던 일도 없는 일반 몬스터(거의 전부)는 시간만, 그것도 여러 프레임에 나눠서 */
    if (
      !m.ch &&
      !(m.prov > 0) &&
      !m.st &&
      !m.lk &&
      !m.nor &&
      !(m.wind > 0) &&
      !MT[m.type].boss &&
      !MT[m.type].nor &&
      mobFar(m, eyes)
    ) {
      if (mi % FAR_N !== farI) return;
      m.vx = 0;
      m.vy = 0;
      m.cd -= fdt;
      m.wt -= fdt;
      m.flash -= fdt;
      m.atk -= fdt;
      return;
    }
    var dx = P.x - m.x,
      dy = P.y - m.y,
      d = Math.hypot(dx, dy) || 1,
      z = m.z,
      pin =
        !P.safe && !P.dead && !(P.hid3 > 0) && P.x > z.x && P.x < z.x + z.w && P.y > z.y && P.y < z.y + z.h,
      rg = m.type === "archer";
    m.cd -= dt;
    m.flash -= dt;
    m.wt -= dt;
    m.atk -= dt;
    if (LDM[m.type]) {
      ldMinAI(m, dt, pin, d, dx, dy); /* 용암 드래곤 알·새끼 (lava-zone.js) */
      return;
    }
    /* 보스: 방 안의 한 사람만 AI를 돌리고 나머지는 따라 그린다 (net.js bossRun) */
    if (m.type === "sking") {
      bossRun(m, dt, pin, d, dx, dy, skAI);
      return;
    }
    if (m.type === "lich") {
      bossRun(m, dt, pin, d, dx, dy, lkAI);
      return;
    }
    if (m.type === "gbk") {
      bossRun(m, dt, pin, d, dx, dy, gbAI);
      return;
    }
    if (m.type === "ldr") return; /* 용암 드래곤은 lzTick(lava-zone.js)이 움직인다 */
    if (m.type === "sdr") {
      bossRun(m, dt, pin, d, dx, dy, sdAI); /* 천상의 용 (boss-sky.js) */
      return;
    }
    if (BOSS_EXT[m.type]) {
      bossRun(m, dt, pin, d, dx, dy, BOSS_EXT[m.type].ai); /* 산·바다 보스 (boss-df.js) */
      return;
    }
    if (m.type === "boss") {
      bossRun(m, dt, pin, d, dx, dy, bossAI);
      return;
    }
    /* 멀티: 다른 사람이 호스트인 구역이면 받은 위치로 따라가기만, 호스트면 가장 가까운 플레이어를 노림 (net.js) */
    var frz = mobStTick(m, dt); /* 동결·실명·둔화 (job2.js) */
    if (netMirror(m)) {
      if (LVM[m.type]) lvMirror(m, dt); /* 용암 몬스터 특기 그림 (lava-mobs.js) */
      netInterp(m, dt);
      return;
    }
    var tg = netTarget(m, pin, d),
      pv = m.prov > 0 ? mobProvTg(m) : null; /* 맞았으면: 멀리서 때린 사람(원거리 직업 포함)을 쫓아감 */
    if (pv) tg = pv;
    else if (mobPassive(m.type))
      tg =
        null; /* 용암 몬스터·스켈레톤 궁수는 먼저 때린 사람만 쫓아옴 (2026.12.17 유저 "공격하는 거 아니면 어그로 안 끌리게", 궁수 2026.12.18) */
    /* 산 고원: 높이가 다르면(절벽 위·아래) 노리지 않음 (dim-fields.js dfApart) */
    if (
      tg &&
      typeof dfApart === "function" &&
      dfApart(m.x, m.y, tg === P ? P.x : netPX(tg), tg === P ? P.y : netPY(tg))
    )
      tg = null;
    if (frz) return;
    if (mobBlind(m)) {
      tg = null;
      pv = null;
    }
    if (!tg) pin = false;
    else if (tg !== P) {
      dx = netPX(tg) - m.x;
      dy = netPY(tg) - m.y;
      d = Math.hypot(dx, dy) || 1;
      pin = true;
    }
    /* 용암 몬스터: 특기 공격(바닥 경고 → 발동) 중이면 lvAI가 움직임까지 맡음 (lava-mobs.js) */
    if (LVM[m.type] && lvAI(m, dt, tg, pin, d, dx, dy)) return;
    var gl = m.type === "golem1" || m.type === "golem2" || m.type === "golem3";
    if (gl && m.wind > 0) {
      m.wind -= dt;
      if (m.wind <= 0) {
        m.wind = 0;
        m.atk = 0.4;
        var g2 = m.type !== "golem1",
          sr = GL_SR[m.type];
        rings.push({ x: m.x, y: m.y + 10, r: sr, t: 0.45, T: 0.45, c: GL_RC[m.type] });
        if (!P.safe && !P.dead && inEll(P.x, P.y + 12, m.x, m.y + 10, sr, sr * 0.55)) {
          hurt(m.dmg);
          if (!P.dead) applySlow(g2 ? 3 : 2);
        }
        netAreaHurt(m.x, m.y + 10, sr, sr * 0.55, m.dmg, g2 ? 3 : 2);
      }
    }
    if (m.prov > 0) m.prov -= dt;
    if (pin && (d < m.ad || pv)) {
      m.ch = true;
      /* 막혔을 때 돌아가는 방향, 곧장 가면 되면 null (steer.js) */
      var way = wyDir(m, m.x + dx, m.y + dy, tg === P ? MY_ID : tg.id || "o");
      if (rg) {
        m.wyK = way ? 1.5 : (m.wyK || 0) - dt; /* 막 벽을 돌아 나왔으면 잠깐은 안 물러남 (모퉁이에서 들락날락하지 않게) */
        if (d < 140 && !(m.wyK > 0)) {
          m.vx = (-dx / d) * m.sp;
          m.vy = (-dy / d) * m.sp;
        } else if (d > 230 || way) {
          m.vx = (way ? way[0] : dx / d) * m.sp;
          m.vy = (way ? way[1] : dy / d) * m.sp;
        } else {
          m.vx = 0;
          m.vy = 0;
        }
        if (m.cd <= 0 && d < 320) {
          m.cd = 2;
          m.atk = 0.4;
          shots.push({
            x: m.x,
            y: m.y - 8,
            vx: (dx / d) * 230,
            vy: (dy / d) * 230,
            t: 1.5,
            dmg: m.dmg,
            net: 1,
          });
          if (NET.online)
            netQ.s.push({
              x: Math.round(m.x),
              y: Math.round(m.y - 8),
              vx: Math.round((dx / d) * 230),
              vy: Math.round((dy / d) * 230),
              dmg: m.dmg,
            });
        }
      } else {
        m.vx = (way ? way[0] : dx / d) * m.sp;
        m.vy = (way ? way[1] : dy / d) * m.sp;
      }
    } else if (!m.ch && mobFar(m, eyes)) {
      m.vx = 0;
      m.vy = 0;
      return;
    } else if (m.wt <= 0 || m.ch) {
      m.ch = false;
      m.wt = rnd(1, 3);
      var a = Math.random() * 6.28,
        s = Math.random() < 0.4 ? 0 : 30;
      m.vx = Math.cos(a) * s;
      m.vy = Math.sin(a) * s;
    }
    if (gl && (m.wind > 0 || m.atk > 0.15)) {
      m.vx = 0;
      m.vy = 0;
    }
    var smul = mobSlowMul(m),
      nx = m.x + m.vx * dt * smul,
      ny = m.y + m.vy * dt * smul;
    if (m.ch) wyStep(m, dt, smul);
    else {
      if (nx > z.x && nx < z.x + z.w && !mobBlocked(nx, m.y, wyR(m))) m.x = nx;
      else m.vx *= -1;
      if (ny > z.y && ny < z.y + z.h && !mobBlocked(m.x, ny, wyR(m))) m.y = ny;
      else m.vy *= -1;
    }
    if (gl) {
      if (pin && m.wind <= 0 && m.cd <= 0 && d < m.r + P.r + 22) {
        m.wind = 0.7;
        m.cd = 2.4;
      }
    } else if (!rg && pin && d < m.r + P.r + 4 && m.cd <= 0) {
      m.cd = 1;
      m.atk = 0.3;
      netHurt(tg, m.dmg, 0, m, lvBurn(m)); /* 용암 몬스터는 화상도 */
    }
  });
  lvTickFx(dt);
  shots.forEach(function (s) {
    if (s.ox === undefined) {
      s.ox = s.x; /* 날아온 처음 자리 (산 고원 높이 비교, dim-fields.js) */
      s.oy = s.y + 10;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.t -= dt;
    if (P.safe || inMex(s.x, s.y, 0)) {
      s.t = 0;
    } else if (Math.hypot(P.x - s.x, P.y - s.y) < P.r + (s.hr || 3)) {
      s.t = 0;
      if (s.k) lvShotHit(s); /* 용암 몬스터 투사체: 피해 + 화상 */
      else if (s.dmg) hurt(s.dmg); /* s.v = 다른 사람 화면에서 날아온 화살: 내 화면에서 맞았는지로 판정 */
    } else if (blocked(s.x, s.y, 1)) s.t = 0;
  });
  shots = shots.filter(function (s) {
    return s.t > 0;
  });
  fx.forEach(function (f) {
    f.t -= dt;
    f.y -= 20 * dt;
  });
  fx = fx.filter(function (f) {
    return f.t > 0;
  });
  rings.forEach(function (r) {
    r.t -= dt;
  });
  rings = rings.filter(function (r) {
    return r.t > 0;
  });
  hudUpdate();
  (function () {
    var bm = null,
      br = null,
      BR = [
        { t: "boss", x0: 4990, x1: 5730, y0: 40, y1: 792 },
        { t: "sking", x0: SZ.sk.x, x1: SZ.sk.x + SZ.sk.w, y0: SZ.sk.y, y1: SZ.sk.y + SZ.sk.h },
        { t: "lich", x0: 2848, x1: 3648, y0: 960, y1: 1696 },
        { t: "gbk", x0: 1856, x1: 2656, y0: 960, y1: 1696 },
        { t: "ldr", x0: SZ.ld.x, x1: SZ.ld.x + SZ.ld.w, y0: SZ.ld.y, y1: SZ.ld.y + SZ.ld.h },
        { t: "sdr", x0: SZ.sd.x, x1: SZ.sd.x + SZ.sd.w, y0: SZ.sd.y, y1: SZ.sd.y + SZ.sd.h },
      ].concat(
        Object.keys(BOSS_EXT).map(function (t) {
          var z = SZ[MT[t].z];
          return { t: t, x0: z.x, x1: z.x + z.w, y0: z.y, y1: z.y + z.h };
        }),
      );
    if (!P.dead)
      BR.forEach(function (r) {
        if (P.x > r.x0 && P.x < r.x1 && P.y > r.y0 && P.y < r.y1) br = r;
      });
    if (br)
      for (var q = 0; q < mobs.length; q++)
        if (mobs[q].type === br.t && !mobs[q].dead) {
          bm = mobs[q];
          break;
        }
    bm = dgBoss() || bm; /* 파티 던전 보스 (dungeon.js) */
    var bb = $("bossbar");
    if (bm) {
      if (bb.style.display !== "block" || bb._t !== bm.type) {
        bb._t = bm.type;
        bb.className = bm.type;
        $("bbn").textContent = bm.name + " Lv." + bm.lv;
        $("bin").textContent = bm.name;
        bb.style.display = "block";
        var bi = $("bossintro");
        bi.classList.remove("on");
        bi.classList.toggle("sking", bm.type === "sking");
        bi.classList.toggle("lich", bm.type === "lich");
        bi.classList.toggle("gbk", bm.type === "gbk");
        bi.classList.toggle("ldr", bm.type === "ldr");
        bi.classList.toggle("sdr", bm.type === "sdr");
        void bi.offsetWidth;
        /* 다 나왔으면 꼭 끔: 안 끄면 던전에서 나올 때(가렸다가 다시 보일 때) 예전 보스 이름이 또 나옴
           (유저 2026.12.27 "던전에서 나왔을 때 갑자기 천상의 수호룡 문구가 뜸") */
        if (!DG.on) bi.classList.add("on");
        bi.onanimationend = function () {
          bi.classList.remove("on");
        };
      }
      $("bbi").style.width = Math.max(0, (bm.hp / bm.max) * 100) + "%";
      setT("bbt", Math.ceil(Math.max(0, bm.hp)) + " / " + bm.max);
    } else if (bb.style.display !== "none") bb.style.display = "none";
    /* 보스방 안인데 보스가 없으면: 다음 등장 시각 + 남은 시간 */
    var btm = br && !bm && bossLeft(br.t) > 0 ? bossLeftTxt(br.t) : null,
      btx = btm ? MT[br.t].name.split(" · ")[0] + " · " + btm.at + " 등장 · 남은 시간 " + btm.left : "";
    if (btx !== bossTmTxt) {
      bossTmTxt = btx;
      $("bosstimer").textContent = btx;
      setDisp("bosstimer", btx ? "block" : "none");
    }
  })();
  if (ZONE_OFF[zoneOf(P.x, P.y).id] && !DEV_OK) teleport(900, 2300, "마을 광장");
  var zq = qOnQ();
  setT("qt", zq ? "퀘스트 " + Math.min(qKills(P.qon), zq.n) + "/" + zq.n : "퀘스트 없음");
  /* 퀘스트 NPC · 펫 조련사 · 포탈: 버튼과 F키는 가장 가까운 하나만
     (유저 2026.12.24 "퀘스트, 펫 조련사, 귀환 상호 작용이 좀 겹침") */
  var nn = null,
    nd = 80,
    pd = 60;
  NPCS.forEach(function (n) {
    var d = Math.hypot(P.x - n.x, P.y - n.y);
    if (d < nd) {
      nd = d;
      nn = n;
    }
  });
  nearPortal = null;
  PORTALS.forEach(function (p) {
    var d = Math.hypot(P.x - p.x, P.y - p.y);
    if (d < pd) {
      pd = d;
      nearPortal = p;
    }
  });
  if (nn && nearPortal) {
    if (pd < nd) nn = null;
    else nearPortal = null;
  }
  if (petNearTick(nn ? nd : nearPortal ? pd : 70)) nn = nearPortal = null; /* 조련사가 더 가까움 (pets.js) */
  nearNpc = !!nn;
  if (nn && qctx !== nn.k) {
    qctx = nn.k;
    quest.style.display = "none";
    qtShow(false);
  }
  if (nearNpc) {
    var nl = NPCS.filter(function (n) {
      return n.k === qctx;
    })[0].lbl;
    if (npcLbl !== nl) {
      npcLbl = nl;
      document.getElementById("npcbtn").textContent = kbTxt(nl);
    }
  }
  setDisp("npcbtn", nearNpc ? "block" : "none");
  if (!nearNpc) {
    setDisp("quest", "none");
    qtShow(false);
  }
  nearTravel = Math.hypot(P.x - TRX, P.y - TRY) < 80;
  setDisp("trbtn", nearTravel ? "block" : "none");
  if (!nearTravel) setDisp(travel, "none");
  setDisp("ptbtn", nearPortal ? "block" : "none");
  if (nearPortal && $("ptbtn").textContent !== kbTxt(nearPortal.l + " (F)"))
    $("ptbtn").textContent = kbTxt(nearPortal.l + " (F)");
  nearShop =
    Math.hypot(P.x - SHOPX, P.y - SHOPY) < 80
      ? "w"
      : Math.hypot(P.x - ARMX, P.y - ARMY) < 80
        ? "arm"
        : Math.hypot(P.x - POTX, P.y - POTY) < 80
          ? "pot"
          : false;
  if (nearShop && shopKindLbl !== nearShop) {
    shopKindLbl = nearShop;
    document.getElementById("shopbtn").textContent = kbTxt(SHOPK[nearShop].btn);
  }
  if (invEl && invEl.style.display === "block" && lastNS !== sellOK()) {
    lastNS = sellOK();
    renderInv();
  }
  setDisp("shopbtn", nearShop ? "block" : "none");
  if (!nearShop) setDisp("shop", "none");
  setT(
    "zone",
    P.y >= 900 || P.x >= 6000 /* 넓힌 새 사냥터 6곳은 x 6016부터 (hubLabel이 구역 id로 이름을 정함) */
      ? hubLabel()
      : P.x >= 4990
        ? "골렘 유적 보스방"
        : P.x >= 4672
          ? "보스방 통로"
          : P.x >= 3776
            ? P.safe
              ? "골렘 유적 야영지 (안전지대)"
              : "골렘 보스 가는 길"
            : P.x >= 2784
              ? P.safe
                ? "묘지 야영지 (안전지대)"
                : "해골 왕 가는 길"
              : P.x >= 1792
                ? P.safe
                  ? "고블린 야영지 (안전지대)"
                  : "고블린 족장 가는 길"
                : P.x >= 1080
                  ? "킹 슬라임의 둥지 (보스 Lv.60 · 파티 권장)"
                  : P.x >= 928
                    ? "보스방 통로"
                    : P.safe
                      ? "초록 슬라임 야영지 (안전지대)"
                      : "킹 슬라임 둥지 가는 길",
  );
}
function R(c, x, y, w, h) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}
function draw() {
  var cw = cv.width,
    ch = cv.height;
  var cm = camOf(cw, ch),
    camX = cm[0],
    camY = cm[1];
  if (shk > 0 && OPT.shake) {
    camX += rnd(-1, 1) * shk;
    camY += rnd(-1, 1) * shk;
  }
  liteTick();
  g.setTransform(sc, 0, 0, sc, -camX * sc, -camY * sc);
  g.imageSmoothingEnabled = false;
  /* 바닥 · 그늘 · 가만히 있는 그림자를 합친 한 장 (ground.js). 아직 못 쓰면 예전처럼 하나씩 */
  if (!gsDraw(camX, camY, cw / sc, ch / sc)) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = "#0b0b10";
    g.fillRect(0, 0, cw, ch);
    g.setTransform(sc, 0, 0, sc, -camX * sc, -camY * sc);
    drawGround(camX, camY, cw / sc, ch / sc);
  }
  sunGround(camX, camY, cw / sc, ch / sc); /* 눕는 그림자 (shade.js) */
  if (SUN.c || SUN.z === "h") LBQ = []; /* 밤: 이름표는 어둠 위에 그리게 미뤄 둠 (looks.js) */
  BLD.forEach(function (b) {
    g.drawImage(IMG[b.k], b.x, b.y, b.w, b.h);
  });
  if (P.y >= fountain.y - 6) drawFountain();
  DEC.forEach(function (d) {
    if (Math.abs(d[0] - CCX) > 560 || Math.abs(d[1] - CCY) > 380) return;
    var im = IMG[typeof d[2] === "string" ? d[2] : "d" + d[2]];
    g.drawImage(im, Math.round(d[0] - im.width / 2), Math.round(d[1] + 4 - im.height));
  });
  drawExtras();
  edgeDraw(camX, camY, cw / sc, ch / sc); /* 못 지나가는 곳 둘레 그림자 (edge.js) */
  drawLoot();
  drawLZLow();
  var tvis = treesVisible();
  standAll();
  standTrees(tvis, -1e9, P.y);
  mobs.forEach(function (m) {
    if (m.pvp) return; /* 결투 과녁은 그리지 않음 (상대 캐릭터는 netDrawOthers가 그림) */
    if (m.type === "sking") {
      drawSK(m);
      return;
    }
    if (m.type === "lich") {
      drawLK(m);
      return;
    }
    if (m.type === "gbk") {
      drawGB(m);
      return;
    }
    if (m.type === "ldr") return; /* drawLZLow/drawLZTop에서 그림 */
    if (m.type === "sdr") {
      drawSD(m);
      return;
    }
    if (BOSS_EXT[m.type]) {
      BOSS_EXT[m.type].draw(m);
      return;
    }
    /* 화면 밖 몬스터는 그리지 않음 (예전엔 세계 전체 몬스터의 그림자·이름·체력 막대를 매번 그림) */
    var mg = m.type === "boss" ? 900 : 640;
    if (Math.abs(m.x - CCX) > mg || Math.abs(m.y - CCY) > mg - 200) return;
    if (m.born > 0) return; /* 아직 빨간 동그라미만 (spawn.js) */
    if (m.apT) g.globalAlpha = spFade(m);
    footSha(m.x, m.y + 11, m.r);
    drawMob(m);
    if (m.type !== "boss") mobLabel(m);
    g.globalAlpha = 1;
  });
  mobLabels(); /* 이름표·체력 줄 (looks.js) */
  lvDrawFx(); /* 용암 몬스터 발동 그림 */
  pcDrawLow(); /* 빠칭코 (플레이어보다 뒤) */
  netDrawOthers(); /* 다른 플레이어 (net.js) */
  footSha(P.x, P.y + 11, 13);
  if (P.slow > 0 && !P.dead) {
    g.strokeStyle = "rgba(140,220,255,.85)";
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(P.x, P.y + 11, 15, 6, 0, 0, 6.28);
    g.stroke();
    g.fillStyle = "rgba(120,200,255,.25)";
    g.fill();
  }
  var pd = pdir();
  if (P.sit) {
    /* 앉은 자세: 다리(아래쪽)를 잘라 의자·벤치에 앉은 것처럼 */
    g.save();
    g.beginPath();
    g.rect(P.x - 60, P.y - 90, 120, 96);
    g.clip();
  }
  drawWeapon(0);
  sunOwn = P; /* 내 그림자는 나를 바로 따라옴 (shade.js) */
  drawPlayer(pd);
  sunOwn = null;
  drawWeapon(1);
  if (P.sit) g.restore();
  if (P.burn > 0 && !P.dead) lvDrawBurn(P.x, P.y); /* 화상: 몸 위에 불길 */
  if (P.stun > 0 && !P.dead) {
    /* 기절: 머리 위에 도는 별 */
    var stt = performance.now() / 1000;
    g.fillStyle = "#ffe066";
    g.font = "12px DungGeunMo, sans-serif";
    g.textAlign = "center";
    for (var si = 0; si < 3; si++) {
      var sa = stt * 5 + si * 2.09;
      g.fillText("★", P.x + Math.cos(sa) * 14, P.y - 46 + Math.sin(sa) * 4);
    }
  }
  if (P.y < fountain.y - 6) drawFountain();

  pcDrawTop(); /* 빠칭코 (플레이어보다 앞) */
  standTrees(tvis, P.y, 1e9);
  drawSKTop();
  drawLKTop();
  drawGBTop();
  drawLZTop();
  drawSDTop();
  sunNight(); /* 저녁 · 밤 색과 등불 (shade.js). 스킬 · 예고 숫자는 이 위에 그려 밝게 */
  drawJ2(); /* 상태 이상 · 2차 스킬 (job2.js) */
  drawSfx();
  drawPfx();
  ambDraw(); /* 지역 분위기 (looks.js) */
  fx.forEach(function (f) {
    if (Math.abs(f.x - CCX) > 700 || Math.abs(f.y - CCY) > 420) return;
    /* 나올 때 톡 커졌다가 제 크기로 */
    if (f.t0 === undefined || f.t > f.t0) f.t0 = f.t;
    var age = f.t0 - f.t;
    g.globalAlpha = Math.min(1, f.t * 2);
    lbl(f.s, f.x, f.y, f.big ? 20 : 13, f.c === FXC[6] ? rbCol() : f.c, age < 0.12 ? 1 + (0.12 - age) * 3 : 1);
  });
  g.globalAlpha = 1;
}
/* 화면 배율: 픽셀 그림이라 2배면 충분. 3배 폰에서 그리는 양을 2.25배 줄인다 (끊김 방지).
   4K처럼 아주 큰 화면은 도트 수(cvCap, ground.js)까지만 그려서 늘려 보임 */
function cvDPR(r) {
  var lite = typeof liteN === "function",
    k = lite ? liteN() : 0,
    d = Math.min(2, window.devicePixelRatio || 1),
    n = lite ? cvCap() : 0;
  r = r || cv.getBoundingClientRect();
  /* 가볍게: 배율 1. 휴대폰은 그러면 게임 도트보다 화면 도트가 적어 그림이 뭉개지므로, 게임 도트와 1:1(높이 VIEW)까지만 줄임 */
  if (lite && PHONE && k < 2 && OPT.gfx !== "high" && (k || LT.px)) d = Math.min(d, Math.max(1, VIEW / r.height));
  else if (k) d = 1;
  return n && r.width * r.height * d * d > n ? Math.sqrt(n / (r.width * r.height)) : d;
}
/* Esc(휴대폰은 뒤로 가기, mobile.js)로 닫는 창들. 새 창을 만들면 여기에도 */
var WINS = "dex stat cinfo inv smith job shop quest travel qlog party notice pach petw runew dgw dgrw secw safew".split(" ");
function winOpen() {
  return WINS.some(function (id) {
    return $(id).style.display === "block";
  });
}
function winClose() {
  dexToggle(false);
  $("setp").style.display = "none";
  $("stat").style.display = "none";
  $("cinfo").style.display = "none";
  $("petw").style.display = "none";
  $("runew").style.display = "none";
  $("dgw").style.display = "none";
  $("dgrw").style.display = "none";
  $("secw").style.display = "none";
  $("safew").style.display = "none";
  invEl.style.display = "none";
  $("smith").style.display = "none";
  $("job").style.display = "none";
  shop.style.display = "none";
  quest.style.display = "none";
  travel.style.display = "none";
  toggleQLog(false);
  toggleParty(false);
  toggleNotice(false);
  togglePach(false);
}
function resize() {
  var r = cv.getBoundingClientRect(),
    d = cvDPR(r);
  cv.width = r.width * d;
  cv.height = r.height * d;
  sc = cv.height / VIEW;
}
window.addEventListener("resize", resize);
resize();
window.addEventListener("keydown", function (e) {
  /* 스크립트가 만든 가짜 키 (macro.js). window에 바로 보낸 것은 이 함수가 먼저 받아서 여기서도 봄 */
  if (!e.isTrusted && !KB_SYN) return typeof mcInput === "function" ? mcInput(e) : undefined;
  if (e.target && e.target.tagName === "INPUT") return;
  if (document.activeElement && document.activeElement.tagName === "BUTTON") document.activeElement.blur();
  if (e.code === "Space") e.preventDefault();
  if (e.code === "KeyJ") {
    keys.j = true; /* 누르고 있으면 계속 공격 (update) */
    attack();
    return;
  }
  if (e.code === "KeyF" && pcNear()) {
    togglePach();
    return;
  }
  if (e.code === "KeyN") {
    toggleNotice();
    return;
  }
  if (e.code === "KeyF" && nearInn) {
    toggleInv();
    return;
  }
  if (e.code === "KeyF" && nearSmith) {
    toggleSmith();
    return;
  }
  if (e.code === "KeyF" && nearJob) {
    toggleJob();
    return;
  }
  if (e.code === "KeyF" && nearShop) {
    toggleShop();
    return;
  }
  if (e.code === "KeyF" && petNear) {
    petToggle();
    return;
  }
  if (e.code === "KeyF" && nearNpc) {
    toggleQuest();
    return;
  }
  if (e.code === "KeyF" && nearTravel) {
    toggleTravel();
    return;
  }
  if (e.code === "KeyF" && rsKey()) return;
  if (e.code === "KeyF" && lzKey()) return;
  if (e.code === "KeyF" && nearPortal) {
    usePortal(nearPortal);
    return;
  }
  var dg = /^(Digit|Numpad)([1-5])$/.exec(e.code);
  if (dg) {
    quickPotion(+dg[2] - 1);
    return;
  }
  if (e.code === "KeyQ") {
    skill();
    return;
  }
  if (e.code === "KeyE") {
    skill2(); /* 2차 전직 스킬 (job2.js) */
    return;
  }
  if (e.code === "KeyR") {
    skill3(); /* 3차 전직 궁극기 (job3.js) */
    return;
  }
  if (e.code === "KeyO") {
    toggleStat();
    return;
  }
  if (e.code === "KeyM") {
    if (!e.repeat) toggleInfo(); /* 내 정보 (status.js) */
    return;
  }
  if (e.code === "KeyI") {
    toggleInv();
    return;
  }
  if (e.code === "KeyP") {
    toggleQLog();
    return;
  }
  if (e.code === "KeyU") {
    toggleParty();
    return;
  }
  if (e.code === "KeyK") {
    if (!e.repeat) runeToggle(); /* 스킬 룬 창 (rune.js) */
    return;
  }
  if (e.code === "KeyB") {
    if (!e.repeat) dexToggle(); /* 도감 · 칭호 (dex-ui.js) */
    return;
  }
  if (e.code === "Escape") {
    if (!winOpen()) {
      toggleSet();
      return;
    }
    winClose();
  }
  var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  keys[k] = true;
  keys[keyOf(e)] = true;
  if (k.indexOf("Arrow") === 0) e.preventDefault();
});
/* 한글 입력 상태에서는 e.key가 'ㅈ'·'ㅁ'처럼 나와서 WASD가 안 먹었다 → 자판 위치(e.code)로도 기록 */
function keyOf(e) {
  return /^Key[A-Z]$/.test(e.code) ? e.code.slice(3).toLowerCase() : e.key;
}
window.addEventListener("keyup", function (e) {
  var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  keys[k] = false;
  keys[keyOf(e)] = false;
});
/* 창을 벗어나면(알림·다른 앱) 눌린 키를 모두 뗀 것으로 (계속 걸어가던 문제) */
window.addEventListener("blur", function () {
  for (var k in keys) keys[k] = false;
  atkHold = false;
});
/* 화면 클릭 이동은 없앰 (유저 2026.12.19 "클릭해서 이동하는 거 그냥 없애"). */
/* 공격 버튼: 누르고 있으면 계속 공격 */
var atkHold = false;
(function () {
  var b = document.getElementById("atk");
  b.addEventListener("pointerdown", function (e) {
    atkHold = true;
    attack();
    e.preventDefault();
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (ev) {
    b.addEventListener(ev, function () {
      atkHold = false;
    });
  });
  b.addEventListener("click", function () {
    attack();
  }); /* 키보드로 버튼을 누른 경우 */
})();
function pdir() {
  return Math.abs(P.face.x) > Math.abs(P.face.y)
    ? P.face.x < 0
      ? "left"
      : "right"
    : P.face.y < 0
      ? "back"
      : "front";
}
/* 손에 든 무기. 유저 2026.12.24 "무기들이 캐릭터 얼굴이나 몸 대부분을 가리지 않게" + "캐릭터한테서 좀 떨어져 있어 이상해":
   손 자리(turn.js TN_HAND)에 손잡이를 맞추고 바깥으로 기울임. 비스듬히 뒤 · 뒷모습과 위쪽 공격은 몸 뒤에 그림.
   활은 활대 가운데를 쥐고 시위가 바깥(시위가 몸 쪽이면 얼굴을 지나감). 왼쪽을 볼 때는 그림을 좌우로 뒤집음.
   [앞모습 기울기(0 = 바깥으로 눕힘, -1.57 = 세움), 옆모습, 뒷모습, 그림에서 손이 쥐는 곳(가로 0 손잡이 끝 ~ 1 날 끝), 세로] */
var WP_HOLD = {
  s: [-0.85, -0.55, -0.95, 0.12, 0.5] /* 검 · 단검 */,
  mag: [-1.05, -0.9, -1.1, 0.3, 0.5],
  nec: [-1.0, -0.85, -1.05, 0.3, 0.66],
  arc: [-1.5, -1.4, -1.55, 0.52, 1.02],
};
function drawWeapon(pass) {
  var w = curW();
  if (!w.s) return;
  var im = IMG[w.s],
    d = pdir(),
    H = WP_HOLD[w.cls] || WP_HOLD.s,
    bow = w.cls === "arc",
    p = apNow() /* 공격 모션 (pose.js) */,
    tn = tnNow(),
    fx = 1,
    fy = 1,
    grip = H[3],
    gy = 0.5,
    lit = 0,
    ox = 0,
    oy = 0,
    x,
    y,
    a,
    behind,
    arm = 0 /* 치켜든 팔을 그릴 쪽 (1 오른쪽 · -1 왼쪽) */,
    m;
  if (p) {
    /* 몸이 나가고 숙인 만큼 무기도 같이 */
    m = apOff(p);
    behind = apBend(p, tn ? tn.i : 2);
    ox = m[0] + Math.round(behind[0] * 0.6) * (tn ? tn.f : 1);
    oy = m[1] + behind[1];
  }
  if (p && p.w != null) {
    /* 휘두르기 · 겨누기: 보는 쪽(도는 중이면 도는 쪽)에서 w만큼 돌아간 각도. 팔은 덜 돌아감 */
    var a0 = p.v != null ? (P.face.x < -0.3 ? Math.PI - p.v : p.v) : bow ? P.aa || 0 : Math.atan2(P.face.y, P.face.x),
      W = p.w * P.ap.s * (bow && !p.sp && Math.cos(a0) < -0.3 ? -1 : 1) /* 활은 왼쪽을 봐도 위쪽 끝이 얼굴에서 멀어지게 */,
      r = (bow ? 14 : 9) + (p.e || 0),
      ha;
    if (p.sp) a0 = Math.atan2(P.face.y, P.face.x) + p.n * 0.785 * P.ap.s;
    ha = a0 + W * 0.55;
    a = bow ? a0 + W - Math.PI / 2 : a0 + W;
    if (bow) gy = 0.8;
    x = P.x + Math.cos(ha) * r;
    y = P.y - 3 + Math.sin(ha) * r * (p.v != null ? 1 : 0.7);
    if (!bow && Math.cos(a0) < -0.01) fy = -1;
    if (w.cls === "nec" && P.ap.s * fy > 0) fy = -fy; /* 낫은 날이 도는 쪽을 보게 */
    behind = p.v != null ? !!tn && tn.i > 2 : Math.sin(ha) < -0.45;
    if (!bow && !p.sp && Math.sin(a) < -0.45) {
      /* 날이 위를 보면: 얼굴 옆으로 빼고 팔을 그림 (얼굴을 가리거나 머리에 꽂힌 것처럼 안 보이게) */
      m = Math.cos(ha) < 0 ? -1 : 1;
      ha = behind ? 15 : 13;
      if (Math.abs(x - P.x) < ha) x = P.x + ha * m;
      if (y < P.y - 5) arm = m;
    }
  } else {
    var h = tnHandAt(tn, d); /* 그 각도의 손 자리 (turn.js) */
    fx = h[2];
    x = P.x + h[0];
    y = P.y + h[1];
    a = H[h[4] === 2 ? 1 : h[4] > 2 ? 2 : 0];
    gy = H[4];
    if (w.cls === "nec" || bow) fy = -1; /* 낫의 날 · 활시위가 바깥을 보게 */
    behind = h[3];
    if (p && p.h) {
      /* 정한 자리에 들기 (치켜들기 · 내려찍기) */
      x = P.x + p.h[0] * fx;
      y = P.y + p.h[1];
      a = p.h[2];
      behind = !!p.h[3] || (h[4] > 2 && a < 0.6);
      if (p.h[1] < -5) arm = fx;
    } else if (p && p.up) {
      /* 지팡이(마법사 · 힐러): 휘두르거나 찌르지 않고 세워 들어 올렸다 내리며 끝이 반짝임
         (유저 2026.12.24 "마법사는 공격 모션이 지팡이로 치는 느낌이 나서 이상해") */
      m = p.hi || 0;
      x += fx * (5 + Math.min(4, m * 0.5)) * p.up; /* 얼굴을 덜 가리게 앞으로 뻗음 */
      y -= (4 + m) * p.up;
      if (y < P.y - 5) arm = fx;
      a += (-1.42 - a) * p.up;
    }
    if (p) lit = p.k || 0;
  }
  x += ox;
  y += oy;
  if (arm) {
    /* 팔은 몸 뒤에: 머리카락 · 모자 · 방패 위에 막대처럼 얹히지 않게. 머리가 짧은 검사 · 암살자의 앞모습만 몸 앞에 */
    m = tn && tn.i > 2;
    if (pass === (m || (P.job !== "war" && P.job !== "ass") ? 0 : 1)) apArm(Math.round(P.x + ox + 9 * arm), Math.round(P.y + oy - 7), Math.round(x), Math.round(y));
    if (behind && pass && !m) tnFist(x, y);
  }
  if (behind !== (pass === 0)) return;
  g.save();
  g.translate(Math.round(x), Math.round(y));
  if (fx < 0) g.scale(-1, 1);
  g.rotate(a);
  if (fy < 0) g.scale(1, -1);
  var q = w.ws || 1;
  g.drawImage(
    im,
    -Math.round(im.width * grip * q),
    -Math.round(im.height * gy * q),
    im.width * q,
    im.height * q,
  );
  if (bow) apArrow(p, im, gy, q);
  g.restore();
  if (!behind || (arm && m)) tnFist(x, y);
  if (lit && im.width) wandLit(x + Math.cos(a) * im.width * q * 0.52 * fx, y + Math.sin(a) * im.width * q * 0.52, lit);
}
/* 주문을 쏠 때 지팡이 끝의 빛: 도트만 (예전의 옅은 동그라미는 가장자리가 뿌예서 도트와 안 어울렸음).
   작은 십자 별 + 끝으로 모여드는 점 네 개 */
function wandLit(x, y, k) {
  var c = P.job === "hea" ? ["#7fdc8a", "#d6ffd2"] : P.job === "nec" ? ["#a86ae0", "#e9c9ff"] : ["#9a8cf0", "#dcd6ff"],
    n = k > 0.9 ? 3 : k > 0.5 ? 2 : 1,
    r = 9 - (Math.floor(AP_T * 16) % 4) * 2;
  x = Math.round(x);
  y = Math.round(y);
  g.fillStyle = c[0];
  g.fillRect(x - n, y, n * 2 + 1, 1);
  g.fillRect(x, y - n, 1, n * 2 + 1);
  if (k > 0.5 && r > 3) {
    g.fillRect(x - r, y - 2, 1, 1);
    g.fillRect(x + r, y + 2, 1, 1);
    g.fillRect(x + 2, y - r, 1, 1);
    g.fillRect(x - 2, y + r, 1, 1);
  }
  g.fillStyle = c[1];
  g.fillRect(x - 1, y - 1, 3, 3);
  g.fillStyle = "#fff";
  g.fillRect(x, y - 1, 1, 3);
  g.fillRect(x - 1, y, 3, 1);
}
var CCX = 0,
  CCY = 0;
function dT(t) {
  if (Math.abs(t[0] - CCX) > 560 || Math.abs(t[1] - CCY) > 380) return;
  var im = IMG[typeof t[2] === "string" ? t[2] : "t" + t[2]];
  var x = Math.round(t[0] - im.width / 2),
    y = Math.round(t[1] + (t[4] === undefined ? 14 : t[4]) - im.height);
  edgeRim(t, im, x, y); /* 가까운 막는 장식 테두리 (edge.js) */
  g.drawImage(im, x, y);
}
var GP = ["g0", "g1", "g2", "g3", "g4", "g5", "g6", "g7"],
  GF = ["f0", "f1", "f2", "f3", "f4"];
function hs(x, y) {
  return ((x * 73856093) ^ (y * 19349663)) >>> 0;
}
function gtile(x, y) {
  var h = hs(x, y),
    r = h % 100;
  if (r < 8) return GF[(h >>> 7) % 5];
  if (r < 28) return GP[4 + ((h >>> 7) % 4)];
  return GP[(h >>> 7) % 4];
}
var PC = document.createElement("canvas");
PC.width = PLAZA.w;
PC.height = PLAZA.h;
(function () {
  var c = PC.getContext("2d");
  c.fillStyle = "#a8966e";
  c.fillRect(0, 0, PC.width, PC.height);
  var sd = 7;
  function r() {
    sd = (sd * 16807) % 2147483647;
    return sd / 2147483647;
  }
  for (var y = 0; y < PC.height; y += 16) {
    var x = -r() * 20;
    while (x < PC.width) {
      var w = 18 + r() * 16;
      c.fillStyle = "hsl(42," + (34 + r() * 8) + "%," + (68 + r() * 9) + "%)";
      c.fillRect(Math.round(x) + 1, y + 1, Math.round(w) - 2, 14);
      x += w;
    }
  }
})();
function drawGround(cx, cy, vw, vh) {
  var z = zoneOf(P.x, P.y);
  if (z.id === "h" || z.id === "r") return drawHub(z, cx, cy, vw, vh);
  if (z.id !== "a" && z.id !== "sb" && z.id !== "sr" && z.id !== "na") return drawZone(z, cx, cy, vw, vh);
  return drawTown(cx, cy, vw, vh, z);
}
/* 슬라임 초원 3곳 바닥: 같은 풀 타일 + 색(파랑 = 푸른 저녁빛, 빨강 = 붉은 노을빛) */
/* 고블린 숲 3곳 색: 칼 고블린 = 어두운 보랏빛 밤 숲, 오크 = 붉은 흙먼지 */
/* 스켈레톤 궁수 던전 = 보랏빛, 거대 스켈레톤 던전 = 붉은 잿빛 */
/* 골렘 유적 3곳 색: 흑요석 = 어두운 보랏빛, 푸른 균열 = 푸른빛 */
var GL_TINT = { ga: "rgba(50,20,80,.26)", gn: "rgba(30,70,200,.17)" };
var SK_TINT = { sa: "rgba(90,30,140,.2)", sg: "rgba(150,40,20,.17)" };
var GB_TINT = { gk: "rgba(50,20,90,.24)", go: "rgba(150,60,20,.2)" };
var SL_TINT = { sb: "rgba(40,80,240,.2)", sr: "rgba(255,70,30,.19)" };
function drawTown(cx, cy, vw, vh, z) {
  var x0 = Math.max(z.x >> 5, Math.floor(cx / 32)),
    y0 = Math.max(z.y >> 5, Math.floor(cy / 32)),
    x1 = Math.min((z.x + z.w) >> 5, Math.ceil((cx + vw) / 32)),
    y1 = Math.min((z.y + z.h) >> 5, Math.ceil((cy + vh) / 32));
  tileChunks(z, x0, y0, x1, y1, function (ax, ay, bx, by) {
    for (var ty = ay; ty < by; ty++)
      for (var tx = ax; tx < bx; tx++) tcImg(IMG[gtile(tx, ty)], tx * 32, ty * 32);
  });
  if (SL_TINT[z.id]) {
    g.fillStyle = SL_TINT[z.id];
    g.fillRect(z.x, z.y, z.w, z.h);
  }
}
function drawHub(z, cx, cy, vw, vh) {
  var im = IMG[z.id === "r" ? "restbg" : "hubbg"];
  if (!im || !im.complete || !im.naturalWidth) return;
  var x0 = Math.max(z.x, Math.floor(cx)),
    y0 = Math.max(z.y, Math.floor(cy)),
    x1 = Math.min(z.x + z.w, Math.ceil(cx + vw)),
    y1 = Math.min(z.y + z.h, Math.ceil(cy + vh));
  if (x1 > x0 && y1 > y0) g.drawImage(im, x0 - z.x, y0 - z.y, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
}
function hubLabel() {
  var z = zoneOf(P.x, P.y);
  if (LVZ[z.id]) return lvLabel(z.id);
  if (z.id === "nd") return P.safe ? "골렘 유적 야영지 (안전지대)" : "골렘 유적 (Lv.181~200)";
  if (z.id === "ga") return P.safe ? "흑요석 유적 야영지 (안전지대)" : "흑요석 골렘 유적 (Lv.201~220)";
  if (z.id === "gn") return P.safe ? "푸른 균열 유적 야영지 (안전지대)" : "푸른 균열 골렘 유적 (Lv.221~240)";
  if (z.id === "na") return P.safe ? "초록 슬라임 야영지 (안전지대)" : "초록 슬라임 초원 (Lv.1~20)";
  if (z.id === "nb") return P.safe ? "고블린 야영지 (안전지대)" : "고블린 숲 (Lv.61~80)";
  if (z.id === "nc") return P.safe ? "묘지 야영지 (안전지대)" : "스켈레톤 던전 (Lv.121~140)";
  if (z.id === "sb") return P.safe ? "파랑 슬라임 야영지 (안전지대)" : "파랑 슬라임 초원 (Lv.21~40)";
  if (z.id === "sr") return P.safe ? "빨강 슬라임 야영지 (안전지대)" : "빨강 슬라임 초원 (Lv.41~60)";
  if (z.id === "gk") return P.safe ? "칼 고블린 야영지 (안전지대)" : "칼 고블린 숲 (Lv.81~100)";
  if (z.id === "go") return P.safe ? "오크 야영지 (안전지대)" : "오크 숲 (Lv.101~120)";
  if (z.id === "sa") return P.safe ? "궁수 던전 야영지 (안전지대)" : "스켈레톤 궁수 던전 (Lv.141~160)";
  if (z.id === "sg") return P.safe ? "거대 스켈레톤 야영지 (안전지대)" : "거대 스켈레톤 던전 (Lv.161~180)";
  return z.id === "h"
    ? "마을 광장"
    : z.id === "r"
      ? "음식점 · 만남의 광장"
      : z.id === "l"
        ? lzInRoom(P.x, P.y)
          ? "용암 드래곤의 둥지 (보스 Lv.400)"
          : "용암 지대 · 첫 번째 차원"
        : z.id === "c"
          ? P.y >= 960
            ? "해골 왕의 왕좌 (보스 Lv.180)"
            : "보스방 통로"
          : z.id === "b"
            ? P.y >= 960
              ? "고블린 족장의 전쟁터 (보스 Lv.120)"
              : "보스방 통로"
            : "마을";
}
function drawHubFx(t) {
  var z = zoneOf(P.x, P.y);
  drawRSOwner();
  if (z.id === "r") {
    glow(317, 3260, 99 * (0.9 + 0.1 * Math.sin(t / 120)), "255,150,60", 0.22);
  }
  g.textAlign = "center";
  g.lineWidth = 3;
  g.strokeStyle = "rgba(0,0,0,.6)";
  if (z.id === "h") {
    HB.forEach(function (b) {
      if (Math.abs(b.x - P.x) > 560 || Math.abs(b.y - P.y) > 380) return;
      if (HB_NL.indexOf(b.k) < 0) lbl(b.l, b.x, b.y + 16, 12, "#fff"); /* 문 앞에 사람 · 포탈 이름이 있는 집은 빼고 (town.js) */
    });
    lbl("광장", HUB.cx, HUB.cy - 92, 12, "#ffe9a8");
  } else if (z.id.charAt(0) === "e" && z.id.length === 2) {
    g.font = "22px DungGeunMo, sans-serif";
    g.fillStyle = "#ffd0a0";
    g.strokeText("보스방 (준비중)", z.x + z.w / 2, z.y + z.h / 2);
    g.fillText("보스방 (준비중)", z.x + z.w / 2, z.y + z.h / 2);
  }
}
function zoneOf(x, y) {
  for (var i = ZONES.length - 1; i >= 0; i--) {
    var z = ZONES[i];
    if (x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h) return z;
  }
  return ZONES[0];
}
function camOf(cw, ch) {
  var z = zoneOf(P.x, P.y),
    vw = cw / sc,
    vh = ch / sc,
    cx = Math.min(Math.max(P.x - vw / 2, z.x), z.x + z.w - vw),
    cy = Math.min(Math.max(P.y - vh / 2, z.y), z.y + z.h - vh);
  if (vw > z.w) cx = z.x + (z.w - vw) / 2;
  if (vh > z.h) cy = z.y + (z.h - vh) / 2;
  CCX = cx + vw / 2;
  CCY = cy + vh / 2;
  return [cx, cy];
}
/* 방어력 효과: 받는 피해 × 100/(100 + 방어 × K). 유저 "고렙 몬스터들이 너무 쉬움" → 사냥터는 K 6 → 2.
   보스방·결투는 그 숫자로 맞춰 둔 밸런스라 6 그대로 */
var DEF_K = 2,
  DEF_K_BOSS = 6;
function defK() {
  if (typeof duelOn === "function" && duelOn())
    return DEF_K; /* 결투 = 사냥터와 같게 (duel.js DUEL_JOB과 같이 맞춤) */
  return bossHere() ? DEF_K_BOSS : DEF_K;
}
/* 보스방에서 넘치는 방어 (유저 2026.12.27 "보스 넘 약해짐 체력만 많지 공격은 방어구 좀 맞추면 딱히 안아픔"):
   방어가 두 배면 피해가 반이라 장비를 맞추면 한 대에 3~5%만 닳았음 → 그 보스 레벨의 기준 방어(BOSS_D0, 그 레벨 사냥터 장비 +5쯤)까지는
   그대로, 그 위로는 BOSS_OVER만큼만 셈. 보스마다 공격력 배율은 main.js BOSS_DMG */
var BOSS_OVER = 0.35;
function bossDef(d, lv) {
  var d0 = 8 + 0.3 * lv; /* BOSS_D0 */
  return d <= d0 ? d : d0 + (d - d0) * BOSS_OVER;
}
/* 받는 피해 식의 방어 × K */
function defEff() {
  var k = defK(),
    B = k === DEF_K_BOSS && bossHere();
  return (B ? bossDef(defTot(), B.lv) : defTot()) * k;
}
/* 내가 서 있는 보스방의 보스(MT 줄). 보스방이 아니면 null */
function bossHere() {
  if (typeof lzInRoom === "function" && lzInRoom(P.x, P.y)) return MT.ldr;
  for (var t in MT) {
    var z = MT[t].boss && SZ[MT[t].z];
    if (z && P.x > z.x && P.x < z.x + z.w && P.y > z.y && P.y < z.y + z.h) return MT[t];
  }
  return null;
}
/* 레벨 차이 피해 (유저 2026.12.19 "레벨 차이 많이 날수록 사냥터 몬스터들 공격력 올라가게"):
   내가 서 있는 사냥터(일반 몬스터 활동 범위 SZ) 몬스터 레벨이 내 레벨보다 LVD_FREE 넘게 높으면
   1레벨마다 받는 피해 +LVD_PER, 최대 ×LVD_MAX. 결투는 그대로. 맞는 사람 화면에서 셈(원격 피해도 hurt를 거침) */
var LVD_FREE = 10,
  LVD_PER = 0.02,
  LVD_MAX = 5,
  /* 보스방 (유저 2026.12.24 "800렙이 1750렙 꺼 맞아도 4분의 1 밖에 안 닳음"): 보스마다 레벨 폭이 달라서 비율로.
     내 레벨이 보스 레벨의 80%보다 낮으면 1%p마다 +4% (보스의 70% ×1.4 · 50% ×2.2 · 30% ×3) */
  LVD_BF = 0.8,
  LVD_BP = 4;
function lvDiffMul() {
  if (typeof duelOn === "function" && duelOn()) return 1;
  var B = bossHere();
  if (B) return 1 + Math.max(0, LVD_BF - P.lv / B.lv) * LVD_BP;
  var lv = 0;
  for (var t in MT) {
    var m = MT[t];
    if (m.boss || m.nor || t === "duelp") continue;
    var z = SZ[m.z];
    if (z && P.x > z.x && P.x < z.x + z.w && P.y > z.y && P.y < z.y + z.h && m.lv > lv) lv = m.lv;
  }
  var d = lv - P.lv - LVD_FREE;
  return d > 0 ? Math.min(LVD_MAX, 1 + d * LVD_PER) : 1;
}
/* 은신 중(암살자 궁극기)에는 사냥터 몬스터 공격이 모두 빗나감 (유저 2026.12.22 "때리고 은신하면 은신해도 날 막 때림":
   은신 전에 시작한 공격·날아오던 투사체·다른 사람 화면에서 보낸 피해가 그대로 들어왔음).
   보스방·결투는 그대로 맞음 (보스는 은신한 사람을 안 노리고 마지막에 본 자리를 때림, net.js bossRun) */
function hidMiss() {
  return P.hid3 > 0 && !(typeof duelOn === "function" && duelOn()) && defK() !== DEF_K_BOSS;
}
function hurt(n) {
  if (P.dead || DEV.god || P.asc || hidMiss()) return; /* P.asc = 그림자 연격 중 (job2.js) */
  P.nd = 0;
  n *= lvDiffMul();
  if (P.job === "ass" && Math.random() < ASS_EV) {
    fx.push({ x: P.x, y: P.y - 16, t: 0.7, s: "회피!", c: "#d6a3ff" });
    return;
  }
  if (P.job === "war") n *= WAR_DR;
  n *= grdDr(); /* 수호기사 패시브 · 방패 막기 · 성역 (guardian.js) */
  n *= 1 - setBon("dr"); /* 세트 효과: 받는 피해 감소 */
  n = Math.max(1, Math.round((n * 100) / (100 + defEff())));
  grdTook(n);
  P.hp -= n;
  P.hit = 0.15;
  P.hfx = 1;
  fx.push({ x: P.x, y: P.y - 16, t: 0.7, s: "-" + n, c: "#ff8a7a" });
  if (P.hp <= 0) die();
}

var quakes = [],
  shk = 0;
function inEll(px, py, cx, cy, rx, ry) {
  var a = (px - cx) / (rx + 5),
    b = (py - cy) / (ry + 3);
  return a * a + b * b < 1;
}
/* 보스 이동: 막히면 옆으로 비켜 돌아감(장애물·담장에 끼지 않게) */
function bossMove(m, dt, noSlide) {
  var z = m.z;
  function ok(x, y) {
    return x > z.x && x < z.x + z.w && y > z.y && y < z.y + z.h && !mobBlocked(x, y, m.r);
  }
  var ox = m.x,
    oy = m.y,
    nx = m.x + m.vx * dt,
    ny = m.y + m.vy * dt;
  if (ok(nx, m.y)) m.x = nx;
  if (ok(m.x, ny)) m.y = ny;
  var want = Math.hypot(m.vx, m.vy) * dt;
  if (noSlide || want < 0.01 || Math.hypot(m.x - ox, m.y - oy) > want * 0.35) return;
  /* 거의 못 움직였으면: 진행 방향을 조금씩 틀어 빠져나갈 길을 찾음 (지난번 방향 우선) */
  var a0 = Math.atan2(m.vy, m.vx),
    sd = m.slide || 1,
    angs = [0.6, 1.1, 1.6, 2.2];
  for (var i = 0; i < angs.length * 2; i++) {
    var s = (i % 2 ? -sd : sd) * angs[i >> 1],
      tx = ox + Math.cos(a0 + s) * want,
      ty = oy + Math.sin(a0 + s) * want;
    if (ok(tx, ty)) {
      m.x = tx;
      m.y = ty;
      m.slide = s > 0 ? 1 : -1;
      return;
    }
  }
  /* 이미 장애물과 겹친 상태면(드문 경우) 겹친 것을 무시하고 밀어냄 */
  if (mobBlocked(ox, oy, m.r) && nx > z.x && nx < z.x + z.w && ny > z.y && ny < z.y + z.h) {
    m.x = nx;
    m.y = ny;
  }
}
function bossAI(m, dt, pin, d, dx, dy) {
  if (m.hp < m.max * 0.5 && !m.enr) {
    m.enr = true;
    fx.push({ x: m.x, y: m.y - 120, t: 2.2, s: "수호자가 분노했다!", c: "#ff7a6a" });
    shk = Math.max(shk, 10);
  }
  m.cd1 -= dt;
  m.cd2 -= dt;
  m.cd3 -= dt;
  m.cd4 = (m.cd4 == null ? 5 : m.cd4) - dt;
  m.vx = 0;
  m.vy = 0;
  if (!pin) {
    m.st = "idle";
    bossIdleHeal(m, dt); /* 아무도 방에 없을 때만 천천히 회복 (net.js) */
    if (m.hp >= m.max) m.enr = false;
    var hx = 5360 - m.x,
      hy = 420 - m.y,
      hd = Math.hypot(hx, hy);
    if (hd > 6) {
      m.vx = (hx / hd) * m.sp;
      m.vy = (hy / hd) * m.sp;
      bossMove(m, dt);
    }
    return;
  }
  var en = m.enr;
  if (m.st === "idle" || m.st === "chase") {
    if (m.cd2 <= 0) {
      m.st = "w2";
      m.tT = m.tm = en ? 1.5 : 1.8;
      return;
    }
    if (m.cd3 <= 0) {
      m.st = "w3";
      m.tT = m.tm = 1.3;
      m.cd3 = en ? 3.8 : 6;
      var nr = en ? 10 : 6;
      for (var i = 0; i < nr; i++) {
        var a = Math.random() * 6.28,
          rr = i === 0 ? 0 : rnd(40, 160),
          tt = 1.6 + i * 0.12;
        quakes.push({
          x: P.x + Math.cos(a) * rr,
          y: P.y + Math.sin(a) * rr * 0.7,
          t: tt,
          T: tt,
          dmg: Math.round(m.dmg * 0.6),
        });
      }
      return;
    }
    if (m.cd4 <= 0 && d > m.r + P.r + 60) {
      m.st = "w4";
      m.tT = m.tm = en ? 0.9 : 1.1;
      m.cd4 = en ? 4 : 5.5;
      return;
    }
    if (d < m.r + P.r + 34) {
      if (m.cd1 <= 0) {
        m.st = "w1";
        m.tT = m.tm = en ? 1 : 1.2;
        return;
      }
      m.st = "idle";
    } else {
      var sp = m.sp * (en ? 1.35 : 1);
      m.vx = (dx / d) * sp;
      m.vy = (dy / d) * sp;
      m.st = "chase";
      bossMove(m, dt);
    }
    return;
  }
  m.tm -= dt;
  if (m.st === "w1" && m.tm <= 0) {
    var SR = en ? 108 : 92;
    rings.push({ x: m.x, y: m.y + 10, r: SR, t: 0.45, T: 0.45, c: "255,200,110" });
    bHitAll(function (x, y) { return inEll(x, y + 12, m.x, m.y + 10, SR, SR * 0.55); }, m.dmg, 3); // prettier-ignore
    shk = Math.max(shk, 7);
    gWaves(m, 0, 0, en ? 12 : 8);
    gWaves(m, en ? Math.PI / 12 : Math.PI / 8, en ? 0.4 : 0.6, en ? 12 : 8); /* 두 번째 물결: 첫 줄 사이로 */
    m.st = "a1";
    m.tT = m.tm = 0.45;
    m.cd1 = en ? 1.2 : 1.8;
  } else if (m.st === "w4" && m.tm <= 0) {
    rings.push({ x: m.x, y: m.y + 10, r: 90, t: 0.45, T: 0.45, c: "120,240,255" });
    shk = Math.max(shk, 10);
    gWaves(m, m.wa || 0, 0, en ? 12 : 8);
    if (en) gWaves(m, (m.wa || 0) + Math.PI / 12, 0.5, 12);
    m.st = "a2";
    m.tT = m.tm = 0.5;
  } else if (m.st === "w2" && m.tm <= 0) {
    var NR = en ? 165 : 140;
    rings.push({ x: m.x, y: m.y + 10, r: NR, t: 0.6, T: 0.6, c: "120,240,255" });
    rings.push({ x: m.x, y: m.y + 10, r: NR * 0.6, t: 0.4, T: 0.4, c: "120,240,255" });
    bHitAll(function (x, y) { return inEll(x, y + 12, m.x, m.y + 10, NR, NR * 0.55); }, Math.round(m.dmg * 1.4), 3); // prettier-ignore
    shk = Math.max(shk, 12);
    m.st = "a2";
    m.tT = m.tm = 0.6;
    m.cd2 = en ? 4.5 : 7;
  } else if ((m.st === "a1" || m.st === "a2" || m.st === "w3") && m.tm <= 0) {
    m.st = "rec";
    m.tT = m.tm = 0.35;
  } else if (m.st === "rec" && m.tm <= 0) m.st = "idle";
}
/* 골렘: 땅을 찍으면 사방으로 뻗어나가는 충격파 */
var gw = [],
  GW_HIT = 40, // 수정 충격파 맞는 반경 (예전 28)
  GW_SC = 1.15; // 수정 그림 크기 배율 (예전 0.55)
function gWaves(m, off, delay, n) {
  m.wa = off;
  for (var i = 0; i < n; i++) {
    var a = off + (i * 6.283) / n;
    gw.push({
      ox: m.x,
      oy: m.y + 10,
      a: a,
      d: 0,
      t: -delay,
      sp: 330,
      max: 560,
      hit: false,
      dmg: Math.round(m.dmg * 0.8),
    });
  }
}
function gwTick(dt) {
  gw.forEach(function (w) {
    w.t += dt;
    if (w.t < 0 || w.done) return;
    w.d += w.sp * dt;
    var x = w.ox + Math.cos(w.a) * w.d,
      y = w.oy + Math.sin(w.a) * w.d * 0.62;
    if (w.d > w.max || blocked(x, y - 10, 2)) {
      w.done = true;
      w.fade = 0.35;
      return;
    }
    if (!w.hit && !P.dead && Math.hypot(P.x - x, (P.y + 12 - y) / 0.7) < GW_HIT) {
      w.hit = true;
      hurt(w.dmg);
      if (!P.dead) applySlow(1.5);
    }
  });
  gw.forEach(function (w) {
    if (w.done) w.fade -= dt;
  });
  gw = gw.filter(function (w) {
    return !w.done || w.fade > 0;
  });
}
function quakeTick(dt) {
  gwTick(dt);
  quakes.forEach(function (q) {
    q.t -= dt;
    if (q.t <= 0 && !q.done) {
      q.done = true;
      rings.push({ x: q.x, y: q.y, r: 46, t: 0.35, T: 0.35, c: "210,190,150" });
      shk = Math.max(shk, 3);
      if (!P.dead && inEll(P.x, P.y + 12, q.x, q.y, 46, 46 * 0.8)) hurt(q.dmg);
    }
  });
  quakes = quakes.filter(function (q) {
    return q.t > -0.05;
  });
}
function drawBoss(m) {
  var t = performance.now(),
    A = IMG.batlas,
    fi = 0,
    bob = 0,
    pp = 0,
    x = Math.round(m.x),
    y = Math.round(m.y + 12);
  g.fillStyle = "rgba(0,0,0,.3)";
  g.beginPath();
  g.ellipse(x, y, 54, 16, 0, 0, 6.28);
  g.fill();
  if (m.enr) glow(m.x, m.y, 110, "255,60,40", 0.2 + 0.06 * Math.sin(t / 140));
  if (m.st === "w1") {
    pp = 1 - m.tm / m.tT;
    var SR = m.enr ? 108 : 92;
    g.fillStyle = "rgba(255,150,60," + (0.1 + 0.18 * pp) + ")";
    g.beginPath();
    g.ellipse(m.x, m.y + 10, SR, SR * 0.55, 0, 0, 6.28);
    g.fill();
    g.strokeStyle = "rgba(255,190,90,.85)";
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(m.x, m.y + 10, SR * pp, SR * pp * 0.55, 0, 0, 6.28);
    g.stroke();
    fi = pp < 0.55 ? 8 : 9;
  } else if (m.st === "a1") fi = m.tm > 0.2 ? 10 : 11;
  else if (m.st === "w2") {
    pp = 1 - m.tm / m.tT;
    var NR = m.enr ? 165 : 140;
    g.fillStyle = "rgba(80,220,255," + (0.08 + 0.16 * pp) + ")";
    g.beginPath();
    g.ellipse(m.x, m.y + 10, NR, NR * 0.55, 0, 0, 6.28);
    g.fill();
    g.strokeStyle = "rgba(120,240,255,.85)";
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(m.x, m.y + 10, NR * pp, NR * pp * 0.55, 0, 0, 6.28);
    g.stroke();
    fi = pp < 0.5 ? 12 : 13;
  } else if (m.st === "a2") fi = 13;
  else if (m.st === "w3") fi = 9;
  else if (m.st === "w4") {
    pp = 1 - m.tm / m.tT;
    fi = pp < 0.5 ? 12 : 13;
  } else if (Math.abs(m.vx) + Math.abs(m.vy) > 8) fi = Math.floor(t / (m.enr ? 95 : 125)) & 7;
  else {
    fi = 0;
    bob = Math.sin(t / 380) * 1.5;
  }
  if (!A || !A.complete || !A.naturalWidth) return;
  g.globalAlpha = m.flash > 0 ? 0.7 : 1;
  sunAdd(A, x, y, bob, false, 1, [fi * 224, 0, 224, 215, 112, 160], m);
  g.drawImage(A, fi * 224, 0, 224, 215, x - 112, Math.round(y - 160 - bob), 224, 215);
  g.globalAlpha = 1;
}
function drawBossFx(t) {
  mobs.forEach(function (m) {
    if (m.type !== "boss" || m.dead) return;
    var tel = m.st === "w4" ? 1 - m.tm / m.tT : m.st === "w1" ? (1 - m.tm / m.tT) * 0.6 : 0;
    if (!tel) return;
    var n = m.st === "w4" && m.enr ? 12 : 8,
      off = m.st === "w4" ? m.wa || 0 : 0;
    g.save();
    g.strokeStyle = "rgba(120,240,255," + (0.15 + 0.45 * tel) + ")";
    g.lineWidth = 3;
    g.setLineDash([10, 8]);
    for (var i = 0; i < n; i++) {
      var a = off + (i * 6.283) / n,
        L = 560 * Math.min(1, tel * 1.4);
      g.beginPath();
      g.moveTo(m.x, m.y + 10);
      g.lineTo(m.x + Math.cos(a) * L, m.y + 10 + Math.sin(a) * L * 0.62);
      g.stroke();
    }
    g.restore();
  });
  gw.forEach(function (w) {
    if (w.t < 0) return;
    var x = w.ox + Math.cos(w.a) * w.d,
      y = w.oy + Math.sin(w.a) * w.d * 0.62,
      al = w.done ? Math.max(0, w.fade / 0.35) : 1;
    g.strokeStyle = "rgba(20,30,40," + 0.55 * al + ")";
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(w.ox, w.oy);
    g.lineTo(x, y);
    g.stroke();
    g.strokeStyle = "rgba(120,240,255," + 0.7 * al + ")";
    g.lineWidth = 4;
    g.stroke();
    var im = IMG.rn_crys;
    if (im && im.complete && !w.done) {
      var s = GW_SC + 0.12 * Math.sin(t / 40 + w.a * 3);
      g.globalAlpha = al;
      g.drawImage(
        im,
        Math.round(x - (im.width * s) / 2),
        Math.round(y - im.height * s + 10),
        Math.round(im.width * s),
        Math.round(im.height * s),
      );
      g.globalAlpha = 1;
    }
  });
  var pl = 0.8 + 0.2 * Math.sin(t / 420);
  glow(5360, 420, 170 * pl, "90,230,255", 0.17);
  glow(5020, 330, 60, "255,170,70", 0.3);
  glow(5020, 484, 60, "255,170,70", 0.3);
  glow(5035, 80, 50, "110,230,255", 0.22);
  glow(5685, 80, 50, "110,230,255", 0.22);
  glow(5035, 738, 50, "110,230,255", 0.22);
  glow(5685, 738, 50, "110,230,255", 0.22);
  if (Math.abs(P.x - 4900) < 560 && Math.abs(P.y - 420) < 380) {
    g.textAlign = "center";
    g.font = "12px DungGeunMo, sans-serif";
    g.lineWidth = 3;
    g.strokeStyle = "rgba(0,0,0,.7)";
    g.fillStyle = "#ff9d8c";
    g.strokeText("보스방", 4845, 340);
    g.fillText("보스방", 4845, 340);
  }
  quakes.forEach(function (q) {
    var p = 1 - Math.max(0, q.t) / q.T;
    g.fillStyle = "rgba(255,90,60," + (0.12 + 0.22 * p) + ")";
    g.beginPath();
    g.ellipse(q.x, q.y, 46, 46 * 0.8, 0, 0, 6.28);
    g.fill();
    g.strokeStyle = "rgba(255,170,120,.85)";
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(q.x, q.y, 46 * p, 46 * p * 0.8, 0, 0, 6.28);
    g.stroke();
  });
}
function drawMob(m) {
  if (m.type === "boss") {
    drawBoss(m);
    return;
  }
  if (LVM[m.type]) {
    lvDrawMob(m);
    return;
  }
  if (LDM[m.type]) {
    ldDrawMin(m);
    return;
  }
  var gbob = 0,
    t = performance.now(),
    mv = Math.abs(m.vx) + Math.abs(m.vy) > 8,
    f = Math.floor(t / 150 + m.x / 20) & 3,
    im,
    flip = false,
    ty = m.type,
    face = m.vx < -2 ? -1 : m.vx > 2 ? 1 : P.x < m.x ? -1 : 1;
  if (ty === "golem1" || ty === "golem2" || ty === "golem3") {
    var g2 = ty === "golem2",
      g3 = ty === "golem3",
      sr = GL_SR[ty];
    if (m.wind > 0) {
      var pp = 1 - m.wind / 0.7;
      g.fillStyle = g3
        ? "rgba(70,120,255," + (0.1 + 0.14 * pp) + ")"
        : g2
          ? "rgba(80,220,255," + (0.1 + 0.14 * pp) + ")"
          : "rgba(255,150,60," + (0.1 + 0.14 * pp) + ")";
      g.beginPath();
      g.ellipse(m.x, m.y + 10, sr, sr * 0.55, 0, 0, 6.28);
      g.fill();
      g.strokeStyle = g3 ? "rgba(130,170,255,.8)" : g2 ? "rgba(120,240,255,.75)" : "rgba(255,190,90,.75)";
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(m.x, m.y + 10, sr * pp, sr * pp * 0.55, 0, 0, 6.28);
      g.stroke();
      im = IMG[g3 ? "g3_wind" : g2 ? "go_idle2" : pp < 0.5 ? "gm_wind" : "gm_up"];
    } else if (m.atk > 0) im = IMG[g3 ? "g3_slam" : g2 ? "go_slam" : "gm_slam"];
    else if (g3) {
      /* 새 골렘 그림: 걷기는 오른쪽을 봄, 가만히는 정면 */
      if (m.flash > 0) im = IMG.g3_hit;
      else if (mv) {
        im = IMG["g3_1_" + (Math.floor(t / 110 + m.x / 31) % 8)];
        flip = face < 0;
      } else im = IMG["g3_0_" + (Math.floor(t / 180 + m.x / 29) % 7)];
    } else {
      im = IMG[g2 ? "go_idle" : "gm_idle"];
      if (mv) gbob = Math.abs(Math.sin(t / 160)) * 3;
    }
  } else if (ty === "slime") im = IMG["sl" + [0, 1, 2, 1][Math.floor(t / 200 + m.x / 16) & 3]];
  else if (ty === "gknife" || ty === "orc") {
    var gk_ = ty === "gknife" ? "gk" : "go",
      ar = gk_ === "gk" ? 3 : 2,
      hr = gk_ === "gk" ? 4 : 3;
    flip = face < 0; /* 그림은 오른쪽을 봄 */
    if (m.atk > 0)
      im =
        IMG[
          gk_ +
            "_" +
            ar +
            "_" +
            Math.min(GTN[gk_][ar] - 2, 1 + Math.floor((1 - m.atk / 0.4) * (GTN[gk_][ar] - 2)))
        ];
    else if (m.flash > 0) im = IMG[gk_ + "_" + hr + "_" + (gk_ === "gk" ? 1 : 0)];
    else if (mv) im = IMG[gk_ + "_1_" + (Math.floor(t / 90 + m.x / 31) % GTN[gk_][1])];
    else {
      im = IMG[gk_ + "_0_" + (Math.floor(t / 170 + m.x / 29) % 5)];
      flip = false;
    }
  } else if (ty === "sgiant") {
    flip = face < 0; /* 그림은 오른쪽을 봄 */
    if (m.atk > 0) im = IMG["sg_2_" + Math.min(7, Math.floor((1 - m.atk / 0.4) * 8))];
    else if (m.flash > 0) im = IMG.sg_4_0;
    else if (mv) im = IMG["sg_1_" + (Math.floor(t / 100 + m.x / 31) % 8)];
    else im = IMG["sg_0_" + (Math.floor(t / 170 + m.x / 29) % 7)];
  } else if (ty === "bslime" || ty === "rslime") {
    var sc_ = ty.charAt(0);
    if (m.atk > 0) {
      im = IMG["sl" + sc_ + "_2_" + (SLC_N[sc_][2] >> 1)];
      flip = face > 0; /* 덮치는 그림은 왼쪽을 봄 */
    } else if (m.flash > 0) im = IMG["sl" + sc_ + "_4_1"];
    else im = IMG["sl" + sc_ + "_0_" + (Math.floor(t / (mv ? 95 : 140) + m.x / 23) % 6)];
  } else if (ty === "goblin" || ty === "gbmin") {
    if (m.atk > 0) im = IMG.ga;
    else if (mv && Math.abs(m.vx) > Math.abs(m.vy)) {
      im = IMG["gl" + f];
      flip = face > 0;
    } else im = IMG["gd" + (mv ? f : 0)];
  } else if (ty === "skel" || ty === "skmin") {
    if (m.atk > 0) {
      im = IMG.ssa;
      flip = face < 0;
    } else {
      im = IMG[mv ? (f & 1 ? "ss3" : "ss2") : f >> 1 ? "ss1" : "ss0"];
      flip = face > 0;
    }
  } else {
    if (m.atk > 0) {
      im = IMG.sas;
      flip = P.x < m.x;
    } else {
      im = IMG[mv ? (f & 1 ? "sa3" : "sa2") : f >> 1 ? "sa1" : "sa0"];
      flip = face > 0;
    }
  }
  var bx = Math.round(m.x),
    by = Math.round(m.y + 12 - gbob);
  mobIm(m, im, bx, by, flip); /* 맞으면 하얗게 번쩍 (looks.js) */
}

// prettier-ignore
var PORTALS=[{"x":30,"y":330,"l":"마을 광장으로","t":"귀환","to":[900,2300,"마을 광장"]},{"x":1868,"y":400,"l":"마을 광장으로","t":"귀환","to":[900,2300,"마을 광장"]},{"x":2860,"y":400,"l":"마을 광장으로","t":"귀환","to":[900,2300,"마을 광장"]},{"x":3852,"y":400,"l":"마을 광장으로","t":"귀환","to":[900,2300,"마을 광장"]},{"x":1710,"y":2100,"l":"초록 슬라임 초원으로","t":"초록 슬라임 초원","lv":"Lv.1~20","c":"g","to":[0,0,"초록 슬라임 초원"]},{"x":1136,"y":1400,"l":"골렘 유적으로","t":"골렘 유적","to":[3896,420,"골렘 유적"]},{"x":900,"y":2930,"l":"고블린 숲으로","t":"고블린 숲","lv":"Lv.61~80","c":"g","to":[0,0,"고블린 숲"]},{"x":90,"y":2100,"l":"스켈레톤 던전으로","t":"스켈레톤 던전","lv":"Lv.121~140","to":[0,0,"스켈레톤 던전"]},{"x":759,"y":2508,"l":"음식점 들어가기","t":"음식점","to":[317,3563,"음식점 · 만남의 광장"]},{"x":317,"y":3638,"l":"광장으로 나가기","t":"출구","to":[690,2508,"마을 광장"]}];
/* 슬라임 초원 갈림길 포탈 (위 파랑 · 아래 빨강) + 두 초원의 귀환 포탈 */
PORTALS.forEach(function (p) {
  if (p.t === "골렘 유적") {
    p.to = [GLD.x + 120, GLD.y + 420, p.t];
    p.lv = "Lv.181~200";
  }
  /* 광장의 초록 슬라임·고블린·스켈레톤 포탈 → 넓힌 새 사냥터 */
  if (p.t === "초록 슬라임 초원") p.to = [NA.x + 100, NA.y + 400, p.t];
  if (p.t === "고블린 숲") p.to = [NB.x + 112, NB.y + 420, p.t];
  if (p.t === "스켈레톤 던전") p.to = [NC.x + 112, NC.y + 420, p.t];
});
/* 넓힌 원래 사냥터 3곳: 귀환 포탈 + 원래 자리 보스방으로 가는 포탈 (보스는 원래 자리) */
PORTALS.push(
  { x: NA.x + 30, y: NA.y + 330, l: "마을 광장으로", t: "귀환", to: [1610, 2100, "마을 광장"] },
  { x: NB.x + 76, y: NB.y + 400, l: "마을 광장으로", t: "귀환", to: [900, 2720, "마을 광장"] },
  { x: NC.x + 76, y: NC.y + 400, l: "마을 광장으로", t: "귀환", to: [190, 2100, "마을 광장"] },
  {
    x: NA.x + NZ_W - 70,
    y: NA.y + 436,
    l: "킹 슬라임 둥지로",
    t: "킹 슬라임 둥지",
    c: "r",
    bt: "sking",
    to: [1000, 436, "킹 슬라임 둥지 가는 길"],
  },
  {
    x: NB.x + 960,
    y: NB.y + NZ_H - 120,
    l: "고블린 족장 전쟁터로",
    t: "고블린 족장",
    c: "r",
    bt: "gbk",
    to: [2464, 860, "고블린 족장 가는 길"],
  },
  {
    x: NC.x + 1024,
    y: NC.y + NZ_H - 120,
    l: "해골 왕의 방으로",
    t: "해골 왕",
    c: "p",
    bt: "lich",
    to: [3520, 860, "해골 왕 가는 길"],
  },
  /* 골렘 유적 3곳 (광장 북쪽 꼬불꼬불한 길 굽은 곳: 길 옆 풀밭: 이끼 1136,1400 · 흑요석 664,1260 · 푸른 균열 664,1120) */
  {
    x: 664,
    y: 1260,
    l: "흑요석 골렘 유적으로",
    t: "흑요석 골렘 유적",
    lv: "Lv.201~220",
    c: "p",
    to: [GLA.x + 120, GLA.y + 420, "흑요석 골렘 유적"],
  },
  {
    x: 664,
    y: 1120,
    l: "푸른 균열 골렘 유적으로",
    t: "푸른 균열 골렘 유적",
    lv: "Lv.221~240",
    to: [GLN.x + 120, GLN.y + 420, "푸른 균열 골렘 유적"],
  },
  { x: GLD.x + 76, y: GLD.y + 400, l: "마을 광장으로", t: "귀환", to: [1010, 1400, "마을 광장"] },
  { x: GLA.x + 76, y: GLA.y + 400, l: "마을 광장으로", t: "귀환", to: [790, 1260, "마을 광장"] },
  { x: GLN.x + 76, y: GLN.y + 400, l: "마을 광장으로", t: "귀환", to: [790, 1120, "마을 광장"] },
  {
    x: GLD.x + NZ_W - 70,
    y: GLD.y + 416,
    l: "골렘 보스방으로",
    t: "골렘 보스방",
    c: "r",
    bt: "boss",
    to: [4720, 416, "골렘 보스 가는 길"],
  },
);
PORTALS.push(
  {
    x: 1734,
    y: 1962,
    l: "파랑 슬라임 초원으로",
    t: "파랑 슬라임 초원",
    lv: "Lv.21~40",
    c: "b",
    to: [SLB.x + 100, SLB.y + 400, "파랑 슬라임 초원"],
  },
  {
    x: 1640,
    y: 2280,
    l: "빨강 슬라임 초원으로",
    t: "빨강 슬라임 초원",
    lv: "Lv.41~60",
    c: "r",
    to: [SLR.x + 100, SLR.y + 400, "빨강 슬라임 초원"],
  },
  { x: SLB.x + 30, y: SLB.y + 330, l: "마을 광장으로", t: "귀환", to: [1640, 2010, "마을 광장"] },
  { x: SLR.x + 30, y: SLR.y + 330, l: "마을 광장으로", t: "귀환", to: [1640, 2190, "마을 광장"] },
  {
    x: 740,
    y: 2814,
    l: "칼 고블린 숲으로",
    t: "칼 고블린 숲",
    lv: "Lv.81~100",
    c: "p",
    to: [GKB.x + 112, GKB.y + 420, "칼 고블린 숲"],
  },
  {
    x: 1060,
    y: 2814,
    l: "오크 숲으로",
    t: "오크 숲",
    lv: "Lv.101~120",
    c: "r",
    to: [GOB.x + 112, GOB.y + 420, "오크 숲"],
  },
  { x: GKB.x + 76, y: GKB.y + 400, l: "마을 광장으로", t: "귀환", to: [820, 2820, "마을 광장"] },
  { x: GOB.x + 76, y: GOB.y + 400, l: "마을 광장으로", t: "귀환", to: [980, 2820, "마을 광장"] },
  {
    x: 200,
    y: 1906,
    l: "스켈레톤 궁수 던전으로",
    t: "스켈레톤 궁수 던전",
    lv: "Lv.141~160",
    c: "p",
    to: [SKA.x + 112, SKA.y + 420, "스켈레톤 궁수 던전"],
  },
  {
    x: 200,
    y: 2280,
    l: "거대 스켈레톤 던전으로",
    t: "거대 스켈레톤 던전",
    lv: "Lv.161~180",
    c: "r",
    to: [SKG.x + 112, SKG.y + 420, "거대 스켈레톤 던전"],
  },
  { x: SKA.x + 76, y: SKA.y + 400, l: "마을 광장으로", t: "귀환", to: [200, 2010, "마을 광장"] },
  { x: SKG.x + 76, y: SKG.y + 400, l: "마을 광장으로", t: "귀환", to: [200, 2190, "마을 광장"] },
);
var PT_GLOW = { g: "90,220,110", r: "255,90,70", p: "190,90,255" };
function drawExtras() {
  var t = performance.now();
  drawCampFx(t);
  drawBossFx(t);
  drawHubFx(t);
  drawSKFx(t);
  drawLKFx(t);
  drawGBFx(t);
  drawSDFx();
  /* 원이 다 커진 뒤에도 잠깐 남아서 실제 범위(r)가 보임 (예전엔 다 커지는 순간 사라져 범위보다 작아 보였음). q = 세로 비율 */
  rings.forEach(function (r) {
    var p = 1 - r.t / r.T,
      k = r.r * (0.3 + 0.7 * Math.min(1, p / 0.55));
    g.strokeStyle = "rgba(" + r.c + "," + Math.min(1, (1 - p) * 1.3) * 0.9 + ")";
    g.lineWidth = 4 * (1 - p) + 1;
    g.beginPath();
    g.ellipse(r.x, r.y, k, k * (r.q || 0.55), 0, 0, 6.28);
    g.stroke();
    g.fillStyle = "rgba(" + r.c + "," + (1 - p) * 0.18 + ")";
    g.fill();
  });
  lvDrawTele(); /* 용암 몬스터 바닥 경고 */
  PORTALS.forEach(function (p) {
    if (p.sec || p.dr) return; /* 숨은 방 (secret.js): 표시 없음 · 결투장: 문 안쪽에 (town.js) */
    if (Math.abs(p.x - CCX) > 560 || Math.abs(p.y - CCY) > 400) return;
    if (!p.off) glow(p.x, p.y, 46, PT_GLOW[p.c] || "80,140,255", 0.28 + 0.06 * Math.sin(t / 300));
    var im = IMG[p.c ? "portal_" + p.c : "portal"] || IMG.portal;
    if (p.off) {
      g.save();
      g.globalAlpha = 0.35;
      im = tintImg(im, "grayscale(1)");
    }
    if (im && im.complete) {
      var sc = 1 + 0.045 * Math.sin(t / 260);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(t / 1100);
      g.drawImage(im, (-im.width * sc) / 2, (-im.height * sc) / 2, im.width * sc, im.height * sc);
      g.restore();
    }
    if (p.off) g.restore();
    lbl(p.t || "귀환", p.x, p.y - 38, 11, "#fff");
    if (p.off) lbl("닫힘 (준비 중)", p.x, p.y - 26, 9.5, "#ff9a7a"); else if (p.bt && bossLeft(p.bt) > 0) {
      /* 보스방 포탈: 다음 등장까지 남은 시간 */
      var bl = bossLeftTxt(p.bt);
      lbl(bl.at + " 등장 · " + bl.left, p.x, p.y - 26, 9.5, "#ffb27a");
    } else if (p.lv)
      lbl("권장 " + p.lv, p.x, p.y - 26, 9.5, P.lv < parseInt(p.lv.slice(3), 10) ? "#ff9a7a" : "#ffe9a8");
  });
  shots.forEach(function (s) {
    if (s.k && lvDrawShot(s)) return;
    g.strokeStyle = "#e8d9a8";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(s.x, s.y);
    g.lineTo(s.x - s.vx * 0.04, s.y - s.vy * 0.04);
    g.stroke();
  });
}
/* 바닥 타일 묶음 그림 (최적화): 바닥은 늘 같은 그림이라 8×8칸(256px)씩 한 번 그려 두고 통째로 붙인다.
   예전엔 매 프레임 칸마다 타일 그림 + 벽 계산 + 야영지 색을 다시 해서 사냥터에서 느렸다. 그림이 아직 덜 받아졌으면 저장하지 않음 */
var TC = {},
  TC_ORD = [],
  TC_MAX = 72,
  tcBad = false;
function tcImg(im, x, y) {
  if (!im || !im.complete || !im.naturalWidth) {
    tcBad = true;
    return;
  }
  g.drawImage(im, x, y);
}
function tileChunks(z, x0, y0, x1, y1, fn) {
  for (var cy = y0 >> 3; cy <= (y1 - 1) >> 3; cy++)
    for (var cx = x0 >> 3; cx <= (x1 - 1) >> 3; cx++) {
      var ax = Math.max(x0z(z), cx * 8),
        ay = Math.max(z.y >> 5, cy * 8),
        bx = Math.min(x1z(z), cx * 8 + 8),
        by = Math.min((z.y + z.h) >> 5, cy * 8 + 8);
      if (bx <= ax || by <= ay) continue;
      var key = z.id + ":" + cx + ":" + cy,
        c = TC[key];
      if (!c) {
        c = document.createElement("canvas");
        c.width = c.height = 256;
        var g0 = g;
        g = c.getContext("2d");
        g.imageSmoothingEnabled = false;
        g.translate(-cx * 256, -cy * 256);
        tcBad = false;
        try {
          fn(ax, ay, bx, by);
        } finally {
          g = g0;
        }
        if (tcBad) {
          /* 그림이 덜 받아짐: 이번엔 그냥 그리고 저장 안 함 */
          fn(Math.max(ax, x0), Math.max(ay, y0), Math.min(bx, x1), Math.min(by, y1));
          continue;
        }
        TC[key] = c;
        TC_ORD.push(key);
        if (TC_ORD.length > TC_MAX) delete TC[TC_ORD.shift()];
      }
      g.drawImage(c, cx * 256, cy * 256);
    }
}
function x0z(z) {
  return z.x >> 5;
}
function x1z(z) {
  return (z.id === "d" ? 4704 : z.x + z.w) >> 5;
}
function drawZone(z, cx, cy, vw, vh) {
  var x0 = Math.max(z.x >> 5, Math.floor(cx / 32)),
    y0 = Math.max(z.y >> 5, Math.floor(cy / 32)),
    x1 = Math.min((z.id === "d" ? 4704 : z.x + z.w) >> 5, Math.ceil((cx + vw) / 32)),
    y1 = Math.min((z.y + z.h) >> 5, Math.ceil((cy + vh) / 32)),
    b = z.id === "b" || z.id === "gk" || z.id === "go" || z.id === "nb",
    dz = z.id === "d" || z.id === "nd" || z.id === "ga" || z.id === "gn" || !!LVZ[z.id];
  tileChunks(z, x0, y0, x1, y1, function (ax, ay, bx, by) {
    for (var ty = ay; ty < by; ty++)
      for (var tx = ax; tx < bx; tx++) {
        var px = tx * 32,
          py = ty * 32,
          ring =
            z.id === "d" && px >= 4576 && py >= 352 && py < 480
              ? false /* 골렘 보스방 통로 (걷는 곳 112px를 타일 4줄로) */
              : z.id === "c" || z.id === "sa" || z.id === "sg" || z.id === "nc" || b || dz
                ? !z.walk.some(function (Wk) {
                    return px >= Wk.x && px + 32 <= Wk.x + Wk.w && py >= Wk.y && py + 32 <= Wk.y + Wk.h;
                  })
                : z.id === "d" && px >= 4672 && py >= 352 && py < 480
                  ? false
                  : px < z.x + 32 ||
                    px >= (z.id === "d" ? 4704 : z.x + z.w) - 32 ||
                    py < z.y + 32 ||
                    py >= z.y + z.h - 32,
          h = hs(tx, ty);
        var tn = dz
          ? ring
            ? "rw"
            : h % 29 === 0
              ? "rf5"
              : h % 13 === 0
                ? "rf6"
                : h % 7 === 0
                  ? "rf4"
                  : "rf" + (h % 4)
          : ring
            ? b
              ? "fw"
              : "wl"
            : b
              ? "fl" + (h % 4)
              : "df" + (h % 8);
        tcImg(IMG[tn], px, py);
        if (!ring) campTint(px, py, h);
      }
  });
  if (GB_TINT[z.id] || SK_TINT[z.id] || GL_TINT[z.id]) {
    g.fillStyle = GB_TINT[z.id] || SK_TINT[z.id] || GL_TINT[z.id];
    g.fillRect(z.x, z.y, z.w, z.h);
  }
}
var ZDEST = [
  { n: "초록 슬라임 초원", r: "Lv.1~20", lv: 1, x: NA.x + 60, y: NA.y + 400 },
  { n: "파랑 슬라임 초원", r: "Lv.21~40", lv: 21, x: SLB.x + 60, y: SLB.y + 400 },
  { n: "빨강 슬라임 초원", r: "Lv.41~60", lv: 41, x: SLR.x + 60, y: SLR.y + 400 },
  { n: "고블린 숲", r: "Lv.61~80", lv: 61, x: NB.x + 112, y: NB.y + 420 },
  { n: "칼 고블린 숲", r: "Lv.81~100", lv: 81, x: GKB.x + 112, y: GKB.y + 420 },
  { n: "오크 숲", r: "Lv.101~120", lv: 101, x: GOB.x + 112, y: GOB.y + 420 },
  { n: "스켈레톤 던전", r: "Lv.121~140", lv: 121, x: NC.x + 112, y: NC.y + 420 },
  { n: "스켈레톤 궁수 던전", r: "Lv.141~160", lv: 141, x: SKA.x + 112, y: SKA.y + 420 },
  { n: "거대 스켈레톤 던전", r: "Lv.161~180", lv: 161, x: SKG.x + 112, y: SKG.y + 420 },
  { n: "골렘 유적", r: "Lv.181~200", lv: 181, x: GLD.x + 120, y: GLD.y + 420 },
  { n: "흑요석 골렘 유적", r: "Lv.201~220", lv: 201, x: GLA.x + 120, y: GLA.y + 420 },
  { n: "푸른 균열 골렘 유적", r: "Lv.221~240", lv: 221, x: GLN.x + 120, y: GLN.y + 420 },
  {
    n: "용암 지대",
    r: "사냥터 Lv.241~370 · 보스 Lv.400",
    lv: 241,
    x: 2528,
    y: 3880,
  },
];
/* 닫아 둔 지역 (유저 요청: "골렘이랑 용암지대 폐쇄해줘 우선"). 여행 안내인·광장 북쪽 포탈이 막히고, 들어가 있으면 광장으로 돌려보냄(개발자 모드 제외) */
var ZONE_OFF =
  {}; /* 골렘 유적 3곳(유저 요청 "골렘 유적 열기")·용암 지대(유저 요청 "용암 사냥터 열기")까지 모두 엶. 다시 닫으려면 { l: 1 } + 아래 ZDEST off */
ZDEST.forEach(function (d) {
  if (ZONE_OFF.l && /용암 지대/.test(d.n)) d.off = 1;
});
var travel = document.getElementById("travel");
var ZT = ["sl", "slb", "slr", "gob", "gk", "go", "skel", "ska", "skg", "gol", "gola", "goln", "lava"],
  ZQ = [
    "a",
    "sb",
    "sr",
    "b",
    "gk",
    "go",
    "c",
    "sa",
    "sg",
    "d",
    "ga",
    "gn",
    "",
  ] /* 그 지역 퀘스트 (LORE에 진행 중 퀘스트 붙임) */,
  LORE = [
    "끝이 없는 초원. 말랑한 초록 슬라임이 모여 사는 초보자 사냥터예요. 초원 동쪽 끝 붉은 포탈로 가면 킹 슬라임 둥지예요.",
    "푸른 저녁빛이 내린 초원. 초록 슬라임보다 훨씬 단단한 파랑 슬라임이 살아요. 광장 동쪽 갈림길 위쪽 포탈로 가요.",
    "붉은 노을빛 초원. 사나운 빨강 슬라임이 살아요. 광장 동쪽 갈림길 아래쪽 포탈로 가요.",
    "고블린 무리가 진을 친 숲. 숲 남쪽 붉은 포탈로 가면 고블린 족장의 전쟁터예요. 광장 남쪽 다리를 건너 앞으로 쭉.",
    "보랏빛 밤이 내린 숲. 날랜 칼 고블린이 두 자루 칼로 베어 와요. 광장 남쪽 갈림길 왼쪽 포탈로 가요.",
    "붉은 흙먼지가 날리는 숲. 도끼를 든 거대한 오크가 살아요. 광장 남쪽 갈림길 오른쪽 포탈로 가요.",
    "버려진 지하 묘지. 잠들지 못한 스켈레톤 병사가 떠돌지만, 입구 야영지는 안전해요. 던전 남쪽 보라 포탈로 가면 해골 왕의 왕좌예요. 광장 서쪽 다리를 건너 앞으로 쭉.",
    "보랏빛 불꽃이 타는 묘지. 멀리서 활을 쏘는 스켈레톤 궁수가 지켜요. 광장 서쪽 갈림길 위쪽 포탈로 가요.",
    "붉은 불꽃이 타는 묘지. 뼈로 된 거대한 스켈레톤이 팔을 휘둘러요. 광장 서쪽 갈림길 아래쪽 포탈로 가요.",
    "고대 골렘이 깨어난 지하 유적. 이끼 낀 화강암 골렘이 땅을 내려쳐 이동속도를 늦춰요. 입구 야영지는 안전해요. 유적 동쪽 끝 붉은 포탈로 가면 골렘 보스방이에요. 광장 북쪽 길 끝으로 가요.",
    "검은 룬이 빛나는 유적 깊은 곳. 과부하된 흑요석 룬 골렘이 더 넓은 충격파를 일으켜요. 광장 북쪽 갈림길 왼쪽 포탈로 가요.",
    "푸른 균열이 갈라진 가장 깊은 유적. 거대한 푸른 균열 골렘이 두 팔을 들어 땅을 내려찍어요. 광장 북쪽 갈림길 오른쪽 포탈로 가요.",
    "첫 번째 차원. 끓어오르는 용암 위의 폐허예요. 남쪽 원형 제단의 성화(F)는 네 보스의 전리품(킹 슬라임의 왕관·피도끼 그론의 뿔 투구·해골 왕의 불꽃 해골·수호자의 수정 핵)을 모두 가지고 있어야 밝힐 수 있어요. 성화를 밝히면 봉인된 북쪽 문이 열리고, 그 너머 둥지에 용암 드래곤이 잠들어 있어요. 밟기·꼬리·브레스·화염 폭발·잠복 기습을 조심하세요. 제단 둘레 룬 타일의 붉은 차원문 6개는 용암 사냥터(용암 슬라임 Lv.241 · 불꽃 늑대 261 · 용암 바위 짐승 281 · 용암 골렘 301 · 불꽃 가고일 321 · 용암 사신 341)로 이어져요. 용암 몬스터에게 맞으면 5초 동안 화상을 입어요.",
  ];
/* 여행 안내인 창: 간판·LORE·ENTER 그림은 img/ui_t_{s,l,e}_{존}.webp (tools/cut-travel-ui.py) */
function renderTravel() {
  var h = "";
  ZDEST.forEach(function (d, i) {
    var t = ZT[i];
    if (t === "lava") h += '<div class="dimh"><span>새로운 차원</span></div>';
    /* 유저 2026.12.19: 용암 첫 번째 → 산 → 바다 → 천공의 섬 네 번째 */
    var dim = { lava: "첫 번째 차원", mtn: "두 번째 차원", sea: "세 번째 차원", sky: "네 번째 차원", wood: "다섯 번째 차원", star: "여섯 번째 차원" }[t];
    h +=
      '<div class="dr' +
      (dim ? " d" + t : "") +
      (d.off ? " doff" : "") +
      '"><div class="dl"><div class="sign t-' +
      t +
      '"></div><div class="dm"><span>' +
      (dim ? '<b class="dimt">' + dim + "</b> · " : "") +
      "권장 " +
      d.r +
      (d.off
        ? ' · <b class="dng">닫힘 (준비 중)</b>'
        : P.lv < d.lv
          ? ' · <b class="dng">위험!</b>'
          : "") +
      '</span><button class="lore t-' +
      t +
      '" data-l="' +
      i +
      '" aria-label="지역 설명"></button></div><div class="dd" id="dd' +
      i +
      '"></div></div><button class="ent t-' +
      t +
      '" data-i="' +
      i +
      '" aria-label="' +
      josa(d.n, "으로", "로") +
      ' 이동"></button></div>';
  });
  document.getElementById("tbody").innerHTML = h;
}
function toggleTravel() {
  travel.style.display = travel.style.display === "block" ? "none" : "block";
  renderTravel();
}
/* 이름 뒤 조사: josa("고블린", "을", "를") → "고블린을". 숫자는 한국어로 읽을 때 기준, ㄹ 받침 뒤에는 "로" */
function josa(s, a, b) {
  var t = String(s).replace(/[^가-힣0-9]+$/, ""),
    c = t.charCodeAt(t.length - 1),
    k = c >= 48 && c <= 57 ? [21, 8, 0, 16, 0, 0, 1, 8, 8, 0][c - 48] : c >= 0xac00 ? (c - 0xac00) % 28 : 0;
  return s + (k && !(a === "으로" && k === 8) ? a : b);
}
function usePortal(p) {
  if (p.off && !DEV_OK) {
    fx.push({ x: P.x, y: P.y - 30, t: 1.6, s: josa(p.t, "은", "는") + " 지금 닫혀 있어요 (준비 중)", c: "#ff9a7a" });
    return;
  }
  teleport(p.to[0], p.to[1], p.to[2]);
}
function teleport(x, y, n) {
  P.x = x;
  P.y = y;
  fx.push({ x: P.x, y: P.y - 30, t: 1.4, s: josa(n, "으로", "로") + " 이동", c: "#9fd8ff" });
}
document.getElementById("trbtn").addEventListener("click", toggleTravel);
document.getElementById("tclose").addEventListener("click", function () {
  travel.style.display = "none";
});
document.getElementById("tbody").addEventListener("click", function (e) {
  var a = e.target,
    i = a.getAttribute("data-i"),
    q = a.getAttribute("data-q"),
    l = a.getAttribute("data-l"),
    dd;
  if (i !== null) {
    var d = ZDEST[+i];
    if (d.off) {
      fx.push({ x: P.x, y: P.y - 30, t: 1.6, s: josa(d.n, "은", "는") + " 지금 닫혀 있어요 (준비 중)", c: "#ff9a7a" });
      return;
    }
    teleport(d.x, d.y, d.n);
    travel.style.display = "none";
    return;
  }
  if (q !== null) {
    dd = document.getElementById("dd" + q);
    var k = ZQ[+q] || "a",
      qq = QD[k].list[qIdx(k)];
    dd.textContent =
      (P.qon === k ? "진행 중: " : "퀘스트: ") +
      qq.t +
      " (" +
      Math.min(qKills(k), qq.n) +
      "/" +
      qq.n +
      ") · 야영지의 " +
      qNpcName(k) +
      (P.qon === k ? "에게 가면 보상을 받아요." : "에게 받아요.");
    dd.classList.toggle("on");
    return;
  }
  if (l !== null) {
    dd = document.getElementById("dd" + l);
    var lk = ZQ[+l],
      lt = LORE[+l] || "";
    if (lk) {
      var lq = QD[lk].list[qIdx(lk)];
      lt +=
        (lt ? " " : "") +
        "[퀘스트] " +
        lq.t +
        " (" +
        Math.min(qKills(lk), lq.n) +
        "/" +
        lq.n +
        ") · 야영지의 " +
        qNpcName(lk) +
        "에게 받아요.";
    }
    dd.textContent = lt;
    dd.classList.toggle("on");
  }
});
document.getElementById("ptbtn").addEventListener("click", function () {
  if (nearPortal) usePortal(nearPortal);
});
/* 사냥터 퀘스트 경험치: 적정 레벨(그 사냥터 몬스터 레벨 ~ +19)에서 한 번 깨면 딱 1레벨 (유저 2026.12.17 "적정레벨 기준 퀘스트 깨면 1렙").
   내 레벨이 사냥터보다 높으면 사냥터 끝 레벨(+19) 기준으로 고정. XP_GAIN 곱하기 전 값(힐러·버프는 gainXp에서 따로) */
function qXp(k) {
  var mt = MT[QD[k].mon[0]];
  if (!mt || !mt.lv) return QD[k].list[qIdx(k)].x;
  return Math.ceil(
    xpNeed(Math.max(1, Math.min(P.lv, mt.lv + (mt.span || 19)))) / XP_GAIN,
  ); /* span: 사냥터 레벨 폭 - 1 (30레벨 사냥터는 29) */
}
var quest = document.getElementById("quest");
function renderQuest() {
  var d = QD[qctx],
    q = d.list[qIdx(qctx)],
    k = qKills(qctx),
    ok = k >= q.n;
  document.getElementById("qtitle").textContent = d.title;
  document.getElementById("qbody").innerHTML =
    '<div class="qrow"><img src="' +
    XS.q_medal +
    '" alt=""><b>' +
    q.t +
    '</b></div><div class="qmain"><p><em>' +
    d.lbl +
    " " +
    q.n +
    '마리</em>를 처치해 주게.</p><img class="qsc" src="' +
    XS.q_scroll +
    '" alt=""></div><p class="qp">진행: ' +
    Math.min(k, q.n) +
    "/" +
    q.n +
    '</p><div class="qbar"><i style="width:' +
    Math.min(100, (k / q.n) * 100) +
    '%"></i></div><p class="qrw">보상: <span>' +
    q.g +
    "G · EXP " +
    qXp(qctx) * XP_GAIN +
    '</span><img src="' +
    XS.q_coin +
    '" alt=""><img src="' +
    XS.q_star +
    '" alt=""></p><button id="qdone"' +
    (ok ? "" : " disabled") +
    '>완료하기</button><button id="qgive">퀘스트 포기하기</button>';
}
/* 맡은 퀘스트의 NPC면 진행 창, 아니면 수락/거절 대화창 (quest-talk.js) */
function toggleQuest() {
  var open = quest.style.display === "block" || qtEl.style.display === "block";
  quest.style.display = "none";
  qtShow(false);
  if (open) return;
  if (P.qon === qctx) {
    renderQuest();
    quest.style.display = "block";
  } else qtShow(true);
}
document.getElementById("npcbtn").addEventListener("click", toggleQuest);
document.getElementById("qclose").addEventListener("click", function () {
  quest.style.display = "none";
});
document.getElementById("qbody").addEventListener("click", function (e) {
  if (e.target.id === "qgive") {
    qGiveUp();
    return;
  }
  if (e.target.id !== "qdone" || P.qon !== qctx) return;
  var d = QD[qctx],
    ix = QPK[qctx],
    q = d.list[P[ix[0]]];
  if (P[ix[1]] < q.n) return;
  P.gold += q.g;
  gainXp(qXp(qctx));
  fx.push({ x: P.x, y: P.y - 30, t: 1.4, s: "퀘스트 완료! +" + q.g + "G", c: "#ffd84d" });
  if (P[ix[0]] < d.list.length - 1) P[ix[0]]++;
  P[ix[1]] = 0;
  qOnSet("");
  quest.style.display = "none";
  qtShow(true); /* 이어서 다음 퀘스트를 받을지 물음 */
});
["shopbtn", "npcbtn", "atk", "sclose", "qclose", "trbtn", "ptbtn", "tclose", "invbtn", "iclose"].forEach(
  function (id) {
    document.getElementById(id).addEventListener("click", function () {
      this.blur();
    });
  },
);
var shop = document.getElementById("shop");
var invEl = document.getElementById("inv"),
  invSel = null,
  invEqSel = null /* 누른 장착 칸 (w/head/body/…) */,
  invSelK = 0 /* 같은 장비가 여러 개일 때 누른 칸 번호 */,
  invMulti = false /* 일괄 판매: 여러 칸 골라 한 번에 팔기 */,
  invPick = {} /* "id|칸번호" → true */,
  lastNS = false;
/* 장비(무기·방어구·장신구)는 가방에서 겹치지 않고 한 칸에 하나씩 (저장은 그대로 개수) */
function invOne(it) {
  return it.t === "w" || it.t === "a" || it.t === "x";
}
/* 고른 칸 → 팔 개수 {id: n}. 재료·물약 칸은 그 묶음 전부 */
function invPickCnt() {
  var o = {};
  Object.keys(invPick).forEach(function (key) {
    var id = key.split("|")[0],
      c = P.inv[id] | 0;
    if (!c || !ITEMS[id]) return;
    o[id] = invOne(ITEMS[id]) ? Math.min(c, (o[id] | 0) + 1) : c;
  });
  return o;
}
/* 여러 개 팔기에서 그 장비의 고른 칸 번호들 */
function invPickKs(id) {
  if (!invOne(ITEMS[id])) return [];
  return Object.keys(invPick)
    .filter(function (key) {
      return key.split("|")[0] === id && +key.split("|")[1] < (P.inv[id] | 0);
    })
    .map(function (key) {
      return +key.split("|")[1];
    });
}
function invPickTidy() {
  Object.keys(invPick).forEach(function (key) {
    var a = key.split("|");
    if (!P.inv[a[0]] || (invOne(ITEMS[a[0]]) ? +a[1] >= P.inv[a[0]] : +a[1] > 0) || lockOn(a[0], a[1]))
      delete invPick[key];
  });
}
function sellPicked() {
  invPickTidy();
  var o = invPickCnt(),
    ids = Object.keys(o),
    ks = {} /* 물어보는 동안 가방이 다시 그려져 고른 칸이 비워져도 되게 미리 적어 둠 */,
    n = 0,
    g = 0,
    warn = [];
  if (!ids.length || !sellOK()) return;
  ids.forEach(function (id) {
    n += o[id];
    g += ITEMS[id].v * o[id];
    var all = o[id] >= P.inv[id];
    ks[id] = invPickKs(id);
    ks[id].forEach(function (k) {
      if (enbLv(id, k)) warn.push(ITEMS[id].n + " +" + enbLv(id, k) + ": 강화된 장비예요");
    });
    if (all && LZ_KEYS.indexOf(id) >= 0) warn.push(ITEMS[id].n + ": 용암 지대 성화 제단 열쇠예요");
  });
  return askYes(
    (ids.length === 1 ? ITEMS[ids[0]].n + " " : "고른 아이템 ") + n + "개를 " + won(g) + " G에 팔까요?" + (warn.length ? "\n\n" + warn.join("\n") : ""),
  ).then(function (ok) {
    if (ok) sellPickedGo(ids, o, g, ks);
    return ok;
  });
}
function sellPickedGo(ids, o, g, ks) {
  ids.forEach(function (id) {
    var k = o[id];
    P.gold += ITEMS[id].v * k;
    ks[id]
      .sort(function (a, b) {
        return b - a;
      })
      .forEach(function (j) {
        enbTake(id, j); /* 고른 칸의 강화 단계도 같이 없앰 (뒤 칸부터) */
      });
    P.inv[id] -= k;
    if (P.inv[id] <= 0) {
      delete P.inv[id];
      delete P.enb[id];
      delete P.lkb[id];
      if (P.peq) for (var pk in P.peq) if (P.peq[pk] === id) P.peq[pk] = null;
    }
  });
  fx.push({ x: P.x, y: P.y - 30, t: 1.4, s: "+" + g + " G", c: "#ffd84d" });
  invPick = {};
  invMulti = false;
  invSel = null;
  if (typeof saveNow === "function") saveNow(true);
  renderInv();
}
function rcol(r) {
  return RARC[r] || "#6b5a45";
}
/* 등급 이름 (합성으로만 얻는 무기는 "히든", js/fuse.js) */
function grN(it) {
  return it.hid ? "히든" : GN[it.r];
}
/* 그림이 아직 없는 아이템(산·바다 장비 등)은 등급 색 칸으로 (유저 "그림 없으면 초희귀면 주황 바탕만") */
function noArtSrc(r) {
  var c = rcol(r);
  return (
    "data:image/svg+xml," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect x="3" y="3" width="26" height="26" rx="5" fill="' +
        c +
        '" fill-opacity=".75" stroke="#1a1410" stroke-width="2"/></svg>',
    )
  );
}
function iconHtml(it) {
  var oe = " onerror=\"this.onerror=null;this.className='';this.src='" + noArtSrc(it.r) + "'\"";
  if (it.t === "w") return it.s ? '<img class="wi" src="' + SPR[it.s] + '" alt=""' + oe + ">" : "";
  return '<img src="' + SPR[it.i] + '" alt=""' + oe + ">";
}
/* 가방 아이템 ↔ 같은 칸에 장착한 것 비교: "장착한 것보다 공격력 ▲3" */
function cmpTxt(id, l) {
  var it = ITEMS[id];
  if (!it || (it.t !== "w" && it.t !== "a" && it.t !== "x")) return "";
  var cur = it.t === "w" ? P.eqW : P.eq[it.slot];
  if (!cur || (cur === id && (l | 0) === (P.enh[id] | 0))) return "";
  var fs = it.t === "w" ? ["b"] : it.t === "a" ? ["df"] : ["ak", "hl", "mr"],
    out = [];
  fs.forEach(function (f) {
    var dv = enhStat(id, f, l | 0) - enhStat(cur, f),
      u = STN[f][1];
    if (!dv) return;
    out.push(
      '<em class="' +
        (dv > 0 ? "cmup" : "cmdn") +
        '">' +
        STN[f][0] +
        " " +
        (dv > 0 ? "▲" : "▼") +
        Math.abs(dv) +
        u +
        "</em>",
    );
  });
  return (
    '<br><small class="cmp">장착 중인 ' +
    ITEMS[cur].n +
    (P.enh[cur] ? " +" + P.enh[cur] : "") +
    "보다 " +
    (out.length ? out.join(" · ") : "능력치가 같아요") +
    "</small>"
  );
}
/* 능력치 글: id를 주면 강화된 값 + 강화로 오른 만큼 "(강화 +N)" */
var STN = {
  b: ["공격력", ""],
  df: ["방어", ""],
  ak: ["공격력", "%"],
  hl: ["피회복", "%"],
  mr: ["마나 재생", "%"],
};
function stLine(it, id, f, lv) {
  var base = it[f] || 0,
    l = !id ? 0 : lv !== undefined ? lv | 0 : P.enh[id] | 0 /* lv = 가방 속 그 칸의 단계 */,
    v = l ? enhStat(id, f, l) : base,
    u = STN[f][1];
  return (
    STN[f][0] + " +" + v + u + (l && v > base ? ' <em class="enup">(강화 +' + (v - base) + u + ")</em>" : "")
  );
}
function stTxt(it, id, lv) {
  if (it.t === "w") return stLine(it, id, "b", lv);
  if (it.t === "a") return stLine(it, id, "df", lv) + setTxt(it);
  if (it.t === "x")
    return (it.ak ? stLine(it, id, "ak", lv) : stLine(it, id, "hl", lv)) + " · " + stLine(it, id, "mr", lv);
  if (it.t === "p") return it.d;
  return "";
}
var invTab = "w",
  TABS = [
    ["w", "무기", HI.weap],
    ["a", "방어구", HI.armor],
    ["x", "장신구", SPR.i_ring4],
    ["m", "아이템", HI.items],
  ];
/* 가방 정리 (유저 2026.12.22 "종류별, 등급별, ㄱㄴㄷ순별, 높은 수치별"): 같은 버튼을 다시 누르면 거꾸로. 고른 순서는 이 기기에 기억 */
var INV_SORT = [
    ["k", "종류"],
    ["r", "등급"],
    ["n", "ㄱㄴㄷ"],
    ["v", "수치"],
  ],
  INV_SK = "legendrpg_invsort_v1",
  invOrd = (function () {
    var m = /^([krnv])(-?)$/.exec(ls(INV_SK) || "");
    return m ? { k: m[1], d: m[2] ? -1 : 1 } : { k: "r", d: 1 };
  })(),
  INV_WC = ["war", "arc", "mag", "hea", "ass", "nec"],
  INV_SL = ["head", "body", "feet", "ring", "neck"];
/* 종류 번호: 무기 = 내가 쓸 수 있는 것 먼저 → 직업별, 방어구·장신구 = 부위별, 아이템 = 물약(칸 순서) → 재료 */
function invKind(it) {
  if (it.t === "w") return (canUse(it) ? 0 : 10) + INV_WC.indexOf(it.cls);
  if (it.t === "p") return PK.indexOf(it.k);
  return it.slot ? INV_SL.indexOf(it.slot) : 20;
}
/* 수치: 무기 공격력 · 방어력 · 장신구 능력치 합 (강화한 값), 물약은 효과, 재료는 개수 */
function invVal(id, k) {
  var it = ITEMS[id],
    l = invOne(it) ? enbLv(id, k) : 0;
  if (it.t === "w") return enhStat(id, "b", l);
  if (it.t === "a") return enhStat(id, "df", l);
  if (it.t === "x")
    return ["ak", "hl", "mr"].reduce(function (s, f) {
      return s + (it[f] ? enhStat(id, f, l) : 0);
    }, 0);
  return it.t === "p" ? it.val || 0 : P.inv[id];
}
/* 칸 목록 [{id, k}] 을 고른 순서로 */
function invSorted(L) {
  var by = {
      k: function (a, b) {
        return invKind(a.it) - invKind(b.it);
      },
      r: function (a, b) {
        return b.it.r - a.it.r;
      },
      n: function (a, b) {
        return a.it.n.localeCompare(b.it.n, "ko");
      },
      v: function (a, b) {
        return b.v - a.v;
      },
    },
    then = { k: "krvn", r: "rkvn", n: "nvkr", v: "vrkn" }[invOrd.k];
  return L.sort(function (a, b) {
    for (var i = 0; i < 4; i++) {
      var c = by[then[i]](a, b);
      if (c) return i ? c : c * invOrd.d; /* 거꾸로는 고른 기준만 */
    }
    return a.id < b.id ? -1 : a.id > b.id ? 1 : a.k - b.k;
  });
}
function invSortHtml() {
  return (
    "<span>정리</span>" +
    INV_SORT.map(function (s) {
      var on = invOrd.k === s[0];
      return (
        '<button data-so="' +
        s[0] +
        '" class="' +
        (on ? "on" : "") +
        '" aria-label="' +
        s[1] +
        ' 순서로 정리">' +
        s[1] +
        (on ? (invOrd.d > 0 ? " ▼" : " ▲") : "") +
        "</button>"
      );
    }).join("")
  );
}
function invSortSet(k) {
  invOrd = { k: k, d: invOrd.k === k ? -invOrd.d : 1 };
  ls(INV_SK, invOrd.k + (invOrd.d < 0 ? "-" : ""));
}
/* 장착한 것보다 좋은 장비인가 (가방 칸의 작은 ▲): 능력치가 하나도 안 떨어지고 하나 이상 오를 때 */
function invUp(id, k) {
  var it = ITEMS[id];
  if (!invOne(it) || !canUse(it)) return false;
  var cur = it.t === "w" ? P.eqW : P.eq[it.slot],
    up = false;
  if (!cur || !ITEMS[cur]) return true;
  return (
    ["b", "df", "ak", "hl", "mr"].every(function (f) {
      var d = enhStat(id, f, enbLv(id, k)) - enhStat(cur, f);
      if (d > 0) up = true;
      return d >= 0;
    }) && up
  );
}
function lockBtn(on) {
  return '<button class="ibtn lkb' + (on ? " on" : "") + '" data-a="lock">' + (on ? "잠금 풀기" : "잠그기") + "</button>";
}
function tabOf(it) {
  return it.t === "p" ? "m" : it.t;
}
function slotHtml(k, nm, it, id) {
  var has = !!it,
    lv = id && P.enh[id] ? "+" + P.enh[id] : "";
  return (
    '<button class="eqs s-' +
    k +
    (has ? "" : " emp") +
    (has && it.r ? " r" + it.r : "") +
    (has && P.lk[id] ? " lk" : "") +
    '" data-u="' +
    k +
    '"' +
    (has ? "" : " disabled") +
    ' aria-label="' +
    nm +
    ": " +
    (has ? it.n : "비어 있음") +
    '" title="' +
    (has ? it.n : nm) +
    '">' +
    (has ? iconHtml(it) + (lv ? '<span class="en">' + lv + "</span>" : "") : "") +
    "</button>"
  );
}
function renderInv() {
  var h = slotHtml("w", "무기", P.eqW ? ITEMS[P.eqW] : null, P.eqW);
  ["head", "body", "feet", "ring", "neck"].forEach(function (sl) {
    var id = P.eq[sl];
    h += slotHtml(sl, SLOTN[sl], id ? ITEMS[id] : null, id);
  });
  $("ieq").innerHTML = h;
  /* 한 줄에 하나씩: 이름 · 값 (예전엔 한 덩어리 글이라 휴대폰에서 밑이 잘렸음) */
  var ex = [
    ["공격", "+" + atkB()],
    ["방어", "+" + defTot()],
  ];
  if (accSum("ak")) ex.push(["피해", "+" + Math.round(accSum("ak") * 100) + "%"]);
  if (accSum("hl")) ex.push(["피 회복", "+" + Math.round(accSum("hl") * 100) + "%"]);
  if (accSum("mr")) ex.push(["마나 재생", "+" + Math.round(accSum("mr") * 100) + "%"]);
  Object.keys(SETS).forEach(function (s) {
    var n = setCnt(s);
    if (n >= 2) ex.push([SETS[s].n.replace(/ 세트$/, ""), n + "/3"]);
  });
  $("ist").innerHTML = ex
    .map(function (q) {
      return "<span>" + q[0] + " <b>" + q[1] + "</b></span>";
    })
    .join("");
  $("ig").innerHTML = '<i class="coin"></i>' + won(P.gold);
  var ids = Object.keys(P.inv),
    cnt = { w: 0, a: 0, x: 0, m: 0 };
  ids.forEach(function (id) {
    cnt[tabOf(ITEMS[id])] += invOne(ITEMS[id]) ? P.inv[id] : 1;
  });
  if (!sellOK()) invMulti = false;
  if (!invMulti) invPick = {};
  else invPickTidy();
  $("itabs").innerHTML = TABS.map(function (t) {
    return (
      '<button class="' +
      (invTab === t[0] ? "on" : "") +
      '" data-tab="' +
      t[0] +
      '"><img src="' +
      t[2] +
      '" alt="">' +
      t[1] +
      (cnt[t[0]] ? " " + cnt[t[0]] : "") +
      "</button>"
    );
  }).join("");
  $("isort").innerHTML = invSortHtml();
  var cells = [];
  ids.forEach(function (id) {
    var it = ITEMS[id];
    if (tabOf(it) !== invTab) return;
    for (var k = 0; k < (invOne(it) ? P.inv[id] : 1); k++)
      cells.push({ id: id, it: it, k: k, v: invVal(id, k) });
  });
  var bag = invSorted(cells)
    .map(function (c) {
      return bagBtn(c.id, c.it, invOne(c.it) ? 1 : P.inv[c.id], c.k);
    })
    .join("");
  function bagBtn(id, it, c, k) {
    return (
      '<button class="it2 r' +
      it.r +
      (!invMulti && invSel === id && invSelK === k ? " sel" : "") +
      (invMulti && invPick[id + "|" + k] ? " pk" : "") +
      (invMulti && bagCur === id + "|" + k ? " cur" : "") +
      (it.t === "p" && P.peq[it.k] === id ? " pe" : "") +
      (it.t === "w" && !canUse(it) ? " unu" : "") +
      (lockOn(id, k) ? " lk" : "") +
      '" data-id="' +
      id +
      '" data-k="' +
      k +
      '" aria-label="' +
      it.n +
      " " +
      c +
      "개" +
      (lockOn(id, k) ? " (잠금)" : "") +
      (invUp(id, k) ? " (장착한 것보다 좋음)" : "") +
      '">' +
      iconHtml(it) +
      (invUp(id, k) ? '<span class="up">▲</span>' : "") +
      (c > 1 ? '<span class="ct">' + c + "</span>" : "") +
      (enbLv(id, k) && invOne(it) ? '<span class="en">+' + enbLv(id, k) + "</span>" : "") +
      "</button>"
    );
  }
  if (invTab === "m")
    bag =
      '<div class="pstrip"><span>장착 물약</span>' +
      PK.map(function (k, i) {
        var id = P.peq[k];
        return (
          '<button class="' +
          (id && P.inv[id] ? "" : "e") +
          '" ' +
          (id ? 'data-pu="' + k + '"' : "disabled") +
          ' title="' +
          (id ? ITEMS[id].n + " (눌러서 해제)" : PKN[k] + " 비어 있음") +
          '"><small>' +
          (i + 1) +
          '</small><img src="' +
          SPR[id || "p_" + k + "1"] +
          '" alt=""></button>'
        );
      }).join("") +
      "</div>" +
      bag;
  $("ibag").innerHTML = bag || '<p class="mt">이 탭에는 아이템이 없어요.</p>';
  if (invEqSel && !(invEqSel === "w" ? P.eqW : P.eq[invEqSel])) invEqSel = null;
  if (invSel && !P.inv[invSel]) invSel = null;
  var d = "";
  if (invMulti) {
    var po = invPickCnt(),
      pn = 0,
      pg = 0;
    Object.keys(po).forEach(function (id) {
      pn += po[id];
      pg += ITEMS[id].v * po[id];
    });
    d =
      "<p><b>일괄 판매</b> <span>팔 아이템을 눌러 고르세요 (재료·물약은 묶음 전체, 잠근 장비는 안 팔려요)</span></p><p>" +
      (pn ? "고른 아이템 " + pn + "개 · 합계 <b>" + pg + " G</b>" : "아직 고른 아이템이 없어요") +
      '</p><div class="ib"><button class="ibtn" data-a="msell"' +
      (pn ? "" : " disabled") +
      ">판매하기 (" +
      pg +
      ' G)</button><button class="ibtn" data-a="mall">이 탭 모두 고르기</button><button class="ibtn" data-a="mnone">고른 것 비우기</button><button class="ibtn" data-a="mexit">그만두기</button></div>' +
      bagHint();
  } else if (invEqSel) {
    /* 장착 칸을 누름: 장착한 아이템 자세히 + 장착 해제 */
    var eid = invEqSel === "w" ? P.eqW : P.eq[invEqSel],
      eit = ITEMS[eid];
    d =
      '<p><b style="color:' +
      rcol(eit.r) +
      '">[' +
      grN(eit) +
      "] " +
      eit.n +
      (P.enh[eid] ? " +" + P.enh[eid] : "") +
      "</b> <span>(장착 중)</span></p><p>" +
      (eit.d || "") +
      "</p><p>" +
      stTxt(eit, eid) +
      '</p><div class="ib"><button class="ibtn" data-a="uneq">장착 해제</button>' +
      lockBtn(P.lk[eid]) +
      "</div>";
  } else if (invSel) {
    var it = ITEMS[invSel],
      c = P.inv[invSel],
      ty =
        it.t === "m"
          ? "재료"
          : it.t === "w"
            ? "무기"
            : it.t === "p"
              ? "물약"
              : (it.t === "a" ? "방어구" : "장신구") + " · " + SLOTN[it.slot];
    d =
      '<p><b style="color:' +
      rcol(it.r) +
      '">[' +
      grN(it) +
      "] " +
      it.n +
      (enbLv(invSel, invSelK) ? " +" + enbLv(invSel, invSelK) : "") +
      "</b> <span>(" +
      ty +
      (c > 1 ? " · " + c + "개" : "") +
      ")</span></p><p>" +
      (it.d || "") +
      "</p><p>" +
      stTxt(it, invSel, enbLv(invSel, invSelK)) +
      cmpTxt(invSel, enbLv(invSel, invSelK)) +
      "</p><p>드랍: " +
      (it.from || "-") +
      " · 판매가 " +
      it.v +
      ' G</p><div class="ib">';
    var big = it.t === "w" || it.t === "a" || it.t === "x";
    if (it.t === "w" && !canUse(it))
      d += '<span class="mt">' + clsName(it.cls) + " 전용 무기라 지금은 장착할 수 없어요</span>";
    else if (it.t === "w" && nearInn) d += "";
    else if (big) d += '<button class="ibtn" data-a="eq">장착</button>';
    if (it.t === "p")
      d +=
        P.peq[it.k] === invSel
          ? '<button class="ibtn" data-a="punq">장착 해제</button><span class="mt">' +
            (PK.indexOf(it.k) + 1) +
            "번 칸에 장착됨</span>"
          : '<button class="ibtn" data-a="peq">' + (PK.indexOf(it.k) + 1) + "번 칸에 장착</button>";
    var lkd = big && lockOn(invSel, invSelK);
    if (big) d += lockBtn(lkd);
    if (lkd) d += '<span class="mt">잠근 장비는 팔 수 없어요</span>';
    else if (sellOK()) {
      d += '<button class="ibtn" data-a="sell">판매 (' + it.v + " G)</button>";
      if (c > 10 && !big) d += '<button class="ibtn" data-a="sell10">10개 판매 (' + it.v * 10 + " G)</button>";
      if (c > 1 && !big) d += '<button class="ibtn" data-a="sellall">모두 판매 (' + it.v * c + " G)</button>";
      d += '<button class="ibtn" data-a="multi">여러 개 골라 팔기</button>';
    } else d += '<span class="mt">상점이나 여관 근처에서 판매할 수 있어요</span>';
    d += "</div>";
    if (sellOK()) d += bagHint();
  } else
    d =
      '<p class="mt">아이템을 눌러 자세히 보세요. 빠르게 두 번 누르면 바로 장착해요.</p>' +
      (sellOK()
        ? '<div class="ib"><button class="ibtn" data-a="multi">여러 개 골라 팔기</button></div>' + bagHint()
        : "");
  $("idet").innerHTML = d;
}
function toggleInv() {
  var on = invEl.style.display !== "block";
  invEl.style.display = on ? "block" : "none";
  if (on) {
    invSel = null;
    invEqSel = null;
    invMulti = false;
    lastNS = sellOK();
    renderInv();
  }
}
$("invbtn").addEventListener("click", toggleInv);
$("iclose").addEventListener("click", function () {
  invEl.style.display = "none";
});
/* 같은 칸을 빠르게 두 번 누르면 장착 (장착 칸이면 해제). 유저 2026.12.26 "두번 탭해서 아이템 장착하게"
   첫 번째 누름에 오른쪽에 나온 [장착] 버튼을 대신 눌러 줌 → 못 끼는 무기 · 여관 앞 같은 규칙이 그대로 지켜짐 */
var invTapK = "",
  invTapT = 0;
function invTwice(b) {
  var u = b.getAttribute("data-u"),
    k = u ? "u" + u : b.getAttribute("data-id") ? b.getAttribute("data-id") + "|" + b.getAttribute("data-k") : "",
    t = performance.now(),
    two = k && k === invTapK && t - invTapT < 450;
  invTapK = two ? "" : k;
  invTapT = t;
  var q = two && $("idet").querySelector(u ? '[data-a="uneq"]' : '[data-a="eq"], [data-a="peq"]');
  if (!q) return false;
  var it = u ? null : ITEMS[invSel];
  q.click();
  if (it && it.t !== "p") {
    /* 방금 낀 장비를 오른쪽에 보여 줌 */
    invEqSel = it.t === "w" ? "w" : it.slot;
    invSel = null;
    renderInv();
  }
  return true;
}
invEl.addEventListener("click", function (e) {
  var b = e.target.closest ? e.target.closest("button") : e.target;
  if (!b || b.id === "iclose") return;
  var a = b.getAttribute("data-a");
  if (b.getAttribute("data-tab")) {
    invTab = b.getAttribute("data-tab");
    invSel = null;
    invEqSel = null;
  } else if (b.getAttribute("data-so")) {
    invSortSet(b.getAttribute("data-so"));
  } else if (b.getAttribute("data-id") && invMulti) {
    var pkey = b.getAttribute("data-id") + "|" + (b.getAttribute("data-k") | 0);
    if (invPick[pkey]) delete invPick[pkey];
    else if (!lockOn(b.getAttribute("data-id"), b.getAttribute("data-k"))) invPick[pkey] = true;
  } else if (invTwice(b)) {
    return;
  } else if (b.getAttribute("data-id")) {
    invSel = b.getAttribute("data-id");
    invSelK = b.getAttribute("data-k") | 0;
    invEqSel = null;
  } else if (a === "multi" && sellOK()) {
    invMulti = true;
    invPick = {};
    if (invSel && !lockOn(invSel, invSelK)) invPick[invSel + "|" + invSelK] = true;
    invSel = null;
    invEqSel = null;
  } else if (a === "mexit") {
    invMulti = false;
  } else if (a === "mnone") {
    invPick = {};
  } else if (a === "mall") {
    Object.keys(P.inv).forEach(function (id) {
      var it = ITEMS[id];
      if (!it || tabOf(it) !== invTab || it.t === "p" || it.rn || LZ_KEYS.indexOf(id) >= 0) return;
      for (var k = 0; k < (invOne(it) ? P.inv[id] : 1); k++) if (!lockOn(id, k)) invPick[id + "|" + k] = true;
    });
  } else if (a === "msell" && invMulti) {
    sellPicked();
  } else if (b.getAttribute("data-pu")) {
    P.peq[b.getAttribute("data-pu")] = null;
  } else if (b.getAttribute("data-u")) {
    invEqSel = b.getAttribute("data-u");
    invSel = null;
  } else if (a === "lock") {
    if (invEqSel) {
      var lid = invEqSel === "w" ? P.eqW : P.eq[invEqSel];
      if (P.lk[lid]) delete P.lk[lid];
      else if (lid) P.lk[lid] = 1;
    } else if (invSel && invOne(ITEMS[invSel])) lockSet(invSel, invSelK, !lockOn(invSel, invSelK));
  } else if (a === "uneq" && invEqSel) {
    unequip(invEqSel);
    invEqSel = null;
  } else if (a === "peq" && invSel) {
    P.peq[ITEMS[invSel].k] = invSel;
  } else if (a === "punq" && invSel) {
    P.peq[ITEMS[invSel].k] = null;
  } else if (a === "eq" && invSel) {
    equip(invSel, invSelK);
  } else if (a === "use" && invSel) {
    usePotion(invSel);
  } else if (a === "sell" || a === "sell10" || a === "sellall") {
    sellSel(a === "sellall" ? 1e9 : a === "sell10" || e.shiftKey ? 10 : 1);
  }
  renderInv();
});
/* 고른 칸 팔기: n개까지 (Shift = 10개, 유저 2026.12.24 "쉬프트 눌러서 열대로 파는 거").
   장비는 한 칸에 하나라 n > 1이면 같은 장비 중 강화 안 하고 안 잠근 것을 같이 고름. 다 끝나면 팔았는지(true)를 줌 */
function sellSel(n) {
  var no = Promise.resolve(false);
  if (!invSel || !P.inv[invSel] || !sellOK()) return no;
  var id = invSel,
    sk = invSelK,
    si = ITEMS[id],
    sb = invOne(si),
    en = enbLv(id, sk),
    msg = "";
  if (sb) {
    if (lockOn(id, sk)) return no;
    if (n > 1) {
      var ks = [sk];
      for (var k = 0; k < P.inv[id] && ks.length < n; k++)
        if (k !== sk && !enbLv(id, k) && !lockOn(id, k)) ks.push(k);
      if (ks.length > 1) {
        invPick = {};
        ks.forEach(function (k) {
          invPick[id + "|" + k] = true;
        });
        return sellPicked() || no;
      }
    }
    msg = (en ? josa(si.n + " +" + en, "을", "를") : josa(si.n, "을", "를")) + " 판매할까요?";
    if (en) msg += "\n\n강화된 장비예요. 팔면 강화 단계가 사라져요!";
  }
  /* 성화 제단 열쇠(보스 전리품)를 마지막 하나까지 팔려고 하면 한 번 더 묻기 */
  if (LZ_KEYS.indexOf(id) >= 0 && P.inv[id] <= n)
    msg +=
      (msg ? "\n\n" : "") +
      josa(si.n, "은", "는") +
      " 성화 제단 열쇠예요.\n다 팔면 다시 보스를 잡아야 해요. 그래도 팔까요?";
  return (msg ? askYes(msg) : Promise.resolve(true)).then(function (ok) {
    if (!ok || invSel !== id || !P.inv[id] || (sb && lockOn(id, sk))) return false;
    sellItem(id, n, sk);
    if (P.inv[id] && invSelK >= P.inv[id]) invSelK = P.inv[id] - 1;
    renderInv();
    return true;
  });
}
var shopTab = "w",
  shopKind = "w",
  shopKindLbl = "";
var SHOPK = {
  w: { tabs: [["w", "무기"]], btn: "상점 열기 (F)", title: "상점" },
  arm: {
    tabs: [
      ["a", "방어구"],
      ["x", "장신구"],
    ],
    btn: "방어구 상점 열기 (F)",
    title: "방어구 상점",
  },
  pot: { tabs: [["p", "물약"]], btn: "물약 상점 열기 (F)", title: "물약 상점" },
};
function shopList() {
  var L = [];
  Object.keys(ITEMS).forEach(function (id) {
    var it = ITEMS[id];
    if (!it.pr || it.t !== shopTab) return;
    if (it.t === "w" && it.cls !== wJob(P.job || "war")) return;
    L.push(id);
  });
  L.sort(function (a, b) {
    return ITEMS[a].pr - ITEMS[b].pr;
  });
  return L;
}
/* 물약 상점 (유저 2026.12.22 그림 "물약 효과 별로 나누고 그 안에 소중대"): 두 줄 카드, 왼쪽 큰 물약 그림 + 오른쪽 소·중·대 */
var POT_KIND = [
  ["hp", "체력 물약", "최대 체력을 회복 · 10초마다"],
  ["mp", "마나 물약", "최대 마나를 회복 · 10초마다"],
  ["at", "공격력 물약", "1분 동안 공격력 증가"],
  ["sp", "공격 속도 물약", "1분 동안 공격 속도 증가"],
  ["mv", "이동 속도 물약", "1분 동안 이동 속도 증가"],
];
/* 한 번에 살 개수 (유저 2026.12.24 편의 기능 "물약 10개씩 사기") */
var potN = 1;
function potShop() {
  return (
    '<div class="potn"><span>한 번에</span>' +
    [1, 10]
      .map(function (n) {
        return '<button data-n="' + n + '" class="' + (potN === n ? "on" : "") + '">' + n + "개씩</button>";
      })
      .join("") +
    '</div><div class="pots">' +
    POT_KIND.map(function (k) {
      return (
        '<div class="pot"><b>' +
        k[1] +
        '</b><div class="potb"><div class="potp"><img src="' +
        SPR["p_" + k[0] + "3"] +
        '" alt=""></div><div class="pots3">' +
        ["소", "중", "대"]
          .map(function (z, i) {
            var id = "p_" + k[0] + (i + 1),
              it = ITEMS[id],
              have = P.inv[id] | 0;
            return (
              '<button data-id="' +
              id +
              '"' +
              (P.gold < it.pr * potN ? " disabled" : "") +
              ' aria-label="' +
              it.n +
              " " +
              potN +
              '개 구매"><b>' +
              z +
              "</b><span>+" +
              Math.round(it.val * 100) +
              '%</span><span class="pr"><i class="coin"></i>' +
              won(it.pr * potN) +
              "</span>" +
              (have ? "<em>" + have + "</em>" : "") +
              "</button>"
            );
          })
          .join("") +
        "</div></div><small>" +
        k[2] +
        "</small></div>"
      );
    }).join("") +
    "</div>"
  );
}
function renderShop() {
  var h =
    '<div class="itabs">' +
    SHOPK[shopKind].tabs
      .map(function (t) {
        return (
          '<button class="' +
          (shopTab === t[0] ? "on" : "") +
          '" data-tab="' +
          t[0] +
          '">' +
          t[1] +
          "</button>"
        );
      })
      .join("") +
    "</div>";
  if (shopTab === "w")
    h +=
      '<p class="mt">' +
      (P.job
        ? JOBS[P.job].n + " 전용 무기만 판매해요. 다른 직업 무기는 몬스터가 떨어뜨려요."
        : "10레벨 전직 전에는 검만 판매해요. 다른 무기는 몬스터가 떨어뜨려요.") +
      "</p>";
  if (shopTab === "p") h += potShop();
  else
    shopList().forEach(function (id) {
      var it = ITEMS[id],
        off = P.gold < it.pr;
      h +=
        '<div class="si"><div class="ic">' +
        iconHtml(it) +
        '</div><div class="sn"><b style="color:' +
        rcol(it.r) +
        '">[' +
        GN[it.r] +
        "] " +
        it.n +
        "</b><span>" +
        stTxt(it) +
        '</span><span class="pr"><i class="coin"></i>' +
        won(it.pr) +
        '</span></div><button class="bt ' +
        (off ? "off" : "buy") +
        '" data-id="' +
        id +
        '"' +
        (off ? " disabled" : "") +
        ' aria-label="' +
        it.n +
        ' 구매">구매</button></div>';
    });
  $("items").innerHTML = h;
  shop.classList.toggle("potw", shopTab === "p");
  $("sg").innerHTML = '<i class="coin"></i>' + won(P.gold);
  document.querySelector("#shop h2 span").textContent =
    shopKind === "w" ? (P.job ? JOBS[P.job].n + " " : "") + "상점" : SHOPK[shopKind].title;
}
function toggleShop() {
  if (nearShop && typeof nearShop === "string") {
    shopKind = nearShop;
    if (
      !SHOPK[shopKind].tabs.some(function (t) {
        return t[0] === shopTab;
      })
    )
      shopTab = SHOPK[shopKind].tabs[0][0];
  }
  shop.style.display = shop.style.display === "block" ? "none" : "block";
  renderShop();
}
$("shopbtn").addEventListener("click", toggleShop);
$("sclose").addEventListener("click", function () {
  shop.style.display = "none";
});
$("items").addEventListener("click", function (e) {
  var b = e.target.closest("button");
  if (!b) return;
  var t = b.getAttribute("data-tab");
  if (t) {
    shopTab = t;
    renderShop();
    return;
  }
  if (b.getAttribute("data-n")) {
    potN = +b.getAttribute("data-n");
    renderShop();
    return;
  }
  var id = b.getAttribute("data-id"),
    it = id && ITEMS[id],
    n = it && it.t === "p" ? potN : 1;
  if (!it || P.gold < it.pr * n) return;
  P.gold -= it.pr * n;
  addItem(id, n);
  if (it.t === "w" && !P.eqW) equip(id);
  else if ((it.t === "a" || it.t === "x") && !P.eq[it.slot]) equip(id);
  fx.push({ x: P.x, y: P.y - 30, t: 1.2, s: it.n + (n > 1 ? " " + n + "개" : "") + " 구매!", c: FXC[it.r] });
  renderShop();
});
/* 첫 전직 값 (유저 2026.12.24 "직업 전직할 때 골드 필요하게"): 초록 슬라임만 잡아 Lv.10이 되면 34마리 · 골드 34G + 떨어진 재료를 팔아 약 180G + 퀘스트 */
var JOB1_COST = 300;
function renderJob() {
  var h = "";
  if (P.job)
    h =
      "<p><b>현재 직업: " +
      jobNm() +
      "</b></p><p>스킬: " +
      skInf(1)[0] +
      " — " +
      skInf(1)[1] +
      "</p><p>" +
      JOBS[P.job].p +
      jobMpTxt(P.job) +
      '</p><p class="mt">직업은 아래에서 1,000,000G로 바꿀 수 있어요.</p>';
  else if (P.lv < 10)
    h =
      '<p>나는 이 마을의 전직 교관이라네. <b>10레벨</b>이 되면 다시 찾아오게.</p><p class="mt">현재 Lv.' +
      P.lv +
      "</p>";
  else {
    h =
      "<p>전직할 직업을 골라보게. 전직하려면 <b>" +
      JOB1_COST +
      'G</b>가 필요하다네.</p><p class="' +
      (P.gold < JOB1_COST ? "j2no" : "mt") +
      '">내 골드 ' +
      P.gold.toLocaleString() +
      "G" +
      (P.gold < JOB1_COST ? " · 모자라면 여관이나 상점에서 슬라임 재료를 팔아 보게" : "") +
      "</p>";
    Object.keys(JOBS).forEach(function (k) {
      h +=
        '<button class="jb" data-j="' +
        k +
        '"' +
        (P.gold < JOB1_COST ? " disabled" : "") +
        '><img src="' +
        SPR["ch_" + k + "_front"] +
        '" alt=""><span><b>' +
        JOBS[k].n +
        "</b><small>" +
        JOBS[k].s +
        ": " +
        JOBS[k].d +
        '</small><small style="color:#7a4a00;font-weight:700">' +
        JOBS[k].p +
        jobMpTxt(k) +
        "</small></span></button>";
    });
  }
  $("jbody").innerHTML = '<img class="mst" src="' + SPR.master + '" alt="">' + h + j2JobHtml();
}
function toggleJob() {
  var j = $("job");
  j.style.display = j.style.display === "block" ? "none" : "block";
  renderJob();
}
$("jobbtn").addEventListener("click", toggleJob);
$("jclose").addEventListener("click", function () {
  $("job").style.display = "none";
});
$("jbody").addEventListener("click", function (e) {
  var b = e.target.closest("button");
  var k = b && b.getAttribute("data-j");
  if (!k || P.job || P.lv < 10 || P.gold < JOB1_COST) return;
  askYes(
    JOB1_COST + "G를 내고 " + JOBS[k].n + dfRo(JOBS[k].n) + " 전직할까요? 나중에 바꾸려면 1,000,000G가 들어요.",
    "전직하기",
  ).then(function (ok) {
    if (!ok || P.job || P.gold < JOB1_COST) return;
    P.gold -= JOB1_COST;
    jobPick(k);
  });
});
function jobPick(k) {
  P.job = k;
  P.mp = P.mm;
  P.sk = 0;
  wpnFix();
  fx.push({ x: P.x, y: P.y - 30, t: 1.6, s: JOBS[k].n + " 전직!", c: "#ffe066" });
  renderJob();
  saveNow(true); /* 전직은 바로 저장 */
}
/* 스킬 함수는 뒤 파일(룬 · 진화)이 감싸므로 이름을 바로 넘기지 말고 누를 때 부름 */
$("skl").addEventListener("click", function () {
  skill();
});
$("resp").addEventListener("click", respawn);
var started = false,
  myName = "",
  others = {},
  lastSaved = "",
  busy = false,
  SK = "legendrpg_save_v1",
  NK = "legendrpg_nick_v1";
function tmsg(t, err) {
  var e = $("tmsg");
  e.textContent = t || "";
  e.className = err ? "err" : "";
}
function ls(k, v) {
  try {
    if (v === undefined) return localStorage.getItem(k);
    localStorage.setItem(k, v);
  } catch (e) {
    return null;
  }
}
/* 같은 브라우저에서 창 두 개로 열면 저장 칸 하나를 같이 써서, 오래된 창이 옛날 능력치로 덮어쓴다
   ("새로고침하면 스탯 초기화"). 가장 나중에 시작한 창만 저장하고, 앞의 창에는 알림을 띄운다. */
var TABK = "legendrpg_tab_v1",
  tabId = Math.random().toString(36).slice(2, 10),
  tabLock = false;
function tabClaim() {
  ls(TABK, tabId + ":" + Date.now());
}
window.addEventListener("storage", function (e) {
  if (e.key !== TABK || !e.newValue || e.newValue.split(":")[0] === tabId || !started || tabLock) return;
  tabLock = true;
  var b = document.createElement("div");
  b.id = "tablock";
  b.textContent = "다른 창에서 게임을 열었어요. 이 창의 진행은 저장되지 않아요.";
  /* 새 창을 닫고 여기서 계속하고 싶으면: 새로고침해서 가장 최근 저장을 불러온다 */
  var rb = document.createElement("button");
  rb.textContent = "이 창에서 계속하기";
  rb.onclick = function () {
    location.reload();
  };
  b.appendChild(rb);
  document.body.appendChild(b);
});
function saveNow(force) {
  if (!started || tabLock) return;
  var j = snapSave();
  if (!force && j === lastSaved) return;
  lastSaved = j;
  ls(SK, j);
  if (typeof acctPush === "function") acctPush(force); /* 로그인했으면 서버에도 (js/account.js) */
}
setInterval(function () {
  saveNow(false);
}, 5000);
document.addEventListener("visibilitychange", function () {
  if (document.hidden) saveNow(true);
});
window.addEventListener("pagehide", function () {
  saveNow(true);
});

var STK = "legendrpg_story_v1";
function playStory() {
  return new Promise(function (res) {
    var box = $("story"),
      img = $("simg"),
      i = 0,
      dots = box.querySelectorAll("#sdots i");
    box.style.display = "flex";
    function show() {
      img.classList.remove("in");
      void img.offsetWidth;
      img.src = STORY[i];
      img.classList.add("in");
      $("sgo").style.display = i === 3 ? "block" : "none";
      $("shint").textContent =
        i === 3 ? "화면을 눌러 모험 시작!" : "화면을 눌러 다음으로 (" + (i + 1) + "/4)";
      for (var k = 0; k < dots.length; k++) dots[k].className = k === i ? "on" : "";
    }
    function done() {
      box.style.display = "none";
      box.onclick = null;
      window.removeEventListener("keydown", kh, true);
      ls(STK, "1");
      res();
    }
    function next() {
      if (i < 3) {
        i++;
        show();
      } else done();
    }
    function kh(e) {
      if (e.code === "Escape") {
        e.stopPropagation();
        e.preventDefault();
        done();
        return;
      }
      if (e.code === "Space" || e.code === "Enter" || e.code === "ArrowRight") {
        e.stopPropagation();
        e.preventDefault();
        next();
      }
    }
    window.addEventListener("keydown", kh, true);
    box.onclick = function (e) {
      if (e.target.id === "sskip") {
        done();
        return;
      }
      next();
    };
    show();
  });
}
$("treplay").addEventListener("click", function () {
  this.blur();
  playStory();
});

async function devHash(pw) {
  if (!window.crypto || !crypto.subtle) return "";
  var buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("legend-rpg-dev:" + pw));
  return Array.from(new Uint8Array(buf))
    .map(function (b) {
      return b.toString(16).padStart(2, "0");
    })
    .join("");
}
/* 닉네임 창을 잠깐 비밀번호 창으로 바꿔 쓴다. 맞으면 true, '다른 이름'을 누르면 false */
function askDevPw() {
  return new Promise(function (res) {
    var box = $("nick"),
      inp = $("nickin"),
      err = $("nickerr"),
      ok = $("nickok"),
      ban = box.querySelector(".qban b"),
      txt = box.querySelector("p"),
      keep = {
        ban: ban.innerHTML,
        txt: txt.innerHTML,
        ok: ok.textContent,
        ph: inp.placeholder,
        ml: inp.maxLength,
      },
      alt = document.createElement("button");
    ban.textContent = "개발자 확인";
    txt.innerHTML = "'개발자'는 비밀번호가 있어야 쓸 수 있는 이름이에요.";
    ok.textContent = "확인";
    inp.type = "password";
    inp.placeholder = "비밀번호";
    inp.maxLength = 40;
    inp.value = "";
    err.textContent = "";
    alt.textContent = "다른 이름 쓰기";
    alt.className = ok.className;
    alt.style.marginLeft = "6px";
    ok.parentNode.insertBefore(alt, ok.nextSibling);
    box.style.display = "flex";
    setTimeout(function () {
      inp.focus();
    }, 60);
    function done(v) {
      ban.innerHTML = keep.ban;
      txt.innerHTML = keep.txt;
      ok.textContent = keep.ok;
      inp.type = "text";
      inp.placeholder = keep.ph;
      inp.maxLength = keep.ml;
      inp.value = "";
      alt.remove();
      box.style.display = "none";
      if (!v) ls(NK, "");
      res(v);
    }
    async function submit() {
      var h = await devHash(inp.value);
      if (h && h === DEV_HASH) done(true);
      else {
        err.textContent = h ? "비밀번호가 틀렸어요." : "이 브라우저에서는 확인할 수 없어요.";
        inp.value = "";
      }
    }
    ok.onclick = submit;
    alt.onclick = function () {
      done(false);
    };
    inp.onkeydown = function (e) {
      if (e.key === "Enter" && !e.isComposing) submit();
    };
  });
}
function askNick() {
  return new Promise(function (res) {
    var box = $("nick"),
      inp = $("nickin"),
      err = $("nickerr"),
      ok = $("nickok");
    box.style.display = "flex";
    inp.value = "";
    err.textContent = "";
    setTimeout(function () {
      inp.focus();
    }, 60);
    function submit() {
      var nk = inp.value.trim();
      if (!/^[가-힣A-Za-z0-9]{2,8}$/.test(nk)) {
        err.textContent = "한글·영문·숫자 2~8자로 정해 주세요.";
        return;
      }
      if (safeNick(nk)) {
        err.textContent = safeNick(nk);
        return;
      }
      ls(NK, nk);
      box.style.display = "none";
      res(nk);
    }
    ok.onclick = submit;
    inp.onkeydown = function (e) {
      if (e.key === "Enter" && !e.isComposing) submit();
    };
  });
}
/* 플레이 가능한 곳: 링크(GitHub Pages) · 한 파일 HTML(file://, 선생님 허락을 받고 나눠 줌, tools/build-single.py)
   · localhost·127.0.0.1(개발·테스트). 다른 주소에 올린 복사본은 시작 못 함. */
var SITE_URL = "https://ailen6161.github.io/Legend-RPG/",
  SITE_HOSTS = ["ailen6161.github.io", "localhost", "127.0.0.1"];
function siteOK() {
  return location.protocol === "file:" || SITE_HOSTS.indexOf(location.hostname) >= 0;
}
function siteBlock() {
  tmsg("이 게임은 링크로만 할 수 있어요. 주소창에 " + SITE_URL + " 을 입력해 주세요.", true);
}
if (!siteOK()) siteBlock();
/* 게임 번호(날짜). 서버의 min_ver(tools/supabase-guard.sql)보다 작으면 시작 못 함. 새 HTML을 나눠 줄 때 올린다.
   인터넷이 안 되거나 서버에 함수가 없으면 그냥 시작 */
var GAME_VER = 20261223;
async function verOK() {
  var c = typeof sbClient === "function" && sbClient();
  if (!c || sbFull()) return true;
  try {
    var r = await Promise.race([
      c.rpc("min_ver"),
      new Promise(function (ok) {
        setTimeout(ok, 4000);
      }),
    ]);
    if (!r || r.error || !(r.data > GAME_VER)) return true;
  } catch (e) {
    return true;
  }
  tmsg(
    location.protocol === "file:"
      ? "예전 게임 파일이에요. 새 파일을 받아서 열어 주세요."
      : "새 버전이 나왔어요. 새로고침(Ctrl+Shift+R)해 주세요.",
    true,
  );
  return false;
}
async function begin() {
  if (!siteOK()) {
    siteBlock();
    return;
  }
  /* 한 파일 HTML을 고쳤으면 시작 못 함 (build-single.py __TAMP: 파일 글 해시로 서버 열쇠를 풂) */
  if (typeof __TAMP === "function" && __TAMP()) {
    alert("게임 파일이 바뀌어서 실행할 수 없어요.\n원래 받은 파일을 다시 받아서 열어 주세요.");
    return;
  }
  if (busy) return;
  busy = true;
  try {
    if (!(await verOK())) {
      busy = false;
      return;
    }
    /* 로그인했으면 서버 기록을 먼저 불러온다 (js/account.js) */
    if (typeof acctBeforeStart === "function" && !(await acctBeforeStart())) {
      busy = false;
      return;
    }
    myName = ls(NK) || "";
    if (!myName) myName = await askNick();
    /* '개발자' 이름은 비밀번호가 맞아야 쓸 수 있다. 틀리거나 취소하면 다른 이름을 정한다 */
    while (isDevName(myName)) {
      if (await askDevPw()) {
        DEV_OK = true;
        break;
      }
      myName = await askNick();
    }
    if (DEV_OK)
      setTimeout(function () {
        fx.push({ x: P.x, y: P.y - 44, t: 3, s: "개발자 모드: F2 또는 ` 키", c: "#7fe8ff" });
      }, 1500);
    /* 프롤로그는 진짜 처음 하는 사람만. 봤다는 표시(STK)는 기기에만 있어서, 기기·브라우저·파일이 바뀌거나 저장이 지워진 뒤
       로그인하면 키우던 캐릭터인데도 다시 나왔음 (유저 2026.12.24 "업뎃하면 갑자기 프롤로그 나옴") */
    var sv = ls(SK);
    if (sv) ls(STK, "1");
    else if (!ls(STK)) await playStory();
    if (sv) {
      try {
        applySave(JSON.parse(sv));
      } catch (e) {
        console.error(e);
      }
    }
    lastSaved = snapSave();
    tabClaim();
    started = true;
    $("title").style.display = "none";
    tmsg("");
    $("net").textContent = myName + " · 싱글";
    saveNow(true);
    setTimeout(statHello, 2500); /* 예전 능력치를 옮겼으면 알려 줌 (stats-potions.js) */
  } catch (e) {
    console.error(e);
    tmsg("시작하지 못했어요. 새로고침 후 다시 눌러 주세요.", 1);
  }
  busy = false;
}
$("tstart").addEventListener("click", begin);
function loop(t) {
  /* 화면이 1초에 120번 바뀌는 휴대폰: 한 장 걸러 그림(60번이면 충분, 배터리 · 뜨거워짐). 90번짜리는 그대로 */
  if (PHONE && t - t0 < 10) return requestAnimationFrame(loop);
  var dt = Math.min(0.05, (t - t0) / 1000 || 0);
  t0 = t;
  try {
    musTick(dt);
    if (started) update(dt);
    draw();
  } catch (e) {
    console.error(e);
  }
  requestAnimationFrame(loop);
}

/* 옛 사냥터 지우기 (유저 요청 "보스방으로 이동하면 그 뒤에 의미 없는 그게 남아 있던데 삭제"):
   초록 초원·고블린 숲·스켈레톤 던전·골렘 유적의 원래 사냥터는 넓힌 복사본(na·nb·nc·nd)으로 옮겨서 비어 있었다.
   보스방 가는 통로와 보스방만 남기고(ZONES a~d 사각형·walk도 줄임) 그 자리의 나무·장식·귀환 포탈·야영지를 지운다.
   복사본을 다 만든 뒤라야 하므로 core.js 맨 끝에서. */
var OLD_FIELDS = [
  { x: 0, y: 0, w: 868, h: 832 },
  { x: 1792, y: 0, w: 928, h: 736 },
  { x: 2784, y: 0, w: 928, h: 736 },
  { x: 3776, y: 0, w: 792, h: 832 },
  { x: 4568, y: 0, w: 136, h: 360 } /* 골렘 보스방 통로 위아래 */,
  { x: 4568, y: 472, w: 136, h: 360 },
];
function inOldField(x, y) {
  return OLD_FIELDS.some(function (r) {
    return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
  });
}
trees = trees.filter(function (t) {
  return !inOldField(t[0], t[1]);
});
DEC = DEC.filter(function (d) {
  return !inOldField(d[0], d[1]);
});
PORTALS = PORTALS.filter(function (p) {
  return !inOldField(p.x, p.y);
});
["a", "b", "c", "d"].forEach(function (k) {
  delete CAMPS[k];
});
/* 보스방 나가는 포탈 (유저 제보 "보스방에 들어갈 수는 있는데 나가지를 못함"): 옛 사냥터의 귀환 포탈을 지우면서 나가는 길이 없어졌다.
   보스방 통로(들어온 자리 옆)에 두고, 들어올 때 탄 포탈 앞(넓힌 사냥터)으로 돌려보낸다. */
var BOSS_EXITS = [
  [900, 436, NA.x + NZ_W - 160, NA.y + 436, "초록 슬라임 초원"],
  [2464, 784, NB.x + 960, NB.y + NZ_H - 200, "고블린 숲"],
  [3520, 784, NC.x + 1024, NC.y + NZ_H - 200, "스켈레톤 던전"],
  [4630, 416, GLD.x + NZ_W - 160, GLD.y + 416, "골렘 유적"],
];
BOSS_EXITS.forEach(function (e) {
  PORTALS.push({ x: e[0], y: e[1], l: josa(e[4], "으로", "로") + " 나가기", t: "나가기", to: [e[2], e[3], e[4]] });
});
