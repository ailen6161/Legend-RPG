"use strict";
/* ===== 네크로맨서 (유저 2026.12.21, 그림 assets-src/char-nec-src.webp) =====
   - J: 낫으로 앞쪽 반원 베기(core attack, CLS.nec). 맞힌 적이 소환수의 대상이 됨(necHit) → 때리기 전에는 소환수가 공격하지 않고 나를 따라옴.
   - Z: 공격 방식(necMode) 0 다중 = 때린 적들에게 나눠서 · 1 단일 = 모두 한 놈만.
   - Q: 스켈레톤(Lv.121 그림을 보랏빛으로) NEC.n마리, NEC.life초. 한 대 baseDmg × NEC.dm.
   - E: 강화(P.ne2) NEC_E.t초 동안 피해 ×dm · 공격 속도 ×as · 조금 크게. 소환수가 없으면 안 써짐, 소환 시간은 그대로.
   - R: 거대 해골(Lv.161 그림) NEC_R.n마리, NEC_R.t초. 대상에게 걸어가 땅을 찍어 반경 NEC_R.r 안 모두에게 baseDmg × NEC_R.dm.
   - 무기는 전용 낫만(core wJob). 피해는 모두 내 피해(hitMob)라 보상·퀘스트가 그대로 붙음.
   - 소환수는 유령이라 벽·장식을 지나다님.
   - 멀티: 소환수 자리·상태를 pos 묶음 nm에 실음(necNet) → 다른 사람 화면은 따라 그리기만(others[id].nmD). 스킬 그림은 netFx J/K. */
/* 쿨타임은 유지 시간보다 길게 (유저 "쿨타임 2초 전에 사라지게 → 무한으로 못 쓰게"): Q 10 · 8초 / E 15 · 10초 / R 25 · 18초 */
var NEC_CD = { 1: 10, 2: 15, 3: 25 };
var NEC = { n: 5, life: 8, sp: 190, dm: 2.2, atkT: 0.8, wind: 0.3, leash: 560, spl: [60, 0.6] },
  /* 대상이 보스일 때: 달려가는 속도(스켈레톤 · 거대 해골) + 거리 × far, 놓치는 거리 */
  NEC_B = { sp: 320, gsp: 230, far: 1.5, leash: 900 },
  NEC_E = { t: 10, dm: 1.5, as: 1.3, sc: 1.2 },
  NEC_R = { n: 2, t: 18, r: 150, dm: 4.5, gap: 1.4, sp: 120, wind: 0.55 },
  NEC_TINT = "sepia(1) hue-rotate(220deg) saturate(2.6) brightness(0.92)"; /* 보랏빛 해골 */

JOBS.nec = {
  n: "네크로맨서",
  s: "스켈레톤 소환",
  d:
    "보랏빛 스켈레톤 " +
    NEC.n +
    "마리를 " +
    NEC.life +
    "초 동안 불러내요. 스켈레톤이 적을 따라다니며 대신 싸워요",
  ic: "nec_ic_q",
  p:
    "기본 공격(J)은 낫으로 앞쪽 반원 베기 · 내가 때린 적만 소환수가 공격해요 · Z = 다중(나눠서)/단일(한 놈만) · 무기는 전용 낫 · 스켈레톤 " +
    NEC.life +
    "초(쿨 " +
    NEC_CD[1] +
    "초) · 거대 해골 " +
    NEC_R.n +
    "마리 " +
    NEC_R.t +
    "초(쿨 " +
    NEC_CD[3] +
    "초)",
};
CLS.nec = {
  dm: 0.3 /* 유저 "기본 공격 낮추고 스켈레톤 쌔게" 0.6 → 0.3 */,
  cd: 0.55,
  R: 120 /* 80 → 120 (유저 2026.12.21 "기본 공격 범위 더 넓혀줘") */,
  n: 8 /* 5 → 8, necMarks 최대와 같음 */,
  cone: 0,
}; /* 기본 공격 = 낫 반원 베기 (유저 "기본 공격 반원 모양으로, 맞춘 대상을 해골이 따라가게") */
J2_INFO.nec = [
  "스켈레톤 강화",
  "필드의 스켈레톤(거대 해골 포함)을 " +
    NEC_E.t +
    "초 동안 강화: 피해 ×" +
    NEC_E.dm +
    " · 공격 속도 ×" +
    NEC_E.as +
    " (소환 시간은 그대로)",
];
J3_INFO.nec = [
  "거대 해골 소환",
  NEC_R.t +
    "초 동안 거대 해골 " +
    NEC_R.n +
    "마리가 대상 쪽으로 걸어가 땅을 찍어 둘레 모든 적에게 피해(×" +
    NEC_R.dm +
    ")",
];
J3_JOBS.push("nec");
(function () {
  var A = {
    nec_ic_q: "img/nec_ic_q.webp",
    j2_ic_nec: "img/nec_ic_e.webp",
    j3_ic_nec: "img/nec_ic_r.webp",
  };
  ["mark", "buff", "pillar", "puddle", "seal", "slam", "giant"].forEach(function (k) {
    A["nec_" + k] = "img/nec_" + k + ".webp";
  });
  CH_FR.forEach(function (k) {
    A["ch_nec_" + k] =
      "img/ch_nec_" + k + ".png?v=4"; /* 그림을 다시 자르면 숫자를 올림 (v4 = 모든 자세 같은 키) */
  });
  Object.keys(A).forEach(function (k) {
    SPR[k] = A[k];
    var im = new Image();
    im.src = A[k];
    IMG[k] = im;
  });
})();

