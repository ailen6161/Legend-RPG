"use strict";
/* ===== 숲 · 도서관 새 몬스터 다섯의 특기 (유저 그림 2026.12.27, 구상 docs/new-mobs-brief.md) =====
   용암 몬스터 틀(lava-mobs.js lvAI · lvFire · lvMirror · lvDrawTele …)을 감싸서 새 종류를 더함. 표(LVM)는 dim-fields.js에 있음.
     ram   뿔 돌진: 나무 · 벽까지만 달림(그 뒤에 선 사람은 안전). 박으면 stn으로 넘어가 어질어질
     stn   어질어질(기절): 아무것도 못 함. af 그림을 A초 동안
     lob   호박 침: 포물선으로 날아가 목표 자리에서 터짐 + 끈적한 웅덩이(밟으면 느려짐)
     shell 호박 껍질: 체력 half 아래에서 한 번. 피해가 cut배만 들어감, 원래 피해로 최대 체력 brk만큼 때리면 깨지고 stn, 못 깨면 둘레 폭발
     sweep 도는 광선: 앞을 sw 라디안만큼 쓸고 지나감 (뒤로 돌아가면 안전)
     sink  잉크 숨기: 웅덩이 n곳 중 부글거리는 곳에서 튀어나옴. 숨은 동안은 안 맞음
     fan   꼬리 붓질: 앞쪽 반달
     rew   되감기: 체력 half 아래에서 한 번, T초 동안 최대 체력 brk만큼 때리면 끊기고 stn, 못 끊으면 3초 안의 가장 높던 체력으로
   멀티: 특기 번호 · 시간 · 자리는 lvSnap/lvApply가 그대로 보냄. 판정은 호스트, 웅덩이는 각자 자기 발밑만. sl에 100을 더해 보내면 느려지는 것이 이동이 아니라 공격 속도.
   looks.js 다음에 로드 (이름표 mobLabel까지 감쌈) */
var n2Pud = [] /* 끈적한 웅덩이 {x, y, r, t, T, k} */,
  N2_AS = 1.6; /* 느린 시간: 공격 간격 배율 */

