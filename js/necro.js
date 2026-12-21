"use strict";
/* ===== 새 직업: 네크로맨서 (유저 2026.12.21, 그림 assets-src/char-nec-src.webp) =====
   "기본 스킬은 스켈레톤 3마리를 소환해서 공격 · 기본 공격은 스킬이 공격할 대상 지정(누를 때마다 바뀜) ·
    2차는 필드에 있는 스켈레톤 강화 · 3차는 거대 해골 소환(땅 찍어서 범위 공격) · 해골들 색깔 조금 바꿔"
   - J(기본 공격) = 낫으로 앞쪽 반원 베기(core attack, CLS.nec, 유저 수정 "기본 공격 반원 모양으로 공격하고 맞춘 대상을 해골이 따라가게")
     → 처음 맞힌 적이 스켈레톤 대상(necMark, 발밑 붉은 해골 원). 대상이 없으면 스켈레톤이 나와 가장 가까운 적을 알아서 노림.
   - Q = necSummon: 스켈레톤(Lv.121 스켈레톤 그림을 보랏빛으로) NEC.n마리, NEC.life초. 다시 쓰면 새로 3마리.
     적을 따라다니며 근접 공격(baseDmg × NEC.dm). 적이 없으면 나를 따라옴.
   - E = 강화(P.ne2): NEC_E.t초 동안 피해 ×dm · 공격 속도 ×as · 조금 크게 + 발밑 푸른 원, 스켈레톤이 없으면 안 써짐.
   - R = 거대 해골(Lv.161 거대 스켈레톤 그림을 보랏빛으로) NEC_R.t초: 대상 쪽으로 걸어가 땅을 찍어 반경 NEC_R.r 안 모두에게 baseDmg × NEC_R.dm.
   - 무기는 전용 그림이 오기 전까지 마법사 지팡이(core wJob). 피해는 모두 내 피해(hitMob) → 보상·퀘스트 그대로.
   - 멀티: 내 소환수 자리·상태를 pos 묶음 nm에 실음(net.js) → 다른 사람 화면은 따라 그리기만(necOthers). 스킬 그림은 netFx J/K(J3_JOBS 번호). */
/* 쿨타임·유지 시간 (유저 2026.12.21 "쿨타임 2초 전에 사라지게 → 무한으로 못 쓰게": Q 쿨 10 · 해골 8초 / E 쿨 15 · 10초 / R 쿨 25 · 거대 해골 18초) */
var NEC_CD = { 1: 10, 2: 15, 3: 25 };
var NEC = { n: 3, life: 8, sp: 190, dm: 1.1, atkT: 0.8, wind: 0.3, find: 360, auto: 320, leash: 560 },
  NEC_E = { t: 10, dm: 1.5, as: 1.3, sc: 1.2 },
  NEC_R = { t: 18, r: 150, dm: 4.5, gap: 1.4, sp: 120, wind: 0.55 },
  NEC_TINT =
    "sepia(1) hue-rotate(220deg) saturate(2.6) brightness(0.92)"; /* 보랏빛 해골 (유저 "해골들 조금 색깔 바꿔") */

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
  p: "💀 기본 공격(J)은 낫으로 앞쪽 반원 베기 · 내가 때린 적만 소환수가 공격해요 · Z = 다중(나눠서)/단일(한 놈만) · 무기는 전용 낫 · 스켈레톤 8초(쿨 10초) · 거대 해골 18초(쿨 25초)",
};
CLS.nec = {
  dm: 0.3 /* 유저 "기본 공격 낮추고 스켈레톤 쌔게" 0.6 → 0.3 */,
  cd: 0.55,
  R: 80,
  n: 5,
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
  NEC_R.t + "초 동안 거대 해골이 대상 쪽으로 걸어가 땅을 찍어 둘레 모든 적에게 피해(×" + NEC_R.dm + ")",
];
J3_JOBS.push("nec");
(function () {
  var A = {
    nec_ic_q: "img/nec_ic_q.webp",
    j2_ic_nec: "img/nec_ic_e.webp",
    j3_ic_nec: "img/nec_ic_r.webp",
  };
  ["mark", "buff", "pillar", "puddle", "seal", "slam", "giant", "burst"].forEach(function (k) {
    A["nec_" + k] = "img/nec_" + k + ".webp";
  });
  CH_FR.forEach(function (k) {
    A["ch_nec_" + k] = "img/ch_nec_" + k + ".png?v=2"; /* 옆모습 방향 고쳐 다시 자름 (문워크) */
  });
  Object.keys(A).forEach(function (k) {
    SPR[k] = A[k];
    var im = new Image();
    im.src = A[k];
    IMG[k] = im;
  });
})();

