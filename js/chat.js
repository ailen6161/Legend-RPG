"use strict";
/* 채팅 (유저 요청 2026.12.17): Enter 또는 💬 버튼 → 50자까지 입력 → Enter로 보냄.
   서버 부담을 줄이려고 1분에 10번까지(보내는 쪽), 받는 쪽도 한 사람당 1분 10번 넘게 오면 버림(고친 파일 대비).
   메시지는 왼쪽 아래 채팅 줄 + 그 사람 머리 위 말풍선으로 10초 보이고 사라짐. 서버에는 저장하지 않음(브로드캐스트만). */
var CHAT_MAX = 50,
  CHAT_PER_MIN = 10,
  CHAT_SHOW = 10000,
  CHAT_SENT = [] /* 내가 보낸 시각 (1분 안) */,
  CHAT_RECV = {} /* 보낸 사람별 받은 시각 */,
  CHAT_BUB = {} /* 사람 id → {m, at} 말풍선 */,
  CHAT_ID = null; /* drawPlayer가 지금 그리는 사람 (null = 나) */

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
  var now = Date.now();
  CHAT_BUB[id] = { m: msg, at: now };
  var row = document.createElement("div");
  row.className = "chrow" + (me ? " me" : "");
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
function chatOpen(on) {
  var box = $("chatbox"),
    inp = $("chatin");
  if (on === undefined) on = box.style.display !== "flex";
  box.style.display = on ? "flex" : "none";
  if (on) {
    for (var k in keys) keys[k] = false; /* 걷던 키가 눌린 채로 남지 않게 */
    inp.value = "";
    chatHint();
    inp.focus();
  } else inp.blur();
}
function chatHint() {
  var n = chatLeft(CHAT_SENT, Date.now());
  $("chatcnt").textContent = $("chatin").value.length + "/" + CHAT_MAX + " · 남은 횟수 " + n;
}
function chatSend() {
  var msg = chatClean($("chatin").value),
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
  CHAT_SENT.push(now);
  NET.send("chat", { m: msg });
  chatAdd(MY_ID, myName, msg, 1);
  chatOpen(false);
}
NETH.chat = function (f, n, d) {
  var msg = chatClean(d.m),
    now = Date.now(),
    l = CHAT_RECV[f] || (CHAT_RECV[f] = []);
  if (!msg || chatLeft(l, now) <= 0) return;
  l.push(now);
  chatAdd(f, chatClean(n).slice(0, 16) || "?", msg, 0);
};
/* drawPlayer 끝(이름표 위)에서 부름: 그 사람 말풍선 */
function chatBubble(x, y) {
  var id = CHAT_ID || MY_ID,
    b = CHAT_BUB[id];
  if (!b) return;
  var age = Date.now() - b.at;
  if (age > CHAT_SHOW) {
    delete CHAT_BUB[id];
    return;
  }
  g.save();
  g.globalAlpha = Math.min(1, (CHAT_SHOW - age) / 500);
  g.font = "11px DungGeunMo, sans-serif";
  g.textAlign = "center";
  /* 25자 넘으면 두 줄 */
  var lines = b.m.length > 25 ? [b.m.slice(0, 25), b.m.slice(25)] : [b.m],
    w = 0;
  lines.forEach(function (s) {
    w = Math.max(w, g.measureText(s).width);
  });
  var bw = w + 12,
    bh = lines.length * 13 + 6,
    bx = Math.round(x - bw / 2),
    by = Math.round(y - bh - 6);
  g.fillStyle = "rgba(255,255,255,.92)";
  g.strokeStyle = "rgba(0,0,0,.7)";
  g.lineWidth = 1;
  g.beginPath();
  g.rect(bx + 0.5, by + 0.5, bw, bh);
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(x - 4, by + bh + 0.5);
  g.lineTo(x, by + bh + 5);
  g.lineTo(x + 4, by + bh + 0.5);
  g.fill();
  g.fillStyle = "#222";
  lines.forEach(function (s, i) {
    g.fillText(s, x, by + 14 + i * 13);
  });
  g.restore();
}
$("chatbtn").addEventListener("click", function () {
  this.blur();
  chatOpen();
});
$("chatin").addEventListener("input", chatHint);
$("chatin").addEventListener("keydown", function (e) {
  e.stopPropagation(); /* 입력 중 게임 키 막기 */
  if (e.isComposing) return;
  if (e.key === "Enter") {
    e.preventDefault();
    chatSend();
  } else if (e.key === "Escape") chatOpen(false);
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
