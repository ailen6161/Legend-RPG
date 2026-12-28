"use strict";
/* ===== 몬스터가 생기는 자리 (유저 2026.12.24 "맵에 몬스터 골고루 뜨게, 갑자기 툭 뜨는 게 아니라 빨간색 동그라미로 표시되고 좀 있다가",
   "산 지형 구석탱이는 스폰 안 되게") =====
   - 자리: 사냥터를 16px 칸으로 재서(spGrid) 야영지 쪽에서 넓은 길로 이어지고 둘레가 트인 칸만 씀 → 구석 · 좁은 틈에는 안 생김.
     그중 다른 몬스터와 가장 멀고 사람 바로 옆이 아닌 칸을 고름(spPlace) → 골고루.
   - 다시 생길 때: 처치 SP_WAIT초 뒤 빨간 동그라미 → SP_SHOW초 뒤 등장. 합치면 예전과 같은 3초.
     동그라미 동안 몬스터는 이미 있지만 숨어 있음(m.born 남은 시간, m.hide) → 맞지도 때리지도 않음.
   - 멀티: 호스트만 만들고 묶음의 nb([nid, 남은 시간 × 10])로 알림. 호스트가 아니면 만들지 않음(예전엔 잠깐 떴다 사라졌음).
     맡은 사람이 나가 마릿수가 모자라면 새 호스트가 채움(SP_N). */
var SP_WAIT = 1.5,
  SP_SHOW = 1.5,
  SP_C = 16 /* 재는 칸 크기 */,
  SP_OPEN = 0.62 /* 둘레 176px 네모 안에서 걸을 수 있는 칸의 비율이 이보다 작으면 구석 */,
  SP_BIG = 150 /* 이보다 작은 빈터에는 안 생김 (16px 칸 수, 약 200 × 200px) */,
  SP_FAR = 130; /* 사람과 이만큼 떨어진 곳에 */
var SPQ = [] /* 다시 생길 차례 {t 종류, at 시각} */,
  SP_N = null /* 종류마다 원래 마릿수 */,
  SPG = {} /* 활동 범위 키 → 쓸 수 있는 칸 */,
  SPJ = {} /* 걸을 수 있는 칸 표 (몬스터 길 찾기 steer.js도 씀) */,
  SPR_Q = [] /* 처음 배치를 골고루 할 활동 범위 */,
  spChk = 0;

