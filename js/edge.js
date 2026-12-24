"use strict";
/* ===== 장애물 그림자 (유저 2026.12.23 "오브젝트 구별이 잘 안 돼서 계속 부딪힘" → 주황 선은 "쫌 짜침"이라 뺌) =====
   못 지나가는 곳(blocked) 아래쪽 바닥에 부드러운 그림자를 깔아서, 막는 물건은 땅에 붙어 보이고 지나가는 풀·꽃은 납작해 보이게.
   가까이 가면(EDGE_RR) 막는 장식만 바닥 아이템처럼 그림 모양을 따라 도트 1칸 옅은 테두리(edgeRim, core.js dT) — 어두운 용암에서도 보이게.
   256px 조각마다 한 번 만들어 두고(8px 칸으로 blocked를 물음) 화면에 붙임. 한 프레임에 한 조각만 만듦.
   예전엔 15초마다 모두 다시 만들어서(조각 하나 5~28ms) 순간순간 끊겼음 → 용암 지대 문이 열릴 때만(edgeGate) 다시 만들고, 칸도 장식 둘레만 물음.
   설정 "장애물 그림자"로 끔 */
var EDGE_C = 8,
  EDGE_N = 32,
  EDGE_P = 3 /* 조각 둘레 여유 칸 (이음새가 안 보이게) */,
  EDGE_A = 0.5 /* 진하기 */,
  edgeCh = new Map(),
  edgeGate = "";
function edgeCv(n) {
  var c = document.createElement("canvas");
  c.width = c.height = n;
  return c;
}
/* 칸 배열(n×n) → 부드럽게 키운 그림 */
function edgeUp(cells, n, px) {
  var a = edgeCv(n),
    q = a.getContext("2d"),
    im = q.createImageData(n, n);
  for (var i = 0; i < cells.length; i++) im.data[i * 4 + 3] = cells[i] ? 255 : 0;
  q.putImageData(im, 0, 0);
  var b = edgeCv(px),
    r = b.getContext("2d");
  r.imageSmoothingEnabled = true;
  r.drawImage(a, 0, 0, px, px);
  return b;
}
/* → null(그림자 없음) · 0(장식 그림을 아직 받는 중, 나중에 다시) · {c 그림, x, y 조각 안 자리} */
function edgeMake(cx, cy) {
  var n = EDGE_N + EDGE_P * 2,
    M = new Uint8Array(n * n) /* 1 뚫림 · 2 막힘 · 0 아직 안 물음 */,
    D = new Uint8Array(n * n),
    any = 0,
    wait = false,
    i,
    j;
  function hit(i, j) {
    if (i < 0 || j < 0 || i >= n || j >= n) return false;
    var k = j * n + i;
    if (!M[k])
      M[k] = blocked(
        (cx * EDGE_N + i - EDGE_P) * EDGE_C + EDGE_C / 2,
        (cy * EDGE_N + j - EDGE_P) * EDGE_C + EDGE_C / 2,
        1,
      )
        ? 2
        : 1;
    return M[k] === 2;
  }
  /* 그림자는 물건 밑동 아래쪽으로만 (절벽·섬 끝에도 넣으니 점·띠가 생겨 이상했음) */
  var B = new Uint8Array(n * n),
    ox = (cx * EDGE_N - EDGE_P) * EDGE_C,
    oy = (cy * EDGE_N - EDGE_P) * EDGE_C,
    W2 = n * EDGE_C;
  edgeTrees(cx, cy).forEach(function (t) {
    if (t[0] < ox - 200 || t[0] > ox + W2 + 200 || t[1] < oy - 60 || t[1] > oy + W2 + 200) return;
    var im = IMG[typeof t[2] === "string" ? t[2] : "t" + t[2]];
    if (im && !im.complete) wait = true;
    if (!im || !im.width) return;
    var by = t[1] + (t[4] === undefined ? 14 : t[4]),
      i0 = Math.max(0, Math.floor((t[0] - im.width / 2 - ox) / EDGE_C)),
      i1 = Math.min(n - 1, Math.floor((t[0] + im.width / 2 - ox) / EDGE_C)),
      j0 = Math.max(0, Math.floor((by - Math.min(60, im.height * 0.4) - oy) / EDGE_C)),
      j1 = Math.min(n - 1, Math.floor((by + 4 - oy) / EDGE_C));
    for (var q = j0; q <= j1; q++)
      for (var p = i0; p <= i1; p++)
        if (hit(p, q)) {
          B[q * n + p] = 1;
          any++;
        }
  });
  if (wait) return 0;
  if (!any) return null;
  var a0 = n,
    a1 = 0,
    b0 = n,
    b1 = 0,
    di,
    dj;
  for (j = 0; j < n; j++)
    for (i = 0; i < n; i++) {
      var k = j * n + i;
      if (!(D[k] = B[k] || (j && B[k - n]) ? 1 : 0)) continue;
      if (i < a0) a0 = i;
      if (i > a1) a1 = i;
      if (j < b0) b0 = j;
      if (j > b1) b1 = j;
      /* 부드럽게 늘릴 때 이웃 칸까지 섞이므로 둘레도 물어 둠 */
      for (dj = -2; dj <= 2; dj++) for (di = -2; di <= 2; di++) hit(i + di, j + dj);
    }
  for (i = 0; i < M.length; i++) M[i] = M[i] === 2 ? 1 : 0;
  /* 한 칸 내린 모양 − 원래 모양 = 아래쪽 띠 */
  var px = n * EDGE_C,
    d = edgeUp(D, n, px),
    q = d.getContext("2d");
  q.globalCompositeOperation = "destination-out";
  q.drawImage(edgeUp(M, n, px), 0, 0);
  /* 그림자가 있는 네모만 남김 (빈 곳까지 붙이면 화면 전체를 한 번 더 칠하는 셈) */
  var P0 = EDGE_P * EDGE_C,
    S = EDGE_N * EDGE_C,
    x0 = Math.max(0, (a0 - 1) * EDGE_C - P0),
    y0 = Math.max(0, (b0 - 1) * EDGE_C - P0),
    x1 = Math.min(S, (a1 + 2) * EDGE_C - P0),
    y1 = Math.min(S, (b1 + 2) * EDGE_C - P0);
  if (x1 <= x0 || y1 <= y0) return null;
  var o = document.createElement("canvas");
  o.width = x1 - x0;
  o.height = y1 - y0;
  o.getContext("2d").drawImage(d, -P0 - x0, -P0 - y0);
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
      if (c) for (var i = 0; i < c.length; i++) L.push(trees[c[i]]);
    }
  return L;
}
function edgeDraw() {
  if (!OPT.edge || !started) return;
  var S = EDGE_N * EDGE_C,
    x0 = Math.floor((CCX - 500) / S),
    x1 = Math.floor((CCX + 500) / S),
    y0 = Math.floor((CCY - 330) / S),
    y1 = Math.floor((CCY + 330) / S),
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
        c = edgeCh.get(k);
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
