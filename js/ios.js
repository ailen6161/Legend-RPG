"use strict";
/* ===== 아이폰 · 아이패드 (유저 2026.12.26 "아이폰도 최적화 해줘") =====
   - 아이폰 사파리는 전체 화면이 안 됨 → ⛶와 시작 화면 버튼이 "홈 화면에 추가" 방법을 알려 줌 (추가하면 주소창 없이 열림)
   - 두 손가락 확대 · 글자 칸을 누른 뒤 화면이 밀려 올라간 채 남는 것 · 주소창이 접히거나 화면을 돌린 뒤 도화지 크기가 안 맞는 것 고침
   - 소리는 music.js(MUS_ONE), 그림 색 바꾸기는 core.js tintPix, 노치 자리는 css의 safe-area
   mobile.js · app.js 다음, main.js 앞 */
var IOS =
  /iP(hone|ad|od)/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
function iosGuide() {
  var inApp = /KAKAOTALK|Instagram|FBA[NV]|NAVER|Line\//i.test(navigator.userAgent);
  askYes(
    "주소창 없이 크게 하는 방법\n\n" +
      (inApp ? "먼저 이 링크를 사파리로 열어 주세요 (⋯ → Safari로 열기)\n" : "") +
      '① 사파리의 공유 버튼(네모에 위쪽 화살표)을 눌러요\n② "홈 화면에 추가"를 골라요\n③ 홈 화면에 생긴 Legend RPG로 들어와요\n\n처음 한 번은 다시 로그인해요. 기록은 그대로예요.',
    "알겠어요",
    null,
  );
}
/* 그림 위에서 두 손가락 누르기(크롬북) · 길게 누르기 · 오른쪽 단추 메뉴("이미지 복사 · 검사")와 그림 끌기 막기.
   글자를 쓰는 칸은 붙여넣기 때문에 그대로 둠 (유저 2026.12.26) */
["contextmenu", "dragstart"].forEach(function (ev) {
  document.addEventListener(ev, function (e) {
    if (!(e.target.closest && e.target.closest("input, textarea"))) e.preventDefault();
  });
});
(function () {
  if (IOS) {
    /* 두 번 탭 확대: css touch-action으로 막고, 안 듣는 판을 위해 한 번 더 */
    document.addEventListener(
      "dblclick",
      function (e) {
        e.preventDefault();
      },
      { passive: false },
    );
    document
      .querySelector('meta[name="viewport"]')
      .setAttribute("content", "width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover");
    ["gesturestart", "gesturechange"].forEach(function (ev) {
      document.addEventListener(
        ev,
        function (e) {
          e.preventDefault();
        },
        { passive: false },
      );
    });
    if (!mjFsOK() && navigator.standalone !== true) {
      var fb = $("fsbtn"),
        tb = $("tapp");
      fb.style.display = "";
      fb.addEventListener("click", iosGuide);
      if (/^https?:$/.test(location.protocol)) {
        tb.textContent = "전체 화면으로 하기";
        tb.style.display = "block";
        tb.addEventListener("click", iosGuide);
      }
    }
  }
  if (mjTouch()) $("chatin").placeholder = "눌러서 채팅";
  /* 글자 칸을 다 쓰면 밀려 올라간 화면을 제자리로 */
  document.addEventListener("focusout", function () {
    if (!mjTouch()) return;
    setTimeout(function () {
      var a = document.activeElement;
      if (!a || !/^(INPUT|TEXTAREA)$/.test(a.tagName)) window.scrollTo(0, 0);
    }, 80);
  });
  /* resize 알림 없이 크기만 바뀌는 때가 있어서 게임 칸을 직접 지켜봄 */
  if (typeof ResizeObserver === "function")
    new ResizeObserver(function () {
      var r = cv.getBoundingClientRect();
      if (
        r.width > 40 &&
        r.height > 40 &&
        Math.abs(cv.width - r.width * cvDPR()) + Math.abs(cv.height - r.height * cvDPR()) > 3
      )
        window.dispatchEvent(new Event("resize"));
    }).observe($("stage"));
})();
