"use strict";
/* 대장간: 장비 강화 재료·확률·강화 연출 (core.js에서 옮김: core.js 바로 다음에 로드) */
/* ===== 강화 재료 ===== SM_Q: 단계(+1~+10)별 개수 (b 기본 · j 종류 · r 귀한). 재료 종류는 아래 smMats */
var SM_Q = {
  b: [1, 2, 3, 3, 4, 5, 5, 7, 8, 10],
  j: [0, 0, 0, 1, 1, 2, 2, 3, 3, 5],
  r: [0, 0, 0, 0, 0, 0, 1, 1, 2, 3],
};
/* 강화 재료는 그 장비가 나오는 지역(또는 그 아래 지역) 것만 (유저 요청: "레벨대에 안 맞아서 못 구함").
   SM_ZONE: 지역 순서(낮은 레벨부터) [대표 몬스터, 흔한 재료, 귀한 재료, 보스 전리품].
   장비의 지역 = 그 장비를 떨어뜨리는 몬스터 중 가장 낮은 지역(보스는 보스방이 있는 지역으로 봄).
   상점·뽑기 일반 장비(w_/a_/x_)는 등급으로: 1 초록 · 2 파랑 · 3 빨강 · 4 고블린 · 5 칼 고블린.
   기본 = 그 지역 흔한 재료, 종류(+4~) = 한 단계 아래 지역 귀한 재료, 귀한(+7~) = 그 지역 귀한 재료, +10 = 그 지역 보스 전리품. */
// prettier-ignore
var SM_ZONE = [
  ["slime", "slime_jelly", "slime_core", "king_crown"],
  ["bslime", "jelly_blue", "core_blue", "king_crown"],
  ["rslime", "jelly_red", "core_red", "king_crown"],
  ["goblin", "goblin_tooth", "goblin_leather", "gb_helm"],
  ["gknife", "blade_broken", "cloth_poison", "gb_helm"],
  ["orc", "tusk_orc", "iron_chunk", "gb_helm"],
  ["skel", "bone_shard", "wraith_dust", "lich_skull"],
  ["archer", "arrowhead", "bowstring", "lich_skull"],
  ["sgiant", "bone_giant", "marrow_giant", "lich_skull"],
  ["golem1", "moss_stone", "granite_heart", "boss_crystal"],
  ["golem2", "rune_shard", "obsidian_core", "boss_crystal"],
  ["golem3", "shard_crack", "crys_crack", "boss_crystal"],
  ["lslime", "ls_m1", "ls_m2", "dr_m1"],
  ["lhound", "lh_m1", "lh_m2", "dr_m1"],
  ["lbeast", "lr_m1", "lr_m2", "dr_m1"],
  ["lgolem", "lm_m1", "lm_m2", "dr_m1"],
  ["lgarg", "lw_m1", "lw_m2", "dr_m1"],
  ["lreaper", "lp_m1", "lp_m2", "dr_m1"],
  ["ldr", "dr_m1", "dr_m2", "dr_m3"],
  /* 산 · 바다: +10 = 그 차원 보스 재료(거인왕의 서리 조각 · 크라켄 촉수). 바위 멧돼지의 한 단계 아래 = 용암 사신 (2026.12.20 레벨 순서로) */
  ["mboar", "mw_m1", "mw_m2", "fz_m1", "lreaper"],
  ["mgoat", "mk_m1", "mk_m2", "fz_m1"],
  ["mminer", "mg_m1", "mg_m2", "fz_m1"],
  ["mspider", "ms_m1", "ms_m2", "fz_m1"],
  ["myeti", "my_m1", "my_m2", "fz_m1"],
  ["mgriff", "mf_m1", "mf_m2", "fz_m1"],
  ["migiant", "fz_m1", "fz_m2", "fz_m3", "mgriff"],
  ["ocrab", "oc_m1", "oc_m2", "ab_m1", "mgriff"],
  ["ojelly", "oj_m1", "oj_m2", "ab_m1"],
  ["opirate", "op_m1", "op_m2", "ab_m1"],
  ["omaid", "om_m1", "om_m2", "ab_m1"],
  ["oangler", "oa_m1", "oa_m2", "ab_m1"],
  ["otrident", "ot_m1", "ot_m2", "ab_m1"],
  ["okraken", "ab_m1", "ab_m2", "ab_m3", "otrident"],
  /* 천공의 섬 (5번째 칸 = 한 단계 아래 지역: 구름 정령 섬은 삼지창 기사, 수호룡은 아기 수정 용 — 바로 앞 줄이 드래곤이라) */
  ["scloud", "sc_m1", "sc_m2", "gd_m1", "otrident"],
  ["sharpy", "sh_m1", "sh_m2", "gd_m1"],
  ["streant", "st_m1", "st_m2", "gd_m1"],
  ["swind", "sv_m1", "sv_m2", "gd_m1"],
  ["sangel", "an_m1", "an_m2", "gd_m1"],
  ["swyrm", "sy_m1", "sy_m2", "gd_m1"],
  ["sdr", "gd_m1", "gd_m2", "gd_m3", "swyrm"],
  /* 거꾸로 된 숲 · 별빛 도서관 */
  ["fspore", "fs_m1", "fs_m2", "yt_m1", "swyrm"],
  ["fvine", "fv_m1", "fv_m2", "yt_m1"],
  ["fmoth", "fm_m1", "fm_m2", "yt_m1"],
  ["froot", "fg_m1", "fg_m2", "yt_m1"],
  ["ftree", "yt_m1", "yt_m2", "yt_m3", "froot"],
  ["wghost", "wg_m1", "wg_m2", "kb_m1", "froot"],
  ["wgolem", "wo_m1", "wo_m2", "kb_m1"],
  ["wlibr", "wl_m1", "wl_m2", "kb_m1"],
  ["wbook", "kb_m1", "kb_m2", "kb_m3", "wlibr"],
],
  SM_BOSSZ = { sking: "slime", gbk: "goblin", gbmin: "goblin", lich: "skel", skmin: "skel", boss: "golem2", ldr: "ldr", sdr: "sdr", migiant: "migiant", okraken: "okraken", ftree: "ftree", wbook: "wbook" },
  SM_GENZ = { 1: "slime", 2: "bslime", 3: "rslime", 4: "goblin", 5: "gknife" },
  smZCache = {};
