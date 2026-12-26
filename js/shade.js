"use strict";
/* ===== 햇빛 그림자 + 지금 시각에 맞춘 낮 · 저녁 · 밤 (유저 2026.12.24) =====
   "캐릭터는 입체인데 배경은 입체가 아니라 불쾌한 골짜기 느낌" → 집 · 나무 · 바위 · 몬스터 · 사람이 같은 햇빛을 받아
   같은 쪽으로 그림자가 눕는다. "현재 시간대대로 낮, 밤, 저녁" → 한국 시각으로 색과 그림자 방향이 바뀐다.
   - 유적 · 던전 · 폐광(SUN_CAVE)은 늘 어둡고 불빛 둘레만 밝음.
   - 햇빛이 닿는 구역(SUN_SKY)만 시각에 따라 어두워짐. 용암 지대 · 거꾸로 된 숲 · 던전 · 바다 속처럼 햇빛이 안 닿는 곳은
     짧고 옅은 그림자 + 시간에 따라 채도만 조금 (유저 "딱히 영향을 안받으니까 채도 같은 거만 좀 조정해").
   - 그림자: 그림을 발끝에서 눕혀 작은 도화지(게임 1도트 = 1칸) 한 장에 모아 한 색으로 칠하고 한 번에 붙임
     → 겹쳐도 안 진해짐. 안 움직이는 장식은 화면보다 넓게 한 번 만들어 두고 다시 씀.
   - 밤: 작은 빛 지도(등불 · 불 · 수정 · 포탈 · 사람 둘레)를 곱하기로 덮음. 이름 · 체력 줄은 그 위에 그려 안 어두워짐(LBQ).
   그리는 차례는 core.js draw(): 바닥 → sunGround() → … → 몸들 → sunNight() → 스킬 · 숫자 */
var SUN_C = "#120a22",
  /* 구역: 밤이 얼마나 어두워지나 (원래 어두운 숲 · 폭풍 산 · 보스방은 덜) */
  SUN_SKY = {
    h: 1,
    a: 1,
    b: 0.5,
    na: 1,
    sb: 1,
    sr: 1,
    nb: 1,
    go: 0.65,
    gk: 0.5,
    sc: 1,
    sh: 1,
    st: 1,
    sv: 1,
    sn: 1,
    sy: 1,
    sk: 1,
    sd: 0.5,
    mw: 1,
    mk: 1,
    ms: 1,
    my: 1,
    mf: 0.6,
    mb: 0.5,
  },
  /* 햇빛이 안 드는 유적 · 던전 · 폐광: 시각과 상관없이 늘 어둡고 화로 · 수정 · 룬 · 사람 둘레만 밝음
     (유저 2026.12.24 "유적 같은 거 어두운 느낌 더 넣어줘"). 곱하는 색 r,g,b */
  SUN_CAVE = {
    dr: [132, 138, 178],
    nd: [126, 136, 172],
    ga: [132, 120, 172],
    gn: [112, 132, 184],
    nc: [130, 144, 182],
    sa: [146, 140, 190],
    sg: [134, 134, 168],
    mg: [132, 120, 156],
    mh: [168, 158, 184],
    dg: [168, 162, 200],
  },
  /* 바닥 그림에 그려져 있는 불 · 룬 (구역 왼쪽 위에서) [x, y, 반지름, 색, 세기] */
  // prettier-ignore
  SUN_FIX = {
    dr: [
      [668, 243, 125, "w"], [832, 243, 125, "w"], [671, 530, 135, "w"], [939, 641, 135, "w"], [560, 798, 135, "w"], [827, 909, 135, "w"],
      [750, 770, 190, "c", 0.75], [898, 578, 55, "c", 0.7], [997, 749, 50, "c", 0.7], [532, 889, 60, "c", 0.7], [472, 977, 55, "c", 0.7],
      [648, 1006, 50, "c", 0.6], [176, 955, 60, "c", 0.7], [1312, 959, 60, "c", 0.7], [1339, 791, 60, "c", 0.7], [333, 1084, 50, "c", 0.6],
      [1023, 1135, 60, "c", 0.7], [1192, 1146, 65, "c", 0.7], [478, 1149, 60, "c", 0.7], [678, 1276, 50, "c", 0.6],
    ],
  },
  /* 화창한 낮 (유저 2026.12.26 "낮도 채도랑 조정해줘 낮의 화창한 느낌이 없어서 별로임"): 채도 · 밝기 · 대비.
     하늘섬 · 눈밭은 이미 밝아서 밝기를 거의 안 올림(하얗게 날아감), 어두운 고블린 숲은 더 올림, 폭풍 산은 조금만 */
  SUN_DAY = {
    "": [1.36, 1.12, 1.03],
    a: [1.18, 1.08, 1.02],
    na: [1.25, 1.1, 1.02],
    sb: [1.28, 1.1, 1.02],
    b: [1.18, 1.05, 1],
    nb: [1.4, 1.24, 1.02],
    go: [1.36, 1.2, 1.02],
    gk: [1.3, 1.15, 1.02],
    sc: [1.4, 1, 1.03],
    sh: [1.32, 1.01, 1.03],
    st: [1.32, 1.01, 1.03],
    sv: [1.32, 1.01, 1.03],
    sn: [1.32, 1.01, 1.03],
    sy: [1.32, 1.01, 1.03],
    sk: [1.32, 1.01, 1.03],
    sd: [1.15, 1, 1.02],
    ms: [1.3, 1.01, 1.03],
    my: [1.3, 1.01, 1.03],
    mb: [1.15, 1, 1.02],
    mk: [1.36, 1.14, 1.02],
    mf: [1.16, 1.06, 1.02],
  },
  /* 예고 색이 그대로 보여야 하는 곳은 채도도 안 바꿈 */
  SUN_PLAIN = /^(d|c|r|du|dw|dg|ob|fb|wx)$/,
  /* 시각: 곱하는 색 r,g,b · 등불 세기 · 햇빛 안 닿는 곳의 채도 */
  SUN_T = [
    [0, 126, 139, 204, 1, 0.8],
    [4, 126, 139, 204, 1, 0.8] /* 새벽 시작 */,
    [4.9, 134, 164, 226, 0.85, 0.84] /* 푸른 새벽 */,
    [5.6, 178, 186, 230, 0.6, 0.9],
    [6.2, 240, 204, 210, 0.35, 0.95] /* 해 뜰 무렵 */,
    [6.9, 255, 228, 208, 0.12, 0.98],
    [8, 255, 255, 255, 0, 1],
    [16.5, 255, 255, 255, 0, 1],
    [17.6, 255, 234, 208, 0.12, 1.08],
    [18.6, 255, 206, 178, 0.45, 1.1],
    [19.4, 212, 166, 182, 0.75, 0.96],
    [20.3, 150, 149, 202, 0.95, 0.86],
    [21, 126, 139, 204, 1, 0.8],
    [24, 126, 139, 204, 1, 0.8],
  ],
  SUN_RISE = 5.7,
  SUN_SET = 19.4;
