"use strict";
/* ===== 산 · 바다 · 하늘섬 새 지형의 밑그림 (유저 2026.12.26 "그 뒷 사냥터 리모델링 해줘 하늘 섬이랑 산, 바다 지형 같은거") =====
   바닥 그림(tools/build-far-fields.py)은 물 · 폭포 · 낭떠러지 자리가 투명함 → 여기서 그 밑에 움직이는 것을 먼저 깖.
   - 물: 128px 무늬 8장면(img/hub_w.webp · img/ter_w<번호>.webp)을 물이 보이는 칸에만
   - 폭포: img/ter_fall0.webp(64×128)를 아래로 흘림
   - 구름바다: 바탕색 + 멀리 · 가까이 두 겹 구름을 한 무늬로. 걸을 때 땅보다 느리게 따라와 깊어 보임
   - 바다 밑: 바닥 위에 어른거리는 물결 빛(img/ter_caus.webp)을 옅게 (terOver, 바닥 한 장을 만들 때 한 번)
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
/* 화면 도트에 딱 맞춘 세계 좌표 (칸 사이가 벌어지거나 겹치지 않게) */
function terAl(v, a, e) {
  return (Math.round(v * a + e) - e) / a;
}
/* 화면 안에서 밑이 비치는 64px 칸 묶음 [x, y, 너비, 높이] (세계 좌표). out = 맵 밖도 넣음(구름바다) */
function terRuns(q, cx, cy, vw, vh, out) {
  var D = terData(q),
    R = [];
  if (!D || !D.s) return R;
  var T = g.getTransform(),
    ox = q.o.x,
    oy = q.o.y,
    x0 = Math.floor((cx - ox) / 64),
    x1 = Math.ceil((cx + vw - ox) / 64),
    y0 = Math.floor((cy - oy) / 64),
    y1 = Math.ceil((cy + vh - oy) / 64),
    up = [];
  if (!out) {
    x0 = Math.max(0, x0);
    y0 = Math.max(0, y0);
    x1 = Math.min(33, x1);
    y1 = Math.min(26, y1);
  }
  for (var y = y0; y < y1; y++) {
    var row = [];
    for (var x = x0, from = null; x <= x1; x++) {
      var on = false;
      if (x < x1) {
        if (x < 0 || y < 0 || x > 32 || y > 25) on = true;
        else {
          var n = y * 33 + x;
          on = !!((D.s[n >> 3] >> (n & 7)) & 1);
        }
      }
      if (on && from === null) from = x;
      if (!on && from !== null) {
        var u = up.filter(function (r) {
          return r[0] === from && r[2] === x;
        })[0];
        if (u) u[3] = y + 1;
        else R.push((u = [from, y, x, y + 1]));
        row.push(u);
        from = null;
      }
    }
    up = row;
  }
  return R.map(function (r) {
    var X = terAl(ox + r[0] * 64, T.a, T.e),
      Y = terAl(oy + r[1] * 64, T.d, T.f);
    return [X, Y, terAl(ox + r[2] * 64, T.a, T.e) - X, terAl(oy + r[3] * 64, T.d, T.f) - Y];
  });
}
/* 바닥 그림 밑에 까는 것 (ground.js gsDraw, 아직 그림을 받는 중이면 dim-fields.js · sky-mobs.js) */
var terRaw = false; // 바닥 한 장(ground.js)을 만드는 중: 움직이는 것은 안 그림
function terUnder(q, cx, cy, vw, vh, R) {
  var Z = TER_Z[q.k],
    D = Z && !terRaw && terData(q);
  if (!D) return;
  var t = performance.now(),
    ox = q.o.x,
    oy = q.o.y;
  if (Z.c) terSky(Z.c, R || terRuns(q, cx, cy, vw, vh, true), cx, cy, t / 1000);
  if (Z.w !== undefined && D.u) {
    var P0 = terPat(Z.w ? "ter_w" + Z.w : "hub_w", 8, 128, 128);
    if (P0) {
      var N = D.n,
        T = g.getTransform(),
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
            var X = terAl(ox + from * N, T.a, T.e),
              Y = terAl(oy + y * N, T.d, T.f);
            g.fillRect(X, Y, terAl(ox + x * N, T.a, T.e) - X, terAl(oy + (y + 1) * N, T.d, T.f) - Y);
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
/* 바다 밑 물결 빛: 화면 전체를 매번 덧칠하면 크롬북에서 무거워서(유저 2026.12.26 "렉 좀 걸리긴 해")
   바닥 한 장을 만들 때 한 번만 그림. 아직 그림을 못 받았으면 false */
function terOver(q, x, y, w, h) {
  var Z = TER_Z[q.k];
  if (!Z || !Z.l || !terRaw || !OPT.amb) return true;
  var C = terPat("ter_caus", 8, 256, 256);
  if (!C) return false;
  var a = g.globalAlpha,
    x0 = Math.max(x, q.o.x),
    y0 = Math.max(y, q.o.y);
  g.globalAlpha = a * Z.l;
  g.fillStyle = C[0];
  g.fillRect(x0, y0, Math.min(x + w, q.o.x + DF_W) - x0, Math.min(y + h, q.o.y + DF_H) - y0);
  g.globalAlpha = a;
  return true;
}
/* 구름바다: 멀리 · 가까이 두 겹 구름을 바탕색 위에 미리 합쳐 큰 무늬 하나로 두고(terCloud) 허공이 보이는 칸에만 한 번 깖.
   TER_SKY = 구름 줄마다 [칸 너비, 칸 높이, 진하기, 그림 줄, 가로 칸, 세로 칸], TER_MV = [바닥을 따라가는 정도(1 = 바닥과 같이), 흐르는 빠르기] */
var TER_CW = 1408,
  TER_CH = 896,
  TER_MV = [0.5, 8],
  TER_SKY = [
    [352, 179.2, 0.6, 160, 4, 5],
    [469.33, 298.66, 0.95, 0, 3, 3],
  ],
  terC = []; // 요즘 쓴 무늬 둘 {k 바탕색, p 무늬(다 되면), c · x 만드는 중인 도화지, j · b 다음에 그릴 구름 줄, fr 만든 장면}
/* 한 장면에 구름 한 줄씩(한 번에 만들면 22ms 끊김). 다 되기 전에는 null → terSky가 바탕색만 칠함 */
function terCloud(S) {
  var C = terC.filter(function (q) {
    return q.k === S[0];
  })[0];
  if (C && (C.p || C.fr === farI)) return C.p;
  if (!IMG[S[1]]) IMG[S[1]] = lzIm("img/" + S[1] + ".webp");
  var im = imgOn(IMG[S[1]]);
  if (!im.complete || !im.naturalWidth) return null;
  var n = Math.round(im.width / 320),
    W = TER_CW,
    H = TER_CH,
    x;
  if (!C) {
    C = { k: S[0], p: null, c: document.createElement("canvas"), j: 0, b: 0 };
    terC = [C].concat(
      terC.slice(0, 1),
    ); /* 둘 다 둠: 포탈 앞에서 다음 구역 것을 미리 만드는 동안 지금 것이 지워지지 않게 */
    C.c.width = W;
    C.c.height = H;
    C.x = C.c.getContext("2d", { alpha: false });
    C.x.fillStyle = S[0];
    C.x.fillRect(0, 0, W, H);
  }
  C.fr = farI;
  x = C.x;
  var L = TER_SKY[C.j];
  if (!L) {
    C.p = g.createPattern(C.c, "repeat");
    C.c = C.x = null;
    return C.p;
  }
  x.globalAlpha = L[2];
  for (var a = 0; a < L[4]; a++) {
    var r = ((((a + 3) * 73856093) ^ ((C.b + 5) * 19349663) ^ ((C.j + 1) * 83492791)) >>> 0) % 997,
      X = Math.round(a * L[0]) + (r % 120),
      Y = Math.round(C.b * L[1]) + ((r * 7) % 90);
    if (r % 6 === 0) continue;
    /* 끝에서 넘친 만큼은 반대쪽에 이어 그림 */
    for (var v = 0; v < 2; v++)
      for (var u = 0; u < 2; u++)
        x.drawImage(im, (r % n) * 320, L[3], 320, 160, X - u * W, Y - v * H, 320, 160);
  }
  if (++C.b >= L[5]) {
    C.j++;
    C.b = 0;
  }
  return null;
}
function terSky(S, R, cx, cy, t) {
  if (!R.length) return;
  var p = terCloud(S),
    dx = p ? Math.round(cx * (1 - TER_MV[0]) + t * TER_MV[1]) % TER_CW : 0,
    dy = p ? Math.round(cy * (1 - TER_MV[0])) % TER_CH : 0;
  g.save();
  g.translate(dx, dy);
  g.fillStyle = p || S[0];
  R.forEach(function (r) {
    g.fillRect(r[0] - dx, r[1] - dy, r[2], r[3]);
  });
  g.restore();
}
