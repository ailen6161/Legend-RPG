"use strict";
/* ===== 직업마다의 스킬 연출 (그림만 — 피해 · 범위 · 쿨은 각 직업 파일) =====
   도구는 js/skfx.js(sxA · sxBits · sxChunk · sxHold · sxIm · sxTrail), 시트는 tools/build-skfx.py.
   at = 따라다닐 사람(내 것이면 P). 다른 사람 스킬(rm)도 같은 함수로 그린다. 마법사 것은 skfx.js 안에 있음 */
function sxAt(rm) {
  return rm ? null : P;
}
/* 돌 · 흙이 튀는 땅 충격 (r = 넓이) */
function sxGround(x, y, r, big) {
  sxA(big ? "crack2" : "crack", x, y + 6, { ly: "l", hold: [4, big ? 0.7 : 0.45] });
  sxChunk("cstn", x, y + 6, big ? 16 : 8, { r: r * 0.3, v: r * 1.3, up: big ? 330 : 230, z: 6 });
  sxBits("dirt", x, y + 6, big ? 40 : 18, { r: r * 0.4, v: r * 1.5, up: big ? 280 : 190, z: 4 });
  sxBits("dust", x, y + 8, big ? 30 : 14, { r: r * 0.35, v: r * 1.9, up: 24, z: 4 });
}
/* 몸 둘레를 도는 그림: 뒤쪽은 몸 밑에, 앞쪽(아래 절반)은 몸 위에 */
function sxFront(fn, x, y, w) {
  g.save();
  g.beginPath();
  g.rect(x - w, y, w * 2, w);
  g.clip();
  fn();
  g.restore();
}

