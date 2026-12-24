"use strict";
/* ===== 해골 왕 · 망자의 군주 (Lv.180 보스) =====
   스켈레톤 던전 남쪽 통로로 이어지는 왕좌의 방. 패턴: 다크 볼트 / 뼈의 폭발 / 해골 소환 / 광역 마법진 */
// prettier-ignore
var LKF={"idle0":[1071,0,150,143,74,143],"idle1":[429,0,141,151,64,151],"idle2":[0,182,134,139,68,139],"idle3":[572,0,163,148,70,148],"move0":[136,182,128,138,100,138],"move1":[554,182,133,134,105,134],"move2":[689,182,120,133,93,133],"move3":[266,182,132,135,98,135],"a1_0":[847,323,129,115,80,115],"a1_1":[1494,182,138,123,82,123],"a1_2":[443,323,138,119,94,119],"a1_3":[1482,323,122,103,79,103],"bolt":[132,446,140,64,70,64],"a2_0":[129,323,111,120,59,120],"a2_1":[583,323,121,117,66,117],"a2_2":[1606,323,104,97,64,97],"a2_fx0":[811,182,128,132,64,132],"a2_fx1":[941,182,176,132,88,132],"a3_0":[1891,182,109,121,60,121],"a3_1":[1233,182,137,126,83,126],"a3_2":[1774,182,115,122,55,122],"a3_3":[1372,182,120,125,73,125],"a3_4":[400,182,152,135,72,135],"a4_0":[0,323,127,121,67,121],"a4_1":[1653,0,152,140,84,120],"a4_2":[897,0,172,144,92,124],"a4_3":[1807,0,169,140,80,120],"hurt0":[706,323,139,117,93,117],"hurt1":[978,323,147,115,106,115],"hurt2":[1634,182,138,123,72,123],"d0":[1712,323,126,94,63,94],"d1":[1840,323,124,81,62,81],"d2":[0,446,130,67,65,67],"d3":[1127,323,167,107,84,107],"d4":[1296,323,184,107,92,107],"skull":[1530,0,121,141,60,141],"flame":[1119,182,112,129,56,129],"slash":[242,323,199,120,100,120],"pillar":[737,0,158,147,79,147],"gfire":[1223,0,305,143,152,143],"portrait":[0,0,427,180,214,180]};
var lkS = [],
  lkE = [],
  lkDead = [],
  lkRings = [],
  lkForce = "";