var NEC_SLASH = 2.3; /* 베기 그림 크기 (범위 120에 맞춤, 다른 직업은 core SLASH_SC) */
var necS =
    [] /* 내 스켈레톤 {x, y, t 남은 시간, cd, atk(휘두르는 중), face, mv, sl 번호, aim 노리는 적, tg 때리는 중인 적} */,
  necGs = [] /* 내 거대 해골 (같은 모양) */,
  necMarks = [] /* 내가 때린 적 (최근 순, 최대 8) */,
  necTgt = null /* 단일 공격 대상 */,
  necMode = +(ls("legendrpg_necmode_v1") || 0) === 1 ? 1 : 0,
  necFx = []; /* 그림만 {k, x, y, t, T, sc} */

function necAny() {
  return necS.length + necGs.length > 0;
}
function necCan(m) {
  return !!m && !m.dead && !m.hide && mobs.indexOf(m) >= 0 && !aimOff(m) && (!m.pvp || duelOn());
}
/* 보스는 땅속에 숨거나 뛰어올라 안 보이는 동안에도 대상으로 남음 (예전엔 풀려서 다시 때릴 때까지 안 쫓아감) */
function necBoss(m) {
  return !!(m && MT[m.type] && MT[m.type].boss);
}
function necKeep(m) {
  if (Math.hypot(m.x - P.x, m.y - P.y) > (necBoss(m) ? NEC_B.leash : NEC.leash)) return false;
  return necCan(m) || (necBoss(m) && m.hide && !m.dead && mobs.indexOf(m) >= 0);
}
/* 대상에게 달려가는 속도: 보스면 훨씬 빠르게, 멀수록 더 (유저 2026.12.21 "해골들이 보스를 못 따라 잡음") */
function necSp(s, m, sp, bsp) {
  return necBoss(m) ? Math.max(sp, bsp + Math.hypot(m.x - s.x, m.y - s.y) * NEC_B.far) : sp;
}
/* J로 맞힌 적들(가까운 순): 지금 대상이 그 안에 있으면 그대로, 없으면 가장 가까운 적으로 */
function necHit(hits) {
  hits = hits.filter(necCan);
  if (!hits.length) return;
  necMarks = hits
    .concat(
      necMarks.filter(function (m) {
        return hits.indexOf(m) < 0;
      }),
    )
    .slice(0, 8);
  if (hits.indexOf(necTgt) >= 0) return;
  necTgt = hits[0];
  necFx.push({ k: "pick", t: 0.35, T: 0.35, m: necTgt });
}
function necToggle() {
  if (P.job !== "nec") return;
  necMode = necMode ? 0 : 1;
  ls("legendrpg_necmode_v1", String(necMode));
  fx.push({
    x: P.x, y: P.y - 40, t: 1.2, c: "#d6a8ff",
    s: necMode ? "단일 공격: 모두 한 놈만" : "다중 공격: 때린 적들에게 나눠서",
  }); // prettier-ignore
}
/* 소환수들이 노릴 적(s.aim) 정하기. 다중이면 때린 적들에게 고르게 나누되, 이미 노리던 적은 되도록 그대로 둠 */
function necAim(list) {
  if (necMode || necMarks.length < 2) {
    list.forEach(function (s) {
      s.aim = necTgt;
    });
    return;
  }
  var cnt = necMarks.map(function () {
    return 0;
  });
  list.forEach(function (s) {
    var i = necMarks.indexOf(s.aim);
    if (i >= 0) cnt[i]++;
  });
  list.forEach(function (s) {
    var i = necMarks.indexOf(s.aim),
      lo = cnt.indexOf(Math.min.apply(null, cnt));
    if (i >= 0 && cnt[i] <= cnt[lo] + 1) return;
    if (i >= 0) cnt[i]--;
    cnt[lo]++;
    s.aim = necMarks[lo];
  });
}
/* 해골 종류 0 검 · 1 활 · 2 방패 (사령왕만, evolve.js). 번호로 정해져서 다른 화면도 같음 */
function necTp(sl) {
  return sl < EV.nec.q.sw ? 0 : sl < EV.nec.q.sw + EV.nec.q.bo ? 1 : 2;
}
function necN() {
  return P.ev ? EV_NEC_N : NEC.n;
}
/* 가운데가 0이 되는 자리 번호 (다섯 마리면 -2 ~ 2) */
function necOff(s, n) {
  return s.sl - (n - 1) / 2;
}
/* Q: 스켈레톤 소환 (남아 있던 것은 사라지고 새로) */
function necSummon() {
  necS.forEach(function (s) {
    pfx("poof", s.x, s.y, { sc: 0.6 });
  });
  necS = [];
  var a0 = Math.atan2(P.face.y, P.face.x);
  for (var i = 0; i < necN(); i++) {
    var s = { t: NEC.life, cd: 0.3 + i * 0.1, atk: 0, face: 1, mv: 0, sl: i },
      a = a0 + necOff(s, necN()) * (P.ev ? 0.6 : 0.75);
    s.tp = P.ev ? necTp(i) : 0;
    s.x = P.x + Math.cos(a) * 50;
    s.y = P.y + Math.sin(a) * 34 + 6;
    necS.push(s);
    necFx.push({ k: "pillar", x: s.x, y: s.y, t: 0.7, T: 0.7, sc: 0.8 });
  }
  P.aim = 0.4;
  P.aa = a0;
  rings.push({ x: P.x, y: P.y + 8, r: 70, t: 0.4, T: 0.4, c: "190,120,255" });
}
/* E · R: j2Cast · j3Cast 감싸기 */
(function () {
  var s2 = skill2,
    c2 = j2Cast,
    c3 = j3Cast;
  skill2 = function () {
    if (P.job === "nec" && P.j2 && !(P.sk2 > 0) && !necAny()) {
      fx.push({ x: P.x, y: P.y - 30, t: 1, s: "소환된 스켈레톤이 없어요", c: "#d6a8ff" });
      return;
    }
    return s2();
  };
  j2Cast = function (job, x, y, a, rm) {
    if (job !== "nec") return c2(job, x, y, a, rm);
    if (!rm) {
      P.ne2 = NEC_E.t;
      fx.push({ x: x, y: y - 36, t: 1.2, s: "스켈레톤 강화!", c: "#8fd0ff", big: 1 });
      necS.forEach(function (s) {
        necFx.push({ k: "buffup", x: s.x, y: s.y, t: 0.6, T: 0.6 });
        pfx("lvup", s.x, s.y, { sc: 0.55 });
      });
      necGs.forEach(function (G) {
        pfx("lvup", G.x, G.y, { sc: 1 });
      });
    }
    rings.push({ x: x, y: y + 8, r: 90, t: 0.45, T: 0.45, c: "120,200,255" });
  };
  j3Cast = function (job, x, y, a, rm, o) {
    if (job !== "nec") return c3(job, x, y, a, rm, o);
    if (!rm) j3Shout(job, x, y);
    if (!rm) necGs = [];
    /* 앞쪽 좌우로 나란히 */
    for (var i = 0; i < NEC_R.n; i++) {
      var G = { t: NEC_R.t, cd: 0.9 + i * 0.7, atk: 0, face: Math.cos(a) < 0 ? -1 : 1, mv: 0, sl: i },
        ga = a + necOff(G, NEC_R.n) * 1.3;
      G.x = x + Math.cos(ga) * 76;
      G.y = y + Math.sin(ga) * 54;
      necFx.push({ k: "giant", x: G.x, y: G.y, t: 1.1, T: 1.1, sc: 1 });
      if (!rm) necGs.push(G);
    }
  };
})();

