"use strict";
/* ===== 엘리트 몬스터 · 산 고원 높이 표시 (유저 2026.12.21) =====
   "위로 올라갈수록 공간이 좁아져 잡기가 빡셈 → 위(고원)에는 엘리트 1~2마리만(일반 몹 X), 경험치 2배인데 1.5배 셈.
    높이 차이 없는 사냥터는 10마리 중 한 마리 꼴로" + "바닥 높이가 다른데 구별이 잘 안 됨"
   - 엘리트: 체력·공격력 ×ELITE_POW, 경험치 ×ELITE_XP, 글자 없이 색으로만(붉은 몸 + 발밑 붉은 기운, 유저 "텍스트로 표시하지 말고 색깔을 달리"), 조금 크게.
   - 높이 칸이 있는 산 사냥터(DF_HGT): 고원(높이 1·2)에는 엘리트만 ELITE_UP마리, 나머지는 바닥(높이 0).
     몬스터는 처음 자리의 높이를 벗어나지 않음(계단으로 내려오지 않게).
   - 다른 사냥터: 새로 생길 때 ELITE_CH(10%) 확률.
   - 멀티: 호스트가 정하고 몬스터 묶음의 el(엘리트 nid 목록)·처치 메시지 e로 알림(net.js). */
var ELITE_POW = 1.5,
  ELITE_XP = 2,
  ELITE_CH = 0.1,
  ELITE_UP = 2,
  ELITE_SC = 1.18; // 그림 크기

function eliteOK(type) {
  var t = MT[type];
  return !!(t && !t.boss && !t.nor && type !== "duelp" && !(typeof LDM !== "undefined" && LDM[type]));
}
function eliteSet(m, on) {
  if (!m || !!m.elite === !!on) return;
  var k = on ? ELITE_POW : 1 / ELITE_POW;
  m.elite = on ? 1 : 0;
  m.max = Math.round((m.max || mobHpOf(m.type)) * k);
  if (m.hp !== undefined) m.hp = Math.min(m.max, Math.round(m.hp * k));
  if (m.dmg) m.dmg = Math.round(m.dmg * k);
  m.xp = (m.xp || 0) * (on ? ELITE_XP : 1 / ELITE_XP);
  var t = MT[m.type] || {};
  if (t.th) m.th = on ? Math.round(t.th * ELITE_SC) : t.th;
}

/* ---------- 산 고원: 자리 고르기 ---------- */
function eliteHq(m) {
  return typeof dfZoneAt === "function" ? dfZoneAt(m.x, m.y) : null;
}
function eliteSpot(q, z, want, r) {
  for (var i = 0; i < 400; i++) {
    var x = rnd(Math.max(z.x, q.o.x) + 40, Math.min(z.x + z.w, q.o.x + DF_W) - 40),
      y = rnd(z.y + 40, z.y + z.h - 40),
      h = dfHgt(q, x, y);
    if ((want ? h === 1 || h === 2 : h === 0) && !mobBlocked(x, y, r + 4) && !inMex(x, y, r)) return [x, y];
  }
  return null;
}
function eliteUpCount(q, self) {
  var n = 0;
  for (var i = 0; i < mobs.length; i++) {
    var m = mobs[i];
    if (m !== self && !m.dead && m.eq === q && m.hz > 0) n++;
  }
  return n;
}
var eliteSpawn0 = spawn;
spawn = function (type) {
  var n0 = mobs.length;
  eliteSpawn0(type);
  for (var i = n0; i < mobs.length; i++) {
    var m = mobs[i];
    if (!eliteOK(m.type)) continue;
    var q = eliteHq(m);
    if (q && DF_HGT[q.k]) {
      /* 고원에 엘리트가 모자라면 이 몬스터를 고원 엘리트로, 아니면 바닥으로 */
      var up = eliteUpCount(q, m) < ELITE_UP,
        p = eliteSpot(q, m.z, up, m.r);
      if (!p && up) p = eliteSpot(q, m.z, false, m.r);
      if (p) {
        m.x = p[0];
        m.y = p[1];
      }
      m.eq = q;
      m.hz = dfHgt(q, m.x, m.y);
      if (m.hz === 3) m.hz = 0;
      if (m.hz > 0) eliteSet(m, true);
    } else if (Math.random() < ELITE_CH) eliteSet(m, true);
  }
};
/* 몬스터는 처음 높이를 벗어나지 않음 (호스트 화면에서 움직인 뒤 되돌림) */
var eliteUpd0 = update;
update = function (dt) {
  eliteUpd0(dt);
  for (var i = 0; i < mobs.length; i++) {
    var m = mobs[i];
    if (!m.eq || m.dead || (m.x === m.px && m.y === m.py)) continue;
    if (m.px !== undefined && dfHgt(m.eq, m.x, m.y) !== m.hz && !netMirror(m)) {
      m.x = m.px;
      m.y = m.py;
    }
    m.px = m.x;
    m.py = m.y;
  }
};

