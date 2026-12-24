"use strict";
/* ===== 벽에 걸리면 비껴 가기 · 몬스터가 돌아서 쫓아오기 (유저 2026.12.24 "벽에 박으면 약간 보정해서 옆으로 갈 수 있게",
   "몬스터도 벽에 막히면 약간 옆으로 이동해서 따라가고") =====
   - 사람(walkP): 거의 못 움직였으면 ① 방향을 조금 틀어 보고(비스듬한 벽) ② 옆으로 WY_S 안에 빠질 틈이 있으면 그쪽으로 미끄러짐(모서리).
     넓은 벽 가운데를 정면으로 밀면 그대로 멈춤.
   - 몬스터(wyDir): 곧장 가는 길이 트였으면 곧장, 막혔으면 spawn.js가 잰 칸(SPJ) 위에서 사람까지의 거리(wyField)를 따라 돌아감.
     몸이 모서리에 걸리면 사람과 같은 방식으로 미끄러짐(wyStep). 계산은 그 구역을 맡은 화면(호스트)에서만. */
var WY_A = [0.45, 0.9] /* 틀어 보는 각도 */,
  WY_S = 34 /* 모서리 보정: 옆으로 이만큼 안에 틈이 있으면 */,
  WY_K = 0.35 /* 한 번 고른 쪽을 지키는 시간(초) */,
  WY_T = 250 /* 거리 표를 다시 만드는 간격(ms) */,
  WY_W = 0.4 /* 걸렸는지 보는 간격(초) */,
  WYF = {} /* 구역+높이+사람 → 거리 표 */,
  wyFr = 0;

/* 일반 몬스터가 벽에 부딪히는 몸 크기: 사람(P.r 14)이 지나가는 틈은 몬스터도 지나감 (그리핀 · 게는 22라 틈에서 걸렸음) */
function wyR(m) {
  return Math.min(m.r, 14);
}
/* 막혔을 때 한 걸음 옆으로. 움직였으면 true. o.wyS = 지난번 고른 쪽(왔다 갔다 하지 않게) */
function wySlide(o, dx, dy, B, r) {
  var L = Math.hypot(dx, dy),
    sd = o.wyS || 1,
    i,
    s;
  if (!L) return false;
  for (i = 0; i < 4; i++) {
    s = i & 1 ? -sd : sd;
    var a = WY_A[i >> 1] * s,
      nx = o.x + (dx * Math.cos(a) - dy * Math.sin(a)) * 0.85,
      ny = o.y + (dx * Math.sin(a) + dy * Math.cos(a)) * 0.85;
    if (!B(nx, ny, r)) {
      o.x = nx;
      o.y = ny;
      o.wyS = s;
      return true;
    }
  }
  var ux = dx / L,
    uy = dy / L,
    no = {};
  for (var k = 4; k <= WY_S; k += 5)
    for (i = 0; i < 2; i++) {
      s = i ? -sd : sd;
      if (no[s]) continue;
      var qx = o.x - uy * s * k,
        qy = o.y + ux * s * k;
      if (B(qx, qy, r)) no[s] = 1;
      else if (!B(qx + ux * 7, qy + uy * 7, r)) {
        nx = o.x - uy * s * L * 0.85;
        ny = o.y + ux * s * L * 0.85;
        if (B(nx, ny, r)) return false;
        o.x = nx;
        o.y = ny;
        o.wyS = s;
        return true;
      }
    }
  return false;
}
/* 가로 · 세로 따로 움직이고, 가려던 쪽으로 거의 못 갔으면 비껴 감 */
function wyGo(o, dx, dy, B, r) {
  var L = Math.hypot(dx, dy),
    x0 = o.x,
    y0 = o.y;
  if (!L) return;
  if (!B(o.x + dx, o.y, r)) o.x += dx;
  if (!B(o.x, o.y + dy, r)) o.y += dy;
  if ((o.x - x0) * dx + (o.y - y0) * dy >= L * L * 0.3) return;
  /* 두 번 움직여 빨라지지 않게 처음 자리에서 다시. 비껴 갈 곳이 없으면 조금 움직인 그대로 */
  var x1 = o.x,
    y1 = o.y;
  o.x = x0;
  o.y = y0;
  if (!wySlide(o, dx, dy, B, r)) {
    o.x = x1;
    o.y = y1;
  }
}
/* 내 걸음 (core.js update) */
function walkP(dx, dy) {
  wyGo(P, dx, dy, blocked, P.r);
}
/* 몬스터 m이 (x, y)에 못 서나: 활동 범위 밖 · 벽 · 산에서는 처음 높이가 아닌 칸(계단도. elite.js가 되돌리면 제자리에 묶였음) */
function wyWall(m, x, y, r) {
  var z = m.z;
  return (
    x <= z.x ||
    x >= z.x + z.w ||
    y <= z.y ||
    y >= z.y + z.h ||
    mobBlocked(x, y, r) ||
    (!!m.eq && dfHgt(m.eq, x, y) !== (m.hz | 0))
  );
}
/* 쫓아가는 몬스터의 걸음 (core.js 몬스터 루프) */
function wyStep(m, dt, k) {
  var x0 = m.x,
    y0 = m.y,
    want = Math.hypot(m.vx, m.vy) * dt * k;
  wyGo(
    m,
    m.vx * dt * k,
    m.vy * dt * k,
    function (x, y, r) {
      return wyWall(m, x, y, r);
    },
    wyR(m),
  );
  m.wyC = (m.wyC || 0) - dt;
  /* 걸려 있나: WY_W초마다 그동안 실제로 옮겨 간 거리를 봄(제자리에서 왔다 갔다 하는 것도 걸린 것). 걸렸으면 m.wyB초 동안 한 칸씩 */
  if (m.wyB > 0) m.wyB -= dt;
  if (want > 0) {
    m.wyT = (m.wyT || 0) + dt;
    m.wyL = (m.wyL || 0) + want;
    if (m.wyT === dt) {
      m.wyX = x0;
      m.wyY = y0;
    }
    if (m.wyT >= WY_W) {
      if (Math.hypot(m.x - m.wyX, m.y - m.wyY) < m.wyL * 0.35) {
        m.wyB = 1.5;
        m.wyC = 0;
      }
      m.wyT = m.wyL = 0;
    }
  }
  /* 실제로 간 방향을 적어 둠: 보는 방향 · 다른 사람 화면에서 이어 움직이기(netInterp) */
  if (dt * k > 0) {
    m.vx = (m.x - x0) / (dt * k);
    m.vy = (m.y - y0) / (dt * k);
  }
}

