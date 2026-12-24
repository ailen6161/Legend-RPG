"use strict";
/* ===== 스킬 룬 (유저 그림 2026.12.24 assets-src/rune-src → tools/cut-runes.py → img/ic_rn_<종류><등급>.png) =====
   유저: "레벨만 단순히 올리는 건 재미가 없으니까 다른 컨텐츠도", 보상 = 스킬 강화 룬
   Q · E · R에 하나씩 끼움(P.rn = {1,2,3: 아이템 id}, 저장 칸 rn). 룬은 가방 재료 칸의 아이템 rn_<종류><등급 1~5>.
   종류: pw 힘(그 스킬 피해) · wv 파동(쓰면 둘레 적에게 피해) · cd 시간(쿨타임) · tw 갈래(쓰면 유도 룬 여러 발) · hp 생명(쓰면 회복) · lt 번개(쓰면 잠깐 공격·이동 속도)
   쿨이 긴 스킬일수록 한 번 효과가 큼(rnW). 결투에서는 룬이 모두 꺼짐(rnOn). 같은 룬 3개 → 한 등급 위 룬.
   세기: 전설 룬 하나 = 그 직업 딜의 약 5~8% (한 마리). 처음 숫자(파동 5 · 갈래 7.5)는 하나에 +20~30%라 너무 셌음.
   나오는 곳: 새 차원 몬스터 · 모든 보스 · 엘리트 몬스터 · 새 차원 축복(gimmick.js gmBless → runeRoll). gimmick.js 다음에 로드 */
// prettier-ignore
var RN_T = {
  pw: { n: "힘의 룬", v: [0.08, 0.12, 0.18, 0.25, 0.35], d: function (v) { return "이 스킬의 피해 +" + rnP(v) + "%"; } },
  wv: { n: "파동의 룬", v: [0.3, 0.45, 0.65, 0.85, 1.1], d: function (v, k) { return "스킬을 쓰면 둘레 적 모두에게 공격력 ×" + rnX(v, k) + " 파동"; } },
  cd: { n: "시간의 룬", v: [0.04, 0.06, 0.09, 0.12, 0.16], d: function (v) { return "이 스킬의 쿨타임 -" + rnP(v) + "%"; } },
  tw: { n: "갈래의 룬", v: [0.4, 0.6, 0.85, 1.2, 1.6], d: function (v, k, g) { return "스킬을 쓰면 가까운 적에게 룬 " + RN_CNT[g - 1] + "발 (모두 맞으면 공격력 ×" + rnX(v, k) + ")"; } },
  hp: { n: "생명의 룬", v: [0.02, 0.03, 0.04, 0.055, 0.07], d: function (v, k) { return "스킬을 쓰면 최대 체력 " + (k ? "" : "약 ") + rnP(v * Math.sqrt(k ? rnW(k) : 1)) + "% 회복"; } },
  lt: { n: "번개의 룬", v: [0.06, 0.09, 0.12, 0.16, 0.2], d: function (v, k) { return "스킬을 쓰면 " + (k ? Math.round(rnW(k) * 2.5) + "초 동안" : "잠깐") + " 공격 속도 · 이동 속도 +" + rnP(v) + "%"; } },
};
var RN_CNT = [3, 3, 3, 4, 5] /* 갈래의 룬 발 수 */,
  RN_R = 150 /* 파동 반지름 */,
  RN_L = ["pw", "wv", "cd", "tw", "hp", "lt"],
  RN_V = [200, 600, 2000, 7000, 25000],
  RN_K = 0; /* 지금 계산하는 피해가 어느 스킬 것인가 (1 Q · 2 E · 3 R) */
/* 피해를 직접 안 주고 버프만 거는 스킬: 힘의 룬은 버프 동안 모든 피해에 40%만 */
var RN_BF = { war: [2, "bz"], nec: [2, "ne2"], hea: [3, "hb3"], ass: [3, "hid3"] },
  RN_BM = 0.4;
