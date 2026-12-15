"use strict";
/* 결투장 (유저 요청 "전직 교관 쪽에 결투장 만들어줘. 아직은 1 대 1만")
   - 광장 전직 교관 위쪽 검은 돌 원판(img/arena_pad.png)의 붉은 차원문 → 결투장 구역 du (그림 img/arena_bg.webp, tools/cut-arena.py)
   - 결투장 안에서 다른 사람 가까이 가면 [결투 신청] → 상대가 수락하면 양쪽 끝으로 옮겨 3초 뒤 시작 (한 번에 한 판)
   - 상대 캐릭터 자리에 보이지 않는 "과녁 몬스터"(m.pvp)를 두어 원래 공격·스킬이 그대로 맞는다. 맞힌 피해는 duel 메시지로 상대에게,
     상대 화면에서 hurt()로 방어력·회피를 계산. 체력이 0이 되면 죽지 않고 패배(체력 1) → 끝나면 둘 다 체력·마나 가득.
   - 메시지 duel: req(신청) · ans(수락/거절) · hit(피해) · end(끝, w = 이긴 사람 id, 0이면 무승부). pos에 du(결투 상대 id)를 실어 구경꾼도 안다.
   이 파일은 lava-mobs.js 다음, main.js 앞에 로드한다 (최상위에서 ZONES·SZ·MT·PORTALS에 넣고 함수 몇 개를 감싼다) */

var ARX = 13800,
  ARY = 0,
  AR_W = 1536,
  AR_H = 1024,
  AR_PAD = { x: 1182, y: 2398 }, // 광장 입구 원판 (전직 교관 1067,2459 오른쪽 위, 화분과 물가 사이)
  AR_IN = { x: ARX + 770, y: ARY + 615 }, // 결투장에 들어오면 서는 곳 (아래 철문 앞)
  AR_SPOT = [
    { x: ARX + 520, y: ARY + 500 },
    { x: ARX + 1020, y: ARY + 500 },
  ], // 결투 시작 자리 (신청한 사람 왼쪽 · 받은 사람 오른쪽)
  DUEL_MUL = 0.8, // 사람끼리 피해 배율: 받는 쪽 방어력(hurt)까지 들어가면 같은 장비끼리 25~50초쯤 (Lv.110·210 골렘·오크 장비 +5로 잼)
  DUEL_TIME = 120, // 결투 시간 (초). 지나면 무승부
  DUEL_ASK = 15; // 신청 기다리는 시간 (초)

/* 걸을 수 있는 곳: 바닥 (그림 좌표, 위로 갈수록 살짝 좁아지는 사다리꼴을 세 칸으로) */
ZONES.push({
  id: "du",
  x: ARX,
  y: ARY,
  w: AR_W,
  h: AR_H,
  i: 0,
  walk: [
    [345, 295, 860, 130],
    [325, 425, 900, 150],
    [308, 575, 935, 150],
  ].map(function (r) {
    return { x: ARX + r[0], y: ARY + r[1], w: r[2], h: r[3] };
  }),
});
SZ.du = { x: ARX + 308, y: ARY + 295, w: 935, h: 430 };
MT.duelp = {
  name: "결투 상대",
  lv: 1,
  hp: 1,
  xp: 0,
  g: 0,
  dmg: 0,
  sp: 0,
  ad: 0,
  th: 44,
  r: 14,
  z: "du",
  nor: 1,
};
PORTALS.push(
  {
    x: AR_PAD.x,
    y: AR_PAD.y,
    l: "결투장으로",
    t: "결투장 (1 대 1)",
    c: "r",
    to: [AR_IN.x, AR_IN.y, "결투장"],
  },
  {
    x: ARX + 770,
    y: ARY + 712,
    l: "마을 광장으로",
    t: "귀환",
    to: [AR_PAD.x - 50, AR_PAD.y + 40, "마을 광장"],
  },
);
var AR_IMG = {};
["arena_bg", "arena_pad"].forEach(function (k) {
  var im = new Image();
  im.src = "img/" + k + (k === "arena_bg" ? ".webp" : ".png");
  AR_IMG[k] = im;
});

