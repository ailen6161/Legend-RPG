"use strict";
/* ===== 화면 다듬기 (유저 2026.12.24 "make visuals look better") =====
   이름표 · 체력 줄 · 맞을 때 하얀 번쩍임 · 발밑 그림자 · 지역 분위기(작은 입자 + 가장자리 어둠).
   유저 취향: 은은하게. 바닥 원·고리·주황 선·부채꼴은 "짜침"이라 넣지 말 것 */

/* ----- 테두리 있는 글자: 화면 배율 크기로 한 번 그려 두고 붙임 (매 프레임 strokeText보다 싸고, 걸어도 안 떨림) ----- */
var LBC = new Map(),
  LB_MAX = 220,
  LB_FONT = "px DungGeunMo, sans-serif";
/* runs = [[글자, 크기, 색], …] 한 줄로 이어 씀 */
function lblMake(runs) {
  var c = document.createElement("canvas"),
    q = c.getContext("2d"),
    w = 0,
    mx = 0,
    ow = Math.max(2, Math.round(sc * 1.9)),
    ws = runs.map(function (r) {
      q.font = Math.round(r[1] * sc) + LB_FONT;
      var n = Math.ceil(q.measureText(r[0]).width);
      w += n;
      mx = Math.max(mx, Math.round(r[1] * sc));
      return n;
    });
  c.width = w + ow * 2;
  c.height = Math.ceil(mx * 1.35) + ow * 2;
  c.base = Math.round(mx * 1.02) + ow; /* 글자 밑줄 자리 */
  q.lineJoin = "round";
  q.lineWidth = ow;
  q.strokeStyle = "rgba(18,12,22,.88)";
  for (var k = 0; k < 2; k++)
    for (var i = 0, x = ow; i < runs.length; x += ws[i++]) {
      q.font = Math.round(runs[i][1] * sc) + LB_FONT;
      q.fillStyle = runs[i][2];
      if (k) q.fillText(runs[i][0], x, c.base);
      else q.strokeText(runs[i][0], x, c.base);
    }
  return c;
}
function lblRuns(key, runs, x, y, k) {
  key = sc + "|" + key;
  var c = LBC.get(key);
  if (!c) {
    c = lblMake(runs);
    if (LBC.size >= LB_MAX) LBC.delete(LBC.keys().next().value);
    LBC.set(key, c);
  }
  /* 기기 픽셀에 맞춰 붙임 (k = 크기 배율, 피해 숫자가 톡 커질 때) */
  var T = g.getTransform(),
    s = k || 1,
    px = T.a * x + T.e - (c.width * s) / 2,
    py = T.d * y + T.f - c.base * s;
  if (LBQ && g.canvas === cv) return void LBQ.push([g.globalAlpha, lblPut.bind(null, c, T, px, py, s)]);
  lblPut(c, T, px, py, s);
}
/* 저녁 · 밤에는 이름표 · 체력 줄을 모았다가 어둠 위에 그림 (shade.js sunNight). 낮에는 null = 바로 그림 */
var LBQ = null;
function lblPut(c, T, px, py, s) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (s === 1) g.drawImage(c, Math.round(px), Math.round(py));
  else g.drawImage(c, px, py, c.width * s, c.height * s);
  g.setTransform(T);
}
/* 가운데 맞춤, y = 글자 밑줄 (g.fillText와 같음) */
function lbl(s, x, y, size, col, k) {
  s = String(s);
  if (s) lblRuns(size + col + s, [[s, size, col]], x, y, k);
}
/* 글꼴이 늦게 오면 기본 글꼴로 만들어 둔 것을 버림 */
if (document.fonts && document.fonts.ready)
  document.fonts.ready.then(function () {
    LBC.clear();
  });

/* ----- 체력 줄: 도트 테두리 + 두 색 ----- */
var HPB = { r: ["#ee6a58", "#b8342f"], g: ["#7fdc78", "#3f9a45"] };
function hpBar(x, y, w, v, col) {
  if (LBQ && g.canvas === cv) return void LBQ.push([g.globalAlpha, hpBarPut.bind(null, x, y, w, v, col)]);
  hpBarPut(x, y, w, v, col);
}
function hpBarPut(x, y, w, v, col) {
  var c = HPB[col || "r"],
    n = Math.round(w * Math.max(0, Math.min(1, v)));
  x = Math.round(x - w / 2);
  y = Math.round(y);
  R("rgba(18,12,22,.88)", x - 1, y - 1, w + 2, 5);
  R("#43303a", x, y, w, 3);
  if (n < 1) return;
  R(c[1], x, y, n, 3);
  R(c[0], x, y, n, 1);
}
/* 일반 몬스터 이름표: 몬스터를 다 그린 뒤 한꺼번에. 체력 줄은 다쳤을 때만.
   몰려 있으면 가까운 것부터 이름을 보이고, 겹치는 이름은 스르르 숨김 (m.lbA = 진하기) */
