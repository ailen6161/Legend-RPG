"use strict";
/* ===== 키 설정 (유저 2026.12.21 "공격 j말고 h로 바꾼다던가, 같은 버튼 동시에 안 되게") =====
   게임 코드는 그대로 기본 키(e.code)를 본다. 여기서 맨 먼저(window capture) 진짜 키를 받아
   바꾼 키면 그 동작의 기본 키로 바꾼 가짜 키 이벤트를 다시 보내고, 다른 동작으로 옮겨 간 기본 키는 막는다.
   한 키에는 한 동작만: 이미 쓰는 키를 고르면 두 동작의 키를 서로 바꾼다. 방향키·Esc·Enter·F2·`는 바꿀 수 없음(고정). */
var KB_ACTS = [
  ["up", "위로 이동", "KeyW"],
  ["left", "왼쪽으로 이동", "KeyA"],
  ["down", "아래로 이동", "KeyS"],
  ["right", "오른쪽으로 이동", "KeyD"],
  ["atk", "기본 공격", "KeyJ"],
  ["sk1", "직업 스킬", "KeyQ"],
  ["sk2", "2차 전직 스킬", "KeyE"],
  ["sk3", "궁극기", "KeyR"],
  ["act", "대화 · 상호작용", "KeyF"],
  ["p1", "물약 1", "Digit1"],
  ["p2", "물약 2", "Digit2"],
  ["p3", "물약 3", "Digit3"],
  ["p4", "물약 4", "Digit4"],
  ["p5", "물약 5", "Digit5"],
  ["inv", "가방", "KeyI"],
  ["stat", "능력치", "KeyO"],
  ["info", "내 정보 (능력치 한눈에)", "KeyM"],
  ["rune", "스킬 룬", "KeyK"],
  ["qlog", "퀘스트 목록", "KeyP"],
  ["party", "파티", "KeyU"],
  ["notice", "공지사항", "KeyN"],
  ["spec", "결투 관전", "KeyV"],
  ["necm", "소환수 공격 방식 (네크로맨서)", "KeyZ"],
  ["book", "도감 · 칭호", "KeyB"],
];
var KB_DEF = {},
  KB_NAME = {},
  KB = {}, // 동작 → 지금 키(code)
  KB_REV = {}, // 지금 키 → 동작
  KB_DREV = {}, // 기본 키 → 동작
  KB_WAIT = null; // 키 고르는 중인 동작
var KB_OK =
  /^(Key[A-Z]|Digit\d|Numpad\d|Space|Comma|Period|Slash|Semicolon|Quote|BracketLeft|BracketRight|Minus|Equal|Backslash)$/;
