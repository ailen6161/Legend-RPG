"use strict";
/* ===== 앱으로 설치 (크롬북 · 컴퓨터 · 휴대폰 크롬) =====
   링크로 열었을 때만: 앱 정보(app/manifest.json)와 아이콘을 붙이고, 설치할 수 있으면 시작 화면에 #tapp 버튼을 보인다.
   한 파일 HTML(file://)은 브라우저가 앱으로 설치해 주지 않아서 아무것도 안 한다. */
(function () {
  if (!/^https?:$/.test(location.protocol)) return;
  function link(rel, href) {
    var l = document.createElement("link");
    l.rel = rel;
    l.href = href;
    document.head.appendChild(l);
  }
  var btn = document.getElementById("tapp"),
    ask = null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    ask = e;
    btn.style.display = "block";
  });
  window.addEventListener("appinstalled", function () {
    ask = null;
    btn.style.display = "none";
  });
  btn.addEventListener("click", function () {
    btn.blur();
    if (!ask) return;
    ask.prompt();
    ask = null; // 한 번만 쓸 수 있음. 취소하면 브라우저가 다시 알려 줄 때 버튼이 또 나옴
    btn.style.display = "none";
  });
  link("icon", "app/icon-192.png?v=2");
  link("apple-touch-icon", "app/icon-192.png?v=2");
  link("manifest", "app/manifest.json");
})();
