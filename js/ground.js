"use strict";
/* ===== 렉 줄이기 (유저 2026.12.26 "렉 좀 걸리긴 해") =====
   1) 바닥 한 장: 사냥터에 들어오면 바닥 그림 + 가만히 있는 그림자(shade.js) + 바다 물결 빛 + 못 지나가는 곳 그늘(edge.js)을
      사냥터 크기 도화지 한 장에 미리 합쳐 두고, 매 장면에는 그 한 장만 붙임. 걸어도 다시 만들지 않고 해가 꽤 기울었을 때만 다시 만듦.
      한 번에 다 만들면 끊기므로 한 장면에 한 단계씩(그늘 조각 → 그림자 → 꽉 찬 장 → 뚫린 장).
      물 · 구름이 보이는 칸은 그 위에 움직이는 것을 깔고(terrain.js) 구멍 뚫린 장(gsB)을 그 칸만 다시 덮음.
      그림을 아직 받는 중이면 예전처럼 하나씩 그림.
   2) 느린 기기는 저절로 가볍게(liteN): 1 = 작은 효과 · 광장 흐림을 끄고 화면 배율 1, 2 = 화창한 낮 색 · 움직이는 그림자도 끔.
      설정 "화질"(OPT.gfx)이 자동일 때만 저절로 바뀌고, 높음 0 · 보통 1 · 낮음 2로 고정할 수도 있음 */
var GS =
    null /* 지금 사냥터 {k 구역, Z, x, y, w, h, rdy 그림을 다 받음, box 그림자를 통째로 만드는 중, step 0 그림자 1 꽉 찬 장 2 뚫린 장 3 끝, on 쓸 수 있음,
     st 그림자 시각, sa 그림자 진하기, e 얹은 그늘 조각, q 아직 안 만든 조각} */,
  gsA = null /* 도화지 (꽉 찬 것) */,
  gsB = null /* 도화지 (물 · 허공 자리가 뚫린 것) */,
  gsOn = false; /* 이번 장면에 한 장을 썼나 → sunGround · edgeDraw가 또 안 그림 */
