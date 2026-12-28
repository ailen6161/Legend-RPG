"use strict";
/* 물약: 종류별(체력/공격력/공속/마나/이동 속도)로 소·중·대 중 하나만 장착 → 1~5번 칸 */
var POT_HEA_MUL = 0.5; /* 힐러는 체력 물약 회복량 절반 (유저 2026.12.21) */
var potCD = { hp: 0, at: 0, sp: 0, mp: 0, mv: 0 },
  PCD = { hp: 10000, at: 800, sp: 800, mp: 10000, mv: 800 },
  PK = ["hp", "at", "sp", "mp", "mv"],
  PKN = { hp: "체력 물약", at: "공격력 물약", sp: "공격 속도 물약", mp: "마나 물약", mv: "이동 속도 물약" };
function pmsg(t) {
  fx.push({ x: P.x, y: P.y - 30, t: 0.9, s: t, c: "#ccc" });
}
function usePotion(id) {
  var it = ITEMS[id],
    now = performance.now();
  if (!it || !P.inv[id] || P.dead) return false;
  if (duelOn()) {
    pmsg("결투 중에는 물약을 쓸 수 없어요"); /* 유저 2026.12.22 */
    return false;
  }
  if (now < potCD[it.k]) {
    pmsg("다시 마시려면 " + Math.ceil((potCD[it.k] - now) / 1000) + "초");
    return false;
  }
  if (it.k === "hp") {
    if (P.hp >= P.max) {
      pmsg("체력이 가득해요");
      return false;
    }
    var h = Math.round(P.max * it.val * healMul() * (P.job === "hea" ? POT_HEA_MUL : 1));
    P.hp = Math.min(P.max, P.hp + h);
    fx.push({ x: P.x, y: P.y - 30, t: 1, s: "+" + h, c: "#7fe08a" });
  } else if (it.k === "mp") {
    if (!P.job || P.mp >= P.mm) {
      pmsg(P.job ? "마나가 가득해요" : "전직하면 마나를 써요");
      return false;
    }
    var mg = Math.round(P.mm * it.val);
    P.mp = Math.min(P.mm, P.mp + mg);
    fx.push({ x: P.x, y: P.y - 30, t: 1, s: "+" + mg, c: "#6aa8ff" });
  } else {
    if (P.buf[it.k]) {
      pmsg("이미 효과가 있어요");
      return false;
    }
    P.buf[it.k] = { m: 1 + it.val, t: 60 };
    fx.push({
      x: P.x,
      y: P.y - 30,
      t: 1.2,
      s:
        (it.k === "at" ? "공격력" : it.k === "mv" ? "이동 속도" : "공격 속도") +
        " +" +
        Math.round(it.val * 100) +
        "%",
      c: "#ffb347",
    });
  }
  P.inv[id]--;
  if (P.inv[id] <= 0) delete P.inv[id];
  potCD[it.k] = now + PCD[it.k];
  return true;
}
var pqB = [],
  pqEl = $("pq");
