"use strict";
/* ===== 직업 진화 (유저 2026.12.23 "기사 → 군주, 마법사 → 대마법사 이런 식으로. 진화하면 스킬 q,e,r 전체가 개편됨") =====
   전직 교관에서 진화(조건 evWhy). 이름 · 캐릭터 그림(ch_<직업>e_*) · Q · E · R이 바뀌고 기본 공격 · 무기 · 쿨 · 마나는 그대로.
   P.ev(저장 칸 ev, 직업을 바꿔도 남음) · P.ldk(용암 드래곤을 잡아 봤나). 숫자는 모두 표 EV, 배율은 baseDmg 기준.
   군주(수호기사)는 스킬 그림이 아직 없어서 스킬은 그대로, 피해만 ×EV_GRD (atkMul). 그림이 오면 EV_SK.grd · evCast에 추가.
   움직이는 것 · 남아 있는 것은 전부 evp 한 줄 목록: {k 종류, t 남은 시간, sk 어느 스킬(룬), rm 다른 사람 것(그림만), o 그 사람}, 종류마다 EVT[k] = {s 한 걸음, l 바닥 그림, d 몸 위 그림}.
   멀티: netFx "V", 덧값 = J3_JOBS 번호 × 4 + (1 Q · 2 E · 3 R · 0 검성 기본 공격 검기). 받는 쪽은 같은 evCast를 그림만(회복 · 축복 · 부활은 받는 사람 화면에서).
   그림 = tools/cut-evo.py(캐릭터) · tools/cut-evo-fx.py(img/ev_<직업>_<이름>.webp). rune.js 앞에 로드(룬이 skill 함수들을 감싸서) */
var EV_LV = 500,
  EV_GRD = 1.25,
  EV_N = {
    war: "검성",
    grd: "군주",
    arc: "신궁",
    mag: "대마법사",
    hea: "대신관",
    ass: "암살왕",
    nec: "사령왕",
  };
// prettier-ignore
var EV = {
  war: {
    q: { r: 112, dm: 0.75, n: 8, wd: 0.9, sp: 430, life: 0.6, hw: 22, mx: 2 }, /* 두 번 베기 · 검기 8갈래(한 놈은 많아야 mx번) */
    e: { t: 10, dm: 0.28, sp: 540, life: 0.55, hw: 24 }, /* 광분화(P.bz)와 같은 힘 + 기본 공격마다 검기 */
    r: { R: 260, r: 230, dm: 22, wait: 0.55, stun: 3, t: 5, gap: 0.5, tr: 180, td: 1 },
  },
  arc: {
    q: { n: 10, R: 420, dm: 1, sp: 470, pn: 2, sl: 2 },
    e: { dm: 3, sp: 640, life: 0.75, hw: 34, r: 120, bd: 2.8, mt: 6, mk: 1.15 },
    r: { t: 8, gap: 0.4, r: 300, dm: 2.1, n: 7 },
  },
  mag: {
    q: { R: 420, dm: 2.2, hw: 40, sp: 540, r: 115, bd: 6, ft: 3, fg: 0.5, fr: 38, fd: 0.4 },
    e: { r: 230, dm: 3, fz: 3, bd: 5.2 },
    r: { R: 340, wait: 0.9, r: 210, dm: 24, n: 20, gap: 0.1, sr: 85, sd: 3.2 },
  },
  hea: {
    q: { dm: 3, t: 6, p: 0.03 }, /* 바로 회복(HEAL_P) + 6초 동안 1초마다 3% */
    e: { R: 340, n: 5, gap: 0.16, r: 88, dm: 1.5, bl: 4 },
    r: { r: 300, t: 15, hp: 0.5 },
  },
  ass: {
    q: { n: 16, sp: 430, out: 0.4, hang: 1, back: 620, dm: 0.75, bd: 0.75 },
    e: { n: 9, dm: 1.5, sd: 0.8, sr: 55, pv: 0.55, R: 220, gap: 0.09, ct: 6, cg: 0.5, cd: 0.4, cs: 0.25 }, /* c* = 분신 둘 */
    r: { t: 7, r: 190, sv: 0.25, bd: 4 }, /* 때린 피해의 sv를 모았다가 + 기본 피해 × bd로 터짐 */
  },
  nec: {
    q: { sw: 4, bo: 3, sh: 1, bd: 1.7, br: 210, sd: 1.2, dr: 0.7 }, /* 검 · 활 · 방패 마릿수 · 활 피해 · 쏘는 거리 · 방패 치기 · 방패가 있을 때 받는 피해 */
    e: { r: 95, dm: 3 },
    r: { t: 15, gap: 1.1, len: 250, hw: 34, dm: 6, st: 2.5, sg: 0.5, sr: 70, sd: 1.3 },
  },
};
var EV_NEC_N = EV.nec.q.sw + EV.nec.q.bo + EV.nec.q.sh;
// prettier-ignore
var EV_SK = {
  war: [
    ["검기 난무", "둘레를 크게 두 번 베고(한 번 ×" + EV.war.q.dm + "), 검기 " + EV.war.q.n + "갈래가 사방으로 날아가 꿰뚫어요(×" + EV.war.q.wd + ")"],
    ["무아지경", EV.war.e.t + "초 동안 공격력 ×1.3 · 공격 속도 ×1.5. 기본 공격마다 검기가 앞으로 날아가 멀리 있는 적도 맞아요"],
    ["천검 낙하", "하늘에서 거대한 검이 떨어져 넓은 곳에 큰 피해(×" + EV.war.r.dm + ") + " + EV.war.r.stun + "초 기절. 꽂힌 검이 " + EV.war.r.t + "초 동안 둘레를 계속 베어요"],
  ],
  arc: [
    ["추적 화살", "화살 " + EV.arc.q.n + "발이 적을 찾아 휘어 날아가요(한 발 ×" + EV.arc.q.dm + ", " + EV.arc.q.sl + "초 둔화)"],
    ["태양 화살", "커다란 햇빛 화살이 꿰뚫고 날아가 처음 맞은 곳에서 폭발해요. 맞은 적은 " + EV.arc.e.mt + "초 동안 내 공격에 피해를 " + Math.round((EV.arc.e.mk - 1) * 100) + "% 더 받아요"],
    ["별의 비", EV.arc.r.t + "초 동안 내 둘레 적들에게 화살 비가 쏟아져요. 쏟아지는 동안 움직이면서 쏠 수 있어요"],
  ],
  mag: [
    ["불사조", "불새가 적에게 날아가며 꿰뚫고 크게 폭발해요(×" + EV.mag.q.bd + "). 지나간 길은 " + EV.mag.q.ft + "초 동안 불타요"],
    ["절대 영도", "둘레를 " + EV.mag.e.fz + "초 동안 얼리고(×" + EV.mag.e.dm + "), 얼음이 깨질 때 한 번 더 큰 피해를 줘요(×" + EV.mag.e.bd + ")"],
    ["종말의 운석", "거대한 운석 하나(×" + EV.mag.r.dm + ")가 떨어지고, 이어서 작은 운석 " + EV.mag.r.n + "개가 쏟아져요"],
  ],
  hea: [
    ["천사의 노래", "둘레 아군을 바로 회복시키고 " + EV.hea.q.t + "초 동안 1초마다 조금씩 더 회복해요. 범위 안의 적은 피해(×" + EV.hea.q.dm + ")"],
    ["심판의 빛", "빛의 창 " + EV.hea.e.n + "개가 가까운 적들에게 차례로 떨어져요(한 개 ×" + EV.hea.e.dm + ") + " + EV.hea.e.bl + "초 실명"],
    ["부활의 날개", "둘레 아군(나 포함) " + EV.hea.r.t + "초 동안 공격력 +30% · 공격 속도 +30% · 이동 속도 +20%. 쓰러진 파티원은 그 자리에서 다시 일어나요"],
  ],
  ass: [
    ["그림자 칼날비", "단검 " + EV.ass.q.n + "개가 사방으로 날아가 멈췄다가, 적을 찾아 돌아오며 한 번 더 베어요 · 치명타 확률 +" + Math.round(ASS_SK_CR * 100) + "%"],
    ["그림자 분신", "가까운 적들을 번쩍이며 " + EV.ass.e.n + "번 베고, 그림자 분신 둘이 " + EV.ass.e.ct + "초 동안 같이 싸워요. 베는 동안 안 맞음"],
    ["암살의 밤", EV.ass.r.t + "초 동안 은신 + 피해 ×1.5. 그동안 때린 적에게 표식이 쌓였다가 끝날 때 한꺼번에 터져요"],
  ],
  nec: [
    ["사령 군단", "검 해골 " + EV.nec.q.sw + " · 활 해골 " + EV.nec.q.bo + " · 방패 해골 " + EV.nec.q.sh + "마리를 불러요. 방패 해골이 있으면 내가 받는 피해 -" + Math.round((1 - EV.nec.q.dr) * 100) + "%"],
    ["피의 계약", "소환수를 강하게 만들고, 소환수가 사라질 때 크게 폭발해요(×" + EV.nec.e.dm + ")"],
    ["해골 용", "해골 용이 " + EV.nec.r.t + "초 동안 날아다니며, 내가 때린 적에게 영혼 불길을 길게 뿜어요(×" + EV.nec.r.dm + ")"],
  ],
};

