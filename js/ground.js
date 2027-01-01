"use strict";
/* ===== 렉 줄이기 (유저 2026.12.26 "렉 좀 걸리긴 해" · 2026.12.28 "사양이 높아도 렉이 좀 걸리는 듯") =====
   1) 바닥 한 장: 사냥터에 들어오면 바닥 그림 + 가만히 있는 그림자(shade.js) + 바다 물결 빛 + 못 지나가는 곳 그늘(edge.js)을
      사냥터 크기 도화지 한 장에 미리 합쳐 두고, 매 장면에는 그 한 장만 붙임. 걸어도 다시 만들지 않고 해가 꽤 기울었을 때만 다시 만듦.
      한 번에 다 만들면 끊기므로 GS_W × GS_H 조각으로 나눠 한 장면에 GS_MS씩만 만들고, 다 되면 한꺼번에 바꿔 끼움(그동안은 예전 장이나 하나씩 그리기).
      물 · 구름이 보이는 칸은 그 위에 움직이는 것을 깔고(terrain.js) 구멍 뚫린 장(G.B)을 그 칸만 다시 덮음.
      그림을 아직 받는 중이면 예전처럼 하나씩 그림.
   2) 느린 기기는 저절로 가볍게(liteN): 1 = 작은 효과 · 광장 흐림을 끔, 2 = 화창한 낮 색 · 움직이는 그림자도 끔.
      그 전에 화면 도트 수부터 줄여 봄(cvCap). 설정 "화질"(OPT.gfx)이 자동일 때만 저절로 바뀌고, 높음 0 · 보통 1 · 낮음 2로 고정할 수도 있음 */
var GS =
    null /* 지금 사냥터 {k 구역, Z, x, y, w, h, rdy 그림을 다 받음, on 쓸 수 있음, A 꽉 찬 장, B 물 · 허공 자리가 뚫린 장(없으면 null),
     v 만들 때의 해와 설정, job 만드는 중인 것, e 얹은 그늘 조각, q 아직 안 만든 조각} */,
  GS_W = 416,
  GS_H = 416,
  GS_MS = 3,
  gsT = null /* 그림자 한 조각을 그리는 도화지 */,
  gsPool = [] /* 다 쓴 도화지 (한 장 약 14MB라 돌려 씀) */,
  gsOn = false; /* 이번 장면에 한 장을 썼나 → sunGround · edgeDraw가 또 안 그림 */