var MLB = [];
function mobLabel(m) {
  MLB.push(m);
}
function mobLabels() {
  var box = [];
  MLB.sort(function (a, b) {
    return Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y);
  }).forEach(function (m) {
    var hurtd = m.hp < m.max,
      y = m.y + (hurtd ? 2 : 5) - m.th,
      hw = m.name.length * 5 + 22,
      a0 = m.apT ? spFade(m) : 1,
      hide = box.some(function (q) {
        return Math.abs(q[0] - m.x) < q[2] + hw && Math.abs(q[1] - y) < 11;
      });
    if (!hide) box.push([m.x, y, hw]);
    m.lbA = m.lbA === undefined ? (hide ? 0 : 1) : Math.max(0, Math.min(1, m.lbA + (hide ? -0.12 : 0.12)));
    g.globalAlpha = a0 * m.lbA;
    if (m.lbA > 0)
      lblRuns(
        "m" + m.name + m.lv,
        [
          ["Lv." + m.lv + " ", 10.5, "#f2d48c"],
          [m.name, 10.5, "#fff"],
        ],
        m.x,
        y,
      );
    g.globalAlpha = a0;
    if (hurtd) hpBar(m.x, m.y + 7 - m.th, 30, m.hp / m.max);
  });
  g.globalAlpha = 1;
  MLB.length = 0;
}

/* ----- 맞을 때: 반투명 대신 하얗게 번쩍 ----- */
var HITC = new Map();
function hitIm(im) {
  var c = HITC.get(im);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = im.width;
  c.height = im.height;
  var q = c.getContext("2d");
  q.drawImage(im, 0, 0);
  q.globalCompositeOperation = "source-in";
  q.fillStyle = "#fff";
  q.fillRect(0, 0, c.width, c.height);
  if (HITC.size > 90) HITC.delete(HITC.keys().next().value);
  HITC.set(im, c);
  return c;
}
/* 몬스터 그림 (가운데 아래 기준) + 번쩍임 */
function mobIm(m, im, bx, by, flip) {
  var a = g.globalAlpha,
    f = m.flash > 0 ? Math.min(1, m.flash / 0.12) * 0.7 : 0,
    x = Math.round(-im.width / 2),
    gy = m.y + 12; /* 땅 높이 (뛰거나 날면 그림은 위에, 그림자는 땅에) */
  sunAdd(im, bx, Math.max(gy, by), Math.max(0, gy - by), flip, 1, null, m);
  g.save();
  g.translate(bx, by - im.height);
  if (flip) g.scale(-1, 1);
  g.drawImage(im, x, 0);
  if (f) {
    g.globalAlpha = a * f;
    g.drawImage(hitIm(im), x, 0);
  }
  g.restore();
}

/* ----- 발밑 그림자: 몸 크기에 맞춤 ----- */
function footSha(x, y, r) {
  /* 눕는 그림자가 있으면 발밑은 작게 */
  var w = OPT.sha && liteN() < 2 ? Math.max(9, r * 0.72) : Math.max(11, r * 0.95);
  g.fillStyle = "rgba(14,8,24,.27)";
  g.beginPath();
  g.ellipse(x, y, w, Math.max(4, w * 0.36), 0, 0, 6.28);
  g.fill();
}

