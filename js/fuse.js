"use strict";
/* ===== 무기 합성 (유저 2026.12.27 "무기합성 만들자 대장간에서 할 수 있게 하고 실패 시 무기 터짐 대신 성공하면 실패 리스크 만큼 좋은 무기 ·
   신화템 합성하면 도감에 없는 히든 무기 (대신 좀 어려움, 신화템은 터지면 바로 사라짐 → 퀘스트에 터짐 방지권)") =====
   대장간 창(smith.js) 위쪽 [강화] [합성]. 가방 속 안 잠근 무기 2개 + 위험(안전 · 도전 · 대박)을 고름.
   - 보통 무기: 사냥터 순서로 된 무기 사다리에서 둘 중 약한 무기보다 1칸 · 2칸 · 3칸 위. 차원 사냥터의 전설끼리 대박 = 그 차원 보스의 신화(차원 끝이면 다음 보스)
   - 신화 무기: 안전 = 다음 보스의 신화 · 도전 = 히든 무기 · 대박 = 히든 무기 +7
   - 나오는 무기는 늘 내 직업 것. 강화한 무기를 넣으면 강화 2단계마다 성공 +1%p (둘을 더해서 최대 +10%p)
   - 실패: 둘 다 터짐. 보통 무기는 강화 재료가 조금 남고, 신화는 아무것도 안 남음. 터짐 방지권(sm_prot, daily.js)을 쓰면 방지권만 1장 사라짐
   - 결과는 누를 때 정해서 바로 저장(터지는 연출 중에 창을 닫아도 그대로), 성공한 무기는 P.fuw에 적어 두었다가 연출 뒤에 가방으로
   히든 무기(ITEMS hid = 그 보스 열쇠): 신화의 HX_MUL배 공격력(적어도 다음 보스 신화의 HX_NX배). 도감 · 드랍 · 빠칭코 · 접속 보상에 없음. 그림은 tools/build-fuse.py가 신화 무기 색을 바꾼 것 */
var FU_BOSS = ["ldr", "migiant", "okraken", "sdr", "ftree", "wbook"],
  HX_MUL = 1.35,
  HX_NX = 1.06,
  FU_BIG = 7 /* 신화 대박: 히든 무기가 처음부터 이만큼 강화됨 */,
  FU_COST = 20; /* 비용 = 그 사냥터 몬스터 골드 × 이만큼 × 위험 배율. 신화는 그 보스 골드 */
/* 위험: 이름, 보통 무기 성공 %, 오르는 칸, 신화 무기 성공 %, 비용 배율 */
var FU_T = [
    { n: "안전", p: 60, up: 1, m: 40, c: 1 },
    { n: "도전", p: 35, up: 2, m: 25, c: 1.5 },
    { n: "대박", p: 15, up: 3, m: 12, c: 2 },
  ],
  FU_MY = 10; /* 전설 둘 → 그 차원 보스의 신화 (대박) 성공 % */
/* ---------- 히든 무기 30개 (보스 6 × 무기 5) ---------- */
var HX_N = {
    ldr: ["dr", "푸른 용염의", "용의 불이 너무 뜨거워져 푸르게 타올라요."],
    migiant: ["fz", "핏빛 서리의", "거인왕이 끝내 숨기려 했던 붉은 얼음이에요."],
    okraken: ["ab", "가라앉은 왕의", "크라켄보다 먼저 바다를 다스리던 왕의 것이에요."],
    sdr: ["gd", "떨어진 별의", "하늘에서 떨어진 별이 식기 전에 두드려 만들었어요."],
    ftree: ["yt", "거꾸로 핀 꽃의", "세계수가 단 한 번 거꾸로 피운 꽃이 굳은 것이에요."],
    wbook: ["kb", "지워진 이야기의", "누군가 책에서 지워 버린 이야기 속 무기예요."],
  },
  HX_W = {
    war: ["sword", "대검"],
    ass: ["dagger", "단검"],
    arc: ["bow", "활"],
    mag: ["staff", "지팡이"],
    nec: ["scythe", "낫"],
  };
