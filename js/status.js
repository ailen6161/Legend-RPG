"use strict";
/* ===== 내 정보 창 (M 키 · 능력치 창의 [내 정보 자세히] 버튼, 유저 2026.12.22 "현재 능력치를 한눈에") =====
   보기만 하는 창(#cinfo). 숫자는 모두 게임이 쓰는 함수에서 가져와서 장비·세트·물약·버프가 그대로 반영된다.
   켜 두면 0.3초마다 갱신. 포인트 찍기는 능력치 창(O). (guardian.js 다음에 로드) */
function ciPct(v, d) {
  return (v * 100).toFixed(d || 0).replace(/\.0+$/, "") + "%";
}
/* 기본 공격 한 대 (치명타 빼고) [최소, 최대] = core baseDmg와 같은 식 */
function ciDmg() {
  var m = atkMul() * clsOf().dm * (P.hid3 > 0 && P.job === "ass" ? J3_ASS.dm : 1),
    b = atkB() + lvAtk() + stAtk();
  return [Math.round((7 + b) * m), Math.round((10 + b) * m)];
}
function ciCrit() {
  return Math.min(1, Math.max(CRIT_CH + setBon("cr"), P.job === "arc" && !P.mv ? ARC_STILL_CR : 0));
}
/* 1초에 몇 번 때리나 = core attack의 P.cd */
function ciAps() {
  return (
    ((P.buf.sp ? P.buf.sp.m : 1) * (1 + setBon("as")) * (P.bz > 0 ? 1.5 : 1) * (P.hb3 > 0 ? J3_HEA_AS : 1)) /
    clsOf().cd
  );
}
/* 맞을 때 실제로 받는 비율 = core hurt (레벨 차이 빼고). k = 방어 계수(일반 DEF_K · 보스 DEF_K_BOSS).
   보스는 내 레벨과 같은 보스 기준 (넘치는 방어는 덜 셈, core.js bossDef) */
