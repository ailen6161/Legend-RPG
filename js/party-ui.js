"use strict";
/* ===== 파티 초대창 (U) =====
   ① 검색  ② 플레이어 선택  ③ 초대  ④ 상대가 수락하면 파티원에 추가.
   초대받은 사람은 화면 오른쪽 위에 수락/거절 창이 뜬다 (20초 지나면 자동 거절).
   서버(NET)가 붙기 전에는 목록이 비어 있다. 서버 쪽에서 부를 함수:
     netPlayers(map)                    접속자 목록 갱신 { id: {name, lv, zone} }
     netInvite(fromId, fromName, partyId)  초대 받음
     netInviteReply(fromId, fromName, ok)  내가 보낸 초대에 대한 답
     netParty(party)                    파티 정보 갱신 {id, leader, members:[ids], names:{id:name}}
   보내는 메시지: NET.send("pinvite", {to, party}), NET.send("preply", {to, party, ok}),
                 NET.send("pupdate", party), NET.send("pleave", {party}) */
var PARTY_MAX = 5;
var ptEl = $("party"),
  ptSel = null, // 고른 플레이어 id
  ptPending = {}, // 초대 보낸 id -> 보낸 시각
  ptInv = null, // 받은 초대 {from, name, party, t}
  ptInvTimer = null;

function ptName(id) {
  if (id === MY_ID) return myName || "나";
  return (PARTY.names && PARTY.names[id]) || (NET.players[id] && NET.players[id].name) || "???";
}
function ptEsc(s) {
  return String(s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
  });
}
function ptMsg(s, c) {
  var n = fx.filter(function (f) {
    return f.pt && f.t > 1.2;
  }).length;
  fx.push({ x: P.x, y: P.y - 40 - n * 16, t: 1.6, s: s, c: c || "#ffe28a", pt: 1 });
}

function ptRender() {
  if (ptEl.style.display !== "block") return;
  var q = $("ptq").value.trim().toLowerCase(),
    now = performance.now(),
    ids = Object.keys(NET.players).filter(function (id) {
      return id !== MY_ID && (!q || NET.players[id].name.toLowerCase().indexOf(q) >= 0);
    });
  ids.sort(function (a, b) {
    return NET.players[a].name < NET.players[b].name ? -1 : 1;
  });
  if (ptSel && ids.indexOf(ptSel) < 0) ptSel = null;
  var h = "";
  if (!NET.online)
    h =
      '<div class="ptempty">서버에 연결되지 않았어요<br><small>멀티 서버가 붙으면 접속 중인 플레이어가 여기에 떠요</small></div>';
  else if (!ids.length)
    h = '<div class="ptempty">' + (q ? "검색 결과가 없어요" : "접속 중인 플레이어가 없어요") + "</div>";
  ids.forEach(function (id) {
    var p = NET.players[id],
      tag = inMyParty(id)
        ? "<em>파티원</em>"
        : ptPending[id] && now - ptPending[id] < 20000
          ? "<em>초대 중…</em>"
          : "";
    h +=
      '<button class="ptp' +
      (id === ptSel ? " on" : "") +
      (inMyParty(id) ? " in" : "") +
      '" data-id="' +
      ptEsc(id) +
      '">' +
      "<b>" +
      ptEsc(p.name) +
      "</b><small>Lv." +
      (p.lv || 1) +
      "</small>" +
      tag +
      "</button>";
  });
  $("ptlist").innerHTML = h;
  var m = "";
  PARTY.members.forEach(function (id) {
    m +=
      '<div class="ptm">' +
      (id === PARTY.leader ? '<i class="lead" title="파티장"></i>' : "<i></i>") +
      "<span>" +
      ptEsc(ptName(id)) +
      "</span>" +
      (id === MY_ID ? "<small>(나)</small>" : "") +
      "</div>";
  });
  for (var i = PARTY.members.length; i < PARTY_MAX; i++) m += '<div class="ptm empty"><i></i>빈 자리</div>';
  $("ptmem").innerHTML = m;
  $("ptcnt").textContent = PARTY.members.length + "/" + PARTY_MAX;
  var can = ptCanInvite(ptSel);
  $("ptinv").disabled = !can.ok;
  $("ptinv").title = can.why || "";
  $("ptleave").style.display = PARTY.members.length > 1 ? "block" : "none";
}
function ptCanInvite(id) {
  if (!id) return { ok: false, why: "초대할 플레이어를 고르세요" };
  if (inMyParty(id)) return { ok: false, why: "이미 파티원이에요" };
  if (PARTY.leader !== MY_ID) return { ok: false, why: "파티장만 초대할 수 있어요" };
  if (PARTY.members.length >= PARTY_MAX) return { ok: false, why: "파티가 꽉 찼어요" };
  if (ptPending[id] && performance.now() - ptPending[id] < 20000)
    return { ok: false, why: "이미 초대했어요" };
  return { ok: true };
}
/* 창 크기(디자인 591×444)를 화면에 맞춤: 넓은 화면은 조금 크게(최대 1.3배), 좁으면 작게 */
function ptFit() {
  var s = Math.min(
    1.3,
    (innerWidth * 0.96) / 591,
    ((innerHeight > 480 ? innerHeight - 40 : innerHeight) * 0.96) / 444,
  );
  ptEl.style.setProperty("--pts", s.toFixed(3));
}
addEventListener("resize", ptFit);
function toggleParty(on) {
  var show = on === undefined ? ptEl.style.display !== "block" : on;
  ptEl.style.display = show ? "block" : "none";
  if (show) {
    ptFit();
    $("ptq").value = "";
    ptRender();
  }
}