/* 개발자 창 · 시험: 시각을 정해서 봄 (내 화면만) */
var sunSet = null;
function sunHour() {
  if (sunSet !== null) return sunSet;
  return (Date.now() / 36e5 + 9) % 24; /* 한국 시각 */
}
/* 지금 빛: k 옆으로 눕는 만큼(+ 오른쪽) · q 뒤로 눕는 만큼 · a 그림자 진하기 · c 곱하는 색(없으면 null) · l 등불 · s 채도 */
var SUN = { k: 0.6, q: 0.4, a: 0.36, c: null, l: 0, s: 1, z: "", m: 0 /* 새벽 안개 */, d: 0 /* 화창한 낮 */ };
function sunNow() {
  var z = zoneOf(P.x, P.y).id,
    sky = SUN_SKY[z] || 0,
    h = OPT.day ? sunHour() : 15,
    i = 0,
    u,
    v;
  while (i < SUN_T.length - 2 && h >= SUN_T[i + 1][0]) i++;
  var A = SUN_T[i],
    B = SUN_T[i + 1],
    p = (h - A[0]) / (B[0] - A[0]),
    mix = function (n) {
      return A[n] + (B[n] - A[n]) * p;
    };
  SUN.z = z;
  SUN.c = null;
  SUN.l = SUN.m = SUN.d = 0;
  SUN.s = sky || SUN_PLAIN.test(z) || bossHere() ? 1 : mix(5);
  if (!sky) {
    SUN.k = 0.42;
    SUN.q = 0.2;
    SUN.a = 0.2;
    if (OPT.day && SUN_CAVE[z]) {
      SUN.c = SUN_CAVE[z];
      SUN.l = 1;
      SUN.s = 1;
    }
    return SUN;
  }
  if (h >= SUN_RISE && h < SUN_SET) {
    /* 해: 아침엔 왼쪽으로 길게 → 한낮에 짧게 → 저녁엔 오른쪽으로 길게 */
    u = ((h - SUN_RISE) / (SUN_SET - SUN_RISE)) * 2 - 1;
    v = Math.abs(u);
    SUN.k = (u < 0 ? -1 : 1) * Math.min(1, v / 0.04) * (0.42 + 0.68 * v);
    SUN.q = 0.32 + 0.1 * v;
    SUN.a = 0.36 * Math.min(1, (1 - v) / 0.12);
  } else {
    /* 달: 짧고 옅게 */
    u = (((h - SUN_SET + 24) % 24) / (24 - SUN_SET + SUN_RISE)) * 2 - 1;
    v = Math.abs(u);
    SUN.k = (u < 0 ? -1 : 1) * Math.min(1, v / 0.04) * (0.34 + 0.3 * v);
    SUN.q = 0.28;
    SUN.a = 0.22 * Math.min(1, (1 - v) / 0.12);
  }
  var c = [mix(1), mix(2), mix(3)].map(function (n) {
    return Math.round(255 - (255 - n) * sky);
  });
  if (Math.min(c[0], c[1], c[2]) < 252) SUN.c = c;
  SUN.l = mix(4);
  SUN.d = Math.max(0, Math.min(1, (h - 6.9) / 1.6, (18.4 - h) / 2.2));
  SUN.a += 0.05 * SUN.d;
  SUN.m = Math.max(0, Math.min(1, (h - 4.2) / 0.8, (7.4 - h) / 1.2)) * (0.5 + 0.5 * sky);
  return SUN;
}

/* ---------- 그림자 ---------- */
/* 그림 한 장에 물건이 여러 개 떨어져 있는 장식: 따로 선 조각들 (x,y,w,h). 조각마다 제 발끝에서 눕힘 */
// prettier-ignore
var SUN_CUT = {
  sky_o_fount2: "0,0,22,22",
  df_o_fo3: "0,0,276,126",
  df_o_fo17: "14,0,55,99",
  df_o_fa26: "0,0,105,126",
  df_o_fa1: "75,0,210,165 0,17,74,122",
  df_o_le50: "0,0,56,56",
  df_o_le48: "0,0,79,74",
  df_o_ro25: "0,0,84,55",
  df_o_ro6: "211,0,63,119 102,2,109,74 0,82,99,67",
  df_o_ro19: "62,0,75,41 13,11,35,30",
  df_o_ro20: "137,9,45,57",
  df_o_ro12: "0,0,137,100",
  df_o_na5: "0,33,65,114",
  df_o_nc0: "0,0,48,72",
  df_o_nc13: "0,0,18,31",
  df_o_gr42: "0,0,111,123",
  df_o_gr39: "62,0,128,74 0,74,221,121",
  df_o_gr22: "15,0,47,26",
  df_o_jf27: "0,0,280,208",
  df_o_wr30: "24,0,51,90",
  df_o_wr39: "2,0,37,76",
  df_o_wr2: "1,0,36,77",
  df_o_wr34: "0,0,82,87",
  df_o_we43: "55,0,54,133 0,14,58,125 4,145,44,44",
  df_o_we31: "0,0,54,49",
  df_o_ru52: "70,3,34,64",
  df_o_we27: "0,0,54,85",
  df_o_ru18: "21,0,13,23",
  df_o_we4: "0,0,79,88",
  df_o_we53: "0,0,26,30",
  df_o_ru41: "68,7,41,21",
  df_o_we49: "0,0,143,95 186,43,56,94 120,52,58,55",
  df_o_ru2: "18,0,8,18",
  df_o_cn27: "0,0,186,56",
  df_o_cn81: "0,0,30,70 41,5,30,49",
  df_o_cn62: "1,0,23,48 22,19,36,37",
  df_o_cn31: "0,0,31,38 34,6,76,30 28,14,19,40",
  df_o_cn61: "4,3,19,42",
  df_o_cn1: "10,0,35,61 0,8,20,52",
  df_o_cn71: "7,0,21,18 26,9,18,9",
  df_o_cn6: "0,0,19,56 17,0,30,62",
  df_o_cn37: "16,0,42,48",
  df_o_cn43: "6,0,37,42",
  df_o_cn74: "0,15,16,14",
  df_o_cn17: "22,0,31,53",
  df_o_cn20: "0,0,42,52",
  df_o_tp1: "0,0,47,64",
  df_o_cn0: "23,0,15,23",
  df_o_tp70: "5,0,19,48",
  df_o_tp76: "4,0,7,16 3,15,11,18",
  df_o_tp4: "0,32,11,17",
  dfa_o_na5: "0,33,65,114",
  dfa_o_cn81: "0,0,30,70 41,5,30,49",
  dfa_o_cn61: "4,3,19,42",
  dfa_o_tp1: "0,0,47,64",
  dfa_o_cn31: "0,0,31,38 34,6,76,30 28,14,19,40",
  dfa_o_cn27: "0,0,186,56",
  /* 새 지형 장식 (tools/build-far-fields.py) */
  df_o_tcn0: "23,0,15,23 0,11,10,12",
  df_o_tcn20: "15,0,15,23",
  df_o_tcn23: "0,5,22,52",
  df_o_tcn37: "0,15,19,36 240,25,44,35 99,113,17,13",
  df_o_tcn90: "0,68,13,12",
  df_o_tgr47: "62,0,128,74",
  df_o_tjfarch: "123,100,14,29",
  df_o_tro40: "0,0,65,43",
  df_o_tru59: "147,108,12,37",
  df_o_tru77: "0,3,31,58",
  df_o_ttp44: "39,0,33,52",
  df_o_ttp66: "48,1,8,16",
  df_o_ttp83: "0,45,21,18",
  df_o_twe66: "84,0,22,22",
};
/* 바닥에 붙은 것 · 빛나는 것은 그림자 없음 */
var SUN_NO = /^(lv_l|fd_o_l(pit|vol|arc|wal)|gy_bones|bn|gate|df_o_(na45|ro8|mi26|le56|tp15|tp76|jf54))/;
var sunCutC = {},
  sunQ = [] /* 이번 프레임에 그린 몸들 → 다음 프레임 바닥에 */,
  sunOwn = null,
  sunEl = 0 /* 엘리트를 작은 도화지에 그리는 동안의 크기 배율 (elite.js) */,
  sunS = null /* 안 움직이는 그림자 도화지 */,
  SUN_G = 48 /* 안 움직이는 그림자를 붙이는 칸 */,
  sunLt = []; /* 둘레의 안 움직이는 빛 */
