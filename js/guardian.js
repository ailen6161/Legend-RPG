"use strict";
/* ===== 수호기사 (유저 2026.12.22, 그림 assets-src/char-grd-src.webp · fx-grd-src.webp) =====
   안 죽는 탱커. 적을 몰아 놓고 한꺼번에 터뜨림. 무기는 검사 무기를 같이 씀(core wJob).
   - J 방패 치기: 앞쪽 적 여럿 (core attack, CLS.grd). 밀어내지 않음. 때릴 때 몸이 앞으로 나감(drawPlayer 감싸기).
   - Q·E는 2026.12.23에 자리를 바꿈 (유저 "초반에 e스킬이 더 유용할 듯"). 이름 GRD_E = 막기(지금 Q), GRD_Q = 도발(지금 E)은 그대로.
   - E 도발(grdTaunt): 둘레 적을 앞으로 끌어당기며 피해 + GRD_Q.t초 동안 나만 노림 + 받는 피해 ×GRD_Q.vu(grdVuln). 보스도(P.gt → net.js bossRun).
   - Q 방패 막기(P.gb): GRD_E.t초 동안 받는 피해 ×GRD_E.dr, 끝나면 막은 만큼(P.gbA) 둘레 폭발.
   - R 수호의 성역(P.gs): 그 자리에 GRD_R.t초. 안의 나·파티원 받는 피해 ×GRD_R.dr, 안의 적은 계속 피해.
   - 멀티: pos 묶음 gd = [상태 비트(1 막기 · 2 가득 · 4 보스 도발 · 8 성역), 성역 x, y]. 파티원은 자기 화면에서 성역 안인지 보고 줄임.
     다른 사람이 호스트인 몬스터의 도발·끌기는 hit 묶음 st.tu = [초, x, y]. 그림은 netFx "G"(0 도발 · 1 폭발 · 2 치기) */
var GRD_DR = 0.7 /* 패시브: 받는 피해 (검사 0.8) */,
  GRD_Q = {
    r: 190,
    dm: 8,
    t: 8,
    vu: 1.25,
    front: 44,
    sp: 620,
  } /* 반경 · 피해 · 도발 초 · 걸린 적이 받는 피해 · 모이는 앞 거리 · 끌려오는 속도 */,
  GRD_CD1 = 8 /* Q 쿨 (다른 직업 5초) */,
  GRD_E = { t: 3, dr: 0.3, r: 170, dm: 5, max: 10, full: 0.5 } /* 최대 체력의 full만큼 막으면 max배 */,
  GRD_R = { t: 10, r: 230, dr: 0.7, gap: 0.5, dm: 2 },
  GRD_Y = 0.55; /* 바닥 타원 세로 비율 (inEll과 같게) */

