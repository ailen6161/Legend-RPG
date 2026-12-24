"use strict";
/* 산 · 바다 보스 (유저 그림 2026.12.20 "보스도 만들어 옴": assets-src/mtn-boss-icegiant-src · ocean-boss-kraken-src)
   - 산 보스 = 서리 거인왕 (migiant, Lv.750) · 경기장 mb "서리 거인왕의 빙하" — 산 마지막 사냥터 천둥 그리핀 절벽 동쪽 끝 차원문
   - 바다 보스 = 크라켄 (okraken, Lv.1000) · 경기장 ob "크라켄의 심연" — 가라앉은 신전 동쪽 끝 차원문
   - 들어가기: 보스가 살아 있으면 그 차원 사냥터 셋째 재료(_m3)를 10개씩 바쳐야 열림 (천상의 수호룡과 같은 방식, 한 번 바치면 그 보스를 잡거나 새로고침할 때까지 열림)
   - 경기장 그림 · 걸을 곳 · 장식 = tools/build-df-arenas.py (js/dfa-data.js), 보스 그림 = tools/cut-df-bosses.py (img/ig_* · kr_*, 발 자리 js/dfb-data.js)
   - 위험 지점은 보스마다 배열(A.Z, BHZ에 넣어 보냄)에 넣고 각자 자기 화면에서 맞았는지 판정 (boss-sky.js와 같은 틀)
     종류 k: c 원 · l 직선 · f 부채꼴 · m 움직이는 원(vx·vy로 직선, tk마다 피해) · s 안전한 원(sf) 밖 전부 · h 사각형
   - core.js 훅은 BOSS_EXT[종류] (spawn 자리·init·ai·draw·die·보스바), net.js 재등장 6시간
   boss-sky.js 다음, mobile.js 앞에 로드 (dfa-data.js · dfb-data.js 다음) */
var DFB_OPEN = 1; /* 0이면 경기장 차원문 닫힘 */
var DFA_W = 1800,
  DFA_H = 1400,
  DFA_X = DFX + 2200 * DF_N0 /* 원래 산·바다 9곳 뒤 (새 산 사냥터는 DFX2에 따로) */,
  DFA_MW = DFA_W / 8,
  DFA_MH = DFA_H / 8,
  DFB_NEED = 2; /* 10 → 2 (유저 2026.12.21) */
// prettier-ignore
var DFA = [
  { k: "mb", d: "m", n: "서리 거인왕의 빙하", t: "migiant", src: "mf", p: "ig", o: { x: DFA_X, y: 0 }, fill: "#1a202c", rgb: "170,225,255",
    need: ["mg_m3", "my_m3", "mf_m3", "mw_m3", "mk_m3", "ms_m3"] },
  { k: "ob", d: "o", n: "크라켄의 심연", t: "okraken", src: "ot", p: "kr", o: { x: DFA_X + 2000, y: 0 }, fill: "#081530", rgb: "160,150,255",
    need: ["oc_m3", "op_m3", "oj_m3", "om_m3", "oa_m3", "ot_m3"] },
].concat(NDB); /* 숲 · 도서관 보스는 boss-nd.js */
W = Math.max(W, DFA_X + 4000);
/* 밸런스 (천상의 수호룡과 같은 방식): 그 레벨 사냥터 장비 공격(120 + 0.38 × (레벨 - 341))에 비례.
   Lv.750 = 수호룡을 Lv.750으로 맞췄던 숫자 그대로(체력 850000 · 피해 16500 · 골드 120000), Lv.1000 = ×1.35. main.js BOSS_UP ×1.1 전 */
// prettier-ignore
MT.migiant = { name: "서리 거인왕", lv: 750, hp: 1230000, xp: 60000, g: 120000, dmg: 16500, sp: 70, ad: 9999, th: 190, r: 44, z: "mb", boss: 1 };
// prettier-ignore
MT.okraken = { name: "크라켄", lv: 1000, hp: 1840000, xp: 80000, g: 160000, dmg: 31000, sp: 56, ad: 9999, th: 200, r: 62, z: "ob", boss: 1 };
BHB.migiant = [62, 63, 63];
BHB.okraken = [118, 56, 70];
var DFB_BITS = {},
  DFAZ = {};