KB_ACTS.forEach(function (a) {
  KB_DEF[a[0]] = a[2];
  KB_NAME[a[0]] = a[1];
  KB_DREV[a[2]] = a[0];
});
function kbBuild() {
  KB_REV = {};
  for (var k in KB) KB_REV[KB[k]] = k;
}
function kbLoad() {
  var s = {};
  try {
    s = JSON.parse(ls("legendrpg_keys_v1") || "{}") || {};
  } catch (e) {}
  KB = {};
  var used = {};
  KB_ACTS.forEach(function (a) {
    var c = s[a[0]];
    KB[a[0]] = typeof c === "string" && KB_OK.test(c) ? c : a[2];
  });
  /* 저장이 꼬여 같은 키가 둘이면 뒤엣것은 기본 키로 (그것도 겹치면 비워 둠) */
  KB_ACTS.forEach(function (a) {
    var c = KB[a[0]];
    if (used[c]) KB[a[0]] = used[a[2]] ? "" : a[2];
    used[KB[a[0]]] = 1;
  });
  kbBuild();
}
function kbSave() {
  var o = {};
  for (var k in KB) if (KB[k] !== KB_DEF[k]) o[k] = KB[k];
  ls("legendrpg_keys_v1", JSON.stringify(o));
}
function kbLblOf(c) {
  if (!c) return "없음";
  var m = /^Key([A-Z])$/.exec(c) || /^Digit(\d)$/.exec(c);
  if (m) return m[1];
  m = /^Numpad(\d)$/.exec(c);
  if (m) return "Num" + m[1];
  return (
    {
      Space: "Space",
      Comma: ",",
      Period: ".",
      Slash: "/",
      Semicolon: ";",
      Quote: "'",
      BracketLeft: "[",
      BracketRight: "]",
      Minus: "-",
      Equal: "=",
      Backslash: "\\",
    }[c] || c
  );
}
/* 동작의 지금 키 글자 (공지 조작법·버튼 글자) */
function kbL(a) {
  return kbLblOf(KB[a]);
}
/* 버튼 글자의 "(F)" · "(V)" · "(F · 이동키)"를 지금 키로 */
function kbTxt(s) {
  /* 손가락으로 할 때는 키 글자가 필요 없음 */
  if (document.body.classList.contains("touch"))
    return String(s)
      .replace(/ ?\([FV]\)/g, "")
      .replace("(F · ", "(");
  if (KB.act === "KeyF" && KB.spec === "KeyV") return s;
  return String(s)
    .replace(/\(F( ·|\))/g, "(" + kbL("act") + "$1")
    .replace(/\(V\)/g, "(" + kbL("spec") + ")");
}
function kbKeyOf(c) {
  var m = /^Key([A-Z])$/.exec(c);
  if (m) return m[1].toLowerCase();
  m = /^(?:Digit|Numpad)(\d)$/.exec(c);
  if (m) return m[1];
  return c === "Space" ? " " : c;
}
function kbTyping(e) {
  var t = e.target,
    tag = t && t.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || (t && t.isContentEditable);
}
var KB_SYN = false; /* 바꾼 키를 원래 키로 다시 보내는 중 (macro.js가 가짜 키로 보지 않게) */
function kbRoute(e) {
  if (!e.isTrusted || kbTyping(e)) return;
  if (KB_WAIT) {
    if (e.type !== "keydown") return;
    e.preventDefault();
    e.stopImmediatePropagation();
    kbPick(e.code);
    return;
  }
  var c = e.code,
    a = KB_REV[c];
  if (a) {
    var d = KB_DEF[a];
    if (d === c) return; /* 기본 키 그대로 */
    e.preventDefault();
    e.stopImmediatePropagation();
    KB_SYN = true;
    window.dispatchEvent(
      new KeyboardEvent(e.type, {
        code: d,
        key: kbKeyOf(d),
        repeat: e.repeat,
        bubbles: true,
        cancelable: true,
      }),
    );
    KB_SYN = false;
    return;
  }
  /* 다른 키로 옮긴 동작의 원래 키 → 막음 (한 키에 한 동작) */
  if (KB_DREV[c]) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
}
/* 매크로 보기(macro.js)가 바꾸기 전의 진짜 키를 먼저 봄 */
["keydown", "keyup"].forEach(function (ev) {
  window.addEventListener(
    ev,
    function (e) {
      if (typeof mcInput === "function") mcInput(e);
    },
    true,
  );
});
window.addEventListener("keydown", kbRoute, true);
window.addEventListener("keyup", kbRoute, true);

