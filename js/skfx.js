"use strict";
/* ===== 스킬 연출 도구 =====
   그림 한 장을 움직이기만 하던 스킬에 "솟기 → 일렁이기 → 부서지기"와 튀는 조각, 바닥 자국을 더한다. 피해 · 범위 · 쿨과는 상관없는 그림만.
   sxA(이름, x, y, {…}) 시트 재생 (js/skfx-data.js, 만드는 곳 tools/build-skfx.py)
       dl 기다렸다 시작(초) · sp 속도 · a 각도 · fx/fy 뒤집기 · hold [프레임, 초] 그 장면에서 멈춰 있기 · ly "l"이면 몬스터 밑 · al 진하기
   sxBits(종류, x, y, 수, {…}) 1칸 도트 조각. z = 땅에서 뜬 높이
       r 나오는 자리 넓이 · v 옆으로 튀는 빠르기 · up 위로 튀는 빠르기 · z 처음 높이 · a 쏠리는 방향 · t 사는 시간
   sxMark(종류, x, y, 반지름, 초) 바닥 자국 (scorch 그을음 · frost 서리)
   sxChunk(이름, x, y, 수, {…}) 그림에서 떼어 낸 조각(깃털 cfea · cgfe, 유리 cshd, 돌 cstn · crck)이 돌면서 날아감. 값은 sxBits와 같음
   sxHold(이름, x, y, 나온 뒤 초, 남은 초, {…}) 오래 있는 것: 솟는 장면 → 멈춤 → 끝날 때 사라지는 장면
   sxIm(그림, x, y, 폭, {in 나타난 정도 0~1, out 흩어진 정도 0~1, …}) 큰 바닥 그림 (시트로 만들면 너무 큰 것)
   sxTrail(p, 색, …) 날아가는 것 뒤에 남는 도트 꼬리
   직업마다의 연출은 js/skfx-job.js
   다른 사람 스킬도 같은 함수로 그린다. 느린 기기(liteN)는 조각을 줄임 */
var sxL = [],
  sxP = [],
  sxD = [],
  sxC = [],
  SX_MAX = 420;
Object.keys(SKFX_DATA).forEach(function (k) {
  IMG[k] = lzIm(SKFX_DATA[k].src);
});
/* 처음 쓸 때 그림이 늦게 뜨지 않게: 내 직업과 곁에 있는 사람 직업의 시트를 미리 하나씩 받음 */
var SX_JOB = {
    war: /^sx_(w|crck|cstn|crack)/,
    grd: /^sx_(g|cshd|crack|cstn)/,
    arc: /^sx_(a|cgfe)/,
    hea: /^sx_(h|cfea|crack|cstn)/,
    mag: /^sx_(f|spk|lance|shat|mush|boom|ring)/,
    ass: /^sx_s(?!pk|hat)/,
    nec: /^sx_(n|cstn|crack)/,
  },
  /* 바닥 자국도 미리 만들어 둠 [종류, 반지름] */
  SX_MK = {
    mag: [
      ["frost", 46],
      ["scorch", 88],
      ["scorch", 104],
      ["frost", 230],
    ],
    arc: [["scorch", 88]],
  },
  sxGot = {},
  sxQ = [],
  sxWT = 0;