(function () {
  var h = "";
  PK.forEach(function (k, i) {
    h +=
      '<button class="k-' +
      k +
      '" data-q="' +
      i +
      '" title="' +
      PKN[k] +
      " [" +
      (i + 1) +
      ']" aria-label="' +
      PKN[k] +
      '"><img src="' +
      SPR["p_" + k + "1"] +
      '" alt=""><small>' +
      (i + 1) +
      '</small><b></b><i class="cdm"></i></button>';
  });
  pqEl.innerHTML = h;
  pqB = [].slice.call(pqEl.children);
})();
pqEl.addEventListener("click", function (e) {
  var b = e.target.closest ? e.target.closest("button") : null;
  if (!b) return;
  quickPotion(+b.getAttribute("data-q"));
  b.blur();
});
function quickPotion(i) {
  var k = PK[i],
    id = P.peq[k];
  if (!k || P.dead) return;
  if (!id) {
    pmsg("가방에서 " + PKN[k] + "을 장착하세요");
    return;
  }
  if (!P.inv[id]) {
    pmsg("물약이 없어요");
    return;
  }
  usePotion(id);
}
function updPQ() {
  var now = performance.now();
  var pc = P.job ? "" : "nosk";
  if (pqEl.className !== pc) pqEl.className = pc;
  pqB.forEach(function (b, i) {
    var k = PK[i],
      id = P.peq[k],
      c = id ? P.inv[id] | 0 : 0,
      key = (id || "") + "|" + c;
    if (b._k !== key) {
      b._k = key;
      b.querySelector("img").src = SPR[id || "p_" + k + "1"];
      b.querySelector("b").textContent = c || "";
      b.title = (id ? ITEMS[id].n : PKN[k] + " (장착 안 됨)") + " [" + (i + 1) + "]";
    }
    b.classList.toggle("e", !c);
    var cd = now < potCD[k] && PCD[k] > 1000;
    b.classList.toggle("cd", cd);
    var tx = cd ? Math.ceil((potCD[k] - now) / 1000) : "";
    var ci = b.querySelector("i");
    if (ci._t !== tx) {
      ci._t = tx;
      ci.textContent = tx;
    }
  });
}
/* 능력치 5가지 (유저 2026.12.22 "1렙이어도 하나 찍을 수 있게 · 1렙당 2개 · 추가 공격력 스탯 · 이속 증가량 좀 더 · 재생력 버프"):
   모두 레벨 × ST_PER 포인트. 포인트가 두 배가 돼서 체력·마나는 한 칸을 절반으로(15 → 8 · 8 → 4), 이동 속도·재생력은 한도 100칸 그대로.
   v = 한 칸에 오르는 양. 공격력은 무기 공격력에 더함(baseDmg) */
var ST_PER = 2,
  STAT = {
    hp: { n: "체력", ic: "hp", cap: 0, v: 8 },
    atk: { n: "공격력", ic: "atk", cap: 0, v: 0.3 },
    mp: { n: "마나", ic: "mp", cap: 0, v: 4 },
    spd: { n: "이동속도", ic: "spd", cap: 100, v: 0.004 },
    reg: { n: "재생력", ic: "reg", cap: 100, v: 0.0003 },
  },
  STATK = ["hp", "atk", "mp", "spd", "reg"];
var UIC = {
  i_atk: "img/weap.png",
  i_hp: "img/i_hp.png",
  i_mp: "img/i_mp.png",
  i_spd: "img/i_spd.png",
  i_reg: "img/i_reg.png",
  reset: "img/reset.png",
};
function statNew() {
  return { hp: 0, atk: 0, mp: 0, spd: 0, reg: 0 };
}
function statMax(lv) {
  return ST_PER * (lv || P.lv);
}
function statUsed() {
  return STATK.reduce(function (a, k) {
    return a + (P.st[k] | 0);
  }, 0);
}
function statAvail() {
  return Math.max(0, statMax() - statUsed());
}
/* 능력치로 오른 공격력 (무기 공격력·레벨 공격력과 같이 더함) */
function stAtk() {
  return STAT.atk.v * (P.st.atk | 0);
}
function recalc() {
  P.max = 50 + STAT.hp.v * P.st.hp + setBon("hp"); /* 세트 효과 체력 (core.js setBon) */
  P.mm = 60 + STAT.mp.v * P.st.mp;
  if (P.hp > P.max) P.hp = P.max;
  if (P.mp > P.mm) P.mp = P.mm;
}
var ASS_SPD = 1.15; /* 암살자 패시브: 이동 속도 +15% */
function spdMul() {
  return (
    (1 + STAT.spd.v * P.st.spd) *
    (P.job === "ass" ? ASS_SPD : 1) *
    (1 + setBon("sp")) *
    (P.buf && P.buf.mv ? P.buf.mv.m : 1) /* 이동 속도 물약 */
  );
}
/* 초당 체력 회복 비율(장신구까지 다 더한 진짜 값)과, 맞은 뒤 몇 초부터 회복되는지 (5초 → 재생력 100칸이면 4초).
   너프 (유저 2026.12.28 "재생력은 그냥 너프해야 하는게 맞는 듯"): 한 칸 0.06% → 0.03%. 예전엔 장신구 회복 효과가 전부 곱해져서
   Lv.320 15% · Lv.1000 38% · Lv.1750 60%/초였음 → 장신구는 기본 회복(2%)에만, 최대 REG_HM배까지.
   결투 중에는 0 (유저 2026.12.27 "결투장에서는 회복 x로"). 스킬 회복은 classes.js HEAL_DUEL */