/* ---------- 검사 ---------- */
/* 회오리 베기: 칼날 둘이 마주 보고 한 바퀴 */
function sxWarQ(x, y, rm) {
  var at = sxAt(rm);
  sxA("wspin", x, y - 6, { at: at, oy: -6 });
  sxA("wspin", x, y - 6, { at: at, oy: -6, fx: 1, fy: 1, dl: 0.05 });
  sxA("wspin", x, y - 6, { at: at, oy: -6, dl: 0.24, sp: 1.15 });
  sxBits("wind", x, y, 26, { r: 78, v: 160, up: 60, z: 14 });
  sxBits("dust", x, y + 10, 14, { r: 50, v: 130, up: 20, z: 2 });
}
/* 광분화 · 무아지경 시작 */
function sxWarE(x, y, rm, ev) {
  var at = sxAt(rm);
  sxA("wgo", x, y - 4, { at: at, oy: -4 });
  sxA("wgo", x, y - 4, { at: at, oy: -4, fx: 1, fy: 1, dl: 0.1 });
  if (ev) sxA("wspark", x, y - 8, { at: at, oy: -8, sp: 1.1 });
  sxGround(x, y, 60);
  sxBits("rage", x, y + 8, ev ? 46 : 30, { r: 34, v: 90, up: 120, z: 10 });
}
/* 광분화가 도는 동안: 붉은 기운이 몸을 감고 불티가 오름 */
function sxRageLow(x, y, al, ev) {
  if (ev) sxLoop("waura", x, y + 18, 0, false, al);
  else sxLoop("wrage", x, y + 4, 0, false, al);
}
function sxRageTop(x, y, al, ev) {
  sxFront(
    function () {
      sxRageLow(x, y, al, ev);
    },
    x,
    y + (ev ? 6 : 10),
    70,
  );
}
/* 대지 붕괴: 칼을 꽂으면 기운이 모이고 → 땅이 갈라지며 돌이 솟음 */
/* 땅에서 솟는 것 한 바퀴: r 거리 · n 개수 · a0 시작 각도 · dl 기다림 · sp 빠르기. 뒤쪽(위)은 몸 밑에, 앞쪽은 몸 위에 */
function sxRing(L, x, y, r, n, a0, dl, sp) {
  var S = [];
  for (var i = 0; i < n; i++) {
    var a = a0 + (i / n) * 6.283 + sxR(-0.09, 0.09),
      d = r * sxR(0.94, 1.05);
    S.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6]);
  }
  S.sort(function (p, q) {
    return p[1] - q[1];
  });
  S.forEach(function (p) {
    /* 바로 앞(아래)에 솟으면 캐릭터를 가려서 낮은 것만 */
    var front = p[1] > y + 8 && Math.abs(p[0] - x) < 40;
    sxA(front ? L[0] : L[Math.floor(Math.random() * L.length)], p[0], p[1] + 8, {
      dl: dl + sxR(0, 0.03),
      sp: sp,
      fx: Math.random() < 0.5,
      ly: p[1] < y + 6 ? "l" : "d",
    });
  });
}
/* 대지 붕괴: 뛰어오를 때 발밑이 들썩 → 내려찍으면 땅이 갈라지고 돌기둥이 안에서 밖으로 차례로 솟음 */
function sxWarR0(x, y) {
  sxBits("dust", x, y + 14, 16, { r: 14, v: 150, up: 18, z: 2 });
  sxBits("dirt", x, y + 12, 8, { r: 16, v: 70, up: 150, z: 2 });
}
function sxWarR(x, y, rm) {
  var L = sxLite();
  sxA("wfis", x, y + 10, { ly: "l", hold: [9, 0.35] });
  sxA("wshk", x, y + 10, { ly: "l" });
  sxRing(["wsa"], x, y + 8, 82, 5, -1.57, 0.03, 1.35);
  sxRing(["wsa", "wsb"], x, y + 8, 164, L > 1 ? 6 : 9, -1.22, 0.16, 1.1);
  sxChunk("cstn", x, y + 8, 12, { r: 60, v: 240, up: 340, z: 6 });
  sxBits("spark", x, y + 8, 26, { r: 20, v: 420, up: 220, z: 6 });
  sxBits("dust", x, y + 12, 26, { r: 40, v: 420, up: 26, z: 4 });
  if (!rm) shk = Math.max(shk, 11);
}
/* 둘레에서 가운데로 모여드는 조각 */
function sxIn(kind, x, y, n, r, t) {
  if (sxFar(x, y)) return;
  var L = sxLite();
  if (L) n = Math.round(n / (L + 1));
  for (var i = 0; i < n && sxP.length < SX_MAX; i++) {
    var a = Math.random() * 6.283,
      q = r * sxR(0.5, 1),
      T = t * sxR(0.7, 1.1);
    sxP.push({
      K: SX_IN[kind] || (SX_IN[kind] = { c: SX_BIT[kind].c.slice(0, 4), g: 0, b: 0, dr: 0 }),
      x: x + Math.cos(a) * q,
      y: y + Math.sin(a) * q * 0.6,
      z: sxR(0, 24),
      vx: (-Math.cos(a) * q * 0.9) / T,
      vy: (-Math.sin(a) * q * 0.54) / T,
      vz: 0,
      t: T,
      T: T * 1.3,
      s: 2,
      p: 0,
    });
  }
}
var SX_IN = {};
/* 검성: 크게 두 번 베기 (n = 0 · 1) */
function sxSlash2(p, n) {
  var w = evWho(p),
    f = function () {
      return evWho(p);
    };
  sxA("wring", w.x, w.y - 4, { at: f, oy: -4, fy: n, sp: 1.1 });
  sxA("wring", w.x, w.y - 4, { at: f, oy: -4, fx: 1, fy: !n, sp: 1.1, dl: 0.04 });
  sxBits("rage", w.x, w.y, 20, { r: 90, v: 170, up: 70, z: 12 });
  sxBits("dust", w.x, w.y + 10, 8, { r: 60, v: 150, up: 18 });
}
function sxWave(p) {
  sxLoop(p.sm ? "wwave2" : "wwave", p.x, p.y, p.a, false, 1, p.x);
  if (!p.sm && Math.random() < 0.25) sxBits("rage", p.x, p.y + 8, 1, { r: 14, z: 8 });
}
/* 천검 낙하 */
/* 칼이 떨어질 자리: 칼 그림자가 또렷해지고, 둘레의 돌과 먼지가 들썩임 */
function sxSwordLow(p, q) {
  g.save();
  g.globalAlpha = 0.35 + 0.65 * q;
  footSha(p.x, p.y + 6, 10 + 30 * q);
  g.restore();
  var n = sxLite() ? 1 : 3;
  sxIn("rage", p.x, p.y + 4, n, 40 + 80 * q, 0.34);
  while (n--) {
    if (Math.random() > 0.3 + 0.6 * q) continue;
    var a = sxR(0, 6.283),
      r = EV.war.r.r * sxR(0.15, 0.85),
      x = p.x + Math.cos(a) * r,
      y = p.y + Math.sin(a) * r * 0.6;
    sxBits("dirt", x, y, 2, { r: 5, v: 16, up: 90 + 190 * q, z: 2 });
    if (Math.random() < 0.35) sxChunk("cstn", x, y, 1, { r: 4, v: 14, up: 100 + 160 * q, z: 2 });
  }
}
function sxSword(p, q) {
  var h = (1 - q * q) * 420,
    y = p.y + 14 - h;
  for (var i = 3; i; i--)
    evImg("war_sword", p.x, y - i * 34 * Math.min(1, h / 60), 112, Math.min(1, q * 3) * (0.42 - i * 0.1), 1);
  evImg("war_sword", p.x, y, 112, Math.min(1, q * 3), 1);
  if (Math.random() < 0.6) sxBits("rage", p.x, p.y, 1, { r: 26, z: h + 100 });
}
function sxSwordHit(p) {
  sxA("wfis", p.x, p.y + 4, { ly: "l", hold: [9, 0.6] });
  sxA("wshk", p.x, p.y + 4, { ly: "l" });
  sxA("wspark", p.x, p.y - 20, { sp: 1.5 });
  sxRing(["wbld"], p.x, p.y + 4, 186, sxLite() > 1 ? 7 : 11, -1.57, 0.12, 1);
  sxChunk("cstn", p.x, p.y, 20, { r: 60, v: 270, up: 380, z: 8 });
  sxChunk("crck", p.x, p.y, 10, { r: 60, v: 230, up: 330, z: 8 });
  sxBits("dirt", p.x, p.y + 6, 40, { r: 60, v: 330, up: 280, z: 6 });
  sxBits("dust", p.x, p.y + 8, 36, { r: 50, v: 430, up: 30, z: 4 });
}