/* ---------- 움직임 · 공격 ---------- */
function necStep(s, tx, ty, sp, dt) {
  var dx = tx - s.x,
    dy = ty - s.y,
    d = Math.hypot(dx, dy);
  if (d < 3) {
    s.mv = 0;
    return;
  }
  var k = Math.min(d, sp * dt) / d;
  s.x += dx * k;
  s.y += dy * k;
  s.mv = 1;
  if (Math.abs(dx) > 2) s.face = dx < 0 ? -1 : 1;
}
function necFace(s, m) {
  s.face = m.x < s.x ? -1 : 1;
}
/* 대상이 없으면 내 뒤에 부채꼴로 */
function necFollow(s, off, r, sp, dt) {
  var a = Math.atan2(P.face.y, P.face.x) + Math.PI + off;
  necStep(s, P.x + Math.cos(a) * r, P.y + Math.sin(a) * r * 0.65, sp, dt);
}
function necTick(dt) {
  for (var i = necFx.length - 1; i >= 0; i--) if ((necFx[i].t -= dt) <= 0) necFx.splice(i, 1);
  if (P.job !== "nec" || P.dead) {
    necS = [];
    necGs = [];
    necMarks = [];
    necTgt = null;
    P.ne2 = 0;
    return;
  }
  P.ne2 = Math.max(0, (P.ne2 || 0) - dt);
  necMarks = necMarks.filter(necKeep);
  if (necMarks.indexOf(necTgt) < 0) necTgt = necMarks[0] || null; /* 대상이 죽으면 다음에 때린 적 */
  var emp = P.ne2 > 0;
  necS = necS.filter(function (s) {
    return necAlive(s, dt, 0.6, (necBoss(s.aim) ? NEC_B.leash : NEC.leash) + 200);
  });
  necGs = necGs.filter(function (G) {
    return necAlive(G, dt, 1.4, (necBoss(G.aim) ? NEC_B.leash : NEC.leash) + 260);
  });
  necAim(necS);
  necAim(necGs);
  necS.forEach(function (s) {
    necSkel(s, dt, emp);
  });
  necGs.forEach(function (G) {
    necGiant(G, dt, emp);
  });
}
/* 남은 시간 줄이기(다 되면 false) · 너무 멀어지면(차원문 등) 내 옆으로 */
function necAlive(s, dt, sc, far) {
  s.t -= dt;
  s.cd -= dt;
  if (s.t <= 0) {
    pfx("poof", s.x, s.y, { sc: sc });
    if (P.ev && (s.bl || P.ne2 > 0)) evBone(s); /* 사령왕 피의 계약 */
    return false;
  }
  if (Math.hypot(s.x - P.x, s.y - P.y) > far) {
    s.x = P.x + (s.sl - 1) * 26;
    s.y = P.y + 20;
    necFx.push({ k: "pillar", x: s.x, y: s.y, t: 0.5, T: 0.5, sc: 0.6 });
  }
  return true;
}
function necSkel(s, dt, emp) {
  if (s.atk > 0) {
    s.atk -= dt;
    s.mv = 0;
    if (s.atk <= 0 && necCan(s.tg)) {
      if (s.tp === 1) evBow(s, s.tg, emp);
      else necSlash(s.tg, (s.tp === 2 ? EV.nec.q.sd : NEC.dm) * (emp ? NEC_E.dm : 1));
    }
    return;
  }
  var off = s.tp ? (s.sl - 5) * 0.8 : necOff(s, P.ev ? EV.nec.q.sw : NEC.n),
    sp = NEC.sp * (emp ? 1.15 : 1),
    m = s.aim;
  if (!m) return necFollow(s, off * 0.55, 44, sp * 1.1, dt);
  /* 대상 둘레에서 내 쪽을 바라보는 부채꼴로 자리를 나눠 섬 → 닿으면 바로 때리고, 쉬는 동안 자기 자리로 */
  var r = mobBR(m) + (s.tp === 1 ? 100 : 16),
    a = Math.atan2(P.y - m.y, P.x - m.x) + off * 0.62,
    ax = m.x + Math.cos(a) * r,
    ay = m.y + Math.sin(a) * r * 0.6;
  if (s.cd <= 0 && !m.hide && necReach(s, m, s.tp === 1 ? EV.nec.q.br : 30)) {
    necFace(s, m);
    s.tg = m;
    s.atk = NEC.wind;
    s.cd = NEC.atkT / (emp ? NEC_E.as : 1);
    return;
  }
  if (Math.hypot(ax - s.x, ay - s.y) > 7) necStep(s, ax, ay, necSp(s, m, sp, NEC_B.sp), dt);
  else {
    s.mv = 0;
    necFace(s, m);
  }
}
/* 스켈레톤 베기: 노린 적 + (다중 공격일 때) 바로 옆의 "내가 때린 적"들에게 60%.
   유저 2026.12.22 "네크로맨서 딜이 너무 약하다": 한 놈씩만 때려 몰이 사냥이 검사의 1/3이었음. 단일 공격은 한 놈만 그대로 */