/* ---------- 돌아가는 길 ---------- */
/* 그 활동 범위의 칸 표 + 옆 칸으로 가는 길(J.lk: 1 오른쪽, 2 아래, 4 오른쪽 아래 모서리). 칸 가운데만 재면 칸 사이에 낀 얇은 장애물을 못 봄.
   아직 덜 쟀으면 한 프레임에 한 번(4ms) 이어서 재고 null */
function wyMap(k) {
  var J = SPJ[k];
  if (J && J.lj >= J.ny) return J;
  if (wyFr === farI) return null;
  wyFr = farI;
  if (!spScan(k)) return null;
  J = SPJ[k];
  if (!J.lk) {
    J.lk = new Uint8Array(J.nx * J.ny);
    J.lj = 0;
  }
  var z = SZ[k],
    t0 = performance.now();
  while (J.lj < J.ny && performance.now() - t0 < 4) {
    for (var i = 0; i < J.nx; i++) {
      var c = J.lj * J.nx + i,
        x = z.x + i * SP_C + 8,
        y = z.y + J.lj * SP_C + 8;
      if (!J.ok[c]) continue;
      J.lk[c] =
        (i + 1 < J.nx && J.ok[c + 1] && !mobBlocked(x + 8, y, 14) ? 1 : 0) |
        (J.lj + 1 < J.ny && J.ok[c + J.nx] && !mobBlocked(x, y + 8, 14) ? 2 : 0) |
        (mobBlocked(x + 8, y + 8, 14) ? 0 : 4);
    }
    J.lj++;
  }
  return J.lj >= J.ny ? J : null;
}
/* (x, y) 칸에서 옆 칸 (x + ex, y + ey)로 갈 수 있나. 비스듬히는 둘레 네 길과 가운데가 모두 트였을 때만 */
function wyLink(J, h, x, y, ex, ey) {
  if (!wyOk(J, h, x + ex, y + ey)) return false;
  var c = y * J.nx + x;
  if (!ey) return !!(J.lk[ex > 0 ? c : c - 1] & 1);
  if (!ex) return !!(J.lk[ey > 0 ? c : c - J.nx] & 2);
  return (
    !!(J.lk[(ey > 0 ? y : y - 1) * J.nx + (ex > 0 ? x : x - 1)] & 4) &&
    wyLink(J, h, x, y, ex, 0) &&
    wyLink(J, h, x, y, 0, ey) &&
    wyLink(J, h, x + ex, y, 0, ey) &&
    wyLink(J, h, x, y + ey, ex, 0)
  );
}
/* 산 고원: 칸마다 높이 (몬스터는 처음 높이를 못 벗어남, elite.js) */
function wyHgt(J, m) {
  if (!J.h) {
    var z = m.z;
    J.h = new Uint8Array(J.nx * J.ny);
    for (var i = 0; i < J.h.length; i++)
      J.h[i] = dfHgt(m.eq, z.x + (i % J.nx) * SP_C + 8, z.y + Math.floor(i / J.nx) * SP_C + 8);
  }
  return J.h;
}
function wyOk(J, h, cx, cy) {
  if (cx < 0 || cy < 0 || cx >= J.nx || cy >= J.ny) return false;
  var i = cy * J.nx + cx;
  return !!J.ok[i] && (h < 0 || J.h[i] === h);
}
/* 곧은 길이 트였나 (칸 좌표, 소수): 지나는 칸마다 옆 칸으로 이어지는지 */
function wyClear(J, h, ax, ay, bx, by) {
  var n = Math.ceil(Math.hypot(bx - ax, by - ay) * 4),
    cx = Math.floor(ax),
    cy = Math.floor(ay);
  for (var i = 1; i <= n; i++) {
    var x = Math.floor(ax + ((bx - ax) * i) / n),
      y = Math.floor(ay + ((by - ay) * i) / n);
    if (x === cx && y === cy) continue;
    if (!wyLink(J, h, cx, cy, x - cx, y - cy)) return false;
    cx = x;
    cy = y;
  }
  return true;
}
/* 그 자리에서 가장 가까운 걸을 수 있는 칸. m이 있으면 몸이 곧장 갈 수 있는 칸을 먼저 (장애물 건너편 칸을 고르지 않게) */
function wyNear(J, h, x, y, R, m) {
  var cx = Math.floor(x),
    cy = Math.floor(y),
    b = -1,
    bd = 1e9;
  if (wyOk(J, h, cx, cy)) return cy * J.nx + cx;
  for (var j = -R; j <= R; j++)
    for (var i = -R; i <= R; i++) {
      if (!wyOk(J, h, cx + i, cy + j)) continue;
      var d = Math.hypot(cx + i + 0.5 - x, cy + j + 0.5 - y);
      if (d < bd && m && !wyFree(m, x, y, cx + i + 0.5, cy + j + 0.5)) d += 9;
      if (d < bd) {
        bd = d;
        b = (cy + j) * J.nx + cx + i;
      }
    }
  return b;
}
/* 몸이 (ax, ay)에서 (bx, by)까지 실제로 지나갈 수 있나 (칸 좌표, 앞 10칸까지 반 칸마다) */
function wyFree(m, ax, ay, bx, by) {
  var L = Math.hypot(bx - ax, by - ay),
    n = Math.ceil(Math.min(L, 10) * 2);
  for (var i = 1; i <= n; i++) {
    var t = Math.min(1, i / 2 / L);
    if (wyWall(m, m.z.x + (ax + (bx - ax) * t) * SP_C, m.z.y + (ay + (by - ay) * t) * SP_C, wyR(m)))
      return false;
  }
  return true;
}
/* 사람이 선 칸에서 퍼져 나간 거리 (1 = 그 칸, 0 = 못 감). 사람이 칸을 옮겼을 때만, WY_T 간격으로 다시 */
function wyField(J, h, key, x, y) {
  var F = WYF[key],
    now = performance.now();
  if (F && now - F.t < WY_T) return F.d;
  var c = wyNear(J, h, x, y, 6);
  if (c < 0) return null;
  if (F && F.c === c) return F.d;
  if (!F) {
    if (Object.keys(WYF).length > 16) WYF = {};
    F = WYF[key] = { d: new Uint16Array(J.nx * J.ny), q: new Int32Array(J.nx * J.ny) };
  }
  F.c = c;
  F.t = now;
  var D = F.d,
    Q = F.q,
    a = 0,
    b = 1;
  D.fill(0);
  D[c] = 1;
  Q[0] = c;
  while (a < b) {
    var p = Q[a++],
      px = p % J.nx,
      py = (p - px) / J.nx;
    for (var i = 0; i < 8; i++) {
      var ex = WY_D[i][0],
        ey = WY_D[i][1],
        n = p + ey * J.nx + ex;
      if (D[n] || !wyLink(J, h, px, py, ex, ey)) continue;
      D[n] = D[p] + 1;
      Q[b++] = n;
    }
  }
  return D;
}
var WY_D = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
/* 거리 표에서 한 칸 더 가까운 옆 칸 (없으면 그 칸) */
function wyNext(J, h, D, c) {
  var x = c % J.nx,
    y = (c - x) / J.nx,
    n = c;
  for (var i = 0; i < 8; i++) {
    var q = c + WY_D[i][1] * J.nx + WY_D[i][0];
    if (D[q] && D[q] < D[n] && wyLink(J, h, x, y, WY_D[i][0], WY_D[i][1])) n = q;
  }
  return n;
}
/* 몬스터 m이 (tx, ty)의 사람 id에게 가려면 어느 쪽으로: [x, y] 단위 방향. 곧장 가면 되거나 모르면 null.
   한 번 고른 목표 m.wyG(칸 좌표, 0 = 곧장)는 닿거나 WY_K초가 지날 때까지 지킴 → 매 순간 마음을 바꿔 떨지 않게 */