function n2S(m) {
  return m.lk && LVM[m.type] ? LVM[m.type].s[m.lk - 1] : null;
}
function n2At(m, k) {
  var L = LVM[m.type].s;
  for (var i = 0; i < L.length; i++) if (L[i].k === k) return i + 1;
  return 0;
}
/* 특기 k로 바로 넘어감 (호스트) */
function n2Go(m, k) {
  var i = n2At(m, k),
    S = LVM[m.type].s[i - 1];
  if (!i) return false;
  m.lk = i;
  m.lt = S.T;
  m.lf = S.T > 0 ? 0 : 1;
  m.lx = Math.round(m.x);
  m.ly = Math.round(m.y);
  m.vx = m.vy = 0;
  if (k === "stn") n2Stun(m);
  return true;
}
/* 깨지고 박는 순간의 그림 (모든 화면) */
function n2Stun(m) {
  var L = LVM[m.type],
    f = (m.lface || 1) < 0 ? -1 : 1;
  (L.brk || []).forEach(function (k, i) {
    lvAddFx("lv_" + L.p + "_" + k, m.x + f * (m.r + 6), m.y - 6 + i * 12, 0.55);
  });
  if (L.bt) fx.push({ x: m.x, y: m.y - m.th, t: 1.1, s: L.bt, c: "#ffe9a8" });
}
function n2Hit(cx, cy, R, dmg, S) {
  if (inEll(P.x, P.y + 12, cx, cy, R, R * 0.55)) lvHurtMe(dmg, 0, S.sl, S.su);
  lvHitOthers(
    function (x, y) {
      return inEll(x, y + 12, cx, cy, R, R * 0.55);
    },
    dmg,
    0,
    { ax: cx, ay: cy, rx: R, ry: R * 0.55 },
    S.sl,
    S.su,
  );
}
/* 뿔 돌진이 닿는 거리: 나무 · 벽 앞까지. 한 번 돌진에 한 번만 잼 */
function n2Len(m, S) {
  var key = m.la + "|" + m.lx + "|" + m.ly;
  if (m.n2k === key) return m.n2l;
  var ux = Math.cos(m.la),
    uy = Math.sin(m.la),
    z = m.z,
    l = 0;
  while (l < S.L) {
    var x = m.x + ux * (l + 8),
      y = m.y + uy * (l + 8);
    if (x <= z.x || x >= z.x + z.w || y <= z.y || y >= z.y + z.h || mobBlocked(x, y, wyR(m))) break;
    l += 8;
  }
  m.n2k = key;
  return (m.n2l = Math.min(l, S.L));
}
/* 잉크 웅덩이 자리: 0번은 목표 발밑, 나머지는 둘레. 자리(정수)로 정해져 모든 화면이 같음 */
function n2Pts(m, S) {
  var key = m.lx + "|" + m.ly;
  if (m.n2pk === key) return m.n2p;
  var a0 = ((m.lx * 7 + m.ly * 13) % 628) / 100,
    z = m.z,
    ok = function (x, y) {
      return (
        x > z.x + 20 && x < z.x + z.w - 20 && y > z.y + 20 && y < z.y + z.h - 20 && !mobBlocked(x, y, 14)
      );
    },
    L = [];
  if (ok(m.lx, m.ly)) L.push([m.lx, m.ly]);
  for (var i = 1; i < S.n; i++) {
    var a = a0 + ((i - 1) * 6.283) / (S.n - 1);
    for (var d = S.d; d > 40; d -= 30) {
      var x = Math.round(m.lx + Math.cos(a) * d),
        y = Math.round(m.ly + Math.sin(a) * d * 0.7);
      if (ok(x, y)) {
        L.push([x, y]);
        break;
      }
    }
  }
  if (!L.length) L.push([Math.round(m.x), Math.round(m.y)]);
  m.n2pk = key;
  m.n2pi = (m.lx * 3 + m.ly * 7) % L.length;
  return (m.n2p = L);
}
/* 도는 광선의 지금 각도 (p 0~1) */
function n2Ang(m, S, p) {
  return m.la + ((m.lx + m.ly) & 1 ? 1 : -1) * S.sw * (p - 0.5);
}
/* 앞쪽 반달 안인가 (바닥은 세로가 0.55배로 눌려 보이는 원) */
function n2InFan(px, py, m, S) {
  var x = px - m.x,
    y = (py - m.y) / 0.55,
    a = Math.atan2(y, x) - Math.atan2(Math.sin(m.la) / 0.55, Math.cos(m.la));
  a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  return Math.hypot(x, y) < S.R + 5 && (a < S.h || Math.hypot(x, y) < 24);
}
/* 숨은 동안만 m.hide (spawn.js의 빨간 동그라미와 따로 셈) */
function n2Hide(m) {
  var S = n2S(m);
  if (S && S.k === "sink" && m.lt > 0 && m.lt < S.T - S.dn) {
    if (!m.hide) {
      m.hide = true;
      m.n2h = 1;
    }
  } else if (m.n2h) {
    m.n2h = 0;
    if (!(m.born > 0)) m.hide = false;
  }
}