function gsZone(id) {
  if (!started || (typeof DSPEC !== "undefined" && DSPEC.on)) return null;
  return FDZ[id] || DFZ[id] || (id !== "sd" && SKYZ[id]) || null;
}
/* 그림자를 사냥터 통째로 만들어도 되나 (shade.js sunFit) */
function gsBox() {
  return GS && GS.box && gsZone(SUN.z) && GS.k === SUN.z ? GS : null;
}
function gsCv(c, w, h, alpha) {
  c = c || { c: document.createElement("canvas") };
  if (c.c.width !== w || c.c.height !== h || !c.q) {
    c.c.width = w;
    c.c.height = h;
    c.q = c.c.getContext("2d", { alpha: alpha });
  }
  c.q.setTransform(1, 0, 0, 1, 0, 0);
  c.q.imageSmoothingEnabled = false;
  c.q.globalAlpha = 1;
  if (alpha) c.q.clearRect(0, 0, w, h);
  return c;
}
/* 구역에 들어왔을 때: 사냥터 네모 · 장식 그림 · 그늘 조각 목록 */
function gsNew(Z, id) {
  var G = {
      k: id,
      Z: Z,
      x: Z.o ? Z.o.x : Z.x,
      y: Z.o ? Z.o.y : Z.y,
      w: Z.o ? DF_W : NZ_W,
      h: Z.o ? DF_H : NZ_H,
      t0: performance.now(),
      tc: 0,
      rdy: false,
      on: false,
      step: 0,
      box: false,
      e: new Map(),
      q: [],
      et: 0,
    },
    S = EDGE_N * EDGE_C,
    m = {};
  for (var y = Math.floor(G.y / S); y * S < G.y + G.h; y++)
    for (var x = Math.floor(G.x / S); x * S < G.x + G.w; x++) G.q.push([x, y]);
  trees.forEach(function (t) {
    if (t[0] < G.x - 60 || t[1] < G.y - 60 || t[0] > G.x + G.w + 60 || t[1] > G.y + G.h + 60) return;
    m[typeof t[2] === "string" ? t[2] : "t" + t[2]] = 1;
  });
  G.im = Object.keys(m).map(function (k) {
    return IMG[k];
  });
  return G;
}
/* 바닥 · 장식 그림을 다 받았나 (못 받는 그림이 있어도 10초 뒤에는 시작) */
function gsReady(G) {
  var t = performance.now(),
    Z = G.Z,
    im = imgOn(Z.img);
  if (!im || !im.complete || !im.naturalWidth) return false;
  if (t - G.tc < 200) return false;
  G.tc = t;
  if (t - G.t0 > 10000) return true;
  if (Z.k && TER_Z[Z.k] && TER_Z[Z.k].l && !terPat("ter_caus", 8, 256, 256)) return false;
  return G.im.every(function (i) {
    return !i || !imgOn(i) || i.complete || i.getContext;
  });
}
/* 바닥 위에 얹는 것: 그림자 → 그늘 */
function gsTop(q, G) {
  q.setTransform(1, 0, 0, 1, 0, 0);
  if (G.sa > 0.01 && sunS) {
    q.globalAlpha = G.sa;
    q.drawImage(sunS.c, sunS.x - G.x, sunS.y - G.y);
  }
  q.globalAlpha = EDGE_A;
  if (G.ed)
    G.e.forEach(function (im, k) {
      if (!im) return;
      var p = k.split(","),
        S = EDGE_N * EDGE_C;
      q.drawImage(im.c, p[0] * S + im.x - G.x, p[1] * S + im.y - G.y);
    });
  q.globalAlpha = 1;
}
function gsHole(G) {
  var D = G.Z.k && TER_Z[G.Z.k] && terData(G.Z);
  return !!(D && D.s);
}
function gsBake(G) {
  var g0 = g;
  terRaw = true;
  try {
    if (G.step === 1) {
      gsA = gsCv(gsA, G.w, G.h, false);
      g = gsA.q;
      g.fillStyle = "#0b0b10";
      g.fillRect(0, 0, G.w, G.h);
      g.setTransform(1, 0, 0, 1, -G.x, -G.y);
      drawGround(G.x, G.y, G.w, G.h);
    } else {
      gsB = gsCv(gsB, G.w, G.h, true);
      g = gsB.q;
      g.drawImage(G.Z.img, 0, 0);
      g.setTransform(1, 0, 0, 1, -G.x, -G.y);
      g.globalCompositeOperation = "source-atop";
      terOver(G.Z, G.x, G.y, G.w, G.h);
      g.globalCompositeOperation = "source-over";
    }
    gsTop(g, G);
  } finally {
    g = g0;
    terRaw = false;
  }
}
/* 못 지나가는 곳 그늘 조각 (edge.js edgeMake)을 한 장면에 3ms쯤씩 만듦. 다 만들면 true.
   합친 장에 하나씩 얹으면 그때마다 도화지가 통째로 복사돼서(약 14MB) 먼저 다 만들어 두고 한 번에 합침 */