(function () {
  var objIm = {};
  DFA.forEach(function (A) {
    var o = A.o,
      D = DFA_DATA[A.k];
    DFAZ[A.k] = A;
    A.Z = [];
    A.fx = [];
    A.corpse = null;
    A.pass = false;
    A.inPt = { x: o.x + 900, y: o.y + 1120 };
    A.home = { x: o.x + 900, y: o.y + 650 };
    A.C = { x: o.x + 900, y: o.y + 720, rx: 720, ry: 540 };
    var bin = atob(D.m),
      b = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    DFB_BITS[A.k] = b;
    A.img = lzIm("img/dfa_" + A.k + "_bg.webp");
    ZONES.push({
      id: A.k,
      x: o.x,
      y: o.y,
      w: DFA_W,
      h: DFA_H,
      i: 0,
      sky: 1,
      walk: [{ x: o.x, y: o.y, w: DFA_W, h: DFA_H }],
    });
    SZ[A.k] = { x: o.x + 150, y: o.y + 150, w: 1500, h: 1135 };
    D.o.forEach(function (t) {
      var key = "dfa_o_" + t[2];
      if (!objIm[key]) {
        objIm[key] = 1;
        IMG[key] = lzIm("img/" + key + ".png");
      }
      trees.push([o.x + t[0], o.y + t[1], key, 0, 6]);
    });
    BOSS_LEG[A.t] = 0;
    ZG[A.t] = [9, 9];
    /* 그림 */
    Object.keys(DFB_ANC[A.p]).forEach(function (f) {
      IMG[A.p + "_" + f] = lzIm("img/" + A.p + "_" + f + ".png");
    });
    /* 드랍: 보스 고유 신화 장비·재료(core.js ZI가 DROPS를 만듦) + 입장 재료 15%씩 */
    var L = (DROPS[A.t] || []).slice();
    A.need.forEach(function (k) {
      L.push([k, 0.15]);
    });
    DROPS[A.t] = L;
    if (!DFB_OPEN) ZONE_OFF[A.k] = 1;
  });
})();
function dfaAt(x, y) {
  if (x < DFA_X || y < 0 || y >= DFA_H) return null;
  for (var i = 0; i < DFA.length; i++) {
    var A = DFA[i];
    if (x >= A.o.x && x < A.o.x + DFA_W) return A;
  }
  return null;
}
function dfaCell(A, x, y) {
  var cx = Math.floor((x - A.o.x) / 8),
    cy = Math.floor((y - A.o.y) / 8);
  if (cx < 0 || cy < 0 || cx >= DFA_MW || cy >= DFA_MH) return false;
  var i = cy * DFA_MW + cx;
  return (DFB_BITS[A.k][i >> 3] >> (i & 7)) & 1;
}
var dfaBlocked0 = blocked;
blocked = function (x, y, r) {
  var A = dfaAt(x, y);
  if (A) {
    var rx = r * 0.7,
      ry = r * 0.4;
    if (
      !dfaCell(A, x, y) ||
      !dfaCell(A, x - rx, y) ||
      !dfaCell(A, x + rx, y) ||
      !dfaCell(A, x, y - ry) ||
      !dfaCell(A, x, y + ry)
    )
      return true;
  }
  return dfaBlocked0(x, y, r);
};
var dfaGround0 = drawGround;
drawGround = function (cx, cy, vw, vh) {
  var A = dfaAt(P.x, P.y);
  if (!A || (typeof DSPEC !== "undefined" && DSPEC.on)) return dfaGround0(cx, cy, vw, vh);
  g.fillStyle = A.fill;
  g.fillRect(cx, cy, vw, vh);
  var im = imgOn(A.img);
  if (im.complete && im.naturalWidth) {
    var x0 = Math.max(A.o.x, Math.floor(cx)),
      y0 = Math.max(A.o.y, Math.floor(cy)),
      x1 = Math.min(A.o.x + DFA_W, Math.ceil(cx + vw)),
      y1 = Math.min(A.o.y + DFA_H, Math.ceil(cy + vh));
    if (x1 > x0 && y1 > y0)
      g.drawImage(im, x0 - A.o.x, y0 - A.o.y, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
  }
};
var dfaLabel0 = hubLabel;
hubLabel = function () {
  var A = dfaAt(P.x, P.y);
  if (A && !(typeof DSPEC !== "undefined" && DSPEC.on)) return A.n + " (보스 Lv." + MT[A.t].lv + ")";
  return dfaLabel0();
};

/* ----- 입장: 그 차원 마지막 사냥터 동쪽 끝 차원문 ----- */
function dfbAlive(t) {
  for (var i = 0; i < mobs.length; i++) if (mobs[i].type === t && !mobs[i].dead) return mobs[i];
  return null;
}
function dfbGate(A) {
  if (DEV_OK || A.pass) return true;
  var nm = MT[A.t].name;
  if (!dfbAlive(A.t)) {
    var lt = typeof bossLeftTxt === "function" && bossLeft(A.t) > 0 ? bossLeftTxt(A.t) : null;
    fx.push({
      x: P.x,
      y: P.y - 40,
      t: 2.4,
      s: lt
        ? josa(nm, "은", "는") + " " + lt.at + "에 돌아와요 (남은 시간 " + lt.left + ")"
        : A.n + dfRo(A.n),
      c: "#cfe0ff",
    });
    return true; /* 보스가 없으면 재료 없이 구경 */
  }
  var miss = A.need.filter(function (k) {
    return (P.inv[k] | 0) < DFB_NEED;
  });
  if (miss.length) {
    fx.push({
      x: P.x,
      y: P.y - 40,
      t: 2.8,
      s:
        "재료가 모자라요 (각 " +
        DFB_NEED +
        "개): " +
        miss
          .map(function (k) {
            return ITEMS[k].n + " " + (P.inv[k] | 0) + "/" + DFB_NEED;
          })
          .join(", "),
      c: "#ff9a7a",
    });
    return false;
  }
  A.need.forEach(function (k) {
    P.inv[k] -= DFB_NEED;
    if (P.inv[k] <= 0) delete P.inv[k];
  });
  A.pass = true;
  fx.push({
    x: P.x,
    y: P.y - 58,
    t: 2.4,
    s: "재료 " + A.need.length + "종을 " + DFB_NEED + "개씩 바쳤다 · " + josa(A.n, "이", "가") + " 열렸다",
    c: "#ffe9a8",
  });
  if (typeof renderInv === "function") renderInv();
  if (typeof saveNow === "function") saveNow(true);
  return true;
}
var dfbUsePortal0 = usePortal;
usePortal = function (p) {
  if (p.dfk && !(p.off && !DEV_OK) && !dfbGate(DFAZ[p.dfk])) return;
  dfbUsePortal0(p);
};
DFA.forEach(function (A) {
  /* 차원문 자리: 그 사냥터 오른쪽 끝에서 가운데 높이 근처의 걸을 수 있는 곳 */
  var q = DFZ[A.src],
    gx = q.o.x + DF_W - 160,
    gy = q.o.y + 832;
  for (var dx = 0; dx < 900; dx += 16) {
    var hit = null;
    for (var dy = 0; dy < 500 && !hit; dy += 16)
      [gy + dy, gy - dy].forEach(function (y) {
        var x = q.o.x + DF_W - 160 - dx;
        if (!hit && dfCell(q, x, y) && dfCell(q, x, y + 100) && dfCell(q, x - 40, y) && dfCell(q, x + 40, y))
          hit = [x, y];
      });
    if (hit) {
      gx = hit[0];
      gy = hit[1];
      break;
    }
  }
  A.gate = { x: gx, y: gy };
  PORTALS.push({
    x: gx,
    y: gy,
    l: A.n + dfRo(A.n),
    t: A.n,
    lv: "보스 Lv." + MT[A.t].lv + " · 재료 " + A.need.length + "종 ×" + DFB_NEED,
    c: DF_DIM[A.d].c || (A.d === "m" ? "g" : "b"),
    dfk: A.k,
    off: DFB_OPEN ? 0 : 1,
    bt: A.t,
    to: [A.inPt.x, A.inPt.y, A.n],
  });
  PORTALS.push({
    x: A.o.x + 900,
    y: A.o.y + 1215,
    l: q.n + dfRo(q.n),
    t: "귀환",
    c: "p",
    to: [gx, gy + 90, q.n],
  });
});

/* ----- 위험 지점 ----- */
function dfbHzIn(A, h, x, y) {
  if (h.k === "c" || h.k === "m") return inEll(x, y + 12, h.x, h.y, h.r, h.r * 0.55);
  if (h.k === "l") return lvInLine(x, y, h.x, h.y, h.a, h.L, h.w);
  if (h.k === "f") {
    var dx = x - h.x,
      dy = (y - h.y) / 0.7,
      dd = Math.hypot(dx, dy);
    if (dd > h.r) return false;
    var da = Math.atan2(dy, dx) - h.a;
    while (da > Math.PI) da -= 6.2832;
    while (da < -Math.PI) da += 6.2832;
    return Math.abs(da) < h.w || dd < 40;
  }
  if (h.k === "d")
    return inEll(x, y + 12, h.x, h.y, h.r, h.r * 0.6) && !inEll(x, y + 12, h.x, h.y, h.r0, h.r0 * 0.6);
  if (h.k === "h") return x > h.x0 && x < h.x1 && y > h.y0 && y < h.y1;
  if (h.k === "s") {
    if (dfaAt(x, y) !== A) return false;
    for (var i = 0; i < h.sf.length; i++)
      if (inEll(x, y + 12, h.sf[i][0], h.sf[i][1], h.sf[i][2], h.sf[i][2] * 0.6)) return false;
    return true;
  }
  return false;
}
function dfbJudge(A, h) {
  if (P.dead || P.safe || dfaAt(P.x, P.y) !== A || !dfbHzIn(A, h, P.x, P.y)) return;
  bHitMe(h.d, h.sl || 0, null, 0, h.su || 0);
}
function dfbFire(A, h) {
  if (!h.tk) dfbJudge(A, h);
  else h.tc = 0;
  if (A.nd) return ndbFire(A, h);
  var p = A.p;
  if (h.k === "c") {
    rings.push({ x: h.x, y: h.y, r: h.r, t: 0.45, T: 0.45, c: A.rgb });
    if (h.fk)
      A.fx.push({
        k: p + "_" + h.fk,
        x: h.x,
        y: h.y + 8,
        t: h.ft || 0.7,
        T: h.ft || 0.7,
        s: (h.r * (h.fs || 2.2)) / 200,
      });
    if (h.r > 110) shk = Math.max(shk, 4);
  } else if (h.k === "f") {
    A.fx.push({
      k: p + "_burst",
      x: h.x + Math.cos(h.a) * h.r * 0.55,
      y: h.y + Math.sin(h.a) * h.r * 0.4 + 20,
      t: 0.5,
      T: 0.5,
      s: 1.2,
    });
    shk = Math.max(shk, 5);
  } else if (h.k === "l") {
    if (h.fk === "spear")
      A.fx.push({ k: p + "_spear", x: h.x, y: h.y - 40, a: h.a, L: h.L, t: 0.35, T: 0.35, fly: 1 });
    else if (h.fk === "lash") {
      /* 촉수 내려치기: 줄을 따라 비스듬한 촉수 그림 */
      for (var i = 0; i < 5; i++) {
        var d = (h.L * (i + 0.5)) / 5;
        A.fx.push({
          k: p + "_slam" + (i & 3),
          x: h.x + Math.cos(h.a) * d,
          y: h.y + Math.sin(h.a) * d + 20,
          t: 0.6,
          T: 0.6,
          s: 2.1,
          fl: Math.cos(h.a) < 0,
        });
      }
      shk = Math.max(shk, 6);
    } else if (h.su) shk = Math.max(shk, 6);
  } else if (h.k === "h") {
    var cx = (h.x0 + h.x1) / 2;
    for (i = 0; i < 4; i++)
      A.fx.push({
        k: p + "_wave",
        x: h.x0 + ((h.x1 - h.x0) * (i + 0.5)) / 4,
        y: h.y0 + (h.y1 - h.y0) * ((i % 2) * 0.5 + 0.35),
        t: 0.8,
        T: 0.8,
        s: 1.6,
        fl: cx > A.C.x,
      });
    shk = Math.max(shk, 12);
  } else if (h.k === "s") {
    shk = Math.max(shk, 14);
    for (i = 0; i < 12; i++) {
      var a = (i / 12) * 6.283;
      A.fx.push({
        k: p + (A.p === "kr" ? "_burst2" : "_burst"),
        x: A.C.x + Math.cos(a) * 520 * (0.5 + 0.5 * (i & 1)),
        y: A.C.y + Math.sin(a) * 380 * (0.5 + 0.5 * (i & 1)),
        t: 0.9,
        T: 0.9,
        s: 1.5,
      });
    }
  }
}
function dfbTick(dt) {
  DFA.forEach(function (A) {
    for (var i = A.Z.length - 1; i >= 0; i--) {
      var h = A.Z[i],
        was = h.t;
      h.t -= dt;
      if (was > 0 && h.t <= 0) dfbFire(A, h);
      if (h.t <= 0 && h.k === "m") {
        h.x += h.vx * dt;
        h.y += h.vy * dt;
      }
      if (h.t <= 0 && h.tk) {
        h.tc = (h.tc || 0) - dt;
        if (h.tc <= 0 && h.t > -h.A + 0.05) {
          h.tc = h.tk;
          dfbJudge(A, h);
        }
      }
      if (h.t <= -(h.A || 0.3)) A.Z.splice(i, 1);
    }
    for (i = A.fx.length - 1; i >= 0; i--) {
      A.fx[i].t -= dt;
      if (A.fx[i].t <= 0) A.fx.splice(i, 1);
    }
    if (A.corpse) {
      A.corpse.t -= dt;
      if (A.corpse.t <= 0) A.corpse = null;
    }
  });
}
var dfbSdTick0 = sdTick;
sdTick = function (dt) {
  dfbSdTick0(dt);
  dfbTick(dt);
};

/* ----- 보스 AI 공통 ----- */
function dfbA(m) {
  return DFAZ[MT[m.type].z];
}
function dfbHz(m, h) {
  h.d = Math.round(m.dmg * h.dm);
  delete h.dm;
  h.T = h.t;
  dfbA(m).Z.push(h);
}
function dfbPeople(m) {
  var L = [];
  var R = BOSSCTX ? BOSSCTX.real : P;
  if (!R.dead && bossInRoom(m, R.x, R.y)) L.push([R.x, R.y]);
  if (NET.online) {
    var now = performance.now();
    for (var id in others) {
      var o = others[id];
      if (o.dead || now - o.last > 3000) continue;
      var x = netPX(o),
        y = netPY(o);
      if (bossInRoom(m, x, y)) L.push([x, y]);
    }
  }
  return L;
}
function dfbRandPt(A, sc) {
  for (var i = 0; i < 30; i++) {
    var a = Math.random() * 6.283,
      r = Math.sqrt(Math.random()) * (sc || 0.85),
      x = A.C.x + Math.cos(a) * A.C.rx * r,
      y = A.C.y + Math.sin(a) * A.C.ry * r;
    if (!blocked(x, y, 10)) return [x, y];
  }
  return [A.C.x, A.C.y];
}
/* 경기장 끝까지 직선 길이 */
function dfbRay(m, a, max) {
  var L = 0,
    ex = m.x,
    ey = m.y;
  for (var s = 20; s <= max; s += 20) {
    var nx = m.x + Math.cos(a) * s,
      ny = m.y + Math.sin(a) * s;
    if (blocked(nx, ny, 30) || !bossInRoom(m, nx, ny)) break;
    L = s;
    ex = nx;
    ey = ny;
  }
  return [L, ex, ey];
}
var DFB_FORCE = {}; /* 개발자 창: 다음 패턴 {종류: 패턴} */
function dfbInit(m) {
  var A = dfbA(m),
    S = DFB_P[m.type];
  m.x = A.home.x;
  m.y = A.home.y;
  m.st = "idle";
  m.tm = 0;
  m.gcd = 2.2;
  m.enr = false;
  m.la = 0;
  m.lift = 0;
  m.face = -1;
  m.hide = false;
  Object.keys(S).forEach(function (k) {
    m["c_" + k] = S[k].rage ? 0 : rnd(1, 4);
  });
  A.Z.length = 0;
  A.corpse = null;
}
function dfbStart(m, k, tx, ty) {
  var S = DFB_P[m.type][k];
  m.st = k;
  m.tm = S.w;
  m.tT = S.w;
  m["c_" + k] = S.cd * (m.enr ? 0.75 : 1);
  m.la = Math.atan2(ty - m.y, tx - m.x);
  m.face = Math.cos(m.la) < 0 ? -1 : 1;
  m.vx = 0;
  m.vy = 0;
  m.spin2 = 0;
  DFB_START[m.type](m, k, S, dfbA(m));
}
function dfbAI(m, dt, pin, d, dx, dy) {
  var PP = DFB_P[m.type],
    A = dfbA(m);
  m.tm -= dt;
  m.gcd -= dt;
  Object.keys(PP).forEach(function (k) {
    m["c_" + k] -= dt;
  });
  if (!m.enr && m.hp < m.max * 0.5) {
    m.enr = true;
    Object.keys(PP).forEach(function (k) {
      if (PP[k].rage) m["c_" + k] = 0;
    });
    fx.push({ x: m.x, y: m.y - 230, t: 2.6, s: josa(m.name, "이", "가") + " 분노했다!", c: "#ffd27a" });
    shk = Math.max(shk, 10);
  }
  if (m.st !== "idle") {
    var S = PP[m.st];
    if (DFB_STEP[m.type]) DFB_STEP[m.type](m, dt, S, A);
    if (m.tm <= -S.A) {
      var was = m.st;
      m.st = "idle";
      m.lift = 0;
      m.hide = false;
      m.gcd = m.enr ? 0.55 : 0.9;
      if (m.enr && !m.again && S.twice) {
        m.again = 1;
        m.gcd = 0.1;
        DFB_FORCE[m.type] = DFB_FORCE[m.type] || was;
      } else {
        m.again = 0;
        if (m.enr && Math.random() < 0.4) m.gcd = 0.15;
      }
    }
    return;
  }
  if (!pin) {
    var hx = A.home.x - m.x,
      hy = A.home.y - m.y,
      hd = Math.hypot(hx, hy);
    if (hd > 20) {
      m.vx = (hx / hd) * m.sp;
      m.vy = (hy / hd) * m.sp;
      bossMove(m, dt);
    } else m.vx = m.vy = 0;
    return;
  }
  m.face = dx < 0 ? -1 : 1;
  if (m.gcd <= 0) {
    var k = DFB_FORCE[m.type];
    DFB_FORCE[m.type] = null;
    if (!k) {
      var can = [];
      Object.keys(PP).forEach(function (q) {
        if (PP[q].rage && m.enr && m["c_" + q] <= 0) can = [q];
      });
      if (!can.length)
        Object.keys(PP).forEach(function (q) {
          var Q = PP[q];
          if (Q.rage || m["c_" + q] > 0 || (Q.near && d > Q.near)) return;
          can.push(q);
          if (Q.near) can.push(q);
        });
      k = can.length ? can[Math.floor(Math.random() * can.length)] : null;
    }
    if (k) {
      dfbStart(m, k, m.x + dx, m.y + dy);
      return;
    }
  }
  var keep = DFB_KEEP[m.type];
  if (d > keep) {
    m.vx = (dx / d) * m.sp * (m.enr ? 1.2 : 1);
    m.vy = (dy / d) * m.sp * (m.enr ? 1.2 : 1);
    bossMove(m, dt);
  } else m.vx = m.vy = 0;
}
function dfbDie(m) {
  var A = dfbA(m);
  A.Z.length = 0;
  A.corpse = { x: m.x, y: m.y, face: m.face || 1, t: 4, T: 4 };
  A.pass = false; /* 다음 판은 재료를 다시 바쳐야 함 */
  m.hide = false;
  if (!m.ghost) {
    fx.push({ x: m.x, y: m.y - 200, t: 3, s: m.name + " 처치!", c: "#ffe9a8" });
    shk = Math.max(shk, 16);
  }
}
var DFB_KEEP = { migiant: 170, okraken: 260, ftree: 230, wbook: 190 }; /* 이만큼 가까우면 멈춤 */

/* ===== 서리 거인왕 (산, Lv.750) =====
   망치 내려찍기(앞 부채꼴 + 앞으로 얼음 가시 줄) · 회전 휩쓸기(둘레 원, 분노면 두 번) · 얼음 돌진(경기장 끝까지, 기절) ·
   서리 가시(사람 발밑 + 무작위, 뒤이어 둘레 여섯 곳) · 얼음 창(사람마다 직선, 둔화) · 수정 비(경기장 여기저기 + 사람 자리) ·
   분노(체력 50% 아래) = 서리 폭풍: 얼음 방패를 두르고 회오리가 경기장을 가로지름(맞으면 0.5초마다 피해 + 둔화), 26초마다 */
/* ===== 크라켄 (바다, Lv.1000) =====
   촉수 내려치기(경기장 끝에서 사람 쪽으로 긴 줄) · 촉수 솟구침(사람 발밑 + 무작위, 뒤이어 둘레) · 먹물(오래 남는 큰 웅덩이, 둔화) ·
   소용돌이(사람 쪽으로 천천히 움직이는 소용돌이) · 해일(경기장 왼쪽·오른쪽 절반을 휩씀 → 반대쪽으로) · 심해 기습(물속으로 들어가 그림자가 목표로 → 솟구침, 기절) ·
   분노 = 심해의 분노: 경기장 전체에 큰 피해, 물방울 세 곳 안만 안전, 26초마다 */
// prettier-ignore
var DFB_P = {
  migiant: {
    smash: { cd: 2.4, w: 0.62, A: 0.55, near: 300 }, spin: { cd: 6, w: 0.8, A: 0.6, twice: 1 }, dash: { cd: 7, w: 0.7, A: 0.45, twice: 1 },
    erupt: { cd: 8, w: 1.0, A: 1.1 }, spear: { cd: 5, w: 0.6, A: 0.5 }, crystal: { cd: 10, w: 0.95, A: 1.2 }, storm: { cd: 26, w: 1.6, A: 3.5, rage: 1 },
  },
  okraken: {
    lash: { cd: 3.2, w: 0.8, A: 0.5 }, rise: { cd: 7, w: 0.95, A: 1.1 }, ink: { cd: 9, w: 0.8, A: 3.2 }, vortex: { cd: 10, w: 0.9, A: 5 },
    wave: { cd: 12, w: 1.6, A: 0.6, twice: 1 }, dive: { cd: 11, w: 1.8, A: 0.6 }, abyss: { cd: 26, w: 3.2, A: 0.8, rage: 1 },
  },
};
var DFB_NAME = {
  migiant: {
    smash: "망치 내려찍기",
    spin: "회전 휩쓸기",
    dash: "얼음 돌진",
    erupt: "서리 가시",
    spear: "얼음 창",
    crystal: "수정 비",
    storm: "서리 폭풍",
  },
  okraken: {
    lash: "촉수 내려치기",
    rise: "촉수 솟구침",
    ink: "먹물",
    vortex: "소용돌이",
    wave: "해일",
    dive: "심해 기습",
    abyss: "심해의 분노",
  },
};
Object.assign(DFB_P, NDB_P);
Object.assign(DFB_NAME, NDB_NAME);
var DFB_START = {
  migiant: function (m, k, S, A) {
    var em = m.enr ? 1.3 : 1,
      i,
      n;
    if (k === "smash") {
      dfbHz(m, { k: "f", x: m.x, y: m.y, a: m.la, r: 270, w: 0.85, t: S.w, A: 0.35, dm: 1.1 });
      for (i = 0; i < 6; i++) {
        var dd = 230 + i * 85;
        dfbHz(m, {
          k: "c",
          x: m.x + Math.cos(m.la) * dd,
          y: m.y + 10 + Math.sin(m.la) * dd * 0.8,
          r: 70,
          t: S.w + 0.12 + i * 0.08,
          A: 0.4,
          dm: 0.9,
          fk: "spike",
          fs: 2.6,
        });
      }
    } else if (k === "spin") {
      dfbHz(m, { k: "c", x: m.x, y: m.y + 10, r: 255, t: S.w, A: 0.4, dm: 1.2, fk: "ring", fs: 1.5 });
    } else if (k === "dash") {
      var R = dfbRay(m, m.la, 900);
      m.dx2 = Math.round(R[1]);
      m.dy2 = Math.round(R[2]);
      m.dsx = Math.round(m.x);
      m.dsy = Math.round(m.y);
      dfbHz(m, {
        k: "l",
        x: m.x,
        y: m.y,
        a: m.la,
        L: Math.max(80, R[0]),
        w: 130,
        t: S.w,
        A: 0.3,
        dm: 1.4,
        su: 1.0,
      });
    } else if (k === "erupt") {
      var pts = dfbPeople(m).slice(0, 6),
        pp = pts.slice();
      for (i = 0, n = m.enr ? 7 : 4; i < n; i++) pts.push(dfbRandPt(A));
      pts.forEach(function (p, j) {
        dfbHz(m, {
          k: "c",
          x: p[0],
          y: p[1] + 10,
          r: 120,
          t: S.w + j * 0.06,
          A: 0.5,
          dm: 1.25,
          fk: "spikes",
          fs: 2.0,
          sl: 1.5,
        });
      });
      pp.forEach(function (p) {
        for (var j = 0; j < 6; j++) {
          var a = (j / 6) * 6.283 + Math.random() * 0.5;
          dfbHz(m, {
            k: "c",
            x: p[0] + Math.cos(a) * 185,
            y: p[1] + 10 + Math.sin(a) * 135,
            r: 92,
            t: S.w + 0.85,
            A: 0.4,
            dm: 1.05,
            fk: "burst",
            fs: 2.4,
          });
        }
      });
    } else if (k === "spear") {
      var LA = [m.la];
      dfbPeople(m)
        .slice(0, 4)
        .forEach(function (p) {
          var a = Math.atan2(p[1] - m.y, p[0] - m.x);
          if (
            LA.every(function (b) {
              return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) > 0.25;
            })
          )
            LA.push(a);
        });
      if (m.enr) LA.push(m.la + 0.38, m.la - 0.38);
      LA.forEach(function (a, j) {
        dfbHz(m, {
          k: "l",
          x: m.x,
          y: m.y,
          a: a,
          L: 820,
          w: 70,
          t: S.w + j * 0.1,
          A: 0.4,
          dm: 1.0,
          sl: 2,
          fk: "spear",
        });
      });
    } else if (k === "crystal") {
      for (i = 0, n = Math.round(14 * em); i < n; i++) {
        var q = dfbRandPt(A);
        dfbHz(m, {
          k: "c",
          x: q[0],
          y: q[1],
          r: 82,
          t: S.w + Math.random() * 0.8,
          A: 0.5,
          dm: 1.1,
          fk: "spike",
          fs: 2.6,
        });
      }
      dfbPeople(m).forEach(function (p) {
        dfbHz(m, {
          k: "c",
          x: p[0],
          y: p[1] + 10,
          r: 86,
          t: S.w + 0.4,
          A: 0.5,
          dm: 1.1,
          fk: "spike",
          fs: 2.6,
        });
      });
    } else if (k === "storm") {
      /* 회오리: 경기장 둘레에서 사람(없으면 가운데) 쪽으로 가로지름, 같은 직선이라 다른 화면에서도 같은 길 */
      var tg = dfbPeople(m);
      if (!tg.length) tg = [[A.C.x, A.C.y]];
      for (i = 0; i < 6; i++) {
        var a2 = Math.random() * 6.283,
          sx = A.C.x + Math.cos(a2) * A.C.rx * 0.9,
          sy = A.C.y + Math.sin(a2) * A.C.ry * 0.9,
          t2 = tg[i % tg.length],
          ex = t2[0] + rnd(-120, 120),
          ey = t2[1] + rnd(-90, 90),
          aa = Math.atan2(ey - sy, ex - sx),
          sp = 190;
        dfbHz(m, {
          k: "m",
          x: sx,
          y: sy,
          vx: Math.cos(aa) * sp,
          vy: Math.sin(aa) * sp,
          r: 72,
          t: S.w + i * 0.25,
          A: 5.5,
          tk: 0.5,
          dm: 0.55,
          sl: 1.5,
          fk: "tornado",
        });
      }
      fx.push({ x: m.x, y: m.y - 220, t: 2.6, s: "서리 폭풍! 회오리를 피하세요", c: "#bfe8ff" });
    }
  },
  okraken: function (m, k, S, A) {
    var i, n;
    if (k === "lash") {
      /* 경기장 끝 바깥 쪽에서 사람(또는 무작위) 쪽으로 긴 촉수 */
      var tg = dfbPeople(m).slice(0, 3);
      for (i = 0, n = m.enr ? 5 : 3; tg.length < n; i++) tg.push(dfbRandPt(A, 0.6));
      tg.forEach(function (p, j) {
        var a = Math.random() * 6.283,
          sx = A.C.x + Math.cos(a) * A.C.rx * 0.95,
          sy = A.C.y + Math.sin(a) * A.C.ry * 0.95,
          aa = Math.atan2(p[1] - sy, p[0] - sx);
        dfbHz(m, {
          k: "l",
          x: sx,
          y: sy,
          a: aa,
          L: 900,
          w: 92,
          t: S.w + j * 0.18,
          A: 0.4,
          dm: 1.2,
          fk: "lash",
        });
      });
    } else if (k === "rise") {
      var pts = dfbPeople(m).slice(0, 6),
        pp = pts.slice();
      for (i = 0, n = m.enr ? 7 : 4; i < n; i++) pts.push(dfbRandPt(A));
      pts.forEach(function (p, j) {
        dfbHz(m, {
          k: "c",
          x: p[0],
          y: p[1] + 10,
          r: 112,
          t: S.w + j * 0.07,
          A: 0.55,
          dm: 1.3,
          fk: ["tent", "tent2", "coil"][j % 3],
          fs: 2.0,
          ft: 0.9,
        });
      });
      pp.forEach(function (p) {
        for (var j = 0; j < 5; j++) {
          var a = (j / 5) * 6.283 + Math.random() * 0.6;
          dfbHz(m, {
            k: "c",
            x: p[0] + Math.cos(a) * 190,
            y: p[1] + 10 + Math.sin(a) * 140,
            r: 96,
            t: S.w + 0.9,
            A: 0.5,
            dm: 1.1,
            fk: "spike",
            fs: 2.6,
          });
        }
      });
    } else if (k === "ink") {
      var ip = dfbPeople(m).slice(0, 3);
      for (i = 0, n = m.enr ? 5 : 3; ip.length < n; i++) ip.push(dfbRandPt(A, 0.7));
      ip.forEach(function (p, j) {
        dfbHz(m, {
          k: "c",
          x: p[0],
          y: p[1] + 10,
          r: 150,
          t: S.w + j * 0.1,
          A: 3.2,
          tk: 0.5,
          dm: 0.4,
          sl: 1.5,
          ink: 1,
        });
      });
    } else if (k === "vortex") {
      var vp = dfbPeople(m);
      if (!vp.length) vp = [[A.C.x, A.C.y]];
      for (i = 0, n = m.enr ? 4 : 3; i < n; i++) {
        var t2 = vp[i % vp.length],
          a2 = Math.random() * 6.283,
          sx2 = A.C.x + Math.cos(a2) * A.C.rx * 0.75,
          sy2 = A.C.y + Math.sin(a2) * A.C.ry * 0.75,
          aa2 = Math.atan2(t2[1] - sy2, t2[0] - sx2),
          sp = 150;
        dfbHz(m, {
          k: "m",
          x: sx2,
          y: sy2,
          vx: Math.cos(aa2) * sp,
          vy: Math.sin(aa2) * sp,
          r: 100,
          t: S.w + i * 0.3,
          A: 5,
          tk: 0.5,
          dm: 0.55,
          fk: "vortex",
        });
      }
    } else if (k === "wave") {
      /* 절반 휩쓸기: 처음엔 노리는 사람 쪽 절반, 분노면 바로 이어서 반대쪽 */
      var left = m.wvSide != null ? !m.wvSide : Math.cos(m.la) < 0;
      m.wvSide = m.again ? null : left;
      dfbHz(m, {
        k: "h",
        x0: left ? A.o.x : A.C.x - 30,
        x1: left ? A.C.x + 30 : A.o.x + DFA_W,
        y0: A.o.y,
        y1: A.o.y + DFA_H,
        t: S.w,
        A: 0.5,
        dm: 1.8,
      });
      fx.push({ x: m.x, y: m.y - 220, t: 1.8, s: "해일이 몰려온다!", c: "#bcd4ff" });
    } else if (k === "dive") {
      var tp = dfbPeople(m)[0] || dfbRandPt(A, 0.6);
      m.dx2 = Math.round(tp[0]);
      m.dy2 = Math.round(tp[1]);
      m.dsx = Math.round(m.x);
      m.dsy = Math.round(m.y);
      dfbHz(m, {
        k: "c",
        x: tp[0],
        y: tp[1] + 10,
        r: 175,
        t: S.w,
        A: 0.5,
        dm: 1.6,
        su: 1.0,
        fk: "spout",
        fs: 1.5,
        ft: 0.9,
      });
    } else if (k === "abyss") {
      var sf = [];
      for (i = 0; i < 3; i++) {
        var q = dfbRandPt(A, 0.7);
        sf.push([Math.round(q[0]), Math.round(q[1]), 105]);
      }
      dfbHz(m, { k: "s", sf: sf, t: S.w, A: 0.8, dm: 2.4 });
      fx.push({ x: m.x, y: m.y - 230, t: 3, s: "심해의 분노! 물방울 안으로!", c: "#bcd4ff" });
    }
  },
};
Object.assign(DFB_START, NDB_START);
/* 패턴 중 움직임 (호스트) */
var DFB_STEP = {
  migiant: function (m, dt, S) {
    if (m.st === "dash") {
      if (m.tm <= 0) {
        var p = Math.min(1, -m.tm / 0.3);
        m.x = m.dsx + (m.dx2 - m.dsx) * p;
        m.y = m.dsy + (m.dy2 - m.dsy) * p;
      }
    }
    if (m.st === "spin" && m.enr && m.tm <= -0.2 && !m.spin2) {
      m.spin2 = 1;
      dfbHz(m, { k: "c", x: m.x, y: m.y + 10, r: 300, t: 0.5, A: 0.4, dm: 1.1, fk: "ring", fs: 1.5 });
      m.tm = 0.5; /* 한 바퀴 더 */
    }
    if (m.st !== "spin") m.spin2 = 0;
  },
  okraken: function (m, dt, S) {
    if (m.st === "dive") {
      /* 처음 0.45초 가라앉고, 그림자로 목표까지 간 뒤 솟구침 */
      var el = S.w - m.tm;
      m.hide = el > 0.45 && m.tm > 0;
      if (el > 0.45 && m.tm > 0.2) {
        var p = Math.min(1, (el - 0.45) / (S.w - 0.65));
        m.x = m.dsx + (m.dx2 - m.dsx) * p;
        m.y = m.dsy + (m.dy2 - m.dsy) * p;
      } else if (m.tm <= 0.2) {
        m.x = m.dx2;
        m.y = m.dy2;
      }
    }
  },
};
DFA.forEach(function (A) {
  BOSS_EXT[A.t] = {
    x: A.home.x,
    y: A.home.y,
    init: dfbInit,
    ai: dfbAI,
    draw: dfbDraw,
    die: dfbDie,
  };
  BHZ["dfbZ_" + A.k] = [
    A.t,
    function () {
      return A.Z;
    },
  ];
  DV_BEXT.push({
    t: A.t,
    go: [A.inPt.x, A.inPt.y],
    p: Object.keys(DFB_P[A.t]).map(function (k) {
      return [k, DFB_NAME[A.t][k]];
    }),
    f: function (c) {
      DFB_FORCE[A.t] = c;
      var m = dfbAlive(A.t);
      if (m) m.gcd = 0;
    },
    clr: function () {
      A.Z.length = 0;
    },
  });
});