/* ----- 발동 (host면 피해도) ----- */
var N2F = {
  ram: function (m, S, host, dmg) {
    var L = n2Len(m, S),
      x = m.x,
      y = m.y,
      a = m.la;
    m.n2d = 0;
    lvAddFx("lv_" + LVM[m.type].p + "_dust", x, y + 14, 0.5);
    if (!host) return;
    if (lvInLine(P.x, P.y, x, y, a, L, S.w)) lvHurtMe(dmg, 0, S.sl, S.su);
    lvHitOthers(
      function (px, py) {
        return lvInLine(px, py, x, y, a, L, S.w);
      },
      dmg,
      0,
      null,
      S.sl,
      S.su,
    );
  },
  lob: function (m, S, host, dmg) {
    var cx = m.lx,
      cy = m.ly + 10;
    rings.push({ x: cx, y: cy, r: S.R, t: 0.4, T: 0.4, c: lvRGB(m) });
    n2Pud.push({ x: cx, y: cy, r: S.R * 0.8, t: S.pt, T: S.pt, k: S.fk });
    if (host) n2Hit(cx, cy, S.R, dmg, S);
  },
  shell: function (m, S, host, dmg) {
    rings.push({ x: m.x, y: m.y + 10, r: S.R, t: 0.45, T: 0.45, c: lvRGB(m) });
    lvAddFx(S.fk, m.x, m.y + 6, 0.55);
    if (host) n2Hit(m.x, m.y + 10, S.R, dmg, S);
  },
  sweep: function (m) {
    m.n2o = {};
  },
  sink: function (m, S, host, dmg) {
    var L = n2Pts(m, S),
      p = L[m.n2pi];
    m.x = p[0];
    m.y = p[1];
    if (!host) {
      m.tx = p[0];
      m.ty = p[1];
    }
    rings.push({ x: p[0], y: p[1] + 10, r: S.R, t: 0.4, T: 0.4, c: lvRGB(m) });
    lvAddFx(S.fk, p[0], p[1] + 26, 0.5);
    n2Hide(m);
    if (host) n2Hit(p[0], p[1] + 10, S.R, dmg, S);
  },
  fan: function (m, S, host, dmg) {
    lvAddFx(S.fk, m.x + Math.cos(m.la) * S.R * 0.45, m.y + 34 + Math.sin(m.la) * S.R * 0.3, 0.4);
    if (!host) return;
    if (n2InFan(P.x, P.y, m, S)) lvHurtMe(dmg, 0, S.sl, S.su);
    lvHitOthers(
      function (x, y) {
        return n2InFan(x, y, m, S);
      },
      dmg,
      0,
      null,
      S.sl,
      S.su,
    );
  },
  rew: function (m, S, host) {
    lvAddFx(S.fk, m.x, m.y + 30, 0.7);
    fx.push({ x: m.x, y: m.y - m.th, t: 1.3, s: "시간을 되감았다", c: "#ffe08a" });
    if (host) m.hp = Math.min(m.max, Math.max(m.hp, m.n2b || 0));
  },
};
var n2Fire0 = lvFire;
lvFire = function (m, S, host) {
  if (!N2F[S.k]) return n2Fire0(m, S, host);
  N2F[S.k](m, S, host, Math.round(m.dmg * (S.dm || 0)));
};

