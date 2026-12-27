"use strict";
/* ===== 일일 퀘스트 · 접속 보상 (유저 2026.12.20 "퀘스트 창에 하자") =====
   퀘스트 창(quest-log.js) 탭: 사냥터 퀘스트 · 일일 퀘스트 · 접속 보상.
   일일 퀘스트: 하루(한국 시각)마다 내 레벨에 맞는 사냥터 몬스터 셋을 골라 10 · 30 · 50마리 처치.
     보상 = 골드 + 경험치 + 강화 축복 주문서(대장간에서 쓰면 그 한 번 성공 확률 +5%p / +10%p).
   접속 보상: 하루 한 번 받기, 7일째 = 레벨대 보스 신화 장비 하나(드래곤 · 서리 거인왕 · 크라켄 · 천상의 수호룡).
   저장 칸 dq {d 날짜, q [{k 퀘스트 구역, m 몬스터, n 목표, c 처치, ok 받음}]} · att {n 받은 날 수(0~6), d 마지막 받은 날}. */
var DQ_N = [10, 30, 50],
  DQ_SCR = [5, 10]; /* 주문서 +5% · +10% */
DQ_SCR.forEach(function (p, i) {
  var id = "sm_scr" + p;
  ITEMS[id] = {
    n: "강화 축복 주문서 (+" + p + "%)",
    t: "m",
    r: 3 + i,
    v: 300 * p,
    i: "ic_" + id,
    scr: p,
    from: "일일 퀘스트 · 접속 보상",
    d: "대장간에서 강화할 때 쓰면 그 한 번의 성공 확률이 +" + p + "%p 올라가요. (한 번 쓰면 사라져요)",
  };
  SPR["ic_" + id] = "img/ic_" + id + ".png";
});
/* 터짐 방지권 (유저 2026.12.27 "퀘스트에 터짐 방지권 만들어서"): 하루의 일일 퀘스트 셋을 모두 받으면 1장. 대장간 합성(js/fuse.js)에서 씀 */
ITEMS.sm_prot = {
  n: "터짐 방지권",
  t: "m",
  r: 5,
  v: 1000,
  i: "ic_sm_prot",
  from: "일일 퀘스트를 모두 끝낸 보상",
  d: "대장간에서 무기를 합성할 때 쓰면, 실패해도 무기가 터지지 않아요. (실패했을 때만 1장 사라져요)",
};
SPR.ic_sm_prot = "img/ic_sm_prot.png";
function dqDay() {
  return new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
}
/* 오늘 퀘스트 만들기: 내 레벨 + 10 안의 사냥터 퀘스트 몬스터 중 레벨 높은 곳 4개에서 무작위 셋 */
function dqMake() {
  var c = [];
  Object.keys(QD).forEach(function (k) {
    var d = QD[k],
      m = d.mon && d.mon[0];
    if (d.off || !m || !MT[m] || MT[m].boss || QL_LV[k] === undefined) return;
    if (typeof ZONE_OFF === "object" && ZONE_OFF[MT[m].z]) return;
    if (MT[m].lv <= P.lv + 10) c.push({ k: k, m: m, lv: MT[m].lv });
  });
  c.sort(function (a, b) {
    return b.lv - a.lv;
  });
  c = c.slice(0, 4);
  for (var i = c.length - 1; i > 0; i--) {
    var j = (Math.random() * (i + 1)) | 0,
      t = c[i];
    c[i] = c[j];
    c[j] = t;
  }
  return DQ_N.map(function (n, i) {
    var o = c[i % Math.max(1, c.length)] || { k: "a", m: "slime" };
    return { k: o.k, m: o.m, n: n, c: 0, ok: 0 };
  });
}
function dqGet() {
  var t = dqDay();
  if (!P.dq || P.dq.d !== t || !Array.isArray(P.dq.q) || P.dq.q.length !== DQ_N.length)
    P.dq = { d: t, q: dqMake() };
  return P.dq;
}
function dqRew(i) {
  var g = P.lv * 40 * (i + 1),
    x = Math.round((xpNeed(P.lv) * [0.1, 0.3, 0.5][i]) / XP_GAIN),
    it = [
      ["sm_scr5", 1],
      ["sm_scr10", 1],
      ["sm_scr10", 2],
    ][i];
  return { g: g, x: x, it: it };
}
var qkPrev = questKill;
questKill = function (type) {
  qkPrev(type);
  if (!started) return;
  dqGet().q.forEach(function (q) {
    if (q.ok || q.c >= q.n) return;
    var d = QD[q.k];
    if ((d && d.mon.indexOf(type) >= 0) || q.m === type) q.c++;
  });
};
function dqClaim(i) {
  var q = dqGet().q[i];
  if (!q || q.ok || q.c < q.n) return;
  var r = dqRew(i);
  q.ok = 1;
  P.gold += r.g;
  addItem(r.it[0], r.it[1]);
  gainXp(r.x);
  fx.push({
    x: P.x,
    y: P.y - 34,
    t: 1.6,
    s: "일일 퀘스트 완료! +" + r.g + "G · " + ITEMS[r.it[0]].n + " ×" + r.it[1],
    c: "#ffe066",
  });
  pfx("lvup", P.x, P.y + 12, { follow: 1 });
  saveNow(true);
}