/* ---------- 설정 창 ---------- */
var KB_MSG = "";
function kbPick(c) {
  var a = KB_WAIT;
  KB_WAIT = null;
  if (c === "Escape") {
    KB_MSG = "";
  } else if (!KB_OK.test(c)) {
    KB_MSG = "그 키(" + kbLblOf(c) + ")는 쓸 수 없어요 (방향키·Esc·Enter 등은 고정)";
  } else {
    var b = KB_REV[c];
    if (b && b !== a) {
      KB[b] = KB[a]; /* 이미 쓰던 동작과 서로 바꿈 */
      KB_MSG =
        KB_NAME[b] + " ↔ " + KB_NAME[a] + " 키를 서로 바꿨어요 (" + KB_NAME[b] + " = " + kbLblOf(KB[b]) + ")";
    } else KB_MSG = KB_NAME[a] + " = " + kbLblOf(c);
    KB[a] = c;
    kbBuild();
    kbSave();
    kbLabels();
  }
  for (var k in keys) keys[k] = false; /* 눌린 채로 남지 않게 */
  kbRender();
}
function kbRender() {
  var el = $("kbbox");
  if (!el) return;
  el.innerHTML =
    '<div class="kbhead">키 설정<small>버튼을 누르고 바꿀 키를 누르세요 · 이미 쓰는 키면 서로 바뀌어요 · Esc 취소</small></div>' +
    '<div class="kbgrid">' +
    KB_ACTS.map(function (x) {
      var w = KB_WAIT === x[0];
      return (
        '<div class="kbrow"><span>' +
        x[1] +
        '</span><button class="sbtn kbk' +
        (w ? " wait" : "") +
        (KB[x[0]] !== x[2] ? " chg" : "") +
        '" data-kb="' +
        x[0] +
        '">' +
        (w ? "키 입력…" : kbL(x[0])) +
        "</button></div>"
      );
    }).join("") +
    "</div>" +
    '<div class="kbfoot"><span class="kbmsg">' +
    KB_MSG +
    '</span><button class="sbtn" id="kbreset">기본값으로</button></div>' +
    '<div class="kbnote">방향키로도 이동할 수 있어요 · Esc 설정 · Enter 채팅은 고정</div>';
}
var kbRender0 = renderSet;
renderSet = function () {
  kbRender0();
  $("setbody").insertAdjacentHTML("beforeend", '<div id="kbbox"></div>');
  KB_WAIT = null;
  KB_MSG = "";
  kbRender();
};
$("setbody").addEventListener("click", function (e) {
  var t = e.target;
  if (t.dataset && t.dataset.kb) {
    t.blur();
    KB_WAIT = KB_WAIT === t.dataset.kb ? null : t.dataset.kb;
    KB_MSG = "";
    kbRender();
  } else if (t.id === "kbreset") {
    KB_WAIT = null;
    KB = {};
    KB_ACTS.forEach(function (a) {
      KB[a[0]] = a[2];
    });
    kbBuild();
    kbSave();
    kbLabels();
    KB_MSG = "기본 키로 되돌렸어요";
    kbRender();
  }
});
/* 처음부터 HTML에 있는 버튼 글자 */
var KB_BTNS = ["smbtn", "innbtn", "jobbtn", "shopbtn", "trbtn", "lzbtn", "pcbtn"];
function kbLabels() {
  KB_BTNS.forEach(function (id) {
    var b = $(id);
    if (!b) return;
    if (!b.dataset.kb0) b.dataset.kb0 = b.textContent;
    b.textContent = kbTxt(b.dataset.kb0);
  });
  /* 메뉴 버튼 아래 작은 키 글자 */
  [
    ["invbtn", "inv"],
    ["statbtn", "stat"],
    ["qlbtn", "qlog"],
    ["ntbtn", "notice"],
    ["partybtn", "party"],
    ["dexbtn", "book"],
  ].forEach(function (r) {
    var sm = $(r[0]) && $(r[0]).querySelector("small");
    if (sm) sm.textContent = kbL(r[1]);
  });
  if (typeof npcLbl !== "undefined") npcLbl = null; /* 퀘스트 NPC 버튼 다시 쓰기 */
}
kbLoad();
kbLabels();
/* 손가락 ↔ 키보드로 바뀌면(mobile.js body.touch) 버튼의 "(F)"도 숨기거나 다시 보임 */
(function () {
  var was = null;
  new MutationObserver(function () {
    var on = document.body.classList.contains("touch");
    if (on !== was) {
      was = on;
      kbLabels();
    }
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
})();