/* ---------- 이름 · 아이콘 (core · job2 · job3 · rune · status가 부름) ---------- */
/* 새 스킬을 쓰는 진화인가 (군주는 겉모습만) */
function evOn() {
  return !!(P.ev && EV_SK[P.job]);
}
function jobNm() {
  return !P.job ? "초보자" : P.ev && EV_N[P.job] ? EV_N[P.job] : JOBS[P.job].n;
}
/* k번 스킬(1 Q · 2 E · 3 R)의 [이름, 설명] */
function skInf(k) {
  if (evOn()) return EV_SK[P.job][k - 1];
  return k === 1 ? [JOBS[P.job].s, JOBS[P.job].d] : (k === 2 ? J2_INFO : J3_INFO)[P.job];
}
function skIc(k) {
  if (evOn()) return "ev_" + P.job + "_ic_" + "qer"[k - 1];
  return k === 1 ? JOBS[P.job].ic : (k === 2 ? "j2_ic_" : "j3_ic_") + P.job;
}

/* ---------- 그림: 쓸 때 받음 (진화 안 한 사람은 안 받게) ---------- */
var EV_FX = {
  war: "ring wave wave2 aura sword stuck crack spin spark",
  arc: "seek sun burst mark fall stick circle wind feather",
  mag: "bird bird2 fire boom ring pillar shard meteor impact",
  hea: "circle halo star spear hit wings pillar angel feather",
  ass: "knife cut cross run slash mark veil burst smoke",
  nec: "seal bow shield blood bone drake drake2 flame sea",
};
Object.keys(EV_N).forEach(function (j) {
  CH_FR.concat("front3", "back3").forEach(function (f) {
    SPR["ch_" + j + "e_" + f] = "img/ch_" + j + "e_" + f + ".png";
  });
  if (EV_FX[j])
    (EV_FX[j] + " ic_q ic_e ic_r").split(" ").forEach(function (k) {
      SPR["ev_" + j + "_" + k] = "img/ev_" + j + "_" + k + ".webp";
    });
});
function evIm(k) {
  var im = IMG[k];
  if (!im) {
    im = IMG[k] = new Image();
    im.src = SPR[k] || "";
  }
  return im.complete && im.naturalWidth ? im : null;
}
var evLoaded = {};
function evLoad(j) {
  if (evLoaded[j] || !EV_N[j]) return;
  evLoaded[j] = 1;
  for (var k in SPR) if (k.indexOf("ch_" + j + "e_") === 0 || k.indexOf("ev_" + j + "_") === 0) evIm(k);
}
/* drawPlayer: 진화했으면 "wore"처럼 e가 붙은 그림 이름 (아직 덜 받았으면 원래 그림) */
function evCh() {
  if (!P.ev || !EV_N[P.job]) return P.job;
  evLoad(P.job);
  return evIm("ch_" + P.job + "e_front") ? P.job + "e" : P.job;
}
/* w = 그리는 폭, ay = 세로 기준점(0 위 · 0.5 가운데 · 1 아래) */
function evImg(k, x, y, w, al, ay, a, fy) {
  var im = evIm("ev_" + k);
  if (!im || !(al > 0)) return;
  var h = (w * im.naturalHeight) / im.naturalWidth;
  g.save();
  g.globalAlpha *= Math.min(1, al);
  g.translate(Math.round(x), Math.round(y));
  if (a) g.rotate(a);
  if (fy) g.scale(1, -1);
  g.drawImage(im, -w / 2, -h * (ay == null ? 0.5 : ay), w, h);
  g.restore();
}
/* 옆에서 본 그림을 왼쪽 / 오른쪽으로 */
function evSide(k, x, y, w, al, left, ay) {
  g.save();
  g.translate(Math.round(x), Math.round(y));
  if (left) g.scale(-1, 1);
  evImg(k, 0, 0, w, al, ay == null ? 1 : ay);
  g.restore();
}
/* 비스듬히 본 바닥 그림을 제자리에서 돌림 */
function evSpin(k, x, y, w, al, a) {
  var im = evIm("ev_" + k);
  if (!im) return;
  var q = im.naturalHeight / im.naturalWidth;
  g.save();
  g.translate(x, y);
  g.scale(1, q);
  g.rotate(a);
  g.scale(1, 1 / q);
  evImg(k, 0, 0, w, al);
  g.restore();
}

/* ---------- 공통 ---------- */
var evp = [];
function evPut(p) {
  if (p.T == null) p.T = p.t;
  evp.push(p);
  return p;
}
/* 쓴 사람이 지금 있는 자리 */
function evWho(p) {
  return !p.rm ? P : p.o && p.o.dx != null ? { x: p.o.dx, y: p.o.dy } : p;
}
function evIn(m, x, y, r) {
  if (BHB[m.type] && bHit(m, x, y - 8, r)) return true;
  var R = r + mobBR(m);
  return inEll(m.x, m.y, x, y, R, R * 0.6);
}
/* 바닥 타원 안의 적. pv = 결투 상대도(Q · E만, 궁극기는 예전부터 결투에서 안 맞음), rm = 그림만이라 높이를 안 봄 */
function evFoes(x, y, r, pv, rm) {
  return mobs.filter(function (m) {
    return !m.dead && !m.hide && (pv || !m.pvp) && evIn(m, x, y, r) && (rm || !aimOff(m));
  });
}
/* 가까운 순, R 안 (자동 조준용) */
function evNear(x, y, R, rm, pv) {
  return mobs
    .filter(function (m) {
      return !m.dead && !m.hide && (pv || !m.pvp) && aimDist(m, x, y) < R && (rm || !aimOff(m));
    })
    .sort(function (a, b) {
      return aimDist(a, x, y) - aimDist(b, x, y);
    });
}
/* 몸 가운데 (큰 보스는 BHB 몸통) */
function evMid(m) {
  return BHB[m.type] ? m.y - BHB[m.type][2] : mobCY(m);
}
function evTouch(m, x, y, hw) {
  return BHB[m.type] ? bHit(m, x, y, hw) : Math.hypot(m.x - x, mobCY(m) - y) < hw + mobBR(m);
}
/* 한 대. 맞을 때마다 따로 굴림(치명타도) */
function evHit(p, m, mul, kb) {
  if (p.rm || m.dead) return;
  var d = P.job === "arc" ? sklDmg() : P.job === "ass" ? assDmg() : baseDmg();
  hitMob(m, Math.round(d * mul), kb || 0);
}
function evRing(x, y, r, c, t) {
  rings.push({ x: x, y: y, r: r, q: 0.6, t: t || 0.45, T: t || 0.45, c: c });
}
function evShake(p, n) {
  if (!p.rm) shk = Math.max(shk, n);
}
/* (x, y)에서 몸 가운데 쪽 각도 */
function evAng(m, x, y) {
  return Math.atan2(evMid(m) - y, m.x - x);
}
/* 바라보는 쪽에 가까운 적이 있으면 그쪽으로 살짝 맞춰 줌 */
function evAimA(a, R, cos) {
  var L = evNear(P.x, P.y, R, 0, 1);
  for (var i = 0; i < L.length; i++) {
    var b = evAng(L[i], P.x, P.y - 10);
    if (Math.cos(b - a) > cos) return b;
  }
  return a;
}
/* 구하고 싶은 자리: 가까운 적(보스 먼저), 없으면 앞쪽 */
function evSpot(a, R, front) {
  var L = evNear(P.x, P.y, R, 0, 0),
    m =
      L.filter(function (q) {
        return MT[q.type].boss;
      })[0] || L[0];
  return m ? { x: m.x, y: m.y } : { x: P.x + Math.cos(a) * front, y: P.y + Math.sin(a) * front };
}