/* ③ 초대 보내기 */
function ptInvite() {
  var c = ptCanInvite(ptSel);
  if (!c.ok) return ptMsg(c.why, "#ff9a8a");
  ptPending[ptSel] = performance.now();
  NET.send("pinvite", { to: ptSel, party: PARTY.id });
  ptMsg(ptName(ptSel) + "님에게 파티 초대를 보냈어요");
  ptRender();
}

/* 받은 초대 (오른쪽 위) */
function netInvite(from, name, party) {
  if (PARTY.members.length > 1) {
    NET.send("preply", { to: from, party: party, ok: false, why: "busy" });
    return;
  }
  ptInv = { from: from, name: name, party: party, t: 20 };
  $("pinvtx").innerHTML = "<b>" + ptEsc(name) + "</b>님이<br>파티에 초대했어요";
  $("pinv").style.display = "block";
  clearInterval(ptInvTimer);
  ptInvTimer = setInterval(function () {
    if (!ptInv) return clearInterval(ptInvTimer);
    ptInv.t--;
    $("pinvt").style.width = (ptInv.t / 20) * 100 + "%";
    if (ptInv.t <= 0) ptAnswer(false);
  }, 1000);
  $("pinvt").style.width = "100%";
}
function ptAnswer(ok) {
  if (!ptInv) return;
  var inv = ptInv;
  ptInv = null;
  clearInterval(ptInvTimer);
  $("pinv").style.display = "none";
  NET.send("preply", { to: inv.from, party: inv.party, ok: ok });
  if (ok) ptMsg(inv.name + "님의 파티에 들어가는 중…");
}
/* 내가 보낸 초대의 답. 수락이면 파티장(나)이 파티에 넣고 모두에게 알린다 */
function netInviteReply(from, name, ok) {
  delete ptPending[from];
  if (!ok) {
    ptMsg(name + "님이 초대를 거절했어요", "#ff9a8a");
  } else if (PARTY.leader === MY_ID && PARTY.members.length < PARTY_MAX && !inMyParty(from)) {
    /* 새 파티를 만들 때 파티 id를 새로 (혼자일 때의 내 id와 겹치지 않게) */
    if (PARTY.members.length === 1) PARTY.id = "t" + MY_ID.slice(1, 6) + Date.now().toString(36);
    PARTY.names[MY_ID] = myName;
    PARTY.members.push(from);
    PARTY.names[from] = name;
    NET.send("pupdate", PARTY);
    ptMsg(name + "님이 파티에 들어왔어요", "#7fd67f");
  }
  ptRender();
}
/* 파티 정보 갱신 (서버/파티장이 보냄) */
function netParty(p) {
  if (!p || p.members.indexOf(MY_ID) < 0) {
    ptReset();
  } else {
    var was = PARTY.members.length;
    PARTY.id = p.id;
    PARTY.leader = p.leader;
    PARTY.members = p.members.slice();
    PARTY.names = p.names || {};
    if (was <= 1 && PARTY.members.length > 1) ptMsg("파티에 들어왔어요", "#7fd67f");
  }
  ptRender();
}
function ptReset() {
  PARTY.id = MY_ID;
  PARTY.leader = MY_ID;
  PARTY.members = [MY_ID];
  PARTY.names = {};
}
function ptLeave() {
  if (PARTY.members.length <= 1) return;
  NET.send("pleave", { party: PARTY.id });
  ptReset();
  ptMsg("파티에서 나왔어요");
  ptRender();
}
function netPlayers(map) {
  NET.players = map || {};
  ptRender();
}

$("partybtn").addEventListener("click", function () {
  this.blur();
  toggleParty();
});
$("ptclose").addEventListener("click", function () {
  toggleParty(false);
});
$("ptq").addEventListener("input", ptRender);
$("ptq").addEventListener("keydown", function (e) {
  if (e.code === "Escape") {
    this.blur();
    toggleParty(false);
  } else if (e.code === "Enter") this.blur();
});
$("ptlist").addEventListener("click", function (e) {
  var b = e.target.closest(".ptp");
  if (!b || b.classList.contains("in")) return;
  ptSel = b.dataset.id === ptSel ? null : b.dataset.id;
  ptRender();
});
$("ptinv").addEventListener("click", ptInvite);
$("ptleave").addEventListener("click", ptLeave);
$("pinvok").addEventListener("click", function () {
  ptAnswer(true);
});
$("pinvno").addEventListener("click", function () {
  ptAnswer(false);
});
setInterval(ptRender, 1000);