var REG_BASE = 0.02,
  REG_HM = 2;
function regenRate() {
  if (typeof duelOn === "function" && duelOn()) return 0;
  return REG_BASE * Math.min(REG_HM, healMul()) + STAT.reg.v * P.st.reg;
}
function regenWait() {
  return 5 - 0.01 * P.st.reg;
}
/* 스킬 마나표 (유저 2026.12.22 "레벨 별로 q,e,r 스킬에 드는 마나량을 정하자 / 마나가 많이 필요한 직업·안 필요한 직업에 따라 스탯을 달리하게"):
   한 번 쓰는 마나 = MP_LV(레벨별 기준, 사이는 이어서) × MP_JOB[직업][Q, E, R].
   기준은 그 레벨 사냥터 세트 +5(마나 재생)로 스킬을 쿨마다 60초 동안 다 쓰는 데 필요한 마나 스탯 비율:
   많이(마법사·힐러·네크로) 약 40% · 보통(궁수) 약 20% · 적게(검사·암살자·수호기사) 약 10%. 네크로는 쿨이 길어(10·15·25초) 한 번 값이 큼.
   예전: (20 + 레벨) × 직업 0.6~1, E·R은 ×1.5 → Lv.100~500은 전부 찍어도 모자라고 궁수·암살자가 가장 많이 들었음 */
var MP_LV = [
    [1, 15],
    [10, 20],
    [50, 40],
    [100, 55],
    [200, 90],
    [300, 140],
    [500, 240],
    [750, 420],
    [1000, 640],
    [1250, 960],
    [1500, 1330],
    [1750, 1760],
  ],
  MP_JOB = {
    mag: [1, 1.3, 2.2],
    hea: [0.95, 1.25, 2],
    nec: [1.6, 1.6, 2.6],
    arc: [0.55, 0.75, 1.2],
    grd: [0.3, 0.5, 0.7],
    ass: [0.3, 0.4, 0.6],
    war: [0.25, 0.4, 0.6],
  },
  /* 직업별 마나 쓰는 정도: 전직 창·능력치 창에 보임 [글자, 추천 비율] */
  MP_TIER = {
    mag: ["많이", 40],
    hea: ["많이", 40],
    nec: ["많이", 40],
    arc: ["보통", 20],
    grd: ["적게", 10],
    ass: ["적게", 10],
    war: ["적게", 10],
  };
function jobMpTxt(j) {
  return " · 마나 " + MP_TIER[j][0] + " 씀 (능력치 포인트의 약 " + MP_TIER[j][1] + "%를 마나에 추천)";
}
function mpLv(lv) {
  for (var i = 1; i < MP_LV.length; i++) {
    var a = MP_LV[i - 1],
      b = MP_LV[i];
    if (lv <= b[0]) return a[1] + ((b[1] - a[1]) * (lv - a[0])) / (b[0] - a[0]);
  }
  return MP_LV[MP_LV.length - 1][1];
}
/* k = 0 Q · 1 E · 2 R */
function mpCost(k) {
  return Math.round(mpLv(P.lv) * (MP_JOB[P.job] || MP_JOB.war)[k]);
}
function skCost() {
  return mpCost(0);
}
function mpRegen() {
  return (3 + P.mm * 0.015) * (1 + accSum("mr"));
}
/* 배운 스킬을 쿨마다 60초 동안 쓸 때 마나로 버티는 정도 (0~1) */
function mpKeep() {
  var use =
    mpCost(0) / skCdMax(1) + (P.j2 ? mpCost(1) / skCdMax(2) : 0) + (P.j3 ? mpCost(2) / skCdMax(3) : 0);
  return Math.min(1, (mpRegen() + P.mm / 60) / use);
}
function resetCost() {
  return P.lv * 30;
}
/* 저장 칸: s2 = 지금 능력치. st = 예전 판(4가지 · 레벨-1 포인트)이 읽어도 되게 절반으로 줄인 값
   (서버 저장 검사 save_check도 예전 규칙으로 st를 봄). s2가 없으면 예전 기록 → 두 배로 옮기고 남는 포인트는 돌려줌 */