/* 오늘 퀘스트 셋을 모두 받으면 한 번 더: 터짐 방지권 (P.dq.b = 받음) */
function dqAll() {
  return dqGet().q.every(function (q) {
    return q.ok;
  });
}
function dqBonus() {
  if (!dqAll() || P.dq.b) return;
  P.dq.b = 1;
  addItem("sm_prot", 1);
  fx.push({ x: P.x, y: P.y - 34, t: 1.8, s: "터짐 방지권 1장을 받았어요", c: "#8fe6ff" });
  pfx("lvup", P.x, P.y + 12, { follow: 1 });
  saveNow(true);
}

/* ----- 접속 보상 (7일) ----- */
var ATT_BOSS = [
  [400, "dr_", "용암 드래곤"],
  [750, "fz_", "서리 거인왕"],
  [1000, "ab_", "크라켄"],
  [1250, "gd_", "천상의 수호룡"],
  [1500, "yt_", "세계수의 그림자"],
  [1e9, "kb_", "금서의 수호자"],
];
function attBoss() {
  for (var i = 0; i < ATT_BOSS.length; i++) if (P.lv <= ATT_BOSS[i][0]) return ATT_BOSS[i];
  return ATT_BOSS[ATT_BOSS.length - 1];
}
/* 레벨대 보스 신화 장비 하나: 무기(내 직업 것) · 머리 · 몸 · 발 · 반지 · 목걸이 중 무작위 */
function attMythic() {
  var pre = attBoss()[1],
    ws = [],
    as = [];
  Object.keys(ITEMS).forEach(function (id) {
    var it = ITEMS[id];
    if (id.indexOf(pre) !== 0 || it.r !== 6) return;
    if (it.t === "w") {
      if (!P.job || canUse(it)) ws.push(id);
    } else if (it.t === "a" || it.t === "x") as.push(id);
  });
  var pool = as.slice();
  if (ws.length) pool.push(ws[(Math.random() * ws.length) | 0]);
  return pool[(Math.random() * pool.length) | 0];
}
function attDays() {
  var g = P.lv * 60;
  return [
    {
      t: g + "G",
      f: function () {
        P.gold += g;
      },
    },
    {
      t: "대형 체력 물약 ×10",
      f: function () {
        addItem("p_hp3", 10);
      },
    },
    {
      t: g * 2 + "G",
      f: function () {
        P.gold += g * 2;
      },
    },
    {
      t: "대형 마나 물약 ×10 · 대형 이동 속도 물약 ×3",
      f: function () {
        addItem("p_mp3", 10);
        addItem("p_mv3", 3);
      },
    },
    {
      t: g * 2 + "G · 강화 축복 주문서(+10%)",
      f: function () {
        P.gold += g * 2;
        addItem("sm_scr10", 1);
      },
    },
    {
      t: "대형 공격력 물약 ×5 · 대형 공격 속도 물약 ×5",
      f: function () {
        addItem("p_at3", 5);
        addItem("p_sp3", 5);
      },
    },
    { t: attBoss()[2] + " 신화 장비 1개", my: 1 },
  ];
}
function attGet() {
  if (!P.att || typeof P.att !== "object") P.att = { n: 0, d: "" };
  P.att.n = Math.max(0, Math.min(6, P.att.n | 0));
  return P.att;
}
function attCan() {
  return started && attGet().d !== dqDay();
}
function attClaim() {
  if (!attCan()) return;
  var a = attGet(),
    day = attDays()[a.n],
    txt = day.t;
  if (day.my) {
    var id = attMythic();
    if (!id) return;
    addItem(id, 1);
    txt = ITEMS[id].n;
    fx.push({ x: P.x, y: P.y - 52, t: 2.2, s: "★ 신화 등급 획득! ★", c: "#ff7ad6" });
    if (typeof pfx === "function") pfx("lvup", P.x, P.y);
  } else day.f();
  a.d = dqDay();
  a.n = (a.n + 1) % 7;
  fx.push({ x: P.x, y: P.y - 34, t: 1.8, s: "접속 보상: " + txt, c: "#ffe066" });
  pfx("lvup", P.x, P.y + 12, { follow: 1 });
  saveNow(true);
}