function wyDir(m, tx, ty, id) {
  if (Math.hypot(tx - m.x, ty - m.y) < 44) {
    m.wyC = 0;
    return null;
  }
  var ax = (m.x - m.z.x) / SP_C,
    ay = (m.y - m.z.y) / SP_C;
  if (m.wyC > 0) {
    if (!m.wyG) return null;
    var gx = m.wyG[0] - ax,
      gy = m.wyG[1] - ay,
      L = Math.hypot(gx, gy);
    if (L > 0.2) return [gx / L, gy / L];
  }
  var k = MT[m.type].z,
    J = wyMap(k);
  if (!J) return null;
  var h = m.eq ? m.hz | 0 : -1;
  if (h >= 0) wyHgt(J, m);
  var bx = (tx - m.z.x) / SP_C,
    by = (ty - m.z.y) / SP_C,
    slow = m.wyB > 0; /* 걸려 있음 → 한 칸씩 정확히 */
  m.wyG = 0;
  m.wyC = WY_K;
  if (!slow && wyClear(J, h, ax, ay, bx, by) && wyFree(m, ax, ay, bx, by)) return null;
  var D = wyField(J, h, k + h + id, bx, by),
    c = D ? wyNear(J, h, ax, ay, 2, m) : -1;
  if (c < 0 || !D[c]) return null;
  function cen(q) {
    return [(q % J.nx) + 0.5, Math.floor(q / J.nx) + 0.5];
  }
  var g = cen(c);
  var on = Math.hypot(g[0] - ax, g[1] - ay) < 0.3; /* 이미 그 칸 가운데면 다음 칸은 무조건 */
  if (!slow || on)
    /* 길을 열 칸까지 따라가 보고, 몸이 곧장 갈 수 있는 가장 먼 칸을 향함 (지그재그로 걷지 않게) */
    for (var s = 0; s < (slow ? 1 : 10) && D[c] > 1; s++) {
      var n = wyNext(J, h, D, c),
        e = cen(n);
      if (n === c) break;
      if (!(s === 0 && on) && !(wyClear(J, h, ax, ay, e[0], e[1]) && wyFree(m, ax, ay, e[0], e[1]))) break;
      c = n;
      g = e;
    }
  m.wyG = g;
  if (slow) m.wyC = 0.8;
  gx = g[0] - ax;
  gy = g[1] - ay;
  L = Math.hypot(gx, gy);
  return L > 0.02 ? [gx / L, gy / L] : null;
}