var necS = [] /* 내 스켈레톤 {x, y, t 남은 시간, cd, atk(휘두르는 중), face, mv, tg} */,
  necG = null /* 내 거대 해골 */,
  necTgt = null /* J로 지정한 대상 */,
  necFx = []; /* 그림만 {k, x, y, t, T, sc} */

function necCan(m) {
  return (
    m &&
    !m.dead &&
    !m.hide &&
    mobs.indexOf(m) >= 0 &&
    !aimOff(m) &&
    (!m.pvp || (typeof duelOn === "function" && duelOn())) &&
    !(typeof LDM !== "undefined" && LDM[m.type] && m.wind > 0 && m.type === "ldegg" && false)
  );
}
/* J: 낫으로 앞쪽 반원 베기(core attack, CLS.nec) → 맞힌 적만 소환수가 공격 (유저 "소환하면 바로 공격 X, 캐릭터가 때리면 ㄱㄱ")
   necMarks = 내가 때린 적(최근 순), necTgt = 가장 최근에 처음 맞힌 적.
   Z = 공격 방식(necMode): 0 다중 = 때린 적들에게 나눠서 · 1 단일 = 세 마리 모두 한 놈(necTgt) */
var necMarks = [],
  necMode = +(ls("legendrpg_necmode_v1") || 0) === 1 ? 1 : 0;
