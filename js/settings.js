"use strict";
/* ===== 설정 ===== */
var OPT = { shake: true, help: true, edge: true, amb: true, sha: true, day: true, depth: true };
try {
  var _o = JSON.parse(ls("legendrpg_opt") || "{}");
  if (typeof _o.shake === "boolean") OPT.shake = _o.shake;
  if (typeof _o.edge === "boolean") OPT.edge = _o.edge;
  if (typeof _o.amb === "boolean") OPT.amb = _o.amb;
  if (typeof _o.sha === "boolean") OPT.sha = _o.sha;
  if (typeof _o.day === "boolean") OPT.day = _o.day;
  if (typeof _o.depth === "boolean") OPT.depth = _o.depth;
  if (typeof _o.help === "boolean") OPT.help = _o.help;
} catch (e) {}
var _v = parseFloat(ls("legendrpg_vol"));
if (!isNaN(_v)) VOL = Math.max(0, Math.min(1, _v));
function saveOpt() {
  ls("legendrpg_opt", JSON.stringify(OPT));
}
function applyOpt() {
  /* 왼쪽 위 조작 안내 글(#help)은 지움(유저 요청). 조작법은 공지사항(N) 조작법 탭에 있다 */
}
function renderSet() {
  $("setbody").innerHTML =
    (MUS_ONE
      ? '<div class="row"><span>배경음악 음량<small>아이폰은 옆의 음량 버튼으로 바꿔요. 무음 모드면 소리가 안 나요</small></span></div>'
      : '<div class="row"><span>배경음악 음량<small>' +
        Math.round(VOL * 100) +
        '%</small></span><input type="range" id="o_vol" min="0" max="100" value="' +
        Math.round(VOL * 100) +
        '"></div>') +
    '<div class="row"><span>소리 끄기</span><input type="checkbox" id="o_mute"' +
    (muted ? " checked" : "") +
    "></div>" +
    '<div class="row"><span>화면 흔들림<small>보스 공격·충격 때 화면이 흔들려요</small></span><input type="checkbox" id="o_shake"' +
    (OPT.shake ? " checked" : "") +
    "></div>" +
    '<div class="row"><span>장애물 그림자<small>못 지나가는 물건 밑에 그림자를 깔아 줘요</small></span><input type="checkbox" id="o_edge"' +
    (OPT.edge ? " checked" : "") +
    "></div>" +
    '<div class="row"><span>지역 분위기<small>꽃가루·낙엽·눈·바다 밑 물결 빛 같은 작은 효과 (렉이 있으면 끄세요)</small></span><input type="checkbox" id="o_amb"' +
    (OPT.amb ? " checked" : "") +
    "></div>" +
    '<div class="row"><span>햇빛 그림자<small>나무·집·몬스터·사람 그림자가 바닥에 누워요 (렉이 있으면 끄세요)</small></span><input type="checkbox" id="o_sha"' +
    (OPT.sha ? " checked" : "") +
    "></div>" +
    '<div class="row"><span>낮과 밤 · 어둠<small>지금 시각에 맞춰 낮·저녁·밤이 되고, 유적·던전은 불빛 둘레만 밝아요. 끄면 늘 밝아요</small></span><input type="checkbox" id="o_day"' +
    (OPT.day ? " checked" : "") +
    "></div>" +
    '<div class="row"><span>광장 멀리 흐림<small>광장에서 화면 위아래 끝이 사진처럼 살짝 흐려져요</small></span><input type="checkbox" id="o_depth"' +
    (OPT.depth ? " checked" : "") +
    "></div>" +
    (typeof acctStatus === "function"
      ? '<div class="row"><span>서버 저장<small>' + acctStatus() + "</small></span></div>"
      : "") +
    (DEV_OK
      ? '<div class="row"><span>개발자 창<small>F2 · ` 키와 같아요</small></span><button class="sbtn" id="o_dev">열기</button></div>'
      : "") +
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
  } else if (t.id === "o_edge") {
    OPT.edge = t.checked;
    saveOpt();
  } else if (t.id === "o_amb") {
    OPT.amb = t.checked;
    ambZ = "?";
    saveOpt();
  } else if (t.id === "o_sha") {
    OPT.sha = t.checked;
    saveOpt();
  } else if (t.id === "o_day") {
    OPT.day = t.checked;
    saveOpt();
  } else if (t.id === "o_depth") {
    OPT.depth = t.checked;
    saveOpt();
  }
});
$("setbody").addEventListener("click", function (e) {
  var t = e.target;
  if (t.id === "o_dev") {
    $("setp").style.display = "none";
    if (typeof devToggle === "function") devToggle();
  } else if (t.id === "o_story") {
    $("setp").style.display = "none";
    playStory();
  } else if (t.id === "o_wipe") {
    var acc = typeof ACCT !== "undefined" && ACCT.user && !ACCT.off;
    askYes(
      "정말 저장 데이터를 모두 지울까요? 되돌릴 수 없어요." +
        (acc ? "\n(학번 계정에 저장된 기록도 처음으로 돌아가요)" : ""),
      "모두 지우기",
    ).then(function (ok) {
      if (ok) optWipe(acc);
    });
  }
});
function optWipe(acc) {
  {
    started = false;
    try {
      localStorage.removeItem(SK);
    } catch (_) {}
    if (!acc) return location.reload();
    /* 학번 계정: 서버 기록도 Lv.1 처음 상태로 덮어쓴다 (안 그러면 다시 불러와서 초기화가 안 됨) */
    sbClient()
      .from("saves")
      .upsert({
        email: ACCT.email,
        user_id: ACCT.user.id,
        nick: myName,
        lv: 1,
        data: { gold: 0, lv: 1, xp: 0, mig: 1 },
        updated_at: new Date().toISOString(),
      })
      .then(function () {
        location.reload();
      });
  }
}
applyOpt();
