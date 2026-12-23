"use strict";
/* ===== 장애물 그림자 (유저 2026.12.23 "오브젝트 구별이 잘 안 돼서 계속 부딪힘" → 주황 선은 "쫌 짜침"이라 뺌) =====
   못 지나가는 곳(blocked) 아래쪽 바닥에 부드러운 그림자를 깔아서, 막는 물건은 땅에 붙어 보이고 지나가는 풀·꽃은 납작해 보이게.
   가까이 가면(EDGE_RR) 막는 장식만 바닥 아이템처럼 그림 모양을 따라 도트 1칸 옅은 테두리(edgeRim, core.js dT) — 어두운 용암에서도 보이게.
   256px 조각마다 한 번 만들어 두고(8px 칸으로 blocked를 물음) 화면에 붙임. 한 프레임에 한 조각만 만들고, 오래된 조각은 다시 물음(문이 열리는 곳).
   설정 "장애물 그림자"로 끔 */
var EDGE_C = 8,
  EDGE_N = 32,
  EDGE_P = 3 /* 조각 둘레 여유 칸 (이음새가 안 보이게) */,
  EDGE_A = 0.5 /* 진하기 */,
  EDGE_OLD = 15000,
  edgeCh = new Map();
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
function edgeMake(cx, cy) {
  var n = EDGE_N + EDGE_P * 2,
    M = new Uint8Array(n * n),
    D = new Uint8Array(n * n),
    any = 0,
    i,
    j;
  for (j = 0; j < n; j++)
    for (i = 0; i < n; i++)
      if (
        blocked(
          (cx * EDGE_N + i - EDGE_P) * EDGE_C + EDGE_C / 2,
          (cy * EDGE_N + j - EDGE_P) * EDGE_C + EDGE_C / 2,
          1,
        )
      ) {
        M[j * n + i] = 1;
        any++;
      }
  if (!any || any === n * n) return null; /* 다 뚫렸거나 다 막힌 조각 */
  /* 그림자는 물건 밑동 아래쪽으로만 (절벽·섬 끝에도 넣으니 점·띠가 생겨 이상했음) */
  var B = new Uint8Array(n * n),
    ox = (cx * EDGE_N - EDGE_P) * EDGE_C,
    oy = (cy * EDGE_N - EDGE_P) * EDGE_C,
    W2 = n * EDGE_C;
  any = 0;
  trees.forEach(function (t) {
    if (t[0] < ox - 200 || t[0] > ox + W2 + 200 || t[1] < oy - 60 || t[1] > oy + W2 + 200) return;
    var im = IMG[typeof t[2] === "string" ? t[2] : "t" + t[2]];
    if (!im || !im.width) return;
    var by = t[1] + (t[4] === undefined ? 14 : t[4]),
      i0 = Math.max(0, Math.floor((t[0] - im.width / 2 - ox) / EDGE_C)),
      i1 = Math.min(n - 1, Math.floor((t[0] + im.width / 2 - ox) / EDGE_C)),
      j0 = Math.max(0, Math.floor((by - Math.min(60, im.height * 0.4) - oy) / EDGE_C)),
      j1 = Math.min(n - 1, Math.floor((by + 4 - oy) / EDGE_C));
    for (var q = j0; q <= j1; q++)
      for (var p = i0; p <= i1; p++)
        if (M[q * n + p]) {
          B[q * n + p] = 1;
          any++;
        }
  });
  if (!any) return null;
  for (j = 0; j < n; j++)
    for (i = 0; i < n; i++) {
      var k = j * n + i;
      D[k] = B[k] || (j && B[k - n]) ? 1 : 0;
    }
  /* 한 칸 내린 모양 − 원래 모양 = 아래쪽 띠 */
  var px = n * EDGE_C,
    d = edgeUp(D, n, px),
    q = d.getContext("2d");
  q.globalCompositeOperation = "destination-out";
  q.drawImage(edgeUp(M, n, px), 0, 0);
  var o = edgeCv(EDGE_N * EDGE_C),
    r = o.getContext("2d");
  r.drawImage(d, -EDGE_P * EDGE_C, -EDGE_P * EDGE_C);
  return o;
}
function edgeDraw() {
  if (!OPT.edge || !started) return;
  var S = EDGE_N * EDGE_C,
    x0 = Math.floor((CCX - 500) / S),
    x1 = Math.floor((CCX + 500) / S),
    y0 = Math.floor((CCY - 330) / S),
    y1 = Math.floor((CCY + 330) / S),
    now = performance.now(),
    made = 0;
  g.save();
  g.globalAlpha = EDGE_A;
  for (var y = y0; y <= y1; y++)
    for (var x = x0; x <= x1; x++) {
      var k = x + "," + y,
        c = edgeCh.get(k);
      if (!made && (!c || now - c.t > EDGE_OLD)) {
        made = 1;
        c = { im: edgeMake(x, y), t: now + ((x * 7 + y * 13) % 9) * 700 };
        edgeCh.delete(k);
        edgeCh.set(k, c);
        if (edgeCh.size > 60) edgeCh.delete(edgeCh.keys().next().value);
      }
      if (c && c.im) g.drawImage(c.im, x * S, y * S);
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