/* ---------- 받은 몬스터 묶음: 엘리트 표시 ---------- */
var eliteMob0 = NETH.mob;
NETH.mob = function (f, n, d) {
  eliteMob0(f, n, d);
  if (!d || !d.l) return;
  var el = {};
  (d.el || []).forEach(function (id) {
    el[id] = 1;
  });
  d.l.forEach(function (e) {
    var m = netById(e[0]);
    if (!m || MT[m.type].boss) return;
    var on = !!el[e[0]];
    if (!!m.elite !== on) {
      eliteSet(m, on);
      m.hp = Math.min(m.max, e[4]);
    }
  });
};

/* ---------- 그리기: 붉게 물든 몸(조금 크게) + 발밑 붉은 기운, 글자 없음 ---------- */
/* 몸만 물들이려고 몸 크기 도화지(ELS)에 그린 뒤 source-atop으로 색을 덮어 옮김
   (예전엔 화면 크기 캔버스라, 엘리트 한 마리마다 화면 전체를 한 번씩 베끼는 셈이었음) */
var ELS = {},
  ELX = null,
  ELG = null /* 발밑 붉은 기운 그림 (매번 그라데이션을 만들지 않게 한 번만) */,
  ELITE_TINT = "rgba(225,25,70,0.42)";
var eliteDraw0 = drawMob;
drawMob = function (m) {
  if (!m.elite) return eliteDraw0(m);
  var t = performance.now() / 1000,
    a = 0.3 + 0.14 * Math.sin(t * 4 + m.x * 0.01),
    rr = (m.r || 14) + 14;
  if (!ELG) {
    ELG = document.createElement("canvas");
    ELG.width = ELG.height = 128;
    var gx = ELG.getContext("2d"),
      gr = gx.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,40,80,1)");
    gr.addColorStop(1, "rgba(160,0,60,0)");
    gx.fillStyle = gr;
    gx.fillRect(0, 0, 128, 128);
  }
  var a1 = g.globalAlpha,
    c1 = g.globalCompositeOperation,
    s1 = g.imageSmoothingEnabled;
  g.globalAlpha = a1 * a;
  g.globalCompositeOperation = "lighter";
  g.imageSmoothingEnabled = true;
  g.drawImage(ELG, m.x - rr, m.y + 10 - rr * 0.45, rr * 2, rr * 0.9);
  g.globalAlpha = a1;
  g.globalCompositeOperation = c1;
  g.imageSmoothingEnabled = s1;
  var T = g.getTransform(),
    th = (m.th || 40) * 1.4 + 50,
    hw = Math.max(70, (m.r || 14) * 4),
    sx = Math.floor(T.a * (m.x - hw) + T.e),
    sy = Math.floor(T.d * (m.y - th) + T.f),
    sw = Math.ceil(T.a * hw * 2) + 2,
    sh = Math.ceil(T.d * (th + 50)) + 2;
  sx = Math.max(0, sx);
  sy = Math.max(0, sy);
  sw = Math.min(cv.width - sx, sw);
  sh = Math.min(cv.height - sy, sh);
  if (sw <= 0 || sh <= 0) return;
  /* 도화지는 몸 크기(64 단위)마다 하나: 큰 엘리트를 한 번 만난 뒤 작은 엘리트까지 큰 도화지를 통째로 지우고 베끼지 않게 */
  var ek = Math.ceil(sw / 64) + "x" + Math.ceil(sh / 64);
  ELX = ELS[ek];
  if (!ELX) {
    var ec = document.createElement("canvas");
    ec.width = Math.ceil(sw / 64) * 64;
    ec.height = Math.ceil(sh / 64) * 64;
    ELX = ELS[ek] = ec.getContext("2d");
  }
  ELX.setTransform(1, 0, 0, 1, 0, 0);
  ELX.clearRect(0, 0, ELX.canvas.width, ELX.canvas.height);
  ELX.setTransform(T.a, T.b, T.c, T.d, T.e - sx, T.f - sy);
  ELX.imageSmoothingEnabled = g.imageSmoothingEnabled;
  ELX.translate(m.x, m.y + 10);
  ELX.scale(ELITE_SC, ELITE_SC);
  ELX.translate(-m.x, -(m.y + 10));
  var g0 = g;
  g = ELX;
  sunEl = ELITE_SC; /* 그림자도 커진 몸만큼 (shade.js) */
  try {
    eliteDraw0(m);
  } finally {
    sunEl = 0;
    g = g0;
  }
  ELX.setTransform(1, 0, 0, 1, 0, 0);
  ELX.globalAlpha = 1;
  ELX.globalCompositeOperation = "source-atop";
  ELX.fillStyle = ELITE_TINT;
  ELX.fillRect(0, 0, sw, sh);
  ELX.globalCompositeOperation = "source-over";
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.drawImage(ELX.canvas, 0, 0, sw, sh, sx, sy, sw, sh);
  g.restore();
};