/* ----- 퀘스트 창 탭 내용 (quest-log.js qlRender가 부름) ----- */
function dqHtml() {
  var h = '<p class="qlnote">매일 0시(한국 시각)에 새 퀘스트 · 처치 수는 내 몫이 있는 처치만 세요.</p>';
  dqGet().q.forEach(function (q, i) {
    var c = Math.min(q.c, q.n),
      ok = c >= q.n,
      r = dqRew(i),
      nm = (MT[q.m] && MT[q.m].name) || QD[q.k].lbl;
    h +=
      '<div class="qlq' +
      (ok ? " ok" : "") +
      '"><div class="qlt"><b>' +
      nm +
      " " +
      q.n +
      "마리</b><small>" +
      (QL_ZN[q.k] || "") +
      '</small></div><div class="qlbar"><i style="width:' +
      (c / q.n) * 100 +
      '%"></i><span>' +
      c +
      " / " +
      q.n +
      '</span></div><p class="qlr">보상 ' +
      r.g +
      "G · EXP " +
      r.x * XP_GAIN +
      " · " +
      ITEMS[r.it[0]].n +
      " ×" +
      r.it[1] +
      "</p>" +
      (q.ok
        ? '<p class="qldone">받았어요 ✓</p>'
        : ok
          ? '<button class="qlbtn2" data-dq="' + i + '">보상 받기</button>'
          : "") +
      "</div>";
  });
  var n = dqGet().q.filter(function (q) {
    return q.ok;
  }).length;
  h +=
    '<div class="qlq qlall' +
    (n >= DQ_N.length ? " ok" : "") +
    '"><img src="' +
    SPR.ic_sm_prot +
    '" alt=""><div><div class="qlt"><b>오늘의 퀘스트 모두 끝내기</b><small>' +
    n +
    " / " +
    DQ_N.length +
    '</small></div><p class="qlr">보상 터짐 방지권 1장 · 무기를 합성하다 실패해도 안 터져요</p>' +
    (P.dq.b
      ? '<p class="qldone">받았어요 ✓</p>'
      : n >= DQ_N.length
        ? '<button class="qlbtn2" data-dqb="1">방지권 받기</button>'
        : "") +
    "</div></div>";
  return h;
}
function attHtml() {
  var a = attGet(),
    can = attCan(),
    ds = attDays(),
    h =
      '<p class="qlnote">하루 한 번 받기 · 7일째는 ' +
      attBoss()[2] +
      ' 신화 장비(레벨대에 맞춰)</p><div class="attg">';
  ds.forEach(function (d, i) {
    var got = i < a.n,
      now = i === a.n;
    h +=
      '<div class="attd' +
      (got ? " got" : "") +
      (now && can ? " now" : "") +
      (d.my ? " my" : "") +
      '"><b>' +
      (i + 1) +
      "일째</b><span>" +
      d.t +
      "</span>" +
      (got ? "<em>✓</em>" : "") +
      "</div>";
  });
  h += "</div>";
  h += can
    ? '<button class="qlbtn2" data-att="1">오늘 접속 보상 받기 (' + (a.n + 1) + "일째)</button>"
    : '<p class="qldone">오늘 보상을 받았어요. 내일 또 오세요!</p>';
  return h;
}
/* 받을 것이 있으면 퀘스트 버튼 느낌표 */
function dqReady() {
  if (!started) return 0;
  var n = attCan() ? 1 : 0;
  dqGet().q.forEach(function (q) {
    if (!q.ok && q.c >= q.n) n++;
  });
  if (dqAll() && !P.dq.b) n++;
  return n;
}

