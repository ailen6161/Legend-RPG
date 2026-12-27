"use strict";
/* ===== 퀘스트 목록 창 (P 키 / 오른쪽 두루마리 버튼) =====
   맡은 퀘스트 하나(P.qon, quest-talk.js)의 진행도와, 받을 수 있는 퀘스트를 두루마리 안에 보여 준다.
   그림: img/ui_quest.png(버튼), img/ui_qscroll.png(창 배경) — 원본 assets-src/quest-*.{webp,png} */
var QL_LV = {
    a: 1,
    sb: 21,
    sr: 41,
    b: 61,
    gk: 81,
    go: 101,
    c: 121,
    sa: 141,
    sg: 161,
    d: 181,
    ga: 201,
    gn: 221,
  },
  QL_ZN = {
    a: "초록 슬라임 초원",
    sb: "파랑 슬라임 초원",
    sr: "빨강 슬라임 초원",
    b: "고블린 숲",
    gk: "칼 고블린 숲",
    go: "오크 숲",
    c: "스켈레톤 던전",
    sa: "스켈레톤 궁수 던전",
    sg: "거대 스켈레톤 던전",
    d: "골렘 유적",
    ga: "흑요석 골렘 유적",
    gn: "푸른 균열 골렘 유적",
  },
  qlEl = $("qlog"),
  qlTimer = 0,
  QL_TAB = "f" /* f 사냥터 퀘스트 · d 일일 퀘스트 · a 접속 보상 (js/daily.js) */,
  qlLastH = "";
/* 받을 수 있는 퀘스트: 내 레벨에 맞는 사냥터(그 사냥터 레벨 ~ +39) + 하다 만 곳 */
function qlActive(k) {
  if (QD[k].off || k === P.qon) return false;
  return (P.lv >= QL_LV[k] && P.lv < QL_LV[k] + 40) || qKills(k) > 0;
}
function qlRender() {
  var h = "",
    n = 0,
    ready = 0;
  function row(k, on) {
    var d = QD[k],
      q = d.list[qIdx(k)],
      c = Math.min(qKills(k), q.n),
      ok = on && c >= q.n;
    if (ok) ready++;
    h +=
      '<div class="qlq' +
      (ok ? " ok" : "") +
      (on ? " on" : "") +
      '"><div class="qlt"><b>' +
      q.t +
      "</b><small>" +
      QL_ZN[k] +
      "</small></div><p>" +
      d.lbl +
      " " +
      q.n +
      "마리 처치" +
      (on || !c ? "" : " <small>(" + c + "마리까지 함)</small>") +
      "</p>" +
      (on
        ? '<div class="qlbar"><i style="width:' +
          (c / q.n) * 100 +
          '%"></i><span>' +
          c +
          " / " +
          q.n +
          "</span></div>"
        : "") +
      '<p class="qlr">보상 ' +
      q.g +
      "G · EXP " +
      qXp(k) * XP_GAIN +
      "</p>" +
      (ok
        ? '<p class="qlgo">완료! 야영지의 ' + qNpcName(k) + "에게 가세요</p>"
        : on
          ? '<button class="qlgive" data-qg="1">포기하기</button>'
          : '<p class="qlgo">야영지의 ' + qNpcName(k) + "에게 받아요</p>") +
      "</div>";
  }
  h += '<p class="qlh">맡은 퀘스트 (한 번에 하나)</p>';
  if (P.qon && QD[P.qon]) row(P.qon, 1);
  else h += '<p class="qlnone">맡은 퀘스트가 없어요.</p>';
  h += '<p class="qlh">받을 수 있는 퀘스트</p>';
  Object.keys(QD).forEach(function (k) {
    if (!qlActive(k)) return;
    n++;
    row(k, 0);
  });
  if (!n) h += '<p class="qlnone">지금 받을 수 있는 퀘스트가 없어요.</p>';
  var dr = typeof dqReady === "function" ? dqReady() : 0;
  $("qlbtn").classList.toggle("has", ready + dr > 0);
  if (qlEl.style.display !== "block") return;
  if (QL_TAB === "d" && typeof dqHtml === "function") h = dqHtml();
  else if (QL_TAB === "a" && typeof attHtml === "function") h = attHtml();
  /* 0.5초마다 다시 그려서, 바뀌었을 때만 바꿈 (안 그러면 보상 받기 버튼 누르는 중에 사라짐) */
  if (h !== qlLastH) {
    qlLastH = h;
    $("qlbody").innerHTML = h;
  }
  $("qlsum").textContent =
    QL_TAB === "f"
      ? ready
        ? "완료!"
        : P.qon
          ? "진행 중"
          : ""
      : QL_TAB === "d"
        ? "오늘의 퀘스트"
        : "7일 접속 보상";
  var tb = $("qltabs");
  if (tb)
    [].forEach.call(tb.children, function (b) {
      b.classList.toggle("on", b.getAttribute("data-qt") === QL_TAB);
      b.classList.toggle(
        "has",
        b.getAttribute("data-qt") !== "f" &&
          typeof dqReady === "function" &&
          (b.getAttribute("data-qt") === "a" ? attCan() : dr - (attCan() ? 1 : 0) > 0),
      );
    });
}
$("qltabs").addEventListener("click", function (e) {
  var b = e.target.closest("[data-qt]");
  if (!b) return;
  QL_TAB = b.getAttribute("data-qt");
  qlLastH = "";
  qlRender();
});
$("qlbody").addEventListener("click", function (e) {
  var b = e.target.closest("[data-dq],[data-dqb],[data-att],[data-qg]");
  if (!b) return;
  if (b.hasAttribute("data-qg")) {
    qGiveUp();
    return;
  }
  if (b.hasAttribute("data-dq")) dqClaim(+b.getAttribute("data-dq"));
  else if (b.hasAttribute("data-dqb")) dqBonus();
  else attClaim();
  qlLastH = "";
  qlRender();
});
function toggleQLog(on) {
  var show = on === undefined ? qlEl.style.display !== "block" : on;
  qlEl.style.display = show ? "block" : "none";
  clearInterval(qlTimer);
  if (show) {
    qlLastH = "";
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