/* ---------- 수호기사 ---------- */
function sxGrdBash(x, y, a) {
  var c = Math.cos(a),
    s = Math.sin(a);
  sxA("gbash", x + c * 40, y - 8 + s * 40, { a: a, fy: c < -0.01, sp: 1.1 });
  sxBits("spark", x + c * 56, y + 2 + s * 56, 6, { a: a, w: 1.6, v: 190, up: 120, z: 10 });
}
function sxGrdUp(x, y, rm) {
  sxA("gup", x, y + 20, { at: sxAt(rm), oy: 20 });
  sxIn("blue", x, y + 6, 22, 90, 0.28);
  sxBits("dust", x, y + 10, 10, { r: 20, v: 120, up: 16 });
}
function sxGrdBar(x, y, full, left) {
  sxLoop(full ? "gbar2" : "gbar", x, y + 18, 0, false, 0.5 * Math.min(1, left * 4));
  if (full && Math.random() < 0.2) sxBits("gold", x, y + 6, 1, { r: 30, z: 20 });
}
/* v = 모은 힘 0~1 */
function sxGrdBoom(x, y, v) {
  sxGround(x, y, 100 + 40 * v);
  sxA("gboom", x, y + 4, { sp: 1.05 });
  sxChunk("cshd", x, y, 10 + Math.round(12 * v), { r: 16, v: 330, up: 280, z: 16 });
  sxBits("spark", x, y, 26, { r: 20, v: 330, up: 230, z: 16 });
  sxBits("gold", x, y, 16 + 20 * v, { r: 110, v: 30, up: 60, z: 10 });
}
/* 도발: 둘레에서 안으로 조여듦 */
function sxGrdTaunt(x, y) {
  sxA("gring", x, y + 10, { ly: "l", sp: 1.1 });
  sxIn("blue", x, y + 8, 46, 190, 0.4);
  sxGround(x, y, 70);
}
/* 수호의 성역 */
function sxGrdSky(x, y) {
  sxA("gpil", x, y + 26, { sp: 1.2 });
  sxBits("gold", x, y + 10, 40, { r: 190, v: 20, up: 40, z: 6 });
  sxBits("dust", x, y + 12, 16, { r: 40, v: 260, up: 20 });
}
function sxGrdZone(s, t) {
  if (!s.t0) s.t0 = performance.now();
  var e = (performance.now() - s.t0) / 1000;
  sxIm(IMG.grd_seal, s.x, s.y + 10, GRD_R.r * 2, {
    h: GRD_R.r * 2 * GRD_Y,
    in: e / 0.45,
    out: 1 - t / 0.5,
    al: 0.56,
  });
  if (Math.random() < 0.18) sxBits("gold", s.x, s.y + 10, 1, { r: GRD_R.r * 0.95, z: 2 });
}

