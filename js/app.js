"use strict";
/* ===== 앱으로 설치 (크롬북 · 컴퓨터 · 휴대폰 크롬) =====
   링크로 열었을 때만: 앱 정보(app/manifest.json)와 아이콘을 붙이고, 앱으로 연 것이 아니면 시작 화면(#tapp)과 설정 창에 [앱으로 설치]를 보인다.
   크롬이 설치 창을 띄울 수 있다고 알려 주면(beforeinstallprompt) 누를 때 바로 그 창, 아니면 설치하는 방법을 글로 알려 줌
   (알림은 한 번 취소했거나 크롬이 아니면 안 옴. 유저 2026.12.27 "친구가 겜 만든거 크롬북에 앱처럼 설치 되던데 … 참고해봐").
   그림 · 코드는 sw.js가 기기에 담아 둠. 한 파일 HTML(file://)은 브라우저가 앱으로 설치해 주지 않아서 아무것도 안 한다. */
var APP_ASK = null;
/* 지금 [앱으로 설치]를 보일 때인가 (아이폰은 js/ios.js가 따로) */
function appCan() {
  return (
    /^https?:$/.test(location.protocol) &&
    !/iP(hone|ad|od)/.test(navigator.userAgent) &&
    !(navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) &&
    !(window.matchMedia && matchMedia("(display-mode: standalone)").matches)
  );
}
function appInstall() {
  if (APP_ASK) {
    APP_ASK.prompt();
    APP_ASK = null; // 한 번만 쓸 수 있음
    return;
  }
  var ua = navigator.userAgent,
    how = /KAKAOTALK|Instagram|FBA[NV]|NAVER|Line\/|; wv\)/i.test(ua)
      ? "① 이 링크를 크롬으로 열어요 (⋮ → 다른 브라우저로 열기)\n② 크롬 오른쪽 위 ⋮ → [홈 화면에 추가]를 눌러요"
      : /Android/.test(ua)
        ? "① 크롬 오른쪽 위 ⋮ 를 눌러요\n② [홈 화면에 추가]나 [앱 설치]를 골라요\n③ 홈 화면에 생긴 Legend RPG로 들어와요"
        : "① 주소창 오른쪽 끝의 설치 아이콘(화면에 아래 화살표)을 눌러요\n없으면 오른쪽 위 ⋮ → [전송, 저장, 공유] → [앱으로 설치]\n② [설치]를 누르면 앱 목록에 Legend RPG가 생겨요\n\n설치가 아예 안 보이면 크롬이 아니거나, 학교에서 설치를 막아 둔 거예요.";
  askYes("앱으로 설치하는 방법\n\n" + how, "알겠어요", null);
}
(function () {
  if (!/^https?:$/.test(location.protocol)) return;
  function link(rel, href) {
    var l = document.createElement("link");
    l.rel = rel;
    l.href = href;
    document.head.appendChild(l);
  }
  var btn = document.getElementById("tapp");
  if (appCan()) {
    btn.style.display = "block";
    btn.addEventListener("click", function () {
      btn.blur();
      appInstall();
    });
  }
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    APP_ASK = e;
  });
  window.addEventListener("appinstalled", function () {
    APP_ASK = null;
    btn.style.display = "none";
  });
  link("icon", "app/icon-192.png?v=2");
  link("apple-touch-icon", "app/icon-192.png?v=2");
  link("manifest", "app/manifest.json");
  /* 그림 · 코드 담아 두기: 처음 켤 때 할 일이 많으므로 조금 뒤에. 켜지 못해도 게임은 그대로 */
  if ("serviceWorker" in navigator && window.isSecureContext)
    setTimeout(function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    }, 6000);
})();
