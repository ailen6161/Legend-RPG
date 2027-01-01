"use strict";
/* ===== 광장 2.5D 느낌 (유저 2026.12.26 참고 릴스: 물 · 높이 · 풀과 꽃 · 빛줄기 · 꽃잎 · 아웃포커스) =====
   바닥 그림 = tools/build-hub.py (물 자리는 투명). 여기서는 그 밑에 움직이는 물을 깔고, 나무 · 꽃 · 가로등을 따로 세워
   (캐릭터가 뒤로 지나가고 그림자가 해를 따라감), 빛줄기 · 꽃잎 · 물 반짝임 · 화면 위아래 흐림을 얹는다.
   유저 취향: 은은하게. 화면 전체에 섞기(multiply 등)는 쓰지 말 것 (크롬북 하얀 대각선) */
var SCN_R = { x: 900, y: 2100, r0: 476, r1: 575 }; /* 물 고리 (월드) */
(function () {
  HUB_OBJ.forEach(function (o) {
    var k = "ho_" + o[2];
    if (!(k in IMG)) IMG[k] = lzIm("img/" + k + ".png");
    trees.push([o[0], HUB.y + o[1], k, o[2] === "lamp" ? 5 : 0, o[3] || 0]);
  });
  IMG.hub_w = lzIm("img/hub_w.webp");
  SUN_LT.ho_lamp = [[0, 71, 112, "w"]];
})();

/* ----- 물: 128px 무늬 8장면 ----- */
var scnW = null;
/* 물이 보이는 칸(64px)을 옆으로 이어서 [x, y, 너비, 높이]로: 광장 밑까지 다 칠하면 두 배 느림 */
function scnRuns(cx, cy, vw, vh) {
  var N = 64,
    R = [],
    x0 = Math.floor(Math.max(SCN_R.x - SCN_R.r1, cx) / N),
    y0 = Math.floor(Math.max(SCN_R.y - SCN_R.r1, cy) / N),
    x1 = Math.ceil(Math.min(SCN_R.x + SCN_R.r1, cx + vw) / N),
    y1 = Math.ceil(Math.min(SCN_R.y + SCN_R.r1, cy + vh) / N),
    i0 = (SCN_R.r0 - 48) * (SCN_R.r0 - 48),
    i1 = (SCN_R.r1 + 48) * (SCN_R.r1 + 48);
  for (var y = y0; y < y1; y++)
    for (var x = x0, from = null; x <= x1; x++) {
      var dx = (x + 0.5) * N - SCN_R.x,
        dy = (y + 0.5) * N - SCN_R.y,
        d = dx * dx + dy * dy,
        on = x < x1 && d > i0 && d < i1;
      if (on && from === null) from = x;
      if (!on && from !== null) {
        R.push([from * N, y * N, (x - from) * N, N]);
        from = null;
      }
    }
  return R;
}
function scnWater(R) {
  var im = IMG.hub_w;
  if (!im.complete || !im.naturalWidth) return;
  if (!scnW) {
    scnW = [];
    for (var i = 0; i < 8; i++) {
      var c = document.createElement("canvas");
      c.width = c.height = 128;
      c.getContext("2d").drawImage(im, i * 128, 0, 128, 128, 0, 0, 128, 128);
      scnW.push(g.createPattern(c, "repeat"));
    }
  }
  g.fillStyle = scnW[Math.floor(performance.now() / 150) & 7];
  R.forEach(function (r) {
    g.fillRect(r[0], r[1], r[2], r[3]);
  });
}
var scnHub0 = drawHub;
drawHub = function (z, cx, cy, vw, vh) {
  if (z.id === "h") scnWater(scnRuns(cx, cy, vw, vh));
  scnHub0(z, cx, cy, vw, vh);
};

