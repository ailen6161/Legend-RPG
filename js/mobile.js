"use strict";
/* 모바일 (유저 2026.12.19 "모바일 최적화: 이동할 수 있게 조이스틱 · 들어갔을 때 아이콘 최적화 · 위에 크롬 주소창 때문에 화면이 작아짐")
   - 터치 화면이면 body.touch (css가 버튼 배치를 바꿈: 체력 줄은 왼쪽 위, 메뉴 버튼은 오른쪽 위 한 줄, 왼쪽 아래는 조이스틱)
   - 조이스틱: 화면 왼쪽(MJ_ZONE) 어디든 손가락을 대면 그 자리에 생기고 끌면 이동(JOY → core.js update). 탭 이동은 없앰(2026.12.19)
   - 전체 화면: 시작 버튼을 누를 때 requestFullscreen + 가로 고정(되는 브라우저만, 아이폰 사파리는 안 됨) · 위 줄 ⛶ 버튼으로 다시 켜기/끄기
   - 가로 화면만(유저 2026.12.19 "모바일 가로 모드만 지원"): 터치 화면을 세로로 들면 #rotmsg가 화면 전체를 덮음(css body.touch + portrait)
   sky-mobs.js 다음, main.js 앞 */
var JOY = { on: 0, x: 0, y: 0, id: null, ox: 0, oy: 0 };
var MJ_R = 52 /* 조이스틱 손잡이가 움직이는 반지름(px) */,
  MJ_ZONE = 0.42 /* 화면 왼쪽 몇 %에서 조이스틱이 생기는지 */,
  MJ_DEAD = 0.18; /* 이만큼 안 밀면 가만히 */
function mjTouch() {
  return (window.matchMedia && matchMedia("(pointer: coarse)").matches) || "ontouchstart" in window;
}
function mjFsOK() {
  var d = document.documentElement;
  return !!(d.requestFullscreen || d.webkitRequestFullscreen);
}
function mjFsOn() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}
function mjFullscreen(on) {
  var d = document.documentElement;
  try {
    if (on && !mjFsOn()) {
      var p = d.requestFullscreen
        ? d.requestFullscreen({ navigationUI: "hide" })
        : d.webkitRequestFullscreen();
      if (p && p.then)
        p.then(function () {
          if (screen.orientation && screen.orientation.lock)
            screen.orientation.lock("landscape").catch(function () {});
        }).catch(function () {});
    } else if (!on && mjFsOn()) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    }
  } catch (e) {}
}
(function () {
  var stage = document.getElementById("stage"),
    base = document.createElement("div"),
    knob = document.createElement("i");
  base.id = "joy";
  base.appendChild(knob);
  stage.appendChild(base);
  /* 세로 화면 안내 (가로 모드만 지원) */
  var rot = document.createElement("div");
  rot.id = "rotmsg";
  rot.innerHTML =
    '<div class="rotph"></div><b>가로 화면으로 돌려 주세요</b><small>모바일은 가로 모드만 지원해요</small>';
  document.body.appendChild(rot);
  if (mjTouch()) document.body.classList.add("touch");
  window.addEventListener(
    "touchstart",
    function () {
      document.body.classList.add("touch");
    },
    { once: true, passive: true },
  );
  /* 위 줄 전체 화면 버튼 */
  var fb = document.createElement("button");
  fb.id = "fsbtn";
  fb.setAttribute("aria-label", "전체 화면");
  fb.textContent = "⛶";
  var hud = document.getElementById("hud"),
    sb = document.getElementById("setbtn");
  hud.insertBefore(fb, sb);
  fb.addEventListener("click", function () {
    mjFullscreen(!mjFsOn());
  });
  if (!mjFsOK()) fb.style.display = "none";
  /* 시작할 때 (누르는 순간이라 브라우저가 허락함) */
  var ts = document.getElementById("tstart");
  if (ts)
    ts.addEventListener("click", function () {
      if (document.body.classList.contains("touch")) mjFullscreen(true);
    });

  function place(cx, cy) {
    var r = stage.getBoundingClientRect();
    base.style.left = cx - r.left + "px";
    base.style.top = cy - r.top + "px";
  }
  function setKnob(dx, dy) {
    knob.style.transform = "translate(" + dx + "px," + dy + "px)";
  }
  function end() {
    JOY.on = 0;
    JOY.x = JOY.y = 0;
    JOY.id = null;
    base.classList.remove("on");
    base.style.left = base.style.top = "";
    setKnob(0, 0);
  }
  /* 캔버스보다 먼저 받기: stage에서 capture */
  stage.addEventListener(
    "pointerdown",
    function (e) {
      if (e.pointerType !== "touch" || JOY.id !== null || e.target.id !== "c") return;
      if (typeof DSPEC !== "undefined" && DSPEC.on) return;
      var r = stage.getBoundingClientRect();
      if (e.clientX - r.left > r.width * MJ_ZONE) return; /* 오른쪽은 조이스틱 안 생김 (탭 이동은 없앰) */
      e.stopPropagation();
      e.preventDefault();
      JOY.id = e.pointerId;
      JOY.ox = e.clientX;
      JOY.oy = e.clientY;
      JOY.moved = 0;
      JOY.t0 = performance.now();
      place(e.clientX, e.clientY);
      base.classList.add("on");
    },
    true,
  );
  window.addEventListener(
    "pointermove",
    function (e) {
      if (e.pointerId !== JOY.id) return;
      var dx = e.clientX - JOY.ox,
        dy = e.clientY - JOY.oy,
        d = Math.hypot(dx, dy);
      if (d > 10) JOY.moved = 1;
      if (d > MJ_R) {
        /* 손가락이 멀리 가면 조이스틱이 따라옴 */
        JOY.ox += (dx / d) * (d - MJ_R);
        JOY.oy += (dy / d) * (d - MJ_R);
        place(JOY.ox, JOY.oy);
        dx = (dx / d) * MJ_R;
        dy = (dy / d) * MJ_R;
        d = MJ_R;
      }
      setKnob(dx, dy);
      var m = d / MJ_R;
      JOY.on = m > MJ_DEAD ? 1 : 0;
      JOY.x = dx / MJ_R;
      JOY.y = dy / MJ_R;
      if (JOY.on) P.tx = null;
      e.preventDefault();
    },
    { passive: false },
  );
  function up(e) {
    if (e.pointerId !== JOY.id) return;
    /* 짧게 톡 = 예전엔 그 자리로 걸어감 → 유저 2026.12.19 "클릭해서 이동하는 거 그냥 없애" */
    end();
  }
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  window.addEventListener("blur", end);
})();