/* ---------- 궁수 ---------- */
function sxArrow(a) {
  var an = Math.atan2(a.vy, a.vx);
  g.save();
  g.globalAlpha = 0.45;
  g.strokeStyle = a.pn ? "#b8f08a" : "#f3e6c4";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(a.x - Math.cos(an) * 16, a.y - Math.sin(an) * 16);
  g.lineTo(a.x - Math.cos(an) * (a.pn ? 46 : 34), a.y - Math.sin(an) * (a.pn ? 46 : 34));
  g.stroke();
  g.restore();
  sxLoop("arw", a.x, a.y, an, false, 1, a.x);
  if (a.pn && Math.random() < 0.09) sxBits("leaf", a.x, a.y + 10, 1, { r: 4, z: 10 });
}
function sxArcQ(x, y, a) {
  sxA("afan", x + Math.cos(a) * 14, y - 4 + Math.sin(a) * 14, { a: a, sp: 1.1 });
  sxBits("leaf", x + Math.cos(a) * 20, y + Math.sin(a) * 20, 22, { a: a, w: 1.5, v: 330, up: 60, z: 12 });
  sxBits("wind", x + Math.cos(a) * 16, y + Math.sin(a) * 16, 14, { a: a, w: 1.3, v: 420, z: 10 });
}
/* 관통 화살: 둘레에 바람이 감김 */
function sxArcE(x, y, a) {
  sxBits("wind", x + Math.cos(a) * 14, y + Math.sin(a) * 14, 26, {
    a: a + 3.14,
    w: 1.8,
    v: 260,
    up: 60,
    z: 12,
  });
  sxBits("ice", x + Math.cos(a) * 14, y + Math.sin(a) * 14, 8, { a: a, w: 1.2, v: 260, up: 120, z: 12 });
  sxBits("dust", x, y + 10, 8, { a: a + 3.14, w: 1.4, v: 170, up: 16 });
}
function sxArcBig(p) {
  sxLoop("abig", p.x, p.y, p.a, Math.cos(p.a) < 0, 1);
  /* 나선으로 감기는 바람 */
  var n = performance.now() / 60;
  if (!sxLite() || Math.random() < 0.4)
    for (var i = 0; i < 2; i++) {
      var o = Math.sin(n + i * 3.14) * 18;
      sxBits(
        "wind",
        p.x - Math.cos(p.a) * 26 - Math.sin(p.a) * o,
        p.y + 8 - Math.sin(p.a) * 26 + Math.cos(p.a) * o,
        1,
        { r: 2, z: 8 },
      );
    }
  if (p.hs && p.hs.length > (p.sh || 0)) {
    p.sh = p.hs.length;
    sxPierce(p, "ice");
  }
}
function sxPierce(p, kind) {
  sxBits(kind, p.x, p.y + 10, 9, { a: p.a, w: 1.5, v: 280, up: 130, z: 12 });
  sxBits("wind", p.x, p.y + 10, 8, { v: 200, up: 80, z: 12 });
}
function sxArcR(x, y, rm) {
  sxA("aring", x, y + 20, { at: sxAt(rm), oy: 20, sp: 0.85, ly: "l" });
  sxBits("leaf", x, y + 8, 46, { r: 80, v: 150, up: 170, z: 8, t: 1.3 });
}
function sxArcWave(x, y) {
  sxBits("wind", x, y, 26, { r: 30, v: 520, z: 12 });
  sxBits("leaf", x, y, 14, { r: 30, v: 360, up: 60, z: 12 });
  sxBits("dust", x, y + 10, 8, { r: 20, v: 240, up: 14 });
}
/* 신궁 */
function sxSeek(p) {
  sxTrail(p, ["#eaffb0", "#8fe05a", "#3c9a4a", "#1f5a3a"], 9, 4);
  sxLoop("aseek", p.x, p.y, p.a, Math.cos(p.a) < 0, 1, p.x);
}
function sxSunGo(x, y, a) {
  sxBits("gold", x, y + 8, 26, { a: a + 3.14, w: 1.8, v: 240, up: 50, z: 14 });
  sxBits("spark", x, y + 8, 14, { a: a, w: 1.3, v: 300, up: 130, z: 14 });
}
function sxSun(p) {
  sxLoop("asun", p.x, p.y, p.a, Math.cos(p.a) < 0, 1);
  sxBits("ember", p.x - Math.cos(p.a) * 34, p.y + 10 - Math.sin(p.a) * 34, 1, { r: 14, z: 12 });
  if (Math.random() < 0.5)
    sxBits("gold", p.x - Math.cos(p.a) * 40, p.y + 10 - Math.sin(p.a) * 40, 1, { r: 14, z: 12 });
}
function sxSunHit(x, y) {
  sxMark("scorch", x, y + 6, 88, 2.4);
  sxA("aburst", x, y - 10, {});
  sxChunk("cgfe", x, y, 10, { r: 40, v: 170, up: 130, z: 40 });
  sxBits("fire", x, y + 4, 24, { r: 20, v: 300, up: 240, z: 16 });
  sxBits("gold", x, y, 26, { r: 90, v: 40, up: 60, z: 10 });
}
function sxFallHit(x, y) {
  sxA("astick", x, y + 10, {});
  sxBits("spark", x, y + 8, 4, { v: 130, up: 140, z: 4 });
}