/* ----- 빛줄기 (해가 있을 때만) · 꽃잎 · 물 반짝임 ----- */
var scnB = null;
function scnBeam() {
  if (scnB) return scnB;
  var c = (scnB = document.createElement("canvas")),
    q;
  c.width = 48;
  c.height = 128;
  q = c.getContext("2d");
  var G = q.createLinearGradient(0, 0, 48, 0);
  [0, 0.25, 0.5, 0.75, 1].forEach(function (p, i) {
    G.addColorStop(p, "rgba(255,238,196," + [0, 0.55, 1, 0.45, 0][i] + ")");
  });
  q.fillStyle = G;
  q.fillRect(0, 0, 48, 128);
  G = q.createLinearGradient(0, 0, 0, 128);
  G.addColorStop(0, "rgba(0,0,0,1)");
  G.addColorStop(0.55, "rgba(0,0,0,.6)");
  G.addColorStop(1, "rgba(0,0,0,0)");
  q.globalCompositeOperation = "destination-in";
  q.fillStyle = G;
  q.fillRect(0, 0, 48, 128);
  return c;
}
var SCN_PET = ["#f6c6d2", "#fbe3e8", "#e79db4", "#fff6e6"];
function scnDraw() {
  if (!OPT.amb || SUN.z !== "h") return;
  var t = performance.now() / 1000,
    vw = cv.width / sc,
    x0 = CCX - vw / 2,
    y0 = CCY - VIEW / 2,
    a0 = g.globalAlpha,
    i,
    x,
    y;
  /* 물 반짝임: 십자 도트 */
  g.fillStyle = "#eafcff";
  for (i = 0; i < 96; i++) {
    var th = i * 2.39996,
      r = SCN_R.r0 + 10 + ((i * 37) % 78),
      k = Math.sin(t * (0.9 + (i % 5) * 0.17) + i * 1.9);
    if (k < 0.55) continue;
    x = Math.round(SCN_R.x + Math.cos(th) * r);
    y = Math.round(SCN_R.y + Math.sin(th) * r);
    if (x < x0 || x > x0 + vw || y < y0 || y > y0 + VIEW) continue;
    if (Math.abs(x - SCN_R.x) < 54 || Math.abs(y - SCN_R.y) < 58) continue; /* 다리 */
    if (y > SCN_R.y && Math.hypot(x - SCN_R.x, y - 26 - SCN_R.y) < SCN_R.r0) continue; /* 돌벽 */
    g.globalAlpha = (k - 0.55) * 1.7;
    g.fillRect(x, y, 1, 1);
    if (k > 0.75) {
      g.fillRect(x - 2, y, 5, 1);
      g.fillRect(x, y - 2, 1, 5);
    }
  }
  var W = vw + 40,
    H = VIEW + 40,
    day = 1 - Math.min(1, SUN.l * 1.15);
  function at(i, vx, vy, sw) {
    /* 자리는 번호와 시간으로만. 세계에 붙어 있어 걸으면 같이 지나감 */
    var u = (i * 0.6180339 + 0.11) % 1,
      v = (i * 0.7548777 + 0.67) % 1,
      sp = 0.7 + 0.6 * u;
    x = u * W + vx * sp * t + Math.sin(t * 0.8 * sp + i * 2.1) * sw - x0;
    y = v * H + vy * sp * t + Math.cos(t * 0.6 * sp + i) * sw * 0.4 - y0;
    x = Math.round(x0 + (((x % W) + W) % W));
    y = Math.round(y0 + (((y % H) + H) % H));
    return sp;
  }
  /* 꽃잎 (낮 · 저녁) */
  if (day > 0.05)
    for (i = 0; i < 12; i++) {
      var f = Math.floor(t * 2.6 * at(i, 20, 13, 18) + i) & 3;
      g.globalAlpha = 0.85 * day;
      g.fillStyle = SCN_PET[i & 3];
      if (f & 1) g.fillRect(x, y, f === 1 ? 2 : 3, f === 1 ? 3 : 1);
      else {
        g.fillRect(x, y, 3, 2);
        g.fillRect(f ? x + 1 : x - 1, y + 1, 2, 2);
      }
    }
  /* 반딧불 (밤): 도트 하나 + 옅은 십자 */
  if (day < 0.5)
    for (i = 0; i < 16; i++) {
      var fs = at(i, 4, -3, 24),
        fa = Math.max(0, Math.sin(t * 1.1 * fs + i * 1.7)) * (1 - day * 2);
      if (fa < 0.05) continue;
      g.fillStyle = i & 1 ? "#e6ff9a" : "#fff2a0";
      g.globalAlpha = fa * 0.14;
      g.fillRect(x - 3, y - 2, 8, 6);
      g.fillRect(x - 2, y - 3, 6, 8);
      g.globalAlpha = fa * 0.3;
      g.fillRect(x - 1, y - 1, 4, 4);
      g.globalAlpha = fa;
      g.fillRect(x, y, 2, 2);
    }
  /* 빛줄기: 세계에 붙어 있어 걸으면 지나감 */
  if (day > 0.05 && !liteN()) {
    var T = g.getTransform(),
      s0 = g.imageSmoothingEnabled,
      B = scnBeam();
    g.imageSmoothingEnabled = true;
    for (i = Math.floor(x0 / 430) - 1; i * 430 < x0 + vw + 260; i++) {
      var w = 76 + ((i * 53) & 63);
      g.globalAlpha = day * (0.27 + 0.08 * Math.sin(t * 0.35 + i * 1.7));
      g.setTransform(T.a, 0, -T.a * 0.55, T.d, T.a * (i * 430 + 200) + T.e, T.d * (y0 - 10) + T.f);
      g.drawImage(B, 0, 0, w, VIEW * 0.95);
    }
    g.setTransform(T);
    g.imageSmoothingEnabled = s0;
  }
  g.globalAlpha = a0;
}