FU_BOSS.forEach(function (mob, k) {
  var h = HX_N[mob],
    nx = ZI[FU_BOSS[k + 1]];
  Object.keys(HX_W).forEach(function (c) {
    var w = ZI[mob].w[c],
      o = w && ITEMS[w[0]],
      id = "hx_" + h[0] + "_" + HX_W[c][0];
    if (!o) return;
    var it = (ITEMS[id] = {
      t: "w",
      s: "wp_" + id,
      n: h[1] + " " + HX_W[c][1],
      cls: c,
      r: 6,
      hid: mob,
      /* '안전'으로 나오는 다음 보스 신화보다는 늘 셈 */
      b: Math.round(Math.max(o.b * HX_MUL, nx ? ITEMS[nx.w[c][0]].b * HX_NX : 0)),
      v: Math.round(o.v * 1.5),
      zn: o.zn,
      from: "대장간 합성",
      d: "도감 어디에도 적혀 있지 않은 무기. " + h[2],
    });
    if (o.brn) {
      it.brn = o.brn;
      it.d += " [용염 각인] 때린 적이 3초 동안 1초마다 피해의 " + Math.round(o.brn * 100) + "%만큼 불타요.";
    }
    ziImg("wp_" + id, "wp_" + id);
  });
});
function hxId(mob, c) {
  return "hx_" + HX_N[mob][0] + "_" + (HX_W[c] || HX_W.war)[0];
}

/* ---------- 사다리 ---------- */
/* 무기가 나오는 사냥터 몬스터를 레벨 순서로 */
var fuL0 = null;
function fuL() {
  if (!fuL0)
    fuL0 = Object.keys(ZI)
      .filter(function (k) {
        var m = MT[k];
        return m && !m.boss && !m.nor && ZI[k].w && ZI[k].w.war;
      })
      .sort(function (a, b) {
        return MT[a].lv - MT[b].lv;
      });
  return fuL0;
}
function fuW(mob, c) {
  var w = ZI[mob] && ZI[mob].w[c];
  return (w && w[0]) || "";
}
/* 이 무기가 사다리 몇째 칸인가: 공격력이 이 무기 이하인 가장 높은 칸 (없으면 -1) */
function fuIdx(id) {
  var it = ITEMS[id],
    L = fuL(),
    r = -1;
  L.forEach(function (m, i) {
    var w = ITEMS[fuW(m, it.cls || "war")];
    if (w && w.b <= it.b) r = i;
  });
  return r;
}
/* 신화 무기가 나오는 보스 순서 (0~5) */
function fuBossOf(id) {
  for (var i = 0; i < FU_BOSS.length; i++) {
    var w = ZI[FU_BOSS[i]].w;
    for (var c in w) if (w[c][0] === id) return i;
  }
  return -1;
}
/* 전설 둘의 대박: 그 차원 보스의 신화. 차원 끝 사냥터라 '도전'에서 더 센 무기가 나오면 그다음 보스 (용암 지대부터, 그 앞은 "") */
function fuDim(i, c) {
  var L = fuL(),
    lv = i < 0 ? 0 : MT[L[i]].lv,
    up = ITEMS[fuW(L[i + FU_T[1].up], c)];
  if (lv < MT.lslime.lv) return "";
  for (var k = 0; k < FU_BOSS.length; k++)
    if (MT[FU_BOSS[k]].lv > lv && (!up || ITEMS[fuW(FU_BOSS[k], c)].b > up.b)) return FU_BOSS[k];
  return "";
}