/* ---------- 스킬 누름 ---------- */
var EV_KEY = ["", "sk", "sk2", "sk3"];
function evSkill(k) {
  if (P.dead || P.stun > 0 || P.asc || P[EV_KEY[k]] > 0) return;
  if (P.job !== "hea" && !(P.job === "ass" && k === 3) && safeNo()) return;
  if (P.job === "nec" && k === 2 && !necAny()) {
    fx.push({ x: P.x, y: P.y - 30, t: 1, s: "소환된 해골이 없어요", c: "#d6a8ff" });
    return;
  }
  var cost = mpCost(k - 1);
  if (P.mp < cost) {
    fx.push({ x: P.x, y: P.y - 30, t: 1, s: "마나 부족", c: "#8fb4ff" });
    return;
  }
  P.mp -= cost;
  P[EV_KEY[k]] = skCdMax(k);
  var a = Math.atan2(P.face.y, P.face.x),
    x = P.x,
    y = P.y,
    j = P.job,
    s;
  /* 떨어질 자리 · 날아갈 방향은 쓴 사람이 정해서 보냄 */
  if (j === "arc" && k === 2) a = evAimA(a, 460, 0.8);
  if (j === "mag" && k === 1) {
    s = evNear(x, y, EV.mag.q.R, 0, 1)[0];
    if (s) a = evAng(s, x, y - 10);
  }
  if ((j === "war" && k === 3) || (j === "mag" && k === 3)) {
    s = evSpot(a, k === 3 && j === "war" ? EV.war.r.R : EV.mag.r.R, 100);
    x = s.x;
    y = s.y;
  }
  if (j === "arc" || j === "mag") {
    P.aim = 0.4;
    P.aa = a;
    P.face = { x: Math.cos(a), y: Math.sin(a) };
  }
  if (k === 3) {
    fx.push({ x: P.x, y: P.y - 46, t: 1.6, s: EV_SK[j][2][0] + "!", c: EV_C[j], big: 1 });
    j3Flash = 0.4;
    shk = Math.max(shk, 8);
  } else if (k === 2) fx.push({ x: P.x, y: P.y - 40, t: 1.1, s: EV_SK[j][1][0] + "!", c: EV_C[j], big: 1 });
  evCast(j, k, x, y, a, false, null);
  netFx(["V", x, y, a, J3_JOBS.indexOf(j) * 4 + k]);
  mobs = mobs.filter(function (m) {
    return !m.dead;
  });
}
var EV_C = {
  war: "#ff5a4a",
  arc: "#ffe066",
  mag: "#c89bff",
  hea: "#ffe27a",
  ass: "#b98bff",
  nec: "#5ff0d0",
};
/* rm = 다른 사람이 쓴 것(o = others의 그 사람) */
function evCast(j, k, x, y, a, rm, o) {
  var E = EV[j] && EV[j]["qer"[k - 1]],
    p = { sk: k, rm: rm, o: o, x: x, y: y, a: a, j: j };
  function mk(q) {
    for (var i in p) if (q[i] === undefined) q[i] = p[i];
    return evPut(q);
  }
  evLoad(j);
  if (j === "war") {
    if (k === 0)
      mk({ k: "wave", sk: 2, sm: 1, x: x, y: y - 8, v: EV.war.e, dm: EV.war.e.dm, t: EV.war.e.life, hs: [] });
    else if (k === 1) mk({ k: "wq", t: 0.55, n: 0 });
    else if (k === 2) {
      if (!rm) P.bz = E.t;
      mk({ k: "aura", t: E.t });
      evRing(x, y + 8, 90, "255,70,60");
      mk({ k: "pic", im: "war_spark", w: 150, t: 0.45 });
    } else mk({ k: "sword", t: E.wait });
  } else if (j === "arc") {
    if (k === 1) {
      var L = evNear(x, y, E.R, rm, 1);
      for (var i = 0; i < E.n; i++)
        mk({
          k: "seek",
          x: x,
          y: y - 10,
          a: a + (i - (E.n - 1) / 2) * 0.32,
          w0: i * 0.03,
          m: L.length ? L[i % L.length] : null,
          hs: [],
          t: 1.7,
        });
    } else if (k === 2) {
      mk({ k: "sun", x: x + Math.cos(a) * 16, y: y - 10 + Math.sin(a) * 16, t: E.life, hs: [] });
      evRing(x, y + 6, 60, "255,220,110", 0.3);
    } else mk({ k: "rain", t: E.t, cd: 0.25 });
  } else if (j === "mag") {
    if (k === 1) {
      /* 가장 가까운 적까지 날아감 (보내는 쪽은 각도만, 받는 쪽은 자기 화면의 그 방향 적) */
      var d = 260,
        M = evNear(x, y, E.R, rm, 1).filter(function (m) {
          return Math.cos(evAng(m, x, y - 10) - a) > 0.94;
        })[0];
      if (M) d = Math.max(30, Math.hypot(M.x - x, evMid(M) - y + 10));
      mk({ k: "bird", x: x, y: y - 10, x0: x, y0: y, t: d / E.sp, hs: [], pt: [] });
    } else if (k === 2) {
      var Z = evFoes(x, y, E.r, 1, rm);
      Z.forEach(function (m) {
        evHit(p, m, E.dm, 0);
        if (!rm && !m.dead) mobStatus(m, "f", E.fz);
      });
      mk({ k: "zero", t: 0.8 });
      mk({ k: "shat", t: E.fz, L: Z });
      evRing(x, y + 6, E.r, "150,220,255", 0.5);
      evShake(p, 5);
    } else {
      mk({ k: "big", t: E.wait });
      var F = evNear(x, y, E.R, rm, 0);
      for (var n = 0; n < E.n; n++) {
        var m = F.length ? F[n % F.length] : null,
          r = Math.sqrt(Math.random()) * E.R * 0.8,
          b = Math.random() * 6.283;
        mk({
          k: "met",
          x: m ? m.x + rnd(-16, 16) : x + Math.cos(b) * r,
          y: m ? m.y + rnd(-9, 9) : y + Math.sin(b) * r * 0.6,
          t: E.wait + 0.3 + n * E.gap,
        });
      }
    }
  } else if (j === "hea") {
    if (k === 1) {
      if (!rm) healAura(); /* 바로 회복 · 적 피해 · 다른 사람 화면에는 "H" */
      /* 조금씩 회복은 받는 사람 화면에서 (healAura와 같은 조건) */
      if (!P.dead && Math.hypot(P.x - x, P.y - y) <= HEALR && !duelOn() && !(o && o.du))
        P.evh = { t: E.t, k: 1 };
      mk({ k: "song", t: 1.5 });
    } else if (k === 2) {
      var S = evNear(x, y, E.R, rm, 1);
      for (var q = 0; q < E.n; q++) {
        var h = S.length ? S[q % S.length] : null,
          c = a + (q - 2) * 0.35;
        mk({
          k: "spear",
          m: h,
          x: h ? h.x : x + Math.cos(c) * 130,
          y: h ? h.y : y + Math.sin(c) * 90,
          t: 0.3 + q * E.gap,
          last: q === E.n - 1,
        });
      }
    } else {
      var inR = inEll(P.x, P.y, x, y, E.r, E.r * 0.6) && !duelOn();
      if (rm && P.dead && inR && o && inMyParty(o.id)) evRevive(o.name);
      if (!P.dead && inR) {
        P.hb3 = E.t;
        fx.push({ x: P.x, y: P.y - 34, t: 1.4, s: "부활의 날개! 공격·공속·이속 ↑", c: "#ffe27a" });
      }
      if (rm && o) o.hb3T = performance.now() + E.t * 1000;
      mk({ k: "wing", t: 1.8 });
      evRing(x, y + 10, E.r, "255,230,140", 0.9);
    }
  } else if (j === "ass") {
    if (k === 1) {
      for (var u = 0; u < E.n; u++)
        mk({ k: "knife", x: x, y: y - 8, a: a + (u / E.n) * 6.283, i: u, t: 3.2, ph: 0, c: 0, hs: [] });
      mk({ k: "pic", im: "ass_smoke", w: 120, y: y - 6, t: 0.4 });
    } else if (k === 2) {
      if (!ascStart(x, y, a, rm, E)) j2Cast("ass", x, y, a, rm); /* 근처에 적이 없으면 순간이동만 */
      evp = evp.filter(function (e) {
        return !(e.k === "clone" && e.rm === rm && e.o === o);
      });
      for (var v = 0; v < 2; v++)
        mk({
          k: "clone",
          x: x + (v ? 24 : -24),
          y: y,
          i: v,
          t: E.ct,
          cd: 0.7 + v * 0.25,
          sw: 0,
          f: v ? -1 : 1,
        });
    } else {
      if (!rm) {
        P.hid3 = E.t;
        mobs.forEach(function (m) {
          m.evN = 0;
          if (!m.dead && (!m.provId || m.provId === MY_ID))
            m.prov = 0; /* 쫓던 몬스터는 놓침 (j3Cast와 같음) */
        });
      } else if (o) o.hid3T = performance.now() + E.t * 1000;
      mk({ k: "night", t: E.t });
      mk({ k: "pic", im: "ass_smoke", w: 170, y: y - 10, t: 0.8 });
    }
  } else if (j === "nec") {
    if (k === 1) {
      if (!rm) necSummon();
      mk({ k: "circ", im: "nec_seal", w: 190, t: 0.9 });
    } else if (k === 2) {
      if (!rm) {
        P.ne2 = NEC_E.t;
        necS.forEach(function (s) {
          s.bl = 1;
          mk({ k: "pic", im: "nec_blood", w: 54, x: s.x, y: s.y - 6, t: 0.6 });
        });
      }
      mk({ k: "pic", im: "nec_blood", w: 130, y: y - 18, t: 0.8 });
      evRing(x, y + 8, 90, "255,60,90");
    } else {
      evp = evp.filter(function (e) {
        return !(e.k === "drake" && e.rm === rm && e.o === o);
      });
      mk({ k: "circ", im: "nec_seal", w: 230, t: 1 });
      mk({ k: "pic", im: "nec_bone", w: 190, y: y - 20, t: 0.7 });
      mk({ k: "drake", x: x, y: y, t: E.t, cd: 1, br: 0, f: Math.cos(a) < 0 ? -1 : 1 });
    }
  }
}
/* 쓰러진 파티원이 그 자리에서 일어남 (받는 사람 화면) */
function evRevive(n) {
  P.dead = false;
  P.dt = 0;
  P.hp = Math.round(P.max * EV.hea.r.hp);
  P.nd = 0;
  $("dead").style.display = "none";
  pfx("lvup", P.x, P.y, { sc: 1.1 });
  fx.push({ x: P.x, y: P.y - 52, t: 2.2, s: (n || "대신관") + "님이 부활시켰어요!", c: "#ffe27a", big: 1 });
}