RN_L.forEach(function (t) {
  for (var g = 1; g <= 5; g++) {
    var id = "rn_" + t + g;
    ITEMS[id] = {
      n: RN_T[t].n,
      t: "m",
      r: g,
      v: RN_V[g - 1],
      i: "ic_" + id,
      rn: t,
      from: "거꾸로 된 숲 · 별빛 도서관 · 보스 · 엘리트 몬스터",
      d:
        RN_T[t].d(RN_T[t].v[g - 1], 0, g) +
        ". 가방의 [룬] 버튼에서 Q · E · R에 끼워요. 같은 룬 3개는 한 등급 위로 합칠 수 있어요.",
    };
    SPR["ic_" + id] = "img/ic_" + id + ".png";
  }
});
function rnP(v) {
  return Math.round(v * 1000) / 10;
}
function rnX(v, k) {
  return Math.round(v * (k ? rnW(k) : 1) * 100) / 100;
}
function rnParse(id) {
  var m = /^rn_([a-z]{2})([1-5])$/.exec(id || "");
  return m && RN_T[m[1]] ? { t: m[1], g: +m[2], v: RN_T[m[1]].v[+m[2] - 1] } : null;
}
function rnOn() {
  return !(typeof duelOn === "function" && duelOn());
}
/* k번 스킬에 끼운 t 종류 룬의 값 (없으면 0) */
function rnVal(k, t) {
  var e = P.rn && rnParse(P.rn[k]);
  return e && e.t === t && rnOn() ? e.v : 0;
}
function rnLearned(k) {
  return !!P.job && (k === 1 || !!(k === 2 ? P.j2 : P.j3));
}

/* ----- 룬 굴리기 ----- */
// prettier-ignore
var RN_G = { lo: [62, 30, 8, 0, 0], el: [46, 38, 14, 2, 0], mid: [20, 45, 27, 7, 1], nd: [35, 40, 19, 5, 1], gm: [0, 55, 33, 10, 2], hi: [0, 30, 42, 22, 6] };
function runePick(w) {
  var s = 0,
    r = Math.random() * 100,
    g = 0;
  for (; g < 4; g++) if (r < (s += RN_G[w][g])) break;
  return "rn_" + RN_L[(Math.random() * RN_L.length) | 0] + (g + 1);
}
/* 바로 가방으로 (축복 보상) */
function runeRoll(w) {
  var id = runePick(w);
  addItem(id, 1);
  fx.push({
    x: P.x,
    y: P.y - 66,
    t: 3,
    s: "[" + GN[ITEMS[id].r] + "] " + ITEMS[id].n + " 획득!",
    c: FXC[ITEMS[id].r] || "#fff",
  });
  saveNow(true);
}
/* 몬스터 한 번 굴릴 때 나올 확률과 등급표 */
function runeCh(m) {
  var T = MT[m.type];
  if (T.boss) return T.lv >= 1500 ? [0.2, "hi"] : T.lv >= 300 ? [0.14, "mid"] : [0.1, "lo"];
  if (m.nor || T.nor) return null;
  if (GM_F[T.z] || GM_W[T.z]) return [m.elite ? 0.1 : 0.025, "nd"];
  return m.elite && T.lv >= 21 ? [0.06, T.lv >= 241 ? "el" : "lo"] : null;
}