/* ---------- 고른 것 ---------- */
var FU = { on: 0, pick: [], t: 0, prot: 0, msg: "", res: null, busy: null };
function fuOk(o) {
  var it = ITEMS[o.id];
  return !!it && it.t === "w" && !it.hid && o.k < (P.inv[o.id] | 0) && !lockOn(o.id, o.k);
}
function fuMyth(id) {
  return ITEMS[id].r === 6;
}
/* 가방 속 합성할 수 있는 무기 [{id, k, l 강화, v 공격력}] 센 것부터 */
function fuBag() {
  var L = [];
  Object.keys(P.inv).forEach(function (id) {
    if (!ITEMS[id] || ITEMS[id].t !== "w" || ITEMS[id].hid) return;
    for (var k = 0; k < P.inv[id]; k++)
      if (!lockOn(id, k)) L.push({ id: id, k: k, l: enbLv(id, k), v: ITEMS[id].b });
  });
  return L.sort(function (a, b) {
    return b.v - a.v || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0) || b.l - a.l;
  });
}
/* 고른 둘과 위험으로 나오는 것: {id, lv, ch, cost, my 신화 재료, hid, why} */
function fuInfo(t) {
  if (FU.pick.length < 2) return null;
  var a = FU.pick[0].id,
    b = FU.pick[1].id,
    T = FU_T[t],
    c = wJob(P.job) || ITEMS[a].cls || "war",
    e = Math.floor((enbLv(a, FU.pick[0].k) + enbLv(b, FU.pick[1].k)) / 2),
    q = { id: "", lv: 0, ch: 0, cost: 0, my: fuMyth(a), hid: 0, why: "" };
  if (q.my) {
    var i = Math.min(fuBossOf(a), fuBossOf(b)),
      mob = FU_BOSS[Math.max(0, i)];
    q.ch = T.m + e;
    q.cost = MT[mob].g;
    if (t === 0) {
      if (i + 1 < FU_BOSS.length) q.id = fuW(FU_BOSS[i + 1], c);
      else q.why = "더 높은 신화가 없어요";
    } else {
      q.id = hxId(mob, c);
      q.hid = 1;
      if (t === 2) q.lv = FU_BIG;
    }
  } else {
    var L = fuL(),
      x = Math.min(fuIdx(a), fuIdx(b)),
      dm = t === 2 && ITEMS[a].r === 5 && ITEMS[b].r === 5 ? fuDim(x, c) : "";
    q.cost = Math.max(100, Math.round((MT[L[Math.max(0, x)]].g * FU_COST * T.c) / 100) * 100);
    if (dm) {
      q.id = fuW(dm, c);
      q.ch = FU_MY + e;
    } else if (x + T.up < L.length) {
      q.id = fuW(L[x + T.up], c);
      q.ch = T.p + e;
    } else q.why = "더 높은 무기가 없어요";
  }
  if (q.id && !ITEMS[q.id]) {
    q.id = "";
    q.why = "합성할 수 없어요";
  }
  return q;
}
/* 터졌을 때 남는 재료: 보통 무기는 하나마다 그 무기 강화 재료 3개 */
function fuBits(L) {
  var o = {};
  L.forEach(function (p) {
    if (fuMyth(p.id)) return;
    var m = SM_ZONE[smZoneIdx(p.id)][1];
    if (ITEMS[m]) o[m] = (o[m] | 0) + 3;
  });
  return o;
}