/* ---------- 종류마다: s(p, dt) 한 걸음 · l(p, 진행 0~1) 바닥 · d(p, 진행) 몸 위 ---------- */
var EVT = {
  /* 그림 하나가 커지면서 사라짐 */
  pic: {
    d: function (p, q) {
      evImg(p.im, p.x, p.y, p.w * (0.8 + q * 0.35), 1.8 * (1 - q), p.ay, p.r, p.fy);
    },
  },
  /* 바닥 그림 */
  circ: {
    l: function (p, q) {
      evImg(p.im, p.x, p.y + 6, p.w * Math.min(1, 0.6 + q * 1.6), Math.min(1, q * 6) * 2 * (1 - q));
    },
  },

  /* ----- 검성 ----- */
  wq: {
    s: function (p) {
      var E = EV.war.q,
        e = p.T - p.t,
        w = evWho(p);
      if (p.n < 2 && e >= p.n * 0.17) {
        p.n++;
        evFoes(w.x, w.y, E.r, 1, p.rm).forEach(function (m) {
          evHit(p, m, E.dm, 8);
        });
        evShake(p, 3);
        if (p.n < 2) return;
        var cnt = [];
        for (var i = 0; i < E.n; i++)
          evPut({
            k: "wave", sk: 1, rm: p.rm, o: p.o, j: "war", x: w.x, y: w.y - 8, a: p.a + (i / E.n) * 6.283,
            v: E, dm: E.wd, t: E.life, hs: [], cnt: cnt,
          }); // prettier-ignore
      }
    },
    d: function (p, q) {
      var w = evWho(p),
        r = EV.war.q.r * 2.2;
      if (q < 0.55) evSpin("war_ring", w.x, w.y, r * (0.75 + q * 0.5), 2 * (1 - q / 0.55), q * 2.4);
      if (q > 0.3) evSpin("war_ring", w.x, w.y, r * (0.7 + (q - 0.3) * 0.6), 1.6 * (1 - q), 2.6 - q * 2.4);
    },
  },
  /* 날아가는 검기: sm = 기본 공격의 작은 은빛 검기 */
  wave: {
    s: function (p, dt) {
      p.x += Math.cos(p.a) * p.v.sp * dt;
      p.y += Math.sin(p.a) * p.v.sp * dt;
      if (blocked(p.x, p.y + 8, 1)) p.t = 0;
      if (p.rm) return;
      mobs.forEach(function (m) {
        if (Math.abs(m.x - p.x) > 400 || Math.abs(m.y - p.y) > 400) return;
        if (m.dead || m.hide || p.hs.indexOf(m) >= 0 || !evTouch(m, p.x, p.y, p.v.hw)) return;
        p.hs.push(m);
        if (p.cnt) {
          /* 붙어 있는 적에게 여러 갈래가 한꺼번에 안 맞게 */
          var n = p.cnt.filter(function (q) {
            return q === m;
          }).length;
          if (n >= p.v.mx) return;
          p.cnt.push(m);
        }
        evHit(p, m, p.dm, 4);
      });
    },
    d: function (p, q) {
      evImg(p.sm ? "war_wave2" : "war_wave", p.x, p.y, p.sm ? 62 : 84, Math.min(1, 3 * (1 - q)), 0.5, p.a);
    },
  },
  aura: {
    s: function (p) {
      if (!p.rm && !(P.bz > 0)) p.t = 0;
    },
    d: function (p) {
      var w = evWho(p),
        n = performance.now();
      evImg(
        "war_aura",
        w.x,
        w.y + 16,
        78 + 3 * Math.sin(n / 110),
        Math.min(1, p.t) * (0.62 + 0.14 * Math.sin(n / 90)),
        1,
      );
    },
  },
  sword: {
    s: function (p) {
      if (p.t > 0) return;
      var E = EV.war.r;
      evFoes(p.x, p.y, E.r, 0, p.rm).forEach(function (m) {
        if (!MT[m.type].boss) m.air = J3_WAR.air;
        evHit(p, m, E.dm, 0);
        if (!p.rm) mobStatus(m, "n", E.stun);
      });
      evShake(p, 14);
      evRing(p.x, p.y, E.r, "255,90,70", 0.5);
      evPut({ k: "stuck", sk: 3, rm: p.rm, o: p.o, j: "war", x: p.x, y: p.y, t: E.t, cd: E.gap });
      evPut({ k: "pic", im: "war_spark", w: 260, x: p.x, y: p.y - 20, t: 0.5, j: "war", rm: p.rm });
    },
    l: function (p, q) {
      g.save();
      g.globalAlpha = 0.15 + 0.3 * q;
      g.fillStyle = "#2a0808";
      g.beginPath();
      g.ellipse(p.x, p.y, EV.war.r.r * (0.3 + 0.5 * q), EV.war.r.r * 0.6 * (0.3 + 0.5 * q), 0, 0, 6.283);
      g.fill();
      g.restore();
    },
    d: function (p, q) {
      evImg("war_sword", p.x, p.y + 14 - (1 - q * q) * 420, 112, Math.min(1, q * 3), 1);
    },
  },
  stuck: {
    s: function (p, dt) {
      var E = EV.war.r;
      p.cd -= dt;
      if (p.cd > 0) return;
      p.cd += E.gap;
      evFoes(p.x, p.y, E.tr, 0, p.rm).forEach(function (m) {
        evHit(p, m, E.td, 0);
      });
    },
    l: function (p, q) {
      var al = Math.min(1, p.t * 1.5);
      evImg("war_crack", p.x, p.y + 4, 2 * EV.war.r.r * Math.min(1, 0.7 + q * 8), al * 0.95);
      evSpin("war_spin", p.x, p.y, 2 * EV.war.r.tr, al * 0.9, performance.now() / 130);
    },
    d: function (p) {
      evImg("war_stuck", p.x, p.y + 26, 136, Math.min(1, p.t * 1.5), 1);
    },
  },

  /* ----- 신궁 ----- */
  seek: {
    s: function (p, dt) {
      var E = EV.arc.q;
      if (p.w0 > 0) {
        p.w0 -= dt;
        return;
      }
      if (!p.m || p.m.dead || p.m.hide || p.hs.indexOf(p.m) >= 0)
        p.m = evNear(p.x, p.y, 260, p.rm, 1).filter(function (m) {
          return p.hs.indexOf(m) < 0;
        })[0];
      if (p.m) {
        /* 처음엔 부채처럼 퍼졌다가 휘어서 따라감 */
        var d = Math.atan2(evMid(p.m) - p.y, p.m.x - p.x) - p.a,
          tr = (p.T - p.t < 0.18 ? 3 : 14) * dt;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        p.a += Math.max(-tr, Math.min(tr, d));
      } else if (p.T - p.t > 0.9) p.t = 0;
      p.x += Math.cos(p.a) * E.sp * dt;
      p.y += Math.sin(p.a) * E.sp * dt;
      if (!p.m || !evTouch(p.m, p.x, p.y, 10)) return;
      p.hs.push(p.m);
      evHit(p, p.m, E.dm, 4);
      if (!p.rm) mobStatus(p.m, "s", E.sl);
      if (p.hs.length >= E.pn) p.t = 0;
      p.m = null;
    },
    d: function (p) {
      if (!(p.w0 > 0)) evImg("arc_seek", p.x, p.y, 54, Math.min(1, p.t * 5), 0.5, p.a);
    },
  },
  sun: {
    s: function (p, dt) {
      var E = EV.arc.e;
      p.x += Math.cos(p.a) * E.sp * dt;
      p.y += Math.sin(p.a) * E.sp * dt;
      if (blocked(p.x, p.y + 10, 1)) p.t = 0;
      mobs.forEach(function (m) {
        if (m.dead || m.hide || p.hs.indexOf(m) >= 0 || !evTouch(m, p.x, p.y, E.hw)) return;
        if (p.rm && m.pvp) return;
        p.hs.push(m);
        evHit(p, m, E.dm, 10);
        evMark(p, m);
        if (!p.boom) evSun(p, m.x, evMid(m) + 8);
      });
      if (p.t <= 0 && !p.boom) evSun(p, p.x, p.y + 10);
    },
    d: function (p) {
      evImg("arc_sun", p.x, p.y, 128, Math.min(1, p.t * 6), 0.5, p.a);
    },
  },
  rain: {
    s: function (p, dt) {
      var E = EV.arc.r,
        w = evWho(p);
      p.cd -= dt;
      if (p.cd > 0) return;
      p.cd += E.gap;
      evFoes(w.x, w.y, E.r, 0, p.rm)
        .sort(function (a, b) {
          return aimDist(a, w.x, w.y) - aimDist(b, w.x, w.y);
        })
        .slice(0, E.n)
        .forEach(function (m) {
          evPut({ k: "fall", sk: 3, rm: p.rm, j: "arc", m: m, x: m.x, y: m.y, t: 0.26 });
        });
      /* 빈 땅에도 몇 발 (그림만) */
      for (var i = 0; i < 4; i++) {
        var r = Math.sqrt(Math.random()) * E.r,
          a = Math.random() * 6.283;
        evPut({
          k: "fall",
          rm: 1,
          j: "arc",
          x: w.x + Math.cos(a) * r,
          y: w.y + Math.sin(a) * r * 0.6,
          t: 0.2 + i * 0.09,
        });
      }
    },
    l: function (p) {
      var w = evWho(p),
        al = Math.min(1, p.t, (p.T - p.t) * 3);
      evImg("arc_circle", w.x, w.y + 6, 250, al * (0.5 + 0.08 * Math.sin(performance.now() / 200)));
    },
    d: function (p) {
      var w = evWho(p);
      evSpin("arc_wind", w.x, w.y + 6, 84, Math.min(1, p.t) * 0.7, performance.now() / 170);
    },
  },
  fall: {
    s: function (p) {
      if (p.m && !p.m.dead) {
        p.x = p.m.x;
        p.y = p.m.y;
      }
      if (p.t > 0) return;
      if (p.m) evHit(p, p.m, EV.arc.r.dm, 0);
      evPut({ k: "pic", im: "arc_stick", w: 54, x: p.x, y: p.y + 10, ay: 1, t: 0.35, rm: p.rm, j: "arc" });
    },
    d: function (p, q) {
      evImg("arc_fall", p.x, p.y + 8 - (1 - q) * 190, 34, 0.4 + q, 1);
    },
  },

  /* ----- 대마법사 ----- */
  bird: {
    s: function (p, dt) {
      var E = EV.mag.q;
      p.x += Math.cos(p.a) * E.sp * dt;
      p.y += Math.sin(p.a) * E.sp * dt;
      var l = p.pt[p.pt.length - 1];
      if (!l || Math.hypot(l[0] - p.x, l[1] - p.y - 10) > 44) p.pt.push([p.x, p.y + 10]);
      if (!p.rm)
        mobs.forEach(function (m) {
          if (m.dead || m.hide || p.hs.indexOf(m) >= 0 || !evTouch(m, p.x, p.y, E.hw)) return;
          p.hs.push(m);
          evHit(p, m, E.dm, 0);
        });
      if (p.t > 0) return;
      evFoes(p.x, p.y + 10, E.r, 1, p.rm).forEach(function (m) {
        evHit(p, m, E.bd, 8);
      });
      evShake(p, 7);
      evRing(p.x, p.y + 10, E.r, "255,150,60", 0.4);
      evPut({ k: "pic", im: "mag_boom", w: 220, x: p.x, y: p.y - 14, t: 0.5, rm: p.rm, j: "mag" });
      evPut({
        k: "trail",
        sk: 1,
        rm: p.rm,
        j: "mag",
        pt: p.pt.slice(0, 10),
        x: p.x,
        y: p.y,
        t: E.ft,
        cd: E.fg,
      });
    },
    d: function (p, q) {
      var im = Math.floor(performance.now() / 110) % 2 ? "mag_bird" : "mag_bird2",
        l = Math.cos(p.a) < 0;
      evImg(im, p.x, p.y - 6, 118, Math.min(1, q * 8), 0.5, p.a, l);
    },
  },
  trail: {
    s: function (p, dt) {
      var E = EV.mag.q;
      p.cd -= dt;
      if (p.cd > 0) return;
      p.cd += E.fg;
      if (p.rm) return;
      mobs.slice().forEach(function (m) {
        if (m.dead || m.hide || aimOff(m)) return;
        if (
          p.pt.some(function (c) {
            return evIn(m, c[0], c[1], E.fr);
          })
        )
          evHit(p, m, E.fd, 0);
      });
    },
    l: function (p) {
      var n = performance.now(),
        al = Math.min(1, p.t * 1.5);
      p.pt.forEach(function (c, i) {
        evImg(
          "mag_fire",
          c[0],
          c[1] + 12,
          84 + 5 * Math.sin(n / 90 + i * 2),
          al * (0.8 + 0.2 * Math.sin(n / 70 + i)),
          1,
        );
      });
    },
  },
  zero: {
    l: function (p, q) {
      evImg("mag_ring", p.x, p.y, 2.25 * EV.mag.e.r * Math.min(1, 0.35 + q * 2.2), 2.4 * (1 - q));
    },
  },
  shat: {
    s: function (p) {
      if (p.t > 0) return;
      p.L.forEach(function (m) {
        if (m.dead || m.hide || mobs.indexOf(m) < 0) return;
        evPut({
          k: "pic",
          im: "mag_shard",
          w: Math.max(70, mobBR(m) * 3.4),
          x: m.x,
          y: evMid(m),
          t: 0.45,
          rm: p.rm,
          j: "mag",
        });
        evHit(p, m, EV.mag.e.bd, 0);
      });
      if (p.L.length) evShake(p, 6);
    },
  },
  big: {
    s: function (p) {
      if (p.t > 0) return;
      var E = EV.mag.r;
      evFoes(p.x, p.y, E.r, 0, p.rm).forEach(function (m) {
        evHit(p, m, E.dm, 10);
      });
      evShake(p, 16);
      if (!p.rm) j3Flash = 0.3;
      evRing(p.x, p.y, E.r, "190,110,255", 0.6);
      evPut({ k: "crater", x: p.x, y: p.y, t: 1.3, rm: p.rm, j: "mag" });
    },
    l: function (p, q) {
      g.save();
      g.globalAlpha = 0.15 + 0.35 * q;
      g.fillStyle = "#1c0730";
      g.beginPath();
      g.ellipse(p.x, p.y, EV.mag.r.r * (0.3 + 0.6 * q), EV.mag.r.r * 0.6 * (0.3 + 0.6 * q), 0, 0, 6.283);
      g.fill();
      g.restore();
    },
    d: function (p, q) {
      var h = (1 - q) * 460;
      evImg("mag_meteor", p.x + h * 0.75 + 60, p.y - h - 46, 260, Math.min(1, q * 4));
    },
  },
  crater: {
    l: function (p, q) {
      evImg("mag_impact", p.x, p.y, 2.2 * EV.mag.r.r * Math.min(1, 0.6 + q * 3), 1.7 * (1 - q));
    },
  },
  met: {
    s: function (p) {
      if (p.t > 0) return;
      var E = EV.mag.r;
      evFoes(p.x, p.y, E.sr, 0, p.rm).forEach(function (m) {
        evHit(p, m, E.sd, 0);
      });
      evShake(p, 3);
      evPut({ k: "pic", im: "mag_boom", w: 1.7 * E.sr, x: p.x, y: p.y - 18, t: 0.4, rm: p.rm, j: "mag" });
    },
    d: function (p) {
      if (p.t > 0.4) return;
      var h = p.t * 700;
      evImg("mag_meteor", p.x + h * 0.75 + 16, p.y - h - 14, 88, 1);
    },
  },

  /* ----- 대신관 ----- */
  song: {
    l: function (p, q) {
      evImg("hea_circle", p.x, p.y + 8, 2 * HEALR * Math.min(1, 0.6 + q * 1.5), 1.6 * (1 - q));
    },
    d: function (p, q) {
      evImg("hea_angel", p.x, p.y + 8 - q * 40, 92, 1.6 * (1 - q), 1);
      evImg("hea_feather", p.x, p.y - 20 + q * 34, 190, 1.4 * (1 - q));
    },
  },
  spear: {
    s: function (p) {
      if (p.m && !p.m.dead && p.t > 0.2) {
        p.x = p.m.x;
        p.y = p.m.y;
      }
      if (p.t > 0) return;
      var E = EV.hea.e;
      evFoes(p.x, p.y, E.r, 1, p.rm).forEach(function (m) {
        evHit(p, m, E.dm, 6);
        if (!p.rm) mobStatus(m, "b", E.bl);
      });
      evShake(p, 3);
      evRing(p.x, p.y, E.r, "255,235,140", 0.35);
      evPut({ k: "pic", im: "hea_hit", w: 150, x: p.x, y: p.y + 14, ay: 1, t: 0.4, rm: p.rm, j: "hea" });
      if (p.last)
        evPut({ k: "pic", im: "hea_pillar", w: 120, x: p.x, y: p.y + 16, ay: 1, t: 0.7, rm: p.rm, j: "hea" });
    },
    l: function (p) {
      if (p.t < 0.3) evImg("hea_circle", p.x, p.y, 2 * EV.hea.e.r, 0.7);
    },
    d: function (p) {
      if (p.t < 0.3) evImg("hea_spear", p.x, p.y + 12 - (p.t / 0.3) * 300, 76, 1.2 - p.t * 2, 1);
    },
  },
  wing: {
    l: function (p, q) {
      evImg("hea_circle", p.x, p.y + 8, 2 * EV.hea.r.r * Math.min(1, 0.5 + q * 1.6), 1.5 * (1 - q));
    },
    d: function (p, q) {
      evImg("hea_pillar", p.x, p.y + 20, 150, 1.8 * (1 - q), 1);
      evImg("hea_wings", p.x, p.y - 34, 110 + q * 110, 1.8 * (1 - q));
      evImg("hea_feather", p.x, p.y - 40 + q * 60, 260, 1.4 * (1 - q));
    },
  },

  /* ----- 암살왕 ----- */
  /* ph 0 날아감 · 1 떠서 돎 · 2 적을 찾아 돌아옴 */
  knife: {
    s: function (p, dt) {
      var E = EV.ass.q,
        w = evWho(p),
        me = p;
      p.c += dt;
      function cut(mul, one) {
        if (p.rm) return;
        mobs.forEach(function (m) {
          if (m.dead || m.hide || p.hs.indexOf(m) >= 0 || (one && p.hs.length) || !evTouch(m, p.x, p.y, 10))
            return;
          p.hs.push(m);
          evHit(p, m, mul, 3);
        });
      }
      if (p.ph === 0) {
        p.x += Math.cos(p.a) * E.sp * dt;
        p.y += Math.sin(p.a) * E.sp * 0.8 * dt;
        cut(E.dm);
        if (p.c >= E.out) p.ph = 1;
      } else if (p.ph === 1) {
        if (p.c < E.hang + p.i * 0.015) return;
        p.ph = 2;
        p.hs = [];
        var L = evNear(w.x, w.y, 340, p.rm, 0);
        p.m = L.length ? L[p.i % L.length] : null;
      } else {
        var m = p.hs.length || !p.m || p.m.dead || p.m.hide ? null : p.m,
          tx = m ? m.x : w.x,
          ty = m ? evMid(m) : w.y - 8;
        p.a = Math.atan2(ty - p.y, tx - p.x);
        var d = Math.hypot(tx - p.x, ty - p.y),
          s = Math.min(d, E.back * dt);
        p.x += Math.cos(p.a) * s;
        p.y += Math.sin(p.a) * s;
        cut(E.bd, 1);
        if (!m && d < 16) me.t = 0;
      }
    },
    d: function (p) {
      var a = p.ph === 1 ? p.a + (p.c - EV.ass.q.out) * 14 : p.a;
      evImg("ass_knife", p.x, p.y, 58, 1, 0.5, a);
    },
  },
  clone: {
    s: function (p, dt) {
      var E = EV.ass.e,
        w = evWho(p),
        L = evNear(w.x, w.y, 280, p.rm, 1).filter(function (q) {
          return p.rm ? !q.pvp : true;
        }),
        m = p.m && !p.m.dead && L.indexOf(p.m) >= 0 ? p.m : L[L.length > 1 ? p.i : 0],
        side = p.i ? 1 : -1;
      p.m = m;
      p.cd -= dt;
      p.sw -= dt;
      var tx = m ? m.x + side * (mobBR(m) + 16) : w.x + side * 30,
        ty = m ? m.y : w.y + 4,
        d = Math.hypot(tx - p.x, ty - p.y),
        s = Math.min(d, (m ? 460 : 260) * dt);
      if (Math.hypot(w.x - p.x, w.y - p.y) > 600) {
        p.x = w.x;
        p.y = w.y;
      } else if (d > 2) {
        p.x += ((tx - p.x) / d) * s;
        p.y += ((ty - p.y) / d) * s;
      }
      p.f = m ? -side : Math.abs(tx - p.x) > 3 ? (tx < p.x ? -1 : 1) : p.f;
      if (!m || p.cd > 0 || d > 40) return;
      p.cd = E.cg;
      p.sw = 0.22;
      evPut({
        k: "pic",
        im: "ass_cut",
        w: 100,
        x: m.x,
        y: evMid(m),
        r: p.f * -0.2,
        t: 0.22,
        rm: p.rm,
        j: "ass",
      });
      if (p.rm) return;
      evHit(p, m, E.cd * (m.pvp ? E.pv : 1), 0);
      mobs.slice().forEach(function (q) {
        if (
          q !== m &&
          !q.dead &&
          !q.hide &&
          !q.pvp &&
          !aimOff(q) &&
          Math.hypot(q.x - m.x, q.y - m.y) < E.sr + mobBR(q) * 0.5
        )
          evHit(p, q, E.cs, 0);
      });
    },
    d: function (p) {
      var sw = p.sw > 0;
      evSide(sw ? "ass_slash" : "ass_run", p.x, p.y + 13, sw ? 78 : 66, Math.min(1, p.t * 2) * 0.9, p.f < 0);
    },
  },
  night: {
    s: function (p) {
      if (p.rm) return;
      if (P.hid3 > 0 && p.t > 0) return;
      p.t = 0;
      /* 끝: 쌓인 표식이 한꺼번에 터짐 */
      var n = 0;
      mobs.slice().forEach(function (m) {
        var v = m.evN;
        m.evN = 0;
        if (!v || m.dead || m.hide || aimOff(m) || aimDist(m, P.x, P.y) > 900) return;
        n++;
        evPut({
          k: "pic",
          im: "ass_burst",
          w: Math.max(120, mobBR(m) * 4),
          x: m.x,
          y: evMid(m),
          t: 0.45,
          j: "ass",
        });
        evHit(p, m, EV.ass.r.bd, 0);
        if (!m.dead) hitMob(m, Math.round(v), 0);
      });
      if (n) shk = Math.max(shk, 9);
    },
    l: function (p) {
      var w = evWho(p),
        al = Math.min(1, p.t, (p.T - p.t) * 3);
      evImg("ass_veil", w.x, w.y + 6, 2.1 * EV.ass.r.r, al * 0.5);
    },
    d: function (p) {
      if (p.rm) return;
      mobs.forEach(function (m) {
        if (m.evN > 0 && !m.dead && !m.hide)
          evImg("ass_mark", m.x, evMid(m) - Math.min(60, mobBR(m)) - 6, 44, 0.9, 1);
      });
    },
  },

  /* ----- 사령왕 ----- */
  /* 활 해골의 화살 */
  bolt: {
    s: function (p, dt) {
      var m = p.m;
      if (!m || m.dead || m.hide) {
        p.t = 0;
        return;
      }
      var ty = evMid(m),
        d = Math.hypot(m.x - p.x, ty - p.y);
      p.a = Math.atan2(ty - p.y, m.x - p.x);
      if (d < 14 + mobBR(m) * 0.6 || (BHB[m.type] && bHit(m, p.x, p.y, 4))) {
        necSlash(m, p.dm); /* 검 해골처럼 곁의 적도 (다중 공격) */
        p.t = 0;
        return;
      }
      p.x += Math.cos(p.a) * 520 * dt;
      p.y += Math.sin(p.a) * 520 * dt;
    },
    d: function (p) {
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.a);
      g.fillStyle = "rgba(95,240,208,.45)";
      g.fillRect(-16, -2, 18, 4);
      g.fillStyle = "#d8fff4";
      g.fillRect(-8, -1, 12, 2);
      g.restore();
    },
  },
  drake: {
    s: function (p, dt) {
      var E = EV.nec.r,
        w = evWho(p),
        L,
        m;
      if (p.rm) m = evNear(w.x, w.y, 300, 1, 0)[0];
      else {
        /* 해골처럼 내가 때린 적만 */
        L = necMarks.filter(necCan);
        m = necTgt && necCan(necTgt) ? necTgt : L[0];
      }
      var sd = m ? (p.x < m.x ? -1 : 1) : 0,
        tx = m ? m.x + sd * (110 + mobBR(m)) : w.x - 60,
        ty = m ? m.y - 6 : w.y - 20,
        d = Math.hypot(tx - p.x, ty - p.y),
        s = Math.min(d, (240 + d) * dt);
      if (d > 2 && p.br <= 0) {
        p.x += ((tx - p.x) / d) * s;
        p.y += ((ty - p.y) / d) * s;
      }
      if (m) p.f = m.x < p.x ? -1 : 1;
      else if (d > 6) p.f = tx < p.x ? -1 : 1;
      p.cd -= dt;
      p.br -= dt;
      if (!m || m.hide || p.cd > 0 || aimDist(m, p.x, p.y) > E.len - 30) return;
      p.cd = E.gap / (!p.rm && P.ne2 > 0 ? NEC_E.as : 1);
      p.br = 0.45;
      var x0 = p.x + p.f * 62,
        y0 = p.y - 36,
        a = Math.atan2(evMid(m) - y0, m.x - x0),
        em = !p.rm && P.ne2 > 0 ? NEC_E.dm : 1;
      evPut({ k: "flame", x: x0, y: y0, a: a, t: 0.45, rm: p.rm, j: "nec" });
      evPut({ k: "sea", sk: 3, x: m.x, y: m.y, t: E.st, cd: E.sg, rm: p.rm, j: "nec" });
      if (p.rm) return;
      mobs.slice().forEach(function (q) {
        if (q.dead || q.hide || q.pvp || aimOff(q)) return;
        for (var i = 20; i <= E.len; i += 30)
          if (q === m || evTouch(q, x0 + Math.cos(a) * i, y0 + Math.sin(a) * i, E.hw)) {
            evHit(p, q, E.dm * em, 0);
            break;
          }
      });
    },
    d: function (p) {
      var n = performance.now(),
        fl = Math.floor(n / 230) % 2,
        al = Math.min(1, p.t, (p.T - p.t) * 2);
      g.save();
      g.globalAlpha = 0.25 * al;
      g.fillStyle = "#000";
      g.beginPath();
      g.ellipse(p.x, p.y + 12, 52, 15, 0, 0, 6.283);
      g.fill();
      g.restore();
      evSide(
        fl ? "nec_drake" : "nec_drake2",
        p.x,
        p.y - 8 + Math.sin(n / 200) * 5,
        fl ? 178 : 190,
        al,
        p.f < 0,
      );
    },
  },
  flame: {
    d: function (p, q) {
      var L = EV.nec.r.len * Math.min(1, 0.4 + q * 2);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.a);
      if (Math.cos(p.a) < 0) g.scale(1, -1);
      evImg("nec_flame", L / 2, 0, L, 2 * (1 - q));
      g.restore();
    },
  },
  sea: {
    s: function (p, dt) {
      var E = EV.nec.r;
      p.cd -= dt;
      if (p.cd > 0) return;
      p.cd += E.sg;
      evFoes(p.x, p.y, E.sr, 0, p.rm).forEach(function (m) {
        evHit(p, m, E.sd, 0);
      });
    },
    l: function (p) {
      evImg("nec_sea", p.x, p.y + 26, 2 * EV.nec.r.sr, Math.min(1, p.t * 2, (p.T - p.t) * 5) * 0.85, 1);
    },
  },
};
/* 태양 화살 폭발 · 표식 */
function evSun(p, x, y) {
  var E = EV.arc.e;
  p.boom = 1;
  evFoes(x, y, E.r, 1, p.rm).forEach(function (m) {
    evHit(p, m, E.bd, 6);
    evMark(p, m);
  });
  evShake(p, 6);
  evRing(x, y, E.r, "255,220,110", 0.4);
  evPut({ k: "pic", im: "arc_burst", w: 2.1 * E.r, x: x, y: y - 10, t: 0.5, rm: p.rm, j: "arc" });
}
function evMark(p, m) {
  if (!p.rm && !m.dead && !m.pvp) m.evMk = performance.now() + EV.arc.e.mt * 1000;
}
/* 피의 계약: 계약한 해골이 사라질 때 (necro.js necAlive · necSummon) */
function evBone(s) {
  s.bl = 0;
  evPut({ k: "pic", im: "nec_bone", w: 150, x: s.x, y: s.y - 14, t: 0.5, j: "nec" });
  if (P.safe) return;
  var o = RN_K;
  RN_K = 2;
  try {
    evFoes(s.x, s.y, EV.nec.e.r, 0, 0).forEach(function (m) {
      evHit({}, m, EV.nec.e.dm, 0);
    });
  } finally {
    RN_K = o;
  }
}
/* 사령 군단: 방패 해골이 살아 있나 */
function evGuard() {
  return (
    P.ev &&
    P.job === "nec" &&
    !duelOn() &&
    necS.some(function (s) {
      return s.tp === 2;
    })
  );
}
/* 활 해골이 쏨 */
function evBow(s, m, emp) {
  evPut({
    k: "bolt",
    sk: 1,
    x: s.x + s.face * 12,
    y: s.y - 12,
    m: m,
    t: 1.2,
    dm: EV.nec.q.bd * (emp ? NEC_E.dm : 1),
    j: "nec",
  });
}
/* 활 · 방패 해골 몸 (검 해골은 necro.js 그림 그대로) */
function evSkel(x, y, atk, left, emp, mv, al, tp) {
  var n = performance.now(),
    sc = emp ? NEC_E.sc : 1,
    bob = mv ? Math.abs(Math.sin(n / 90 + x)) * 2.5 : Math.sin(n / 300 + x) * 0.8,
    k = atk ? (left ? -4 : 4) : 0;
  footSha(x, y + 11, 12 * sc);
  var im = evIm(tp === 1 ? "ev_nec_bow" : "ev_nec_shield");
  if (im) sunAdd(im, x, y + 12, bob, left, ((tp === 1 ? 46 : 40) * sc) / im.width);
  evSide(
    tp === 1 ? "nec_bow" : "nec_shield",
    x + (tp === 1 ? -k : k),
    y + 13 - bob,
    (tp === 1 ? 46 : 40) * sc,
    al,
    left,
  );
}
/* 그림자 분신의 베기 그림 (job2.js ascHit) */
function evAscFx(A, m, y) {
  evPut({
    k: "pic",
    im: A.n % 3 ? "ass_cut" : "ass_cross",
    w: A.n % 3 ? 118 : 134,
    x: m.x,
    y: y,
    r: A.n % 2 ? 0 : 1.2,
    t: 0.26,
    rm: A.rm,
    j: "ass",
  });
}