/* ---------- 힐러 ---------- */
/* 기본 공격: 빛 물결이 땅을 따라 퍼짐 */
function sxHeaJ(x, y) {
  sxA("hwav", x, y + 10, { ly: "l" });
  sxBits("heal", x, y + 10, 8, { r: 64, v: 20, up: 40, z: 4 });
}
function sxHeaQ(x, y, rm, ev) {
  sxA("hwav2", x, y + 10, { ly: "l" });
  if (!ev) sxA("hdome", x, y + 18, { ly: "l", at: sxAt(rm), oy: 18 });
  sxBits("heal", x, y + 10, 40, { r: 170, v: 20, up: 60, z: 4 });
}
/* 치유 물결에 맞은 적: 붉은 빛 */
function sxHeaBad(x, y, r) {
  sxA("hred", x, y + 12, {});
  sxBits("blood", x, y + 8, 9, { r: r, v: 80, up: 110, z: 10 });
}
function sxHeaOne(x, y) {
  sxBits("heal", x, y + 10, 12, { r: 18, v: 20, up: 70, z: 6 });
}
/* 빛의 창 */
function sxHeaSpear(p) {
  var q = 1 - Math.max(0, p.t) / p.T,
    y = p.y + 12 - (1 - q * q) * 320;
  for (var i = 2; i; i--) sxLoop("hspear", p.x, y - i * 30 * (1 - q), 0, false, 0.4 - i * 0.12);
  sxLoop("hspear", p.x, y, 0, false, 1);
  if (Math.random() < 0.7) sxBits("gold", p.x, p.y, 1, { r: 10, z: p.y - y + 60 });
}
function sxHeaSpearLow(p) {
  var q = 1 - Math.max(0, p.t) / p.T;
  sxIm(evIm("ev_hea_circle"), p.x, p.y, 160, { in: q * 1.7, al: 0.75 });
}
function sxHeaSpearHit(x, y) {
  sxA("himp", x, y + 8, {});
  sxGround(x, y, 50);
  sxBits("gold", x, y, 26, { r: 60, v: 50, up: 90, z: 6 });
  sxBits("spark", x, y + 4, 22, { r: 10, v: 290, up: 240, z: 10 });
}
/* 축복의 날개 · 부활의 날개 */
function sxFeathers(x, y, n, r) {
  sxChunk("cfea", x, y, n, { r: r, v: 26, z: 130 });
}
function sxHeaR(x, y) {
  sxA("hwgo", x, y - 30, { sp: 0.95 });
  sxFeathers(x, y, 16, 170);
  sxBits("gold", x, y + 10, 50, { r: 220, v: 20, up: 60, z: 4 });
}
function sxSong(x, y) {
  sxA("hangel", x, y + 6, { sp: 0.95 });
  sxFeathers(x, y, 14, 130);
  sxBits("gold", x, y + 10, 34, { r: 150, v: 16, up: 60, z: 4 });
}
function sxSpear2(p) {
  var h = (p.t / 0.3) * 300;
  for (var i = 2; i; i--) sxLoop("hsp2", p.x, p.y + 12 - h - i * 30 * (p.t / 0.3), 0, false, 0.4 - i * 0.12);
  sxLoop("hsp2", p.x, p.y + 12 - h, 0, false, 1);
}
function sxSpear2Hit(p) {
  sxA("hhit", p.x, p.y + 14, { sp: 1.05 });
  if (p.last) {
    sxA("hpil", p.x, p.y + 16, {});
    sxFeathers(p.x, p.y, 8, 60);
    sxGround(p.x, p.y, 70);
  }
  sxBits("spark", p.x, p.y + 4, 14, { v: 260, up: 220, z: 8 });
  sxBits("gold", p.x, p.y, 10, { r: 50, v: 30, up: 80, z: 6 });
}
function sxWings(x, y) {
  sxA("hpil", x, y + 22, { sp: 0.7 });
  sxA("hwings", x, y - 34, { sp: 0.85 });
  sxFeathers(x, y, 26, 210);
  sxBits("gold", x, y + 10, 60, { r: 240, v: 20, up: 70, z: 4 });
}
/* 큰 빛 마법진: 가운데에서 번지며 도트가 모여 그려졌다가 도트로 흩어짐 (q = 0~1) */
function sxCircle(im, x, y, w, q, al, h) {
  sxIm(im, x, y, w, { h: h, in: q / 0.2, out: (q - 0.6) / 0.4, al: al || 0.8 });
}