/* ---------- 창 ---------- */
function fuCell(o, cls, attr) {
  var it = ITEMS[o.id];
  return (
    '<button class="it2 r' +
    it.r +
    (cls || "") +
    '" ' +
    attr +
    ' aria-label="' +
    it.n +
    (o.l ? " +" + o.l : "") +
    '">' +
    iconHtml(it) +
    (o.l ? '<span class="en">+' + o.l + "</span>" : "") +
    "</button>"
  );
}
/* 히든 무기는 얻기 전에는 검은 그림자와 ??? */
function fuKnown(id) {
  return !ITEMS[id].hid || !!P.inv[id] || P.eqW === id || (FU.res && FU.res.id === id);
}
function fuResHtml(id, lv) {
  var it = ITEMS[id],
    k = fuKnown(id);
  return (
    '<div class="it2 fur r' +
    it.r +
    (k ? "" : " fuq") +
    '">' +
    iconHtml(it) +
    (lv ? '<span class="en">+' + lv + "</span>" : "") +
    "</div>"
  );
}
function fuRender() {
  var B = FU.busy,
    pick = B ? B.pick : (FU.pick = FU.pick.filter(fuOk)),
    q = B ? B.q : fuInfo(FU.t),
    np = P.inv.sm_prot | 0,
    h = "";
  if (!B && FU.prot && !np) FU.prot = 0;
  /* 재료 둘 → 나올 무기 */
  h += '<div class="fus' + (B ? " go" + (B.win ? " ok" : B.prot ? " kept" : " no") : "") + '">';
  for (var i = 0; i < 2; i++)
    h += pick[i]
      ? fuCell({ id: pick[i].id, l: pick[i].l | 0 }, " fup", 'data-fx="' + i + '"')
      : '<div class="it2 fup emp"></div>';
  h += '<b class="fuar">▶</b>';
  if (FU.res && !B) h += fuResHtml(FU.res.id, FU.res.lv);
  else h += q && q.id ? fuResHtml(q.id, q.lv) : '<div class="it2 fur emp"></div>';
  h += "</div>";
  /* 설명 */
  var d;
  if (FU.res && !B) {
    var r = ITEMS[FU.res.id];
    d =
      '<b style="color:' +
      rcol(r.r) +
      '">[' +
      grN(r) +
      "] " +
      r.n +
      (FU.res.lv ? " +" + FU.res.lv : "") +
      "</b><br>" +
      stTxt(r, FU.res.id, FU.res.lv);
  } else if (!q) d = pick.length ? "하나 더 골라 주세요." : "합칠 무기 2개를 가방에서 골라 주세요.";
  else if (!q.id) d = q.why;
  else {
    var it = ITEMS[q.id],
      best = Math.max(enhStat(pick[0].id, "b", pick[0].l | 0), enhStat(pick[1].id, "b", pick[1].l | 0)),
      dv = enhStat(q.id, "b", q.lv) - best;
    d = fuKnown(q.id)
      ? '<b style="color:' +
        rcol(it.r) +
        '">[' +
        grN(it) +
        "] " +
        it.n +
        (q.lv ? " +" + q.lv : "") +
        "</b><br>공격력 " +
        enhStat(q.id, "b", q.lv) +
        (dv
          ? ' <em class="' + (dv > 0 ? "cmup" : "cmdn") + '">' + (dv > 0 ? "▲" : "▼") + Math.abs(dv) + "</em>"
          : "") +
        " <small>넣은 것 중 센 무기보다</small>"
      : '<b style="color:' +
        rcol(6) +
        '">[히든] ???' +
        (q.lv ? " +" + q.lv : "") +
        "</b><br>도감에도 없는 무기. 신화보다 훨씬 세다고 해요.";
  }
  h += '<p class="fud">' + d + "</p>";
  /* 위험 고르기 */
  h += '<div class="fut">';
  FU_T.forEach(function (T, t) {
    var o = B ? B.all[t] : fuInfo(t);
    h +=
      '<button data-ft="' +
      t +
      '" class="' +
      (FU.t === t ? "on" : "") +
      '"' +
      (B || (o && !o.id) ? " disabled" : "") +
      "><b>" +
      T.n +
      "</b><span>" +
      (o && o.id ? o.ch + "%" : pick.length < 2 ? T.p + "%" : "-") +
      "</span></button>";
  });
  h += "</div>";
  /* 방지권 · 합성 단추 */
  h +=
    '<button class="fupr' +
    (FU.prot ? " on" : "") +
    '" id="fupr"' +
    (np && !B ? "" : " disabled") +
    '><img src="' +
    SPR.ic_sm_prot +
    '" alt=""><span>터짐 방지권 ' +
    (FU.prot ? "쓰는 중" : np ? "쓰기" : "없음") +
    "<small>" +
    (np ? "가진 것 " + np + "장" : "일일 퀘스트를 모두 끝내면 받아요") +
    "</small></span></button>";
  h +=
    '<button id="fugo" class="upb"' +
    (q && q.id && !B && P.gold >= q.cost ? "" : " disabled") +
    ">합성하기" +
    (q && q.id
      ? ' <i class="coin"></i><span' +
        (P.gold >= q.cost ? "" : ' class="fuless"') +
        ">" +
        won(q.cost) +
        "</span>"
      : "") +
    "</button>";
  h +=
    '<div class="smm">' +
    (FU.msg ||
      (q && q.id
        ? FU.prot
          ? "실패해도 무기는 그대로 남고 방지권만 1장 사라져요."
          : q.my
            ? "실패하면 신화 무기 2개가 바로 사라져요."
            : "실패하면 무기 2개가 터지고 재료만 조금 남아요."
        : "위험할수록 더 좋은 무기가 나와요.<br>나오는 것은 내 직업 무기예요.")) +
    "</div>";
  /* 가방 */
  var bag = B ? B.bag : fuBag(),
    my = pick.length ? fuMyth(pick[0].id) : null;
  h +=
    '<div class="fubg"><div class="fuh"><span>가방 속 무기 ' +
    bag.length +
    '개</span><button id="fuweak"' +
    (B || bag.length < 2 ? " disabled" : "") +
    ">약한 것 둘 고르기</button></div>";
  h += bag.length
    ? '<div class="fug">' +
      bag
        .map(function (o) {
          var on = pick.some(function (p) {
            return p.id === o.id && p.k === o.k;
          });
          return fuCell(
            o,
            (on ? " sel" : "") + (my !== null && fuMyth(o.id) !== my ? " fuoff" : ""),
            'data-fu="' + o.id + '" data-k="' + o.k + '"',
          );
        })
        .join("") +
      "</div>"
    : '<p class="mt">가방에 합성할 무기가 없어요.</p>';
  h +=
    '<p class="mt">장착했거나 잠근 무기는 안 보여요.<br>신화 무기는 신화 무기끼리만 합칠 수 있어요.</p></div>';
  var el = $("smbody"),
    g = el.querySelector(".fug"),
    top = g ? g.scrollTop : 0,
    st = el.scrollTop;
  el.className = "fuse";
  el.innerHTML = fuTabs() + h;
  g = el.querySelector(".fug");
  if (g) g.scrollTop = top;
  el.scrollTop = st;
  $("smg").innerHTML = '<i class="coin"></i>' + won(P.gold);
}
function fuTabs() {
  return (
    '<div class="futab"><button data-fm="0" class="' +
    (FU.on ? "" : "on") +
    '">강화</button><button data-fm="1" class="' +
    (FU.on ? "on" : "") +
    '">합성</button></div>'
  );
}
var fuSm0 = renderSmith;
renderSmith = function () {
  $("smith").classList.toggle("wide", !!FU.on);
  if (FU.on) return fuRender();
  fuSm0();
  $("smbody").className = "";
  $("smbody").insertAdjacentHTML("afterbegin", fuTabs());
};
/* 창을 새로 열면 지난 결과는 지움 (처음은 강화) */
var fuTg0 = toggleSmith;
toggleSmith = function () {
  if (!smBusy) {
    FU.msg = "";
    FU.res = null;
    FU.pick = [];
  }
  fuTg0();
};
$("smbtn").removeEventListener("click", fuTg0);
$("smbtn").addEventListener("click", function () {
  toggleSmith();
});

