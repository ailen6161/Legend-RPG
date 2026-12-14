"use strict";
/* ===== 새 버전 알림 (GitHub Pages) =====
   index.html의 <meta name="game-ver">와 서버의 version.json을 3분마다 비교해서
   다르면 화면 위에 "새 버전이 나왔어요" 띠를 띄운다. 누르면 저장하고 새로고침.
   file://(배포용 HTML 한 파일)에서는 version.json을 못 읽으니 조용히 아무것도 안 한다. */
(function () {
  var me = document.querySelector('meta[name="game-ver"]'),
    cur = me && me.content;
  if (!cur || location.protocol === "file:") return;
  var bar = null;
  function show() {
    if (bar) return;
    bar = document.createElement("button");
    bar.id = "verbar";
    bar.textContent = "✨ 새 버전이 나왔어요! 눌러서 새로고침";
    bar.onclick = function () {
      try {
        if (started) saveNow(true);
      } catch (e) {}
      location.reload();
    };
    document.body.appendChild(bar);
  }
  function check() {
    fetch("version.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (j) {
        if (j && j.v && j.v !== cur) show();
      })
      .catch(function () {});
  }
  setTimeout(check, 20000);
  setInterval(check, 180000);
})();