/* ----- 그리기 ----- */
function dfbIm(k) {
  var im = IMG[k];
  return im && im.complete && im.naturalWidth ? im : null;
}
function dfbPose(m) {
  if (NDB_P[m.type]) return ndbPose(m);
  var t = performance.now(),
    w = m.tm > 0;
  if (m.type === "migiant") {
    if (m.st && m.st !== "idle")
      switch (m.st) {
        case "smash":
          return w ? "raise" : "slam";
        case "spin":
          return w ? "crouch" : "spin";
        case "dash":
          return w ? "leap" : "dash";
        case "erupt":
          return w ? "roar" : "erupt";
        case "spear":
          return w ? "raise" : "crouch";
        case "crystal":
          return Math.floor(t / 200) & 1 ? "summon2" : "summon";
        case "storm":
          return "shield";
      }
    if (m.flash > 0.05) return "hurt";
    if (Math.abs(m.vx || 0) + Math.abs(m.vy || 0) > 8) return "m" + (Math.floor(t / 170) & 3);
    return ["i0", "i1"][Math.floor(t / 420) & 1];
  }
  if (m.st && m.st !== "idle")
    switch (m.st) {
      case "lash":
        return w ? "roar" : "arch";
      case "rise":
        return w ? "i4" : "roar";
      case "ink":
        return "roar";
      case "vortex":
        return "whirl";
      case "wave":
        return "splash";
      case "dive": {
        var el = (DFB_P.okraken.dive.w || 1.8) - m.tm;
        if (m.tm <= 0) return "splash";
        if (el < 0.15) return "sub0";
        if (el < 0.3) return "sub1";
        if (el < 0.45) return "sub2";
        return "shadow";
      }
      case "abyss":
        return "whirl";
    }
  return ["i0", "i1", "i2", "i3"][Math.floor(t / 300) & 3];
}
function dfbDrawIm(p, f, x, y, face, a) {
  var im = dfbIm(p + "_" + f);
  if (!im) return false;
  var an = DFB_ANC[p][f] || [im.width / 2, im.height];
  g.save();
  g.globalAlpha = a == null ? 1 : a;
  g.translate(Math.round(x), Math.round(y));
  if (face < 0) g.scale(-1, 1);
  g.drawImage(im, -an[0], -an[1]);
  g.restore();
  return true;
}
function dfbDraw(m) {
  if (Math.abs(m.x - P.x) > 1200 || Math.abs(m.y - P.y) > 900) return;
  var A = dfbA(m),
    f = dfbPose(m),
    face = m.st && m.st !== "idle" ? (Math.cos(m.la || 0) < 0 ? -1 : 1) : m.face || 1;
  if (A.p === "kr") face = 1; /* 크라켄은 정면 그림 */
  if (A.front)
    face = m.st === "claw" && Math.cos(m.la || 0) > 0 ? -1 : 1; /* 세계수도 정면, 휘두르는 팔만 목표 쪽으로 */
  if (f !== "shadow") {
    g.fillStyle = A.p === "kr" ? "rgba(10,20,60,.32)" : "rgba(20,30,70,.28)";
    g.beginPath();
    var sh = A.sh || (A.p === "kr" ? [130, 30] : [80, 22]);
    g.ellipse(m.x, m.y + 8, sh[0], sh[1], 0, 0, 6.283);
    g.fill();
    glow(m.x, m.y - 80, 170, m.enr ? "255,210,160" : A.rgb, 0.18);
  }
  var sIm = A.p !== "kr" && f !== "shadow" && dfbIm(A.p + "_" + f); /* 크라켄은 물 위라 눕는 그림자 없음 */
  if (sIm) {
    var sA = DFB_ANC[A.p][f] || [sIm.width / 2, sIm.height];
    sunAdd(sIm, m.x, m.y + 12, 0, face < 0, 1, [0, 0, sIm.width, sIm.height, sA[0], sA[1]], m);
  }
  if (!dfbDrawIm(A.p, f, m.x, m.y + 12, face, m.flash > 0 ? 0.6 : 1))
    dfbDrawIm(A.p, "i0", m.x, m.y + 12, face);
}
/* 바닥: 경고 표시 (플레이어 아래) */
function dfbDrawFx() {
  var A = dfaAt(P.x, P.y);
  if (!A) return;
  var c = A.rgb;
  if (A.corpse) {
    var C = A.corpse;
    if (A.nd) {
      var f3 = "d" + Math.min(3, 1 + Math.floor((C.T - C.t) / 0.45));
      dfbDrawIm(A.p, f3, C.x, C.y + 12, A.front ? 1 : C.face, Math.min(1, C.t / 1.2));
    } else if (A.p === "ig") {
      var f = C.t > C.T * 0.6 ? "kneel" : "dead";
      dfbDrawIm("ig", f, C.x, C.y + 12, C.face, Math.min(1, C.t / 1.2));
    } else {
      var f2 = C.t > C.T * 0.75 ? "sub0" : C.t > C.T * 0.5 ? "sub1" : "sub2";
      dfbDrawIm("kr", f2, C.x, C.y + 12, 1, Math.min(1, C.t / 1.2));
    }
  }
  A.Z.forEach(function (h) {
    if (h.t <= 0 && !h.tk && h.k !== "l") return;
    var p = Math.max(0, Math.min(1, 1 - h.t / h.T));
    g.save();
    if (h.k === "c" || h.k === "m") {
      if (h.k === "m" && h.t > 0) {
        /* 갈 길 화살표 */
        g.strokeStyle = "rgba(" + c + ",.55)";
        g.setLineDash([10, 8]);
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(h.x, h.y);
        g.lineTo(h.x + h.vx * 1.6, h.y + h.vy * 1.6);
        g.stroke();
        g.setLineDash([]);
      }
      if (h.pl && h.t <= 0) {
        /* 타는 자리: 옅은 불빛 + 작은 불씨 (boss-nd.js) */
        var pa = Math.min(1, (h.t + h.A) / 0.5),
          pe = dfbIm(A.p + "_" + h.fk + (3 + (Math.floor(performance.now() / 140 + h.x) & 1)));
        g.globalAlpha = pa;
        g.fillStyle = "rgba(" + c + ",.2)";
        g.beginPath();
        g.ellipse(h.x, h.y, h.r, h.r * 0.55, 0, 0, 6.283);
        g.fill();
        if (pe && h.t < -0.35) {
          g.globalAlpha = pa * 0.75;
          g.drawImage(pe, h.x - pe.width * 0.35, h.y + 14 - pe.height * 0.7, pe.width * 0.7, pe.height * 0.7);
        }
        g.restore();
        return;
      }
      if (h.ink && h.t <= 0) {
        var ik = dfbIm("kr_ink");
        if (ik) {
          var s0 = (h.r * 2.3) / ik.width;
          g.globalAlpha = Math.min(0.9, (h.t + h.A) / 0.6);
          g.drawImage(
            ik,
            h.x - (ik.width * s0) / 2,
            h.y - (ik.height * s0) / 2,
            ik.width * s0,
            ik.height * s0,
          );
          g.restore();
          return;
        }
      }
      if (h.t > 0) {
        g.fillStyle = "rgba(" + c + "," + (0.1 + 0.22 * p) + ")";
        g.strokeStyle = "rgba(" + c + ",.85)";
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(h.x, h.y, h.r, h.r * 0.55, 0, 0, 6.283);
        g.fill();
        g.stroke();
        g.beginPath();
        g.ellipse(h.x, h.y, h.r * p, h.r * 0.55 * p, 0, 0, 6.283);
        g.fillStyle = "rgba(" + c + ",.22)";
        g.fill();
      }
    } else if (h.k === "l") {
      if (h.t > 0) {
        g.translate(h.x, h.y);
        g.rotate(h.a);
        g.fillStyle = "rgba(" + c + "," + (0.1 + 0.25 * p) + ")";
        g.fillRect(0, -h.w / 2, h.L, h.w);
        g.fillStyle = "rgba(" + c + ",.28)";
        g.fillRect(0, -h.w / 2, h.L * p, h.w);
        g.strokeStyle = "rgba(" + c + ",.8)";
        g.lineWidth = 2;
        g.strokeRect(0, -h.w / 2, h.L, h.w);
      }
    } else if (h.k === "f") {
      g.translate(h.x, h.y);
      g.scale(1, 0.7);
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, h.r, h.a - h.w, h.a + h.w);
      g.closePath();
      g.fillStyle = "rgba(" + c + "," + (0.12 + 0.25 * p) + ")";
      g.fill();
      g.strokeStyle = "rgba(" + c + ",.85)";
      g.lineWidth = 2.5;
      g.stroke();
    } else if (h.k === "h") {
      g.fillStyle = "rgba(" + c + "," + (0.08 + 0.22 * p) + ")";
      g.fillRect(h.x0, h.y0, h.x1 - h.x0, h.y1 - h.y0);
      g.strokeStyle = "rgba(" + c + ",.8)";
      g.lineWidth = 3;
      g.strokeRect(h.x0, h.y0, h.x1 - h.x0, h.y1 - h.y0);
    } else if (h.k === "d") {
      /* 도넛: 안쪽은 안전 */
      g.beginPath();
      g.ellipse(h.x, h.y, h.r, h.r * 0.6, 0, 0, 6.283);
      g.moveTo(h.x + h.r0, h.y);
      g.ellipse(h.x, h.y, h.r0, h.r0 * 0.6, 0, 0, 6.283, true);
      g.fillStyle = "rgba(" + c + "," + (0.08 + 0.26 * p) + ")";
      g.fill();
      g.strokeStyle = "rgba(" + c + ",.85)";
      g.lineWidth = 2.5;
      g.stroke();
    } else if (h.k === "s" && A.nd) {
      ndbSafe(A, h, p);
    } else if (h.k === "s") {
      g.fillStyle = "rgba(80,60,200," + 0.16 * p + ")";
      g.fillRect(A.o.x, A.o.y, DFA_W, DFA_H);
      var bb = dfbIm("kr_bubble");
      h.sf.forEach(function (q) {
        g.beginPath();
        g.ellipse(q[0], q[1], q[2], q[2] * 0.6, 0, 0, 6.283);
        g.fillStyle = "rgba(140,230,255,.25)";
        g.fill();
        g.strokeStyle = "rgba(170,240,255,.95)";
        g.lineWidth = 3;
        g.stroke();
        if (bb) {
          var s = (q[2] * 1.6) / bb.width;
          g.globalAlpha = 0.6;
          g.drawImage(bb, q[0] - (bb.width * s) / 2, q[1] - bb.height * s + 20, bb.width * s, bb.height * s);
          g.globalAlpha = 1;
        }
      });
    }
    g.restore();
  });
}
var dfbSdFx0 = drawSDFx;
drawSDFx = function () {
  dfbSdFx0();
  dfbDrawFx();
};
/* 위: 발동 그림 (플레이어 위) */
function dfbDrawTop() {
  var A = dfaAt(P.x, P.y);
  if (!A) return;
  A.Z.forEach(function (h) {
    if (h.k === "m" && h.t <= 0 && h.fk) {
      var im = dfbIm(A.p + "_" + h.fk + (h.fn ? Math.floor(performance.now() / 80) % h.fn : ""));
      if (!im) return;
      var s = (h.r * 2.1) / im.width,
        a = Math.min(1, (h.t + h.A) / 0.4, -h.t / 0.3);
      g.save();
      g.globalAlpha = a;
      g.drawImage(im, h.x - (im.width * s) / 2, h.y + 12 - im.height * s, im.width * s, im.height * s);
      g.restore();
    }
  });
  A.fx.forEach(function (f) {
    var p = 1 - f.t / f.T,
      ky = f.k + (f.n ? Math.min(f.n - 1, Math.floor(p * f.n)) : ""),
      im = dfbIm(ky);
    if (!im) return;
    if (f.w) {
      /* 숲·도서관: 여섯 칸 이펙트. 칸마다 그림 크기가 달라도 같은 배율, 발 자리 맞춤 (boss-nd.js) */
      var an = (DFB_ANC[ky.slice(0, 2)] || {})[ky.slice(3)] || [im.width / 2, im.height],
        s1 = f.w / (ky.slice(0, 3) === "gm_" ? 209 : ky.slice(3) === "ring" ? 270 : 190);
      g.save();
      g.globalAlpha = Math.min(1, (f.t / f.T) * 3);
      g.translate(Math.round(f.x), Math.round(f.y));
      if (f.fl) g.scale(-1, 1);
      g.drawImage(im, -an[0] * s1, -an[1] * s1, im.width * s1, im.height * s1);
      g.restore();
      return;
    }
    g.save();
    if (f.fly) {
      /* 날아가는 얼음 창 */
      g.translate(f.x + Math.cos(f.a) * f.L * p, f.y + Math.sin(f.a) * f.L * p);
      g.rotate(f.a);
      g.drawImage(im, -im.width / 2, -im.height / 2);
      g.restore();
      return;
    }
    var s = (f.s || 1) * (0.9 + 0.2 * p);
    g.globalAlpha = Math.min(1, (f.t / f.T) * 2.2);
    g.translate(f.x, f.y);
    if (f.fl) g.scale(-1, 1);
    g.drawImage(im, (-im.width * s) / 2, -im.height * s, im.width * s, im.height * s);
    g.restore();
  });
}
var dfbSdTop0 = drawSDTop;
drawSDTop = function () {
  dfbSdTop0();
  dfbDrawTop();
};
