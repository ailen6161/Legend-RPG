"use strict";
/* ===== 퀘스트 목록 창 (P 키 / 오른쪽 두루마리 버튼) =====
   야영지마다 지금 맡고 있는 퀘스트(QD·QPK, core.js)의 진행도와 보상을 두루마리 안에 보여 준다.
   그림: img/ui_quest.png(버튼), img/ui_qscroll.png(창 배경) — 원본 assets-src/quest-*.{webp,png} */
var QL_LV = { a: 1, b: 10, c: 20, d: 40 },
  QL_ZN = { a: "초록 슬라임 초원", b: "고블린 숲", c: "스켈레톤 던전", d: "골렘 유적" },
  QL_NPC = { a: "촌장 고르만", b: "토벌대장 브락", c: "묘지기 에단", d: "유적 관리인 로웬" },
  qlEl = $("qlog"),
  qlTimer = 0;
/* 맡고 있는 퀘스트: 그 사냥터 레벨에 닿았거나, 이미 진행한 기록이 있는 곳 */
function qlActive(k) {
  return P.lv >= QL_LV[k] || qIdx(k) > 0 || qKills(k) > 0;
}
function qlRender() {
  var h = "",
    n = 0,
    ready = 0;
  Object.keys(QD).forEach(function (k) {
    if (!qlActive(k)) return;
    var d = QD[k],
      q = d.list[qIdx(k)],
      c = Math.min(qKills(k), q.n),
      ok = c >= q.n;
    n++;
    if (ok) ready++;
    h +=
      '<div class="qlq' +
      (ok ? " ok" : "") +
      '"><div class="qlt"><b>' +
      q.t +
      "</b><small>" +
      QL_ZN[k] +
      "</small></div><p>" +
      d.lbl +
      " " +
      q.n +
      "마리 처치</p>" +
      '<div class="qlbar"><i style="width:' +
      (c / q.n) * 100 +
      '%"></i><span>' +
      c +
      " / " +
      q.n +
      "</span></div><p class=\"qlr\">보상 " +
      q.g +
      "G · EXP " +
      q.x +
      "</p>" +
      (ok ? '<p class="qlgo">완료! 야영지의 ' + QL_NPC[k] + "에게 가세요</p>" : "") +
      "</div>";
  });
  if (!n) h = '<p class="qlnone">맡고 있는 퀘스트가 없어요.</p>';
  $("qlbody").innerHTML = h;
  $("qlsum").textContent = n ? "진행 중 " + n + "개" + (ready ? " · 완료 " + ready + "개" : "") : "";
  $("qlbtn").classList.toggle("has", ready > 0);
}
function toggleQLog(on) {
  var show = on === undefined ? qlEl.style.display !== "block" : on;
  qlEl.style.display = show ? "block" : "none";
  clearInterval(qlTimer);
  if (show) {
    qlRender();
    qlTimer = setInterval(qlRender, 500);
  }
}
$("qlbtn").addEventListener("click", function () {
  this.blur();
  toggleQLog();
});
$("qlclose").addEventListener("click", function () {
  toggleQLog(false);
});
/* 완료할 수 있는 퀘스트가 생기면 버튼에 느낌표 */
setInterval(function () {
  if (qlEl.style.display !== "block") qlRender();
}, 1000);