/* 이어진 칸끼리 번호 붙이기: l 칸마다 번호(0 = 막힘), n 번호마다 칸 수 */
function spLabel(g1, nx) {
  var l = new Int32Array(g1.length),
    n = [0],
    st = [];
  function go(p, k) {
    if (g1[p] && !l[p]) {
      l[p] = k;
      st.push(p);
    }
  }
  for (var i = 0; i < g1.length; i++) {
    if (!g1[i] || l[i]) continue;
    var k = n.length,
      c = 0;
    go(i, k);
    while (st.length) {
      var p = st.pop();
      c++;
      if (p % nx > 0) go(p - 1, k);
      if (p % nx < nx - 1) go(p + 1, k);
      if (p >= nx) go(p - nx, k);
      if (p + nx < g1.length) go(p + nx, k);
    }
    n.push(c);
  }
  return { l: l, n: n };
}
/* 걸을 수 있는 칸 재기: 한 프레임에 2ms씩 나눠서(순간 멈칫하지 않게). all이면 남은 것을 한꺼번에 */
function spScan(k, all) {
  var z = SZ[k],
    J = SPJ[k];
  if (!J) {
    J = SPJ[k] = { nx: Math.floor(z.w / SP_C), ny: Math.floor(z.h / SP_C), j: 0 };
    J.ok = new Uint8Array(J.nx * J.ny);
  }
  var t0 = performance.now();
  while (J.j < J.ny && (all || performance.now() - t0 < 2)) {
    for (var i = 0; i < J.nx; i++)
      J.ok[J.j * J.nx + i] = mobBlocked(z.x + i * SP_C + 8, z.y + J.j * SP_C + 8, 14) ? 0 : 1;
    J.j++;
  }
  return J.j >= J.ny;
}
/* 걸을 수 있는 칸 덩어리(J.walk)와 넓은 길 덩어리(J.big) 번호 붙이기. 한 번 부를 때 하나씩, 다 되면 true */
function spLump(J) {
  if (J.big) return true;
  if (!J.walk) {
    J.walk = spLabel(J.ok, J.nx);
    return false;
  }
  var nx = J.nx,
    ny = J.ny,
    ok = J.ok,
    wide = new Uint8Array(nx * ny);
  /* 넓은 길: 둘레 8칸이 모두 비어 있는 칸 */
  for (var j = 1; j < ny - 1; j++)
    for (var i = 1; i < nx - 1; i++) {
      var p = j * nx + i;
      wide[p] =
        ok[p] &&
        ok[p - 1] &&
        ok[p + 1] &&
        ok[p - nx] &&
        ok[p - nx - 1] &&
        ok[p - nx + 1] &&
        ok[p + nx] &&
        ok[p + nx - 1] &&
        ok[p + nx + 1];
    }
  J.big = spLabel(wide, nx);
  return true;
}
/* 활동 범위 하나를 재서 {f: 바닥 자리, u: 산 고원 위 자리}. 구역마다 한 번 */
function spGrid(k) {
  if (SPG[k]) return SPG[k];
  spScan(k, 1);
  var z = SZ[k],
    J = SPJ[k],
    nx = J.nx,
    ny = J.ny,
    ok = J.ok,
    out = { f: [], u: [] },
    i,
    j,
    c;
  while (!spLump(J));
  /* 걸어서 이어지는 가장 큰 덩어리(구름 섬은 다리가 좁아도 이어짐) 안에서, 넓은 칸이 SP_BIG개 넘게 모인 곳만 (작은 구석은 뺌) */
  var walk = J.walk,
    big = J.big,
    top = 0;
  walk.n.forEach(function (c, i) {
    if (i && c > (walk.n[top] || 0)) top = i;
  });
  /* 둘레 11 × 11칸에서 걸을 수 있는 칸 수를 빨리 세기 위한 누적 합 */
  var sum = new Int32Array((nx + 1) * (ny + 1));
  for (j = 0; j < ny; j++)
    for (i = 0; i < nx; i++)
      sum[(j + 1) * (nx + 1) + i + 1] =
        ok[j * nx + i] + sum[j * (nx + 1) + i + 1] + sum[(j + 1) * (nx + 1) + i] - sum[j * (nx + 1) + i];
  function box(x, y) {
    var x0 = Math.max(0, x - 5),
      y0 = Math.max(0, y - 5),
      x1 = Math.min(nx, x + 6),
      y1 = Math.min(ny, y + 6);
    return (
      sum[y1 * (nx + 1) + x1] - sum[y0 * (nx + 1) + x1] - sum[y1 * (nx + 1) + x0] + sum[y0 * (nx + 1) + x0]
    );
  }
  var q = typeof dfZoneAt === "function" ? dfZoneAt(z.x + z.w / 2, z.y + z.h / 2) : null;
  if (q && !DF_HGT[q.k]) q = null;
  for (j = 0; j < ny; j++)
    for (i = 0; i < nx; i++) {
      if (!top || walk.l[j * nx + i] !== top || !(big.n[big.l[j * nx + i]] >= SP_BIG)) continue;
      c = box(i, j);
      var x = z.x + i * SP_C + 8,
        y = z.y + j * SP_C + 8,
        h = q ? dfHgt(q, x, y) : 0;
      if (h === 3 || (h === 0 && x < z.x + 120)) continue; /* 계단 위 · 야영지 바로 앞은 비움 */
      if (c / 121 < (h ? SP_OPEN - 0.12 : SP_OPEN)) continue; /* 고원 위는 좁아서 조금 덜 까다롭게 */
      (h ? out.u : out.f).push([x, y]);
    }
  return (SPG[k] = out);
}