/* ----- 호스트 ----- */
var n2AI0 = lvAI;
lvAI = function (m, dt, tg, pin, d, dx, dy) {
  var L = LVM[m.type],
    S = n2S(m),
    lost = Math.max(0, (m.n2hp === undefined ? m.hp : m.n2hp) - m.hp); /* 지난번 뒤로 깎인 체력 */
  m.n2hp = m.hp;
  if (L.half) {
    /* 최근 3초 동안 가장 높던 체력 (되감기) */
    m.n2t = (m.n2t || 0) + dt;
    if (!m.n2H || m.n2t > 0.3) {
      m.n2t = 0;
      (m.n2H = m.n2H || []).push(m.hp + lost);
      if (m.n2H.length > 10) m.n2H.shift();
    }
    if (!S && !m.n2u && m.prov > 0 && m.hp < m.max * L.half) {
      var top = Math.max.apply(null, m.n2H);
      if (L.half1 !== "rew" || top - m.hp > m.max * 0.15) {
        m.n2u = 1;
        m.n2a = 0;
        m.n2b = Math.min(top, m.hp + m.max * 0.4);
        return n2Go(m, L.half1);
      }
    }
  }
  if (S && (S.k === "shell" || S.k === "rew") && m.lt > 0) {
    m.n2a = (m.n2a || 0) + lost / (S.cut || 1);
    if (m.n2a >= m.max * S.brk) return n2Go(m, "stn");
  }
  if (S && S.k === "ram" && m.lt <= 0) {
    var len = n2Len(m, S),
      st = Math.min((S.L / S.A) * dt, len - (m.n2d || 0));
    m.n2d = (m.n2d || 0) + st;
    m.x += Math.cos(m.la) * st;
    m.y += Math.sin(m.la) * st;
    if (m.n2d >= len - 0.5 && len < S.L) return n2Go(m, "stn");
  }
  if (S && S.k === "sweep" && m.lt <= 0) n2Sweep(m, S);
  var r = n2AI0(m, dt, tg, pin, d, dx, dy);
  if (S && S.k === "ram" && m.lk && m.lt <= 0) {
    m.vx = (Math.cos(m.la) * S.L) / S.A;
    m.vy = (Math.sin(m.la) * S.L) / S.A;
  }
  n2Hide(m);
  return r;
};
/* 광선에 닿은 사람: 한 번 쓸 때 한 사람에 한 번 */
function n2Sweep(m, S) {
  var a = n2Ang(m, S, Math.min(1, -m.lt / S.A)),
    O = m.n2o || (m.n2o = {}),
    dmg = Math.round(m.dmg * S.dm),
    now = performance.now();
  if (!O.me && !P.safe && !P.dead && lvInLine(P.x, P.y, m.x, m.y, a, S.L, S.w)) {
    O.me = 1;
    lvHurtMe(dmg, 0, S.sl, S.su);
  }
  if (!NET.online) return;
  Object.keys(others).forEach(function (id) {
    var o = others[id];
    if (O[id] || o.dead || o.safe || now - o.last > 3000) return;
    if (!lvInLine(netPX(o), netPY(o), m.x, m.y, a, S.L, S.w)) return;
    O[id] = 1;
    netHurt(o, dmg, S.sl || 0, null, 0, S.su);
  });
}
var n2Mir0 = lvMirror;
lvMirror = function (m, dt) {
  n2Mir0(m, dt);
  n2Hide(m);
};
var n2App0 = lvApply;
lvApply = function (m, e) {
  var k0 = m.lk;
  n2App0(m, e);
  var S = n2S(m);
  if (S && S.k === "stn" && m.lk !== k0 && m.lt > -0.6) n2Stun(m);
  n2Hide(m);
};
/* 호박 껍질: 피해가 조금만 들어감 (때린 사람 화면에서 줄여 보냄) */
var n2Hm0 = hitMob;
hitMob = function (m, dmg, kb) {
  var S = n2S(m);
  if (S && S.k === "shell" && m.lt > 0) dmg = Math.max(1, Math.round(dmg * S.cut));
  return n2Hm0(m, dmg, kb);
};

/* ----- 느린 시간 (모래시계 기사): 공격 간격이 길어짐 ----- */
var n2Slow0 = applySlow;
applySlow = function (s) {
  if (!(s >= 100)) return n2Slow0(s);
  if (hidMiss()) return;
  if (!(P.n2as > 0)) fx.push({ x: P.x, y: P.y - 34, t: 1.1, s: "공격이 느려졌다", c: "#ffe08a" });
  P.n2as = Math.max(P.n2as || 0, Math.min(6, s - 100));
};
var n2Atk0 = attack;
attack = function () {
  var c0 = P.cd;
  n2Atk0();
  if (P.cd > c0 && P.cd > 0 && P.n2as > 0) P.cd *= N2_AS;
};
var n2Txt0 = j2BuffTxt;
j2BuffTxt = function () {
  return n2Txt0() + (P.n2as > 0 ? "공격 느려짐 " + Math.ceil(P.n2as) + "초  " : "");
};
var n2Up0 = update;
update = function (dt) {
  n2Up0(dt);
  if (P.n2as > 0) P.n2as = P.dead ? 0 : P.n2as - dt;
  for (var i = n2Pud.length - 1; i >= 0; i--) {
    var q = n2Pud[i];
    q.t -= dt;
    if (q.t <= 0) n2Pud.splice(i, 1);
    else if (!P.dead && !P.safe && q.t < q.T - 0.3 && inEll(P.x, P.y + 12, q.x, q.y, q.r, q.r * 0.5))
      applySlow(0.4);
  }
};

