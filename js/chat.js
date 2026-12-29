"use strict";
/* 채팅 (유저 요청 2026.12.17): 오른쪽 위 입력 칸(Enter로 들어감) → 50자까지 → Enter로 보냄.
   서버 부담을 줄이려고 1분에 10번까지(보내는 쪽), 받는 쪽도 한 사람당 1분 10번 넘게 오면 버림(고친 파일 대비).
   메시지는 입력 칸 아래 채팅 줄에 10초 보이고 사라짐(머리 위 말풍선은 유저 요청으로 뺌). 서버에는 저장하지 않음(브로드캐스트만). */
var CHAT_MAX = 50,
  CHAT_PER_MIN = 10,
  CHAT_SHOW = 10000,
  CHAT_SENT = [] /* 내가 보낸 시각 (1분 안) */,
  CHAT_RECV = {}; /* 보낸 사람별 받은 시각 */

function chatClean(s) {
  return String(s || "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, CHAT_MAX);
}
function chatLeft(list, now) {
  while (list.length && now - list[0] > 60000) list.shift();
  return CHAT_PER_MIN - list.length;
}
function chatAdd(id, name, msg, me) {
  var row = document.createElement("div");
  row.className = "chrow" + (me ? " me" : "");
  if (!me)
    row.onclick = function () {
      safeOpen(id); /* 신고 · 차단 창 (safety.js) */
    };
  var b = document.createElement("b");
  b.textContent = name + ": ";
  row.appendChild(b);
  row.appendChild(document.createTextNode(msg)); /* 글자로만 넣음 (HTML 안 됨) */
  var log = $("chatlog");
  log.appendChild(row);
  while (log.children.length > 8) log.removeChild(log.firstChild);
  setTimeout(function () {
    row.classList.add("out");
    setTimeout(function () {
      if (row.parentNode) row.parentNode.removeChild(row);
    }, 500);
  }, CHAT_SHOW);
}
/* 롤처럼(유저 요청): 평소엔 오른쪽 위에 채팅 글만, Enter → 입력 칸이 열리고 바로 침 → Enter 보냄(비었으면 닫기) · Esc 닫기.
   아이콘은 없음. 터치 화면(키보드 없음)은 CSS에서 입력 칸을 늘 보이게 */
function chatOpen(on) {
  var w = $("chatwrap"),
    inp = $("chatin");
  if (on === undefined) on = !w.classList.contains("on");
  w.classList.toggle("on", on);
  if (on) {
    for (var k in keys) keys[k] = false; /* 걷던 키가 눌린 채로 남지 않게 */
    chatHint();
    inp.focus();
  } else {
    inp.value = "";
    chatHint();
    inp.blur();
  }
}
function chatHint() {
  var n = chatLeft(CHAT_SENT, Date.now());
  $("chatcnt").textContent = $("chatin").value.length + "/" + CHAT_MAX + " · 남은 횟수 " + n;
}
function chatSend() {
  var msg = safeMask(chatClean($("chatin").value)),
    now = Date.now();
  if (!msg) {
    chatOpen(false);
    return;
  }
  if (chatLeft(CHAT_SENT, now) <= 0) {
    var w = Math.ceil((60000 - (now - CHAT_SENT[0])) / 1000);
    fx.push({ x: P.x, y: P.y - 40, t: 1.6, s: "채팅은 1분에 10번까지 (" + w + "초 뒤)", c: "#ff9a7a" });
    chatHint();
    return;
  }
  if (!NET.online) {
    fx.push({ x: P.x, y: P.y - 40, t: 1.6, s: "서버에 연결돼 있지 않아요", c: "#ff9a7a" });
    return;
  }
  if (CHAT_MUTE > now) return chatMuted(CHAT_MUTE);
  CHAT_SENT.push(now);
  NET.send("chat", { m: msg });
  chatAdd(MY_ID, myName, msg, 1);
  chatOpen(false);
  chatIdle(true);
}
/* 한 번 보내면 15초 동안 입력 칸을 흐리게 남겨 둠 (유저 "애들이 어디서 치는지 모름") → 누르거나 Enter면 바로 다시 입력 */
var CHAT_IDLE = 15000,
  chatIdleT = 0;
function chatIdle(on) {
  clearTimeout(chatIdleT);
  $("chatwrap").classList.toggle("idle", on);
  if (on)
    chatIdleT = setTimeout(function () {
      $("chatwrap").classList.remove("idle");
    }, CHAT_IDLE);
}
/* 신고가 많아 서버가 내 채팅을 멈춤 (cf.js "m") */
var CHAT_MUTE = 0;
function chatMuted(until) {
  CHAT_MUTE = until;
  var h = Math.ceil((until - Date.now()) / 3600000);
  fx.push({
    x: P.x,
    y: P.y - 40,
    t: 3,
    s: "신고가 많아 채팅이 멈췄어요 (" + h + "시간 뒤 풀려요)",
    c: "#ff9a7a",
  });
}
NETH.chat = function (f, n, d) {
  if (safeBlocked(f)) return;
  var msg = safeMask(chatClean(d.m)),
    now = Date.now(),
    l = CHAT_RECV[f] || (CHAT_RECV[f] = []);
  if (!msg || chatLeft(l, now) <= 0) return;
  l.push(now);
  n = safeName(chatClean(n).slice(0, 16)) || "?";
  safeSaid(f, n, msg);
  chatAdd(f, n, msg, 0);
};
$("chatin").addEventListener("input", chatHint);
$("chatin").addEventListener("focus", function () {
  $("chatwrap").classList.add("on");
});
$("chatin").addEventListener("blur", function () {
  $("chatwrap").classList.remove("on"); /* 다른 곳을 누르면 닫힘 (쓰던 글은 남김) */
});
$("chatin").addEventListener("keydown", function (e) {
  e.stopPropagation(); /* 입력 중 게임 키 막기 */
  if (e.isComposing) {
    /* 한글 조합 중 Enter: 글자가 확정된 뒤 바로 보냄 (Enter 두 번 안 눌러도 되게) */
    if (e.key === "Enter") chatAfterIme = true;
    return;
  }
  if (e.key === "Enter") {
    e.preventDefault();
    chatSend();
  } else if (e.key === "Escape") {
    chatOpen(false);
    chatIdle(false);
  }
});
var chatAfterIme = false;
$("chatin").addEventListener("compositionend", function () {
  if (!chatAfterIme) return;
  chatAfterIme = false;
  setTimeout(chatSend, 0);
});
$("chatin").addEventListener("keyup", function (e) {
  e.stopPropagation();
});
$("chatsend").addEventListener("click", chatSend);
window.addEventListener("keydown", function (e) {
  if (e.key !== "Enter" || e.isComposing || !started) return;
  var t = e.target && e.target.tagName;
  if (t === "INPUT" || t === "TEXTAREA") return;
  e.preventDefault();
  chatOpen(true);
});