/* ---------- 산 고원 높이 표시 ---------- */
/* 높이 칸(8px)을 작은 캔버스에 칠해 두고 부드럽게 늘려 그림: 바닥은 살짝 어둡게, 고원은 밝게, 위 고원은 더 밝게,
   고원 가장자리(아래와 맞닿은 곳)는 금빛 테두리, 절벽 아래는 그림자 */
var DFH_OV = {};
function dfHgtOverlay(q) {
  if (DFH_OV[q.k]) return DFH_OV[q.k];
  var W = DF_MW,
    H = DF_MH,
    c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  var x2 = c.getContext("2d"),
    im = x2.createImageData(W, H),
    d = im.data,
    hs = new Uint8Array(W * H);
  for (var y = 0; y < H; y++)
    for (var x = 0; x < W; x++) hs[y * W + x] = dfHgt(q, q.o.x + x * 8 + 4, q.o.y + y * 8 + 4);
  function at(x, y) {
    return x < 0 || y < 0 || x >= W || y >= H ? -1 : hs[y * W + x];
  }
  for (y = 0; y < H; y++)
    for (x = 0; x < W; x++) {
      var h = hs[y * W + x],
        o = (y * W + x) * 4,
        rim = false,
        foot = false;
      if (h !== 3)
        for (var dy = -2; dy <= 2 && !(rim && foot); dy++)
          for (var dx = -2; dx <= 2; dx++) {
            var n = at(x + dx, y + dy);
            if (n < 0 || n === 3) continue;
            if (h > 0 && n < h && Math.abs(dx) + Math.abs(dy) <= 2) rim = true;
            if (n > h && dy < 0) foot = true; /* 바로 위쪽이 더 높음 = 절벽 아래 */
          }
      var r = 0,
        gg = 0,
        b = 0,
        al = 0;
      if (rim) {
        r = 255;
        gg = 226;
        b = 150;
        al = 120;
      } else if (h === 2) {
        r = 255;
        gg = 248;
        b = 225;
        al = 46;
      } else if (h === 1) {
        r = 255;
        gg = 248;
        b = 225;
        al = 24;
      } else if (h === 0) {
        r = 8;
        gg = 14;
        b = 30;
        al = foot ? 95 : 40;
      }
      d[o] = r;
      d[o + 1] = gg;
      d[o + 2] = b;
      d[o + 3] = al;
    }
  x2.putImageData(im, 0, 0);
  return (DFH_OV[q.k] = c);
}
/* 바닥 그림 + 높이 표시를 구역에 들어올 때 한 번 합쳐 두고(최근 두 곳) 그대로 붙임. 예전엔 매 프레임 화면 크기로
   부드럽게 늘려 그려서 산 사냥터 바닥 그리기의 3/4을 썼음. 256px 조각으로 나누면 조각마다 큰 그림을 다시 풀어서(35ms) 오히려 끊김 */
var eliteGround0 = drawGround,
  dfgBk = [];
drawGround = function (cx, cy, vw, vh) {
  var q = typeof DSPEC !== "undefined" && DSPEC.on ? null : dfZoneAt(P.x, P.y),
    im =
      q &&
      DF_HGT[q.k] &&
      !DF_DATA[q.k].u &&
      !DF_DATA[q.k].n &&
      imgOn(q.img); /* 새 지형(n)은 그림에 높이가 그려져 있음 */
  if (!im || !im.complete || !im.naturalWidth) return eliteGround0(cx, cy, vw, vh);
  g.fillStyle = DF_DIM[q.d].fill;
  g.fillRect(cx, cy, vw, vh);
  var x0 = Math.max(0, Math.floor(cx - q.o.x)),
    y0 = Math.max(0, Math.floor(cy - q.o.y)),
    w = Math.min(DF_W, Math.ceil(cx + vw - q.o.x) + 1) - x0,
    h = Math.min(DF_H, Math.ceil(cy + vh - q.o.y) + 1) - y0;
  if (w > 0 && h > 0) g.drawImage(dfgBake(q, im), x0, y0, w, h, q.o.x + x0, q.o.y + y0, w, h);
};
function dfgBake(q, im) {
  for (var i = 0; i < dfgBk.length; i++) if (dfgBk[i].k === q.k) return dfgBk[i].c;
  var b = dfgBk.length > 1 ? dfgBk.shift() : { c: document.createElement("canvas") };
  b.k = q.k;
  b.c.width = DF_W;
  b.c.height = DF_H;
  var t = b.c.getContext("2d");
  t.drawImage(im, 0, 0);
  t.imageSmoothingEnabled = true;
  t.drawImage(dfHgtOverlay(q), 0, 0, DF_W, DF_H);
  dfgBk.push(b);
  return b.c;
}