JOBS.grd = {
  n: "수호기사",
  s: "방패 막기",
  d:
    GRD_E.t +
    "초 동안 받는 피해 -" +
    Math.round((1 - GRD_E.dr) * 100) +
    "%, 끝나면 둘레 폭발(×" +
    GRD_E.dm +
    ", 많이 막을수록 ×" +
    GRD_E.max +
    "까지)",
  ic: "grd_ic_e",
  p: "🛡 가장 튼튼한 탱커 · 받는 피해 -30% · 경험치 1.3배 (패시브) · 기본 공격은 앞쪽 여러 적을 밀어내지 않고 때려요 · 검사 무기를 같이 써요 · 대신 한 마리에게 주는 피해가 낮아요",
};
CLS.grd = { dm: 0.85, cd: 0.62, R: 84, n: 6, cone: 0.1 };
J2_INFO.grd = [
  "도발",
  "둘레 적을 앞으로 끌어당기며 " +
    GRD_Q.dm +
    "배 피해 · " +
    GRD_Q.t +
    "초 동안 나만 노리고, 받는 피해 +" +
    Math.round((GRD_Q.vu - 1) * 100) +
    "% (보스도, 파티원이 때려도)",
];
J3_INFO.grd = [
  "수호의 성역",
  GRD_R.t +
    "초 동안 성역을 펼침: 안의 나와 파티원 받는 피해 -" +
    Math.round((1 - GRD_R.dr) * 100) +
    "%, 안의 적은 " +
    GRD_R.gap +
    "초마다 피해(×" +
    GRD_R.dm +
    ")",
];
J3_JOBS.push("grd");
(function () {
  var A = {
    j2_ic_grd: "img/grd_ic_q.webp",
    j3_ic_grd: "img/grd_ic_r.webp",
    ch_grd_front3: "img/ch_grd_front3.png?v=b6b9b503",
    ch_grd_back3: "img/ch_grd_back3.png?v=378acbdb",
  };
  CH_FR.forEach(function (k) {
    A["ch_grd_" + k] = "img/ch_grd_" + k + ".png?v=4";
  });
  ["ic_e", "bash", "ring", "mad", "bar", "bar2", "boom", "shard", "seal", "dome", "pillar"].forEach(
    function (k) {
      A["grd_" + k] = "img/grd_" + k + ".webp";
    },
  );
  Object.keys(A).forEach(function (k) {
    SPR[k] = A[k];
    IMG[k] = new Image();
    IMG[k].src = A[k];
  });
})();

/* ---------- 판정 ---------- */
/* 바닥 타원(반경 r) 안의 몬스터. 큰 보스는 BHB 몸 타원 */
function grdIn(m, x, y, r) {
  if (BHB[m.type]) return bHit(m, x, y - 8, r - 30);
  var rr = r + m.r * 0.6;
  return inEll(m.x, m.y + 12, x, y + 10, rr, rr * GRD_Y);
}
function grdTargets(x, y, r) {
  return mobs.filter(function (m) {
    /* lootCanHit은 안내 글을 띄우므로 범위 안인 것만 마지막에 물어봄 */
    return !m.dead && !m.hide && !aimOff(m) && grdIn(m, x, y, r) && (m.pvp || lootCanHit(m));
  });
}
function grdHitAll(L, mul) {
  var d = Math.round(baseDmg() * mul),
    cr = critTake();
  L.forEach(function (m) {
    if (m.dead) return;
    pfxCrit = cr;
    hitMob(m, d, 0);
  });
  pfxCrit = false;
  mobs = mobs.filter(function (m) {
    return !m.dead;
  });
}