/* ---------- 암살자 ---------- */
function sxAssQ(x, y, ev) {
  sxA(ev ? "sesmk" : "scloud", x, y + 6, { sp: ev ? 1.2 : 1.05 });
  sxBits("shade", x, y + 6, 24, { r: 14, v: 230, up: 60, z: 10 });
}
function sxKnifeTail(a) {
  /* 잔상은 core가 그린 단검 뒤에 */
  sxTrail(a, ["#cda6ff", "#7f49d8", "#3a1c70"], 6, 3);
}
function sxDash(x, y, a) {
  sxA("sdash", x, y, { a: a, fy: Math.cos(a) < 0 });
  sxBits("shade", x, y + 10, 18, { r: 70, v: 40, up: 30, z: 10 });
}
/* 그림자 연격 한 번 */
function sxAscCut(A, m, c, nx, ny) {
  sxBits("shade", nx, ny + 8, 6, { r: 8, v: 60, up: 30, z: 6 });
  sxBits("shade", c.x, c.y + 8, 8, { a: Math.atan2(c.y - ny, c.x - nx), w: 1.4, v: 240, up: 90, z: 10 });
  if (A.n === 1) sxA("scross", c.x, c.y, { sp: 1.1 });
}
function sxAscGo(x, y) {
  sxA("scloud", x, y + 6, { sp: 1.3 });
}
function sxAssR(x, y, ev) {
  sxA(ev ? "sesmk" : "ssmk", x, y + 14, { sp: 1.25 });
  if (ev) sxA("sesmk", x, y + 6, { fx: 1, dl: 0.1, sp: 1.2 });
  sxA("scloud", x - 44, y + 12, { dl: 0.1, sp: 0.9 });
  sxA("scloud", x + 46, y + 10, { dl: 0.16, sp: 0.9, fx: 1 });
  sxBits("shade", x, y + 8, 40, { r: 40, v: 150, up: 60, z: 10 });
}
function sxHidStep(x, y, dt) {
  if (Math.random() < dt * 9) sxBits("shade", x, y + 12, 1, { r: 12, v: 16, z: 2 });
}
function sxKnife(p, spin) {
  if (p.ph !== 1) sxTrail(p, ["#dcc0ff", "#8f55e6", "#42207c", "#1e0f3c"], 8, 4);
  else p.tr = null;
  if (p.ph === 1) evImg("ass_knife", p.x, p.y, 58, 1, 0.5, spin);
  else sxLoop("sknife", p.x, p.y, spin, Math.cos(spin) < 0, 1, p.i);
}
function sxCloneCut(p, m, y) {
  sxA("scut", m.x, y, { fx: p.f < 0, sp: 1.15 });
  sxBits("shade", m.x, y + 8, 5, { a: p.f > 0 ? 0 : 3.14, w: 1.3, v: 200, up: 80, z: 10 });
}
function sxEvAsc(A, m, y) {
  if (A.n % 3) sxA("scut", m.x, y, { fx: A.n % 2, a: A.n % 2 ? 0.3 : -0.2, sp: 1.15 });
  else sxA("scross", m.x, y, { sp: 1.05 });
}
function sxNightHit(m, y) {
  sxA("sburst", m.x, y, {});
  sxBits("shade", m.x, y + 10, 26, { r: 14, v: 260, up: 170, z: 14 });
}