function necSlash(m, k) {
  var L = necMode
    ? []
    : necMarks.filter(function (q) {
        return q !== m && necCan(q) && Math.hypot(q.x - m.x, q.y - m.y) < NEC.spl[0] + mobBR(q);
      });
  hitMob(m, Math.round(baseDmg() * k), 0);
  L.forEach(function (q) {
    if (!q.dead) hitMob(q, Math.round(baseDmg() * k * NEC.spl[1]), 0);
  });
}
/* 몸에 닿나: 큰 보스는 몸통 타원(BHB), 나머지는 발밑 둘레 */
function necReach(s, m, pad) {
  if (BHB[m.type] && bHit(m, s.x, s.y - 8, pad)) return true;
  var r = mobBR(m) + pad;
  return inEll(s.x, s.y, m.x, m.y, r, r * 0.75);
}
function necGiant(G, dt, emp) {
  if (G.atk > 0) {
    var a0 = G.atk,
      hitT = NEC_R.wind * 0.4;
    G.atk -= dt;
    G.mv = 0;
    if (a0 > hitT && G.atk <= hitT) necSlam(G, emp);
    return;
  }
  var side = necOff(G, NEC_R.n) * 2,
    m = G.aim;
  if (!m) return necFollow(G, side * 0.7, 84, NEC_R.sp * 1.3, dt);
  /* 대상의 양옆으로 걸어가서, 대상이 찍는 범위 안에 들어오면 찍음 */
  var ax = m.x + side * (mobBR(m) + 34);
  if (necReach(G, m, NEC_R.r * 0.6)) {
    if (G.cd <= 0 && !m.hide) {
      necFace(G, m);
      G.atk = NEC_R.wind;
      G.cd = NEC_R.gap / (emp ? NEC_E.as : 1);
      return;
    }
    if (Math.hypot(ax - G.x, m.y - G.y) < 26) {
      G.mv = 0;
      return;
    }
  }
  necStep(G, ax, m.y, necSp(G, m, NEC_R.sp * (emp ? 1.15 : 1), NEC_B.gsp), dt);
}
function necSlam(G, emp) {
  var cx = G.x + G.face * 24,
    cy = G.y + 10,
    dm = NEC_R.dm * (emp ? NEC_E.dm : 1);
  necFx.push({ k: "slam", x: cx, y: cy, t: 0.6, T: 0.6 });
  rings.push({ x: cx, y: cy, r: NEC_R.r, q: 0.6, t: 0.5, T: 0.5, c: "190,110,255" });
  shk = Math.max(shk, 3);
  mobs.slice().forEach(function (m) {
    if (!necCan(m)) return;
    var r = NEC_R.r + mobBR(m);
    if (BHB[m.type] ? bHit(m, cx, cy - 8, NEC_R.r * 0.6) : inEll(m.x, m.y, cx, cy, r, r * 0.6))
      hitMob(m, Math.round(baseDmg() * dm), 0);
  });
}
(function () {
  var u0 = update;
  update = function (dt) {
    u0(dt);
    necTick(Math.min(dt, 0.1));
    necOthersStep(Math.min(dt, 0.1));
  };
})();