/* 몸 그림을 그릴 때 같이 부름. x 가운데 · y 땅에 닿는 높이 · up 땅에서 뜬 높이 · sc 크기 배율
   f [sx, sy, sw, sh, 가운데, 발끝] = 큰 그림에서 한 칸만 · o 주인(x,y): 그새 움직인 만큼 따라감 */
function sunAdd(im, x, y, up, flip, sc, f, o) {
  if (!OPT.sha || !im || !im.width || g.globalAlpha < 0.6) return;
  if (g.canvas !== cv && !sunEl) return; /* 펫은 작은 도화지에 그림 */
  if (sunEl) sc = (sc || 1) * sunEl;
  o = o || sunOwn;
  sunQ.push({ im: im, x: o ? x - o.x : x, y: o ? y - o.y : y, up: up, fl: flip, sc: sc || 1, f: f, o: o });
}
/* 보스 그림판의 한 칸 f = [x, y, w, h, 가운데, 발끝] */
function sunFr(A, f, m, flip) {
  if (f && A && A.complete) sunAdd(A, m.x, m.y + 12, 0, flip, 1, f, m);
}
function sunCutOf(k, im) {
  var L = sunCutC[k];
  if (L) return L;
  var c = document.createElement("canvas"),
    q = c.getContext("2d");
  c.width = im.width;
  c.height = im.height;
  q.drawImage(im, 0, 0);
  L = sunCutC[k] = [{ im: c }];
  SUN_CUT[k].split(" ").forEach(function (s) {
    var r = s.split(",").map(Number);
    q.clearRect(r[0], r[1], r[2], r[3]);
    L.push({ im: im, r: r });
  });
  return L;
}
function sunCv(o, w, h) {
  o = o || { c: document.createElement("canvas") };
  if (o.c.width !== w || o.c.height !== h) {
    o.c.width = w;
    o.c.height = h;
    o.q = o.c.getContext("2d");
  } else {
    o.q.setTransform(1, 0, 0, 1, 0, 0);
    o.q.clearRect(0, 0, w, h);
  }
  return o;
}
function sunInk(o) {
  o.q.setTransform(1, 0, 0, 1, 0, 0);
  o.q.globalCompositeOperation = "source-in";
  o.q.fillStyle = SUN_C;
  o.q.fillRect(0, 0, o.c.width, o.c.height);
  o.q.globalCompositeOperation = "source-over";
}
/* 안 움직이는 것 (장식 · 분수) + 둘레의 빛 목록 */
function sunStill(x0, y0, w, h, M) {
  var o = (sunS = sunCv(sunS, w + M * 2, h + M * 2)),
    q = o.q,
    k = SUN.k,
    Q = SUN.q,
    lamp = !!SUN_SKY[SUN.z] || !!SUN_CAVE[SUN.z];
  o.x = x0 - M;
  o.y = y0 - M;
  o.t = performance.now();
  o.w = o.c.width;
  o.h = o.c.height;
  o.free = false;
  o.wait = false;
  o.k = k;
  o.zq = Q;
  o.gw = Math.ceil(o.c.width / SUN_G);
  o.on = new Uint8Array(o.gw * Math.ceil(o.c.height / SUN_G)); /* 그림자가 있는 칸만 붙이려고 표시 */
  function mark(x, y, l, r, up) {
    /* 발끝 (x, y)에서 왼쪽 l · 오른쪽 r · 위로 up만큼인 그림이 누웠을 때 덮는 칸 */
    var a = Math.floor((x - l + Math.min(0, k * up) - 1) / SUN_G),
      b = Math.floor((x + r + Math.max(0, k * up) + 1) / SUN_G),
      c = Math.floor((y - Q * up - 1) / SUN_G),
      d = Math.floor((y + 1) / SUN_G);
    for (var j = Math.max(0, c); j <= d && j * o.gw < o.on.length; j++)
      for (var i = Math.max(0, a); i <= b && i < o.gw; i++) o.on[j * o.gw + i] = 1;
  }
  sunLt.length = 0;
  if (SUN_FIX[SUN.z]) {
    var Z0 = zoneOf(P.x, P.y);
    SUN_FIX[SUN.z].forEach(function (L) {
      sunLt.push([Z0.x + L[0], Z0.y + L[1], L[2], L[3], L[4] || 1]);
    });
  }
  function one(id, im, x, y) {
    if (!im) return;
    if (!im.complete && !im.getContext) return void (o.wait = true);
    if (!im.width) return;
    if (lamp && SUN_LT[id])
      SUN_LT[id].forEach(function (L) {
        sunLt.push([x + L[0], y - L[1], L[2], L[3], L[4] || 1]);
      });
    if (!OPT.sha || im.height < 15 || SUN_NO.test(id)) return;
    y -= edgeFoot(im)[2] + 2; /* 그림 아래 빈 줄 */
    var b = im.height - edgeFoot(im)[2];
    if (SUN_CUT[id])
      sunCutOf(id, im).forEach(function (c) {
        var r = c.r;
        if (!r) {
          q.setTransform(1, 0, -k, Q, x - o.x, y - o.y);
          q.drawImage(c.im, -im.width / 2, -b);
          mark(x - o.x, y - o.y, im.width / 2, im.width / 2, b);
          return;
        }
        q.setTransform(1, 0, -k, Q, x - o.x, y - o.y - (b - r[1] - r[3]));
        q.drawImage(im, r[0], r[1], r[2], r[3], r[0] - im.width / 2, -r[3], r[2], r[3]);
        mark(x - o.x, y - o.y - (b - r[1] - r[3]), im.width / 2 - r[0], r[0] + r[2] - im.width / 2, r[3]);
      });
    else {
      q.setTransform(1, 0, -k, Q, x - o.x, y - o.y);
      q.drawImage(im, -im.width / 2, -b);
      mark(x - o.x, y - o.y, im.width / 2, im.width / 2, b);
    }
  }
  treeGrid();
  for (var gx = Math.floor((o.x - 230) / TG_C); gx <= Math.floor((o.x + w + M * 2 + 230) / TG_C); gx++)
    for (var gy = Math.floor((o.y - 60) / TG_C); gy <= Math.floor((o.y + h + M * 2 + 180) / TG_C); gy++) {
      var c = tgDraw[((gx & 1023) << 10) | (gy & 1023)];
      if (c)
        for (var i = 0; i < c.length; i++) {
          var t = trees[c[i]],
            id = typeof t[2] === "string" ? t[2] : "t" + t[2];
          one(id, IMG[id], Math.round(t[0]), Math.round(t[1] + (t[4] === undefined ? 14 : t[4])));
        }
    }
  DEC.forEach(function (d) {
    if (d[0] < o.x - 60 || d[0] > o.x + w + M * 2 + 60 || d[1] < o.y - 20 || d[1] > o.y + h + M * 2 + 80)
      return;
    var id = typeof d[2] === "string" ? d[2] : "d" + d[2];
    one(id, IMG[id], Math.round(d[0]), Math.round(d[1] + 4));
  });
  if (SUN.z === "h") {
    one("fountain", IMG.fountain, fountain.x, fountain.y + 34);
    one("pachin", pcSprImg, PCX, PCY + 2);
  }
  if (OPT.sha) {
    sunInk(o);
    /* 하늘섬 · 구름 절벽: 땅이 없는 허공에는 그림자가 안 짐 (바닥 그림의 뚫린 자리를 지움) */
    var Z1 =
      typeof TER_Z !== "undefined" &&
      TER_Z[SUN.z] &&
      TER_Z[SUN.z].c &&
      (skyZoneAt(P.x, P.y) || dfZoneAt(P.x, P.y));
    if (Z1) {
      var im1 = imgOn(Z1.img);
      if (!im1.complete || !im1.naturalWidth) o.wait = true;
      else {
        q.globalCompositeOperation = "destination-in";
        q.drawImage(im1, Z1.o.x - o.x, Z1.o.y - o.y);
        q.globalCompositeOperation = "source-over";
      }
    }
  }
}
/* 가만히 있는 그림자 도화지가 화면을 덮게 (아니면 다시 만듦). 그림자도 빛도 없으면 null */
function sunFit(x0, y0, w, h) {
  var s = sunS,
    B = gsBox() /* 사냥터 통째로 (ground.js 바닥 한 장): 걸어도 다시 안 만듦 */,
    u = B ? 2 : 1;
  if (!OPT.sha && !SUN.c) return null;
  if (
    !s ||
    (B
      ? s.x !== B.x || s.y !== B.y || s.w !== B.w || s.h !== B.h
      : s.free ||
        x0 < s.x ||
        y0 < s.y ||
        x0 + w > s.x + s.w ||
        y0 + h > s.y + s.h ||
        s.w < w + 220 ||
        s.w > w + 900) ||
    Math.abs(s.k - SUN.k) > 0.015 * u ||
    (s.zq !== SUN.q && Math.abs(s.zq - SUN.q) > 0.01 * u) ||
    s.n !== trees.length + DEC.length ||
    s.sha !== OPT.sha ||
    (s.wait && !B && performance.now() - s.t > 500)
  ) {
    if (B) sunStill(B.x, B.y, B.w, B.h, 0);
    else sunStill(x0, y0, w, h, 110);
    sunS.n = trees.length + DEC.length;
    sunS.sha = OPT.sha;
    s = sunS;
  }
  return s;
}
function sunGround(cx, cy, vw, vh) {
  sunNow();
  sunSat();
  var x0 = Math.floor(cx) - 1,
    y0 = Math.floor(cy) - 1,
    w = Math.ceil(vw) + 3,
    h = Math.ceil(vh) + 3,
    L = sunQ,
    s = sunFit(x0, y0, w, h);
  sunQ = [];
  if (!OPT.sha || SUN.a < 0.01) return;
  var a0 = g.globalAlpha,
    T = g.getTransform(),
    X = function (v) {
      return Math.round((s.x + v * SUN_G) * T.a + T.e);
    },
    Y = function (v) {
      return Math.round((s.y + v * SUN_G) * T.d + T.f);
    };
  g.globalAlpha = SUN.a;
  /* 안 움직이는 그림자: 있는 칸만, 옆으로 이어진 칸은 한 번에. 칸 사이가 벌어지지 않게 화면 도트에 맞춤 */
  g.setTransform(1, 0, 0, 1, 0, 0);
  var i0 = Math.floor((x0 - s.x) / SUN_G),
    i1 = Math.min(s.gw - 1, Math.floor((x0 + w - s.x) / SUN_G)),
    j1 = gsOn
      ? -1
      : Math.floor((y0 + h - s.y) / SUN_G); /* 바닥 한 장(ground.js)에 이미 들어 있으면 안 그림 */
  for (var j = Math.floor((y0 - s.y) / SUN_G); j <= j1; j++)
    for (var i = i0; i <= i1; i++) {
      if (!s.on[j * s.gw + i]) continue;
      var e = i;
      while (e < i1 && s.on[j * s.gw + e + 1]) e++;
      var sw = Math.min(s.c.width, (e + 1) * SUN_G) - i * SUN_G,
        sh = Math.min(s.c.height, (j + 1) * SUN_G) - j * SUN_G,
        dx = X(i),
        dy = Y(j);
      g.drawImage(s.c, i * SUN_G, j * SUN_G, sw, sh, dx, dy, X(i + sw / SUN_G) - dx, Y(j + sh / SUN_G) - dy);
      i = e;
    }
  /* 움직이는 몸들 */
  if (L.length && liteN() < 2) {
    g.imageSmoothingEnabled = true;
    L.forEach(function (e) {
      var x = e.o ? e.o.x + e.x : e.x,
        y = (e.o ? e.o.y + e.y : e.y) - 1,
        f = e.f,
        c = e.sc;
      if (x < x0 - 200 || x > x0 + w + 200 || y < y0 - 20 || y > y0 + h + 120) return;
      var im = sunSil(e.im, f);
      g.setTransform(T);
      g.transform(e.fl ? -c : c, 0, -SUN.k * c, SUN.q * c, x, y);
      g.drawImage(im, f ? -f[4] : -im.width / 2, (f ? -f[5] : -im.height) - e.up / c);
    });
    g.imageSmoothingEnabled = false;
  }
  g.setTransform(T);
  g.globalAlpha = a0;
}
/* 그림 한 장(또는 그 안의 한 칸 f)을 그림자 색으로. 한 번 만들어 두고 씀. 펫처럼 그림이 계속 바뀌는 도화지는 매번 */
var sunSilC = new WeakMap(),
  sunTmp = null;