/* ----- 그리기 ----- */
function n2Im(k) {
  var im = IMG[k];
  return im && im.complete && im.naturalWidth ? im : null;
}
function n2Ring(x, y, R, p, c) {
  g.fillStyle = "rgba(" + c + "," + (0.1 + 0.16 * p) + ")";
  g.beginPath();
  g.ellipse(x, y, R, R * 0.55, 0, 0, 6.28);
  g.fill();
  g.strokeStyle = "rgba(" + c + ",.5)";
  g.lineWidth = 2;
  g.stroke();
  g.strokeStyle = "rgba(" + c + ",.85)";
  g.beginPath();
  g.ellipse(x, y, R * p, R * p * 0.55, 0, 0, 6.28);
  g.stroke();
}
function n2Draw(im, x, y, s, a) {
  g.globalAlpha = a;
  g.drawImage(im, x - (im.width * s) / 2, y - (im.height * s) / 2, im.width * s, im.height * s);
  g.globalAlpha = 1;
}
/* 바닥: 웅덩이 · 경고 */
var N2T = {
  ram: function (m, S, p, c) {
    var L = n2Len(m, S);
    g.translate(m.x, m.y + 6);
    g.rotate(m.la);
    g.fillStyle = "rgba(" + c + "," + (0.12 + 0.14 * p) + ")";
    g.fillRect(0, -S.w / 2, L, S.w);
    g.fillStyle = "rgba(" + c + "," + (0.18 + 0.2 * p) + ")";
    g.fillRect(0, -S.w / 2, L * p, S.w);
    g.strokeStyle = "rgba(" + c + ",.6)";
    g.lineWidth = 1.5;
    g.strokeRect(0, -S.w / 2, L, S.w);
  },
  lob: function (m, S, p, c) {
    n2Ring(m.lx, m.ly + 10, S.R, p, c);
  },
  shell: function (m, S, p, c) {
    if (m.lt < 1.3) n2Ring(m.x, m.y + 10, S.R, 1 - m.lt / 1.3, c);
  },
  sweep: function (m, S, p, c) {
    var a0 = n2Ang(m, S, 0),
      a1 = n2Ang(m, S, 1);
    g.fillStyle = "rgba(" + c + "," + (0.04 + 0.06 * p) + ")";
    g.beginPath();
    g.moveTo(m.x, m.y + 4);
    g.arc(m.x, m.y + 4, S.L, a0, a1, a1 < a0);
    g.fill();
    /* 광선이 시작하는 쪽 */
    g.translate(m.x, m.y + 4);
    g.rotate(a0);
    g.fillStyle = "rgba(" + c + "," + (0.2 + 0.24 * p) + ")";
    g.fillRect(0, -S.w / 2, S.L * p, S.w);
  },
  sink: function (m, S, p, c) {
    var pud = n2Im("lv_wi_puddle"),
      bub = n2Im("lv_wi_bubble"),
      q = Math.min(1, (S.T - m.lt) / 0.5);
    n2Pts(m, S).forEach(function (o, i) {
      var hot = i === m.n2pi && m.lt < S.hot;
      if (hot && m.lt < S.hot - 0.35) n2Ring(o[0], o[1] + 10, S.R, 1 - m.lt / (S.hot - 0.35), c);
      if (hot && bub) n2Draw(bub, o[0], o[1] + 6, 0.95 + 0.06 * Math.sin(performance.now() / 60), 1);
      else if (pud) n2Draw(pud, o[0], o[1] + 10, q, 0.92);
    });
  },
  fan: function (m, S, p, c) {
    var a = Math.atan2(Math.sin(m.la) / 0.55, Math.cos(m.la));
    g.translate(m.x, m.y + 10);
    g.scale(1, 0.55);
    [
      [S.R, 0.12 + 0.12 * p],
      [S.R * p, 0.16 + 0.16 * p],
    ].forEach(function (r) {
      g.fillStyle = "rgba(" + c + "," + r[1] + ")";
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, r[0], a - S.h, a + S.h);
      g.fill();
    });
  },
  rew: function (m, S, p) {
    var im = n2Im("lv_wk_clock");
    if (!im) return;
    g.translate(m.x, m.y + 10);
    g.scale(1, 0.55);
    g.rotate(-p * 6.28);
    n2Draw(im, 0, 0, 1, 0.35 + 0.4 * p);
  },
};
var n2Tele0 = lvDrawTele;
lvDrawTele = function () {
  n2Pud.forEach(function (q) {
    var im = n2Im(q.k);
    if (!im || Math.abs(q.x - CCX) > 700 || Math.abs(q.y - CCY) > 500) return;
    n2Draw(
      im,
      q.x,
      q.y,
      ((q.r * 2) / im.width) * Math.min(1, 0.5 + (q.T - q.t) * 3),
      Math.min(1, q.t / 0.8) * 0.9,
    );
  });
  n2Tele0();
  mobs.forEach(function (m) {
    var S = m.lk && m.lt > 0 && !m.dead ? n2S(m) : null;
    if (!S || !N2T[S.k] || Math.abs(m.x - CCX) > 800 || Math.abs(m.y - CCY) > 620) return;
    g.save();
    N2T[S.k](m, S, Math.max(0, Math.min(1, 1 - m.lt / S.T)), lvRGB(m));
    g.restore();
  });
};
/* 몸: 숨은 동안은 안 그림, 어질어질하면 머리 위에 별 */
var n2Mob0 = drawMob;
drawMob = function (m) {
  if (m.n2h) return;
  n2Mob0(m);
  var S = m.lk ? n2S(m) : null;
  if (!S || S.k !== "stn") return;
  var im = n2Im("lv_fd_stars"),
    t = performance.now() / 1000;
  if (im) n2Draw(im, Math.round(m.x + Math.sin(t * 5) * 3), Math.round(m.y - m.th + 2), 0.8, 1);
};
var n2Lab0 = mobLabel;
mobLabel = function (m) {
  if (!m.n2h) n2Lab0(m);
};
/* 위: 날아가는 호박 침 · 도는 광선 · 호박에 갇힌 나 */
var n2Fx0 = lvDrawFx;
lvDrawFx = function (dt) {
  n2Fx0(dt);
  mobs.forEach(function (m) {
    var S = m.lk && !m.dead ? n2S(m) : null,
      im;
    if (!S || Math.abs(m.x - CCX) > 900 || Math.abs(m.y - CCY) > 700) return;
    if (S.k === "lob" && m.lt > 0 && m.lt < S.fly && (im = n2Im(S.pk))) {
      var q = 1 - m.lt / S.fly,
        x0 = m.x + (m.lx < m.x ? -1 : 1) * (m.r + 14),
        x = x0 + (m.lx - x0) * q,
        y = m.y - 14 + (m.ly + 14 - m.y) * q - 260 * q * (1 - q);
      glow(x, y, 30, lvRGB(m), 0.4);
      n2Draw(im, x, y, 0.8, 1);
    }
    if (S.k === "sweep" && m.lt <= 0 && m.lt > -S.A && (im = n2Im(S.fk))) {
      var p = -m.lt / S.A,
        a = n2Ang(m, S, p);
      g.save();
      g.globalAlpha = Math.min(1, (1 - p) * 5, p * 12 + 0.3);
      g.translate(m.x + Math.cos(a) * 22, m.y - 12 + Math.sin(a) * 14);
      g.rotate(a);
      g.drawImage(im, 0, (-im.height * S.fs) / 2, S.L - 22, im.height * S.fs);
      g.restore();
      glow(m.x + Math.cos(a) * 60, m.y - 12 + Math.sin(a) * 60, 60, lvRGB(m), 0.35);
    }
  });
};
var n2Pl0 = drawPlayer;
drawPlayer = function (d) {
  var r = n2Pl0(d),
    q = P.stun > 0.05 && !P.dead && dfZoneAt(P.x, P.y);
  if (q && q.k === "fa") {
    var im = n2Im("lv_fa_amber");
    if (im) n2Draw(im, P.x, P.y - 12, 0.72, 0.72);
  }
  return r;
};