function sxWarm(dt) {
  if (sxQ.length) {
    var q = sxQ.shift();
    if (q.length === 2) sxMarkIm(q[0], q[1]);
    else IMG[q];
  }
  if ((sxWT -= dt) > 0) return;
  sxWT = 1;
  var L = [P.job];
  for (var id in others) L.push(others[id].job);
  L.forEach(function (j) {
    if (!SX_JOB[j] || sxGot[j]) return;
    sxGot[j] = 1;
    if (j === "hea") evIm("ev_hea_circle"); /* 진화 전에도 씀 */
    Object.keys(SKFX_DATA).forEach(function (k) {
      if (SX_JOB[j].test(k)) sxQ.push(k);
    });
    if (SX_MK[j]) sxQ = sxQ.concat(SX_MK[j]);
  });
}
function sxReset() {
  sxL = [];
  sxP = [];
  sxD = [];
  sxC = [];
}
function sxLite() {
  return typeof liteN === "function" ? liteN() : 0;
}
function sxFar(x, y) {
  return Math.abs(x - CCX) > 900 || Math.abs(y - CCY) > 700;
}
function sxA(name, x, y, o) {
  var d = SKFX_DATA["sx_" + name];
  if (!d || sxFar(x, y)) return null;
  o = o || {};
  var e = {
    d: d,
    k: "sx_" + name,
    x: x,
    y: y,
    t: -(o.dl || 0),
    sp: o.sp || 1,
    a: o.a || 0,
    fx: !!o.fx,
    fy: !!o.fy,
    hf: o.hold ? o.hold[0] : -1,
    hs: o.hold ? o.hold[1] : 0,
    ly: o.ly || "d",
    al: o.al || 1,
    at: o.at || null /* 따라다닐 사람 {x, y} 또는 함수 */,
    ox: o.ox || 0,
    oy: o.oy || 0,
  };
  sxL.push(e);
  return e;
}
/* 지금 보일 프레임 (-1 = 아직 / 끝) */
function sxFrame(e) {
  if (e.t < 0) return -1;
  var t = e.t,
    h = e.hf / e.d.fps / e.sp;
  if (e.hf >= 0 && t > h) t = Math.max(h, t - e.hs);
  var f = Math.floor(t * e.d.fps * e.sp);
  return f < e.d.n ? f : -1;
}
function sxDone(e) {
  return e.t > e.d.n / e.d.fps / e.sp + e.hs;
}
/* 프레임 한 장 (도는 그림은 이것만 불러 씀) */
function sxDraw(k, f, x, y, a, fx, fy, al) {
  var d = SKFX_DATA[k],
    im = IMG[k];
  if (!im || !im.complete || !im.naturalWidth) return;
  g.save();
  if (al < 1) g.globalAlpha = al;
  g.translate(Math.round(x), Math.round(y));
  if (a) g.rotate(a);
  if (fx || fy) g.scale(fx ? -1 : 1, fy ? -1 : 1);
  g.drawImage(im, (f % d.cols) * d.w, Math.floor(f / d.cols) * d.h, d.w, d.h, -d.px, -d.py, d.w, d.h);
  g.restore();
}
function sxLoop(name, x, y, a, fy, al, ph) {
  var d = SKFX_DATA["sx_" + name];
  sxDraw(
    "sx_" + name,
    Math.floor((performance.now() / 1000) * d.fps + (ph || 0)) % d.n,
    x,
    y,
    a,
    false,
    fy,
    al || 1,
  );
}

