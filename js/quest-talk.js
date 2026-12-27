"use strict";
/* ===== 퀘스트 받기 대화창 (유저 2026.12.22 그림 "수락, 거절로 해서 한 번에 한 퀘스트만 받을 수 있게,
   그다음에 원래 있던 몇 마리 잡았는지 창 띄우기") =====
   P.qon = 지금 맡은 퀘스트의 야영지 키(""이면 없음, 저장 칸 qon). 처치 수는 그 퀘스트만 셈(core.js questKill).
   맡지 않은 NPC에게 말을 걸면 #qtalk(수락/거절), 맡은 NPC면 예전 진행 창 #quest(완료하기/포기하기).
   그만둔 퀘스트의 처치 수는 남아 있어서(QPK 칸) 다시 받으면 이어서 셈 */
function qOnQ() {
  return P.qon && QD[P.qon] ? QD[P.qon].list[qIdx(P.qon)] : null;
}
/* "초원의 불청객 (3/5)" */
function qOnTxt() {
  var q = qOnQ();
  return q ? q.t + " (" + Math.min(qKills(P.qon), q.n) + "/" + q.n + ")" : "";
}
/* 예전 기록(여러 퀘스트가 한꺼번에 세어짐) → 가장 많이 한 퀘스트 하나를 맡은 것으로 */
function qOnLoad(sv) {
  if (typeof sv.qon === "string") {
    P.qon = QD[sv.qon] && !QD[sv.qon].off ? sv.qon : "";
    return;
  }
  var best = "",
    bs = 0;
  Object.keys(QD).forEach(function (k) {
    if (QD[k].off) return;
    var s = Math.min(1, qKills(k) / QD[k].list[qIdx(k)].n);
    if (s > 0 && s >= bs) {
      bs = s;
      best = k;
    }
  });
  P.qon = best;
}
function qOnSet(k) {
  P.qon = k || "";
  if (typeof qlLastH !== "undefined") qlLastH = "";
  saveNow(true);
}
function qNpc(k) {
  return NPCS.filter(function (n) {
    return n.k === k;
  })[0];
}

var qtEl = document.createElement("div");
qtEl.id = "qtalk";
qtEl.innerHTML =
  '<canvas id="qtpor" width="34" height="27"></canvas><div class="qtbox"><b id="qtname"></b><p id="qtsay"></p>' +
  '<p id="qtrew"></p></div><div class="qtbtns"><button data-qy="1" id="qtyes">수락</button><button data-qy="0" id="qtno">거절</button></div>';
quest.parentNode.insertBefore(qtEl, quest);

function qtShow(on) {
  setDisp(qtEl, on ? "block" : "none");
  if (on) qtRender();
}
function qtRender() {
  var n = qNpc(qctx),
    d = QD[qctx],
    q = d.list[qIdx(qctx)],
    c = Math.min(qKills(qctx), q.n),
    on = qOnQ();
  $("qtname").textContent = n ? n.name : d.title;
  $("qtsay").innerHTML = on
    ? "지금은 <em>" +
      qOnTxt() +
      "</em> 일을 하고 있군. 일은 한 번에 하나만 맡을 수 있네. 그만두고 <em>" +
      d.lbl +
      " " +
      q.n +
      "마리</em>를 잡아 주겠나?"
    : "몬스터 좀 잡아 주게. <em>" + d.lbl + " " + q.n + "마리</em>면 되네!";
  $("qtrew").innerHTML =
    "보상: <em>" +
    q.g +
    "G · EXP " +
    qXp(qctx) * XP_GAIN +
    "</em>" +
    (c ? " <small>(전에 잡은 " + c + "마리부터 이어서 세요)</small>" : "");
  $("qtyes").textContent = on ? "바꾸기" : "수락";
  /* 상자 뒤에 선 NPC 상체 = NPC 그림(46×46, tools/cut-npc-big.py)의 윗부분을 크게 */
  var cv = $("qtpor"),
    x = cv.getContext("2d"),
    im = n && IMG[n.pre + "_front"];
  x.clearRect(0, 0, cv.width, cv.height);
  x.imageSmoothingEnabled = false;
  if (im && im.complete && im.naturalWidth)
    x.drawImage(n.tint ? tintImg(im, n.tint) : im, 6, 2, 34, 27, 0, 0, 34, 27);
}
qtEl.addEventListener("click", function (e) {
  var b = e.target.closest("[data-qy]");
  if (!b) return;
  b.blur();
  qtShow(false);
  if (b.getAttribute("data-qy") !== "1") return;
  qOnSet(qctx);
  fx.push({ x: P.x, y: P.y - 30, t: 1.4, s: "퀘스트를 받았어요!", c: "#ffd84d" });
  renderQuest();
  quest.style.display = "block";
});
/* 포기 (진행 창 · 퀘스트 목록에서) */
function qGiveUp() {
  if (!P.qon) return;
  askYes(
    "「" + qOnTxt() + "」 퀘스트를 포기할까요?\n잡은 수는 남아 있어서 다시 받으면 이어서 셀 수 있어요.",
    "포기하기",
    "계속하기",
  ).then(function (ok) {
    if (!ok) return;
    qOnSet("");
    quest.style.display = "none";
    qlRender();
  });
}
