"use strict";
/* ===== 산 · 바다 · 하늘섬 새 지형의 밑그림 (유저 2026.12.26 "그 뒷 사냥터 리모델링 해줘 하늘 섬이랑 산, 바다 지형 같은거") =====
   바닥 그림(tools/build-far-fields.py)은 물 · 폭포 · 낭떠러지 자리가 투명함 → 여기서 그 밑에 움직이는 것을 먼저 깖.
   - 물: 128px 무늬 8장면(img/hub_w.webp · img/ter_w<번호>.webp)을 물이 보이는 칸에만
   - 폭포: img/ter_fall0.webp(64×128)를 아래로 흘림
   - 구름바다: 바탕색 + 멀리(느리게) · 가까이(조금 빠르게) 두 겹 구름이 화면과 어긋나게 움직여 깊어 보임
   - 바다 밑: 바닥 위에 어른거리는 물결 빛(img/ter_caus.webp)을 옅게 (terOver)
   자료: DF_DATA · SKY_DATA의 u(밑이 비치는 64px 칸 33×26 비트, 하늘섬은 못만 w 16px 칸 130×104) · f(폭포 [x, y, w, h]) */
var /* 구역별: w 물 무늬 번호 · c 구름바다 [바탕색, 구름 그림] · l 물결 빛 진하기 */
  TER_Z = {
    mw: { w: 0 },
    mk: { w: 0 },
    mf: { c: ["#8a90c4", "ter_cloud1"] },
    oc: { w: 1, l: 0.1 },
    oj: { w: 2, l: 0.13 },
    op: { w: 4, l: 0.12 },
    om: { w: 4, l: 0.14 },
    oa: { w: 4, l: 0.08 },
    ot: { w: 5, l: 0.13 },
    sh: { w: 6, c: ["#9ac4ee", "ter_cloud"] },
    st: { w: 6, c: ["#9ccbe4", "ter_cloud"] },
    sc: { w: 6, c: ["#a6caf4", "ter_cloud"] },
    sv: { w: 6, c: ["#9fcde8", "ter_cloud"] },
    sn: { w: 6, c: ["#b6baec", "ter_cloud"] },
    sy: { w: 6, c: ["#8f8ed2", "ter_cloud1"] },
  },
  terP = {},
  terB = {};