function sunSil(im, f) {
  var live = !!im.sunLive,
    M = !live && sunSilC.get(im),
    k = f ? f[0] + "," + f[1] + "," + f[2] : "",
    w = f ? f[2] : im.width,
    h = f ? f[3] : im.height,
    c;
  if (M && M[k]) return M[k];
  if (live) {
    sunTmp = sunCv(sunTmp, w, h);
    c = sunTmp;
  } else {
    c = sunCv(null, w, h);
    if (!M) sunSilC.set(im, (M = {}));
    M[k] = c.c;
  }
  if (f) c.q.drawImage(im, f[0], f[1], w, h, 0, 0, w, h);
  else c.q.drawImage(im, 0, 0);
  sunInk(c);
  return c.c;
}

/* ---------- 밤 ---------- */
/* 빛 색 (어두운 색에 더함) */
var SUN_LC = {
    w: "168,112,40" /* 등불 · 불 */,
    c: "50,112,136" /* 푸른 불 · 수정 */,
    p: "92,84,52" /* 사람 둘레 */,
    g: "40,130,60",
    r: "150,52,40",
    v: "110,50,140",
    b: "50,84,150",
  },
  /* 장식 → 빛 자리 [가운데에서 옆, 발끝에서 위, 반지름, 색, 세기] */
  SUN_LT = {
    hb_shop: [[0, 48, 165, "w"]],
    hb_tav: [[0, 48, 175, "w"]],
    hb_arm: [[-15, 40, 170, "w"]],
    hb_pot: [[10, 45, 145, "w"]],
    hb_food: [[0, 40, 175, "w"]],
    smithy: [[0, 24, 150, "w"]],
    fountain: [[0, 40, 95, "c", 0.7]],
    pachin: [[0, 40, 85, "v", 0.8]],
    dg_candle: [[0, 52, 70, "w"]],
    oc_fire: [[0, 16, 125, "w"]],
    fd_o_spit: [[0, 12, 115, "w"]],
    fd_o_tch: [[0, 44, 90, "c"]],
    torch: [[0, 40, 90, "c"]],
    rn_torch: [[0, 36, 135, "w"]],
    fd_o_brz: [[0, 34, 135, "w"]],
    brzA: [[0, 26, 120, "c"]],
    brzB: [[0, 26, 120, "c"]],
    fd_o_crys: [[0, 24, 85, "c", 0.9]],
    fd_o_crys2: [[0, 14, 62, "c", 0.8]],
    fd_o_crys3: [[0, 16, 66, "c", 0.8]],
    fd_o_rst: [[0, 26, 70, "c", 0.75]],
    fd_o_rst2: [[0, 26, 70, "c", 0.75]],
    fd_o_ghd: [[0, 14, 40, "c", 0.6]],
    df_o_li26: [[0, 80, 120, "w"]],
    df_o_mi27: [[23, 121, 130, "w"]],
    df_o_mi30: [[17, 30, 115, "w"]],
    df_o_mi15: [[0, 28, 95, "w"]],
    df_o_mi16: [[0, 28, 85, "w", 0.9]],
    df_o_mi0: [[0, 40, 85, "w", 0.7]],
    df_o_mi24: [[0, 40, 80, "w", 0.45]],
    df_o_mi32: [[0, 90, 75, "w", 0.4]],
    df_o_mi33: [[0, 95, 65, "w", 0.4]],
    df_o_mi13: [[0, 40, 95, "b"]],
    df_o_mi1: [[-52, 40, 90, "v", 0.9]],
    df_o_mi10: [[0, 55, 60, "v", 0.7]],
    dfh_o_mi13: [[0, 40, 95, "b"]],
    dfh_o_mi1: [[-52, 40, 90, "v", 0.9]],
    dfh_o_mi0: [[0, 40, 85, "w", 0.7]],
    dg_crys: [[0, 60, 150, "c"]],
    sky_o_lamp: [[0, 58, 78, "w", 0.8]],
    sky_o_cpil1: [[-3, 104, 85, "c"]],
    sky_o_cpil2: [[-3, 103, 85, "c"]],
    sky_o_cpil3: [[-5, 76, 80, "c"]],
    sky_o_cpil4: [[-2, 69, 80, "c"]],
    sky_o_spil: [[-2, 65, 70, "c", 0.8]],
    sky_o_fount: [[0, 40, 105, "c"]],
    sky_o_fount2: [[0, 30, 85, "c"]],
    sky_o_angel: [
      [-36, 31, 55, "c", 0.8],
      [36, 31, 55, "c", 0.8],
    ],
    sky_o_cry1: [[2, 36, 62, "c", 0.8]],
    sky_o_cry2: [[0, 40, 75, "c", 0.8]],
    sky_o_cry3: [[2, 28, 65, "c", 0.8]],
    sky_o_cry4: [[0, 28, 55, "c", 0.7]],
    sky_o_cry5: [[0, 28, 55, "v", 0.6]],
    sky_o_obel: [[0, 40, 75, "c", 0.8]],
    sky_o_cped: [[0, 55, 65, "c", 0.8]],
    sky_o_cped2: [[-2, 52, 70, "c", 0.8]],
    sky_o_wfall_b: [[0, 26, 85, "c", 0.8]],
    dfh_o_sky_cp1: [[-3, 104, 85, "c"]],
    dfh_o_sky_cp2: [[-3, 104, 85, "c"]],
    dfh_o_sky_cry: [[0, 40, 75, "c", 0.8]],
    dfh_o_sky_obel: [[0, 40, 75, "c", 0.8]],
    df_o_fa26: [[-41, 113, 120, "w"]],
    df_o_le50: [[-34, 38, 95, "w"]],
    df_o_fo7: [[20, 40, 115, "w"]],
    df_o_fo19: [[4, 45, 140, "w"]],
    df_o_fo32: [[-2, 67, 115, "w"]],
    df_o_ro9: [[-6, 95, 115, "w"]],
    df_o_na31: [[-17, 63, 110, "w"]],
    dfa_o_na31: [[-17, 63, 110, "w"]],
    df_o_nb21: [[-8, 27, 95, "w"]],
    df_o_nb29: [[0, 18, 115, "w"]],
    df_o_na46: [[0, 22, 115, "w"]],
    df_o_nc29: [
      [-37, 50, 90, "w"],
      [33, 41, 90, "c"],
    ],
    df_o_nc41: [[0, 28, 110, "c"]],
    df_o_gr34: [[-49, 168, 100, "w"]],
    dfh_o_mi27: [[23, 121, 115, "w"]],
    dfh_o_mi15: [[0, 28, 80, "w", 0.8]],
    df_o_na5: [[0, 70, 90, "c", 0.6]],
    dfa_o_na5: [[0, 70, 90, "c", 0.6]],
    df_o_na18: [[0, 45, 70, "c", 0.6]],
    dfa_o_na18: [[0, 45, 70, "c", 0.6]],
    df_o_na37: [[0, 50, 70, "c", 0.6]],
    dfa_o_na37: [[0, 50, 70, "c", 0.6]],
    df_o_na52: [[0, 45, 75, "c", 0.6]],
    dfa_o_na52: [[0, 45, 75, "c", 0.6]],
    df_o_nc39: [[0, 45, 65, "c", 0.6]],
    df_o_nc10: [[0, 32, 60, "c", 0.6]],
    /* 새 지형 장식 (tools/build-far-fields.py) */
    df_o_tfire: [[-1, 41, 125, "w"]],
    df_o_tfo10: [[16, 31, 105, "w"]],
    df_o_tgr17: [[18, 143, 120, "w", 0.6]],
    df_o_tgr22: [[0, 16, 55, "b", 0.6]],
    df_o_tgr42: [[-49, 167, 110, "w"]],
    df_o_tmc0: [[0, 49, 80, "w", 0.7]],
    df_o_tmc1: [[3, 48, 85, "v", 0.9]],
    df_o_tmc2: [[0, 45, 85, "c", 0.9]],
    df_o_tmi10: [[-6, 65, 55, "v", 0.6]],
    df_o_tmc3: [[0, 38, 80, "c", 0.8]],
    df_o_tmi28: [[5, 42, 75, "w", 0.5]],
    df_o_tmi32: [[23, 128, 120, "w"]],
    df_o_tmi35: [[17, 32, 110, "w"]],
    df_o_tna34: [[-17, 60, 105, "w"]],
    df_o_tna49: [[0, 24, 115, "w"]],
    df_o_tna5: [[-7, 46, 90, "c", 0.6]],
    df_o_tna6: [[-2, 66, 75, "c", 0.6]],
    df_o_tnb29: [[0, 25, 115, "w"]],
    df_o_tnc30: [[-1, 19, 100, "w"]],
    df_o_tnc34: [[-10, 63, 110, "c", 0.7]],
    df_o_tnc45: [[-2, 35, 115, "c"]],
    df_o_tnc46: [[4, 40, 55, "c", 0.4]],
    df_o_tnc7: [[7, 41, 60, "c", 0.4]],
    df_o_tnc9: [[1, 29, 60, "c", 0.6]],
    df_o_tro28: [[10, 55, 105, "w"]],
    sky_o_tcn3: [[-1, 33, 70, "b", 0.8]],
    sky_o_tsb102: [[0, 90, 80, "c", 0.9]],
    sky_o_tsb103: [[0, 63, 85, "c"]],
    sky_o_tsb105: [[0, 92, 95, "w", 0.8]],
    sky_o_tsb110: [[0, 33, 85, "c", 0.8]],
    sky_o_tsb111: [[-1, 16, 65, "c", 0.7]],
    sky_o_tsb114: [[0, 23, 62, "c", 0.8]],
    sky_o_tsb18: [[2, 41, 65, "c", 0.6]],
    sky_o_tsb25: [[1, 23, 60, "c", 0.7]],
    sky_o_tsb35: [[-2, 35, 55, "c", 0.6]],
    sky_o_tsb45: [[3, 37, 75, "c", 0.8]],
    sky_o_tsb51: [[3, 27, 60, "v", 0.6]],
    sky_o_tsb54: [[0, 25, 50, "c", 0.5]],
    sky_o_tsb95: [[0, 18, 95, "w", 0.9]],
    sky_o_tsb97: [[0, 56, 110, "c", 0.9]],
    sky_o_ttp18: [[0, 29, 70, "v", 0.8]],
    sky_o_ttp19: [[-1, 28, 65, "b", 0.8]],
    sky_o_ttp90: [[-1, 29, 70, "v", 0.8]],
  };