/* ---------- 결투: 해골은 피해량과 상관없이 몇 번 맞으면 쓰러짐 (duel.js duelHitSk ↔ necPvpHit) ---------- */
/* 때리는 직업마다 [스켈레톤, 거대 해골]이 버티는 횟수 (유저 2026.12.22 "마법사는 개빨리 닳음, 직업별로 다르게") */
var NEC_PVP = {
  war: [3, 8],
  grd: [3, 8],
  hea: [3, 8],
  nec: [6, 18],
  arc: [3, 8],
  ass: [3, 8],
  mag: [6, 20],
};
/* job = 해골을 때리는 사람의 직업 (전직 전은 검사와 같게) */
function necPvpN(id, job) {
  return (NEC_PVP[job] || NEC_PVP.war)[id & 8 ? 1 : 0];
}
/* 결투 상대의 직업 */
function necPvpOp() {
  return (others[DUEL.op] || {}).job;
}
/* 내 해골이 맞음: k = {번호(거대 8 | sl<<5): 횟수} */
function necPvpHit(k) {
  function keep(big) {
    return function (s) {
      var id = big | (s.sl << 5),
        n = Math.max(0, Math.min(99, k[id] | 0));
      if (!n) return true;
      s.n = (s.n || 0) + n;
      pfx("spark", s.x, s.y - 8, { sc: 0.7, sp: 1.2 });
      if (s.n < necPvpN(id, necPvpOp())) return true;
      pfx("poof", s.x, s.y, { sc: big ? 1.4 : 0.6 });
      return false;
    };
  }
  necS = necS.filter(keep(0));
  necGs = necGs.filter(keep(8));
}
/* 결투 중 머리 위 남은 횟수 (작은 네모) */
function necPips(s, id, h, job) {
  /* 횟수가 많은 직업(마법사)도 네모는 똑같이 3개 · 8개, 남은 비율로 꺼짐 */
  var N = id & 8 ? 8 : 3,
    left = Math.ceil(N * (1 - (s.n || 0) / necPvpN(id, job))),
    x0 = Math.round(s.x - (N * 5) / 2);
  for (var i = 0; i < N; i++) {
    g.fillStyle = "#1a1020";
    g.fillRect(x0 + i * 5, Math.round(s.y - h), 5, 5);
    g.fillStyle = i < left ? "#d6a8ff" : "#4a3a55";
    g.fillRect(x0 + i * 5 + 1, Math.round(s.y - h) + 1, 3, 3);
  }
}

/* ---------- 멀티: 내 소환수를 pos 묶음에 [x, y, 상태] 셋씩 ----------
   상태 비트: 1 공격 · 2 왼쪽 · 4 강화 · 8 거대 · 16 걷기 · 32부터 번호(sl) */
function necNet() {
  if (!necAny()) return 0;
  var r = [],
    e = P.ne2 > 0 ? 4 : 0;
  function put(s, big) {
    r.push(
      Math.round(s.x),
      Math.round(s.y),
      (s.atk > 0 ? 1 : 0) | (s.face < 0 ? 2 : 0) | e | big | (s.mv ? 16 : 0) | (s.sl << 5),
    );
  }
  necS.forEach(function (s) {
    put(s, 0);
  });
  necGs.forEach(function (G) {
    put(G, 8);
  });
  return r;
}
(function () {
  var p0 = NETH.pos;
  NETH.pos = function (f, n, d) {
    p0(f, n, d);
    var o = others[f];
    if (!o) return;
    var L = Array.isArray(d.nm) ? d.nm.slice(0, (EV_NEC_N + NEC_R.n) * 3) : [],
      cur = o.nmD || [],
      nx = [];
    for (var i = 0; i + 2 < L.length; i += 3) {
      var x = +L[i] || 0,
        y = +L[i + 1] || 0,
        st = L[i + 2] | 0,
        id = (st & 8) | (st & ~31) /* 거대 + 번호: 하나가 사라져도 다른 소환수와 안 섞이게 */,
        s = null;
      for (var j = 0; j < cur.length && !s; j++) if (cur[j].id === id && nx.indexOf(cur[j]) < 0) s = cur[j];
      if (!s) {
        s = { id: id, x: x, y: y, a: 0 };
        necFx.push({ k: st & 8 ? "giant" : "pillar", x: x, y: y, t: 0.6, T: 0.6, sc: st & 8 ? 1 : 0.7 });
      }
      s.tx = x;
      s.ty = y;
      s.st = st;
      nx.push(s);
    }
    o.nmD = nx;
  };
})();
function necOthersStep(dt) {
  var now = performance.now();
  Object.keys(others).forEach(function (id) {
    var o = others[id];
    if (!o.nmD) return;
    if (now - (o.last || 0) > 4000 || o.job !== "nec") {
      o.nmD = null;
      return;
    }
    o.nmD.forEach(function (s) {
      var k = Math.min(1, dt * 7);
      s.x += (s.tx - s.x) * k;
      s.y += (s.ty - s.y) * k;
      s.a = s.st & 1 ? s.a + dt : 0;
    });
  });
}

