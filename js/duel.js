"use strict";
/* 결투장 (유저 요청 "전직 교관 쪽에 결투장 만들어줘. 아직은 1 대 1만", "결투장 전체 쓰고 기다리는 거는 따로")
   - 광장 전직 교관 위쪽 검은 돌 원판(img/arena_pad.png)의 붉은 차원문 → 결투장 대기실 dw (그림 img/arena_lobby.webp, tools/build-arena-lobby.py)
   - 대기실에서 다른 사람 가까이 가면 [결투 신청] → 상대가 수락하면 둘 다 결투장 du(그림 img/arena_bg.webp 바닥 전체)의 양쪽 끝으로 옮겨 3초 뒤 시작 (한 번에 한 판)
   - 끝나면 3.5초 뒤 대기실로 돌아감. 결투장 안 철문 포탈 = 기권하고 대기실로. 결투 중이 아닌데 결투장 안에 있으면 대기실로 보냄
   - 상대 캐릭터 자리에 보이지 않는 "과녁 몬스터"(m.pvp)를 두어 원래 공격·스킬이 그대로 맞는다. 맞힌 피해는 duel 메시지로 상대에게,
     상대 화면에서 hurt()로 방어력·회피를 계산. 체력이 0이 되면 죽지 않고 패배(체력 1) → 끝나면 둘 다 체력·마나 가득.
   - 메시지 duel: req(신청) · ans(수락/거절) · hit(피해) · sk(해골 때린 횟수) · end(끝, w = 이긴 사람 id, 0이면 무승부). pos에 du(결투 상대 id)를 실어 구경꾼도 안다.
   이 파일은 lava-mobs.js 다음, main.js 앞에 로드한다 (최상위에서 ZONES·SZ·MT·PORTALS에 넣고 함수 몇 개를 감싼다) */

var ARX = 13800,
  ARY = 0,
  AR_W = 1536,
  AR_H = 1024,
  AR_PAD = { x: 568, y: 2262 }, // 광장 입구 원판: 예전 "집" 자리 (2026.12.18 유저 "결투장 집 위치로, 집은 없애"), 처음엔 1182,2398
  DWX = 13800, // 대기실 (결투장 아래)
  DWY = 1100,
  DW_W = 1088,
  DW_H = 768,
  AR_IN = { x: DWX + 544, y: DWY + 650 }, // 대기실에 들어오면 서는 곳 (아래 출구 앞)
  AR_SPOT = [
    { x: ARX + 430, y: ARY + 520 },
    { x: ARX + 1110, y: ARY + 520 },
  ], // 결투 시작 자리 (신청한 사람 왼쪽 · 받은 사람 오른쪽) — 바닥 전체를 씀
  /* 대기실 장식 충돌 상자 (tools/build-arena-lobby.py가 출력한 DW_SOLID, 대기실 왼쪽 위 기준) */
  // prettier-ignore
  DW_SOLID = [[475, 132, 137, 92], [436, 202, 16, 18], [636, 202, 16, 18], [93, 205, 45, 48], [951, 204, 43, 48], [205, 171, 18, 23], [865, 171, 18, 23], [355, 171, 18, 23], [715, 171, 18, 23], [76, 361, 100, 45], [910, 360, 103, 46], [76, 541, 100, 45], [910, 540, 103, 46], [235, 684, 98, 32], [386, 686, 16, 20], [757, 692, 73, 18], [686, 690, 15, 16]],
  /* 사람끼리 피해 배율 (유저 2026.12.22 "결투장에서 애들 밸런스 좀 맞춰줘", 예전 모두 0.8): 때리는 직업별.
     같은 레벨·같은 장비(그 사냥터 세트 +5)·추천 능력치일 때 (버티는 힘 × 공격)이 모든 직업에서 같아지게 잼
     (Lv.320·620·1150 평균, 실제로 때리는 시간 비율까지). 받는 쪽 방어 계수는 사냥터와 같은 DEF_K. 쉬지 않고 싸우면 한 판 20~40초 */
  DUEL_JOB = {
    war: 0.44,
    arc: 0.48,
    hea: 0.85,
    ass: 0.375 /* 사냥 +20%를 되돌린 값 */,
    mag: 0.64,
    nec: 1.15,
    grd: 0.54,
  },
  /* 진화하면 Q · E가 세진 만큼 결투에서는 나눔 (한 마리에게 J · Q · E만 쓴 실측 비율) */
  DUEL_EV = { war: 1.4, arc: 1.15, hea: 1.22, ass: 1.17, mag: 1.15, nec: 1.35, grd: 1.25 },
  DUEL_TIME = 120, // 결투 시간 (초). 지나면 무승부
  DUEL_ASK = 15; // 신청 기다리는 시간 (초)