/* ---------- 매 프레임 ---------- */
function evTick(dt) {
  var h = P.evh;
  if (h) {
    h.t -= dt;
    h.k -= dt;
    if (h.k <= 0 && !P.dead) {
      h.k += 1;
      var n = Math.round(P.max * EV.hea.q.p);
      if (P.hp < P.max)
        fx.push({
          x: P.x,
          y: P.y - 30,
          t: 0.8,
          s: "+" + Math.min(n, Math.round(P.max - P.hp)),
          c: "#ffe9a0",
        });
      P.hp = Math.min(P.max, P.hp + n);
      evPut({ k: "pic", im: "hea_star", w: 40, x: P.x + rnd(-14, 14), y: P.y - 18, t: 0.6, j: "hea", rm: 1 });
    }
    if (h.t <= 0 || P.dead) P.evh = null;
  }
  if (!evp.length) return;
  var L = evp,
    o = RN_K;
  evp = [];
  L.forEach(function (p) {
    p.t -= dt;
    /* 직업을 바꿨거나 쓰러지면 내 것은 그만, 다른 사람 것은 그 사람이 나가면 그만 */
    if (!p.rm && p.j && (p.j !== P.job || P.dead)) return;
    if (p.o && (others[p.o.id] !== p.o || p.o.dead || (p.j && p.o.job && p.o.job !== p.j))) return;
    var f = EVT[p.k].s;
    if (f) {
      RN_K = p.rm ? 0 : p.sk || 0;
      try {
        f(p, dt);
      } finally {
        RN_K = o;
      }
    }
    if (p.t > 0) evp.push(p);
  });
  mobs = mobs.filter(function (m) {
    return !m.dead;
  });
}
function evDraw(w) {
  evp.forEach(function (p) {
    var f = EVT[p.k][w],
      c = p.o || p;
    if (!f || Math.abs((c.dx || p.x) - CCX) > 900 || Math.abs((c.dy || p.y) - CCY) > 800) return;
    f(p, Math.max(0, Math.min(1, 1 - p.t / p.T)));
  });
}
/* 축복(부활의 날개)을 받은 사람 등 뒤 · 표식 · 기도 중인 고리 */
function evDrawTop() {
  var now = performance.now();
  mobs.forEach(function (m) {
    if (m.evMk > now && !m.dead && !m.hide)
      evImg("arc_mark", m.x, evMid(m) - Math.min(60, mobBR(m)) - 4, 40, 0.75 + 0.2 * Math.sin(now / 120), 1);
  });
  if (P.evh && !P.dead) evImg("hea_halo", P.x, P.y - 40, 44, 0.8);
}

