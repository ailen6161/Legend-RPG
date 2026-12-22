"use strict";
/* ===== 새 버전 알림 =====
   사이트: index.html의 <meta name="game-ver">와 version.json을 3분마다 비교.
   한 파일 HTML(file://): 시작 프로그램(tools/launcher.js)이 찾은 곳의 version.json을 5분마다 보고, 지금 판(__LV.n)보다 새것이면 알림.
   누르면 저장하고 새로고침 → 파일은 다시 열리면서 바뀐 것만 받아 새 판으로 시작한다. */
(function () {
  var me = document.querySelector('meta[name="game-ver"]'),
    cur = me && me.content,
    LV = typeof __LV !== "undefined" ? __LV : null,
    file = location.protocol === "file:";
  /* 시작 화면 아래: 지금 판 날짜 · 실시간 업데이트가 되는지 (학교 계정에서 막혔는지 알아보기 쉽게) */
  if (LV && LV.n) {
    var d = new Date(LV.n * 1000),
      two = function (n) {
        return (n < 10 ? "0" : "") + n;
      },
      el = document.createElement("div");
    el.id = "lvtag";
    el.textContent =
      "버전 " +
      d.getFullYear() +
      "." +
      two(d.getMonth() + 1) +
      "." +
      two(d.getDate()) +
      " " +
      two(d.getHours()) +
      ":" +
      two(d.getMinutes()) +
      (LV.live && !LV.fail
        ? " · 자동 업데이트 됨"
        : " · 자동 업데이트 안 됨" + (LV.fail ? " (" + LV.fail + ")" : ""));
    var ti = document.getElementById("title");
    if (ti) ti.appendChild(el);
  }
  if (!cur || (file && !(LV && LV.base))) return;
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
    fetch((file ? LV.base : "") + "version.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (j) {
        if (j && (file ? j.n > LV.n : j.v && j.v !== cur)) show();
      })
      .catch(function () {});
  }
  setTimeout(check, 20000);
  setInterval(check, file ? 300000 : 180000);
})();