/* ---------- E 도발 ---------- */
/* 도발에 걸린 적은 누가 때려도 더 아픔. 때리는 화면이 곱함: 다른 사람 화면은 netFx "G" 0을 받을 때 같은 자리의 적에 표시 */
function grdVuln(x, y) {
  var t = performance.now() + GRD_Q.t * 1000;
  mobs.forEach(function (m) {
    if (!m.dead && !m.pvp && !m.hide && grdIn(m, x, y, GRD_Q.r)) m.vuT = t;
  });
}
(function () {
  var h0 = hitMob;
  hitMob = function (m, dmg, kb) {
    return h0(m, m.vuT > performance.now() && !m.pvp ? Math.round(dmg * GRD_Q.vu) : dmg, kb);
  };
})();
/* id가 m을 sec초 도발. (x, y)로 끌어당김. 몬스터를 움직이는 화면(호스트)에서 부르면 실제로 움직임 */
function grdProvoke(m, id, sec, x, y) {
  m.tauT = performance.now() + sec * 1000;
  m.tauId = id;
  m.prov = Math.max(m.prov || 0, sec);
  if (netIsHost(m)) m.pull = { x: x, y: y, t: 0.4 };
}
function grdTaunt() {
  var L = grdTargets(P.x, P.y, GRD_Q.r),
    fl = Math.hypot(P.face.x, P.face.y) || 1,
    tx = P.x + (P.face.x / fl) * GRD_Q.front,
    ty = P.y + (P.face.y / fl) * GRD_Q.front;
  netFx(["G", P.x, P.y, 0, 0]);
  grdFxPlay(0, P.x, P.y, 0);
  fx.push({ x: P.x, y: P.y - 44, t: 1, s: "도발!", c: "#8fc4ff", big: 1 });
  grdHitAll(L, GRD_Q.dm);
  grdVuln(P.x, P.y);
  L.forEach(function (m) {
    if (m.dead || m.pvp) return;
    if (MT[m.type].boss) {
      P.gt = GRD_Q.t; /* 보스를 움직이는 화면이 pos의 비트 4를 보고 나를 노림 */
      m.tauT = performance.now() + GRD_Q.t * 1000;
      m.tauId = MY_ID;
      return;
    }
    grdProvoke(m, MY_ID, GRD_Q.t, tx, ty);
    var q = m.nid && netQ.h[m.nid];
    if (q) {
      q.st = q.st || {};
      q.st.tu = [GRD_Q.t, Math.round(tx), Math.round(ty)];
    }
  });
}
/* 끌려오는 중 (호스트): 벽은 못 지나감 */
function grdPullStep(dt) {
  mobs.forEach(function (m) {
    var p = m.pull;
    if (!p) return;
    p.t -= dt;
    var dx = p.x - m.x,
      dy = p.y - m.y,
      d = Math.hypot(dx, dy),
      z = m.z;
    if (p.t <= 0 || d < m.r + 8 || m.dead || !z) {
      m.pull = null;
      return;
    }
    var k = Math.min(d, GRD_Q.sp * dt) / d,
      nx = m.x + dx * k,
      ny = m.y + dy * k;
    if (nx > z.x && nx < z.x + z.w && !mobBlocked(nx, m.y, m.r)) m.x = nx;
    if (ny > z.y && ny < z.y + z.h && !mobBlocked(m.x, ny, m.r)) m.y = ny;
  });
}
/* 보스를 도발 중인 사람 (net.js bossRun). cand = 방 안에 있는 사람들 */
function grdBossTaunt(cand, cur) {
  var now = performance.now(),
    best = null;
  for (var id in cand) {
    var on = id === MY_ID ? P.gt > 0 : others[id] && others[id].gtT > now;
    if (on && (!best || id === cur)) best = id;
  }
  return best;
}

/* ---------- 받는 피해 (core hurt) ---------- */
function grdInZone(s) {
  return !!s && inEll(P.x, P.y + 12, s.x, s.y + 10, GRD_R.r, GRD_R.r * GRD_Y);
}
/* 내가 성역 안인가: 내 성역 또는 파티원의 성역 */
function grdSafeZone() {
  if (P.gs && grdInZone(P.gs)) return true;
  var now = performance.now();
  for (var id in others) {
    var o = others[id];
    if (o.gs && !o.dead && now - o.last < 4000 && inMyParty(id) && grdInZone(o.gs)) return true;
  }
  return false;
}
function grdDr() {
  return (P.job === "grd" ? GRD_DR : 1) * (P.gb > 0 ? GRD_E.dr : 1) * (grdSafeZone() ? GRD_R.dr : 1);
}
/* 실제로 받은 피해 n → 막기 중이면 막아 낸 양을 모음 */
function grdTook(n) {
  if (P.gb > 0) P.gbA = (P.gbA || 0) + n / GRD_E.dr - n;
}
function grdCharge() {
  return Math.min(1, (P.gbA || 0) / (P.max * GRD_E.full));
}