/* ----- 스킬을 썼을 때 ----- */
var rnShots = [];
function rnNorm() {
  /* 직업마다 다른 기본 공격 배율(dm)을 빼서 모든 직업이 비슷한 피해 */
  var k = RN_K;
  RN_K = 0;
  var d = baseDmg() / clsOf().dm;
  RN_K = k;
  return d;
}
function rnCast(k) {
  var e = P.rn && rnParse(P.rn[k]);
  if (!e || !rnOn()) return;
  var w = rnW(k);
  if (e.t === "wv") {
    if (P.safe) return;
    var d = rnNorm() * e.v * w,
      cr = critTake();
    rings.push({ x: P.x, y: P.y + 6, r: RN_R, t: 0.5, T: 0.5, c: "150,190,255", q: 0.6 });
    mobs.slice().forEach(function (m) {
      if (m.dead || m.hide || m.pvp || aimOff(m)) return;
      var R = RN_R + mobBR(m);
      if (!(BHB[m.type] ? bHit(m, P.x, P.y - 8, RN_R) : inEll(m.x, m.y, P.x, P.y + 6, R, R * 0.7))) return;
      pfxCrit = cr;
      hitMob(m, Math.round(d), 6);
    });
    mobs = mobs.filter(function (m) {
      return !m.dead;
    });
  } else if (e.t === "tw") {
    if (P.safe) return;
    var n = RN_CNT[e.g - 1],
      a0 = Math.atan2(P.face.y, P.face.x);
    for (var i = 0; i < n; i++) {
      var dd = (rnNorm() * e.v * w) / n;
      rnShots.push({
        x: P.x,
        y: P.y - 14,
        a: a0 + (i - (n - 1) / 2) * 0.7,
        t: 1.6,
        d: Math.round(dd),
        cr: critTake(),
        i: i,
        k: P.rn[k],
      });
    }
  } else if (e.t === "hp") {
    var h = Math.round(P.max * Math.min(0.25, e.v * Math.sqrt(w)));
    if (P.hp < P.max)
      fx.push({ x: P.x, y: P.y - 30, t: 1, s: "+" + Math.min(h, Math.round(P.max - P.hp)), c: "#7fe08a" });
    P.hp = Math.min(P.max, P.hp + h);
  } else if (e.t === "lt") {
    P.rnl = Math.max(P.rnl || 0, w * 2.5);
    P.rnv = e.v;
  }
}
/* 갈래 룬: 가까운 적을 번갈아 골라 따라감 */
function rnStep(dt) {
  if (P.rnl > 0) P.rnl -= dt;
  if (!rnShots.length) return;
  var L = mobs
    .filter(function (m) {
      return !m.dead && !m.hide && !m.pvp && !aimOff(m) && aimDist(m, P.x, P.y) < 420;
    })
    .sort(function (a, b) {
      return aimDist(a, P.x, P.y) - aimDist(b, P.x, P.y);
    })
    .slice(0, 5);
  rnShots = rnShots.filter(function (s) {
    s.t -= dt;
    if (s.t <= 0) return false;
    if (!s.m || s.m.dead || s.m.hide) s.m = L.length ? L[s.i % L.length] : null;
    if (s.m) {
      var b = BHB[s.m.type],
        ty = b ? s.m.y - b[2] : mobCY(s.m),
        da = Math.atan2(ty - s.y, s.m.x - s.x) - s.a;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      s.a += Math.max(-13 * dt, Math.min(13 * dt, da));
      if (b ? bHit(s.m, s.x, s.y, 10) : Math.hypot(s.m.x - s.x, ty - s.y) < 14 + mobBR(s.m)) {
        pfxCrit = s.cr;
        hitMob(s.m, s.d, 0);
        return false;
      }
    }
    s.x += Math.cos(s.a) * 360 * dt;
    s.y += Math.sin(s.a) * 360 * dt;
    return true;
  });
  mobs = mobs.filter(function (m) {
    return !m.dead;
  });
}
function rnDraw() {
  if (!rnShots.length) return;
  g.save();
  rnShots.forEach(function (s) {
    var im = lootIm(s.k);
    for (var j = 3; j >= 0; j--) {
      var x = s.x - Math.cos(s.a) * j * 9,
        y = s.y - Math.sin(s.a) * j * 9,
        r = 22 - j * 4;
      g.globalAlpha = j ? 0.34 - j * 0.08 : 1;
      if (im && im.naturalWidth) g.drawImage(im, Math.round(x - r / 2), Math.round(y - r / 2), r, r);
    }
  });
  g.restore();
}