/* 집 창문: 어두운 유리에 불빛 [왼쪽, 아래에서 위, 너비, 높이] (그림 칸) */
var SUN_WIN = {
    hb_shop: [
      [36, 54, 15, 17],
      [111, 54, 16, 17],
      [77, 52, 8, 10],
    ],
    hb_tav: [
      [39, 55, 17, 18],
      [103, 55, 17, 18],
      [70, 116, 16, 17],
    ],
    hb_pot: [[34, 57, 14, 18]],
    hb_food: [
      [38, 91, 17, 17],
      [70, 91, 17, 17],
      [101, 91, 17, 17],
      [38, 36, 17, 17],
      [101, 36, 17, 17],
      [71, 119, 14, 14],
    ],
  },
  sunWinC = {};
/* 장식 그림 위에 켜진 창문 (core.js dT). 밤 색보다 먼저 그려서 앞에 선 사람은 안 가림 */
function sunWin(id, im, x, y) {
  if (!SUN.c || SUN.l < 0.05 || !SUN_WIN[id] || !im.complete || !im.width) return;
  var c = sunWinC[id];
  if (!c) {
    c = sunWinC[id] = document.createElement("canvas");
    c.width = im.width;
    c.height = im.height;
    var q = c.getContext("2d");
    q.drawImage(im, 0, 0);
    try {
      SUN_WIN[id].forEach(function (r) {
        var ty = im.height - r[1] - r[3],
          D = q.getImageData(r[0], ty, r[2], r[3]),
          d = D.data;
        for (var i = 0; i < d.length; i += 4) {
          var on = d[i + 3] > 200 && d[i] + d[i + 1] + d[i + 2] < 165 && d[i] < 72;
          d[i] = 255;
          d[i + 1] = 206;
          d[i + 2] = 112;
          d[i + 3] = on ? 255 : 0;
        }
        q.clearRect(r[0], ty, r[2], r[3]);
        q.putImageData(D, r[0], ty);
      });
      /* 창문만 남김 */
      q.globalCompositeOperation = "destination-in";
      q.beginPath();
      SUN_WIN[id].forEach(function (r) {
        q.rect(r[0], im.height - r[1] - r[3], r[2], r[3]);
      });
      q.fill();
    } catch (e) {
      c.width = c.height = 1; /* 그림을 못 읽으면 창문 불은 없이 */
    }
  }
  var a = g.globalAlpha;
  g.globalAlpha = a * Math.min(1, SUN.l * 1.2);
  g.drawImage(c, x, y);
  g.globalAlpha = a;
}
var sunM = null,
  sunM2 = null,
  sunB = {},
  SUN_Z = 6; /* 빛 지도 한 칸 = 게임 6도트 */