/* ---------- 스킬 시작 ---------- */
/* Q 방패 막기 (core skill) */
function grdBlock(x, y) {
  P.gb = GRD_E.t;
  P.gbA = 0;
  fx.push({ x: x, y: y - 44, t: 1.1, s: "방패 막기!", c: "#8fc4ff", big: 1 });
  rings.push({ x: x, y: y + 8, r: 70, t: 0.35, T: 0.35, c: "120,190,255" });
}
(function () {
  var c2 = j2Cast,
    c3 = j3Cast;
  j2Cast = function (job, x, y, a, rm) {
    if (job !== "grd") return c2(job, x, y, a, rm);
    if (!rm) grdTaunt(); /* 다른 사람 그림은 netFx "G" 0 */
  };
  j3Cast = function (job, x, y, a, rm, o) {
    if (job !== "grd") return c3(job, x, y, a, rm, o);
    grdFx.push({ k: "pillar", x: x, y: y, t: 1, T: 1 });
    rings.push({ x: x, y: y + 10, r: GRD_R.r, t: 0.6, T: 0.6, c: "255,220,120" });
    if (rm) return;
    j3Shout(job, x, y);
    P.gs = { x: x, y: y, t: GRD_R.t, k: 0.25, a: 0 };
  };
})();
function grdBoom() {
  var c = grdCharge();
  P.gb = 0;
  P.gbA = 0;
  if (P.safe) return;
  netFx(["G", P.x, P.y, c, 1]);
  grdFxPlay(1, P.x, P.y, c);
  shk = Math.max(shk, 3 + 4 * c);
  grdHitAll(grdTargets(P.x, P.y, GRD_E.r), GRD_E.dm + (GRD_E.max - GRD_E.dm) * c);
}
function grdTick(dt) {
  if (P.job !== "grd" || P.dead) {
    P.gb = P.gbA = P.gt = 0;
    P.gs = null;
    return;
  }
  if (P.gt > 0) P.gt -= dt;
  if (P.gb > 0) {
    P.gb -= dt;
    if (P.gb <= 0) grdBoom();
  }
  var s = P.gs;
  if (!s) return;
  s.t -= dt;
  s.k -= dt;
  if (s.t <= 0 || Math.hypot(P.x - s.x, P.y - s.y) > 900) {
    P.gs = null; /* 끝났거나 다른 곳으로 이동 */
    return;
  }
  if (s.k <= 0) {
    s.k += GRD_R.gap;
    grdHitAll(grdTargets(s.x, s.y, GRD_R.r), GRD_R.dm);
  }
}
(function () {
  var u0 = update;
  update = function (dt) {
    u0(dt);
    var d = Math.min(dt, 0.1);
    grdTick(d);
    grdPullStep(d);
    grdFx = grdFx.filter(function (f) {
      f.t -= d;
      return f.t > 0;
    });
  };
})();

/* ---------- 멀티 ---------- */
function grdNet() {
  if (P.job !== "grd" || !(P.gb > 0 || P.gt > 0 || P.gs)) return 0;
  var b = (P.gb > 0 ? 1 : 0) | (grdCharge() >= 1 ? 2 : 0) | (P.gt > 0 ? 4 : 0) | (P.gs ? 8 : 0);
  return P.gs ? [b, Math.round(P.gs.x), Math.round(P.gs.y)] : [b];
}
(function () {
  var p0 = NETH.pos,
    h0 = NETH.hit;
  NETH.pos = function (f, n, d) {
    p0(f, n, d);
    var o = others[f];
    if (!o) return;
    var g = Array.isArray(d.gd) ? d.gd : [0],
      b = g[0] | 0;
    o.gb = b & 3;
    o.gtT = b & 4 ? performance.now() + 2500 : 0;
    if (b & 8 && isFinite(g[1]) && isFinite(g[2])) {
      if (!o.gs || o.gs.x !== +g[1] || o.gs.y !== +g[2]) o.gs = { x: +g[1], y: +g[2], a: 0 };
    } else o.gs = null;
  };
  NETH.hit = function (f, n, d) {
    h0(f, n, d);
    var tu = d.st && d.st.tu,
      m = Array.isArray(tu) && netById(d.n);
    if (!m || m.dead || MT[m.type].boss || !netIsHost(m)) return;
    var x = +tu[1],
      y = +tu[2];
    if (Math.hypot(x - m.x, y - m.y) > 420) return; /* NaN이면 아래에서 멈춤 */
    if (isFinite(x) && isFinite(y)) grdProvoke(m, f, Math.max(0, Math.min(GRD_Q.t, +tu[0] || 0)), x, y);
  };
})();