/* 칸 비트 → 배열 */
function terBits(s) {
  if (!s) return null;
  s = atob(s);
  var b = new Uint8Array(s.length);
  for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return b;
}
function terData(q) {
  if (q.k in terB) return terB[q.k];
  var D = (typeof SKY_DATA !== "undefined" && SKY_DATA[q.k]) || DF_DATA[q.k];
  if (!D) return (terB[q.k] = null);
  return (terB[q.k] = {
    u: terBits(D.w || D.u),
    n: D.w ? 16 : 64,
    c: D.w ? 130 : 33,
    r: D.w ? 104 : 26,
    s: terBits(D.u) /* 허공이 보이는 64px 칸 */,
    f: D.f || [],
  });
}
/* 구역 안 네모에 허공이 보이는 칸이 있나 (맵 밖은 허공) */
function terOpen(b, x, y, w, h) {
  if (!b || x < 0 || y < 0 || x + w > DF_W || y + h > DF_H) return true;
  for (var j = y >> 6; j <= (y + h) >> 6 && j < 26; j++)
    for (var i = x >> 6; i <= (x + w) >> 6 && i < 33; i++) {
      var n = j * 33 + i;
      if ((b[n >> 3] >> (n & 7)) & 1) return true;
    }
  return false;
}
/* 무늬 8장면 (물 · 물결 빛) · 1장면 (폭포) */
function terPat(key, n, w, h) {
  if (terP[key]) return terP[key];
  if (!IMG[key]) IMG[key] = lzIm("img/" + key + ".webp");
  var im = imgOn(IMG[key]);
  if (!im.complete || !im.naturalWidth) return null;
  var L = [];
  for (var i = 0; i < n; i++) {
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    c.getContext("2d").drawImage(im, i * w, 0, w, h, 0, 0, w, h);
    L.push(g.createPattern(c, "repeat"));
  }
  return (terP[key] = L);
}
/* 멈춘 그림(도감)에서 뚫린 자리에 칠할 색 */
function terTint(k) {
  var Z = TER_Z[k];
  return Z ? (Z.c ? Z.c[0] : ["#4c97c4", "#5cc2d2", "#1c62d8", "", "#143fae", "#1a7ae6"][Z.w]) : "";
}
/* 바닥 그림을 그리기 바로 앞에 부름 (dim-fields.js · sky-mobs.js) */
function terUnder(q, cx, cy, vw, vh) {
  var Z = TER_Z[q.k],
    D = Z && terData(q);
  if (!D) return;
  var t = performance.now(),
    ox = q.o.x,
    oy = q.o.y;
  if (Z.c) terSky(Z.c, D.s, ox, oy, cx, cy, vw, vh, t / 1000);
  if (Z.w !== undefined && D.u) {
    var P0 = terPat(Z.w ? "ter_w" + Z.w : "hub_w", 8, 128, 128);
    if (P0) {
      var N = D.n,
        x0 = Math.max(0, Math.floor((cx - ox) / N)),
        y0 = Math.max(0, Math.floor((cy - oy) / N)),
        x1 = Math.min(D.c, Math.ceil((cx + vw - ox) / N)),
        y1 = Math.min(D.r, Math.ceil((cy + vh - oy) / N));
      g.fillStyle = P0[Math.floor(t / 150) & 7];
      for (var y = y0; y < y1; y++)
        for (var x = x0, from = null; x <= x1; x++) {
          var i = y * D.c + x,
            on = x < x1 && (D.u[i >> 3] >> (i & 7)) & 1;
          if (on && from === null) from = x;
          if (!on && from !== null) {
            g.fillRect(ox + from * N, oy + y * N, (x - from) * N, N + 1);
            from = null;
          }
        }
    }
  }
  if (D.f.length) {
    var F = terPat("ter_fall0", 1, 64, 128);
    if (F)
      D.f.forEach(function (f) {
        var fx = ox + f[0],
          fy = oy + f[1];
        if (fx > cx + vw || fx + f[2] < cx || fy > cy + vh || fy + f[3] < cy) return;
        var s = Math.round(t * 0.11) % 128;
        g.save();
        g.translate(fx, fy + s);
        g.fillStyle = F[0];
        g.fillRect(0, -s, f[2], f[3]);
        g.restore();
      });
  }
}
/* 바닥 그림을 그린 바로 뒤에 부름: 바다 밑 물결 빛. 섞기(lighter)는 크롬북에서 줄이 가서 안 씀 */
function terOver(q, cx, cy, vw, vh) {
  var Z = TER_Z[q.k];
  if (!Z || !Z.l || !OPT.amb) return; /* 설정 '분위기'를 끄면 안 그림 */
  var C = terPat("ter_caus", 8, 256, 256);
  if (!C) return;
  var a = g.globalAlpha,
    x0 = Math.max(cx, q.o.x),
    y0 = Math.max(cy, q.o.y);
  g.globalAlpha = a * Z.l;
  g.fillStyle = C[Math.floor(performance.now() / 190) & 7];
  g.fillRect(x0, y0, Math.min(cx + vw, q.o.x + DF_W) - x0, Math.min(cy + vh, q.o.y + DF_H) - y0);
  g.globalAlpha = a;
}
/* 구름바다: 두 겹을 한 번씩만 큰 무늬로 그려 두고(terCloud) 허공이 보이는 칸에만 깖 (구름을 하나씩 그리면 크롬북에서 무거움).
   겹마다 [칸 너비, 칸 높이, 바닥을 따라가는 정도(1 = 바닥과 같이), 흐르는 빠르기, 진하기, 그림 줄, 가로 칸, 세로 칸] */