function ciTake(k) {
  return (
    ((P.job === "war" ? WAR_DR : 1) * grdDr() * (1 - setBon("dr")) * 100) /
    (100 + (k === DEF_K_BOSS ? bossDef(defTot(), P.lv) : defTot()) * k)
  );
}
function ciRow(n, v, sub) {
  return "<div><span>" + n + "</span><b>" + v + "</b>" + (sub ? "<small>" + sub + "</small>" : "") + "</div>";
}
function ciHtml() {
  var d = ciDmg(),
    cr = ciCrit(),
    aps = ciAps(),
    avg = ((d[0] + d[1]) / 2) * (1 + cr * (CRIT_MUL - 1)),
    N = function (n) {
      return Math.round(n).toLocaleString();
    },
    ex = [],
    need = xpNeed(P.lv),
    ak = accSum("ak") + setBon("ak"),
    h =
      '<div class="cih"><img src="' +
      (P.job ? SPR["ch_" + evCh() + "_front"] : SPR.leo_front) +
      '" alt=""><div><b>' +
      myName.replace(/[<>&]/g, "") +
      "</b><span>Lv." +
      P.lv +
      " · " +
      jobNm() +
      "</span><small>경험치 " +
      (P.lv >= LV_MAX ? "최고 레벨" : ciPct(Math.min(1, P.xp / need), 1)) +
      '</small></div><div class="cip"><small>기본 공격 1초 피해</small><b>' +
      N(avg * aps) +
      "</b><small>한 마리 기준</small></div></div>";
  h += '<div class="cig"><h4>공격</h4>';
  h += ciRow("한 대 피해", N(d[0]) + " ~ " + N(d[1]));
  h += ciRow("치명타 피해", N(d[0] * CRIT_MUL) + " ~ " + N(d[1] * CRIT_MUL));
  h += ciRow(
    "치명타 확률",
    ciPct(cr, 1),
    P.job === "arc" ? "서서 쏠 때 50%" : P.job === "ass" ? "스킬 · 은신 중 +" + ciPct(ASS_SK_CR) : "",
  );
  h += ciRow("공격 속도", "초당 " + aps.toFixed(2) + "번");
  h += ciRow("무기 공격력", N(atkB()));
  h += ciRow("레벨 공격력", "+" + N(lvAtk()));
  h += ciRow("능력치 공격력", "+" + stAtk());
  h += ciRow("장비 공격 보너스", "+" + ciPct(ak, 1));
  h += "<h4>방어</h4>";
  h += ciRow("체력", N(P.hp) + " / " + N(P.max));
  h += ciRow("방어력", N(defTot()));
  h += ciRow("받는 피해 감소", ciPct(1 - ciTake(DEF_K), 1), "사냥터 · 결투");
  h += ciRow("받는 피해 감소", ciPct(1 - ciTake(DEF_K_BOSS), 1), "내 레벨 보스");
  if (P.job === "ass") h += ciRow("회피", ciPct(ASS_EV));
  h += ciRow("체력 재생", "초당 " + ciPct(regenRate(), 1), regenWait().toFixed(1) + "초 뒤부터 · 결투 제외");
  if (setBon("bi")) h += ciRow("화상", "면역");
  h += "<h4>그 밖에</h4>";
  h += ciRow("마나", N(P.mp) + " / " + N(P.mm));
  if (P.job) {
    h += ciRow("마나 회복", "초당 " + mpRegen().toFixed(1));
    h += ciRow(
      [kbL("sk1")].concat(P.j2 ? kbL("sk2") : [], P.j3 ? kbL("sk3") : []).join("·") + " 마나",
      skCost() + (P.j2 ? " · " + j2Cost() : "") + (P.j3 ? " · " + j3Cost() : ""),
    );
    h += ciRow("스킬 유지", ciPct(mpKeep()), "쿨마다 1분");
  }
  h += ciRow("펫", petTxt());
  h += ciRow("이동 속도", "×" + spdMul().toFixed(2));
  h += ciRow("회복 효과", "×" + healMul().toFixed(2));
  h += ciRow("경험치", "×" + Math.round(xpMul() * 100) / 100);
  h += ciRow("골드 획득", "+" + ciPct(setBon("gd"), 1));
  h += "</div>";
  Object.keys(SETS).forEach(function (s) {
    var n = setCnt(s);
    if (n < 2) return;
    ex.push(
      "<li><b>" +
        SETS[s].n +
        " " +
        n +
        "개</b> " +
        setBonTxt(SETS[s].b2) +
        (n >= 3 ? ", " + setBonTxt(SETS[s].b3) : "") +
        "</li>",
    );
  });
  h +=
    '<div class="cis"><h4>세트 효과</h4><ul>' +
    (ex.join("") || "<li>없음 (같은 세트 2개부터)</li>") +
    "</ul></div>";
  return h;
}
function ciOn() {
  return $("cinfo").style.display === "block";
}
function renderInfo() {
  setH("cibody", ciHtml()); /* 바뀐 때만 씀 */
}
function toggleInfo(on) {
  if (on === undefined) on = !ciOn();
  if (on) $("stat").style.display = "none"; /* 같은 자리라 겹치지 않게 */
  $("cinfo").style.display = on ? "block" : "none";
  if (on) renderInfo();
}
$("ciclose").addEventListener("click", function () {
  this.blur();
  toggleInfo(false);
});
(function () {
  var t0 = toggleStat,
    r0 = renderStat;
  toggleStat = function () {
    toggleInfo(false);
    t0();
  };
  renderStat = function () {
    r0();
    $("stbody").insertAdjacentHTML(
      "beforeend",
      '<button id="stinfo">내 정보 자세히' +
        (document.body.classList.contains("touch") ? "" : " (" + kbL("info") + ")") +
        "</button>",
    );
  };
  $("stbody").addEventListener("click", function (e) {
    if (e.target.closest("#stinfo")) toggleInfo(true);
  });
  setInterval(function () {
    if (started && ciOn()) renderInfo();
  }, 300);
})();