/* ---------- 그리기 ---------- */
function necImg(k) {
  return tintImg(IMG[k], NEC_TINT);
}
function necDrawSkel(x, y, atk, left, emp, mv, al, tp) {
  if (tp) return evSkel(x, y, atk, left, emp, mv, al, tp);
  var t = performance.now(),
    f = Math.floor(t / 150 + x / 20) & 3,
    im,
    flip;
  if (atk) {
    im = necImg("ssa");
    flip = left;
  } else {
    im = necImg(mv ? (f & 1 ? "ss3" : "ss2") : f >> 1 ? "ss1" : "ss0");
    flip = !left;
  }
  if (!im || !im.width) return;
  var sc = emp ? NEC_E.sc : 1;
  footSha(x, y + 11, 12 * sc);
  sunAdd(im, x, y + 12, 0, flip, sc);
  g.save();
  g.globalAlpha = al;
  g.translate(Math.round(x), Math.round(y + 12));
  g.scale(flip ? -sc : sc, sc);
  g.drawImage(im, -Math.round(im.width / 2), -im.height);
  g.restore();
}
function necDrawGiant(x, y, atkP, left, emp, mv, al) {
  var t = performance.now(),
    im,
    k;
  if (atkP >= 0) k = "sg_2_" + Math.min(7, Math.floor(atkP * 8));
  else if (mv) k = "sg_1_" + (Math.floor(t / 100 + x / 31) % 8);
  else k = "sg_0_" + (Math.floor(t / 170 + x / 29) % 7);
  im = necImg(k);
  if (!im || !im.width) return;
  var sc = emp ? 1.12 : 1;
  g.fillStyle = "rgba(0,0,0,.25)";
  g.beginPath();
  g.ellipse(x, y + 11, 30 * sc, 10 * sc, 0, 0, 6.28);
  g.fill();
  sunAdd(im, x, y + 12, 0, left, sc);
  g.save();
  g.globalAlpha = al;
  g.translate(Math.round(x), Math.round(y + 12));
  g.scale(left ? -sc : sc, sc);
  g.drawImage(im, -Math.round(im.width / 2), -im.height);
  g.restore();
}
function necFxImg(k, x, y, w, al) {
  var im = IMG["nec_" + k];
  if (!im || !im.complete || !im.naturalWidth) return;
  var h = (w * im.naturalHeight) / im.naturalWidth;
  g.save();
  g.globalAlpha = al;
  g.drawImage(im, x - w / 2, y - h, w, h);
  g.restore();
}
/* 바닥: 대상 표시 · 강화 원 · 소환 웅덩이 · 내려찍기 */
function necDrawLow() {
  var t = performance.now() / 1000;
  /* 단일 = 대상 하나 · 다중 = 때린 적 모두(대상은 진하게) */
  if (P.job === "nec" && necAny()) {
    var im = IMG.nec_mark;
    (necMode ? (necTgt ? [necTgt] : []) : necMarks).forEach(function (m) {
      if (!necCan(m) || !im || !im.complete || !im.naturalWidth) return;
      var w = Math.max(44, mobBR(m) * 2.6);
      g.save();
      g.translate(m.x, m.y + 10);
      g.scale(1, 0.5);
      g.rotate(t * 1.2);
      g.globalAlpha = m === necTgt ? 0.85 : 0.5;
      g.drawImage(im, -w / 2, -w / 2, w, w);
      g.restore();
    });
  }
  var emp = P.ne2 > 0;
  function buff(x, y, w) {
    var im = IMG.nec_buff;
    if (!im || !im.complete || !im.naturalWidth) return;
    g.save();
    g.translate(x, y + 11);
    g.scale(1, 0.45);
    g.rotate(-t * 1.6);
    g.globalAlpha = 0.75;
    g.drawImage(im, -w / 2, -w / 2, w, w);
    g.restore();
  }
  if (emp) {
    necS.forEach(function (s) {
      buff(s.x, s.y, 40);
    });
    necGs.forEach(function (G) {
      buff(G.x, G.y, 90);
    });
  }
  Object.keys(others).forEach(function (id) {
    var o = others[id];
    (o.nmD || []).forEach(function (s) {
      if (s.st & 4) buff(s.x, s.y, s.st & 8 ? 90 : 40);
    });
  });
  necFx.forEach(function (e) {
    var p = 1 - e.t / e.T;
    if (e.k === "pillar") {
      var im = IMG.nec_puddle;
      if (im && im.complete && im.naturalWidth) {
        g.save();
        g.globalAlpha = Math.min(1, (e.t / e.T) * 2);
        g.drawImage(im, e.x - 28, e.y - 4, 56, 24);
        g.restore();
      }
    } else if (e.k === "slam") {
      necFxImg(
        "slam",
        e.x,
        e.y + 44,
        2 * NEC_R.r * (0.75 + p * 0.25),
        Math.min(1, (e.t / e.T) * 2),
      ); /* 폭 = 찍는 범위 */
    } else if (e.k === "pick" && e.m) {
      g.strokeStyle = "rgba(255,80,110," + (1 - p) + ")";
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(e.m.x, e.m.y + 10, 20 + p * 30, (20 + p * 30) * 0.5, 0, 0, 6.28);
      g.stroke();
    }
  });
}
/* 몸: 스켈레톤 · 거대 해골 (몬스터 다음, 다른 사람 앞에) */
function necDrawBodies() {
  necS.forEach(function (s) {
    necDrawSkel(s.x, s.y, s.atk > 0, s.face < 0, P.ne2 > 0, s.mv, s.t < 1 ? Math.max(0.2, s.t) : 1, s.tp);
    if (DUEL.st === 3) necPips(s, s.sl << 5, 38, necPvpOp());
  });
  necGs.forEach(function (G) {
    if (DUEL.st === 3) necPips(G, 8 | (G.sl << 5), 74, necPvpOp());
    necDrawGiant(
      G.x,
      G.y,
      G.atk > 0 ? 1 - G.atk / NEC_R.wind : -1,
      G.face < 0,
      P.ne2 > 0,
      G.mv,
      G.t < 1 ? Math.max(0.2, G.t) : 1,
    );
  });
  Object.keys(others).forEach(function (id) {
    var o = others[id];
    (o.nmD || []).forEach(function (s) {
      if (Math.abs(s.x - CCX) > 640 || Math.abs(s.y - CCY) > 440) return;
      if (s.kill > 0) return; /* 결투: 내가 쓰러뜨림 */
      if (DUEL.st === 3 && id === DUEL.op) necPips(s, s.id, s.id & 8 ? 74 : 38, P.job);
      var mv = !!(s.st & 16) || Math.hypot(s.tx - s.x, s.ty - s.y) > 3;
      if (s.st & 8)
        necDrawGiant(
          s.x,
          s.y,
          s.st & 1 ? Math.min(0.99, s.a / NEC_R.wind) : -1,
          !!(s.st & 2),
          !!(s.st & 4),
          mv,
          1,
        );
      else
        necDrawSkel(s.x, s.y, !!(s.st & 1), !!(s.st & 2), !!(s.st & 4), mv, 1, o.ev ? necTp(s.st >> 5) : 0);
    });
  });
  /* 소환 기둥 · 거대 해골 분출 (몸 위) */
  necFx.forEach(function (e) {
    var p = 1 - e.t / e.T,
      al = Math.min(1, (e.t / e.T) * 2.2);
    if (e.k === "pillar") necFxImg("pillar", e.x, e.y + 14, 64 * (e.sc || 1), al);
    else if (e.k === "giant") necFxImg("giant", e.x, e.y + 22, 150 * (0.8 + p * 0.3), al);
    else if (e.k === "buffup") necFxImg("seal", e.x, e.y + 16, 50, al);
  });
}
(function () {
  var e0 = drawExtras,
    l0 = lvDrawFx;
  drawExtras = function () {
    e0.apply(this, arguments);
    necDrawLow();
  };
  lvDrawFx = function () {
    l0.apply(this, arguments);
    necDrawBodies();
  };
  var bt = j2BuffTxt;
  j2BuffTxt = function () {
    var t = bt();
    if (P.job === "nec") {
      if (necS.length) t += "스켈레톤 " + necS.length + " · " + Math.ceil(necS[0].t) + "초  ";
      if (necGs.length) t += "거대 해골 " + necGs.length + " · " + Math.ceil(necGs[0].t) + "초  ";
      if (P.ne2 > 0) t += "강화 " + Math.ceil(P.ne2) + "초  ";
      if (necAny()) t += necMode ? "단일 공격(Z)  " : "다중 공격(Z)  ";
    }
    return t;
  };
})();