/* ---------- 끼우기 ---------- */
(function () {
  var s1 = skill,
    s2 = skill2,
    s3 = skill3,
    at = attack,
    hm = hitMob,
    md = mobDie,
    dr = grdDr,
    am = atkMul,
    up = update,
    ex = drawExtras,
    sf = drawSfx,
    np = netFxPlay,
    na = necAny,
    bt = j2BuffTxt,
    jh = j2JobHtml,
    ss = snapSave,
    as = applySave,
    jp = jobPick;
  skill = function () {
    return evOn() ? evSkill(1) : s1();
  };
  skill2 = function () {
    return evOn() && P.j2 ? evSkill(2) : s2();
  };
  skill3 = function () {
    return evOn() && P.j3 ? evSkill(3) : s3();
  };
  /* 무아지경: 기본 공격마다 검기 */
  attack = function () {
    var c0 = P.cd;
    at();
    if (!(P.cd > c0) || P.job !== "war" || !P.ev || !(P.bz > 0) || P.safe) return;
    var a = Math.atan2(P.face.y, P.face.x);
    evCast("war", 0, P.x, P.y, a, false, null);
    netFx(["V", P.x, P.y, a, 0]);
  };
  hitMob = function (m, dmg, kb) {
    if (m.evMk > performance.now()) dmg = Math.round(dmg * EV.arc.e.mk);
    /* 암살의 밤: 때린 피해의 일부가 표식에 쌓임 */
    if (P.hid3 > 0 && P.ev && P.job === "ass" && !m.pvp && !m.dead && !hitMob.dot)
      m.evN = (m.evN || 0) + dmg * EV.ass.r.sv;
    return hm(m, dmg, kb);
  };
  mobDie = function (m) {
    if (m.type === "ldr" && m.dmgBy && m.dmgBy[MY_ID] > 0 && !P.ldk) P.ldk = 1; /* 진화 조건 */
    return md.apply(this, arguments);
  };
  grdDr = function () {
    return dr() * (evGuard() ? EV.nec.q.dr : 1);
  };
  /* 군주: 새 스킬 그림이 올 때까지 모든 피해가 더 셈 */
  atkMul = function () {
    return am() * (P.ev && P.job === "grd" ? EV_GRD : 1);
  };
  necAny = function () {
    return (
      na() ||
      evp.some(function (p) {
        return p.k === "drake" && !p.rm;
      })
    );
  };
  update = function (dt) {
    up(dt);
    evTick(Math.min(dt, 0.1));
  };
  drawExtras = function () {
    ex.apply(this, arguments);
    evDraw("l");
  };
  drawSfx = function () {
    evDraw("d");
    evDrawTop();
    sf.apply(this, arguments);
  };
  netFxPlay = function (f, e) {
    if (e[1] !== "V") return np(f, e);
    var o = others[f],
      v = e[5] | 0,
      x = +e[2] || 0,
      y = +e[3] || 0,
      j = J3_JOBS[v >> 2];
    if (!EV[j] || Math.abs(x - CCX) > 800 || Math.abs(y - CCY) > 620 || evp.length > 300) return;
    evCast(j, v & 3, x, y, (+e[4] || 0) / 100, true, o || null);
  };
  j2BuffTxt = function () {
    var t = bt();
    if (P.evh) t += "🎵 천사의 노래 " + Math.ceil(P.evh.t) + "초  ";
    evp.forEach(function (p) {
      if (p.rm) return;
      if (p.k === "rain") t += "🌠 별의 비 " + Math.ceil(p.t) + "초  ";
      if (p.k === "drake") t += "🐉 해골 용 " + Math.ceil(p.t) + "초  ";
      if (p.k === "clone" && !p.i) t += "👥 분신 " + Math.ceil(p.t) + "초  ";
    });
    return P.ev && P.job === "war" ? t.replace("광분화", "무아지경") : t;
  };
  /* 전직 교관 창: 진화 칸 (직업 바꾸기 위) */
  j2JobHtml = function () {
    var h = jh(),
      b = evHtml();
    return h.indexOf('<div class="j2box jcbox">') < 0
      ? h + b
      : h.replace('<div class="j2box jcbox">', b + '<div class="j2box jcbox">');
  };
  snapSave = function () {
    var s = ss();
    if (!P.ev && !P.ldk) return s;
    var o = JSON.parse(s);
    if (P.ev) o.ev = 1;
    if (P.ldk) o.ldk = 1;
    return JSON.stringify(o);
  };
  applySave = function (sv) {
    as(sv);
    evp = [];
    P.evh = null;
    P.ev = sv && sv.ev ? 1 : 0;
    P.ldk = (sv && sv.ldk) || evOldKill() ? 1 : 0;
  };
  jobPick = function (k) {
    evp = [];
    return jp(k);
  };
})();
/* 이 업데이트 전에 드래곤을 잡은 사람: 드래곤 장비 · 재료를 가지고 있으면 잡은 것으로 */
function evOldKill() {
  var L = Object.keys(P.inv || {}).concat(P.eqW || "", Object.keys(P.enh || {}), Object.keys(P.smp || {}));
  Object.keys(P.eq || {}).forEach(function (s) {
    L.push(P.eq[s] || "");
  });
  return L.some(function (id) {
    return /^dr_/.test(id) || (ITEMS[id] && ITEMS[id].cls === "nec" && /ldr$/.test(id));
  });
}