/* 마을 광장도 한 장으로 (2027.1.1): 그늘 · 그림자를 매 장면 겹쳐 칠해서 사냥터보다 네 배 느렸음 */
var gsHub = {
  x: HUB.x,
  y: HUB.y,
  w: HUB.w,
  h: HUB.h,
  hub: 1,
  get img() {
    return IMG.hubbg; /* 꺼내는 순간 받기 시작하므로 쓸 때만 */
  },
};
function gsZone(id) {
  if (!started || (typeof DSPEC !== "undefined" && DSPEC.on)) return null;
  if (id === "h") return gsHub;
  return FDZ[id] || DFZ[id] || (id !== "sd" && SKYZ[id]) || null;
}
/* 도화지 하나. alpha = 뚫린 자리가 있는 장 */
function gsCv(w, h, alpha) {
  var c = gsPool.filter(function (o) {
    return o.c.width === w && o.c.height === h && o.a === alpha;
  })[0];
  if (c) gsPool.splice(gsPool.indexOf(c), 1);
  else {
    c = { c: document.createElement("canvas"), a: alpha };
    c.c.width = w;
    c.c.height = h;
    c.q = c.c.getContext("2d", { alpha: alpha });
  }
  c.q.imageSmoothingEnabled = false;
  return c;
}
function gsFree(c) {
  if (!c) return;
  gsPool.push(c);
  if (gsPool.length > 2) gsPool.shift();
}
/* 구역에 들어왔을 때: 사냥터 네모 · 장식 그림 · 그늘 조각 목록 */
function gsNew(Z, id) {
  var G = {
      k: id,
      Z: Z,
      x: Z.o ? Z.o.x : Z.x,
      y: Z.o ? Z.o.y : Z.y,
      w: Z.w || (Z.o ? DF_W : NZ_W),
      h: Z.h || (Z.o ? DF_H : NZ_H),
      t0: performance.now(),
      tc: 0,
      rdy: false,
      on: false,
      A: null,
      B: null,
      v: null,
      job: null,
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
  if (Z.hub && (!IMG.hub_w.complete || !IMG.hub_w.naturalWidth)) return false;
  if (Z.k && TER_Z[Z.k] && TER_Z[Z.k].l && !terPat("ter_caus", 8, 256, 256)) return false;
  return G.im.every(function (i) {
    return !i || !imgOn(i) || i.complete || i.getContext;
  });
}
function gsHole(G) {
  if (G.Z.hub) return true;
  var D = G.Z.k && TER_Z[G.Z.k] && terData(G.Z);
  return !!(D && D.s);
}
/* 지금 해와 설정. 만들어 둔 것과 많이 다르면 다시 만듦 */
function gsNow() {
  return {
    k: SUN.k,
    q: SUN.q,
    a: OPT.sha && SUN.a > 0.01 ? SUN.a : 0,
    ed: OPT.edge,
    am: OPT.amb,
    n: trees.length + DEC.length,
  };
}
function gsOld(G) {
  var a = G.v,
    b = gsNow();
  return (
    !a ||
    (a.ed !== b.ed && (!b.ed || !G.q.length)) ||
    a.am !== b.am ||
    a.n !== b.n ||
    Math.abs(a.a - b.a) > 0.03 ||
    ((a.a || b.a) && (Math.abs(a.k - b.k) > 0.03 || Math.abs(a.q - b.q) > 0.02)) ||
    (a.wait && performance.now() > a.wait)
  );
}
/* 조각 하나: 바닥 → 그림자 → 그늘 */
function gsPiece(G, J) {
  var nx = Math.ceil(G.w / GS_W),
    px = (J.i % nx) * GS_W,
    py = Math.floor(J.i / nx) * GS_H,
    w = Math.min(GS_W, G.w - px),
    h = Math.min(GS_H, G.h - py),
    x = G.x + px,
    y = G.y + py,
    v = J.v,
    g0 = g;
  if (v.a) {
    gsT = sunCv(gsT, GS_W, GS_H);
    gsT.x = x;
    gsT.y = y;
    sunRect(gsT, v.k, v.q);
    if (gsT.wait && performance.now() - G.t0 < 20000)
      v.wait = performance.now() + 3000; /* 못 받은 그림이 있었음 → 나중에 한 번 더 */
  }
  terRaw = true;
  try {
    [J.A, J.B].forEach(function (c, i) {
      if (!c) return;
      g = c.q;
      g.save();
      g.setTransform(1, 0, 0, 1, -G.x, -G.y);
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      if (i) {
        g.clearRect(x, y, w, h);
        g.drawImage(imgOn(G.Z.img), px, py, w, h, x, y, w, h);
        if (!G.Z.hub) {
          g.globalCompositeOperation = "source-atop";
          terOver(G.Z, x, y, w, h);
          g.globalCompositeOperation = "source-over";
        }
      } else {
        g.fillStyle = "#0b0b10";
        g.fillRect(x, y, w, h);
        drawGround(x, y, w, h);
      }
      if (v.a) {
        g.globalAlpha = v.a;
        g.drawImage(gsT.c, x, y);
      }
      g.globalAlpha = EDGE_A;
      if (v.ed)
        G.e.forEach(function (im, k) {
          if (!im) return;
          var p = k.split(","),
            S = EDGE_N * EDGE_C,
            ex = p[0] * S + im.x,
            ey = p[1] * S + im.y;
          if (ex < x + w && ey < y + h && ex + im.c.width > x && ey + im.c.height > y)
            g.drawImage(im.c, ex, ey);
        });
      g.restore();
    });
  } finally {
    g = g0;
    terRaw = false;
  }
  return ++J.i >= nx * Math.ceil(G.h / GS_H);
}
/* 만드는 일을 한 장면에 GS_MS만큼 */
function gsWork(G) {
  var J = G.job,
    t = performance.now();
  if (!J) {
    if (!gsOld(G)) return;
    J = G.job = {
      i: 0,
      v: gsNow(),
      A: gsCv(G.w, G.h, false),
      B: gsHole(G) ? gsCv(G.w, G.h, true) : null,
    };
  }
  do {
    if (gsPiece(G, J)) {
      gsFree(G.A);
      gsFree(G.B);
      G.A = J.A;
      G.B = J.B;
      G.v = J.v;
      G.on = true;
      G.job = null;
      return;
    }
  } while (performance.now() - t < GS_MS);
}
/* 다른 구역으로 감 */
function gsDrop() {
  if (!GS) return;
  [GS.A, GS.B, GS.job && GS.job.A, GS.job && GS.job.B].forEach(gsFree);
  GS = null;
}
/* 못 지나가는 곳 그늘 조각 (edge.js edgeMake)을 한 장면에 2ms쯤씩 만듦. 다 만들면 true */
function gsEdge(G) {
  if (!OPT.edge || !G.q.length) return true;
  var t = performance.now(),
    n = G.q.length;
  if (t < G.et) return false;
  while (n-- && performance.now() - t < 2) {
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
    gsDrop();
    return false;
  }
  if (!G || G.k !== id) {
    gsDrop();
    G = GS = gsNew(Z, id);
  }
  if (!G.rdy) {
    if (!gsReady(G)) return false;
    G.rdy = true;
  }
  if (!gsEdge(G) && !G.on) return false;
  sunNow();
  gsWork(G);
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
  put(G.A.c, 0, 0, W, H);
  g.setTransform(T);
  if (G.B) {
    var R = Z.hub ? scnRuns(cx, cy, vw, vh) : terRuns(Z, cx, cy, vw, vh, !!TER_Z[Z.k].c);
    if (R.length) {
      if (Z.hub) scnWater(R);
      else terUnder(Z, cx, cy, vw, vh, R);
      g.setTransform(1, 0, 0, 1, 0, 0);
      R.forEach(function (r) {
        var X = Math.max(0, Math.round(r[0] * T.a + T.e)),
          Y = Math.max(0, Math.round(r[1] * T.d + T.f)),
          X1 = Math.min(W, Math.round((r[0] + r[2]) * T.a + T.e)),
          Y1 = Math.min(H, Math.round((r[1] + r[3]) * T.d + T.f));
        if (X1 > X && Y1 > Y) put(G.B.c, X, Y, X1 - X, Y1 - Y);
      });
      g.setTransform(T);
    }
  }
  return true;
}

/* ---------- 느린 기기는 저절로 가볍게 ---------- */
var LT = {
  n: 0 /* 단계 */,
  px: false /* 화면 도트 수를 줄였나 */,
  t: 0,
  s: 0,
  c: 0,
  f: 0 /* 늦은 장 수 */,
  k: 0,
  k1: 0,
  z: "",
  z0: 0,
  r: "" /* 지금 도화지 크기를 정한 단계 */,
};
var CV_BIG = 3.7e6 /* 2560 × 1440쯤. 이보다 큰 화면은 여기까지만 그려도 도트 그림이라 차이가 안 보임 */,
  CV_LOW = 1.4e6; /* 1580 × 890쯤 */
function liteN() {
  return OPT.gfx === "auto" ? LT.n : { high: 0, mid: 1, low: 2 }[OPT.gfx];
}
/* 도화지 도트 수 한도 (0 = 없음) */
function cvCap() {
  return OPT.gfx === "high" ? 0 : liteN() || (OPT.gfx === "auto" && LT.px) ? CV_LOW : CV_BIG;
}
/* 설정에서 화질을 바꿨을 때: 자동이면 처음부터 다시 잼 */
function liteReset() {
  LT.n = LT.s = LT.c = LT.f = LT.k = LT.k1 = 0;
  LT.px = false;
  LT.z0 = performance.now();
  liteSave();
}
/* 알아낸 단계를 이 기기에 하루 기억: 켤 때마다 처음 몇 초를 느리게 시작하지 않게 (화창한 낮 색을 끄는 2단계는 기억 안 함) */
function liteSave() {
  ls("legendrpg_lite", LT.n || LT.px ? JSON.stringify([Math.min(1, LT.n), LT.px, Date.now()]) : "");
}
(function () {
  try {
    var a = JSON.parse(ls("legendrpg_lite") || "0");
    if (!a || Date.now() - a[2] > 864e5) return;
    LT.n = a[0] ? 1 : 0;
    LT.px = !!a[1];
  } catch (e) {}
})();
/* 장마다 재고, 60장(1초쯤, 아주 느리면 1.5초)씩 봄. 구역에 막 들어왔을 때(그림 받는 중)는 안 셈.
   ① 세 번 이어서 넷 중 한 장이 늦으면(1초에 50장도 못 그림) 화면 도트 수부터 줄임 — 모습은 그대로
   ② 그래도 두 번 이어서 1초에 40장도 못 그리면 한 단계 가볍게 */
function liteTick() {
  var t = performance.now(),
    d = t - LT.t,
    r = liteN() + "/" + cvCap();
  LT.t = t;
  if (r !== LT.r) {
    if (LT.r) setTimeout(resize); /* 그리는 중에는 도화지 크기를 못 바꿈 */
    LT.r = r;
  }
  if (!started || LT.n > 1 || OPT.gfx !== "auto" || d > 250) return;
  var z = zoneOf(P.x, P.y).id;
  if (z !== LT.z) {
    LT.z = z;
    LT.z0 = t;
    LT.s = LT.c = LT.f = LT.k = LT.k1 = 0;
  }
  if (t - LT.z0 < 4000) return;
  LT.s += d;
  if (d > 24) LT.f++;
  if (++LT.c < 60 && LT.s < 1500) return;
  var a = LT.s / LT.c;
  LT.k = a > 25 ? LT.k + 1 : 0;
  LT.k1 = a > 19.5 && LT.f >= LT.c / 4 ? LT.k1 + 1 : 0;
  LT.s = LT.c = LT.f = 0;
  if (!LT.px && (PHONE ? cv.height > VIEW * 1.1 : cv.width * cv.height > CV_LOW * 1.1)) {
    if (LT.k1 < 3 && LT.k < 2) return;
    LT.px = true;
    LT.k = LT.k1 = 0;
    liteSave();
    return;
  }
  if (LT.k < 2) return;
  LT.k = 0;
  LT.n++;
  liteSave();
}
/* 브라우저의 그래픽 가속이 꺼져 있나 (꺼지면 사양이 좋아도 모든 그리기를 CPU가 해서 느림). 설정 창에서 알려 줌 */
var gpuC = null;
function gpuOff() {
  if (gpuC !== null) return gpuC;
  gpuC = false;
  try {
    var x = document.createElement("canvas").getContext("webgl"),
      e = x && x.getExtension("WEBGL_debug_renderer_info");
    gpuC =
      !x ||
      (!!e && /swiftshader|llvmpipe|software|basic render/i.test(x.getParameter(e.UNMASKED_RENDERER_WEBGL)));
    e = x && x.getExtension("WEBGL_lose_context");
    if (e) e.loseContext();
  } catch (_) {}
  return gpuC;
}