/* ---------- 누르기 ---------- */
$("smbody").addEventListener("click", function (e) {
  var b = e.target.closest("button");
  if (!b || smBusy) return;
  if (b.hasAttribute("data-fm")) {
    FU.on = +b.getAttribute("data-fm");
    FU.msg = smMsg = "";
    FU.res = null;
    $("smbody").scrollTop = 0;
    renderSmith();
    return;
  }
  if (!FU.on) return;
  if (b.id === "fugo") return void fuGo();
  if (b.id === "fupr") FU.prot = FU.prot ? 0 : 1;
  else if (b.id === "fuweak") {
    /* 가장 약한 무기 둘 (신화는 빼고, 강화한 것도 뒤로) */
    var L = fuBag().reverse(),
      f = L.filter(function (o) {
        return !fuMyth(o.id) && !o.l;
      });
    if (f.length < 2)
      f = L.filter(function (o) {
        return !fuMyth(o.id);
      });
    if (f.length < 2) FU.msg = "신화가 아닌 무기가 2개 없어요.";
    else {
      FU.pick = f.slice(0, 2);
      FU.msg = "";
    }
    FU.res = null;
  } else if (b.hasAttribute("data-ft")) {
    FU.t = +b.getAttribute("data-ft");
    FU.msg = "";
  } else if (b.hasAttribute("data-fx")) FU.pick.splice(+b.getAttribute("data-fx"), 1);
  else if (b.hasAttribute("data-fu")) {
    var o = { id: b.getAttribute("data-fu"), k: +b.getAttribute("data-k") },
      i = FU.pick.findIndex(function (p) {
        return p.id === o.id && p.k === o.k;
      });
    o.l = enbLv(o.id, o.k);
    FU.res = null;
    FU.msg = "";
    if (i >= 0) FU.pick.splice(i, 1);
    else if (FU.pick.length && fuMyth(FU.pick[0].id) !== fuMyth(o.id))
      FU.pick = [o]; /* 다른 등급이면 새로 고름 */
    else if (FU.pick.length < 2) FU.pick.push(o);
    else FU.pick[1] = o;
    /* 고른 위험으로는 더 높은 것이 없으면 되는 쪽으로 */
    var q = fuInfo(FU.t);
    if (q && !q.id)
      for (var t = 2; t >= 0; t--) {
        q = fuInfo(t);
        if (q.id) FU.t = t;
      }
  } else return;
  fuRender();
});
async function fuGo() {
  FU.pick = FU.pick.filter(fuOk);
  var q = fuInfo(FU.t);
  if (!q || !q.id || P.gold < q.cost) return fuRender();
  var prot = FU.prot && P.inv.sm_prot > 0;
  /* 아까운 것(신화 · +4 이상)을 방지권 없이 넣을 때만 한 번 물음 */
  if (
    !prot &&
    (q.my ||
      FU.pick.some(function (p) {
        return p.l >= 4;
      }))
  ) {
    var nm = FU.pick
      .map(function (p) {
        return ITEMS[p.id].n + (p.l ? " +" + p.l : "");
      })
      .join(", ");
    if (
      !(await askYes(
        "성공 확률 " + q.ch + "%예요. 실패하면 " + nm + josaOf(nm, "이", "가") + " 사라져요. 합성할까요?",
        "합성하기",
      ))
    )
      return;
    /* 묻는 동안 가방이 바뀌었을 수 있음 */
    if (smBusy || !FU.on || $("smith").style.display !== "block") return;
    if (!FU.pick.every(fuOk) || FU.pick.length < 2) return fuRender();
    q = fuInfo(FU.t);
    if (!q.id || P.gold < q.cost) return fuRender();
  }
  var win = Math.random() * 100 < q.ch,
    pick = FU.pick.slice(),
    bag = fuBag(),
    all = FU_T.map(function (T, t) {
      return fuInfo(t);
    }),
    bits = null;
  P.gold -= q.cost;
  if (win || !prot) {
    /* 같은 무기 둘이면 뒤 칸부터 빼야 번호가 안 밀림 */
    pick
      .slice()
      .sort(function (a, b) {
        return b.k - a.k;
      })
      .forEach(function (p) {
        enbTake(p.id, p.k);
        P.inv[p.id]--;
        if (P.inv[p.id] <= 0) delete P.inv[p.id];
      });
    if (win) P.fuw = { id: q.id, lv: q.lv };
    else {
      bits = fuBits(pick);
      for (var m in bits) addItem(m, bits[m]);
    }
  } else if (--P.inv.sm_prot <= 0) delete P.inv.sm_prot;
  saveNow(true);
  FU.busy = { pick: pick, q: q, bag: bag, all: all, win: win, prot: !!prot, t: FU.t };
  FU.msg = "두드리는 중…";
  FU.res = null;
  smBusy = true;
  fuRender();
  fuPlay(win, function () {
    smBusy = false;
    FU.busy = null;
    if (win) {
      FU.res = P.fuw;
      fuGive();
      FU.pick = [];
      var it = ITEMS[q.id];
      FU.msg = it.n + josaOf(it.n, "을", "를") + " 얻었어요!";
      fx.push({
        x: P.x,
        y: P.y - 40,
        t: 2,
        s: it.hid ? "히든 무기를 얻었어요!" : it.r === 6 ? "★ 신화 등급 획득! ★" : "합성 성공!",
        c: it.r === 6 ? "#ff7ad6" : "#ffe066",
      });
      if (it.r === 6) pfx("lvup", P.x, P.y);
      saveNow(true);
    } else if (prot) FU.msg = "실패했지만 터짐 방지권이 무기를 지켰어요.";
    else {
      FU.pick = [];
      var s = Object.keys(bits || {})
        .map(function (k) {
          return ITEMS[k].n + " " + bits[k] + "개";
        })
        .join(", ");
      FU.msg =
        "무기가 터졌어요… " + (s ? s + josaOf(s, "이", "가") + " 남았어요." : "아무것도 남지 않았어요.");
    }
    renderSmith();
  });
}
/* 조사만 (josa()는 낱말까지 붙여서 돌려줌) */
function josaOf(w, a, b) {
  return josa(w, a, b).slice(w.length);
}
/* 적어 둔 성공 무기를 가방으로 */
function fuGive() {
  var f = P.fuw;
  P.fuw = null;
  if (!f || !ITEMS[f.id]) return;
  addItem(f.id, 1);
  if (f.lv > 0) enbPut(f.id, f.lv);
}