/* ---------- 진화하기 ---------- */
var EV_COST = 1000000; /* 유저 2026.12.24 "직업 전직할 때 골드 필요하게" (2차 10만 · 궁극기 50만 다음) */
/* 모자란 조건 [글, 됐나] */
function evWhy() {
  return [
    ["Lv." + EV_LV + " (지금 Lv." + P.lv + ")", P.lv >= EV_LV],
    ["2차 전직 스킬과 궁극기 배우기", !!(P.j2 && P.j3)],
    ["용암 드래곤 한 번 쓰러뜨리기", !!P.ldk],
    [EV_COST.toLocaleString() + "G (지금 " + P.gold.toLocaleString() + "G)", P.gold >= EV_COST],
  ];
}
function evHtml() {
  if (!P.job) return "";
  var j = P.job,
    h =
      '<div class="j2box evbox"><img src="' +
      SPR["ch_" + j + "e_front"] +
      '" alt=""><div><b>직업 진화: ' +
      JOBS[j].n +
      " → " +
      EV_N[j] +
      "</b><small>";
  if (P.ev)
    return (
      h + '</small><small class="j2ok">✔ 진화했어요</small>' + (EV_SK[j] ? "" : evGrdTxt()) + "</div></div>"
    );
  h +=
    "겉모습이 바뀌고 " +
    (EV_SK[j] ? "스킬 세 개가 모두 새 스킬로 바뀌어요</small>" : "더 강해져요</small>" + evGrdTxt());
  if (EV_SK[j])
    EV_SK[j].forEach(function (s, i) {
      h +=
        '<small class="evs"><img src="' + SPR["ev_" + j + "_ic_" + "qer"[i]] + '" alt=""><span><b>' +
        kbL("sk" + (i + 1)) + " " + s[0] + ":</b> " + s[1] + "</span></small>";
    }); // prettier-ignore
  var W = evWhy(),
    ok = true;
  W.forEach(function (w) {
    ok = ok && w[1];
    h += '<small class="' + (w[1] ? "j2ok" : "j2no") + '">' + (w[1] ? "✔ " : "✘ ") + w[0] + "</small>";
  });
  return (
    h +
    '<button class="j2learn" data-ev="1"' +
    (ok ? "" : " disabled") +
    ">" +
    EV_N[j] +
    dfRo(EV_N[j]) +
    " 진화하기</button></div></div>"
  );
}
function evGrdTxt() {
  return (
    "<small>군주의 새 스킬은 준비 중이라, 그때까지는 지금 스킬 그대로 모든 피해가 ×" + EV_GRD + "예요</small>"
  );
}
function evDo() {
  P.ev = 1;
  P.sk = P.sk2 = P.sk3 = 0;
  evLoad(P.job);
  j3Flash = 0.8;
  shk = Math.max(shk, 10);
  ["255,226,122", "255,255,255", "255,200,90"].forEach(function (c, i) {
    evRing(P.x, P.y + 8, 80 + i * 60, c, 0.7 + i * 0.25);
  });
  pfx("lvup", P.x, P.y, { sc: 1.8 });
  fx.push({
    x: P.x,
    y: P.y - 56,
    t: 3,
    s: "✦ " + EV_N[P.job] + dfRo(EV_N[P.job]) + " 진화! ✦",
    c: "#ffe066",
    big: 1,
  });
  $("job").style.display = "none"; /* 바뀐 모습이 바로 보이게 */
  saveNow(true);
}
$("jbody").addEventListener("click", function (e) {
  var b = e.target.closest("[data-ev]");
  if (!b || b.disabled || P.ev || !P.job) return;
  askYes(
    EV_COST.toLocaleString() +
      "G를 내고 " +
      EV_N[P.job] +
      dfRo(EV_N[P.job]) +
      " 진화할까요? " +
      (EV_SK[P.job] ? "스킬이 모두 새 스킬로 바뀌고, " : "") +
      "되돌릴 수 없어요.",
    "진화하기",
  ).then(function (ok) {
    if (
      ok &&
      !P.ev &&
      evWhy().every(function (w) {
        return w[1];
      })
    ) {
      P.gold -= EV_COST;
      evDo();
    }
  });
});