var BHB = { sking: [62, 46, 28], lich: [40, 60, 55] };
function bHit(m, x, y, pad) {
  var b = BHB[m.type],
    a = (x - m.x) / (b[0] + pad),
    c = (y - (m.y - b[2])) / (b[1] + pad);
  return a * a + c * c < 1;
}
(function () {
  var A = function (x, y, k, r) {
    trees.push([x, y, k, r || 0, 0]);
  };
  [
    [2880, 1000],
    [3616, 1000],
    [2880, 1660],
    [3616, 1660],
    [3060, 990],
    [3436, 990],
  ].forEach(function (p, i) {
    A(p[0], p[1], i % 2 ? "brzB" : "brzA", 0);
  });
  [
    [2900, 1300, "gy_bones0"],
    [3590, 1250, "gy_bones1"],
    [2960, 1620, "gy_sk0"],
    [3540, 1600, "gy_bones2"],
    [2930, 1100, "gy_sk2"],
    [3560, 1080, "gy_sk1"],
    [3120, 1660, "gy_bones1"],
    [3380, 1650, "gy_sk0"],
  ].forEach(function (d) {
    DEC.push(d);
  });
})();
function lkInit(m) {
  m.st = "idle";
  m.tm = 0;
  m.tT = 1;
  m.cdB = 1.5;
  m.cdE = 4;
  m.cdS = 8;
  m.cdC = 10;
  m.gcd = 1.5;
  m.enr = false;
  m.fc = 1;
  m.sd = false;
  m.dn = 0;
}
function lkSet(m, st, d) {
  m.st = st;
  m.tT = m.tm = d;
}
function lkPick(m, d) {
  if (lkForce) {
    var f = lkForce;
    lkForce = "";
    return f;
  }
  var L = [],
    mn = mobs.filter(function (q) {
      return q.type === "skmin" && !q.dead;
    }).length;
  if (m.cdB <= 0) L.push(["b", 3]);
  if (m.cdE <= 0) L.push(["e", 2.5]);
  if (m.cdS <= 0 && mn < 2) L.push(["s", 1.5]);
  if (m.cdC <= 0) L.push(["c", d < 200 ? 4 : 1.5]);
  if (!L.length) return "";
  var s = 0,
    i;
  for (i = 0; i < L.length; i++) s += L[i][1];
  var r = Math.random() * s;
  for (i = 0; i < L.length; i++) {
    r -= L[i][1];
    if (r <= 0) return L[i][0];
  }
  return L[0][0];
}
function lkStart(m, c) {
  var en = m.enr;
  m.gcd = en ? 0.85 : 1.3;
  if (c === "b") {
    m.cdB = en ? 2.3 : 3.4;
    lkSet(m, "b0", en ? 0.55 : 0.75);
  } else if (c === "e") {
    m.cdE = en ? 4.2 : 5.6;
    lkSet(m, "e0", 0.8);
  } else if (c === "s") {
    m.cdS = en ? 10 : 13;
    m.sd = false;
    lkSet(m, "s0", 1.1);
  } else {
    m.cdC = en ? 6 : 8.3;
    lkSet(m, "c0", 0.35);
  }
}
function lkBolts(m) {
  var a0 = Math.atan2(P.y - 6 - (m.y - 60), P.x - (m.x + m.fc * 30)),
    n = m.enr ? 6 : 4,
    sp = m.enr ? 220 : 250;
  for (var i = 0; i < n; i++) {
    var a = a0 + (i - (n - 1) / 2) * (m.enr ? 0.28 : 0.22);
    lkS.push({
      x: m.x + m.fc * 30,
      y: m.y - 60,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      t: 2.4,
      h: m.enr ? 1.2 : 0,
      sk: m.enr,
      dmg: Math.round(m.dmg * 0.6),
    });
  }
}
function lkErupt(m) {
  var n = m.enr ? 8 : 5,
    z = SZ.lk;
  for (var i = 0; i < n; i++) {
    var x = P.x,
      y = P.y;
    if (i > 0) {
      var a = Math.random() * 6.28,
        r = rnd(60, 150);
      x += Math.cos(a) * r;
      y += Math.sin(a) * r * 0.7;
    }
    x = Math.max(z.x + 30, Math.min(z.x + z.w - 30, x));
    y = Math.max(z.y + 30, Math.min(z.y + z.h - 30, y));
    lkE.push({ x: x, y: y, t: -i * 0.12, T: 0.9, R: 46, done: false, dmg: Math.round(m.dmg * 1.2) });
  }
}
function lkSummon(m) {
  var n = m.enr ? 3 : 2;
  for (var i = 0; i < n; i++) {
    var a = (i / n) * 6.28 + 0.4,
      x = m.x + Math.cos(a) * 80,
      y = m.y + Math.sin(a) * 55;
    spawn("skmin");
    var s = mobs[mobs.length - 1];
    if (!mobBlocked(x, y, s.r)) {
      s.x = x;
      s.y = y;
    }
    lkRings.push({ x: s.x, y: s.y + 10, t: 0.6, T: 0.6 });
  }
}
function lkAI(m, dt, pin, d, dx, dy) {
  var en = m.enr,
    p,
    R,
    sp;
  if (m.hp < m.max * 0.5 && !m.enr) {
    m.enr = en = true;
    fx.push({ x: m.x, y: m.y - 150, t: 2.2, s: "해골 왕이 분노했다!", c: "#d8b4ff" });
    shk = Math.max(shk, 10);
  }
  m.cdB -= dt;
  m.cdE -= dt;
  m.cdS -= dt;
  m.cdC -= dt;
  m.gcd -= dt;
  m.vx = 0;
  m.vy = 0;
  if (!pin) {
    m.st = "idle";
    bossIdleHeal(m, dt); /* 아무도 방에 없을 때만 천천히 회복 (net.js) */
    if (m.hp >= m.max) m.enr = false;
    var hx = LKX - m.x,
      hy = LKY - m.y,
      hd = Math.hypot(hx, hy);
    if (hd > 6) {
      m.vx = (hx / hd) * m.sp;
      m.vy = (hy / hd) * m.sp;
      m.fc = hx < 0 ? -1 : 1;
      bossMove(m, dt);
    }
    return;
  }
  if (m.st === "idle") {
    if (Math.abs(dx) > 8) m.fc = dx < 0 ? -1 : 1;
    if (m.gcd <= 0) {
      var c = lkPick(m, d);
      if (c) {
        lkStart(m, c);
        return;
      }
    }
    sp = m.sp * (en ? 1.25 : 1);
    if (d < 110) {
      m.vx = (-dx / d) * sp * 0.8;
      m.vy = (-dy / d) * sp * 0.8;
    } else if (d > 290) {
      m.vx = (dx / d) * sp;
      m.vy = (dy / d) * sp;
    }
    if (m.vx || m.vy) bossMove(m, dt);
    return;
  }
  m.tm -= dt;
  p = 1 - Math.max(0, m.tm) / m.tT;
  var st = m.st;
  /* 1. 다크 볼트 (분노: 플레이어를 쫓는 해골 5발) */
  if (st === "b0") {
    m.fc = dx < 0 ? -1 : 1;
    if (m.tm <= 0) {
      lkBolts(m);
      lkSet(m, "b1", 0.35);
    }
  }
  /* 2. 뼈의 폭발: 발밑·주변에 경고 → 뼈가 솟구침 */
  else if (st === "e0") {
    if (m.tm <= 0) {
      lkErupt(m);
      lkSet(m, "e1", 0.4);
    }
  }
  /* 3. 해골 소환 */
  else if (st === "s0") {
    if (!m.sd && p >= 0.7) {
      m.sd = true;
      lkSummon(m);
    }
  }
  /* 4. 광역 마법진: 보스 주변 원 → 폭발 (분노: 바깥 고리 2차 폭발) */
  else if (st === "c0") {
    if (m.tm <= 0) lkSet(m, "c1", en ? 1.25 : 1.45);
  } else if (st === "c1") {
    if (m.tm <= 0) {
      R = en ? 185 : 165;
      lkRings.push({ x: m.x, y: m.y + 8, t: 0.5, T: 0.5, R: R, big: 1 });
      shk = Math.max(shk, 9);
      bHitAll(function (x, y) { return inEll(x, y + 12, m.x, m.y + 8, R * 0.9, R * 0.55 * 0.9); }, Math.round(m.dmg * 1.4)); // prettier-ignore
      if (en) lkSet(m, "c2", 0.75);
      else lkSet(m, "c3", 0.55);
    }
  } else if (st === "c2") {
    if (m.tm <= 0) {
      var R1 = 185,
        R2 = 300;
      lkRings.push({ x: m.x, y: m.y + 8, t: 0.5, T: 0.5, R: R2, big: 1 });
      shk = Math.max(shk, 9);
      bHitAll(
        function (x, y) {
          return (
            inEll(x, y + 12, m.x, m.y + 8, R2 * 0.95, R2 * 0.55 * 0.95) &&
            !inEll(x, y + 12, m.x, m.y + 8, R1 * 1.05, R1 * 0.55 * 1.05)
          );
        },
        Math.round(m.dmg * 1.2),
      );
      lkSet(m, "c3", 0.55);
    }
  }
  /* 소환이 끝나면 바로 다크 볼트로 이어서 공격 */
  if (st === "s0" && m.tm <= 0) {
    lkSet(m, "b0", m.enr ? 0.5 : 0.65);
    return;
  }
  if ((st === "b1" || st === "e1" || st === "c3") && m.tm <= 0) m.st = "idle";
}
function lkTick(dt) {
  var i;
  for (i = 0; i < lkS.length; i++) {
    var s = lkS[i];
    s.t -= dt;
    if (s.h > 0) {
      s.h -= dt;
      var a = Math.atan2(P.y - 6 - s.y, P.x - s.x),
        c = Math.atan2(s.vy, s.vx),
        dd = Math.atan2(Math.sin(a - c), Math.cos(a - c)),
        tr = Math.max(-1.5 * dt, Math.min(1.5 * dt, dd)),
        sp = Math.hypot(s.vx, s.vy);
      c += tr;
      s.vx = Math.cos(c) * sp;
      s.vy = Math.sin(c) * sp;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (!P.dead && Math.hypot(P.x - s.x, P.y - 6 - s.y) < 18) {
      hurt(s.dmg);
      s.t = 0;
    } else if (blocked(s.x, s.y + 20, 1)) s.t = 0;
  }
  lkS = lkS.filter(function (s) {
    return s.t > 0;
  });
  for (i = 0; i < lkE.length; i++) {
    var e = lkE[i];
    e.t += dt;
    if (e.t >= e.T && !e.done) {
      e.done = true;
      shk = Math.max(shk, 4);
      if (!P.dead && inEll(P.x, P.y + 12, e.x, e.y, e.R * 0.85, e.R * 0.6 * 0.85)) hurt(e.dmg);
    }
  }
  lkE = lkE.filter(function (e) {
    return e.t < e.T + 0.6;
  });
  lkRings.forEach(function (r) {
    r.t -= dt;
  });
  lkRings = lkRings.filter(function (r) {
    return r.t > 0;
  });
  lkDead.forEach(function (c) {
    c.t += dt;
  });
  lkDead = lkDead.filter(function (c) {
    return c.t < 8;
  });
}
function lkClear() {
  lkS = [];
  lkE = [];
  lkRings = [];
}
function lkDie(m) {
  lkDead.push({ x: m.x, y: m.y, t: 0, fl: m.fc < 0 });
  lkClear();
  mobs.forEach(function (q) {
    if (q.type === "skmin") q.dead = true;
  });
  fx.push({ x: m.x, y: m.y - 130, t: 2.6, s: "해골 왕 처치!", c: "#e6d2ff" });
  shk = 12;
}
/* --- 그리기 --- */
function lkFr(k, x, y, fl, al, rot, sc, ax, ay) {
  var f = LKF[k],
    A = IMG.lk_atlas;
  if (!f || !A || !A.complete || !A.naturalWidth) return;
  sc = sc || 1;
  g.save();
  g.globalAlpha = al == null ? 1 : al;
  g.translate(Math.round(x), Math.round(y));
  if (rot) g.rotate(rot);
  g.scale(fl ? -sc : sc, sc);
  g.drawImage(A, f[0], f[1], f[2], f[3], -(ax == null ? f[4] : ax), -(ay == null ? f[5] : ay), f[2], f[3]);
  g.restore();
}
function drawLK(m) {
  var t = performance.now(),
    st = m.st,
    k,
    p = 1 - Math.max(0, m.tm) / m.tT,
    mv = Math.abs(m.vx) + Math.abs(m.vy) > 8;
  g.fillStyle = "rgba(0,0,0,.3)";
  g.beginPath();
  g.ellipse(m.x, m.y + 10, 40, 12, 0, 0, 6.28);
  g.fill();
  glow(
    m.x,
    m.y - 60,
    m.enr ? 120 : 80,
    m.enr ? "200,70,255" : "150,90,255",
    m.enr ? 0.22 + 0.06 * Math.sin(t / 140) : 0.12,
  );
  if (st === "idle")
    k =
      m.flash > 0
        ? "hurt" + (Math.floor(t / 60) % 3)
        : mv
          ? "move" + (Math.floor(t / 140) % 4)
          : "idle" + (Math.floor(t / 220) % 4);
  else if (st === "b0") k = "a1_" + Math.min(3, Math.floor(p * 4));
  else if (st === "b1") k = "a1_3";
  else if (st === "e0") k = "a2_" + Math.min(2, Math.floor(p * 3));
  else if (st === "e1") k = "a2_2";
  else if (st === "s0") k = "a3_" + Math.min(4, Math.floor(p * 5));
  else if (st === "c0") k = "a4_0";
  else if (st === "c1" || st === "c2") k = Math.floor(t / 160) % 2 ? "a4_1" : "a4_2";
  else k = "a4_3";
  sunFr(IMG.lk_atlas, LKF[k], m, m.fc < 0);
  lkFr(k, m.x, m.y + 12, m.fc < 0, m.flash > 0 ? 0.7 : 1);
}
function lkEll(x, y, R, ry, p, fill, line) {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(x, y, R, ry, 0, 0, 6.28);
  g.fill();
  g.strokeStyle = line;
  g.lineWidth = 2;
  g.beginPath();
  g.ellipse(x, y, R * p, ry * p, 0, 0, 6.28);
  g.stroke();
}
function drawLKFx(t) {
  lkDead.forEach(function (c) {
    var i = Math.min(4, Math.floor(c.t / 0.32)),
      a = c.t > 6 ? Math.max(0, (8 - c.t) / 2) : 1;
    lkFr("d" + i, c.x, c.y + 12, c.fl, a);
  });
  mobs.forEach(function (m) {
    if (m.type !== "lich" || m.dead) return;
    var p = 1 - Math.max(0, m.tm) / m.tT,
      R;
    if (m.st === "c1") {
      R = m.enr ? 185 : 165;
      lkEll(
        m.x,
        m.y + 8,
        R,
        R * 0.55,
        p,
        "rgba(150,60,255," + (0.1 + 0.2 * p) + ")",
        "rgba(225,180,255,.95)",
      );
    } else if (m.st === "c2") {
      var R1 = 185,
        R2 = 300;
      g.fillStyle = "rgba(150,60,255," + (0.08 + 0.2 * p) + ")";
      g.beginPath();
      g.ellipse(m.x, m.y + 8, R2, R2 * 0.55, 0, 0, 6.28);
      g.ellipse(m.x, m.y + 8, R1, R1 * 0.55, 0, 0, 6.28, true);
      g.fill("evenodd");
      g.strokeStyle = "rgba(225,180,255,.95)";
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(m.x, m.y + 8, R1 + (R2 - R1) * p, (R1 + (R2 - R1) * p) * 0.55, 0, 0, 6.28);
      g.stroke();
    }
  });
  lkE.forEach(function (e) {
    if (e.t < 0 || e.done) return;
    var p = Math.min(1, e.t / e.T);
    lkEll(e.x, e.y, e.R, e.R * 0.6, p, "rgba(255,60,160," + (0.1 + 0.22 * p) + ")", "rgba(255,190,230,.9)");
  });
  lkRings.forEach(function (r) {
    var p = 1 - r.t / r.T,
      R = (r.R || 40) * (0.4 + 0.6 * p);
    g.strokeStyle = "rgba(200,140,255," + (1 - p) + ")";
    g.lineWidth = 4 * (1 - p) + 1;
    g.beginPath();
    g.ellipse(r.x, r.y, R, R * 0.55, 0, 0, 6.28);
    g.stroke();
  });
}
function drawLKTop() {
  var t = performance.now();
  lkE.forEach(function (e) {
    if (!e.done) return;
    var q = e.t - e.T;
    lkFr(
      q < 0.25 ? "a2_fx0" : "a2_fx1",
      e.x,
      e.y + 10,
      false,
      Math.max(0, 1 - Math.max(0, q - 0.35) / 0.25),
      0,
      0.7,
    );
  });
  lkRings.forEach(function (r) {
    if (!r.big) return;
    var p = 1 - r.t / r.T;
    for (var i = 0; i < 10; i++) {
      var a = (i / 10) * 6.28,
        x = r.x + Math.cos(a) * r.R * 0.85,
        y = r.y + Math.sin(a) * r.R * 0.55 * 0.85;
      lkFr("pillar", x, y + 6, i % 2, Math.min(1, (r.t / r.T) * 1.6), 0, 0.45 + 0.15 * p);
    }
  });
  lkS.forEach(function (s) {
    var a = Math.atan2(s.vy, s.vx);
    if (s.sk) lkFr("skull", s.x, s.y, false, 1, Math.sin(t / 90) * 0.15, 0.32, 60, 70);
    else lkFr("bolt", s.x, s.y, false, 1, a, 0.45, 112, 32);
  });
}