/* ----- 원래 함수에 끼우기 ----- */
var rnCd0 = skCdMax;
/* 쿨이 긴 스킬일수록 한 번 효과가 큼: 쿨 5초 = 1배 · 12초 2.4 · 30초 6 */
function rnW(k) {
  return P.job ? rnCd0(k) / 5 : [0, 1, 2.4, 6][k];
}
(function () {
  var am = atkMul,
    at = attack,
    sm = spdMul,
    up = update,
    t0 = drawSDTop,
    ro = rollDropsOnce,
    ss = snapSave,
    as = applySave,
    bt = j2BuffTxt,
    ap = ciAps,
    hud = j2Hud;
  function ctx(k, f) {
    return function () {
      var o = RN_K;
      RN_K = k;
      try {
        return f.apply(this, arguments);
      } finally {
        RN_K = o;
      }
    };
  }
  function cast(k, f, key) {
    f = ctx(k, f);
    return function () {
      var c0 = P[key];
      f();
      if (P[key] > c0 && P[key] > 0) rnCast(k);
    };
  }
  skCdMax = function (k) {
    return rnCd0(k) * (1 - rnVal(k, "cd"));
  };
  skill = cast(1, skill, "sk");
  skill2 = cast(2, skill2, "sk2");
  skill3 = cast(3, skill3, "sk3");
  /* 나중에 피해가 들어가는 것들 */
  ascHit = ctx(2, ascHit);
  necSlash = ctx(1, necSlash);
  necSlam = ctx(3, necSlam);
  grdBoom = ctx(1, grdBoom);
  j3Tick = ctx(3, j3Tick);
  grdTick = ctx(3, grdTick);
  atkMul = function () {
    var x = am(),
      b = RN_BF[P.job];
    if (RN_K) x *= 1 + rnVal(RN_K, "pw");
    if (b && P[b[1]] > 0) x *= 1 + rnVal(b[0], "pw") * RN_BM;
    return x;
  };
  attack = function () {
    var c0 = P.cd;
    at();
    if (P.cd > c0 && P.rnl > 0 && rnOn()) P.cd /= 1 + P.rnv;
  };
  ciAps = function () {
    return ap() * (P.rnl > 0 && rnOn() ? 1 + P.rnv : 1);
  };
  spdMul = function () {
    return sm() * (P.rnl > 0 && rnOn() ? 1 + P.rnv : 1);
  };
  update = function (dt) {
    up(dt);
    rnStep(Math.min(dt, 0.1));
  };
  drawSDTop = function () {
    t0.apply(this, arguments);
    rnDraw();
  };
  rollDropsOnce = function (m, cnt) {
    ro(m, cnt);
    var c = runeCh(m);
    if (c && Math.random() < c[0]) dropLoot(m, runePick(c[1]), cnt.n++);
  };
  j2BuffTxt = function () {
    return bt() + (P.rnl > 0 ? "⚡ 번개 룬 +" + rnP(P.rnv) + "% " + Math.ceil(P.rnl) + "초  " : "");
  };
  snapSave = function () {
    var s = ss();
    if (!P.rn || !(P.rn[1] || P.rn[2] || P.rn[3])) return s;
    var o = JSON.parse(s);
    o.rn = P.rn;
    return JSON.stringify(o);
  };
  applySave = function (sv) {
    as(sv);
    P.rn = {};
    P.rnl = 0;
    [1, 2, 3].forEach(function (k) {
      var id = sv && sv.rn && sv.rn[k];
      if (rnParse(id)) P.rn[k] = id;
    });
  };
  /* 스킬 버튼 구석에 끼운 룬 */
  var pin = {};
  j2Hud = function () {
    hud();
    [1, 2, 3].forEach(function (k) {
      var b = $(k === 1 ? "skl" : "skl" + k),
        id = (P.rn && rnParse(P.rn[k]) && P.rn[k]) || "",
        im = pin[k];
      if (!b || (!im && !id)) return;
      if (!im) {
        im = pin[k] = new Image();
        im.className = "rnpin";
        im.alt = "";
      }
      if (im._id !== id) {
        im._id = id;
        if (id) im.src = SPR["ic_" + id];
      }
      setDisp(im, id ? "block" : "none");
      if (im.parentNode !== b) b.appendChild(im);
    });
  };
})();

/* ----- 룬 창 ----- */
var rnEl = document.createElement("div"),
  rnSel = "";
rnEl.id = "runew";
rnEl.innerHTML =
  '<button id="rnx" class="wx" aria-label="닫기">×</button><h2><span>스킬 룬</span></h2><div id="rnb"></div>';