/* 걸을 수 있는 곳: 바닥 전체 (그림 좌표, 위로 갈수록 살짝 좁아지는 사다리꼴을 겹치는 네 칸으로 — 예전 세 칸은 칸 사이에 틈이 있어서
   위쪽 결투 자리에서 아래 출구로 못 내려갔다: "결투장 끝나고 안 나가짐") */
ZONES.push({
  id: "du",
  x: ARX,
  y: ARY,
  w: AR_W,
  h: AR_H,
  i: 0,
  walk: [
    [345, 288, 850, 150],
    [330, 400, 880, 150],
    [315, 520, 910, 140],
    [302, 630, 936, 98],
  ].map(function (r) {
    return { x: ARX + r[0], y: ARY + r[1], w: r[2], h: r[3] };
  }),
});
/* Lv.241(용암 세트: 방어·세트 체력이 크게 오름) 앞은 체력이 모자라서 덜 아프게: Lv.210까지 ×0.45 → Lv.320부터 ×1 */
/* 공격력 능력치(2026.12.22)로 딜 +30% · 체력은 줄어 한 판이 절반으로 짧아져서 모두 똑같이 낮춤 (Lv.110·320·620 실측) */
var DUEL_STAT = 0.55;
function duelMul() {
  return (
    ((DUEL_JOB[P.job] || 0.5) / (P.ev ? DUEL_EV[P.job] || 1 : 1)) *
    DUEL_STAT *
    Math.max(0.45, Math.min(1, 0.45 + (0.55 * (P.lv - 210)) / 110))
  );
}
var DU_ZONE = ZONES[ZONES.length - 1];
SZ.du = { x: ARX + 300, y: ARY + 288, w: 940, h: 440 };
ZONES.push({
  id: "dw",
  x: DWX,
  y: DWY,
  w: DW_W,
  h: DW_H,
  i: 0,
  walk: [
    { x: DWX + 72, y: DWY + 166, w: 944, h: 560 },
    { x: DWX + 470, y: DWY + 700, w: 148, h: 60 } /* 아래 출구 */,
  ],
});
DW_SOLID.forEach(function (r) {
  solid.push({ x: DWX + r[0], y: DWY + r[1], w: r[2], h: r[3] });
});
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
    to: [AR_IN.x, AR_IN.y, "결투장 대기실"],
  },
  {
    x: DWX + 544,
    y: DWY + 728,
    l: "마을 광장으로",
    t: "귀환",
    to: [AR_PAD.x - 50, AR_PAD.y + 40, "마을 광장"],
  },
  {
    x: ARX + 770,
    y: ARY + 712,
    l: "기권하고 대기실로",
    t: "대기실",
    to: [AR_IN.x, AR_IN.y - 60, "결투장 대기실"],
  },
);
var AR_IMG = {};
["arena_bg", "arena_pad", "arena_lobby"].forEach(function (k) {
  AR_IMG[k] = lzIm("img/" + k + (k === "arena_pad" ? ".png" : ".webp"));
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
  sk: {} /* 보낼 해골 타격 {해골 번호: 횟수} */,
};
/* st: 0 없음 · 1 신청하고 기다림 · 2 시작 전 3초 · 3 결투 중 · 4 결과 보여 줌 */

function arIn(x, y) {
  return x >= ARX && x < ARX + AR_W && y >= ARY && y < ARY + AR_H;
}
/* 대기실 안 */
function dwIn(x, y) {
  return x >= DWX && x < DWX + DW_W && y >= DWY && y < DWY + DW_H;
}
function duelToLobby(why) {
  teleport(AR_IN.x + (Math.random() * 120 - 60), AR_IN.y - 80, "결투장 대기실");
  if (why) duelMsg(why);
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
  if (!NET.online || DUEL.st !== 0 || P.dead || !dwIn(P.x, P.y)) return null;
  var best = null,
    bd = 90,
    now = performance.now();
  Object.keys(others).forEach(function (id) {
    var o = others[id];
    if (o.dead || o.du || now - (o.last || 0) > 3000 || !dwIn(o.x, o.y)) return;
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
  if (ok && (DUEL.st !== 0 || !dwIn(P.x, P.y) || P.dead || duelBusyArena())) ok = false;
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
  P.face = { x: side ? -1 : 1, y: 0 };
  P.hp = P.max;
  P.mp = P.mm;
  P.burn = 0;
  P.slow = 0;
  P.buf = {}; /* 미리 마신 공격력·속도 물약도 결투에서는 없앰 */
}
function duelFight() {
  DUEL.st = 3;
  DUEL.t = DUEL_TIME;
  DUEL.sk = {};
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

/* ----- 상대 네크로맨서의 해골 (유저 2026.12.22 "결투장에서 스켈레톤은 피해량 상관없이 몇 번 때리면 죽는 거로") -----
   상대 해골(others[상대].nmD)마다 과녁 하나(m.sk = nmD 항목). 맞힐 때마다 1번(피해량 무관, 같은 해골은 DUEL_SKCD초에 한 번),
   횟수를 duel sk 메시지로 주인에게 → 주인 화면이 세어 NEC_PVP(직업별)번이면 사라짐(necPvpHit, necro.js) */
var DUEL_SKCD = 0.12;
function duelSkTick(o, dt) {
  var L = (DUEL.st === 3 && o && o.nmD) || [];
  mobs = mobs.filter(function (m) {
    return !m.sk || (L.indexOf(m.sk) >= 0 && !(m.sk.kill > 0));
  });
  L.forEach(function (s) {
    if (s.kill > 0) {
      /* 내 화면에서는 이미 쓰러뜨림: 주인이 지우면 목록에서 빠짐. 메시지가 빠졌으면 1.5초 뒤 다시 */
      s.kill -= dt;
      if (s.kill <= 0) s.n = 0;
      return;
    }
    var m = mobs.filter(function (q) {
        return q.sk === s;
      })[0],
      big = s.id & 8;
    if (!m) {
      m = {
        type: "duelp", pvp: DUEL.op, sk: s, nid: "K" + DUEL.op + "_" + s.id, name: "해골", hp: 1, max: 1,
        r: big ? 26 : 16, th: big ? 66 : 40, z: SZ.du, cd: 0, flash: 0, wt: 0, atk: 0, dead: false, hc: 0,
      }; // prettier-ignore
      mobs.push(m);
    }
    m.x = s.x;
    m.y = s.y;
    m.hc -= dt;
  });
}
function duelHitSk(m) {
  if (m.hc > 0) return;
  var s = m.sk;
  m.hc = DUEL_SKCD;
  s.n = (s.n || 0) + 1;
  DUEL.sk[s.id] = (DUEL.sk[s.id] || 0) + 1;
  pfx("spark", m.x, m.y - 8, { a: Math.atan2(m.y - P.y, m.x - P.x), sc: 0.7, sp: 1.2 });
  if (s.n >= necPvpN(s.id, P.job)) {
    s.kill = 1.5;
    m.hide = true; /* 다음 duelSkTick에서 빠짐 */
    pfx("poof", m.x, m.y, { sc: s.id & 8 ? 1.4 : 0.6 });
  }
}
/* 과녁(상대 자리)을 맞힘 → 피해를 모아 상대에게 보냄 */
function duelHitDummy(m, dmg) {
  if (m.sk && DUEL.st === 3 && !m.hide && !m.dead) duelHitSk(m);
  if (m.sk) {
    pfxCrit = false;
    return;
  }
  if (DUEL.st !== 3 || m.hide || m.dead) return;
  var n = Math.max(1, Math.round(dmg * duelMul()));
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
  if (d.op === "end" && DSPEC.on && (f === DSPEC.a || f === DSPEC.b)) duelSpecEnd(f, n, d);
  if (d.to !== MY_ID) return;
  if (d.op === "req") {
    if (DUEL.st !== 0 || DUEL.inv || !dwIn(P.x, P.y) || P.dead || duelBusyArena()) {
      NET.send("duel", { op: "ans", to: f, ok: 0, busy: 1 });
      return;
    }
    DUEL.inv = { id: f, name: n, t: DUEL_ASK };
    $("dinvtx").innerHTML = "<b>" + duelEsc(n) + "</b>님이<br>결투를 신청했어요";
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
  } else if (d.op === "sk") {
    if (DUEL.st === 3 && DUEL.op === f && d.k) necPvpHit(d.k);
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
    if (DUEL.inv.t <= 0 || !dwIn(P.x, P.y)) duelAnswer(false);
  }
  var o = DUEL.op ? others[DUEL.op] : null,
    now = performance.now(),
    stale = !o || now - (o.last || 0) > 6000;
  if (DUEL.st === 1) {
    DUEL.t -= dt;
    if (DUEL.t <= 0 || stale || !dwIn(P.x, P.y)) {
      DUEL.st = 0;
      if (DUEL.t <= 0) duelMsg(DUEL.opn + "님이 답하지 않았어요", "#ff9a8a");
    }
  } else if (DUEL.st === 2 || DUEL.st === 3) {
    /* 내가 결투장을 나감 → 기권 */
    if (!arIn(P.x, P.y)) {
      duelEnd(DUEL.op, "결투장을 나가서 기권했어요");
    } else if (stale || ((DUEL.st === 3 || DUEL.t < 1.8) && !arIn(o.x, o.y))) {
      /* 시작 전 3초 앞부분은 상대가 대기실에서 옮겨 오는 중일 수 있음 */
      /* 상대가 나감·끊김 */
      if (DUEL.st === 3) duelEnd(MY_ID, DUEL.opn + "님이 나가서 이겼어요");
      else {
        DUEL.st = 0;
        DUEL.op = null;
        duelToLobby(DUEL.opn + "님이 나가서 결투가 취소됐어요");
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
        DUEL.dm.x = o.dx != null ? o.dx : netPX(o);
        DUEL.dm.y = o.dy != null ? o.dy : netPY(o);
        DUEL.dm.hide = !!o.dead;
        DUEL.dm.flash -= dt;
        duelSkTick(o, dt);
      }
    }
    /* 모은 피해 보내기 (0.15초마다 한 번) */
    DUEL.outT -= dt;
    if (DUEL.st === 3 && DUEL.outT <= 0 && Object.keys(DUEL.sk).length) {
      NET.send("duel", { op: "sk", to: DUEL.op, k: DUEL.sk });
      DUEL.sk = {};
      if (!DUEL.out) DUEL.outT = 0.15;
    }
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
      if (arIn(P.x, P.y)) duelToLobby(); /* 끝나면 대기실로 */
    }
  } else if (DUEL.st === 0 && arIn(P.x, P.y) && !DEV_OK) {
    /* 결투 중이 아닌데 결투장 안 (새로고침 등) → 대기실로 */
    duelToLobby();
  }
  duelPos(dt);
  duelSpecTick(dt);
  duelUI(o);
}
var duelUIKey = "";
function duelUI(o) {
  var near = duelNear(),
    inA = arIn(P.x, P.y) || dwIn(P.x, P.y);
  var busy = near ? duelBusyArena() : false;
  setDisp("duelbtn", near && !busy && !nearPortal ? "block" : "none");
  setDisp("dspecbtn", (DSPEC.on || duelSpecCan()) && !nearPortal ? "block" : "none");
  var st = kbTxt(DSPEC.on ? "관전 그만하기 (V)" : "결투 관전하기 (V)");
  if ($("dspecbtn").textContent !== st) $("dspecbtn").textContent = st;
  if (near) {
    var bt = kbTxt((near.name || "상대") + "에게 결투 신청 (F)");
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
    '<div class="dvs"><img src="' +
    HI.weap +
    '" alt=""><small>' +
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
  if (e.code === "KeyV" && (DSPEC.on || duelSpecCan())) duelSpecToggle();
  else if (e.code === "KeyF" && !nearPortal && duelNear() && !duelBusyArena()) duelRequest();
  else if (e.code === "KeyF" && !nearPortal && !DSPEC.on && duelSpecCan()) duelSpecToggle();
});
$("dspecbtn").addEventListener("click", duelSpecToggle);

/* 감싸기: 매 프레임 · 바닥 그림 · 지역 이름 · 광장 입구 원판 */
var duelUpdate0 = update;
update = function (dt) {
  duelUpdate0(dt);
  if (started) duelTick(dt);
};
var duelGround0 = drawGround;
drawGround = function (cx, cy, vw, vh) {
  var zid = DSPEC.on ? "du" : zoneOf(P.x, P.y).id;
  if (zid !== "du" && zid !== "dw") return duelGround0(cx, cy, vw, vh);
  g.fillStyle = "#1c1814";
  g.fillRect(cx, cy, vw, vh);
  var im = imgOn(zid === "du" ? AR_IMG.arena_bg : AR_IMG.arena_lobby);
  if (im.complete && im.naturalWidth) g.drawImage(im, zid === "du" ? ARX : DWX, zid === "du" ? ARY : DWY);
};
var duelExtras0 = drawExtras;
drawExtras = function () {
  var im = imgOn(AR_IMG.arena_pad);
  if (im.complete && im.naturalWidth && Math.abs(P.x - AR_PAD.x) < 700 && Math.abs(P.y - AR_PAD.y) < 500)
    g.drawImage(im, AR_PAD.x - im.width / 2, AR_PAD.y - im.height / 2 + 4);
  duelExtras0();
  if (!DSPEC.on && zoneOf(P.x, P.y).id === "dw") {
    /* 대기실 안내 글 (위 계단 앞) */
    g.textAlign = "center";
    g.font = "12px DungGeunMo, sans-serif";
    g.lineWidth = 3;
    g.strokeStyle = "rgba(0,0,0,.7)";
    g.fillStyle = "#ffe28a";
    var busy = duelBusyArena(),
      tx = busy
        ? "결투 중 · V로 관전 · 끝나면 신청할 수 있어요"
        : "가까이 가서 결투 신청 (F) → 수락하면 결투장으로";
    g.strokeText(tx, DWX + 544, DWY + 250);
    g.fillText(tx, DWX + 544, DWY + 250);
    return;
  }
  /* 결투 중인 사람 발밑 붉은 원 */
  if (!DSPEC.on && zoneOf(P.x, P.y).id !== "du") return;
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
  if (DSPEC.on) return "결투장 · 관전 중";
  var zid = zoneOf(P.x, P.y).id;
  if (zid === "du") return duelOn() ? "결투장 · 결투 중!" : "결투장 (1 대 1)";
  if (zid === "dw") return "결투장 대기실 (1 대 1)";
  return duelLabel0();
};

/* 관전 (유저 요청 "결투장 관전하기도 추가해줘"): 대기실에서 V(또는 버튼, 결투 중이면 F도) → 몸은 대기실에 둔 채 화면만 결투장을 비춤.
   두 사람 가운데를 따라가고, 움직이거나 결투장에서 둘 다 나가면(끝나고 대기실로 돌아오면) 끝. 끝 메시지(duel end)는 구경꾼도 받아 승패를 띄움 */
var DSPEC = { on: 0, a: null, b: null, cx: 0, cy: 0, px: 0, py: 0, t: 0 };
/* 지금 결투장에서 싸우는 두 사람 [a, b] (id 작은 쪽이 a) */
function duelPair() {
  var now = performance.now(),
    r = null;
  Object.keys(others).some(function (id) {
    var p = others[id],
      q = p.du && others[p.du];
    if (!q || now - (p.last || 0) > 5000 || !arIn(p.x, p.y) || id > p.du) return false;
    r = [p, q];
    return true;
  });
  return r;
}
function duelSpecCan() {
  return DUEL.st === 0 && !P.dead && dwIn(P.x, P.y) && !!duelPair();
}
function duelSpecToggle() {
  if (DSPEC.on) return duelSpecStop();
  var pr = duelPair();
  if (!pr || !duelSpecCan()) return;
  DSPEC.on = 1;
  DSPEC.a = pr[0].id;
  DSPEC.b = pr[1].id;
  DSPEC.cx = (netPX(pr[0]) + netPX(pr[1])) / 2;
  DSPEC.cy = (netPY(pr[0]) + netPY(pr[1])) / 2;
  DSPEC.px = P.x;
  DSPEC.py = P.y;
  DSPEC.t = 0;
}
function duelSpecStop() {
  DSPEC.on = 0;
  DSPEC.a = DSPEC.b = null;
}
function duelSpecEnd(f, n, d) {
  var w = d.w ? others[d.w] : null;
  if (!d.w) duelBig("무승부", "#cfe8ff");
  else duelBig((w && w.name ? w.name : "누군가") + " 승리!", "#ffe28a");
}
function duelSpecTick(dt) {
  if (!DSPEC.on) return;
  if (DUEL.st !== 0 || P.dead || !dwIn(P.x, P.y) || Math.hypot(P.x - DSPEC.px, P.y - DSPEC.py) > 3)
    return duelSpecStop(); /* 결투를 받았거나 · 움직였거나 · 대기실을 나감 */
  var now = performance.now(),
    pt = [DSPEC.a, DSPEC.b]
      .map(function (id) {
        return others[id];
      })
      .filter(function (o) {
        return o && now - (o.last || 0) < 6000 && arIn(o.x, o.y);
      });
  if (!pt.length) {
    DSPEC.t += dt;
    if (DSPEC.t > 1) duelSpecStop(); /* 둘 다 결투장을 나감 */
    return;
  }
  DSPEC.t = 0;
  var tx = 0,
    ty = 0;
  pt.forEach(function (o) {
    tx += netPX(o) / pt.length;
    ty += netPY(o) / pt.length;
  });
  var k = Math.min(1, dt * 4);
  DSPEC.cx += (tx - DSPEC.cx) * k;
  DSPEC.cy += (ty - 10 - DSPEC.cy) * k;
}
/* 카메라: 관전 중이면 결투장 안 두 사람 가운데 */
var duelCam0 = camOf;
camOf = function (cw, ch) {
  if (!DSPEC.on) return duelCam0(cw, ch);
  var z = DU_ZONE,
    vw = cw / sc,
    vh = ch / sc,
    cx = Math.min(Math.max(DSPEC.cx - vw / 2, z.x), z.x + z.w - vw),
    cy = Math.min(Math.max(DSPEC.cy - vh / 2, z.y), z.y + z.h - vh);
  if (vw > z.w) cx = z.x + (z.w - vw) / 2;
  if (vh > z.h) cy = z.y + (z.h - vh) / 2;
  CCX = cx + vw / 2;
  CCY = cy + vh / 2;
  return [cx, cy];
};

/* ===== 결투 전용 채널 (유저 2026.12.20 "상대 위치가 실시간으로 반영이 안 돼서 공격도 안 맞고 렉 걸리는 느낌") =====
   큰 채널은 0.35초마다 묶어 보내서 상대가 늦게 보였음 → 두 사람만 들어가는 채널(NET_CH + "-duel-" + 두 id)에서
   위치를 0.1초마다(바뀌었을 때만, 가만히 있으면 0.5초마다) 주고받음. 받으면 others[상대]를 바로 고치고(o.dpT),
   net.js는 1초 동안 묶음 위치로 되돌리지 않음. 무료 요금제 메시지 수: 결투 한 판에 초당 최대 약 20개. */
var DPC = { ch: null, key: "", t: 0, last: "", lastT: 0 };
function duelChName() {
  return NET_CH + "-duel-" + [MY_ID, DUEL.op].sort().join("-");
}
function duelChOpen() {
  if (DPC.ch || typeof netSb === "undefined" || !netSb || !NET.online) return;
  var ch = netSb.channel(duelChName(), netCfg({ broadcast: { self: false } }));
  ch.on("broadcast", { event: "dp" }, function (m) {
    var p = m.payload;
    if (!p || p.f !== DUEL.op) return;
    var o = others[p.f],
      d = p.d;
    if (!o || !d) return;
    o.x = d.x;
    o.y = d.y;
    o.face = { x: d.fx || 0, y: d.fy || 0 };
    if (!o.face.x && !o.face.y) o.face.y = 1;
    o.mv = !!d.mv;
    o.vx = o.mv ? o.face.x * (d.sp || 0) : 0;
    o.vy = o.mv ? o.face.y * (d.sp || 0) : 0;
    o.swing = d.sw || 0;
    o.aim = d.am || 0;
    o.aa = d.aa || 0;
    if (d.hp != null) o.hp = d.hp;
    o.dead = !!d.dd;
    o.last = o.dpT = performance.now();
  });
  ch.subscribe();
  DPC.ch = ch;
  DPC.key = DUEL.op;
}
function duelChClose() {
  if (!DPC.ch) return;
  try {
    netSb.removeChannel(DPC.ch);
  } catch (e) {}
  DPC.ch = null;
  DPC.key = "";
  DPC.last = "";
}
function duelPos(dt) {
  var on = (DUEL.st === 2 || DUEL.st === 3) && DUEL.op;
  if (!on || (DPC.ch && DPC.key !== DUEL.op)) duelChClose();
  if (!on) return;
  if (!DPC.ch) duelChOpen();
  if (!DPC.ch) return;
  DPC.t -= dt;
  if (DPC.t > 0) return;
  DPC.t = 0.1;
  var d = {
      x: Math.round(P.x),
      y: Math.round(P.y),
      fx: Math.round(P.face.x * 100) / 100,
      fy: Math.round(P.face.y * 100) / 100,
      mv: P.mv ? 1 : 0,
      sp: P.mv ? Math.round(150 * (P.slow > 0 ? 0.5 : 1) * spdMul()) : 0,
      sw: P.swing > 0 ? Math.round(P.swing * 100) / 100 : 0,
      am: P.aim > 0 ? Math.round(P.aim * 100) / 100 : 0,
      aa: Math.round((P.aa || 0) * 100) / 100,
      hp: Math.round(P.hp),
      dd: P.dead ? 1 : 0,
    },
    k = JSON.stringify(d),
    now = performance.now();
  if (k === DPC.last && now - DPC.lastT < 500) return;
  DPC.last = k;
  DPC.lastT = now;
  DPC.ch.send({ type: "broadcast", event: "dp", payload: { f: MY_ID, d: d } }).catch(function () {});
}