/* ---------- 조각 ---------- */
/* c 색(처음 → 끝), g 떨어지는 힘, b 튀는 정도, t 사는 시간, s 크기, dr 공기에 느려짐 */
// prettier-ignore
var SX_BIT = {
  fire: { c: ["#fff3a6", "#ffd24a", "#ff8a2a", "#e0451c", "#8a1f17", "#4a2a2a"], g: 210, b: 0.2, t: [0.4, 0.9], s: [1, 3], dr: 1.6 },
  ember: { c: ["#ffe26b", "#ff9a2e", "#e0451c", "#7a2018"], g: -46, b: 0, t: [0.7, 1.5], s: [1, 2], dr: 1.8, w: 26 },
  smoke: { c: ["#6a5a62", "#574a52", "#463b43", "#3a3038"], g: -30, b: 0, t: [0.5, 1.1], s: [2, 5], dr: 2.4, w: 10 },
  ice: { c: ["#ffffff", "#dcfbff", "#a6ecff", "#62c8f4", "#3a8bd8"], g: 430, b: 0.36, t: [0.5, 1], s: [1, 3], dr: 0.5 },
  snow: { c: ["#ffffff", "#e8f8ff", "#bfe6ff"], g: 26, b: 0, t: [0.9, 1.8], s: [1, 2], dr: 1.6, w: 18 },
  dirt: { c: ["#a08a66", "#7d6849", "#5a4932", "#43361f"], g: 520, b: 0.3, t: [0.45, 0.9], s: [1, 3], dr: 0.6 },
  dust: { c: ["#93836a", "#7a6b55", "#635644", "#4f4537"], g: -16, b: 0, t: [0.45, 1], s: [2, 5], dr: 3, w: 8 },
  rage: { c: ["#ffd9b0", "#ff7a52", "#e8322c", "#a01822", "#4a1018"], g: -70, b: 0, t: [0.5, 1.1], s: [1, 3], dr: 1.6, w: 16 },
  blood: { c: ["#ffc2c8", "#ff4a62", "#c01838", "#6a0c26"], g: -40, b: 0, t: [0.5, 1.1], s: [1, 3], dr: 1.8, w: 16 },
  spark: { c: ["#ffffff", "#fff0b0", "#ffc04a", "#c46a1e"], g: 420, b: 0.4, t: [0.3, 0.7], s: [1, 2], dr: 0.8 },
  gold: { c: ["#fffce6", "#ffe998", "#f6c044", "#a8701c"], g: -26, b: 0, t: [0.6, 1.4], s: [1, 2], dr: 1.8, w: 14 },
  blue: { c: ["#ffffff", "#cfe4ff", "#74aeff", "#2f62d8"], g: 380, b: 0.36, t: [0.4, 0.9], s: [1, 3], dr: 0.8 },
  soul: { c: ["#ffffff", "#cfe6ff", "#86b8ff", "#4a6ae0", "#2a2f80"], g: -74, b: 0, t: [0.5, 1.2], s: [1, 3], dr: 1.6, w: 16 },
  wind: { c: ["#ffffff", "#d2f6ff", "#86dcff", "#3a9fe0"], g: 8, b: 0, t: [0.25, 0.6], s: [1, 2], dr: 2.6 },
  leaf: { c: ["#e8ff9e", "#93e650", "#3fa83a", "#1f6a34"], g: 70, b: 0, t: [0.6, 1.3], s: [1, 3], dr: 2, w: 34 },
  heal: { c: ["#f6ffe4", "#bcf890", "#63d060", "#2c8a48"], g: -54, b: 0, t: [0.6, 1.3], s: [1, 2], dr: 1.8, w: 12 },
  shade: { c: ["#dcbcff", "#9a5cf0", "#5c2aa8", "#2c1450", "#160a2a"], g: -20, b: 0, t: [0.4, 1], s: [1, 4], dr: 2.4, w: 12 },
  teal: { c: ["#effff8", "#8ff5d6", "#33c7a8", "#0f6a64"], g: -64, b: 0, t: [0.4, 1], s: [1, 3], dr: 1.6, w: 16 },
};
/* 조각 그림: g 떨어지는 힘 · b 튀는 정도 · dr 느려짐 · w 흔들림 · r 도는 빠르기 */
var SX_CHK = {
  cfea: { g: 36, b: 0, dr: 2, w: 34, r: 1.4, t: [1.3, 2.2] },
  cgfe: { g: 36, b: 0, dr: 2, w: 34, r: 1.4, t: [1.1, 1.9] },
  cshd: { g: 460, b: 0.34, dr: 0.4, w: 0, r: 9, t: [0.6, 1] },
  cstn: { g: 520, b: 0.34, dr: 0.4, w: 0, r: 8, t: [0.6, 1.1] },
  crck: { g: 500, b: 0.3, dr: 0.4, w: 0, r: 7, t: [0.6, 1.1] },
};
function sxR(a, b) {
  return a + Math.random() * (b - a);
}
function sxBits(kind, x, y, n, o) {
  var K = SX_BIT[kind],
    L = sxLite();
  if (L) n = Math.round(n * (L > 1 ? 0.25 : 0.55));
  if (sxFar(x, y)) return;
  o = o || {};
  for (var i = 0; i < n && sxP.length < SX_MAX; i++) {
    var a = o.a == null ? Math.random() * 6.283 : o.a + sxR(-0.5, 0.5) * (o.w || 1),
      q = Math.sqrt(Math.random()) * (o.r || 0),
      b = Math.random() * 6.283,
      v = (o.v || 0) * sxR(0.35, 1),
      t = sxR(K.t[0], K.t[1]) * (o.t || 1);
    sxP.push({
      K: K,
      x: x + Math.cos(b) * q,
      y: y + Math.sin(b) * q * 0.6,
      z: (o.z || 0) * sxR(0.6, 1.2),
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v * 0.6,
      vz: (o.up || 0) * sxR(0.4, 1),
      t: t,
      T: t,
      s: Math.round(sxR(K.s[0], K.s[1])),
      p: Math.random() * 6.283,
    });
  }
}