/* ----- 지역 분위기: 화면에 14개쯤, 1~3도트, 옅게. 보스방·결투·던전에서는 끔(예고를 봐야 하므로) ----- */
var AMB_Z = {
    /* 풀밭: 꽃가루 */ a: "pollen",
    na: "pollen",
    sb: "pollen",
    sr: "pollen",
    st: "pollen",
    sc: "glint",
    sh: "glint",
    sv: "glint",
    sn: "glint",
    sy: "glint",
    sk: "glint",
    /* 고블린 숲: 낙엽, 밤 숲은 반딧불 */ b: "leaf",
    nb: "leaf",
    go: "leaf",
    gk: "fly",
    /* 던전·유적·도서관: 떠다니는 먼지 */ nc: "dust",
    c: "dust",
    sa: "dust",
    sg: "dust",
    nd: "dust",
    d: "dust",
    ga: "dust",
    gn: "dust",
    mg: "dust",
    wg: "gold",
    wo: "gold",
    wl: "gold",
    wb: "gold",
    wi: "dust",
    wk: "gold",
    wh: "gold",
    /* 용암: 불씨 */ l: "ember",
    ls: "ember",
    lh: "ember",
    lr: "ember",
    lm: "ember",
    lw: "ember",
    lp: "ember",
    /* 산: 바람 먼지 · 설원은 눈 */ mw: "leaf",
    mk: "dust",
    mf: "dust",
    my: "snow",
    ms: "snow",
    mh: "snow",
    /* 바다 속: 물방울 */ oj: "bub",
    op: "bub",
    om: "bub",
    oa: "bub",
    ot: "bub",
    oh: "bub",
    /* 거꾸로 된 숲: 붉은 잎 */ fs: "red",
    fv: "red",
    fm: "fly",
    fg: "red",
    fd: "red",
    fa: "fly",
    fh: "red",
  },
  /* n 개수 · vx,vy 속도(초당) · sw 흔들림 · c 색 · a 진하기 · s 크기 · b 깜빡임 */
  AMB_K = {
    pollen: { n: 14, vx: 7, vy: -3, sw: 9, c: ["#fffbe0", "#ffffff", "#ffe9a0"], a: 0.6, s: 1, b: 1 },
    glint: { n: 13, vx: 5, vy: -5, sw: 6, c: ["#ffffff", "#dff4ff"], a: 0.75, s: 1, b: 1 },
    leaf: { n: 11, vx: 16, vy: 17, sw: 16, c: ["#a9b04a", "#7f9a3c", "#c79a45"], a: 0.75, s: 3, leaf: 1 },
    red: { n: 10, vx: 11, vy: 15, sw: 16, c: ["#b5402f", "#8f2c33", "#cf6a3c"], a: 0.75, s: 3, leaf: 1 },
    fly: { n: 12, vx: 3, vy: -2, sw: 20, c: ["#e6ff9a", "#fff2a0"], a: 0.9, s: 1.5, b: 1 },
    dust: { n: 14, vx: 5, vy: -2, sw: 8, c: ["#cfd6de", "#b9c0cc"], a: 0.42, s: 1, b: 1 },
    gold: { n: 14, vx: 3, vy: -4, sw: 8, c: ["#ffe2a0", "#fff1cc"], a: 0.55, s: 1, b: 1 },
    ember: { n: 13, vx: 5, vy: -22, sw: 9, c: ["#ffb35a", "#ff7a3a", "#ffd98a"], a: 0.75, s: 1.5, b: 1 },
    snow: { n: 24, vx: -12, vy: 26, sw: 10, c: ["#ffffff", "#e6f2ff"], a: 0.8, s: 2 },
    bub: { n: 12, vx: 0, vy: -17, sw: 6, c: ["#d6f4ff", "#a8e0f5"], a: 0.5, s: 2 },
  },
  AMB_DARK = /^(ember|dust|gold|red|fly|bub)$/,
  ambZ = "",
  ambN = false,
  ambS = false,
  ambK = null;
function ambTick() {
  var z = started && OPT.amb && !liteN() ? zoneOf(P.x, P.y).id : "",
    nt = SUN.l > 0.8 && AMB_Z[z] === "pollen" /* 밤 풀밭은 꽃가루 대신 반딧불이 */,
    sn = SUN.d > 0.4 && SUN_SKY[z] > 0.55 && z !== "mf"; /* 화창한 낮: 어두운 테두리 대신 왼쪽 위 햇살 */
  if (z !== ambZ || nt !== ambN || sn !== ambS) {
    ambZ = z;
    ambN = nt;
    ambS = sn;
    ambK = AMB_K[nt ? "fly" : AMB_Z[z]] || null;
    $("vig").className = !z ? "" : sn ? "sun" : AMB_DARK.test(AMB_Z[z] || "") ? "on dk" : "on";
  }
  return ambK && !bossHere() ? ambK : null;
}
function ambDraw() {
  var A = ambTick();
  if (!A) return;
  var t = performance.now() / 1000,
    W = cv.width / sc + 40,
    H = VIEW + 40,
    x0 = CCX - W / 2,
    y0 = CCY - H / 2,
    a0 = g.globalAlpha;
  for (var i = 0; i < A.n; i++) {
    /* 자리는 번호로만 정함(기억할 것 없음). 세계에 붙어 있어 걸으면 같이 지나감 */
    var u = (i * 0.6180339) % 1,
      v = (i * 0.7548777 + 0.31) % 1,
      sp = 0.7 + 0.6 * u,
      x = u * W + A.vx * sp * t + Math.sin(t * 0.7 * sp + i * 2.4) * A.sw - x0,
      y = v * H + A.vy * sp * t + Math.cos(t * 0.5 + i) * A.sw * 0.3 - y0;
    x = x0 + (((x % W) + W) % W);
    y = y0 + (((y % H) + H) % H);
    g.globalAlpha = A.a * (A.b ? 0.35 + 0.65 * Math.abs(Math.sin(t * 0.8 * sp + i * 1.7)) : 1);
    g.fillStyle = A.c[i % A.c.length];
    if (A.leaf) {
      /* 팔랑이는 잎: 도트 두 줄이 번갈아 눕고 섬 */
      var f = Math.floor(t * 3 * sp + i) & 3;
      if (f === 1) g.fillRect(x, y, 2, 3);
      else if (f === 3) g.fillRect(x, y, 3, 1);
      else {
        g.fillRect(x, y, 3, 1);
        g.fillRect(f ? x + 1 : x - 1, y + 1, 3, 1);
      }
    } else {
      var s = A.s * (i % 3 ? 1 : 1.5);
      g.fillRect(x, y, s, s);
    }
  }
  g.globalAlpha = a0;
}
