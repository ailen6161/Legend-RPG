"use strict";
/* ===== 장애물 그림자 (유저 2026.12.23 "오브젝트 구별이 잘 안 돼서 계속 부딪힘" → 주황 선은 "쫌 짜침"이라 뺌) =====
   막는 장식 밑동 바닥에 부드러운 그림자를 깔아서, 막는 물건은 땅에 붙어 보이고 지나가는 풀·꽃은 납작해 보이게.
   가까이 가면(EDGE_RR) 막는 장식만 바닥 아이템처럼 그림 모양을 따라 도트 1칸 옅은 테두리(edgeRim, core.js dT) — 어두운 용암에서도 보이게.
   256px 조각마다 한 번 만들어 두고 화면에 붙임. 한 프레임에 한 조각만 만듦.
   예전엔 15초마다 모두 다시 만들어서(조각 하나 5~28ms) 순간순간 끊겼음 → 용암 지대 문이 열릴 때만(edgeGate) 다시 만듦.
   설정 "장애물 그림자"로 끔 */
var EDGE_C = 8,
  EDGE_N = 32,
  EDGE_A = 0.42 /* 진하기 */,
  edgeCh = new Map(),
  edgeGate = "";
function edgeCv(n) {
  var c = document.createElement("canvas");
  c.width = c.height = n;
  return c;
}
/* 그림 밑동이 어디에 닿는지: [가운데 x(그림 왼쪽부터), 반 너비, 아래 빈 줄] — 그림마다 한 번 */
var edgeFootC = new Map();
function edgeFoot(im) {
  var o = edgeFootC.get(im);
  if (o) return o;
  var w = im.width,
    h = im.height;
  o = [w / 2, w * 0.3, 0];
  try {
    var c = document.createElement("canvas"),
      q = c.getContext("2d", { willReadFrequently: true });
    c.width = w;
    c.height = h;
    q.drawImage(im, 0, 0);
    var d = q.getImageData(0, 0, w, h).data,
      bot = -1,
      x0 = w,
      x1 = 0,
      x,
      y;
    for (y = h - 1; y >= 0 && bot < 0; y--) for (x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 150) bot = y;
    var up = Math.max(4, Math.min(16, h * 0.14)); /* 맨 아래 이만큼의 너비 = 밑동 */
    for (y = Math.max(0, Math.floor(bot - up)); y <= bot; y++)
      for (x = 0; x < w; x++)
        if (d[(y * w + x) * 4 + 3] > 150) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
        }
    if (bot >= 0 && x1 >= x0) o = [(x0 + x1 + 1) / 2, (x1 - x0 + 1) / 2, h - 1 - bot];
  } catch (e) {} /* 그림을 못 읽으면 가운데로 */
  edgeFootC.set(im, o);
  return o;
}
/* 부드러운 타원 하나 (한 번 그려 두고 늘려 씀) */
var edgeBlob = null;
function edgeBlobIm() {
  if (edgeBlob) return edgeBlob;
  edgeBlob = edgeCv(64);
  var q = edgeBlob.getContext("2d"),
    gr = q.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(10,6,20,1)");
  gr.addColorStop(0.55, "rgba(10,6,20,.8)");
  gr.addColorStop(1, "rgba(10,6,20,0)");
  q.fillStyle = gr;
  q.fillRect(0, 0, 64, 64);
  return edgeBlob;
}
/* → null(그림자 없음) · 0(장식 그림을 아직 받는 중, 나중에 다시) · {c 그림, x, y 조각 안 자리}
   예전엔 막힌 칸(blocked) 아래쪽 띠라서 그림보다 아래에 떨어져 보였음 (2026.12.24) → 그림 밑동 바로 밑 타원 */