/* 몬스터 하나를 좋은 자리로. ms = 멀리 떨어져야 할 다른 몬스터들 */
function spPlace(m, ms) {
  var G = spGrid(MT[m.type].z),
    L = m.hz > 0 ? G.u : G.f,
    ps = [],
    now = performance.now(),
    bd = -1,
    bx = 0,
    by = 0,
    i,
    k;
  if (!L.length) return;
  if (!P.dead) ps.push([P.x, P.y]);
  for (k in others) if (others[k] && now - others[k].last < 4000) ps.push([others[k].x, others[k].y]);
  for (var t = 0; t < 26; t++) {
    var c = L[(Math.random() * L.length) | 0],
      x = c[0] + rnd(-6, 6),
      y = c[1] + rnd(-6, 6),
      d = 1e9;
    if (mobBlocked(x, y, m.r + 4)) continue;
    for (i = 0; i < ms.length; i++) if (ms[i] !== m) d = Math.min(d, Math.hypot(ms[i].x - x, ms[i].y - y));
    for (i = 0; i < ps.length; i++) {
      var dp = Math.hypot(ps[i][0] - x, ps[i][1] - y);
      if (dp < SP_FAR) d *= dp / SP_FAR / 4; /* 딱 붙은 곳은 다른 데가 없을 때만 */
    }
    if (d > bd) {
      bd = d;
      bx = x;
      by = y;
    }
  }
  if (bd < 0) return;
  m.x = bx;
  m.y = by;
  m.px = m.py = undefined; /* 엘리트 높이 되돌리기(elite.js)가 예전 자리를 기억하지 않게 */
  if (m.eq) {
    var h = dfHgt(m.eq, bx, by);
    m.hz = h === 3 ? 0 : h;
  }
}
function spMates(z) {
  return mobs.filter(function (q) {
    return !q.dead && MT[q.type].z === z && !MT[q.type].boss;
  });
}
/* 구역에 처음 들어갈 때(또는 그 포탈 앞) 처음 배치를 골고루 (preload.js가 구역마다 한 번 부름, 칸을 다 잰 뒤 spSpread) */
var spPl0 = plZone;
plZone = function (z) {
  var first = !plDone[z.id];
  spPl0(z);
  if (!first) return;
  Object.keys(SZ).forEach(function (k) {
    var s = SZ[k],
      cx = s.x + s.w / 2,
      cy = s.y + s.h / 2;
    if (cx >= z.x && cx < z.x + z.w && cy >= z.y && cy < z.y + z.h && !/^(dg|du)$/.test(k)) SPR_Q.push(k);
  });
};
/* 한 프레임에 하나씩: 칸 재기 → 쓸 칸 고르기(spGrid) → 몬스터 두 마리씩 자리 잡기. 다 하면 true */
var spJob = null;
function spSpread(k) {
  if (!spScan(k)) return false;
  if (netHostOf(k) !== MY_ID) return true; /* 다른 사람이 이미 돌리고 있으면 그대로 */
  if (!SPG[k]) {
    if (spLump(SPJ[k])) spGrid(k);
    return false;
  }
  if (!spJob || spJob.k !== k) spJob = { k: k, l: spMates(k), done: [] };
  for (var n = 0; n < 2 && spJob.l.length;) {
    var m = spJob.l.shift();
    if (m.dead) continue;
    if (!MT[m.type].nor && !m.pvp && m.hp >= m.max && !(m.prov > 0)) {
      spPlace(m, spJob.done);
      n++;
    }
    spJob.done.push(m);
  }
  if (spJob.l.length) return false;
  spJob = null;
  return true;
}

