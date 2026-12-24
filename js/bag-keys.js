"use strict";
/* ===== 가방: 키보드로 고르고 팔기 (유저 2026.12.24 "아이템 팔 때 쉬프트 눌러서 열대로 파는 거랑
   클릭 말고 화살표랑 키로도 선택할 수 있게 해줘") =====
   상점 · 여관 옆에서 가방을 열었을 때만. 다른 곳에서는 화살표가 이동 키라 그대로 둠(가방을 연 채 도망갈 수 있게). WASD는 늘 이동.
   ←→↑↓ 칸 옮기기 · Tab 다음 탭(Shift+Tab 이전) · Enter 판매 · Shift+Enter 10개 · Space 여러 개 고르기
   여러 개 고르는 중에는 Space로 담고 빼고 Enter로 한꺼번에. 파는 일 자체는 core.js sellSel · sellPicked */
var bagCur = ""; /* 여러 개 고르는 중에 가리키는 칸 "아이템|칸번호" (그냥 고를 때는 invSel이 그 칸) */
function bagHint() {
  return (
    '<p class="bkh">방향키 고르기 · ' +
    (invMulti ? "Space 담기/빼기 · Enter 고른 것 판매" : "Enter 판매 · Shift+Enter 10개 · Space 여러 개") +
    " · Tab 다음 탭</p>"
  );
}
function bagCells() {
  return [].slice.call($("ibag").querySelectorAll(".it2[data-id]"));
}
function bagKeyOf(c) {
  return c.getAttribute("data-id") + "|" + (c.getAttribute("data-k") | 0);
}
/* 지금 가리키는 칸 번호 (없으면 -1) */
function bagAt(L) {
  var k = invMulti ? bagCur : invSel ? invSel + "|" + invSelK : "";
  for (var i = 0; i < L.length; i++) if (bagKeyOf(L[i]) === k) return i;
  return -1;
}
function bagGo(i) {
  var L = bagCells();
  if (!L.length) return;
  var c = L[Math.max(0, Math.min(L.length - 1, i))];
  if (invMulti) bagCur = bagKeyOf(c);
  else {
    invSel = c.getAttribute("data-id");
    invSelK = c.getAttribute("data-k") | 0;
  }
  invEqSel = null;
  renderInv();
  L = bagCells();
  i = bagAt(L);
  if (i >= 0) L[i].scrollIntoView({ block: "nearest" });
}
/* 화살표: 옆 칸은 순서대로, 위아래는 화면에 놓인 줄 · 칸 자리로 */
function bagMove(d) {
  var L = bagCells(),
    i = bagAt(L);
  if (i < 0) return bagGo(0);
  if (d === "ArrowLeft") return bagGo(i - 1);
  if (d === "ArrowRight") return bagGo(i + 1);
  var n = 0;
  while (n < L.length && L[n].offsetTop === L[0].offsetTop) n++;
  if (d === "ArrowUp") return i >= n ? bagGo(i - n) : undefined;
  if (Math.floor(i / n) < Math.floor((L.length - 1) / n)) bagGo(i + n);
}
function bagTab(back) {
  var i = 0;
  TABS.forEach(function (t, q) {
    if (t[0] === invTab) i = q;
  });
  invTab = TABS[(i + (back ? TABS.length - 1 : 1)) % TABS.length][0];
  invSel = null;
  bagCur = "";
  renderInv();
  bagGo(0);
}
/* 팔고 나서: 다 팔린 칸이면 그 자리의 다음 칸을 가리킴 */
function bagSold(at) {
  return function (ok) {
    if (ok && !invSel && invEl.style.display === "block" && sellOK()) bagGo(at);
  };
}
function bagKey(e) {
  var c = e.code === "NumpadEnter" ? "Enter" : e.code;
  if (!/^(Arrow(Left|Right|Up|Down)|Enter|Tab|Space)$/.test(c)) return;
  if (!started || ASK_RES || invEl.style.display !== "block" || !sellOK()) return;
  if (e.isComposing || e.ctrlKey || e.altKey || e.metaKey || kbTyping(e)) return;
  if (c === "Space" && KB_REV.Space) return; /* 다른 동작에 쓰는 키 */
  var L = bagCells(),
    at = bagAt(L);
  /* 아직 아무것도 안 골랐으면 Enter는 원래대로 채팅 */
  if (c === "Enter" && (invMulti ? !Object.keys(invPick).length : at < 0)) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  var ae = document.activeElement;
  if (ae && ae.tagName === "BUTTON") ae.blur();
  if (c.indexOf("Arrow") === 0) return bagMove(c);
  if (e.repeat) return;
  if (c === "Tab") return bagTab(e.shiftKey);
  if (c === "Enter") {
    if (invMulti) sellPicked();
    else sellSel(e.shiftKey ? 10 : 1).then(bagSold(at));
    return;
  }
  /* Space: 여러 개 고르기 시작 · 담기 · 빼기 */
  if (at < 0) return bagGo(0);
  var k = bagKeyOf(L[at]).split("|");
  if (!invMulti) {
    invMulti = true;
    invPick = {};
    invSel = null;
    invEqSel = null;
    bagCur = k.join("|");
  }
  if (invPick[bagCur]) delete invPick[bagCur];
  else if (!lockOn(k[0], k[1])) invPick[bagCur] = true;
  renderInv();
}
window.addEventListener("keydown", bagKey, true);
