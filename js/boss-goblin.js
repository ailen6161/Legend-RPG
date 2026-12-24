"use strict";
/* ===== 고블린 족장 · 피도끼 그론 (Lv.120 보스) =====
   고블린 숲 남쪽 통로(x2400–2528)로 이어지는 전쟁터. 패턴: 내려찍기 / 돌진 / 전쟁의 함성 / 도끼 투척
   그림: img/gb_atlas.webp (원본 assets-src/goblin-boss-sheet.webp, 자르는 스크립트 tools/slice-goblin-boss.py)
   GBF 값: [아틀라스 x, y, w, h, 기준점 x, 기준점 y(발밑)] — 원본 그림은 오른쪽을 보고 있음 */
// prettier-ignore
var GBF={"idle0":[770,0,143,133,74,133],"idle1":[0,147,144,133,75,133],"idle2":[294,416,143,130,74,131],"idle3":[146,147,143,132,74,133],"idle4":[291,147,143,132,75,133],"idle5":[436,147,144,132,75,133],"idle6":[0,416,143,131,75,132],"idle7":[582,147,143,132,74,133],"walk0":[727,147,142,132,74,132],"walk1":[871,147,146,132,75,132],"walk2":[439,416,146,129,74,129],"walk3":[145,416,147,131,74,132],"walk4":[0,282,143,132,74,132],"walk5":[145,282,143,132,75,132],"walk6":[587,416,145,127,76,127],"walk7":[290,282,145,132,74,132],"atk0":[734,416,151,127,84,127],"atk1":[622,0,146,137,78,138],"atk2":[163,0,160,143,79,143],"atk3":[0,0,161,145,81,145],"hurt0":[887,416,115,127,45,127],"hurt1":[0,549,116,125,53,126],"hurt2":[261,549,106,124,43,125],"hurt3":[647,549,106,122,43,123],"death0":[369,549,136,124,66,127],"death1":[507,549,138,123,67,127],"death2":[755,549,132,115,64,118],"death3":[889,549,131,113,64,115],"death4":[0,676,130,105,64,108],"death5":[132,676,129,99,63,102],"death6":[263,676,144,75,68,75],"death7":[409,676,149,65,66,65],"roar0":[118,549,141,125,72,125],"roar1":[325,0,146,140,75,140],"roar2":[437,282,158,132,79,132],"roar3":[597,282,157,132,79,132],"roar4":[756,282,159,132,82,132],"roar5":[473,0,147,140,74,140]};
var gbAxes = [],
  gbWaves = [],
  gbDust = [],
  gbDead = [],
  gbForce = "";
var GB_CONE = 1.25, // 내려찍기 부채꼴 반각(라디안, 약 72°)
  GB_CR = 150, // 내려찍기 사거리
  GB_DW = 64, // 돌진 경고선 폭
  GB_RR = 250; // 함성 범위
BHB.gbk = [40, 58, 50];