/* ---------- 빨간 동그라미 → 등장 ---------- */
function spBorn(m, t) {
  m.born = t;
  m.bornT = Math.max(t, SP_SHOW);
  m.hide = true;
  m.vx = m.vy = 0;
}
/* core.js 몬스터 루프가 부름: 아직 동그라미면 true */
function spBornTick(m, dt) {
  m.born -= dt;
  m.vx = m.vy = 0;
  if (m.born > 0) return true;
  spShow(m);
  return false;
}
function spShow(m) {
  m.born = 0;
  m.bornD = 1; /* 한 번 나온 뒤에는 늦게 온 묶음 때문에 다시 숨지 않게 */
  m.hide = false;
  m.apT = performance.now();
  m.cd = Math.max(m.cd || 0, 0.5); /* 나오자마자 때리지 않게 */
}
function netRespawn(type) {
  if (MT[type].boss) return; /* 보스 재등장은 처치 시각 기준 (net.js netBossTick) */
  SPQ.push({ t: type, at: performance.now() + SP_WAIT * 1000 });
}
function spCount() {
  var n = {};
  mobs.forEach(function (m) {
    if (!m.dead) n[m.type] = (n[m.type] || 0) + 1;
  });
  return n;
}
function spMake(t) {
  var n = mobs.length;
  spawn(t);
  var m = mobs[n];
  if (!m) return;
  spPlace(m, spMates(MT[t].z));
  spBorn(m, SP_SHOW);
}
function spTick() {
  var now = performance.now(),
    n = null;
  if (!SP_N) {
    SP_N = {};
    n = spCount();
    for (var k in n) if (!MT[k].boss && !MT[k].nor && k !== "duelp") SP_N[k] = n[k];
    return;
  }
  if (SPR_Q.length && spSpread(SPR_Q[0])) SPR_Q.shift();
  if (SPQ.length && SPQ[0].at <= now) {
    n = spCount();
    while (SPQ.length && SPQ[0].at <= now) {
      var t = SPQ.shift().t;
      if (netHostOf(MT[t].z) !== MY_ID || (n[t] || 0) >= SP_N[t]) continue;
      n[t] = (n[t] || 0) + 1;
      spMake(t);
    }
  }
  if (now - spChk < 1000) return;
  spChk = now;
  n = spCount();
  SPQ.forEach(function (q) {
    n[q.t] = (n[q.t] || 0) + 1;
  });
  for (var t2 in SP_N)
    if ((n[t2] || 0) < SP_N[t2] && netHostOf(MT[t2].z) === MY_ID)
      for (var i = n[t2] || 0; i < SP_N[t2]; i++) SPQ.push({ t: t2, at: now });
}
var spUpd0 = update;
update = function (dt) {
  spTick();
  spUpd0(dt);
};
/* 받은 묶음: 아직 동그라미인 몬스터 */
var spMob0 = NETH.mob;
NETH.mob = function (f, n, d) {
  spMob0(f, n, d);
  if (!d || !d.l) return;
  var nb = {};
  (d.nb || []).forEach(function (e) {
    nb[e[0]] = +e[1] || 0;
  });
  d.l.forEach(function (e) {
    var m = netById(e[0]);
    if (!m || MT[m.type].boss) return;
    if (nb[e[0]] > 0) {
      if (!(m.born > 0) && !m.bornD) spBorn(m, Math.min(SP_SHOW, nb[e[0]] / 10));
    } else if (m.born > 0) spShow(m);
  });
};
/* 묶음에 넣을 것 (net.js) */
function spNet(L) {
  var r = [];
  (L || []).forEach(function (m) {
    if (m.born > 0) r.push([m.nid, Math.ceil(m.born * 10)]);
  });
  return r.length ? r : undefined;
}

/* ---------- 그리기 ---------- */
var spEx0 = drawExtras;
drawExtras = function () {
  spEx0.apply(this, arguments);
  for (var i = 0; i < mobs.length; i++) {
    var m = mobs[i];
    if (!(m.born > 0) || Math.abs(m.x - CCX) > 600 || Math.abs(m.y - CCY) > 420) continue;
    var p = Math.max(0, Math.min(1, 1 - m.born / m.bornT)),
      r = Math.max(20, m.r * 1.35 + 6),
      y = m.y + 10;
    g.save();
    g.fillStyle = "rgba(225,35,35," + (0.18 + 0.1 * p) + ")";
    g.beginPath();
    g.ellipse(m.x, y, r, r * 0.5, 0, 0, 6.28);
    g.fill();
    g.fillStyle = "rgba(235,35,35," + (0.24 + 0.2 * p) + ")";
    g.beginPath();
    g.ellipse(m.x, y, r * p, r * 0.5 * p, 0, 0, 6.28);
    g.fill();
    g.strokeStyle = "rgba(255,60,55," + (0.6 + 0.35 * p) + ")";
    g.lineWidth = 1.5;
    g.beginPath();
    g.ellipse(m.x, y, r, r * 0.5, 0, 0, 6.28);
    g.stroke();
    g.restore();
  }
};
/* 막 나온 몬스터는 0.25초 동안 서서히 진해짐 (core.js draw) */
function spFade(m) {
  if (!m.apT) return 1;
  var a = (performance.now() - m.apT) / 250;
  if (a >= 1) m.apT = 0;
  return Math.max(0.05, Math.min(1, a));
}