function sxChunk(name, x, y, n, o) {
  var K = SX_CHK[name],
    d = SKFX_DATA["sx_" + name],
    L = sxLite();
  if (L) n = Math.ceil(n * (L > 1 ? 0.3 : 0.6));
  if (sxFar(x, y)) return;
  o = o || {};
  for (var i = 0; i < n && sxC.length < 90; i++) {
    var a = Math.random() * 6.283,
      b = Math.random() * 6.283,
      q = Math.sqrt(Math.random()) * (o.r || 0),
      v = (o.v || 0) * sxR(0.35, 1),
      t = sxR(K.t[0], K.t[1]) * (o.t || 1);
    sxC.push({
      K: K,
      k: "sx_" + name,
      f: Math.floor(Math.random() * d.n),
      x: x + Math.cos(b) * q,
      y: y + Math.sin(b) * q * 0.6,
      z: (o.z || 0) * sxR(0.6, 1.2),
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v * 0.6,
      vz: (o.up || 0) * sxR(0.45, 1),
      a: Math.random() * 6.283,
      va: K.r * sxR(-1, 1),
      p: b,
      t: t,
      T: t,
    });
  }
}
/* 한 걸음: 조각 · 조각 그림 같이 */
function sxMove(p, K, dt) {
  var k = Math.max(0, 1 - K.dr * dt);
  p.t -= dt;
  p.vz -= K.g * dt;
  if (K.g < 0) p.vz = Math.min(p.vz, 60);
  else if (K.g < 60) p.vz = Math.max(p.vz, -46); /* 깃털 · 눈은 천천히 */
  p.vx *= k;
  p.vy *= k;
  p.x += (p.vx + (K.w ? Math.sin(p.t * 5 + p.p) * K.w : 0)) * dt;
  p.y += p.vy * dt;
  p.z += p.vz * dt;
  if (p.z < 0) {
    p.z = 0;
    p.vz = -p.vz * K.b;
    p.vx *= 0.5;
    p.vy *= 0.5;
    if (p.va) p.va *= 0.4;
  }
}
function sxAlive(p) {
  return p.t > 0;
}
/* 오래 있는 것: 앞 hf 프레임까지 나타나고 멈춰 있다가, 남은 시간이 뒤 프레임 길이보다 짧아지면 이어서 사라짐 */
function sxHold(name, x, y, age, left, o) {
  var d = SKFX_DATA["sx_" + name],
    hf = o.hf,
    f = Math.min(hf, Math.floor(age * d.fps * (o.sp || 1))),
    e = Math.floor(d.n - left * d.fps * (o.sp || 1));
  if (e > hf) f = Math.min(d.n - 1, e);
  sxDraw("sx_" + name, f, x, y, o.a || 0, o.fx, o.fy, o.al || 1);
}
/* 도트로 흩어지는 무늬 8단계 */
var sxPat = [],
  sxCv = null;