var DUEL = {
  st: 0,
  op: null,
  opn: "",
  t: 0,
  side: 0,
  dm: null,
  out: 0,
  outT: 0,
  inv: null,
  res: "",
  gone: 0,
};
/* st: 0 없음 · 1 신청하고 기다림 · 2 시작 전 3초 · 3 결투 중 · 4 결과 보여 줌 */

function arIn(x, y) {
  return x >= ARX && x < ARX + AR_W && y >= ARY && y < ARY + AR_H;
}
/* pos 메시지에 싣는 값 (net.js): 결투 중이면 상대 id */
function duelTag() {
  return DUEL.st === 2 || DUEL.st === 3 ? DUEL.op : 0;
}
function duelOn() {
  return DUEL.st === 2 || DUEL.st === 3;
}
/* 결투장 안에서 지금 다른 두 사람이 결투 중인가 (한 번에 한 판) */
function duelBusyArena() {
  if (duelOn()) return true;
  var now = performance.now();
  return Object.keys(others).some(function (id) {
    var o = others[id];
    return o.du && now - (o.last || 0) < 5000 && arIn(o.x, o.y);
  });
}
function duelEsc(s) {
  return String(s || "").replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function duelMsg(s, c) {
  fx.push({ x: P.x, y: P.y - 40, t: 2, s: s, c: c || "#ffe28a" });
}
/* 신청할 수 있는 가장 가까운 사람 */
function duelNear() {
  if (!NET.online || DUEL.st !== 0 || P.dead || !arIn(P.x, P.y)) return null;
  var best = null,
    bd = 90,
    now = performance.now();
  Object.keys(others).forEach(function (id) {
    var o = others[id];
    if (o.dead || o.du || now - (o.last || 0) > 3000 || !arIn(o.x, o.y)) return;
    var d = Math.hypot(o.x - P.x, o.y - P.y);
    if (d < bd) {
      bd = d;
      best = o;
    }
  });
  return best;
}
function duelRequest() {
  var o = duelNear();
  if (!o) return;
  if (duelBusyArena()) {
    duelMsg("다른 결투가 끝나면 신청할 수 있어요");
    return;
  }
  NET.send("duel", { op: "req", to: o.id });
  DUEL.st = 1;
  DUEL.op = o.id;
  DUEL.opn = o.name || "상대";
  DUEL.t = DUEL_ASK + 1;
  duelMsg(DUEL.opn + "님에게 결투를 신청했어요");
}
function duelAnswer(ok) {
  var v = DUEL.inv;
  if (!v) return;
  DUEL.inv = null;
  $("dinv").style.display = "none";
  if (ok && (DUEL.st !== 0 || !arIn(P.x, P.y) || P.dead || duelBusyArena())) ok = false;
  NET.send("duel", { op: "ans", to: v.id, ok: ok ? 1 : 0 });
  if (ok) duelBegin(v.id, v.name, 1);
}
/* 시작: 양쪽 끝 자리로, 체력·마나 가득, 3초 뒤 시작 */
function duelBegin(id, name, side) {
  DUEL.st = 2;
  DUEL.op = id;
  DUEL.opn = name || "상대";
  DUEL.side = side;
  DUEL.t = 3;
  DUEL.out = 0;
  DUEL.gone = 0;
  var s = AR_SPOT[side];
  P.x = s.x;
  P.y = s.y;
  P.tx = null;
  P.face = { x: side ? -1 : 1, y: 0 };
  P.hp = P.max;
  P.mp = P.mm;
  P.burn = 0;
  P.slow = 0;
}
function duelFight() {
  DUEL.st = 3;
  DUEL.t = DUEL_TIME;
  var o = others[DUEL.op] || { x: AR_SPOT[1 - DUEL.side].x, y: AR_SPOT[1 - DUEL.side].y };
  DUEL.dm = {
    type: "duelp",
    pvp: DUEL.op,
    nid: "D" + DUEL.op,
    name: DUEL.opn,
    x: o.x,
    y: o.y,
    hp: 1,
    max: 1,
    r: 14,
    th: 44,
    z: SZ.du,
    cd: 0,
    flash: 0,
    wt: 0,
    atk: 0,
    dead: false,
  };
  mobs.push(DUEL.dm);
  duelBig("시작!", "#ffe28a");
}
/* 끝: res = "win" | "lose" | "draw" | "" (그냥 끝) */
function duelFinish(res, why) {
  if (DUEL.dm) DUEL.dm.dead = true;
  mobs = mobs.filter(function (m) {
    return !m.pvp;
  });
  DUEL.dm = null;
  DUEL.st = 4;
  DUEL.t = 3.5;
  DUEL.res = res;
  P.hp = P.max;
  P.mp = P.mm;
  P.burn = 0;
  P.slow = 0;
  if (P.dead) {
    P.dead = false;
    $("dead").style.display = "none";
  }
  if (res === "win") duelBig("승리!", "#ffe28a");
  else if (res === "lose") duelBig("패배", "#ff9a8a");
  else if (res === "draw") duelBig("무승부", "#cfe8ff");
  else duelBig("결투 끝", "#cfe8ff");
  if (why) duelMsg(why);
}
function duelEnd(w, why) {
  NET.send("duel", { op: "end", to: DUEL.op, w: w || 0 });
  duelFinish(!w ? "draw" : w === MY_ID ? "win" : "lose", why);
}
var duelBigT = 0;
function duelBig(s, c) {
  var el = $("duelbig");
  el.textContent = s;
  el.style.color = c;
  el.style.display = "block";
  el.classList.remove("pop");
  void el.offsetWidth;
  el.classList.add("pop");
  duelBigT = 1.2;
}

/* 과녁(상대 자리)을 맞힘 → 피해를 모아 상대에게 보냄 */
function duelHitDummy(m, dmg) {
  if (DUEL.st !== 3 || m.hide || m.dead) return;
  var n = Math.max(1, Math.round(dmg * DUEL_MUL));
  DUEL.out += n;
  m.flash = 0.12;
  /* 숫자는 안 띄움: 실제 피해는 상대 방어력으로 상대 화면에서 정해짐 (위 결투 막대에 체력이 보임) */
  var ha = Math.atan2(m.y - P.y, m.x - P.x);
  if (pfxCrit) pfx("crit", m.x, m.y + 12, { sc: 0.7, sp: 1.2 });
  else pfx("spark", m.x - Math.cos(ha) * 8, m.y - 8, { a: ha, sc: 0.7, sp: 1.2 });
  pfxCrit = false;
}
var duelHitMob0 = hitMob;
hitMob = function (m, dmg, kb) {
  if (m && m.pvp) return duelHitDummy(m, dmg);
  return duelHitMob0(m, dmg, kb);
};
/* 결투 중에는 죽지 않고 진다 */
var duelDie0 = die;
die = function () {
  if (DUEL.st === 3) {
    P.hp = 1;
    duelEnd(DUEL.op, DUEL.opn + "님에게 졌어요");
    return;
  }
  if (DUEL.st === 2 || DUEL.st === 4) {
    P.hp = 1;
    return;
  }
  duelDie0();
};

/* 메시지 (net.js가 "duel" 이벤트를 여기로 넘김) */
NETH.duel = function (f, n, d) {
  if (d.to !== MY_ID) return;
  if (d.op === "req") {
    if (DUEL.st !== 0 || DUEL.inv || !arIn(P.x, P.y) || P.dead || duelBusyArena()) {
      NET.send("duel", { op: "ans", to: f, ok: 0, busy: 1 });
      return;
    }
    DUEL.inv = { id: f, name: n, t: DUEL_ASK };
    $("dinvtx").innerHTML = "<b>" + duelEsc(n) + "</b>님이<br>결투를 신청했어요 ⚔";
    $("dinv").style.display = "block";
    $("dinvt").style.width = "100%";
  } else if (d.op === "ans") {
    if (DUEL.st !== 1 || DUEL.op !== f) return;
    if (d.ok) duelBegin(f, n, 0);
    else {
      DUEL.st = 0;
      duelMsg(d.busy ? n + "님은 지금 결투를 받을 수 없어요" : n + "님이 결투를 거절했어요", "#ff9a8a");
    }
  } else if (d.op === "hit") {
    if (DUEL.st !== 3 || DUEL.op !== f) return;
    hurt(Math.max(1, Math.min(999999, d.d | 0)));
  } else if (d.op === "end") {
    if (!duelOn() || DUEL.op !== f) return;
    duelFinish(
      !d.w ? "draw" : d.w === MY_ID ? "win" : "lose",
      !d.w ? "" : d.w === MY_ID ? n + "님을 이겼어요!" : "",
    );
  }
};

/* 매 프레임 (update 뒤) */
function duelTick(dt) {
  if (duelBigT > 0) {
    duelBigT -= dt;
    if (duelBigT <= 0) $("duelbig").style.display = "none";
  }
  /* 받은 신청 시간 */
  if (DUEL.inv) {
    DUEL.inv.t -= dt;
    $("dinvt").style.width = Math.max(0, (DUEL.inv.t / DUEL_ASK) * 100) + "%";
    if (DUEL.inv.t <= 0 || !arIn(P.x, P.y)) duelAnswer(false);
  }
  var o = DUEL.op ? others[DUEL.op] : null,
    now = performance.now(),
    stale = !o || now - (o.last || 0) > 6000;
  if (DUEL.st === 1) {
    DUEL.t -= dt;
    if (DUEL.t <= 0 || stale || !arIn(P.x, P.y)) {
      DUEL.st = 0;
      if (DUEL.t <= 0) duelMsg(DUEL.opn + "님이 답하지 않았어요", "#ff9a8a");
    }
  } else if (DUEL.st === 2 || DUEL.st === 3) {
    /* 내가 결투장을 나감 → 기권 */
    if (!arIn(P.x, P.y)) {
      duelEnd(DUEL.op, "결투장을 나가서 기권했어요");
    } else if (stale || !arIn(o.x, o.y)) {
      /* 상대가 나감·끊김 */
      if (DUEL.st === 3) duelEnd(MY_ID, DUEL.opn + "님이 나가서 이겼어요");
      else {
        DUEL.st = 0;
        duelMsg(DUEL.opn + "님이 나가서 결투가 취소됐어요", "#ff9a8a");
      }
    } else if (DUEL.st === 2) {
      var c0 = Math.ceil(DUEL.t);
      DUEL.t -= dt;
      var c1 = Math.ceil(DUEL.t);
      if (c1 !== c0 && c1 > 0) duelBig(String(c1), "#fff");
      if (c0 === 3 && DUEL.t > 2.95) duelBig("3", "#fff");
      if (DUEL.t <= 0) duelFight();
    } else {
      DUEL.t -= dt;
      /* 상대 화면에서 이미 끝났는데(du가 내가 아님) 끝 메시지를 못 받음 → 그냥 끝 */
      if (DUEL_TIME - DUEL.t > 4 && o.du !== MY_ID) DUEL.gone += dt;
      else DUEL.gone = 0;
      if (DUEL.gone > 2.5) duelFinish("", "결투가 끝났어요");
      else if (DUEL.t <= 0 && DUEL.side === 0) duelEnd(0, "시간이 다 돼서 무승부예요");
      else if (DUEL.t <= -3) duelFinish("draw", "시간이 다 돼서 무승부예요");
      else if (DUEL.dm) {
        /* 과녁을 상대 위치로 */
        DUEL.dm.x = netPX(o);
        DUEL.dm.y = netPY(o);
        DUEL.dm.hide = !!o.dead;
        DUEL.dm.flash -= dt;
      }
    }
    /* 모은 피해 보내기 (0.15초마다 한 번) */
    DUEL.outT -= dt;
    if (DUEL.st === 3 && DUEL.out > 0 && DUEL.outT <= 0) {
      NET.send("duel", { op: "hit", to: DUEL.op, d: DUEL.out });
      DUEL.out = 0;
      DUEL.outT = 0.15;
    }
  } else if (DUEL.st === 4) {
    DUEL.t -= dt;
    if (DUEL.t <= 0) {
      DUEL.st = 0;
      DUEL.op = null;
    }
  }
  duelUI(o);
}
var duelUIKey = "";
function duelUI(o) {
  var near = duelNear(),
    inA = arIn(P.x, P.y);
  setDisp("duelbtn", near && !nearPortal ? "block" : "none");
  if (near) {
    var bt = "⚔ " + (near.name || "상대") + "에게 결투 신청 (E)";
    if ($("duelbtn").textContent !== bt) $("duelbtn").textContent = bt;
  }
  /* 위쪽 결투 막대: 내 결투 · 또는 구경 중인 결투 */
  var a = null,
    b = null;
  if (duelOn() && o) {
    a = { n: myName || "나", hp: P.hp, mx: P.max };
    b = { n: DUEL.opn, hp: o.hp, mx: o.max };
  } else if (inA) {
    var now = performance.now();
    Object.keys(others).some(function (id) {
      var p = others[id],
        q = p.du && others[p.du];
      if (!q || now - (p.last || 0) > 5000 || !arIn(p.x, p.y) || id > p.du) return false;
      a = { n: p.name, hp: p.hp, mx: p.max };
      b = { n: q.name, hp: q.hp, mx: q.max };
      return true;
    });
  }
  setDisp("duelhud", a ? "flex" : "none");
  if (!a) return;
  var tm = DUEL.st === 3 ? Math.max(0, Math.ceil(DUEL.t)) : DUEL.st === 2 ? DUEL_TIME : -1,
    key = [a.n, Math.round(a.hp), a.mx, b.n, Math.round(b.hp), b.mx, tm].join("|");
  if (key === duelUIKey) return;
  duelUIKey = key;
  var bar = function (p, cls) {
    var r = Math.max(0, Math.min(1, (p.hp || 0) / (p.mx || 1)));
    return (
      '<div class="dhp ' +
      cls +
      '"><span>' +
      duelEsc(p.n) +
      '</span><b><i style="width:' +
      (r * 100).toFixed(1) +
      '%"></i></b><em>' +
      Math.max(0, Math.round(p.hp || 0)) +
      "</em></div>"
    );
  };
  $("duelhud").innerHTML =
    bar(a, "dhl") +
    '<div class="dvs">⚔<small>' +
    (tm >= 0 ? Math.floor(tm / 60) + ":" + ("0" + (tm % 60)).slice(-2) : "구경 중") +
    "</small></div>" +
    bar(b, "dhr");
}
$("duelbtn").addEventListener("click", duelRequest);
$("dinvok").addEventListener("click", function () {
  duelAnswer(true);
});
$("dinvno").addEventListener("click", function () {
  duelAnswer(false);
});
window.addEventListener("keydown", function (e) {
  if (e.target && e.target.tagName === "INPUT") return;
  if (e.code === "KeyE" && !nearPortal && duelNear()) duelRequest();
});

/* 감싸기: 매 프레임 · 바닥 그림 · 지역 이름 · 광장 입구 원판 */
var duelUpdate0 = update;
update = function (dt) {
  duelUpdate0(dt);
  if (started) duelTick(dt);
};
var duelGround0 = drawGround;
drawGround = function (cx, cy, vw, vh) {
  if (zoneOf(P.x, P.y).id !== "du") return duelGround0(cx, cy, vw, vh);
  g.fillStyle = "#1c1814";
  g.fillRect(cx, cy, vw, vh);
  var im = AR_IMG.arena_bg;
  if (im.complete && im.naturalWidth) g.drawImage(im, ARX, ARY, AR_W, AR_H);
};
var duelExtras0 = drawExtras;
drawExtras = function () {
  var im = AR_IMG.arena_pad;
  if (im.complete && im.naturalWidth && Math.abs(P.x - AR_PAD.x) < 700 && Math.abs(P.y - AR_PAD.y) < 500)
    g.drawImage(im, AR_PAD.x - im.width / 2, AR_PAD.y - im.height / 2 + 4);
  duelExtras0();
  /* 결투 중인 사람 발밑 붉은 원 */
  if (zoneOf(P.x, P.y).id !== "du") return;
  var t = performance.now(),
    ring = function (x, y) {
      g.strokeStyle = "rgba(255,90,80," + (0.55 + 0.25 * Math.sin(t / 200)) + ")";
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(x, y + 10, 18, 7, 0, 0, 6.28);
      g.stroke();
    };
  if (duelOn()) ring(P.x, P.y);
  Object.keys(others).forEach(function (id) {
    var o = others[id];
    if (o.du && arIn(o.x, o.y)) ring(netPX(o), netPY(o));
  });
};
var duelLabel0 = hubLabel;
hubLabel = function () {
  if (zoneOf(P.x, P.y).id === "du") return duelOn() ? "결투장 · 결투 중!" : "결투장 (1 대 1)";
  return duelLabel0();
};