function sunBlob(k) {
  var c = sunB[k];
  if (c) return c;
  c = sunB[k] = document.createElement("canvas");
  c.width = c.height = 64;
  var q = c.getContext("2d"),
    r = q.createRadialGradient(32, 32, 0, 32, 32, 32);
  [
    [0, 1],
    [0.25, 0.86],
    [0.55, 0.42],
    [0.8, 0.12],
    [1, 0],
  ].forEach(function (s) {
    r.addColorStop(s[0], "rgba(" + SUN_LC[k] + "," + s[1] + ")");
  });
  q.fillStyle = r;
  q.fillRect(0, 0, 64, 64);
  return c;
}
/* 몸들까지 다 그린 뒤, 스킬 · 피해 숫자 앞 */
/* 새벽 안개: 이어 붙는 뿌연 무늬 한 장을 크기 · 속도를 달리해 두 겹 흘림 (빛 지도에 같이 그려서 거의 공짜) */
var sunFogC = null;
function sunFog(q, x, y, w, h, t) {
  if (!sunFogC) {
    sunFogC = document.createElement("canvas");
    sunFogC.width = sunFogC.height = 128;
    var p = sunFogC.getContext("2d");
    for (var i = 0; i < 30; i++) {
      var r = 16 + ((i * 37) % 22),
        px = (i * 53.7) % 128,
        py = (i * 91.3) % 128;
      for (var a = -128; a <= 128; a += 128)
        for (var b = -128; b <= 128; b += 128) {
          var G = p.createRadialGradient(px + a, py + b, 0, px + a, py + b, r);
          G.addColorStop(0, "rgba(220,230,246,.2)");
          G.addColorStop(1, "rgba(220,230,246,0)");
          p.fillStyle = G;
          p.fillRect(px + a - r, py + b - r, r * 2, r * 2);
        }
    }
  }
  /* x, y: 도화지 왼쪽 위의 게임 자리. 도화지 한 도트 = 게임 두 도트 */
  [
    [620, 330, 9, 0.46],
    [410, 230, -6, 0.3],
  ].forEach(function (f) {
    var W = f[0] / 2,
      H = f[1] / 2,
      ox = -((((x + (t / 1000) * f[2]) % f[0]) + f[0]) % f[0]) / 2,
      oy = -(((y % f[1]) + f[1]) % f[1]) / 2;
    q.globalAlpha = f[3] * SUN.m;
    for (var i = ox; i < w; i += W) for (var j = oy; j < h; j += H) q.drawImage(sunFogC, i, j, W, H);
  });
  q.globalAlpha = 1;
}
/* 밤 · 노을 색은 "보통 덮기"(source-over)로만 입힘. "multiply"로 화면 전체를 덮으면 크롬북 그래픽카드에서
   화면 대각선에 하얀 점선이 남음(삼각형 두 장의 이음새 도트에 색이 안 입혀짐). 색 필터(g.filter)는 매우 느림.
   그래서 칸마다 "곱할 색 n"을 가장 비슷한 "덮는 색 + 투명도"로 바꿈: 화면 × n ≈ 화면 × b + (n - b) × m
   (m = 그 구역의 보통 밝기: 하늘 섬 · 눈밭은 밝아서 크게) */