function sxPatAt(c, n) {
  if (!sxPat[n]) {
    var e = document.createElement("canvas"),
      q = e.getContext("2d");
    e.width = e.height = 64;
    for (var y = 0; y < 64; y++)
      for (var x = 0; x < 64; x++) {
        var b,
          w = 16;
        /* 뭉텅이 잡음 + 고운 잡음 (64로 이어 붙음) */
        b =
          sxNoise(Math.floor(x / w) + 9, Math.floor(y / w) + 5) * 0.3 +
          sxNoise(x >> 2, (y >> 2) + 40) * 0.35 +
          sxNoise(x + 7, y + 90) * 0.35;
        if (b < 0.16 + (n / 8) * 0.72) q.fillRect(x, y, 1, 1);
      }
    sxPat[n] = e;
  }
  return c.createPattern(sxPat[n], "repeat");
}
/* 큰 바닥 그림. o: h 높이(없으면 비율대로) · ay 세로 기준(0.5) · in 나타난 정도(가운데에서 번지며 도트가 모임) · out 흩어진 정도 · al */
function sxIm(im, x, y, w, o) {
  if (!im || !im.complete || !im.naturalWidth) return;
  o = o || {};
  var h = o.h || (w * im.naturalHeight) / im.naturalWidth,
    X = Math.round(x - w / 2),
    Y = Math.round(y - h * (o.ay == null ? 0.5 : o.ay)),
    src = im,
    k = o.in == null ? 1 : Math.max(0, Math.min(1, o.in)),
    out = Math.min(8, Math.floor(Math.max(o.out || 0, 1 - k) * 9));
  if (o.out >= 1 || k <= 0) return;
  if (out > 0) {
    if (!sxCv) sxCv = document.createElement("canvas");
    var W = Math.ceil(w),
      H = Math.ceil(h),
      c = sxCv.getContext("2d");
    if (sxCv.width < W) sxCv.width = W;
    if (sxCv.height < H) sxCv.height = H;
    c.globalCompositeOperation = "source-over";
    c.clearRect(0, 0, W, H);
    c.drawImage(im, 0, 0, W, H);
    c.globalCompositeOperation = "destination-out";
    c.fillStyle = sxPatAt(c, out);
    c.fillRect(0, 0, W, H);
    src = null;
  }
  g.save();
  if (o.al < 1) g.globalAlpha = o.al;
  if (k < 1) {
    g.beginPath();
    g.ellipse(x, y, w * (0.16 + 0.42 * k), h * (0.16 + 0.42 * k), 0, 0, 6.283);
    g.clip();
  }
  if (src) g.drawImage(src, X, Y, w, h);
  else g.drawImage(sxCv, 0, 0, Math.ceil(w), Math.ceil(h), X, Y, w, h);
  g.restore();
}
/* 도트 꼬리: 지나온 자리를 p.tr에 모아 점점 가늘게. c = 색(앞 → 뒤) */
function sxTrail(p, c, len, w) {
  var L = p.tr || (p.tr = []),
    l = L[L.length - 1];
  if (!l || Math.hypot(l[0] - p.x, l[1] - p.y) > 5) L.push([p.x, p.y]);
  if (L.length > len) L.shift();
  for (var i = 0; i < L.length - 1; i++) {
    var u = 1 - (i + 1) / L.length,
      s = Math.max(1, Math.round(w * (1 - u)));
    g.fillStyle = c[Math.min(c.length - 1, Math.floor(u * c.length))];
    var a = L[i],
      b = L[i + 1],
      n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
    for (var j = 0; j < n; j++)
      if (u < 0.55 || (i + j) % 2)
        g.fillRect(
          Math.round(a[0] + ((b[0] - a[0]) * j) / n - s / 2),
          Math.round(a[1] + ((b[1] - a[1]) * j) / n - s / 2),
          s,
          s,
        );
  }
}