/* --- 전쟁터 꾸미기: 입구 기둥, 토템, 깃발, 모닥불, 가시, 테두리 나무 --- */
(function () {
  // 숲 남쪽 경계 나무 중 통로를 가리는 것 제거
  trees = trees.filter(function (t) {
    return !(t[0] > 2380 && t[0] < 2550 && t[1] > 790 && t[1] < 850);
  });
  var A = function (x, y, k, r) {
    trees.push([x, y, k, r || 0, /^ft/.test(k) ? 10 : 0]);
  };
  var sd = 7;
  function rr() {
    sd = (sd * 16807) % 2147483647;
    return sd / 2147483647;
  }
  var x, y, i;
  // 통로 양옆 숲
  for (y = 790; y <= 990; y += 26) {
    A(2380 + rr() * 8, y, "ft" + (i = Math.floor(rr() * 3)), 0);
    A(2548 - rr() * 8, y + 12, "ft" + ((i + 1) % 3), 0);
  }
  // 전쟁터 테두리 나무 (장식, 충돌 없음)
  for (x = 1850; x <= 2670; x += 34) {
    if (x > 2380 && x < 2550) continue;
    A(x + rr() * 10, 962 + rr() * 6, "ft" + Math.floor(rr() * 3), 0);
  }
  for (x = 1850; x <= 2670; x += 32) A(x + rr() * 10, 1712 + rr() * 6, "ft" + Math.floor(rr() * 3), 0);
  for (y = 990; y <= 1700; y += 30) {
    A(1846 + rr() * 6, y, "ft" + Math.floor(rr() * 3), 0);
    A(2668 - rr() * 6, y + 10, "ft" + Math.floor(rr() * 3), 0);
  }
  // 입구 기둥
  A(2410, 1000, "oc_post_l", 16);
  A(2518, 1000, "oc_post_r", 16);
  // 북쪽 울타리 (입구 양옆)
  for (x = 1900; x <= 2370; x += 26) A(x, 1004, "oc_fence", 12);
  for (x = 2560; x <= 2620; x += 26) A(x, 1004, "oc_fence", 12);
  // 토템, 깃발, 모닥불, 상자
  A(1910, 1060, "oc_totem_big", 10);
  A(2600, 1060, "oc_totem_big", 10);
  A(1900, 1640, "oc_totem_c", 8);
  A(2610, 1640, "oc_totem_b", 6);
  A(2060, 1040, "oc_banner0", 6);
  A(2200, 1040, "oc_banner1", 6);
  A(2330, 1040, "oc_banner2", 6);
  A(1925, 1330, "oc_fire", 14);
  A(2590, 1330, "oc_fire", 14);
  A(1930, 1200, "oc_crates", 26);
  A(2590, 1480, "oc_crates", 26);
  for (x = 1920; x <= 2600; x += 68) A(x, 1688, x % 136 ? "oc_spikes" : "oc_spikes2", 0);
  [
    [2000, 1250, "bn0"],
    [2480, 1180, "bn1"],
    [2150, 1520, "bn2"],
    [2420, 1580, "bn0"],
    [2300, 1150, "bn2"],
    [2060, 1600, "bs1"],
    [2540, 1250, "bs0"],
    [1960, 1450, "bs2"],
  ].forEach(function (d) {
    DEC.push(d);
  });
})();
/* 전쟁터 바닥: 짓밟힌 흙빛 + 가운데 원형 결투장 */
function drawGBFloor(cx, cy, vw, vh) {
  if (cy + vh < 960) return;
  g.fillStyle = "rgba(92,58,30,.38)";
  g.fillRect(1888, 992, 736, 672);
  g.fillStyle = "rgba(70,40,20,.28)";
  g.beginPath();
  g.ellipse(GBX, GBY + 20, 300, 210, 0, 0, 6.28);
  g.fill();
  g.strokeStyle = "rgba(40,22,10,.45)";
  g.lineWidth = 3;
  g.setLineDash([10, 8]);
  g.beginPath();
  g.ellipse(GBX, GBY + 20, 300, 210, 0, 0, 6.28);
  g.stroke();
  g.setLineDash([]);
  // 통로 흙길
  g.fillStyle = "rgba(92,58,30,.32)";
  g.fillRect(2420, 800, 88, 200);
}