/* ---------- 연출: 두 무기가 가운데로 모이며 불꽃 셋 → 성공 / 터져서 조각남 ---------- */
function fuPlay(ok, done) {
  var box = $("smfx"),
    br = box.getBoundingClientRect(),
    ps = [].slice.call($("smbody").querySelectorAll(".fup")),
    a = ps[0].getBoundingClientRect(),
    b = ps[1].getBoundingClientRect(),
    k = br.width / (box.offsetWidth || br.width) || 1 /* 창이 줄어 보일 때(휴대폰) */,
    cx = ((a.left + b.right) / 2 - br.left) / k,
    cy = ((a.top + a.bottom) / 2 - br.top) / k,
    row = ps[0].parentNode.getBoundingClientRect(),
    rx = ((row.left + row.right) / 2 - br.left) / k,
    h = "";
  box.className = "";
  for (var i = 0; i < 3; i++)
    h +=
      '<img class="fusp" src="' +
      SPR.sm_spark +
      '" alt="" style="left:' +
      (cx - 45) +
      "px;top:" +
      (cy - 45) +
      "px;animation-delay:" +
      (0.15 + i * 0.3) +
      's">';
  if (!ok && !FU.busy.prot)
    /* 무기 그림을 네 조각으로 */
    ps.forEach(function (p, j) {
      var im = p.querySelector("img");
      for (var q = 0; q < 4; q++)
        h +=
          '<img class="fubit q' +
          q +
          '" src="' +
          im.src +
          '" alt="" style="left:' +
          (cx - 24) +
          "px;top:" +
          (cy - 12) +
          "px;--x:" +
          (q % 2 ? 1 : -1) * (30 + 26 * j + 9 * q) +
          "px;--y:" +
          (q < 2 ? -46 - 12 * j : 26 + 14 * j) +
          'px">';
    });
  h +=
    '<img class="smfr fures" src="img/' +
    (ok ? "fu_ok" : "fu_no") +
    '.webp" alt="' +
    (ok ? "성공" : "실패") +
    '" style="left:' +
    rx +
    "px;top:" +
    (cy + a.height / k / 2 + 46) +
    'px">';
  box.innerHTML = h;
  void box.offsetWidth;
  box.className = "go " + (ok ? "ok" : "no");
  var seq = (smPlay.seq = (smPlay.seq || 0) + 1);
  setTimeout(done, SM_ANIM);
  setTimeout(function () {
    if (smPlay.seq === seq) box.className = "";
  }, SM_ANIM + 1000);
}

/* ---------- 저장: 연출 중에 나갔어도 성공한 무기는 다음에 열 때 받음 ---------- */
(function () {
  var s0 = snapSave,
    a0 = applySave;
  snapSave = function () {
    var o = JSON.parse(s0());
    if (P.fuw) o.fuw = P.fuw;
    return JSON.stringify(o);
  };
  applySave = function (sv) {
    a0(sv);
    P.fuw =
      sv && sv.fuw && ITEMS[sv.fuw.id]
        ? { id: sv.fuw.id, lv: Math.max(0, Math.min(10, sv.fuw.lv | 0)) }
        : null;
    if (P.fuw) fuGive();
  };
})();