/* ---------- 바닥 자국 (한 번 만들어 두고 씀) ---------- */
var sxMk = {};
function sxNoise(x, y) {
  var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
/* 얼룩 무늬: 모눈 값을 한 번만 뽑아 두고 사이를 이음 (칸마다 다시 뽑으면 큰 자국에서 0.1초 멈칫) */
function sxBlot(w, h, k) {
  var n = Math.ceil(w / k) + 2,
    m = new Float32Array(n * (Math.ceil(h / k) + 2));
  for (var i = 0; i < m.length; i++) m[i] = sxNoise(i % n, Math.floor(i / n));
  return function (x, y) {
    var a = Math.floor(x / k),
      b = Math.floor(y / k),
      u = x / k - a,
      v = y / k - b,
      o = b * n + a;
    return (m[o] * (1 - u) + m[o + 1] * u) * (1 - v) + (m[o + n] * (1 - u) + m[o + n + 1] * u) * v;
  };
}
function sxMarkIm(kind, r) {
  var id = kind + r;
  if (sxMk[id]) return sxMk[id];
  var c = document.createElement("canvas"),
    R = r,
    h = Math.round(r * 0.78) * 2,
    w = Math.round(r * 1.3) * 2 /* 울퉁불퉁한 가장자리가 잘리지 않게 넉넉히 */,
    q = c.getContext("2d"),
    ice = kind === "frost",
    D = q.createImageData(w, h),
    b14 = sxBlot(w, h, 14),
    b5 = sxBlot(w, h, 5),
    b17 = sxBlot(w, h, 17),
    b9 = sxBlot(w, h, 9),
    b6 = sxBlot(w, h, 6);
  c.width = w;
  c.height = h;
  for (var y = 0; y < h; y++)
    for (var x = 0; x < w; x++) {
      var d =
        Math.hypot(x - w / 2, (y - h / 2) / 0.6) / R + (b14(x, y) - 0.5) * 0.3 + (b5(x, y) - 0.5) * 0.14;
      if (d > 1) continue;
      var n = sxNoise(x + 3, y + 7),
        k;
      /* 가장자리는 점점이 */
      if (d > 0.66 && n > (1 - d) / 0.34) continue;
      if (ice)
        k =
          n > 0.988
            ? [255, 255, 255, 217]
            : Math.abs(b17(x, y) - 0.5) < 0.035
              ? [236, 250, 255, 128] /* 얼음에 간 금 */
              : b9(x, y) > 0.52
                ? [196, 232, 252, 92]
                : [164, 214, 244, 71];
      else
        k =
          d < 0.5 && n > 0.965 ? [216, 82, 30, 255] : b6(x, y) > 0.5 ? [20, 12, 14, 153] : [34, 20, 18, 107];
      D.data.set(k, (y * w + x) * 4);
    }
  q.putImageData(D, 0, 0);
  return (sxMk[id] = c);
}
function sxMark(kind, x, y, r, t) {
  if (sxFar(x, y)) return;
  /* 같은 자리에 겹쳐 쌓이지 않게 */
  sxD = sxD.filter(function (d) {
    return d.k !== kind || Math.hypot(d.x - x, d.y - y) > r * 0.35;
  });
  if (sxD.length > 24) sxD.shift();
  sxD.push({ k: kind, x: x, y: y, r: r, t: t, T: t });
}

/* ---------- 매 프레임 ---------- */
function sxTick(dt) {
  if (sxL.length) {
    sxL.forEach(function (e) {
      e.t += dt;
      if (!e.at) return;
      var w = typeof e.at === "function" ? e.at() : e.at;
      e.x = w.x + e.ox;
      e.y = w.y + e.oy;
    });
    sxL = sxL.filter(function (e) {
      return !sxDone(e);
    });
  }
  if (sxD.length)
    sxD = sxD.filter(function (d) {
      return (d.t -= dt) > 0;
    });
  sxP.forEach(function (p) {
    sxMove(p, p.K, dt);
  });
  if (sxP.length) sxP = sxP.filter(sxAlive);
  sxC.forEach(function (p) {
    p.a += p.va * dt;
    sxMove(p, p.K, dt);
  });
  if (sxC.length) sxC = sxC.filter(sxAlive);
}
function sxDrawLow() {
  sxD.forEach(function (d) {
    if (sxFar(d.x, d.y)) return;
    var c = sxMarkIm(d.k, d.r),
      q = 1 - d.t / d.T;
    g.save();
    g.globalAlpha = Math.min(1, d.t * 1.4) * Math.min(1, 0.3 + (q * d.T) / 0.12);
    g.drawImage(c, Math.round(d.x - c.width / 2), Math.round(d.y - c.height / 2));
    g.restore();
  });
  sxDrawL("l");
}
function sxDrawL(w) {
  var L = sxL.filter(function (e) {
    return e.ly === w && !sxFar(e.x, e.y);
  });
  if (L.length > 1)
    L.sort(function (a, b) {
      return a.y - b.y;
    });
  L.forEach(function (e) {
    var f = sxFrame(e);
    if (f >= 0) sxDraw(e.k, f, e.x, e.y, e.a, e.fx, e.fy, e.al);
  });
}
function sxDrawTop() {
  sxDrawL("d");
  sxC.forEach(function (p) {
    /* 사라지기 전에 깜빡이며 (반투명 대신) */
    if (p.t < 0.25 && Math.floor(p.t * 30) % 2) return;
    sxDraw(p.k, p.f, p.x, p.y - p.z, Math.round(p.a / 0.393) * 0.393, false, false, 1);
  });
  sxP.forEach(function (p) {
    var C = p.K.c,
      u = 1 - p.t / p.T;
    if (u > 0.8 && p.s > 1) p.s = p.s > 3 ? 3 : 1;
    g.fillStyle = C[Math.min(C.length - 1, Math.floor(u * C.length))];
    g.fillRect(Math.round(p.x - p.s / 2), Math.round(p.y - p.z - p.s / 2), p.s, p.s);
  });
}

/* ---------- 얼음 ---------- */
/* 땅에서 솟았다가 ho초 뒤 부서지는 얼음 한 무더기 */
var SX_SPK = ["spk1", "spk2", "spk3"];
function sxSpike(x, y, dl, ho, left) {
  var n = SX_SPK[Math.floor(Math.random() * 3)];
  /* 시트 앞 9프레임 = 솟기, 26프레임부터 번쩍하고 부서짐 */
  return sxA(n, x - (left ? -20 : 20), y, { dl: dl, sp: 1.7, hold: [12, ho], fx: left });
}
/* 얼어 있던 적이 풀리거나 쓰러질 때 (m = 그 적: 한 번에 두 번 깨지지 않게) */
function sxIceBreak(x, y, r, m) {
  var n = performance.now();
  if (m) {
    if (m.ibT > n) return;
    m.ibT = n + 300;
  }
  sxA("shat", x - 4, y + 12, { sp: 1.3, fx: Math.random() < 0.5 });
  sxBits("ice", x, y + 8, Math.min(18, 7 + r * 0.4), { r: r * 0.6, v: 90, up: 170, z: r });
}

/* ---------- 마법사 ---------- */
/* 기본 공격 구슬 */
function sxOrb(x, y, a) {
  sxLoop("fball", x, y, a, false, 1, x);
}
function sxOrbHit(x, y) {
  sxA("fhit", x, y + 8, { sp: 1.25 });
  sxBits("fire", x, y + 10, 9, { v: 130, up: 130, z: 10 });
  sxBits("smoke", x, y + 6, 3, { r: 12, v: 20, z: 14 });
}
/* 화염 폭발: 마법진으로 불씨가 모이고 → 불기둥이 솟고 불길이 바닥으로 퍼짐 → 연기 · 그을음 */
function sxBlastIn(c, dt) {
  if (sxFar(c.x, c.y)) return;
  for (var n = sxLite() ? 1 : 3; n--;) {
    var a = Math.random() * 6.283,
      r = sxR(50, 92);
    if (sxP.length < SX_MAX)
      sxP.push({
        K: SX_BIT.ember,
        x: c.x + Math.cos(a) * r,
        y: c.y + Math.sin(a) * r * 0.6,
        z: sxR(0, 26),
        vx: -Math.cos(a) * r * 6,
        vy: -Math.sin(a) * r * 3.6,
        vz: 0,
        t: 0.2,
        T: 0.42,
        s: 2,
        p: 0,
      });
  }
}
function sxBlast(c) {
  sxMark("scorch", c.x, c.y + 2, 88, 2.6);
  sxA("fring", c.x, c.y + 4, { sp: 1.15 });
  sxA("mush", c.x, c.y, { sp: 1.05 });
  sxBits("fire", c.x, c.y + 6, 34, { r: 16, v: 270, up: 250, z: 20 });
  sxBits("ember", c.x, c.y, 18, { r: 60, v: 40, up: 60, z: 90 });
  if (!c.rm) shk = Math.max(shk, 5);
}
/* 얼음 창: 창이 지나간 자리마다 얼음이 솟음 (맞는 굵기 55와 같은 넓이) */
function sxIceGo(p, x, y) {
  var c = Math.cos(p.a);
  sxBits("ice", x + c * 14, y, 10, { a: p.a, w: 1.4, v: 200, up: 120, z: 16 });
  sxBits("snow", x, y, 8, { r: 14, v: 60, z: 14 });
  p.sx = p.x;
  p.sy = p.y;
  p.sn = 0;
}
function sxIceStep(p) {
  if (p.sx === undefined) return;
  var c = Math.cos(p.a),
    s = Math.sin(p.a),
    lite = sxLite(),
    gap = lite ? 46 : 30,
    d = Math.hypot(p.x - p.sx, p.y - p.sy) - 26; /* 쓰는 사람을 가리지 않게 조금 앞에서부터 */
  while (d >= p.sn * gap) {
    var q = p.sn * gap + 26,
      x = p.sx + c * q,
      y = p.sy + s * q + 12;
    p.sn++;
    if (p.sn % 2) sxMark("frost", x, y, 46, 1.7);
    /* 창 양옆으로 번갈아 */
    for (var i = lite ? 1 : 2; i--;) {
      var o = (i ? 1 : -1) * sxR(8, 20) + (p.sn % 2 ? 1 : -1) * sxR(10, 28);
      sxSpike(x - s * o, y + c * o, i * 0.05, 0.34 + Math.random() * 0.14, c < 0);
    }
    sxBits("snow", x, y - 10, 2, { r: 22, v: 30, z: 16 });
  }
}
function sxIceEnd(p) {
  if (p.se) return;
  p.se = 1;
  sxIceBreak(p.x, p.y, 26);
}
function sxIceDraw(p) {
  var d = SKFX_DATA.sx_lance,
    im = IMG.sx_lance,
    f = Math.floor((performance.now() / 1000) * d.fps) % d.n,
    /* 갓 나왔을 때는 앞부분부터 (꼬리가 쓴 사람을 가리지 않게) */
    w = Math.min(d.px, p.sx === undefined ? d.px : Math.hypot(p.x - p.sx, p.y - p.sy) + 44);
  if (!im || !im.complete || !im.naturalWidth) return;
  g.save();
  g.translate(Math.round(p.x + Math.cos(p.a) * 40), Math.round(p.y + Math.sin(p.a) * 40));
  g.rotate(p.a);
  if (Math.cos(p.a) < 0) g.scale(1, -1);
  g.drawImage(
    im,
    (f % d.cols) * d.w + d.px - w,
    Math.floor(f / d.cols) * d.h,
    d.w - d.px + w,
    d.h,
    -w,
    -d.py,
    d.w - d.px + w,
    d.h,
  );
  g.restore();
}
/* 불사조 */
function sxBirdFly(p, dt) {
  p.eb = (p.eb || 0) - dt;
  if (p.eb > 0) return;
  p.eb = 0.03;
  sxBits("ember", p.x - Math.cos(p.a) * 30, p.y + 10 - Math.sin(p.a) * 30, 2, { r: 16, v: 30, z: 18 });
  sxBits("fire", p.x - Math.cos(p.a) * 40, p.y + 12 - Math.sin(p.a) * 40, 1, { r: 10, v: 40, z: 16 });
}
function sxBirdHit(p, r) {
  sxMark("scorch", p.x, p.y + 12, 104, 3);
  sxA("fring2", p.x, p.y + 12, { sp: 1.15 });
  sxA("boom", p.x, p.y + 26, { sp: 1.05 });
  sxBits("fire", p.x, p.y + 14, 40, { r: 24, v: 320, up: 260, z: 20 });
  sxBits("ember", p.x, p.y, 20, { r: 80, v: 40, up: 60, z: 60 });
}
/* 절대 영도: 얼음 고리가 조각조각 솟고, 바깥 끝(r)까지 얼음 물결이 번짐 */
function sxZero(x, y, r, t) {
  sxMark("frost", x, y + 6, r, t + 0.4);
  sxA("ring", x, y + 4, { hold: [9, 0.3] });
  var n = sxLite() ? 10 : 20;
  for (var i = 0; i < n; i++) {
    var a = ((i + Math.random() * 0.6) / n) * 6.283,
      q = r * sxR(0.86, 0.98);
    sxSpike(
      x + Math.cos(a) * q,
      y + 8 + Math.sin(a) * q * 0.6,
      0.16 + Math.random() * 0.1,
      0.5 + Math.random() * 0.3,
      Math.cos(a) < 0,
    );
  }
  sxBits("ice", x, y, 26, { r: 30, v: 330, up: 200, z: 10 });
  sxBits("snow", x, y, 46, { r: r, v: 10, z: 90, t: 1.6 });
}

/* ---------- 끼우기 ---------- */
(function () {
  var up = update,
    ex = drawExtras,
    sf = drawSfx,
    as = applySave;
  update = function (dt) {
    up(dt);
    sxTick(Math.min(dt, 0.1));
    sxWarm(dt);
  };
  drawExtras = function () {
    ex.apply(this, arguments);
    sxDrawLow();
  };
  drawSfx = function () {
    sf.apply(this, arguments);
    sxDrawTop();
  };
  applySave = function (sv) {
    sxReset();
    return as.apply(this, arguments);
  };
})();