var SUN_LUM = {
  sk: 0.72,
  sc: 0.62,
  sh: 0.62,
  st: 0.62,
  sv: 0.62,
  sn: 0.62,
  sy: 0.62,
  sd: 0.66,
  my: 0.7,
  ms: 0.62,
  mb: 0.7,
  dr: 0.24,
  nd: 0.3,
  ga: 0.27,
  gn: 0.3,
  nc: 0.27,
  sa: 0.25,
  sg: 0.27,
  mg: 0.36,
  mh: 0.36,
  dg: 0.36,
};
function sunVeil(D, m) {
  var W = (m * m + 0.04) / 0.04 /* 어두워지는 쪽을 더 정확하게 */,
    M = m * 255;
  for (var i = 0; i < D.length; i += 4) {
    var r = D[i],
      e = D[i + 1],
      u = D[i + 2],
      lo = Math.min(r, e, u),
      hi = Math.max(r, e, u),
      mid = r + e + u - lo - hi,
      b = (W * lo + mid + hi) / (W + 2),
      a;
    if (b > mid) b = (W * (lo + mid) + hi) / (2 * W + 1);
    a = 255 - b;
    if (a < 1) {
      D[i + 3] = 0;
      continue;
    }
    D[i] = r > b ? ((r - b) * M) / a : 0;
    D[i + 1] = e > b ? ((e - b) * M) / a : 0;
    D[i + 2] = u > b ? ((u - b) * M) / a : 0;
    D[i + 3] = a;
  }
}
function sunNight() {
  var c = SUN.c,
    T = g.getTransform();
  if (c) {
    var Z = SUN_Z,
      vw = cv.width / sc,
      cx = -T.e / sc,
      cy = -T.f / sc,
      x0 = Math.floor(cx / Z) - 1,
      y0 = Math.floor(cy / Z) - 1,
      w = Math.ceil(vw / Z) + 3,
      h = Math.ceil(VIEW / Z) + 3,
      o = sunM,
      s0 = g.imageSmoothingEnabled,
      t = performance.now(),
      q,
      D;
    if (!o || o.c.width !== w || o.c.height !== h) {
      o = sunM = { c: document.createElement("canvas") };
      o.c.width = w;
      o.c.height = h;
      o.q = o.c.getContext("2d", { willReadFrequently: true }); /* 작은 지도라 직접 계산 */
    }
    q = o.q;
    q.globalCompositeOperation = "source-over";
    q.globalAlpha = 1;
    q.fillStyle = "rgb(" + c + ")";
    q.fillRect(0, 0, w, h);
    if (SUN.l > 0.02) {
      q.globalCompositeOperation = "lighter";
      var put = function (x, y, r, k, a) {
        if (x + r < cx || x - r > cx + vw || y + r < cy || y - r > cy + VIEW) return;
        q.globalAlpha = Math.min(1, a * SUN.l);
        q.drawImage(sunBlob(k), (x - r) / Z - x0, (y - r * 0.85) / Z - y0, (r * 2) / Z, (r * 1.7) / Z);
      };
      sunLt.forEach(function (L) {
        put(L[0], L[1], L[2], L[3], L[4] * (L[3] === "w" ? 0.94 + 0.06 * Math.sin(t / 170 + L[0]) : 0.95));
      });
      PORTALS.forEach(function (p) {
        if (!p.off && !p.sec) put(p.x, p.y, 80, { g: "g", r: "r", p: "v" }[p.c] || "b", 0.9);
      });
      /* 사람 둘레 빛은 밤에만 (노을에 켜면 그 둘레만 푸르스름해 보임) */
      var ma = Math.max(0, SUN.l - 0.6) * 2.5;
      put(P.x, P.y - 12, SUN_CAVE[SUN.z] ? 150 : 120, "p", ma);
      Object.keys(others).forEach(function (id) {
        var n = others[id];
        if (n.dx !== undefined && !(n.hid3T > t)) put(n.dx, n.dy - 12, 100, "p", 0.85 * ma);
      });
      if (SUN_CAVE[SUN.z])
        mobs.forEach(function (n) {
          if (!n.dead)
            put(
              n.x,
              n.y - 14,
              50 + (MT[n.type].th || 40) * 0.5,
              "p",
              0.42,
            ); /* 어두운 데서도 몬스터가 보이게 */
        });
      loot.forEach(function (n) {
        if (n.t !== undefined) put(n.x, n.y, 34, "p", 0.9 * ma); /* 떨어진 아이템이 밤에도 보이게 */
      });
      NPCS.forEach(function (n) {
        if (n.pre) put(n.x, n.y - 10, 75, "p", 0.8 * ma);
      });
    }
    D = q.getImageData(0, 0, w, h);
    sunVeil(D.data, SUN_LUM[SUN.z] || 0.45);
    q.putImageData(D, 0, 0);
    /* 지도를 게임 도트의 반 크기로 부드럽게 늘린 뒤 도트째 덮음 (화면에 바로 부드럽게 늘리면 두 배 느림) */
    var b = (sunM2 = sunCv(sunM2, (w * Z) / 2, (h * Z) / 2));
    b.q.imageSmoothingEnabled = true;
    b.q.drawImage(o.c, 0, 0, b.c.width, b.c.height);
    if (SUN.m > 0.02) sunFog(b.q, x0 * Z, y0 * Z, b.c.width, b.c.height, t);
    g.imageSmoothingEnabled = false;
    g.drawImage(b.c, x0 * Z, y0 * Z, w * Z, h * Z);
    g.imageSmoothingEnabled = s0;
    /* 등불에 은은한 번짐 (작게: 크게 번지면 그만큼 느림. 집은 창문이 켜지므로 없음) */
    if (SUN.l > 0.3)
      sunLt.forEach(function (L) {
        if (L[3] === "w" && L[2] < 140) glow(L[0], L[1], 44, "255,196,110", 0.34 * SUN.l);
      });
  }
  scnDraw(); /* 광장 빛줄기 · 꽃잎 · 물 반짝임 (scene.js) */
  scnDepth(); /* 화면 위아래 흐림 */
  /* 미뤄 둔 이름표 · 체력 줄 (looks.js) */
  var Q = LBQ;
  LBQ = null;
  if (Q)
    for (var i = 0; i < Q.length; i++) {
      g.globalAlpha = Q[i][0];
      Q[i][1]();
    }
  g.globalAlpha = 1;
}
/* 화면 색: 햇빛이 닿는 곳은 낮에 또렷하고 밝게(SUN_DAY), 안 닿는 곳은 시간에 따라 채도만.
   도화지 섞기가 아니라 다 그린 화면에 css filter 한 번 (크롬북 하얀 대각선 없음) */
var sunFl = "";
function sunSat() {
  var v = "",
    d = SUN.d;
  if (liteN() > 1 || !OPT.sun) v = ""; /* 느린 기기: 화면 전체를 한 번 더 칠하는 색 바꾸기를 안 함 */
  else if (started && d > 0.01 && !bossHere()) {
    var D = SUN_DAY[SUN.z] || SUN_DAY[""],
      f = function (i) {
        return (1 + (D[i] - 1) * d).toFixed(2);
      };
    v = "saturate(" + f(0) + ") brightness(" + f(1) + ") contrast(" + f(2) + ")";
  } else if (OPT.day && started && Math.abs(SUN.s - 1) > 0.015) v = "saturate(" + SUN.s.toFixed(2) + ")";
  if (v !== sunFl) cv.style.filter = sunFl = v;
}