/* ----- 화면 위아래 흐림: 작게 줄였다가 부드럽게 늘려 덮음. 이름표를 그리기 전에 (shade.js sunNight) -----
   휴대폰은 화질을 [높음]으로 골랐을 때만: 그리던 화면을 다시 떠 오는 일이라 느린 휴대폰에서는 한 장 시간의 거의 전부였음(2026.12.29) */
var scnD = [null, null];
function scnFar() {
  return OPT.depth && !liteN() && (!PHONE || OPT.gfx === "high");
}
function scnDepth() {
  if (SUN.z !== "h" || !started || !scnFar()) return;
  var T = g.getTransform(),
    s0 = g.imageSmoothingEnabled,
    W = cv.width,
    H = cv.height;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = true;
  g.globalAlpha = 1;
  /* 반으로 두 번 줄임(이웃 도트가 고르게 섞임) → 네 배로 늘려 덮음.
     화면을 위 · 아래 다 떠 온 뒤에 덮음: 덮고 나서 또 떠 오면 화면이 통째로 한 번 더 복사됨 */
  for (var n = 0; n < 4; n++) {
    var i = n & 1,
      h = Math.ceil((H * (i ? 0.14 : 0.2)) / 4) * 4,
      y = i ? H - h : 0,
      w1 = Math.ceil(W / 2),
      h1 = h / 2,
      w2 = Math.ceil(W / 4),
      h2 = h / 4,
      d = (scnD[i] = scnD[i] || { a: document.createElement("canvas"), c: document.createElement("canvas") });
    if (d.a.width !== w1 || d.a.height !== h1) {
      d.a.width = w1;
      d.a.height = h1;
      d.c.width = w2;
      d.c.height = Math.max(
        h2,
        Math.ceil(20000 / w2),
      ); /* 너무 작은 도화지는 그래픽 카드 밖에 놓여 옮기느라 느려짐 */
      d.p = d.a.getContext("2d", { alpha: false });
      d.q = d.c.getContext("2d");
      d.p.imageSmoothingQuality = d.q.imageSmoothingQuality = "low";
      d.g = d.q.createLinearGradient(0, i ? h2 : 0, 0, i ? 0 : h2);
      d.g.addColorStop(0, "rgba(0,0,0,1)");
      d.g.addColorStop(0.45, "rgba(0,0,0,.85)");
      d.g.addColorStop(1, "rgba(0,0,0,0)");
    }
    if (n < 2) {
      d.p.drawImage(cv, 0, y, W, h, 0, 0, w1, h1);
      continue;
    }
    d.q.globalCompositeOperation = "copy";
    d.q.drawImage(d.a, 0, 0, w1, h1, 0, 0, w2, h2);
    d.q.globalCompositeOperation = "destination-in";
    d.q.fillStyle = d.g;
    d.q.fillRect(0, 0, w2, h2);
    g.drawImage(d.c, 0, 0, w2, h2, 0, y, W, h);
  }
  g.imageSmoothingEnabled = s0;
  g.setTransform(T);
}
