"use strict";
/* ===== 그림 미리 받기 (유저 2026.12.24 "슬슬 렉 걸리던데 최적화 좀 해줘") =====
   그림은 처음 쓸 때 받으므로(core.js lzIm), 구역에 들어가거나 포탈 가까이 가면(PL_NEAR) 그 구역에서 쓸 것
   — 바닥 · 장식 · 몬스터 · 보스 · 떨어지는 아이템 — 을 먼저 받아 둠. 한 구역은 한 번만.
   새 구역 · 새 보스를 만들면: 장식은 trees·DEC, 몬스터는 MT·LVM에서 저절로 찾음. 그 밖의 그림이 있으면 plZone에 한 줄 */
var PL_NEAR = 320,
  PL_SHEET = { boss: "batlas", sking: "sk_atlas", gbk: "gb_atlas", lich: "lk_atlas" },
  PL_MS = 2 /* 한 장면에 받기 시작하는 데 쓰는 시간. 한꺼번에 하면 한 파일 HTML에서 그림을 푸느라 끊겼음 */,
  plQ = [] /* 받을 차례 (그림 이름 · 그림 · 할 일) */,
  plDone = {},
  plT = 0;
/* 이름이 p로 시작하는 그림 모두 */
function plPre(p) {
  Object.keys(IMG).forEach(function (k) {
    if (k.indexOf(p) === 0) plQ.push(k);
  });
}
function plStep() {
  var t = performance.now();
  while (plQ.length && performance.now() - t < PL_MS) {
    var q = plQ.shift();
    if (typeof q === "function") {
      if (q() === false) return void plQ.push(q); /* 아직: 다음 장면에 이어서 */
    } else imgOn(typeof q === "string" ? IMG[q] : q);
  }
}
/* 몬스터 한 종류의 그림 (펫 창도 씀) */
function plMob(t) {
  if (LVM[t]) plPre("lv_" + LVM[t].p + "_");
  if (t === "sdr") plPre("sd_");
  if (PL_SHEET[t]) plQ.push(IMG[PL_SHEET[t]]);
  DFA.forEach(function (A) {
    if (A.t === t) plPre(A.p + "_");
  });
}
function plAll(o) {
  Object.keys(o).forEach(function (k) {
    (Array.isArray(o[k]) ? o[k] : [o[k]]).forEach(function (im) {
      plQ.push(im);
    });
  });
}
function plZone(z) {
  var id = z.id;
  if (plDone[id]) return;
  plDone[id] = 1;
  function at(L, k) {
    return L.filter(function (q) {
      return q.k === id;
    })[0];
  }
  var q = BRZ[id] || DFZ[id] || SKYZ[id] || FDZ[id] || at(SEC_R);
  if (q) imgOn(q.img);
  if (id === "dr") imgOn(DR_IMG);
  if (BR_UN[id]) terPat(BR_UN[id][0], 8, BR_UN[id][1], BR_UN[id][1]);
  var sky = BR_SKY[id] || (TER_Z[id] && TER_Z[id].c);
  if (sky)
    plQ.push(function () {
      return !!terCloud(sky);
    });
  if (id === "l") {
    plAll(LZI);
    plAll(LDI);
  }
  function inZ(x, y) {
    return x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h;
  }
  Object.keys(MT).forEach(function (t) {
    var s = SZ[MT[t].z];
    if (!s || !inZ(s.x + s.w / 2, s.y + s.h / 2)) return;
    plMob(t);
    (DROPS[t] || []).forEach(function (d) {
      var it = ITEMS[d[0]];
      if (it)
        plQ.push(function () {
          lootIm(it);
        });
    });
  });
  [
    [trees, "t"],
    [DEC, "d"],
  ].forEach(function (a) {
    a[0].forEach(function (t) {
      if (t[5] ? t[5] === id : inZ(t[0], t[1])) plQ.push(typeof t[2] === "string" ? t[2] : a[1] + t[2]);
    });
  });
  if (DFZ[id] && /[fw]/.test(DFZ[id].d)) plPre("gm_"); /* 숲 · 도서관 기믹 */
}
(function () {
  var u = update;
  update = function (dt) {
    u(dt);
    if (plQ.length) plStep();
    plT -= dt;
    if (plT > 0) return;
    plT = 0.2;
    plZone(zoneOf(P.x, P.y));
    PORTALS.forEach(function (p) {
      var to = p.dg ? dgSpot(0, 0) : p.to; /* 파티 던전 입구 */
      if (to && !p.off && Math.abs(p.x - P.x) < PL_NEAR && Math.abs(p.y - P.y) < PL_NEAR)
        plZone(zoneOf(to[0], to[1]));
    });
  };
})();
/* 창 틀 · 단추 그림(css의 u4_*.png, 모두 0.2MB 안쪽)을 켜질 때 미리: 안 그러면 창을 처음 열 때 틀 없이 글씨만 보임 */
var plUi = [];
setTimeout(function () {
  Object.keys(PFX_DATA).forEach(function (k) {
    imgOn(IMG["pfx_" + k]); /* 스킬 · 레벨 업 효과 시트 */
  });
  [].forEach.call(document.styleSheets, function (S) {
    var R;
    try {
      R = S.cssRules;
    } catch (e) {
      return; /* 파일로 열면 못 읽는 브라우저도 있음 */
    }
    var see = {};
    (function walk(L) {
      [].forEach.call(L || [], function (r) {
        if (r.cssRules && r.cssRules.length) walk(r.cssRules);
        ((r.style && r.cssText.match(/u4_\w+\.png/g)) || []).forEach(function (f) {
          if (see[f]) return;
          see[f] = 1;
          var im = new Image();
          im.src = "img/" + f;
          plUi.push(im);
        });
      });
    })(R);
  });
}, 900);