function necMark(m, first) {
  if (!necCan(m)) return;
  var i = necMarks.indexOf(m);
  if (i >= 0) necMarks.splice(i, 1);
  necMarks.unshift(m);
  if (necMarks.length > 8) necMarks.length = 8;
  if (first) {
    if (necTgt !== m) necFx.push({ k: "pick", x: m.x, y: m.y, t: 0.35, T: 0.35, m: m });
    necTgt = m;
  }
}
function necToggle() {
  if (P.job !== "nec") return;
  necMode = necMode ? 0 : 1;
  ls("legendrpg_necmode_v1", String(necMode));
  fx.push({
    x: P.x, y: P.y - 40, t: 1.2, c: "#d6a8ff",
    s: necMode ? "💀 단일 공격: 세 마리가 한 놈만" : "💀 다중 공격: 때린 적들에게 나눠서",
  }); // prettier-ignore
}
/* 스켈레톤 하나가 노릴 적 */
function necTgtOf(s) {
  if (necMode || !necMarks.length) return necTgt;
  return necMarks[s.sl % necMarks.length];
}
/* Q: 스켈레톤 소환 */
function necSummon() {
  necS.forEach(function (s) {
    pfx("poof", s.x, s.y, { sc: 0.6 });
  });
  necS = [];
  var a0 = Math.atan2(P.face.y, P.face.x);
  for (var i = 0; i < NEC.n; i++) {
    var a = a0 + ((i - 1) * Math.PI) / 3,
      x = P.x + Math.cos(a) * 46,
      y = P.y + Math.sin(a) * 30 + 6;
    necS.push({ x: x, y: y, t: NEC.life, cd: 0.3 + i * 0.15, atk: 0, face: 1, mv: 0, sl: i });
    necFx.push({ k: "pillar", x: x, y: y, t: 0.7, T: 0.7, sc: 0.8 });
  }
  P.aim = 0.4;
  P.aa = a0;
  rings.push({ x: P.x, y: P.y + 8, r: 70, t: 0.4, T: 0.4, c: "190,120,255" });
  netFx(["N", P.x, P.y, a0, 0]);
  P.sk = NEC_CD[1];
  return true;
}
/* E · R: j2Cast · j3Cast 감싸기 */
(function () {
  var s2 = skill2,
    c2 = j2Cast,
    c3 = j3Cast;
  skill2 = function () {
    if (P.job === "nec" && P.j2 && !(P.sk2 > 0) && !necS.length && !necG) {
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
      P.sk2 = NEC_CD[2];
      necS.forEach(function (s) {
        necFx.push({ k: "buffup", x: s.x, y: s.y, t: 0.6, T: 0.6 });
        pfx("lvup", s.x, s.y, { sc: 0.55 });
      });
      if (necG) {
        pfx("lvup", necG.x, necG.y, { sc: 1 });
      }
    }
    rings.push({ x: x, y: y + 8, r: 90, t: 0.45, T: 0.45, c: "120,200,255" });
  };
  j3Cast = function (job, x, y, a, rm, o) {
    if (job !== "nec") return c3(job, x, y, a, rm, o);
    if (!rm) j3Shout(job, x, y);
    var gx = x + Math.cos(a) * 60,
      gy = y + Math.sin(a) * 40;
    necFx.push({ k: "giant", x: gx, y: gy, t: 1.1, T: 1.1, sc: 1 });
    if (rm) return;
    if (typeof dfZoneAt === "function" && dfZoneAt(gx, gy) && blocked(gx, gy, 14)) {
      gx = P.x;
      gy = P.y;
    }
    P.sk3 = NEC_CD[3];
    necG = { x: gx, y: gy, t: NEC_R.t, cd: 0.9, atk: 0, face: Math.cos(a) < 0 ? -1 : 1, mv: 0, hit: 0 };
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
function necTick(dt) {
  if (P.ne2 > 0) P.ne2 = Math.max(0, P.ne2 - dt);
  for (var i = necFx.length - 1; i >= 0; i--) if ((necFx[i].t -= dt) <= 0) necFx.splice(i, 1);
  if (P.job !== "nec" || P.dead) {
    necS = [];
    necG = null;
    necTgt = null;
    necMarks = [];
    return;
  }
  necMarks = necMarks.filter(function (m) {
    return necCan(m) && Math.hypot(m.x - P.x, m.y - P.y) < NEC.leash;
  });
  if (necMarks.indexOf(necTgt) < 0) necTgt = necMarks[0] || null; /* 대상이 죽으면 다음에 때린 적 */
  var gtg = necTgt,
    emp = P.ne2 > 0,
    sp = NEC.sp * (emp ? 1.15 : 1);
  for (i = necS.length - 1; i >= 0; i--) {
    var s = necS[i];
    s.t -= dt;
    if (s.t <= 0) {
      pfx("poof", s.x, s.y, { sc: 0.6 });
      necS.splice(i, 1);
      continue;
    }
    if (Math.hypot(s.x - P.x, s.y - P.y) > NEC.leash + 200) {
      s.x = P.x + (s.sl - 1) * 30;
      s.y = P.y + 20;
      necFx.push({ k: "pillar", x: s.x, y: s.y, t: 0.5, T: 0.5, sc: 0.6 });
    }
    s.cd -= dt;
    if (s.atk > 0) {
      s.atk -= dt;
      s.mv = 0;
      if (s.atk <= 0 && s.tg && necCan(s.tg)) {
        var d0 = baseDmg();
        hitMob(s.tg, Math.round(d0 * NEC.dm * (emp ? NEC_E.dm : 1)), 0);
      }
      continue;
    }
    var tg = necTgtOf(s);
    if (tg) {
      /* 대상 둘레에 자리를 나눠 섬 (세 마리가 겹치지 않게) */
      var ra = mobBR(tg) + 16,
        sa =
          Math.atan2(s.y - tg.y, s.x - tg.x) * 0.3 +
          ((s.sl - 1) * Math.PI) / 2.2 +
          (s.x < tg.x ? Math.PI : 0),
        ax = tg.x + Math.cos(sa) * ra,
        ay = tg.y + Math.sin(sa) * ra * 0.6;
      var dd = Math.hypot(tg.x - s.x, mobCY(tg) + 10 - s.y - 4);
      if (dd < ra + 14) {
        s.mv = 0;
        s.face = tg.x < s.x ? -1 : 1;
        if (s.cd <= 0) {
          s.tg = tg;
          s.atk = NEC.wind;
          s.cd = NEC.atkT / (emp ? NEC_E.as : 1);
        }
      } else necStep(s, ax, ay, sp, dt);
    } else {
      /* 대상이 없으면 내 뒤를 따라옴 */
      var fa = Math.atan2(P.face.y, P.face.x) + Math.PI + (s.sl - 1) * 0.8;
      necStep(s, P.x + Math.cos(fa) * 40, P.y + Math.sin(fa) * 26, sp * 1.1, dt);
    }
  }
  if (necG) necGiant(dt, gtg, emp);
}
function necGiant(dt, tg, emp) {
  var G = necG;
  G.t -= dt;
  if (G.t <= 0) {
    pfx("poof", G.x, G.y, { sc: 1.4 });
    necG = null;
    return;
  }
  if (Math.hypot(G.x - P.x, G.y - P.y) > NEC.leash + 260) {
    G.x = P.x;
    G.y = P.y + 30;
  }
  G.cd -= dt;
  if (G.atk > 0) {
    var a0 = G.atk;
    G.atk -= dt;
    G.mv = 0;
    if (a0 > NEC_R.wind * 0.4 && G.atk <= NEC_R.wind * 0.4) necSlam(G, emp);
    return;
  }
  /* 내가 때린 적이 없으면 나를 따라오기만 (바로 공격 X) */
  if (!tg) {
    if (Math.hypot(P.x - G.x, P.y - G.y) > 90) necStep(G, P.x, P.y, NEC_R.sp * 1.3, dt);
    else G.mv = 0;
    return;
  }
  /* 범위 안에 적이 있으면 바로 찍음, 아니면 대상 쪽으로 */
  var near = false;
  for (var i = 0; i < mobs.length && !near; i++) {
    var m = mobs[i];
    if (
      necCan(m) &&
      inEll(m.x, m.y, G.x, G.y + 10, NEC_R.r * 0.75 + mobBR(m), (NEC_R.r * 0.75 + mobBR(m)) * 0.6)
    )
      near = true;
  }
  if (near && G.cd <= 0) {
    G.atk = NEC_R.wind;
    G.cd = NEC_R.gap / (emp ? NEC_E.as : 1);
    if (tg) G.face = tg.x < G.x ? -1 : 1;
  } else if (!near && tg) necStep(G, tg.x, tg.y, NEC_R.sp * (emp ? 1.15 : 1), dt);
  else if (!near) {
    if (Math.hypot(P.x - G.x, P.y - G.y) > 90) necStep(G, P.x, P.y, NEC_R.sp * 1.3, dt);
    else G.mv = 0;
  }
}
function necSlam(G, emp) {
  var cx = G.x + G.face * 24,
    cy = G.y + 10,
    dm = NEC_R.dm * (emp ? NEC_E.dm : 1);
  necFx.push({ k: "slam", x: cx, y: cy, t: 0.6, T: 0.6, sc: 1.5 });
  rings.push({ x: cx, y: cy, r: NEC_R.r, t: 0.4, T: 0.4, c: "190,110,255" });
  if (typeof shk !== "undefined") shk = Math.max(shk, 3);
  mobs.slice().forEach(function (m) {
    if (!necCan(m)) return;
    var ok = BHB[m.type]
      ? bHit(m, cx, cy - 8, NEC_R.r * 0.6)
      : inEll(m.x, m.y, cx, cy, NEC_R.r + mobBR(m), (NEC_R.r + mobBR(m)) * 0.6);
    if (ok) hitMob(m, Math.round(baseDmg() * dm), 0);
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

/* ---------- 멀티: 내 소환수를 pos 묶음에 [x, y, 상태] 셋씩 (상태 비트 1 공격 · 2 왼쪽 · 4 강화 · 8 거대 · 16 걷기) ---------- */
function necNet() {
  if (!necS.length && !necG) return 0;
  var r = [],
    e = P.ne2 > 0 ? 4 : 0;
  necS.forEach(function (s) {
    r.push(
      Math.round(s.x),
      Math.round(s.y),
      (s.atk > 0 ? 1 : 0) | (s.face < 0 ? 2 : 0) | e | (s.mv ? 16 : 0),
    );
  });
  if (necG)
    r.push(
      Math.round(necG.x),
      Math.round(necG.y),
      (necG.atk > 0 ? 1 : 0) | (necG.face < 0 ? 2 : 0) | e | 8 | (necG.mv ? 16 : 0),
    );
  return r;
}
(function () {
  var p0 = NETH.pos;
  NETH.pos = function (f, n, d) {
    p0(f, n, d);
    var o = others[f];
    if (!o) return;
    var L = Array.isArray(d.nm) ? d.nm.slice(0, 15) : [],
      cur = o.nmD || [];
    var nx = [];
    for (var i = 0; i + 2 < L.length; i += 3) {
      var x = +L[i] || 0,
        y = +L[i + 1] || 0,
        st = L[i + 2] | 0,
        old = cur[i / 3];
      nx.push({ x: old ? old.x : x, y: old ? old.y : y, tx: x, ty: y, st: st, a: old ? old.a : 0 });
      if (!old)
        necFx.push({ k: st & 8 ? "giant" : "pillar", x: x, y: y, t: 0.6, T: 0.6, sc: st & 8 ? 1 : 0.7 });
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
function necDrawSkel(x, y, atk, left, emp, mv, al) {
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
  g.fillStyle = "rgba(0,0,0,.2)";
  g.beginPath();
  g.ellipse(x, y + 11, 11 * sc, 4.5 * sc, 0, 0, 6.28);
  g.fill();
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
  if (P.job === "nec" && (necS.length || necG)) {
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
    if (necG) buff(necG.x, necG.y, 90);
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
      necFxImg("slam", e.x, e.y + 26, 120 * (e.sc || 1) * (0.7 + p * 0.4), Math.min(1, (e.t / e.T) * 2));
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
    necDrawSkel(s.x, s.y, s.atk > 0, s.face < 0, P.ne2 > 0, s.mv, s.t < 1 ? Math.max(0.2, s.t) : 1);
  });
  if (necG)
    necDrawGiant(
      necG.x,
      necG.y,
      necG.atk > 0 ? 1 - necG.atk / NEC_R.wind : -1,
      necG.face < 0,
      P.ne2 > 0,
      necG.mv,
      necG.t < 1 ? Math.max(0.2, necG.t) : 1,
    );
  Object.keys(others).forEach(function (id) {
    var o = others[id];
    (o.nmD || []).forEach(function (s) {
      if (Math.abs(s.x - CCX) > 640 || Math.abs(s.y - CCY) > 440) return;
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
      else necDrawSkel(s.x, s.y, !!(s.st & 1), !!(s.st & 2), !!(s.st & 4), mv, 1);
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
      if (necS.length) t += "💀 스켈레톤 " + necS.length + " · " + Math.ceil(necS[0].t) + "초  ";
      if (necG) t += "☠ 거대 해골 " + Math.ceil(necG.t) + "초  ";
      if (P.ne2 > 0) t += "⬆ 강화 " + Math.ceil(P.ne2) + "초  ";
      if (necS.length || necG) t += necMode ? "🎯 단일 공격(Z)  " : "🔀 다중 공격(Z)  ";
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
if (typeof pcMake === "function") pcMake("w_nec5", PC_ST.w5);
(function () {
  var a0 = applySave;
  applySave = function () {
    var r = a0.apply(this, arguments);
    if (P.job === "nec" && P.eqW && ITEMS[P.eqW] && !canUse(ITEMS[P.eqW])) {
      addItem(P.eqW, 1); /* 예전에 낀 지팡이는 가방으로 */
      P.eqW = null;
      if (typeof recalc === "function") recalc();
    }
    return r;
  };
})();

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