/* ---------- 네크로맨서 낫 (유저 그림 2026.12.21 items-z27-nec-scythes-src → tools/cut-nec-scythes.py) ----------
   사냥터(ZI)마다 낫 하나 `nc_<몬스터>`, 공격 = 그 사냥터 검사 기준 × WF.nec(마법사 지팡이와 같음).
   드랍 확률은 그대로: DROPS에 넣지 않고, 네크로맨서가 주울 무기(fitWeapon → 일반 낫 w_nec)를 그 사냥터 낫으로 바꿈.
   네크로맨서는 낫만 씀(wJob nec = nec). 마법사·다른 직업은 낫을 못 씀. */
var NEC_W = {},
  NEC_WN = {
    slime: "초록 젤리", bslime: "푸른 슬라임", rslime: "빨간 슬라임", goblin: "고블린 약탈자", gknife: "칼잡이",
    orc: "오크 전쟁군주", skel: "해골 기사", archer: "망령", sgiant: "거인 뼈", golem1: "화강암", golem2: "흑요석 룬",
    golem3: "푸른 균열", lslime: "용암 젤리", lhound: "불꽃 송곳니", lbeast: "바위 뿔", lgolem: "화산", lgarg: "가고일 날개",
    lreaper: "사신", ldr: "불꽃 군주", mboar: "바위 엄니", mgoat: "산양 뿔", mminer: "광산 강철", mspider: "서리 거미 비단",
    myeti: "설인 모피", mgriff: "천둥 깃", migiant: "빙하 군주", ocrab: "산호 껍질", ojelly: "해파리 비단", opirate: "해적 선장",
    omaid: "인어 비늘", oangler: "심해 아귀", otrident: "신전 기사", okraken: "심연 지배자", scloud: "뭉게구름", sharpy: "수정 깃",
    streant: "고목", swind: "회오리", sangel: "천사 석상", swyrm: "석룡 비늘", sdr: "천공 수호자",
    fspore: "붉은 포자", fvine: "가시 덩굴", fmoth: "꿈나방", froot: "뿌리 거인", ftree: "세계수", wghost: "별빛", wgolem: "천구",
    wlibr: "붉은 사서", wbook: "금서 수호자", fstag: "버섯뿔", fscorp: "호박 전갈", wgrim: "마도서", wpanther: "잉크 표범", wknight: "시간의 기사",
  }; // prettier-ignore
