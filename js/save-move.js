"use strict";
/* ===== 예전 html 파일 기록 → 링크로 옮기기 =====
   브라우저는 주소마다 저장 칸이 따로라서, html 파일(file://)로 하던 기록은 링크(github.io)에서 안 보인다.
   tools/move-save.html("기록 옮기기" 파일)을 예전 게임 파일과 같은 앱으로 열면 그 저장을 읽어
   옮기기 코드(LR1.본문.확인값)를 만들고, 링크#move=코드 로 보내 준다. 여기서 그 코드를 받아 저장에 넣는다.
   - 링크 주소 뒤 #move=… 로 들어오면 자동으로 물어봄, 또는 시작 화면 "기록 옮기기" 버튼에 코드 붙여넣기.
   - 확인값은 오타·잘림을 걸러 내는 용도(조작 방지는 못 함). MOVE_UNTIL이 지나면 이 기능은 꺼진다. */
var MOVE_UNTIL = Date.parse("2027-01-31T23:59:59+09:00"),
  MOVE_SALT = "legend-move:";
function moveSum(s) {
  /* FNV-1a 32비트 */
  var h = 0x811c9dc5;
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return ("0000000" + h.toString(16)).slice(-8);
}
function moveParse(code) {
  code = String(code || "").replace(/\s+/g, "");
  var m = code.match(/^LR1\.([A-Za-z0-9_-]+)\.([0-9a-f]{8})$/);
  if (!m || moveSum(MOVE_SALT + m[1]) !== m[2]) return null;
  try {
    var b = atob(m[1].replace(/-/g, "+").replace(/_/g, "/")),
      u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    var o = JSON.parse(new TextDecoder().decode(u)),
      sv = JSON.parse(o.s);
    if (!sv || typeof sv !== "object" || !(sv.lv >= 1)) return null;
    return { s: o.s, n: o.n || "", lv: sv.lv | 0, gold: sv.gold | 0 };
  } catch (e) {
    return null;
  }
}
function moveApply(code) {
  if (started) return;
  if (Date.now() > MOVE_UNTIL) {
    tmsg("기록 옮기기 기간이 끝났어요.", true);
    return;
  }
  var o = moveParse(code);
  if (!o) {
    tmsg("옮기기 코드가 잘못됐어요. 코드를 빠짐없이 다시 복사해 주세요.", true);
    return;
  }
  var cur = null;
  try {
    cur = JSON.parse(ls(SK) || "null");
  } catch (e) {}
  var msg = "예전 기록 (Lv." + o.lv + " · " + o.gold + "G" + (o.n ? " · " + o.n : "") + ")을 가져올까요?";
  if (cur && cur.lv)
    msg +=
      "\n\n지금 이 링크의 기록(Lv." +
      cur.lv +
      ")은 지워지고 예전 기록으로 바뀌어요." +
      (cur.lv > o.lv ? "\n⚠ 지금 기록이 더 높아요!" : "");
  if (!confirm(msg)) return;
  ls(SK, o.s);
  if (o.n && !isDevName(o.n)) ls(NK, o.n);
  tmsg("기록을 가져왔어요! (Lv." + o.lv + ") 시작하기를 눌러 주세요.");
}
/* 링크#move=코드 로 들어왔을 때 (이미 열린 게임 주소만 바뀐 경우도) */
function moveFromHash() {
  var h = location.hash || "";
  if (h.indexOf("#move=") !== 0) return;
  var code = decodeURIComponent(h.slice(6));
  try {
    history.replaceState(null, "", location.pathname + location.search);
  } catch (e) {}
  if (!siteOK()) return;
  setTimeout(function () {
    moveApply(code);
  }, 300);
}
moveFromHash();
window.addEventListener("hashchange", moveFromHash);
(function () {
  var b = $("tmove");
  if (!b) return;
  if (Date.now() > MOVE_UNTIL || !siteOK()) {
    b.style.display = "none";
    return;
  }
  b.addEventListener("click", function () {
    var c = prompt("'기록 옮기기' 파일에서 복사한 코드를 붙여 넣어 주세요.");
    if (c) moveApply(c);
  });
})();
