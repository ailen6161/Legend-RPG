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
var MJ_KB = 0; /* 1 = 키보드로 하는 중 (body.touch 뺌) */
/* 확인 창 (유저 2026.12.19 "모바일에서 전직할까요? 같은 창 뜨고 나면 전체 화면 풀림"): 브라우저 confirm()은 전체 화면을 풀어서 게임 안 창으로 바꿈.
   askYes(글, 확인 글자, 취소 글자) → Promise(true/false). Enter = 확인, Esc = 취소. 새로 열면 앞의 것은 취소 */
var ASK_RES = null;
function askYes(msg, yes, no) {
  if (ASK_RES) ASK_RES(false);
  var w = document.getElementById("ask");
  if (!w) {
    w = document.createElement("div");
    w.id = "ask";
    w.innerHTML =
      '<div class="box"><p id="askm"></p><div class="askb"><button id="askn"></button><button id="asky"></button></div></div>';
    document.body.appendChild(w);
    w.addEventListener("click", function (e) {
      if (!ASK_RES) return;
      if (e.target.id === "asky") ASK_RES(true);
      else if (e.target.id === "askn") ASK_RES(false);
    });
    window.addEventListener(
      "keydown",
      function (e) {
        if (!ASK_RES) return;
        e.stopPropagation();
        if (e.key === "Enter" || e.key === "Escape") {
          e.preventDefault();
          if (e.repeat)
            return; /* 판매 키(Enter)를 누른 채로 물음이 떠서 저절로 확인되지 않게 (bag-keys.js) */
          ASK_RES(e.key === "Enter");
        }
      },
      true,
    );
  }
  document.getElementById("askm").textContent = msg;
  document.getElementById("asky").textContent = yes || "확인";
  document.getElementById("askn").textContent = no || "취소";
  document.getElementById("askn").style.display = no === null ? "none" : ""; /* null = 알려 주기만 */
  w.style.display = "flex";
  return new Promise(function (res) {
    ASK_RES = function (v) {
      ASK_RES = null;
      w.style.display = "none";
      res(v);
    };
  });
}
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
      if (!MJ_KB) document.body.classList.add("touch");
    },
    { once: true, passive: true },
  );
  /* 키보드로 하면 원래(컴퓨터) 배치 (유저 2026.12.19 "키보드 입력되면 원래 UI들 원래 구조로, 모바일 구조 x"):
     글 칸(채팅·로그인 등) 밖에서 진짜 키를 누르면 body.touch를 뺌. 화면 키보드(글 칸 안, key "Unidentified"·keyCode 229)는 셈하지 않음.
     게임 화면(#c)을 손가락으로 누르면 다시 모바일 배치 */
  window.addEventListener(
    "keydown",
    function (e) {
      var t = e.target,
        tag = t && t.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || (t && t.isContentEditable)) return;
      if (!e.key || e.key === "Unidentified" || e.keyCode === 229) return;
      MJ_KB = 1;
      if (document.body.classList.contains("touch")) document.body.classList.remove("touch");
    },
    true,
  );
  stage.addEventListener(
    "pointerdown",
    function (e) {
      if (e.pointerType !== "touch" || e.target.id !== "c") return;
      MJ_KB = 0;
      document.body.classList.add("touch");
    },
    true,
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
/* 이동하면서 다른 버튼 누르기 (유저 2026.12.24 "모바일 이동하면서 스킬 같이 다른 거 안 눌림")
   브라우저는 첫 번째 손가락에만 click을 보내서, 조이스틱을 잡고 있으면 click을 기다리는 버튼이 모두 안 눌렸음.
   - MT_FAST: 손가락이 닿는 순간 바로 누름 (싸울 때 쓰는 버튼, 첫 손가락도 같음)
   - 나머지: 두 번째 손가락부터는 제자리에서 톡 떼면 누름 (밀면 스크롤이라 안 누름)
   이미 누른 것에 브라우저가 click을 또 보내면 버림. 공격 버튼(#atk)은 core.js가 pointerdown으로 직접 받음 */
var MT_FAST = "#skl, #skl2, #skl3, #necmode, #pq button",
  MT_TAP = 14; /* 톡으로 치는 움직임(px) */
(function () {
  var down = {},
    done = new Map();
  function press(el) {
    done.set(el, Infinity);
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) el.focus();
    el.click();
  }
  window.addEventListener(
    "pointerdown",
    function (e) {
      var t = e.target;
      if (e.pointerType !== "touch" || !t || !t.closest || t.id === "c" || t.closest("#atk")) return;
      var fast = !!t.closest(MT_FAST);
      if (!fast && e.isPrimary) return;
      down[e.pointerId] = { el: t, x: e.clientX, y: e.clientY, fast: fast };
      if (fast) press(t);
    },
    true,
  );
  function off(e) {
    var d = down[e.pointerId];
    if (!d) return;
    delete down[e.pointerId];
    if (!d.fast) {
      if (e.type !== "pointerup" || Math.hypot(e.clientX - d.x, e.clientY - d.y) > MT_TAP) return;
      if (!d.el.isConnected) return;
      press(d.el);
    }
    done.set(d.el, performance.now() + 700);
  }
  window.addEventListener("pointerup", off, true);
  window.addEventListener("pointercancel", off, true);
  window.addEventListener(
    "click",
    function (e) {
      if (!e.isTrusted || !done.size) return;
      var now = performance.now(),
        hit = done.get(e.target) > now;
      done.forEach(function (t, el) {
        if (t < now || el === e.target) done.delete(el);
      });
      if (!hit) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
})();

/* ===== 휴대폰 앱답게 (유저 2026.12.29 "모바일 최적화랑 앱스토어에 올릴 준비") =====
   - 뒤로 가기: 게임이 꺼지지 않고 열린 창부터 닫음. 창이 없으면 "한 번 더 누르면 나가요". 화면 옆을 쓸어도 뒤로 가기라서
     조이스틱을 잡다가 게임이 꺼지기 쉬웠음. 주소 기록에 한 칸을 덧대 두고(bkPush) 그것이 빠질 때(popstate)를 봄
   - 화면 켜 두기: 하는 동안 화면이 안 꺼짐. 3분 동안 안 건드리면 풀어 줌(배터리) */
var BK = { on: false, t: 0, w: null, last: 0 };
function bkPush() {
  if (BK.on || !started) return;
  BK.on = true;
  history.pushState({ lg: 1 }, "");
}
function wakeOn() {
  if (BK.w || !started || document.hidden || !navigator.wakeLock) return;
  BK.w = navigator.wakeLock.request("screen").then(
    function (l) {
      l.addEventListener("release", function () {
        BK.w = null;
      });
      return l;
    },
    function () {
      BK.w = null; /* 절전 상태면 안 됨 */
    },
  );
}
if (PHONE) {
  window.addEventListener("popstate", function () {
    if (!BK.on) return;
    BK.on = false;
    if (ASK_RES) {
      ASK_RES(false);
      return bkPush();
    }
    if (safeRes) {
      safeRes(false); /* 동의 · 문의 · 계정 삭제 창 (safety.js) */
      return bkPush();
    }
    if (winOpen() || $("setp").style.display === "block") {
      winClose();
      return bkPush();
    }
    BK.t = performance.now();
    acctNote("한 번 더 누르면 게임을 나가요");
  });
  /* 손을 떼는 순간: 뒤로 가기 칸을 다시 채우고(물어본 지 2.5초 뒤부터) 화면을 켜 둠 */
  window.addEventListener(
    "touchend",
    function () {
      BK.last = performance.now();
      if (!BK.on && BK.last - BK.t > 2500) bkPush();
      wakeOn();
    },
    { capture: true, passive: true },
  );
  setInterval(function () {
    if (BK.w && !JOY.on && performance.now() - BK.last > 18e4)
      BK.w.then(function (l) {
        if (l) l.release();
      });
  }, 2e4);
}