function smZoneIdx(id) {
  if (id in smZCache) return smZCache[id];
  var best = -1,
    it = ITEMS[id];
  function zi(mob) {
    var k = SM_BOSSZ[mob] || mob;
    for (var i = 0; i < SM_ZONE.length; i++) if (SM_ZONE[i][0] === k) return i;
    return -1;
  }
  if (it.pz) return (smZCache[id] = Math.max(0, zi(it.pz))); /* 빠칭코 "행운의 …" = 원래 장비와 같은 재료 */
  for (var mob in DROPS)
    DROPS[mob].forEach(function (d) {
      if (d[0] !== id) return;
      var i = zi(mob);
      if (i >= 0 && (best < 0 || i < best)) best = i;
    });
  /* 네크로맨서 낫(nc_<몬스터>)은 DROPS에 없고 fitWeapon이 바꿔 주는 것 → 이름에 붙은 몬스터의 지역.
     빠뜨렸더니 모든 낫이 칼 고블린 재료를 달라고 했음 (유저 2026.12.24) */
  if (best < 0 && id.indexOf("nc_") === 0) best = zi(id.slice(3));
  if (best < 0) best = zi(SM_GENZ[Math.max(1, Math.min(5, it.r | 0))]);
  return (smZCache[id] = best < 0 ? 0 : best);
}
function smMats(id, n) {
  var m = {},
    i = n - 1,
    zi = smZoneIdx(id),
    z = SM_ZONE[zi],
    lo = SM_ZONE[Math.max(0, zi - 1)];
  if (z[4])
    SM_ZONE.forEach(function (r) {
      if (r[0] === z[4]) lo = r;
    });
  function add(k, c) {
    if (c > 0 && ITEMS[k]) m[k] = (m[k] || 0) + c;
  }
  add(z[1], SM_Q.b[i]);
  add(lo[2], SM_Q.j[i]);
  add(z[2], SM_Q.r[i]);
  if (n === 10) add(z[3], 1);
  return m;
}
/* 강화할 장비 칸: 무기(w) · 머리 · 몸 · 발 · 반지 · 목걸이 */
var SM_SLOTS = ["w", "head", "body", "feet", "ring", "neck"],
  smSel = "w",
  smBusy = false;