$("shop").parentNode.appendChild(rnEl);
function runeShow(on) {
  setDisp(rnEl, on ? "block" : "none");
  if (on) {
    if (!(P.inv[rnSel] > 0)) rnSel = "";
    runeRender();
  }
}
function runeToggle() {
  runeShow(rnEl.style.display !== "block");
}
function rnTxt(id, k) {
  var e = rnParse(id);
  return RN_T[e.t].d(e.v, k, e.g);
}
function rnName(id) {
  return '<b style="color:' + rcol(ITEMS[id].r) + '">[' + GN[ITEMS[id].r] + "] " + ITEMS[id].n + "</b>";
}
function rnSkName(k) {
  return k === 1 ? JOBS[P.job].s : k === 2 ? J2_INFO[P.job][0] : J3_INFO[P.job][0];
}
function runeRender() {
  var h = '<div class="rnsl">';
  [1, 2, 3].forEach(function (k) {
    var id = P.rn && P.rn[k],
      ok = rnLearned(k),
      ic = P.job && SPR[k === 1 ? JOBS[P.job].ic : (k === 2 ? "j2_ic_" : "j3_ic_") + P.job];
    h +=
      '<button data-rs="' +
      k +
      '"' +
      (ok ? "" : " disabled") +
      ' class="' +
      (id ? "on r" + ITEMS[id].r : "") +
      '"><span class="rnk">' +
      kbL("sk" + k) +
      "</span>" +
      (ic ? '<img class="rns" src="' + ic + '" alt="">' : "") +
      (id ? '<img class="rnr" src="' + SPR["ic_" + id] + '" alt="">' : '<i class="rnr"></i>') +
      "<small>" +
      (id
        ? rnTxt(id, k) + "<em>눌러서 빼기</em>"
        : ok
          ? "비어 있음"
          : ["", "전직하면 열려요", "2차 스킬을 배우면 열려요", "궁극기를 배우면 열려요"][k]) +
      "</small></button>";
  });
  h += "</div>";
  var L = Object.keys(P.inv)
    .filter(function (id) {
      return P.inv[id] > 0 && rnParse(id);
    })
    .sort(function (a, b) {
      return ITEMS[b].r - ITEMS[a].r || RN_L.indexOf(ITEMS[a].rn) - RN_L.indexOf(ITEMS[b].rn);
    });
  h += '<div class="rnl">';
  L.forEach(function (id) {
    h +=
      '<button data-ri="' +
      id +
      '" class="it2 r' +
      ITEMS[id].r +
      (id === rnSel ? " sel" : "") +
      '" title="' +
      ITEMS[id].n +
      '"><img src="' +
      SPR["ic_" + id] +
      '" alt=""><i>' +
      P.inv[id] +
      "</i></button>";
  });
  h += "</div>";
  if (rnSel && P.inv[rnSel] > 0) {
    var e = rnParse(rnSel);
    h +=
      '<div class="rnd"><p>' +
      rnName(rnSel) +
      " <span>" +
      P.inv[rnSel] +
      "개</span></p><p>" +
      rnTxt(rnSel, 0) +
      '</p><div class="ib">';
    [1, 2, 3].forEach(function (k) {
      if (rnLearned(k))
        h += '<button class="ibtn" data-re="' + k + '">' + kbL("sk" + k) + "에 끼우기</button>";
    });
    if (e.g < 5)
      h +=
        '<button class="ibtn" data-rm="1"' +
        (P.inv[rnSel] >= 3 ? "" : " disabled") +
        ">3개 합쳐서 [" +
        GN[e.g + 1] +
        "] 만들기</button>";
    h += "</div></div>";
  } else
    h +=
      '<p class="mt">' +
      (L.length
        ? "룬을 눌러 고르세요. 같은 룬 3개는 한 등급 위로 합칠 수 있어요."
        : "아직 룬이 없어요. 거꾸로 된 숲 · 별빛 도서관 몬스터, 모든 보스, 크고 붉은 엘리트 몬스터가 떨어뜨려요.") +
      "</p>";
  h += '<p class="mt">결투에서는 룬이 꺼져요.</p>';
  $("rnb").innerHTML = h;
}
/* 룬 하나를 가방에서 빼기 */
function rnTake(id, n) {
  P.inv[id] -= n;
  if (!(P.inv[id] > 0)) delete P.inv[id];
}
function runeEquip(id, k) {
  if (!rnParse(id) || !(P.inv[id] > 0) || !rnLearned(k)) return;
  if (!P.rn) P.rn = {};
  var o = P.rn[k];
  rnTake(id, 1);
  P.rn[k] = id;
  if (o) addItem(o, 1);
}
function runeMerge(id) {
  var e = rnParse(id);
  if (!e || e.g >= 5 || !(P.inv[id] >= 3)) return "";
  rnTake(id, 3);
  var u = "rn_" + e.t + (e.g + 1);
  addItem(u, 1);
  return u;
}
rnEl.addEventListener("click", function (ev) {
  var b = ev.target.closest("button");
  if (!b) return;
  b.blur();
  if (b.id === "rnx") return runeShow(false);
  var s = +b.getAttribute("data-rs"),
    i = b.getAttribute("data-ri"),
    q = +b.getAttribute("data-re");
  if (i) rnSel = rnSel === i ? "" : i;
  else {
    if (s && P.rn && P.rn[s]) {
      addItem(P.rn[s], 1);
      delete P.rn[s];
    } else if (q) runeEquip(rnSel, q);
    else if (b.getAttribute("data-rm")) {
      var u = runeMerge(rnSel);
      if (u && !(P.inv[rnSel] > 0)) rnSel = u;
      if (u) pfx("lvup", P.x, P.y + 12, { follow: 1 });
    } else return;
    saveNow(true);
  }
  runeRender();
});
/* 가방 창의 "룬" 버튼 */
(function () {
  var r0 = renderInv;
  renderInv = function () {
    r0();
    if ($("invrune")) return;
    var b = document.createElement("button");
    b.id = "invrune";
    invEl.querySelector("h2").insertBefore(b, $("invpet"));
    b.textContent = "룬";
    b.addEventListener("click", function () {
      b.blur();
      toggleInv();
      runeShow(true);
    });
  };
})();