function statOld() {
  var o = { hp: 0, mp: 0, spd: 0, reg: 0 },
    left = P.lv - 1;
  ["mp", "spd", "reg", "hp"].forEach(function (k) {
    o[k] = Math.max(0, Math.min(left, Math.floor((P.st[k] | 0) / 2)));
    left -= o[k];
  });
  return o;
}
function loadStats(sv) {
  var o = statNew(),
    nw = sv.s2 && typeof sv.s2 === "object" ? sv.s2 : null,
    s2 = nw || sv.st;
  if (s2 && typeof s2 === "object")
    STATK.forEach(function (k) {
      o[k] = Math.max(0, s2[k] | 0) * (nw ? 1 : 2);
      if (STAT[k].cap) o[k] = Math.min(STAT[k].cap, o[k]);
    });
  P.st = o;
  if (statUsed() > statMax()) P.st = statNew();
  loadStats.moved = !nw && P.lv > 1; /* 처음 새 판으로 연 기록: 시작하고 알려 줌 (아래 statHello) */
  var pe = { hp: null, at: null, sp: null, mp: null, mv: null };
  if (sv.peq)
    PK.forEach(function (k) {
      var id = sv.peq[k];
      if (id && ITEMS[id] && ITEMS[id].t === "p" && ITEMS[id].k === k) pe[k] = id;
    });
  PK.forEach(function (k) {
    if (!pe[k])
      for (var n = 1; n <= 3; n++)
        if (P.inv["p_" + k + n]) {
          pe[k] = "p_" + k + n;
          break;
        }
  });
  P.peq = pe;
}
function statAdd(k, n) {
  n = Math.min(n, statAvail());
  if (STAT[k].cap) n = Math.min(n, STAT[k].cap - P.st[k]);
  if (n <= 0) return;
  var hr = P.hp / P.max,
    mr2 = P.mp / P.mm;
  P.st[k] += n;
  recalc();
  if (k === "hp") P.hp = Math.round(P.max * hr + STAT.hp.v * n);
  if (k === "mp") P.mp = Math.round(P.mm * mr2 + STAT.mp.v * n);
  P.hp = Math.min(P.hp, P.max);
  P.mp = Math.min(P.mp, P.mm);
  renderStat();
  saveNow(true); /* 찍자마자 저장 (5초 안에 새로고침해도 남게) */
}
function statVal(k) {
  if (k === "hp") return "최대 체력 <b>" + P.max + "</b> · 포인트당 +" + STAT.hp.v;
  if (k === "atk")
    return "공격력 <b>+" + stAtk() + "</b> · 포인트당 +" + STAT.atk.v + " (무기 공격력에 더해요)";
  if (k === "mp") {
    var tx = "최대 마나 <b>" + P.mm + "</b> · 초당 회복 " + mpRegen().toFixed(1);
    if (!P.job) return tx;
    return (
      tx +
      "<br>스킬 마나 " +
      kbL("sk1") +
      " " +
      mpCost(0) +
      (P.j2 ? " · " + kbL("sk2") + " " + mpCost(1) : "") +
      (P.j3 ? " · " + kbL("sk3") + " " + mpCost(2) : "") +
      " · 스킬 유지 <b>" +
      Math.floor(mpKeep() * 100) +
      "%</b><br>" +
      jobNm() +
      ": 마나를 " +
      MP_TIER[P.job][0] +
      " 써요 (추천: 포인트의 약 " +
      MP_TIER[P.job][1] +
      "%)"
    );
  }
  if (k === "spd")
    return "이동속도 <b>×" + spdMul().toFixed(2) + "</b> · 포인트당 +" + STAT.spd.v * 100 + "%";
  return (
    "초당 회복 <b>" +
    (regenRate() * 100).toFixed(1) +
    "%</b> · 맞은 뒤 " +
    regenWait().toFixed(1) +
    "초부터 · 결투에서는 회복 안 됨"
  );
}
function renderStat() {
  var a = statAvail(),
    ns = a >= 200 ? [10, 100] : [1, 10] /* 포인트가 많이 남았으면 큰 단위로 */,
    h =
      '<div class="stp"><span>Lv.' +
      P.lv +
      " · 사용 " +
      statUsed() +
      "/" +
      statMax() +
      "</span><span>남은 포인트 <b>" +
      a +
      "</b></span></div>";
  STATK.forEach(function (k) {
    var S = STAT[k],
      v = P.st[k],
      room = S.cap ? S.cap - v : 1e9; /* 한계까지 남은 칸 */
    h +=
      '<div class="str"><img src="img/u4_s_' +
      S.ic +
      '.png" alt=""><div><div class="nm">' +
      S.n +
      "<i>" +
      v +
      (S.cap ? " / " + S.cap : "") +
      '</i></div><div class="vl">' +
      statVal(k) +
      "</div>" +
      (S.cap ? '<div class="sbar"><i style="width:' + (v / S.cap) * 100 + '%"></i></div>' : "") +
      "</div>" +
      '<div class="sbs">' +
      ns
        .map(function (n) {
          return (
            '<button class="sb" data-s="' +
            k +
            '" data-n="' +
            n +
            '"' +
            (a >= 1 && room >= 1 && (n === 1 || a >= n) ? "" : " disabled") +
            ">+" +
            n +
            "</button>"
          );
        })
        .join("") +
      "</div></div>";
  });
  var rc = resetCost();
  h +=
    '<div class="stf"><span>레벨마다 포인트 ' +
    ST_PER +
    "개 · 만렙 " +
    LV_MAX +
    '</span><button id="streset"' +
    (statUsed() && P.gold >= rc ? "" : " disabled") +
    '><img src="' +
    UIC.reset +
    '" alt="">초기화 ' +
    rc +
    "G</button></div>";
  $("stbody").innerHTML = h;
}
function toggleStat() {
  var e = $("stat"),
    on = e.style.display !== "block";
  e.style.display = on ? "block" : "none";
  if (on) renderStat();
}
$("statbtn").addEventListener("click", function () {
  this.blur();
  toggleStat();
});
$("stclose").addEventListener("click", function () {
  $("stat").style.display = "none";
});
$("stbody").addEventListener("click", function (e) {
  var b = e.target.closest("button");
  if (!b) return;
  b.blur();
  if (b.id === "streset") {
    var rc = resetCost();
    if (!statUsed() || P.gold < rc) return;
    askYes(rc + "G를 내고 능력치를 모두 초기화할까요?", "초기화").then(function (ok) {
      if (!ok || P.gold < rc) return;
      P.gold -= rc;
      P.st = statNew();
      recalc();
      renderStat();
      saveNow(true);
    });
    return;
  }
  var k = b.getAttribute("data-s");
  if (k) statAdd(k, +b.getAttribute("data-n"));
});
/* 예전 기록을 새 능력치로 옮긴 뒤 처음 시작할 때 한 번 알려 줌 (다음 저장부터는 s2가 있어서 안 뜸) */
function statHello() {
  if (!loadStats.moved || !statAvail()) return;
  loadStats.moved = false;
  fx.push({
    x: P.x,
    y: P.y - 48,
    t: 5,
    s: "능력치가 새로워졌어요! 남은 포인트 " + statAvail() + " (" + kbL("stat") + ")",
    c: "#ffd84d",
  });
}
