"use strict";
/* ===== 킹 슬라임 · 초원의 폭군 (Lv.20 파티 보스: Lv.18 전후 5인 기준) =====
   초원 야영지 서쪽 통로로 걸어서 이어지는 보스방. 패턴: 점프 내려찍기 / 돌진 / 잠복 기습 / 슬라임 던지기 */
// prettier-ignore
var SKF={"idle":[167,442,165,108,100,108],"dash1":[579,442,340,105,255,105],"dash2":[334,442,243,106,160,106],"stop":[0,442,165,109,100,109],"coil":[0,314,155,126,82,126],"leap":[0,0,193,171,130,171],"fly":[157,314,197,118,150,118],"impact":[195,0,299,170,150,170],"recoil":[163,173,163,133,88,133],"recover":[657,173,159,130,85,130],"sink":[356,314,184,114,100,114],"under":[164,553,267,80,180,80],"burst":[713,0,234,145,117,145],"roar":[496,0,215,158,107,158],"d0":[328,173,161,132,85,132],"d1":[491,173,164,131,86,131],"d2":[0,173,161,139,84,139],"d3":[818,173,166,128,83,128],"d4":[542,314,165,114,83,114],"d5":[709,314,166,110,83,110],"d6":[433,553,164,62,82,62],"d7":[0,553,162,91,81,91],"mini0":[599,553,32,32,16,32],"mini1":[633,553,32,32,16,32],"mini2":[667,553,32,32,16,32],"goo":[701,553,69,26,34,26]};
// prettier-ignore
var SKTREE=[[1018,495,"3"],[1358,790,"ft1"],[1078,270,"3"],[1708,290,"ft1"],[1703,615,"ft2"],[1523,790,"ft0"],[1503,40,"6"],[1078,325,"0"],[1633,60,"4"],[1163,785,"ft1"],[1358,35,"4"],[1078,565,"0"],[1078,650,"6"],[1268,785,"1"],[1248,45,"1"],[1548,40,"2"],[1708,445,"1"],[1713,390,"1"],[1088,700,"5"],[1688,735,"ft0"],[1328,35,"4"],[1453,40,"ft2"],[1073,505,"6"],[1588,790,"6"],[1148,55,"5"],[1093,95,"5"],[1068,615,"5"],[1703,520,"1"],[1703,475,"6"],[1078,130,"ft2"],[1393,35,"4"],[1588,30,"ft1"],[1073,235,"5"],[1453,800,"0"],[1423,790,"0"],[1078,185,"ft1"],[1678,90,"ft0"],[1713,355,"ft1"],[1703,140,"2"],[1063,380,"ft1"],[1093,740,"0"],[1698,200,"6"],[1218,795,"ft0"],[1703,580,"3"],[1298,785,"ft1"],[978,505,"ft0"],[1703,550,"0"],[1703,260,"3"],[1283,40,"3"],[1703,660,"ft1"],[1618,790,"0"],[973,380,"0"],[1693,705,"4"],[1558,805,"ft1"],[1003,375,"5"],[1493,800,"ft0"],[1073,535,"2"],[1123,770,"6"],[1698,170,"2"],[1648,780,"1"],[1218,40,"6"],[1388,800,"7"],[1033,370,"5"],[1183,35,"5"],[1118,60,"2"],[1328,795,"7"],[1718,320,"2"],[943,505,"6"],[1423,40,"0"],[1733,260,"3"],[1173,815,"7"],[1708,110,"6"],[1663,50,"1"],[1678,765,"5"],[1133,800,"ft0"],[1718,230,"6"],[1723,695,"5"],[943,360,"ft2"],[1058,705,"6"],[1048,650,"ft1"],[1048,580,"ft2"],[1048,325,"ft0"],[1273,815,"6"],[1728,200,"ft1"],[1748,660,"4"],[1733,475,"2"],[1203,825,"ft1"],[1043,545,"2"],[1628,25,"ft0"],[1138,25,"2"],[1048,275,"5"],[1733,590,"ft0"],[1063,100,"2"],[1558,10,"ft0"],[1743,420,"0"],[1048,150,"ft0"],[1048,190,"ft0"],[1313,5,"0"],[1088,60,"4"],[1418,825,"ft0"],[1273,10,"1"],[1623,820,"2"],[1448,850,"3"],[1093,780,"ft0"],[1523,820,"ft0"],[1348,5,"1"],[1723,730,"7"],[1013,525,"0"],[1743,530,"3"],[1323,830,"ft1"],[1433,10,"0"],[1708,75,"0"],[1388,855,"ft0"],[963,535,"6"],[1528,10,"ft0"],[1733,155,"4"],[1213,10,"ft0"],[1483,10,"7"],[1593,820,"3"],[1733,560,"ft1"],[1478,870,"5"],[1598,0,"4"],[1748,630,"ft0"],[1353,825,"4"],[1043,240,"ft2"],[1738,125,"4"],[973,345,"6"],[1403,5,"2"],[1233,835,"3"],[1108,25,"6"],[1008,340,"4"],[1698,45,"2"],[1748,290,"3"],[1038,615,"4"],[1178,5,"ft2"],[1243,10,"ft1"],[1063,735,"0"],[1653,815,"5"],[1143,830,"ft1"],[1683,795,"7"],[1708,765,"5"],[1736,12,"7"],[1697,14,"0"],[1665,10,"1"],[1058,13,"2"],[1033,3,"ft1"],[986,4,"3"],[1739,38,"2"],[1025,39,"ft1"],[995,34,"5"],[966,31,"3"],[1035,74,"4"],[995,64,"2"],[961,62,"5"],[1734,96,"0"],[1024,104,"4"],[986,104,"3"],[968,128,"4"],[989,160,"5"],[955,164,"ft1"],[962,194,"ft2"],[988,220,"7"],[955,221,"0"],[994,252,"4"],[998,278,"ft2"],[962,280,"2"],[995,309,"3"],[968,308,"5"],[993,571,"4"],[960,579,"ft2"],[991,602,"ft0"],[993,634,"6"],[956,642,"0"],[995,664,"3"],[955,666,"1"],[1024,698,"0"],[988,699,"1"],[961,701,"1"],[1028,725,"2"],[987,727,"1"],[1021,756,"1"],[995,756,"ft1"],[970,751,"7"],[1050,790,"2"],[1003,783,"ft1"],[970,787,"2"],[1739,821,"4"],[1082,812,"6"],[1028,819,"4"],[988,813,"1"],[960,823,"0"],[1705,848,"2"]];
var skB = [],
  skP = [],
  skTr = [],
  skPt = [],
  skDead = [],
  skForce = "";