var TER_SKY = [
    [330, 180, 0.35, 5, 0.6, 160, 4, 4],
    [470, 300, 0.62, 11, 0.95, 0, 3, 3],
  ],
  terC = null; // 지금 구역의 무늬 둘 {k: 바탕색, p: [무늬, 무늬]}
function terCloud(S) {
  if (terC && terC.k === S[0]) return terC.p;
  if (!IMG[S[1]]) IMG[S[1]] = lzIm("img/" + S[1] + ".webp");
  var im = imgOn(IMG[S[1]]);
  if (!im.complete || !im.naturalWidth) return null;
  var n = Math.round(im.width / 320);
  terC = {
    k: S[0],
    p: TER_SKY.map(function (L, j) {
      var c = document.createElement("canvas"),
        W = (c.width = L[0] * L[6]),
        H = (c.height = L[1] * L[7]),
        x = c.getContext("2d", { alpha: j > 0 });
      if (!j) {
        /* 먼 구름은 바탕색 위에 미리 섞어 둠 */
        x.fillStyle = S[0];
        x.fillRect(0, 0, W, H);
      }
      x.globalAlpha = L[4];
      for (var b = 0; b < L[7]; b++)
        for (var a = 0; a < L[6]; a++) {
          var r = ((((a + 3) * 73856093) ^ ((b + 5) * 19349663) ^ ((j + 1) * 83492791)) >>> 0) % 997,
            X = a * L[0] + (r % 120),
            Y = b * L[1] + ((r * 7) % 90);
          if (r % 6 === 0) continue;
          /* 끝에서 넘친 만큼은 반대쪽에 이어 그림 */
          for (var v = 0; v < 2; v++)
            for (var u = 0; u < 2; u++)
              x.drawImage(im, (r % n) * 320, L[5], 320, 160, X - u * W, Y - v * H, 320, 160);
        }
      return g.createPattern(c, "repeat");
    }),
  };
  return terC.p;
}
function terSky(S, b, ox, oy, cx, cy, vw, vh, t) {
  var P0 = terCloud(S),
    R = [],
    x0 = Math.floor((cx - ox) / 64),
    x1 = Math.ceil((cx + vw - ox) / 64),
    y1 = Math.ceil((cy + vh - oy) / 64);
  for (var y = Math.floor((cy - oy) / 64); y < y1; y++)
    for (var x = x0, from = null; x <= x1; x++) {
      var on = x < x1 && terOpen(b, x * 64, y * 64, 63, 63);
      if (on && from === null) from = x;
      if (!on && from !== null) {
        R.push([ox + from * 64, oy + y * 64, (x - from) * 64]);
        from = null;
      }
    }
  /* 카메라가 소수점 자리에 서면 칸 이음새가 옅은 줄로 보임 → 아래로 1칸 겹쳐 깔고, 비치는 겹은 한 모양으로 묶어 칠함 */
  function lay(dx, dy, one) {
    var i;
    if (!one) for (i = 0; i < R.length; i++) g.fillRect(R[i][0] - dx, R[i][1] - dy, R[i][2], 65);
    else {
      g.beginPath();
      for (i = 0; i < R.length; i++) g.rect(R[i][0] - dx, R[i][1] - dy, R[i][2], 64);
      g.fill();
    }
  }
  if (!P0) {
    g.fillStyle = S[0];
    lay(0, 0);
    return;
  }
  TER_SKY.forEach(function (L, j) {
    var dx = Math.round(cx * (1 - L[2]) + t * L[3]) % (L[0] * L[6]),
      dy = Math.round(cy * (1 - L[2])) % (L[1] * L[7]);
    g.save();
    g.translate(dx, dy);
    g.fillStyle = P0[j];
    lay(dx, dy, j);
    g.restore();
  });
}