function gbOf() {
  return mobs.filter(function (m) {
    return m.type === "gbk" && !m.dead;
  })[0];
}
function gbInit(m) {
  m.st = "idle";
  m.tm = 0;
  m.tT = 1;
  m.cdC = 1.5;
  m.cdD = 6;
  m.cdR = 9;
  m.cdA = 0;
  m.gcd = 1.4;
  m.open = true;
  m.enr = false;
  m.fc = -1;
  m.ca = 0; // 이번 공격의 방향(라디안)
  m.rep = 0; // 분노 시 연속 공격 남은 횟수
  m.done = false;
  m.dd = 0; // 돌진 남은 거리
  m.hitP = false;
}
function gbSet(m, st, d) {
  m.st = st;
  m.tT = m.tm = d;
  m.done = false;
}
function gbAim(m) {
  m.ca = Math.atan2(P.y - m.y, P.x - m.x);
  m.fc = Math.cos(m.ca) < 0 ? -1 : 1;
}
function gbPick(m, d) {
  if (gbForce) {
    var f = gbForce;
    gbForce = "";
    return f;
  }
  if (m.open) {
    /* 입장 직후 첫 공격: 가까우면 내려찍기, 멀면 도끼 투척 */
    m.open = false;
    return d < 170 ? "c" : "a";
  }
  var L = [];
  if (m.cdC <= 0 && d < 230) L.push(["c", d < 170 ? 5 : 2]);
  if (m.cdD <= 0) L.push(["d", d > 220 ? 3 : 1]);
  if (m.cdR <= 0) L.push(["r", 1.5]);
  if (m.cdA <= 0 && !gbAxes.length) L.push(["a", d > 200 ? 3 : 1]);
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
function gbStart(m, c) {
  var en = m.enr;
  m.gcd = en ? 0.75 : 1.1;
  gbAim(m);
  if (c === "c") {
    m.cdC = en ? 1.8 : 2.4;
    m.rep = en ? 1 : 0;
    gbSet(m, "c0", en ? 0.55 : 0.75);
  } else if (c === "d") {
    m.cdD = en ? 4.8 : 6.4;
    m.rep = en ? 1 : 0;
    gbSet(m, "d0", en ? 0.75 : 1.0);
  } else if (c === "r") {
    m.cdR = en ? 9.5 : 12;
    gbSet(m, "r0", 1.4);
  } else {
    m.cdA = en ? 3.6 : 4.8;
    gbSet(m, "a0", en ? 0.45 : 0.6);
  }
}
/* 부채꼴(위에서 본 시점이라 세로를 0.6배로 눌러 계산) */
function gbInCone(m, x, y) {
  var dx = x - m.x,
    dy = (y - m.y) / 0.6,
    d = Math.hypot(dx, dy);
  if (d > GB_CR + 12) return false;
  if (d < 30) return true;
  var a = Math.atan2(dy, dx),
    c = Math.atan2(Math.sin(m.ca) / 0.6, Math.cos(m.ca)),
    df = Math.atan2(Math.sin(a - c), Math.cos(a - c));
  return Math.abs(df) <= GB_CONE;
}
function gbDashLen(m) {
  var z = SZ.gb,
    L = 0,
    cx = Math.cos(m.ca),
    cy = Math.sin(m.ca);
  while (L < 520) {
    var x = m.x + cx * (L + 16),
      y = m.y + cy * (L + 16);
    if (x < z.x + 40 || x > z.x + z.w - 40 || y < z.y + 50 || y > z.y + z.h - 40) break;
    L += 16;
  }
  return Math.max(60, L);
}
function gbThrow(m) {
  var n = m.enr ? 4 : 2,
    base = Math.atan2(P.y - 6 - (m.y - 50), P.x - m.x),
    reach = Math.min(440, Math.max(220, Math.hypot(P.x - m.x, P.y - m.y) + 70));
  for (var i = 0; i < n; i++) {
    var a = base + (i - (n - 1) / 2) * 0.38;
    gbAxes.push({
      x: m.x + m.fc * 30,
      y: m.y - 50,
      a: a,
      sp: 360,
      L: reach,
      dist: 0,
      back: false,
      rot: 0,
      cd: 0,
      t: 6,
      dmg: Math.round(m.dmg * 0.8),
    });
  }
}
function gbSummon(m) {
  var alive = mobs.filter(function (q) {
      return q.type === "gbmin" && !q.dead;
    }).length,
    n = Math.min(m.enr ? 3 : 2, 4 - alive);
  for (var i = 0; i < n; i++) {
    var a = (i / Math.max(1, n)) * 6.28 + 0.7,
      x = m.x + Math.cos(a) * 90,
      y = m.y + Math.sin(a) * 60;
    spawn("gbmin");
    var s = mobs[mobs.length - 1];
    if (!mobBlocked(x, y, s.r)) {
      s.x = x;
      s.y = y;
    }
    gbDust.push({ x: s.x, y: s.y + 10, t: 0.6, T: 0.6, R: 30 });
  }
}
function gbAI(m, dt, pin, d, dx, dy) {
  var en = m.enr,
    p,
    sp;
  if (m.hp < m.max * 0.5 && !m.enr) {
    m.enr = en = true;
    fx.push({ x: m.x, y: m.y - 150, t: 2.2, s: "고블린 족장이 분노했다!", c: "#ff9a6a" });
    shk = Math.max(shk, 10);
  }
  m.cdC -= dt;
  m.cdD -= dt;
  m.cdR -= dt;
  m.cdA -= dt;
  m.gcd -= dt;
  m.vx = 0;
  m.vy = 0;
  if (!pin) {
    /* 플레이어가 방을 나가면 제자리로 돌아가며 회복.
       다시 들어왔을 때 돌진부터 박지 않게 쿨타임을 첫 등장 값으로 되돌림 (첫 공격은 도끼 투척) */
    m.st = "idle";
    m.cdC = 1.5;
    m.cdD = 6;
    m.cdR = 9;
    m.cdA = 0;
    m.gcd = 1.2;
    m.open = true;
    bossIdleHeal(m, dt); /* 아무도 방에 없을 때만 천천히 회복 (net.js) */
    if (m.hp >= m.max) m.enr = false;
    var hx = GBX - m.x,
      hy = GBY - m.y,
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
      var c = gbPick(m, d);
      if (c) {
        gbStart(m, c);
        return;
      }
    }
    /* 근접형: 플레이어에게 다가감 */
    sp = m.sp * (en ? 1.3 : 1);
    if (d > 95) {
      m.vx = (dx / d) * sp;
      m.vy = (dy / d) * sp;
      bossMove(m, dt);
    }
    return;
  }
  m.tm -= dt;
  p = 1 - Math.max(0, m.tm) / m.tT;
  var st = m.st;
  /* 1. 내려찍기: 앞쪽 부채꼴 경고 → 도끼를 내려침 (분노: 다시 겨눠 한 번 더) */
  if (st === "c0") {
    if (p < 0.5) gbAim(m);
    if (m.tm <= 0) {
      gbSet(m, "c1", 0.35);
      shk = Math.max(shk, 6);
      gbDust.push({
        x: m.x + Math.cos(m.ca) * 70,
        y: m.y + Math.sin(m.ca) * 42 + 10,
        t: 0.45,
        T: 0.45,
        R: 60,
      });
      bHitAll(function (x, y) { return gbInCone(m, x, y + 8); }, Math.round(m.dmg * 1.3)); // prettier-ignore
    }
  } else if (st === "c1") {
    if (m.tm <= 0) {
      if (m.rep > 0) {
        m.rep--;
        gbAim(m);
        gbSet(m, "c0", 0.45);
      } else gbSet(m, "c2", 0.35);
    }
  } else if (st === "d0") {
    /* 2. 돌진: 직선 경고 → 벽까지 돌진 (분노: 2연속) */
    if (p < 0.6) gbAim(m);
    m.dd = gbDashLen(m);
    if (m.tm <= 0) {
      m.hitP = false;
      gbSet(m, "d1", 2);
    }
  } else if (st === "d1") {
    var v = 600 * dt,
      ox = m.x,
      oy = m.y;
    m.vx = Math.cos(m.ca) * 600;
    m.vy = Math.sin(m.ca) * 600;
    bossMove(m, dt, 1);
    var moved = Math.hypot(m.x - ox, m.y - oy);
    m.dd -= moved;
    if (Math.random() < 0.6)
      gbDust.push({ x: m.x - Math.cos(m.ca) * 20, y: m.y + 12, t: 0.4, T: 0.4, R: 16 });
    if (!m.hitP) m.hitL = {};
    m.hitP = true;
    bHitAll(
      function (x, y) {
        return Math.hypot(x - m.x, (y - m.y) / 0.8) < m.r + P.r + 18;
      },
      Math.round(m.dmg * 1.4),
      0,
      [Math.cos(m.ca) * 46, Math.sin(m.ca) * 46, 1],
      m.hitL,
    );
    if (m.dd <= 0 || moved < v * 0.3 || m.tm <= 0) {
      shk = Math.max(shk, 5);
      gbDust.push({ x: m.x, y: m.y + 10, t: 0.5, T: 0.5, R: 50 });
      if (m.rep > 0) {
        m.rep--;
        gbSet(m, "d0", 0.55);
      } else gbSet(m, "d2", 0.7);
    }
  } else if (st === "r0") {
    /* 3. 전쟁의 함성: 퍼지는 음파 → 피해 + 둔화, 친위대 소환 */
    if (!m.done && p >= 0.35) {
      m.done = true;
      shk = Math.max(shk, 9);
      for (var k = 0; k < 3; k++) gbWaves.push({ x: m.x, y: m.y - 40, t: -k * 0.16, T: 0.75 });
      bHitAll(function (x, y) { return inEll(x, y + 12, m.x, m.y + 10, GB_RR, GB_RR * 0.6); }, Math.round(m.dmg * 0.7), 2.5); // prettier-ignore
      gbSummon(m);
    }
  } else if (st === "a0") {
    /* 4. 도끼 투척: 부메랑처럼 날아갔다 돌아옴 (분노: 3개) */
    m.fc = dx < 0 ? -1 : 1;
    if (m.tm <= 0) {
      gbThrow(m);
      gbSet(m, "a1", 0.35);
    }
  }
  if ((st === "c2" || st === "d2" || st === "r0" || st === "a1") && m.tm <= 0) m.st = "idle";
}
function gbTick(dt) {
  var i,
    bm = gbOf();
  for (i = 0; i < gbAxes.length; i++) {
    var s = gbAxes[i];
    s.t -= dt;
    s.rot += dt * 16;
    s.cd -= dt;
    if (!s.back) {
      s.x += Math.cos(s.a) * s.sp * dt;
      s.y += Math.sin(s.a) * s.sp * dt;
      s.dist += s.sp * dt;
      if (s.dist >= s.L || blocked(s.x, s.y + 30, 1)) {
        s.back = true;
        s.cd = Math.min(s.cd, 0);
      }
    } else {
      if (!bm) {
        s.t = 0;
        continue;
      }
      var tx = bm.x + bm.fc * 20,
        ty = bm.y - 50,
        d = Math.hypot(tx - s.x, ty - s.y);
      if (d < 24) {
        s.t = 0;
        continue;
      }
      s.x += ((tx - s.x) / d) * 420 * dt;
      s.y += ((ty - s.y) / d) * 420 * dt;
    }
    if (s.cd <= 0 && !P.dead && Math.hypot(P.x - s.x, P.y - 6 - s.y) < 22) {
      hurt(s.dmg);
      s.cd = 0.6;
    }
  }
  gbAxes = gbAxes.filter(function (s) {
    return s.t > 0;
  });
  gbWaves.forEach(function (w) {
    w.t += dt;
  });
  gbWaves = gbWaves.filter(function (w) {
    return w.t < w.T;
  });
  gbDust.forEach(function (r) {
    r.t -= dt;
  });
  gbDust = gbDust.filter(function (r) {
    return r.t > 0;
  });
  gbDead.forEach(function (c) {
    c.t += dt;
  });
  gbDead = gbDead.filter(function (c) {
    return c.t < 8;
  });
}
function gbClear() {
  gbAxes = [];
  gbWaves = [];
  gbDust = [];
}
function gbDie(m) {
  gbDead.push({ x: m.x, y: m.y, t: 0, fl: m.fc < 0 });
  gbClear();
  mobs.forEach(function (q) {
    if (q.type === "gbmin") q.dead = true;
  });
  fx.push({ x: m.x, y: m.y - 130, t: 2.6, s: "고블린 족장 처치!", c: "#ffd2a0" });
  shk = 12;
}
/* --- 그리기 --- */
function gbFr(k, x, y, fl, al) {
  var f = GBF[k],
    A = IMG.gb_atlas;
  if (!f || !A || !A.complete || !A.naturalWidth) return;
  g.save();
  g.globalAlpha = al == null ? 1 : al;
  g.translate(Math.round(x), Math.round(y));
  g.scale(fl ? -1 : 1, 1);
  g.drawImage(A, f[0], f[1], f[2], f[3], -f[4], -f[5], f[2], f[3]);
  g.restore();
}
function drawGB(m) {
  var t = performance.now(),
    st = m.st,
    k,
    p = 1 - Math.max(0, m.tm) / m.tT,
    mv = Math.abs(m.vx) + Math.abs(m.vy) > 8;
  g.fillStyle = "rgba(0,0,0,.32)";
  g.beginPath();
  g.ellipse(m.x, m.y + 10, 42, 13, 0, 0, 6.28);
  g.fill();
  if (m.enr) glow(m.x, m.y - 50, 110, "255,70,40", 0.18 + 0.06 * Math.sin(t / 130));
  if (st === "idle")
    k =
      m.flash > 0
        ? "hurt1"
        : mv
          ? "walk" + (Math.floor(t / (m.enr ? 85 : 110)) % 8)
          : "idle" + (Math.floor(t / 160) % 8);
  else if (st === "c0") k = p < 0.45 ? "atk0" : "atk1";
  else if (st === "c1") k = p < 0.4 ? "atk2" : "atk3";
  else if (st === "c2") k = "atk3";
  else if (st === "d0") k = p < 0.35 ? "roar0" : "roar1";
  else if (st === "d1") k = "walk" + (Math.floor(t / 45) % 8);
  else if (st === "d2") k = "hurt" + Math.min(3, Math.floor(p * 4));
  else if (st === "r0")
    k = p < 0.15 ? "roar0" : p < 0.3 ? "roar1" : p < 0.88 ? "roar" + (2 + (Math.floor(t / 90) % 3)) : "roar5";
  else if (st === "a0") k = p < 0.5 ? "atk0" : "atk1";
  else k = "atk3";
  sunFr(IMG.gb_atlas, GBF[k], m, m.fc < 0);
  gbFr(k, m.x, m.y + 12, m.fc < 0, m.flash > 0 ? 0.75 : 1);
}
function drawGBFx(t) {
  gbDead.forEach(function (c) {
    var i = Math.min(7, Math.floor(c.t / 0.14)),
      a = c.t > 6 ? Math.max(0, (8 - c.t) / 2) : 1;
    gbFr("death" + i, c.x, c.y + 12, c.fl, a);
  });
  var m = gbOf();
  if (!m) return;
  var p = 1 - Math.max(0, m.tm) / m.tT;
  if (m.st === "c0") {
    /* 부채꼴 경고 */
    var c = Math.atan2(Math.sin(m.ca) / 0.6, Math.cos(m.ca));
    g.save();
    g.translate(m.x, m.y + 8);
    g.scale(1, 0.6);
    g.fillStyle = "rgba(255,70,40," + (0.12 + 0.22 * p) + ")";
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, GB_CR, c - GB_CONE, c + GB_CONE);
    g.closePath();
    g.fill();
    g.strokeStyle = "rgba(255,190,140,.9)";
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(0, 0, GB_CR * p, c - GB_CONE, c + GB_CONE);
    g.stroke();
    g.restore();
  } else if (m.st === "d0") {
    /* 돌진 경고선 */
    g.save();
    g.translate(m.x, m.y + 8);
    g.rotate(m.ca);
    g.fillStyle = "rgba(255,60,30," + (0.1 + 0.2 * p) + ")";
    g.fillRect(0, -GB_DW / 2, m.dd, GB_DW);
    g.fillStyle = "rgba(255,180,120,.55)";
    g.fillRect(0, -GB_DW / 2, m.dd * p, GB_DW);
    g.strokeStyle = "rgba(255,200,150,.9)";
    g.lineWidth = 2;
    g.strokeRect(0, -GB_DW / 2, m.dd, GB_DW);
    g.restore();
  } else if (m.st === "r0" && !m.done) {
    /* 함성 범위 경고 */
    g.fillStyle = "rgba(255,120,40," + (0.08 + 0.2 * (p / 0.35)) + ")";
    g.beginPath();
    g.ellipse(m.x, m.y + 10, GB_RR, GB_RR * 0.6, 0, 0, 6.28);
    g.fill();
    g.strokeStyle = "rgba(255,200,140,.85)";
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(m.x, m.y + 10, GB_RR * (p / 0.35), GB_RR * 0.6 * (p / 0.35), 0, 0, 6.28);
    g.stroke();
  }
  gbDust.forEach(function (r) {
    var q = 1 - r.t / r.T,
      R = r.R * (0.5 + 0.7 * q);
    g.fillStyle = "rgba(120,90,60," + 0.45 * (1 - q) + ")";
    g.beginPath();
    g.ellipse(r.x, r.y, R, R * 0.45, 0, 0, 6.28);
    g.fill();
  });
}
function drawGBTop() {
  gbWaves.forEach(function (w) {
    if (w.t < 0) return;
    var q = w.t / w.T,
      R = 40 + (GB_RR - 40) * q;
    g.strokeStyle = "rgba(255,210,150," + 0.85 * (1 - q) + ")";
    g.lineWidth = 6 * (1 - q) + 1.5;
    g.beginPath();
    g.ellipse(w.x, w.y + 50, R, R * 0.6, 0, 0, 6.28);
    g.stroke();
  });
  var im = IMG.gb_axe;
  if (!im || !im.complete || !im.naturalWidth) return;
  gbAxes.forEach(function (s) {
    g.save();
    g.translate(Math.round(s.x), Math.round(s.y));
    g.rotate(s.rot);
    g.drawImage(im, -im.width / 2, -im.height / 2);
    g.restore();
  });
}
