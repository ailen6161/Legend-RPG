"use strict";
/* ===== 설정 ===== */
var OPT = { shake: true, help: true };
try {
  var _o = JSON.parse(ls("legendrpg_opt") || "{}");
  if (typeof _o.shake === "boolean") OPT.shake = _o.shake;
  if (typeof _o.help === "boolean") OPT.help = _o.help;
} catch (e) {}
var _v = parseFloat(ls("legendrpg_vol"));
if (!isNaN(_v)) VOL = Math.max(0, Math.min(1, _v));
function saveOpt() {
  ls("legendrpg_opt", JSON.stringify(OPT));
}
function applyOpt() {
  $("help").style.visibility = OPT.help ? "visible" : "hidden";
}
function renderSet() {
  $("setbody").innerHTML =
    '<div class="row"><span>배경음악 음량<small>' +
    Math.round(VOL * 100) +
    '%</small></span><input type="range" id="o_vol" min="0" max="100" value="' +
    Math.round(VOL * 100) +
    '"></div>' +
    '<div class="row"><span>소리 끄기</span><input type="checkbox" id="o_mute"' +
    (muted ? " checked" : "") +
    "></div>" +
    '<div class="row"><span>화면 흔들림<small>보스 공격·충격 때 화면이 흔들려요</small></span><input type="checkbox" id="o_shake"' +
    (OPT.shake ? " checked" : "") +
    "></div>" +
    '<div class="row"><span>조작 도움말 표시</span><input type="checkbox" id="o_help"' +
    (OPT.help ? " checked" : "") +
    "></div>" +
    '<div class="row"><span>프롤로그</span><button class="sbtn" id="o_story">다시 보기</button></div>' +
    '<div class="row"><span>저장 데이터 초기화<small>레벨·아이템·능력치가 모두 지워져요</small></span><button class="sbtn danger" id="o_wipe">초기화</button></div>';
}
function toggleSet() {
  var e = $("setp"),
    on = e.style.display !== "block";
  e.style.display = on ? "block" : "none";
  if (on) renderSet();
}
$("setbtn").addEventListener("click", function () {
  this.blur();
  toggleSet();
});
$("setclose").addEventListener("click", function () {
  $("setp").style.display = "none";
});
$("setbody").addEventListener("input", function (e) {
  if (e.target.id === "o_vol") {
    VOL = e.target.value / 100;
    ls("legendrpg_vol", String(VOL));
    e.target.previousSibling.querySelector("small").textContent = e.target.value + "%";
  }
});
$("setbody").addEventListener("change", function (e) {
  var t = e.target;
  if (t.id === "o_mute") {
    muted = t.checked;
    ls("legendrpg_mute", muted ? "1" : "0");
    muteIcon();
    unlockMus();
  } else if (t.id === "o_shake") {
    OPT.shake = t.checked;
    saveOpt();
  } else if (t.id === "o_help") {
    OPT.help = t.checked;
    saveOpt();
    applyOpt();
  }
});
$("setbody").addEventListener("click", function (e) {
  var t = e.target;
  if (t.id === "o_story") {
    $("setp").style.display = "none";
    playStory();
  } else if (t.id === "o_wipe") {
    if (!confirm("정말 저장 데이터를 모두 지울까요? 되돌릴 수 없어요.")) return;
    started = false;
    try {
      localStorage.removeItem(SK);
    } catch (_) {}
    location.reload();
  }
});
applyOpt();