Object.keys(NEC_WN).forEach(function (mob) {
  var z = ZI[mob];
  if (!z) return;
  var id = "nc_" + mob,
    n = NEC_WN[mob] + " 낫";
  ITEMS[id] = {
    t: "w", s: "wp_" + id, i: "ic_" + id, n: n, cls: "nec", r: z.r, b: Math.round(z.at * WF.nec),
    v: ZW_V[z.vi], zn: z.zn, from: z.from, d: "네크로맨서 전용 낫. 네크로맨서가 이 사냥터 무기를 주우면 이 낫으로 나와요",
  }; // prettier-ignore
  ziImg("wp_" + id, "wp_" + id);
  ziImg("ic_" + id, "ic_" + id);
  var sw = ITEMS[z.w.war[0]];
  if (sw.brn) {
    /* 드래곤 낫도 용염 각인 (다른 직업 드래곤 무기와 같게) */
    ITEMS[id].brn = sw.brn;
    ITEMS[id].d += sw.d.slice(sw.d.indexOf(" [용염"));
  }
  z.w.nec = [id, n, ITEMS[id].d];
  NEC_W[mob] = id;
});
(function () {
  var f0 = fitWeapon;
  fitWeapon = function (id, job, type) {
    var r = f0(id, job, type),
      w = ITEMS[r],
      s = ITEMS[NEC_W[type]];
    if (job === "nec" && s && w && w.t === "w" && (w.cls === "nec" || w.cls === "mag") && w.r === s.r)
      return NEC_W[type];
    return r;
  };
})();

/* ---------- 네크로맨서는 낫만 (유저 2026.12.21 "네크로맨서가 지팡이 못 쓰게") ----------
   일반 낫 w_nec1~5 = 일반 지팡이(w_mag) 숫자·값 그대로, 그림은 등급마다 사냥터 낫. 상점(1~3등급)·빠칭코 전설에도 나옴. */
["slime", "bslime", "rslime", "orc", "sgiant"].forEach(function (mob, i) {
  var g = i + 1,
    m = ITEMS["w_mag" + g],
    id = "w_nec" + g;
  ITEMS[id] = {
    n: ["낡은 낫", "강철 낫", "은빛 낫", "영웅의 낫", "전설의 낫"][i], t: "w", r: g,
    b: Math.round(BA[g] * WF.nec), s: "wp_nc_" + mob, ws: 1, cls: "nec", from: m.from,
    d: "네크로맨서용 무기예요. 대장간에서 강화할 수 있어요.",
  }; // prettier-ignore
  if (m.pr) ITEMS[id].pr = m.pr;
  ITEMS[id].v = m.v;
});
pcMake("w_nec5", PC_ST.w5);
pcTiers(); /* 레벨에 맞춰 올라가는 빠칭코 상품 (낫까지 다 생긴 뒤) */
/* Z 키 · #necmode 버튼(네크로맨서일 때만): 소환수 공격 방식 바꾸기 (유저 2026.12.21 "다중 공격 · 단일 공격, Z키로") */
window.addEventListener("keydown", function (e) {
  if (e.repeat || (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA"))) return;
  if (e.code === "KeyZ" && P.job === "nec" && !P.dead) necToggle();
});
(function () {
  var b = document.createElement("button");
  b.id = "necmode";
  b.setAttribute("aria-label", "소환수 공격 방식");
  b.addEventListener("click", function (e) {
    e.stopPropagation();
    necToggle();
  });
  var sk = $("skl");
  (sk ? sk.parentNode : document.body).appendChild(b);
  var last = "";
  setInterval(function () {
    var on = P.job === "nec",
      k = on ? necMode + "|" + kbL("necm") : "";
    b.style.display = on ? "flex" : "none";
    if (k !== last) {
      last = k;
      b.innerHTML = on ? "<b>" + (necMode ? "단일" : "다중") + "</b><small>" + kbL("necm") + "</small>" : "";
    }
  }, 250);
})();