function edgeMake(cx, cy) {
  var S = EDGE_N * EDGE_C,
    ox = cx * S,
    oy = cy * S,
    L = [],
    x0 = S,
    y0 = S,
    x1 = 0,
    y1 = 0,
    wait = false;
  edgeTrees(cx, cy).forEach(function (t) {
    var im = IMG[typeof t[2] === "string" ? t[2] : "t" + t[2]];
    if (im && !im.complete) wait = true;
    if (!im || !im.width || !edgeSolid(t)) return;
    var f = edgeFoot(im),
      rx = f[1] * 1.12 + 5,
      ry = Math.max(5, Math.min(20, rx * 0.34)),
      by = Math.round(t[1] + (t[4] === undefined ? 14 : t[4])) - f[2] /* core.js dT와 같은 자리 */,
      x = Math.round(t[0] - im.width / 2) + f[0] - ox,
      y = by - ry * 0.35 - oy;
    if (x + rx < 0 || x - rx > S || y + ry < 0 || y - ry > S) return;
    L.push([x, y, rx, ry]);
    x0 = Math.min(x0, x - rx);
    x1 = Math.max(x1, x + rx);
    y0 = Math.min(y0, y - ry);
    y1 = Math.max(y1, y + ry);
  });
  if (wait) return 0;
  if (!L.length) return null;
  x0 = Math.max(0, Math.floor(x0));
  y0 = Math.max(0, Math.floor(y0));
  x1 = Math.min(S, Math.ceil(x1));
  y1 = Math.min(S, Math.ceil(y1));
  if (x1 <= x0 || y1 <= y0) return null;
  var o = document.createElement("canvas"),
    q = o.getContext("2d");
  o.width = x1 - x0;
  o.height = y1 - y0;
  L.forEach(function (e) {
    q.drawImage(edgeBlobIm(), e[0] - e[2] - x0, e[1] - e[3] - y0, e[2] * 2, e[3] * 2);
  });
  return { c: o, x: x0, y: y0 };
}
/* 조각 둘레 장식만 (128px 격자 tgDraw, 순서는 상관없음) */
function edgeTrees(cx, cy) {
  treeGrid();
  var S = EDGE_N * EDGE_C,
    L = [];
  for (var gx = Math.floor((cx * S - 230) / TG_C); gx <= Math.floor(((cx + 1) * S + 230) / TG_C); gx++)
    for (var gy = Math.floor((cy * S - 90) / TG_C); gy <= Math.floor(((cy + 1) * S + 230) / TG_C); gy++) {
      var c = tgDraw[((gx & 1023) << 10) | (gy & 1023)];
      if (c) for (var i = 0; i < c.length; i++) if (trHere(trees[c[i]])) L.push(trees[c[i]]);
    }
  return L;
}
function edgeDraw(cx, cy, vw, vh) {
  if (!OPT.edge || !started) return;
  if (gsOn) return; /* 바닥 한 장에 이미 있음 (ground.js) */
  var S = EDGE_N * EDGE_C,
    x0 = Math.floor((cx - 30) / S) /* 보이는 조각만 (30 = 걸어갈 때 미리 만들 자리) */,
    x1 = Math.floor((cx + vw + 30) / S),
    y0 = Math.floor((cy - 30) / S),
    y1 = Math.floor((cy + vh + 30) / S),
    now = performance.now(),
    made = 0,
    gate = LZ.gate.open ? "1" : "";
  if (gate !== edgeGate) {
    edgeGate = gate;
    edgeCh.clear();
  }
  g.save();
  g.globalAlpha = EDGE_A;
  for (var y = y0; y <= y1; y++)
    for (var x = x0; x <= x1; x++) {
      var k = x + "," + y,
        c = GS && GS.e.has(k) ? { im: GS.e.get(k) } : edgeCh.get(k);
      if (!made && (!c || (c.im === 0 && now > c.t))) {
        made = 1;
        c = { im: edgeMake(x, y), t: now + 400 };
        edgeCh.delete(k);
        edgeCh.set(k, c);
        if (edgeCh.size > 60) edgeCh.delete(edgeCh.keys().next().value);
      }
      if (c && c.im) g.drawImage(c.im.c, x * S + c.im.x, y * S + c.im.y);
    }
  g.restore();
}
/* ----- 가까운 장식 테두리 ----- */
var EDGE_RR = 80,
  EDGE_RA = 0.5,
  edgeRimC = new Map(),
  edgeHit = new WeakMap();
function edgeRimIm(im) {
  var o = edgeRimC.get(im);
  if (o) return o;
  o = document.createElement("canvas");
  o.width = im.width + 2;
  o.height = im.height + 2;
  var q = o.getContext("2d");
  q.drawImage(im, 0, 1);
  q.drawImage(im, 2, 1);
  q.drawImage(im, 1, 0);
  q.drawImage(im, 1, 2);
  q.globalCompositeOperation = "source-in";
  q.fillStyle = "#ffeccb";
  q.fillRect(0, 0, o.width, o.height);
  edgeRimC.set(im, o);
  return o;
}
/* 막는 장식인가 (밑동 언저리를 물어봄, 한 번만) */
function edgeSolid(t) {
  var v = edgeHit.get(t);
  if (v === undefined) {
    v = blocked(t[0], t[1] - 4, 1) || blocked(t[0], t[1] - 12, 1) ? 1 : 0;
    edgeHit.set(t, v);
  }
  return v;
}
function edgeRim(t, im, x, y) {
  if (!OPT.edge || !im.width) return;
  var dx = Math.max(0, Math.abs(t[0] - P.x) - im.width * 0.35),
    d = Math.hypot(dx, (t[1] - P.y) * 1.3);
  if (d > EDGE_RR || !edgeSolid(t)) return;
  var a = g.globalAlpha;
  g.globalAlpha = a * EDGE_RA * Math.min(1, (1 - d / EDGE_RR) * 1.6);
  g.drawImage(edgeRimIm(im), x - 1, y - 1);
  g.globalAlpha = a;
}