/* 둥지는 빨강 슬라임 초원 동쪽으로 옮김 (SLR만큼 밀어서): 좌표표는 예전 초원(0,0) 기준 그대로 */
SKTREE.forEach(function (t) {
  trees.push([t[0] + SLR.x, t[1] + SLR.y, /^ft/.test(t[2]) ? t[2] : +t[2], 0, 10]);
});
DEC.push([SLR.x + 1110, SLR.y + 378, "torch"], [SLR.x + 1110, SLR.y + 502, "torch"]);
function skInit(m) {
  m.st = "idle";
  m.tm = 0;
  m.tT = 1;
  m.cdJ = 2;
  m.cdD = 4.5;
  m.cdB = 9;
  m.cdT = 6;
  m.gcd = 1.5;
  m.enr = false;
  m.alt = 0;
  m.hide = false;
  m.fc = -1;
  m.dn = 0;
  m.tr = 0;
  m.tc = 0;
  m.ddx = -1;
  m.ddy = 0;
  m.jx = m.x;
  m.jy = m.y;
  m.sx = m.x;
  m.sy = m.y;
}
function skHit(m, x, y, pad) {
  var a = (x - m.x) / (62 + pad),
    b = (y - (m.y - 28)) / (46 + pad);
  return a * a + b * b < 1;
}
function skClear() {
  skB = [];
  skP = [];
  skTr = [];
  skPt = [];
}
function skSet(m, st, d) {
  m.st = st;
  m.tT = m.tm = d;
}
function skClampX(m, x) {
  var z = SZ.sk;
  return Math.max(z.x + m.r + 2, Math.min(z.x + z.w - m.r - 2, x));
}
function skClampY(m, y) {
  var z = SZ.sk;
  return Math.max(z.y + m.r + 2, Math.min(z.y + z.h - m.r - 2, y));
}
function skJT(m) {
  m.jx = skClampX(m, P.x);
  m.jy = skClampY(m, P.y);
}
function skAim(m) {
  var dx = P.x - m.x,
    dy = P.y - m.y,
    d = Math.hypot(dx, dy) || 1;
  m.ddx = dx / d;
  m.ddy = dy / d;
}
function skSplash(x, y, n, c) {
  for (var i = 0; i < n; i++) {
    var a = Math.random() * 6.28,
      s = rnd(60, 170);
    skPt.push({
      x: x,
      y: y,
      z: rnd(10, 40),
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s * 0.6,
      vz: rnd(120, 260),
      t: rnd(0.5, 0.8),
      c: c || (Math.random() < 0.5 ? "#9a5fd6" : "#c79bf0"),
      s: Math.random() < 0.5 ? 3 : 4,
    });
  }
}
function skDust(x, y) {
  skPt.push({
    x: x,
    y: y,
    z: 0,
    vx: rnd(-30, 30),
    vy: rnd(-10, 10),
    vz: rnd(80, 160),
    t: 0.5,
    c: Math.random() < 0.5 ? "#7a5a3a" : "#a68456",
    s: 3,
  });
}
function skPick(m, d) {
  if (skForce) {
    var f = skForce;
    skForce = "";
    return f;
  }
  var L = [];
  if (m.cdJ <= 0) L.push(["j", d > 90 ? 3 : 2]);
  if (m.cdD <= 0) L.push(["d", d > 160 ? 4 : 1]);
  if (m.cdB <= 0) L.push(["b", 2]);
  if (m.cdT <= 0) L.push(["t", d > 140 ? 3 : 1.5]);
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
function skStart(m, c) {
  var en = m.enr;
  m.gcd = en ? 0.9 : 1.4;
  if (c === "j") {
    m.cdJ = en ? 4.2 : 5.6;
    m.jj = en ? 1 : 0; /* 분노: 착지하자마자 한 번 더 점프 */
    skSet(m, "j0", en ? 0.5 : 0.7);
  } else if (c === "d") {
    m.cdD = en ? 3.4 : 4.9;
    m.dn = en ? 3 : 2;
    skAim(m);
    skSet(m, "d0", en ? 0.7 : 0.95);
  } else if (c === "b") {
    m.cdB = en ? 6.8 : 9;
    skSet(m, "b0", 0.7);
  } else {
    m.cdT = en ? 4.5 : 6;
    m.dn = en ? 6 : 4;
    skSet(m, "t0", 0.6);
  }
}
function skThrow(m, i) {
  var tx = P.x,
    ty = P.y;
  if (i > 0) {
    var a = Math.random() * 6.28,
      r = rnd(40, 95);
    tx += Math.cos(a) * r;
    ty += Math.sin(a) * r * 0.7;
  }
  skB.push({
    sx: m.x + m.fc * 36,
    sy: m.y,
    tx: skClampX(m, tx),
    ty: skClampY(m, ty),
    t: 0,
    T: 1,
    R: 40,
    dmg: Math.round(m.dmg * 0.6),
    pl: m.enr ? 6 : 5,
    k: i % 3,
    sp: rnd(-1, 1),
  });
}
function skAI(m, dt, pin, d, dx, dy) {
  var en = m.enr,
    sp,
    p;
  if (m.hp < m.max * 0.5 && !m.enr) {
    m.enr = en = true;
    fx.push({ x: m.x, y: m.y - 130, t: 2.2, s: "킹 슬라임이 분노했다!", c: "#e0a0ff" });
    shk = Math.max(shk, 10);
  }
  m.cdJ -= dt;
  m.cdD -= dt;
  m.cdB -= dt;
  m.cdT -= dt;
  m.gcd -= dt;
  m.vx = 0;
  m.vy = 0;
  if (!pin) {
    if (m.st !== "idle") {
      m.st = "idle";
      m.alt = 0;
      m.hide = false;
    }
    bossIdleHeal(m, dt); /* 아무도 방에 없을 때만 천천히 회복 (net.js) */
    if (m.hp >= m.max) m.enr = false;
    var hx = SKX - m.x,
      hy = SKY - m.y,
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
    if (Math.abs(dx) > 10) m.fc = dx < 0 ? -1 : 1;
    if (m.gcd <= 0) {
      var c = skPick(m, d);
      if (c) {
        skStart(m, c);
        return;
      }
    }
    if (d > 120) {
      sp = m.sp * (en ? 1.3 : 1);
      m.vx = (dx / d) * sp;
      m.vy = (dy / d) * sp;
      bossMove(m, dt);
    }
    return;
  }
  m.tm -= dt;
  p = 1 - Math.max(0, m.tm) / m.tT;
  var st = m.st,
    R;
  /* 1. 점프 내려찍기: 웅크림 → 플레이어를 따라 날아올라 → 착지 충격 */
  if (st === "j0") {
    m.fc = dx < 0 ? -1 : 1;
    if (m.tm <= 0) {
      m.sx = m.x;
      m.sy = m.y;
      skJT(m);
      m.hide = true;
      skSet(m, "j1", en ? 1.05 : 1.1);
    }
  } else if (st === "j1") {
    if (p < (m.enr ? 0.35 : 0.4)) skJT(m);
    var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    m.x = m.sx + (m.jx - m.sx) * e;
    m.y = m.sy + (m.jy - m.sy) * e;
    m.alt = Math.sin(Math.PI * Math.min(1, p)) * 150;
    if (Math.abs(m.jx - m.sx) > 8) m.fc = m.jx < m.sx ? -1 : 1;
    if (m.tm <= 0) {
      m.x = m.jx;
      m.y = m.jy;
      m.alt = 0;
      m.hide = false;
      R = en ? 102 : 96;
      rings.push({ x: m.x, y: m.y + 10, r: R, t: 0.5, T: 0.5, c: "200,120,255" });
      shk = Math.max(shk, 11);
      bHitAll(function (x, y) { return inEll(x, y + 12, m.x, m.y + 10, R * 0.88, R * 0.55 * 0.88); }, Math.round(m.dmg * 1.3)); // prettier-ignore
      skSplash(m.x, m.y, 14);
      skSet(m, "j2", 0.32);
    }
  } else if (st === "j2") {
    if (m.tm <= 0) skSet(m, "j3", 0.35);
  } else if (st === "j3") {
    if (m.tm <= 0) {
      if (m.jj > 0) {
        m.jj--;
        skSet(m, "j0", 0.45);
      } else skSet(m, "j4", en ? 0.3 : 0.5);
    }
  }
  /* 2. 돌진: 조준(경고선) → 직선 돌진, 몸통 박치기 + 넉백 (분노 시 2연속) */
  else if (st === "d0") {
    if (p < 0.65) skAim(m);
    m.fc = m.ddx < 0 ? -1 : 1;
    if (m.tm <= 0) {
      m.hitL = {};
      skSet(m, "d1", 0.9);
    }
  } else if (st === "d1") {
    sp = en ? 560 : 490;
    var ox = m.x,
      oy = m.y;
    m.vx = m.ddx * sp;
    m.vy = m.ddy * sp;
    bossMove(m, dt, 1);
    var mvd = Math.hypot(m.x - ox, m.y - oy);
    m.tr -= dt;
    if (m.tr <= 0) {
      m.tr = 0.05;
      skTr.push({
        x: m.x - m.ddx * 50 + rnd(-8, 8),
        y: m.y + 10 + rnd(-5, 5),
        t: 1.6,
        T: 1.6,
        s: rnd(0.45, 0.8),
      });
    }
    /* 돌진 몸통: 돌진 방향 기준 직사각형 (한 번 돌진에 한 사람당 한 번) */
    bHitAll(
      function (x, y) {
        var rx = x - m.x,
          ry = y - m.y;
        return Math.abs(rx * m.ddx + ry * m.ddy) < 52 && Math.abs(ry * m.ddx - rx * m.ddy) < 24;
      },
      m.dmg,
      0,
      [m.ddx * 8, m.ddy * 8, 6],
      (m.hitL = m.hitL || {}),
    );
    var wall = mvd < sp * dt * 0.35;
    if (m.tm <= 0 || wall) {
      if (wall) {
        shk = Math.max(shk, 6);
        skSplash(m.x + m.ddx * 40, m.y, 8);
      }
      m.dn--;
      if (m.dn > 0) {
        skAim(m);
        skSet(m, "d0", 0.5);
      } else skSet(m, "d2", en ? 0.35 : 0.55);
    }
  }
  /* 3. 잠복 기습: 땅속으로 → 플레이어 발밑까지 추적 → 경고 후 솟구치기 */
  else if (st === "b0") {
    if (m.tm <= 0) {
      m.hide = true;
      skSet(m, "b1", en ? 1.6 : 2);
    }
  } else if (st === "b1") {
    sp = en ? 145 : 125;
    if (d > 6) {
      m.vx = (dx / d) * sp;
      m.vy = (dy / d) * sp;
      m.fc = dx < 0 ? -1 : 1;
      bossMove(m, dt);
    }
    m.tr -= dt;
    if (m.tr <= 0) {
      m.tr = 0.07;
      skDust(m.x + rnd(-26, 26), m.y + 12 + rnd(-6, 6));
    }
    if (m.tm <= 0) skSet(m, "b2", en ? 0.8 : 0.85);
  } else if (st === "b2") {
    if (Math.random() < 0.5) skDust(m.x + rnd(-40, 40), m.y + 12 + rnd(-14, 14));
    if (m.tm <= 0) {
      m.hide = false;
      R = en ? 88 : 84;
      rings.push({ x: m.x, y: m.y + 10, r: R, t: 0.45, T: 0.45, c: "200,120,255" });
      shk = Math.max(shk, 10);
      bHitAll(function (x, y) { return inEll(x, y + 12, m.x, m.y + 10, R * 0.88, R * 0.6 * 0.88); }, Math.round(m.dmg * 1.5)); // prettier-ignore
      skSplash(m.x, m.y, 12);
      for (var j = 0; j < 10; j++) skDust(m.x + rnd(-50, 50), m.y + 12);
      skSet(m, "b3", 0.42);
    }
  } else if (st === "b3") {
    if (m.tm <= 0) skSet(m, "b4", en ? 0.35 : 0.55);
  }
  /* 4. 슬라임 던지기: 포효 → 작은 슬라임을 포물선으로 투척, 떨어진 곳에 끈적한 점액(둔화) */
  else if (st === "t0") {
    m.fc = dx < 0 ? -1 : 1;
    if (m.tm <= 0) {
      m.tc = 0;
      skSet(m, "t1", m.dn * 0.25 + 0.25);
    }
  } else if (st === "t1") {
    m.fc = dx < 0 ? -1 : 1;
    m.tc -= dt;
    if (m.tc <= 0 && m.dn > 0) {
      m.tc = 0.25;
      m.dn--;
      skThrow(m, m.dn);
    }
    if (m.tm <= 0) skSet(m, "t2", en ? 0.35 : 0.55);
  }
  if ((st === "j4" || st === "d2" || st === "b4" || st === "t2") && m.tm <= 0) m.st = "idle";
}
function skTick(dt) {
  var i;
  for (i = 0; i < skB.length; i++) {
    var b = skB[i];
    b.t += dt;
    if (b.t >= b.T && !b.done) {
      b.done = true;
      rings.push({ x: b.tx, y: b.ty, r: b.R, t: 0.35, T: 0.35, c: "190,120,255" });
      skSplash(b.tx, b.ty, 7);
      if (!P.dead && inEll(P.x, P.y + 12, b.tx, b.ty, b.R * 0.85, b.R * 0.6 * 0.85)) hurt(b.dmg);
      skP.push({ x: b.tx, y: b.ty, t: b.pl, T: b.pl });
    }
  }
  skB = skB.filter(function (b) {
    return !b.done;
  });
  for (i = 0; i < skP.length; i++) {
    var q = skP[i];
    q.t -= dt;
    if (!P.dead && q.t > 0.4 && inEll(P.x, P.y + 10, q.x, q.y + 2, 36, 15)) applySlow(0.4);
  }
  skP = skP.filter(function (q) {
    return q.t > 0;
  });
  skTr.forEach(function (r) {
    r.t -= dt;
  });
  skTr = skTr.filter(function (r) {
    return r.t > 0;
  });
  skPt.forEach(function (s) {
    s.t -= dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vz -= 600 * dt;
    s.z = Math.max(0, s.z + s.vz * dt);
  });
  skPt = skPt.filter(function (s) {
    return s.t > 0;
  });
  skDead.forEach(function (c) {
    c.t += dt;
  });
  skDead = skDead.filter(function (c) {
    return c.t < 7;
  });
}
function skDie(m) {
  skDead.push({ x: m.x, y: m.y, t: 0, fl: m.fc < 0 });
  skB = [];
  skP = [];
  fx.push({ x: m.x, y: m.y - 110, t: 2.6, s: "킹 슬라임 처치!", c: "#e2c4ff" });
  shk = 12;
  skSplash(m.x, m.y, 20);
}
/* --- 그리기 --- */
function skFr(k, x, y, fl, sx, sy, al, rot) {
  var f = SKF[k],
    A = IMG.sk_atlas;
  if (!f || !A || !A.complete || !A.naturalWidth) return;
  g.save();
  g.globalAlpha = al == null ? 1 : al;
  g.translate(Math.round(x), Math.round(y));
  if (rot) g.rotate(rot);
  g.scale(fl ? -(sx || 1) : sx || 1, sy || 1);
  g.drawImage(A, f[0], f[1], f[2], f[3], -f[4], -f[5], f[2], f[3]);
  g.restore();
}
function drawSK(m) {
  var t = performance.now(),
    st = m.st,
    k = "idle",
    sx = 1,
    sy = 1,
    gy = m.y + 12,
    al = m.flash > 0 ? 0.65 : 1,
    q,
    ox = 0;
  if (st === "j1") return;
  if (st === "b1" || st === "b2") {
    var sh2 = st === "b2" ? 1 + 0.25 * (1 - m.tm / m.tT) : 1;
    g.fillStyle = "rgba(58,38,24,.55)";
    g.beginPath();
    g.ellipse(m.x, gy - 2, 44 * sh2, 13 * sh2, 0, 0, 6.28);
    g.fill();
    g.fillStyle = "rgba(120,90,60,.5)";
    g.beginPath();
    g.ellipse(m.x, gy - 5, 30 * sh2, 7 * sh2, 0, 0, 6.28);
    g.fill();
    if (st === "b1") skFr("under", m.x, gy + 26, m.fc < 0, 0.85, 0.8, 0.8 * al);
    return;
  }
  g.fillStyle = "rgba(0,0,0,.28)";
  g.beginPath();
  g.ellipse(m.x, gy - 2, 62, 15, 0, 0, 6.28);
  g.fill();
  if (m.enr && st !== "b1" && st !== "b2")
    glow(m.x, m.y - 34, 110, "190,60,255", 0.18 + 0.06 * Math.sin(t / 140));
  if (st === "idle") {
    var mv = Math.abs(m.vx) + Math.abs(m.vy) > 8,
      w = Math.sin(t / (mv ? 110 : 260));
    k = mv && Math.floor(t / 260) % 2 ? "stop" : "idle";
    sx = 1 + w * (mv ? 0.07 : 0.035);
    sy = 1 - w * (mv ? 0.07 : 0.035);
  } else if (st === "j0") {
    k = "coil";
    q = 1 - m.tm / m.tT;
    sx = 1 + 0.12 * q;
    sy = 1 - 0.14 * q;
  } else if (st === "j2") k = "impact";
  else if (st === "j3") k = "recoil";
  else if (st === "j4") k = "recover";
  else if (st === "d0") {
    k = "stop";
    q = 1 - m.tm / m.tT;
    sx = 1 + 0.08 * q;
    sy = 1 - 0.08 * q;
    ox = Math.sin(t / 25) * q * 2;
  } else if (st === "d1") k = Math.floor(t / 90) % 2 ? "dash1" : "dash2";
  else if (st === "d2") {
    k = "stop";
    q = m.tm / m.tT;
    sx = 1 - 0.1 * q;
    sy = 1 + 0.1 * q;
  } else if (st === "b0") {
    k = "sink";
    ox = Math.sin(t / 30) * 2;
  } else if (st === "b3") k = "burst";
  else if (st === "b4") k = "roar";
  else if (st === "t0") k = "roar";
  else if (st === "t1") k = Math.floor(t / 100) % 2 ? "roar" : "recover";
  else if (st === "t2") k = "recover";
  skFr(k, m.x + ox, gy, m.fc < 0, sx, sy, al);
}
function skEll(x, y, R, ry, p, fill, line) {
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
function drawSKFx(t) {
  if (Math.abs(P.x - SLR.x - 1098) < 560 && Math.abs(P.y - SLR.y - 436) < 380) {
    var ox = SLR.x,
      oy = SLR.y;
    glow(1110 + ox, 350 + oy, 46 * (0.9 + 0.1 * Math.sin(t / 120)), "110,190,255", 0.28);
    glow(1110 + ox, 474 + oy, 46 * (0.9 + 0.1 * Math.sin(t / 127)), "110,190,255", 0.28);
    g.textAlign = "center";
    g.font = "12px DungGeunMo, sans-serif";
    g.lineWidth = 3;
    g.strokeStyle = "rgba(0,0,0,.7)";
    g.fillStyle = "#e6b8ff";
    g.strokeText("⚠ 킹 슬라임의 둥지", 1038 + ox, 350 + oy);
    g.fillText("⚠ 킹 슬라임의 둥지", 1038 + ox, 350 + oy);
  }
  skDead.forEach(function (c) {
    var i = Math.min(7, Math.floor(c.t / 0.28)),
      a = c.t > 5.5 ? Math.max(0, (7 - c.t) / 1.5) : 1;
    skFr("d" + i, c.x, c.y + 12, c.fl, 1, 1, a);
  });
  skP.forEach(function (q) {
    var a = Math.min(1, q.t / 1) * 0.95,
      s = 1.25 + 0.1 * Math.min(1, (q.T - q.t) * 4);
    skFr("goo", q.x, q.y + 12, false, s, s, a);
  });
  skTr.forEach(function (r) {
    skFr("goo", r.x, r.y, false, r.s, r.s, Math.min(1, (r.t / r.T) * 1.3) * 0.75);
  });
  mobs.forEach(function (m) {
    if (m.type !== "sking" || m.dead) return;
    var p = 1 - Math.max(0, m.tm) / m.tT,
      R;
    if (m.st === "j1") {
      R = m.enr ? 102 : 96;
      skEll(
        m.jx,
        m.jy + 10,
        R,
        R * 0.55,
        p,
        "rgba(190,70,255," + (0.08 + 0.2 * p) + ")",
        "rgba(235,170,255,.9)",
      );
      var sh = 1 - (0.45 * m.alt) / 150;
      g.fillStyle = "rgba(0,0,0," + (0.18 + 0.12 * (1 - m.alt / 150)) + ")";
      g.beginPath();
      g.ellipse(m.x, m.y + 10, 62 * sh, 15 * sh, 0, 0, 6.28);
      g.fill();
    } else if (m.st === "d0") {
      var L = (m.enr ? 560 : 490) * 0.9,
        a = Math.atan2(m.ddy, m.ddx);
      g.save();
      g.translate(m.x, m.y + 8);
      g.rotate(a);
      var gr = g.createLinearGradient(0, 0, L, 0);
      gr.addColorStop(0, "rgba(200,80,255," + (0.15 + 0.3 * p) + ")");
      gr.addColorStop(1, "rgba(200,80,255,0)");
      g.fillStyle = gr;
      g.fillRect(0, -26, L, 52);
      g.strokeStyle = "rgba(240,190,255," + (0.4 + 0.5 * p) + ")";
      g.lineWidth = 3;
      for (var c = 0; c < 4; c++) {
        var cx = 40 + c * 48 + ((t / 6) % 48);
        g.beginPath();
        g.moveTo(cx, -12);
        g.lineTo(cx + 12, 0);
        g.lineTo(cx, 12);
        g.stroke();
      }
      g.restore();
    } else if (m.st === "b2") {
      R = m.enr ? 88 : 84;
      skEll(
        m.x,
        m.y + 10,
        R,
        R * 0.6,
        p,
        "rgba(255,60,120," + (0.1 + 0.22 * p) + ")",
        "rgba(255,170,210,.95)",
      );
    }
  });
  skB.forEach(function (b) {
    var p = Math.min(1, b.t / b.T);
    skEll(
      b.tx,
      b.ty,
      b.R,
      b.R * 0.6,
      p,
      "rgba(190,70,255," + (0.08 + 0.18 * p) + ")",
      "rgba(235,170,255,.85)",
    );
    var bx = b.sx + (b.tx - b.sx) * p,
      by = b.sy + (b.ty - b.sy) * p;
    g.fillStyle = "rgba(0,0,0,.22)";
    g.beginPath();
    g.ellipse(bx, by + 10, 12, 4, 0, 0, 6.28);
    g.fill();
  });
}
function drawSKTop() {
  var t = performance.now();
  mobs.forEach(function (m) {
    if (m.type !== "sking" || m.st !== "j1") return;
    var p = 1 - Math.max(0, m.tm) / m.tT,
      fl = m.fc < 0,
      k = p < 0.45 ? "leap" : "fly",
      rot = p < 0.45 ? 0 : ((fl ? -1 : 1) * 0.55 * (p - 0.45)) / 0.55;
    if (m.enr) glow(m.x, m.y - m.alt - 30, 100, "190,60,255", 0.16);
    skFr(k, m.x, m.y + 12 - m.alt, fl, 1, 1, m.flash > 0 ? 0.65 : 1, rot);
  });
  skB.forEach(function (b) {
    var p = Math.min(1, b.t / b.T),
      x = b.sx + (b.tx - b.sx) * p,
      y = b.sy + (b.ty - b.sy) * p,
      z = 60 * (1 - p) + Math.sin(Math.PI * p) * 130,
      s = 1.1 + 0.15 * Math.sin(t / 60 + b.k);
    skFr("mini" + b.k, x, y + 12 - z, b.sp < 0, s, 2.2 - s, 1, b.sp * p * 3);
  });
  skPt.forEach(function (s) {
    g.fillStyle = s.c;
    g.globalAlpha = Math.min(1, s.t * 3);
    g.fillRect(Math.round(s.x), Math.round(s.y - s.z), s.s, s.s);
  });
  g.globalAlpha = 1;
}
