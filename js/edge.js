"use strict";
/* ===== 장애물 테두리 (유저 2026.12.23 "오브젝트 구별이 잘 안 돼서 계속 부딪힘") =====
   blocked()를 8px 칸으로 물어서, 못 지나가는 칸과 지나가는 칸 사이에 선을 그린다. 내 둘레 EDGE_R 안만, 멀수록 흐리게.
   칸 결과는 기억해 두고 2초마다 새로 물음(문이 열리거나 보스방이 바뀔 때). 설정 "장애물 테두리"로 끔 */
var EDGE_C = 8,
  EDGE_R = 120,
  edgeMem = new Map(),
  edgeT = 0;
function edgeAt(cx, cy) {
  var k = cy * 100000 + cx,
    v = edgeMem.get(k);
  if (v === undefined) {
    v = blocked(cx * EDGE_C + 4, cy * EDGE_C + 4, 1) ? 1 : 0;
    edgeMem.set(k, v);
  }
  return v;
}
function edgeDraw() {
  if (!OPT.edge || P.dead || !started) return;
  var now = performance.now();
  if (now - edgeT > 2000) {
    edgeT = now;
    edgeMem.clear();
  }
  var px = P.x,
    py = P.y + 6,
    n = Math.ceil(EDGE_R / EDGE_C),
    cx0 = Math.floor(px / EDGE_C),
    cy0 = Math.floor(py / EDGE_C),
    B = [[], [], []]; /* 가까운 정도 세 단계로 묶어 그림(선 긋기 횟수 줄이기) */
  for (var j = -n; j <= n; j++)
    for (var i = -n; i <= n; i++) {
      var cx = cx0 + i,
        cy = cy0 + j,
        d = Math.hypot(i, j) * EDGE_C;
      if (d > EDGE_R || !edgeAt(cx, cy)) continue;
      var x = cx * EDGE_C,
        y = cy * EDGE_C,
        L = B[Math.min(2, Math.floor((d / EDGE_R) * 3))];
      if (!edgeAt(cx, cy - 1)) L.push(x, y, x + EDGE_C, y);
      if (!edgeAt(cx, cy + 1)) L.push(x, y + EDGE_C, x + EDGE_C, y + EDGE_C);
      if (!edgeAt(cx - 1, cy)) L.push(x, y, x, y + EDGE_C);
      if (!edgeAt(cx + 1, cy)) L.push(x + EDGE_C, y, x + EDGE_C, y + EDGE_C);
    }
  g.save();
  g.lineCap = "round";
  B.forEach(function (L, k) {
    if (!L.length) return;
    g.beginPath();
    for (var q = 0; q < L.length; q += 4) {
      g.moveTo(L[q], L[q + 1]);
      g.lineTo(L[q + 2], L[q + 3]);
    }
    g.globalAlpha = [0.8, 0.5, 0.22][k];
    g.strokeStyle = "#1a0d08";
    g.lineWidth = 4;
    g.stroke();
    g.strokeStyle = "#ffb04a";
    g.lineWidth = 1.5;
    g.stroke();
  });
  g.restore();
}