/* ---------- 그림 ---------- */
var grdFx = [];
/* k 0 도발 · 1 막기 폭발(v = 모은 정도) · 2 방패 치기(v = 각도) */
function grdFxPlay(k, x, y, v) {
  if (k === 0) {
    grdFx.push({ k: "ring", x: x, y: y, t: 0.7, T: 0.7 });
    rings.push({ x: x, y: y + 10, r: GRD_Q.r, t: 0.35, T: 0.35, c: "120,180,255" });
  } else if (k === 1) {
    grdFx.push({ k: "boom", x: x, y: y, t: 0.55, T: 0.55, v: v });
    grdFx.push({ k: "shard", x: x, y: y, t: 0.7, T: 0.7, v: v });
    rings.push({ x: x, y: y + 10, r: GRD_E.r, t: 0.4, T: 0.4, c: "255,210,110" });
  } else {
    if (x !== P.x || y !== P.y) atkArc("grd", x, y, v); /* 다른 사람 (나는 core attack) */
    grdFx.push({ k: "bash", x: x, y: y, t: 0.26, T: 0.26, a: v });
  }
}
function grdImg(k, x, y, w, al, ay, add) {
  var im = IMG["grd_" + k];
  if (!im || !im.width || al <= 0) return;
  var h = (w * im.height) / im.width;
  g.save();
  g.globalAlpha = Math.min(1, al);
  if (add) g.globalCompositeOperation = "lighter";
  g.drawImage(im, Math.round(x - w / 2), Math.round(y - h * ay), Math.round(w), Math.round(h));
  g.restore();
}
function grdZones(fn) {
  if (P.gs) fn(P.gs, P.gs.t);
  var now = performance.now();
  for (var id in others) {
    var o = others[id];
    if (o.gs && now - o.last < 4000 && Math.abs(o.gs.x - CCX) < 900 && Math.abs(o.gs.y - CCY) < 700)
      fn(o.gs, 9);
  }
}
/* 바닥 (몸 아래) */
function grdDrawLow() {
  grdZones(function (s, t) {
    s.a = Math.min(1, (s.a || 0) + 0.05);
    var al = s.a * Math.min(1, t);
    var im = IMG.grd_seal;
    if (!im.width) return;
    /* 그림을 판정 타원에 꼭 맞춤 */
    g.save();
    g.globalAlpha = al * (0.5 + 0.08 * Math.sin(performance.now() / 260));
    g.drawImage(im, s.x - GRD_R.r, s.y + 10 - GRD_R.r * GRD_Y, GRD_R.r * 2, GRD_R.r * 2 * GRD_Y);
    g.restore();
  });
  grdFx.forEach(function (f) {
    if (f.k !== "ring") return;
    var p = 1 - f.t / f.T;
    grdImg("ring", f.x, f.y + 10, GRD_Q.r * 2 * (1.05 - 0.55 * p), 1.5 * (1 - p), 0.55); /* 안으로 모임 */
  });
}
function grdBar(x, y, full, left) {
  var pu = Math.sin(performance.now() / 90);
  grdImg(full ? "bar2" : "bar", x, y + 18, (full ? 104 : 90) + pu * 2, 0.4 * Math.min(1, left * 4), 1);
}
/* 몸 위 */
function grdDrawHigh() {
  var now = performance.now();
  grdZones(function (s, t) {
    grdImg("dome", s.x, s.y + 10 + GRD_R.r * GRD_Y * 0.75, GRD_R.r * 2.1, 0.2 * s.a * Math.min(1, t), 1);
  });
  if (P.job === "grd" && P.gb > 0 && !P.dead) grdBar(P.x, P.y, grdCharge() >= 1, P.gb);
  for (var id in others) {
    var o = others[id];
    if (o.gb && !o.dead && now - o.last < 2000) grdBar(o.dx, o.dy, o.gb & 2, 1);
  }
  mobs.forEach(function (m) {
    if (!(m.tauT > now || m.vuT > now) || m.dead || m.hide) return;
    if (Math.abs(m.x - CCX) > 700 || Math.abs(m.y - CCY) > 520) return;
    grdImg("mad", m.x + mobBR(m) * 0.6, mobCY(m) - mobBR(m) * 0.8, 15 + Math.sin(now / 110) * 1.5, 1, 0.5);
  });
  grdFx.forEach(function (f) {
    var p = 1 - f.t / f.T;
    if (f.k === "pillar") grdImg("pillar", f.x, f.y + 26, 190, 1.6 * (1 - p), 1);
    else if (f.k === "boom")
      grdImg("boom", f.x, f.y + 4, (230 + 90 * f.v) * (0.55 + 0.5 * p), 1.7 * (1 - p), 0.56);
    else if (f.k === "shard") grdImg("shard", f.x, f.y - 8, 90 + 190 * p, 1.3 * (1 - p), 0.55);
    else if (f.k === "bash") {
      var im = IMG.grd_bash,
        w = 84 + 22 * p,
        h = (w * im.height) / (im.width || 1);
      g.save();
      g.globalAlpha = Math.min(1, 1.8 * (1 - p));
      g.translate(f.x + Math.cos(f.a) * (30 + 14 * p), f.y - 8 + Math.sin(f.a) * (30 + 14 * p));
      g.rotate(f.a);
      if (Math.cos(f.a) < -0.01) g.scale(1, -1); /* 왼쪽을 칠 때 뒤집히지 않게 */
      g.drawImage(im, -w / 2, -h / 2, w, h);
      g.restore();
    }
  });
}
(function () {
  var e0 = drawExtras,
    s0 = drawSfx,
    p0 = drawPlayer,
    w0 = drawWeapon,
    bt = j2BuffTxt;
  drawExtras = function () {
    e0.apply(this, arguments);
    grdDrawLow();
  };
  drawSfx = function () {
    grdDrawHigh();
    s0.apply(this, arguments);
  };
  /* 방패 치기: 칼을 휘두르는 대신 몸이 앞으로 나갔다 돌아옴 (다른 사람도 netDrawOthers가 P를 바꿔 끼워서 같이 됨) */
  function lunge(fn, arg) {
    if (P.job !== "grd" || !(P.swing > 0)) return fn(arg);
    var x = P.x,
      y = P.y,
      sw = P.swing,
      fl = Math.hypot(P.face.x, P.face.y) || 1,
      k = Math.sin(Math.min(1, sw / 0.25) * Math.PI) * 7;
    P.x += (P.face.x / fl) * k;
    P.y += (P.face.y / fl) * k;
    P.swing = 0;
    try {
      fn(arg);
    } finally {
      P.x = x;
      P.y = y;
      P.swing = sw;
    }
  }
  drawPlayer = function (d) {
    lunge(p0, d);
  };
  drawWeapon = function (d) {
    lunge(w0, d);
  };
  j2BuffTxt = function () {
    var t = bt();
    if (P.gb > 0) t += "🛡 막기 " + Math.ceil(P.gb) + "초 · 모은 힘 " + Math.round(grdCharge() * 100) + "%  ";
    if (P.gs) t += "✨ 성역 " + Math.ceil(P.gs.t) + "초  ";
    else if (grdSafeZone()) t += "✨ 수호의 성역 안  ";
    return t;
  };
})();