/* ----- 저장 ----- */
var dqSnapPrev = snapSave,
  dqApplyPrev = applySave;
snapSave = function () {
  var o = JSON.parse(dqSnapPrev());
  if (P.dq) o.dq = P.dq;
  if (P.att) o.att = P.att;
  return JSON.stringify(o);
};
applySave = function (sv) {
  dqApplyPrev(sv);
  if (!sv) return;
  P.dq = sv.dq && typeof sv.dq === "object" ? sv.dq : null;
  P.att =
    sv.att && typeof sv.att === "object" ? { n: sv.att.n | 0, d: String(sv.att.d || "") } : { n: 0, d: "" };
};

/* ----- 대장간: 강화 축복 주문서 고르기 ----- */
var SM_SCR = 0;
function smScrOk() {
  if (SM_SCR && !(P.inv["sm_scr" + SM_SCR] > 0)) SM_SCR = 0;
  return SM_SCR;
}
var dqSmInfo = smInfo;
smInfo = function () {
  var q = dqSmInfo(),
    s = smScrOk();
  if (s && q.id) {
    q.ch = Math.min(100, q.ch + s);
    q.sc = s;
  }
  return q;
};
var dqRenderSmith = renderSmith;
renderSmith = function () {
  dqRenderSmith();
  var s = smScrOk(),
    m = document.querySelector("#smbody .smm");
  if (!m || !smIdOf(smSel)) return;
  var h =
    '<div class="smscr"><span>강화 축복 주문서</span><button data-scr="0" class="' +
    (s ? "" : "on") +
    '">안 씀</button>';
  DQ_SCR.forEach(function (p) {
    var n = P.inv["sm_scr" + p] | 0;
    h +=
      '<button data-scr="' +
      p +
      '" class="' +
      (s === p ? "on" : "") +
      '"' +
      (n ? "" : " disabled") +
      ">+" +
      p +
      "% (" +
      n +
      "개)</button>";
  });
  m.insertAdjacentHTML("beforebegin", h + "</div>");
};
var smWasBusy = false;
$("smbody").addEventListener(
  "click",
  function () {
    smWasBusy = smBusy;
  },
  true,
);
$("smbody").addEventListener("click", function (e) {
  var b = e.target.closest("[data-scr]");
  if (b) {
    if (smBusy) return;
    SM_SCR = +b.getAttribute("data-scr");
    renderSmith();
    return;
  }
  /* 강화를 실제로 시작했으면(smBusy가 막 켜짐) 고른 주문서 하나 씀 */
  if (e.target.closest("#smgo") && !smWasBusy && smBusy && smScrOk()) {
    var id = "sm_scr" + SM_SCR;
    P.inv[id]--;
    if (P.inv[id] <= 0) delete P.inv[id];
    smScrOk();
  }
});