function smIdOf(k) {
  return k === "w" ? P.eqW : P.eq[k];
}
/* 실패 보정 (유저 선택 "실패 보정 추가"): 실패할 때마다 그 장비의 다음 시도 확률 +SM_PITY%p, 성공하면 0 */
var SM_PITY = 5;
function smPity(id) {
  if (!P.smp) P.smp = {};
  return (id && P.smp[id]) | 0;
}
function smInfo() {
  var id = smIdOf(smSel),
    l = id ? P.enh[id] | 0 : 0,
    n = l + 1,
    pb = smPity(id);
  return {
    id: id,
    l: l,
    n: n,
    cost: (100 + 50 * (n - 1)) * 10 /* 유저 "강화 골드 10배" */,
    ch: Math.min(100, 110 - 10 * n + pb),
    pb: pb,
    mats: id && n <= 10 ? smMats(id, n) : {},
  };
}
/* 강화 전 → 후 수치 (예: "공격력 34 → 38") */
function smGain(id, n) {
  var it = ITEMS[id],
    fs = it.t === "w" ? ["b"] : it.t === "a" ? ["df"] : [it.ak ? "ak" : "hl", "mr"];
  return fs
    .map(function (f) {
      var u = STN[f][1];
      return STN[f][0] + " " + enhStat(id, f) + u + " → <b>" + enhStat(id, f, n) + u + "</b>";
    })
    .join("<br>");
}
function renderSmith() {
  var q = smInfo(),
    it = q.id && ITEMS[q.id],
    h =
      '<div class="smh"><img src="' +
      SPR.fire +
      '" alt=""><img class="anv" src="' +
      SPR.anvil +
      '" alt=""></div><div class="smtabs">';
  SM_SLOTS.forEach(function (k) {
    var id = smIdOf(k),
      ti = id && ITEMS[id];
    h +=
      '<button class="smt' +
      (k === smSel ? " on" : "") +
      (ti ? " r" + ti.r : " emp") +
      '" data-sm="' +
      k +
      '" aria-label="' +
      (k === "w" ? "무기" : SLOTN[k]) +
      '"><small>' +
      (k === "w" ? "무기" : SLOTN[k]) +
      "</small>" +
      (ti ? iconHtml(ti) + (P.enh[id] ? "<em>+" + P.enh[id] + "</em>" : "") : "<span>-</span>") +
      "</button>";
  });
  h += "</div>";
  var nm = smSel === "w" ? "무기" : SLOTN[smSel];
  if (!it)
    h += '<p class="mt">장착한 ' + josa(nm, "이", "가") + " 없어요. 가방에서 장착한 뒤 찾아오세요.</p>";
  else if (q.l >= 10)
    h +=
      '<div class="smw"><div class="smi">' +
      iconHtml(it) +
      '</div><div><b style="color:' +
      rcol(it.r) +
      '">' +
      it.n +
      " +10</b><p>최대 강화예요!</p><p>" +
      stTxt(it, q.id) +
      "</p></div></div>";
  else {
    var ok = P.gold >= q.cost && !smBusy,
      ml = "";
    Object.keys(q.mats).forEach(function (k) {
      var have = P.inv[k] | 0,
        need = q.mats[k];
      if (have < need) ok = false;
      ml +=
        '<li style="color:' +
        (have >= need ? "inherit" : "#b3261e") +
        '">' +
        ITEMS[k].n +
        " " +
        have +
        "/" +
        need +
        (ITEMS[k].from ? " <small>(" + ITEMS[k].from + ")</small>" : "") +
        "</li>";
    });
    h +=
      '<div class="smw"><div class="smi">' +
      iconHtml(it) +
      '</div><div><b style="color:' +
      rcol(it.r) +
      '">' +
      it.n +
      " +" +
      q.l +
      "</b><p>다음 단계 +" +
      q.n +
      '</p><p class="smup">' +
      smGain(q.id, q.n) +
      "</p><p>성공 확률 <b>" +
      q.ch +
      "%</b>" +
      (q.pb ? ' <small style="color:#2e7d32">(실패 보정 +' + q.pb + "%)</small>" : "") +
      ' · 비용 <i class="coin"></i><b style="color:' +
      (P.gold >= q.cost ? "inherit" : "#b3261e") +
      '">' +
      q.cost +
      "</b></p>" +
      (ml ? "<p>필요 재료</p><ul>" + ml + "</ul>" : "") +
      '</div></div><button id="smgo" class="upb"' +
      (ok ? "" : " disabled") +
      ' aria-label="강화"><img src="' +
      SPR.btn_up +
      '" alt="UPGRADE"></button>';
  }
  h +=
    '<div class="smm">' +
    smMsg +
    '</div><p class="mt">무기·방어구·장신구 모두 장착 중인 것을 강화해요. 실패하면 골드와 재료만 사라져요.</p>';
  $("smbody").innerHTML = h;
  $("smg").innerHTML = '<i class="coin"></i>' + P.gold;
}
function toggleSmith() {
  var sm = $("smith");
  if (smBusy) return;
  smMsg = "";
  sm.style.display = sm.style.display === "block" ? "none" : "block";
  renderSmith();
}
$("smbtn").addEventListener("click", toggleSmith);
$("smclose").addEventListener("click", function () {
  if (smBusy) return; /* 망치질 중에는 못 닫음 (결과를 꼭 보게) */
  $("smith").style.display = "none";
});
/* 강화 연출: 망치 3번 내려침(불꽃) → 성공/실패 글자. 결과는 누를 때 정하고, 연출이 끝나면 보여 준다 */
var SM_ANIM = 1500;
function smPlay(ok, done) {
  var box = $("smfx");
  box.className = "";
  box.innerHTML =
    '<img class="smfh" src="' +
    SPR.sm_hammer +
    '" alt=""><img class="smfs" src="' +
    SPR.sm_spark +
    '" alt=""><img class="smfr" src="' +
    (ok ? SPR.sm_ok : SPR.sm_fail) +
    '" alt="' +
    (ok ? "강화 성공" : "강화 실패") +
    '">';
  /* 모루 위치에 맞춤: 망치는 손잡이 끝(그림 12%,88%)을 축으로 돌고, 머리(70%,30%)가 모루 윗면을 친다 */
  var anv = $("smbody").querySelector(".anv"),
    hm = box.querySelector(".smfh"),
    sp = box.querySelector(".smfs");
  if (anv) {
    var br = box.getBoundingClientRect(),
      ar = anv.getBoundingClientRect(),
      ax = ar.left - br.left + ar.width / 2,
      ay = ar.top - br.top + 4,
      hw = 96,
      hh = (hw * 311) / 288;
    hm.style.left = ax - 80 - hw * 0.12 + "px";
    hm.style.top = ay - hh * 0.88 + "px";
    sp.style.left = ax - 65 + "px";
    sp.style.top = ay - 70 + "px";
  }
  void box.offsetWidth;
  box.className = "go " + (ok ? "ok" : "no");
  /* 연속으로 누르면 앞 판의 지우기 타이머가 새 연출을 중간에 지워서 잘렸다 → 판 번호가 같을 때만 지움 */
  var seq = (smPlay.seq = (smPlay.seq || 0) + 1);
  setTimeout(done, SM_ANIM);
  setTimeout(function () {
    if (smPlay.seq === seq && box.classList.contains("go")) box.className = "";
  }, SM_ANIM + 1300);
}
$("smbody").addEventListener("click", function (e) {
  var tb = e.target.closest("[data-sm]");
  if (tb) {
    if (smBusy) return;
    smSel = tb.getAttribute("data-sm");
    smMsg = "";
    renderSmith();
    return;
  }
  if (!e.target.closest("#smgo") || smBusy) return;
  var q = smInfo();
  if (!q.id || q.l >= 10 || P.gold < q.cost) return;
  for (var k in q.mats) if ((P.inv[k] | 0) < q.mats[k]) return;
  P.gold -= q.cost;
  Object.keys(q.mats).forEach(function (k) {
    P.inv[k] -= q.mats[k];
    if (P.inv[k] <= 0) delete P.inv[k];
  });
  var win = Math.random() * 100 < q.ch,
    nm = ITEMS[q.id].n;
  smBusy = true;
  smMsg = "망치질 중…";
  renderSmith();
  smPlay(win, function () {
    smBusy = false;
    if (win) {
      if (P.eqW === q.id || eqIds().indexOf(q.id) >= 0) P.enh[q.id] = q.n; /* 장착 중인 그 한 개만 */
      delete P.smp[q.id];
      smMsg = "✨ " + nm + " +" + q.n + " 강화 성공!";
      fx.push({ x: P.x, y: P.y - 30, t: 1.4, s: "강화 성공! +" + q.n, c: "#ffe066" });
    } else {
      P.smp[q.id] = smPity(q.id) + SM_PITY;
      smMsg = "💥 강화 실패… 골드와 재료가 사라졌어요. 다음 확률 +" + P.smp[q.id] + "%";
      fx.push({ x: P.x, y: P.y - 30, t: 1.2, s: "강화 실패", c: "#ff8a7a" });
    }
    renderSmith();
    if (typeof saveNow === "function") saveNow(true);
  });
});