function gsEdge(G) {
  if (!OPT.edge || !G.q.length) return true;
  var t = performance.now(),
    n = G.q.length;
  if (t < G.et) return false;
  while (n-- && performance.now() - t < 3) {
    var p = G.q.shift(),
      im = edgeMake(p[0], p[1]);
    if (im !== 0) G.e.set(p[0] + "," + p[1], im);
    else if (t - G.t0 < 12000) {
      G.q.push(p); /* 그림을 아직 받는 중 */
      G.et = t + 300;
    }
  }
  return !G.q.length;
}
function gsDraw(cx, cy, vw, vh) {
  gsOn = false;
  var id = zoneOf(P.x, P.y).id,
    Z = gsZone(id),
    G = GS;
  if (!Z) {
    GS = null;
    return false;
  }
  if (!G || G.k !== id) G = GS = gsNew(Z, id);
  if (!G.rdy) {
    if (!gsReady(G)) return false;
    G.rdy = true;
  }
  if (!gsEdge(G) && !G.on) return false;
  if (!G.box) {
    G.box = true;
    sunS = null;
  }
  sunNow();
  var s0 = sunS,
    re = G.step === 0 /* 다시 만들기 시작 */,
    see = [Math.floor(cx) - 1, Math.floor(cy) - 1, Math.ceil(vw) + 3, Math.ceil(vh) + 3];
  if (
    G.step > 2 &&
    ((G.ed !== OPT.edge && (!OPT.edge || !G.q.length)) ||
      G.am !== OPT.amb ||
      Math.abs(G.sa - (OPT.sha && (SUN.a > 0.01 || G.sa) ? SUN.a : 0)) > 0.03)
  ) {
    sunS = null;
    re = true;
  }
  var s = sunFit(see[0], see[1], see[2], see[3]);
  if (re || s !== s0 || G.st !== (s ? s.t : 0)) {
    /* 1단계: 그림자를 방금 만들었음 → 다음 장면부터 합침. 그동안은 예전 장(있으면)을 씀 */
    G.st = s ? s.t : 0;
    G.sa = OPT.sha && s ? SUN.a : 0;
    G.ed = OPT.edge;
    G.am = OPT.amb;
    G.step = 1;
  } else if (G.step < 3) {
    if (G.step === 1 || gsHole(G)) gsBake(G);
    G.step++;
    if (G.step === 2 && !gsHole(G)) G.step = 3;
    if (G.step === 3) {
      G.on = true;
      if (s) {
        s.free = true; /* 합쳤으니 그림자 도화지는 돌려줌 (약 14MB) */
        s.c.width = s.c.height = 1;
      }
    }
  }
  if (!G.on) return false;
  gsOn = true;
  var T = g.getTransform(),
    W = g.canvas.width,
    H = g.canvas.height;
  /* 도트 자리를 화면에 맞춰 붙임: 화면 자리 → 도화지 자리 */
  function put(c, X, Y, w1, h1) {
    g.drawImage(c, (X - T.e) / T.a - G.x, (Y - T.f) / T.d - G.y, w1 / T.a, h1 / T.d, X, Y, w1, h1);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (cx < G.x || cy < G.y || cx + vw > G.x + G.w || cy + vh > G.y + G.h) {
    /* 화면이 흔들리거나 아주 넓어서 사냥터 밖이 보일 때 */
    g.fillStyle = Z.d !== undefined && DF_DIM[Z.d] ? DF_DIM[Z.d].fill : SKYZ[id] ? "#a8c8ee" : "#0b0b10";
    g.fillRect(0, 0, W, H);
  }
  put(gsA.c, 0, 0, W, H);
  g.setTransform(T);
  if (gsHole(G)) {
    var R = terRuns(Z, cx, cy, vw, vh, !!TER_Z[Z.k].c);
    if (R.length) {
      terUnder(Z, cx, cy, vw, vh, R);
      g.setTransform(1, 0, 0, 1, 0, 0);
      R.forEach(function (r) {
        var X = Math.max(0, Math.round(r[0] * T.a + T.e)),
          Y = Math.max(0, Math.round(r[1] * T.d + T.f)),
          X1 = Math.min(W, Math.round((r[0] + r[2]) * T.a + T.e)),
          Y1 = Math.min(H, Math.round((r[1] + r[3]) * T.d + T.f));
        if (X1 > X && Y1 > Y) put(gsB.c, X, Y, X1 - X, Y1 - Y);
      });
      g.setTransform(T);
    }
  }
  return true;
}

/* ---------- 느린 기기는 저절로 가볍게 ---------- */
var LT = { n: 0 /* 단계 */, t: 0, s: 0, c: 0, k: 0, z: "", z0: 0, r: false /* 화면 배율을 1로 낮췄나 */ };
function liteN() {
  return OPT.gfx === "auto" ? LT.n : { high: 0, mid: 1, low: 2 }[OPT.gfx];
}
/* 설정에서 화질을 바꿨을 때: 자동이면 처음부터 다시 잼 */
function liteReset() {
  LT.n = LT.s = LT.c = LT.k = 0;
  LT.z0 = performance.now();
}
/* 장마다: 60장(2초쯤)씩 두 번 이어서 1초에 40장도 못 그리면 한 단계 가볍게. 구역에 막 들어왔을 때(그림 받는 중)는 안 셈 */
function liteTick() {
  var t = performance.now(),
    d = t - LT.t;
  LT.t = t;
  if (liteN() > 0 !== LT.r) {
    LT.r = !LT.r;
    if ((window.devicePixelRatio || 1) > 1) setTimeout(resize); /* 그리는 중에는 도화지 크기를 못 바꿈 */
  }
  if (!started || LT.n > 1 || OPT.gfx !== "auto" || d > 250) return;
  var z = zoneOf(P.x, P.y).id;
  if (z !== LT.z) {
    LT.z = z;
    LT.z0 = t;
    LT.s = LT.c = LT.k = 0;
  }
  if (t - LT.z0 < 4000) return;
  LT.s += d;
  if (++LT.c < 60) return;
  LT.k = LT.s / LT.c > 25 ? LT.k + 1 : 0;
  LT.s = LT.c = 0;
  if (LT.k < 2) return;
  LT.k = 0;
  LT.n++;
}