/* ---------- 네크로맨서 ---------- */
/* 해골이 땅에서 기어 나옴: 나온 지 T초까지 몸이 땅 밑에서 올라옴. k = 키 */
var SX_EM = 0.5;
function sxEmerge(s, h, fn) {
  if (!s.b0) s.b0 = performance.now();
  var e = (performance.now() - s.b0) / 1000 / SX_EM;
  if (e >= 1) return fn();
  var d = (1 - e * (2 - e)) * h;
  g.save();
  g.beginPath();
  g.rect(s.x - h * 1.4, s.y - h * 2, h * 2.8, h * 2 + 13);
  g.clip();
  g.translate(0, Math.round(d));
  try {
    fn();
  } finally {
    g.restore();
  }
}
function sxNecUp(x, y, i) {
  sxA("npil", x, y + 16, { ly: "l", sp: 1.05, dl: (i || 0) * 0.04 });
  sxBits("dirt", x, y + 12, 9, { r: 12, v: 80, up: 170, z: 2 });
  sxBits("shade", x, y + 10, 6, { r: 16, v: 30, up: 60, z: 4 });
}
function sxNecGiant(x, y) {
  sxGround(x, y + 6, 80);
  sxA("ngiant", x, y + 24, {});
  sxBits("shade", x, y + 10, 26, { r: 40, v: 110, up: 160, z: 6 });
}
function sxNecBuff(x, y, big) {
  sxBits("soul", x, y + 10, big ? 30 : 13, { r: big ? 34 : 14, v: 30, up: 110, z: 4 });
}
function sxNecSlam(x, y) {
  sxGround(x, y, 110);
  sxA("nslam", x, y + 26, {});
  sxChunk("cstn", x, y, 10, { r: 40, v: 230, up: 300, z: 6 });
  sxBits("shade", x, y + 6, 30, { r: 60, v: 220, up: 140, z: 6 });
}
function sxNecBlood(x, y, big) {
  sxA("nblood", x, y + (big ? 22 : 16), { sp: big ? 1 : 1.3 });
  sxBits("blood", x, y + 8, big ? 30 : 8, { r: big ? 50 : 16, v: 60, up: 120, z: 6 });
}
function sxNecBone(x, y, sp) {
  sxA("nbone", x, y + 24, { sp: sp || 1 });
  sxChunk("cstn", x, y, 8, { r: 20, v: 210, up: 260, z: 10 });
  sxBits("shade", x, y + 6, 18, { r: 30, v: 190, up: 130, z: 8 });
}
function sxFlame(x, y, a) {
  var l = Math.cos(a) < 0;
  sxA("nflame", x, y, { a: a, fy: l });
  sxBits("teal", x + Math.cos(a) * 20, y + 10 + Math.sin(a) * 20, 26, {
    a: a,
    w: 0.6,
    v: 560,
    z: 12,
    up: 20,
  });
}
function sxSea(p) {
  /* 솟을 때 · 꺼질 때는 밑에서부터 높이로 */
  var k = Math.min(1, (p.T - p.t) * 5, p.t * 3);
  g.save();
  g.beginPath();
  g.rect(p.x - 90, p.y + 30 - 100 * k, 180, 100 * k + 4);
  g.clip();
  sxLoop("nsea", p.x, p.y + 26, 0, false, 0.92, p.T);
  g.restore();
  if (Math.random() < 0.3) sxBits("teal", p.x, p.y + 10, 1, { r: 56, z: 8 });
}
