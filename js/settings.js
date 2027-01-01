"use strict";
/* ===== 설정 ===== */
var OPT = {
  shake: true,
  help: true,
  edge: true,
  amb: true,
  sha: true,
  day: true,
  depth: true,
  sun: true,
  gfx: "auto" /* 화질: auto · high · mid · low (ground.js liteN) */,
};
var GFX = [
  ["auto", "자동"],
  ["high", "높음"],
  ["mid", "보통"],
  ["low", "낮음"],
];
try {
  var _o = JSON.parse(ls("legendrpg_opt") || "{}");
  if (typeof _o.shake === "boolean") OPT.shake = _o.shake;
  if (typeof _o.edge === "boolean") OPT.edge = _o.edge;
  if (typeof _o.amb === "boolean") OPT.amb = _o.amb;
  if (typeof _o.sha === "boolean") OPT.sha = _o.sha;
  if (typeof _o.day === "boolean") OPT.day = _o.day;
  if (typeof _o.depth === "boolean") OPT.depth = _o.depth;
  if (typeof _o.sun === "boolean") OPT.sun = _o.sun;
  if (/^(auto|high|mid|low)$/.test(_o.gfx)) OPT.gfx = _o.gfx;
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
/* 켜고 끄는 줄. n = 이 화질 단계부터는 저절로 꺼지는 것 (ground.js liteN), why = 다른 까닭으로 꺼져 있을 때 그 글 */
function setRow(k, name, txt, n, why) {
  var off = why || (n && liteN() >= n);
  return (
    '<div class="row' +
    (off ? " off" : "") +
    '"><span>' +
    name +
    "<small>" +
    (why || (off ? "화질 [" + GFX[liteN() + 1][1] + "]에서는 꺼져요" : txt)) +
    '</small></span><input type="checkbox" id="o_' +
    k +
    '"' +
    (OPT[k] && !off ? " checked" : "") +
    (off ? " disabled" : "") +
    "></div>"
  );
}
/* 화질 고르기 (유저 2026.12.26 "그래픽 설정할 수 있게도") */
function setGfx() {
  var T = {
    auto: "기기가 느리면 저절로 낮춰요 · 지금은 [" + GFX[liteN() + 1][1] + "]",
    high: "모든 효과를 다 보여 줘요",
    mid: "떠다니는 작은 효과와 광장 흐림을 빼요",
    low: "화창한 색과 움직이는 그림자까지 빼서 가장 가벼워요",
  };
  return (
    '<div class="row gfx"><span>화질<small>' +
    T[OPT.gfx] +
    '</small></span><div class="gseg">' +
    GFX.map(function (q) {
      return (
        '<button class="sbtn' +
        (q[0] === OPT.gfx ? " on" : "") +
        '" data-gfx="' +
        q[0] +
        '">' +
        q[1] +
        "</button>"
      );
    }).join("") +
    "</div></div>"
  );
}
function renderSet() {
  $("setbody").innerHTML =
    '<div class="seth">소리</div>' +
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
    '<div class="seth">그래픽</div>' +
    setGfx() +
    (!PHONE && gpuOff() /* 휴대폰에는 이 설정이 없음 */
      ? '<div class="row"><span>그래픽 가속이 꺼져 있는 것 같아요<small>크롬 설정 → 시스템 → "가능한 경우 그래픽 가속 사용"을 켜고 크롬을 다시 열면 훨씬 부드러워요</small></span></div>'
      : "") +
    setRow("sha", "햇빛 그림자", "나무·집·몬스터·사람 그림자가 바닥에 누워요") +
    setRow("edge", "장애물 그림자", "못 지나가는 물건 밑에 그림자를 깔아 줘요") +
    setRow(
      "day",
      "낮과 밤 · 어둠",
      "지금 시각에 맞춰 낮·저녁·밤이 되고, 유적·던전은 불빛 둘레만 밝아요. 끄면 늘 밝아요",
    ) +
    setRow("sun", "화창한 낮 색", "낮에 색이 더 밝고 진해져요", 2) +
    setRow("amb", "지역 분위기", "꽃가루·낙엽·눈·바다 밑 물결 빛 같은 작은 효과", 1) +
    setRow(
      "depth",
      "광장 멀리 흐림",
      "광장에서 화면 위아래 끝이 사진처럼 살짝 흐려져요",
      1,
      PHONE && OPT.gfx !== "high" ? "휴대폰에서는 화질 [높음]일 때만 켜져요" : "",
    ) +
    setRow("shake", "화면 흔들림", "보스 공격·충격 때 화면이 흔들려요") +
    '<div class="seth">그 밖에</div>' +
    (typeof acctStatus === "function"
      ? '<div class="row"><span>서버 저장<small>' + acctStatus() + "</small></span></div>"
      : "") +
    (DEV_OK
      ? '<div class="row"><span>개발자 창<small>F2 · ` 키와 같아요</small></span><button class="sbtn" id="o_dev">열기</button></div>'
      : "") +
    (appCan()
      ? '<div class="row"><span>앱으로 설치<small>크롬북 · 컴퓨터 · 휴대폰에 앱처럼 넣어요</small></span><button class="sbtn" id="o_app">설치</button></div>'
      : "") +
    '<div class="row"><span>신고 · 차단<small>채팅에서 이름을 눌러도 열려요</small></span><button class="sbtn" id="o_safe">열기</button></div>' +
    '<div class="row"><span>문의<small>버그 · 신고 · 개인정보</small></span><button class="sbtn" id="o_ask">보내기</button></div>' +
    '<div class="row"><span>약관<small><a href="' +
    safePage("terms") +
    '" target="_blank" rel="noopener">이용 약관</a> · <a href="' +
    safePage("privacy") +
    '" target="_blank" rel="noopener">개인정보처리방침</a></small></span></div>' +
    '<div class="row"><span>프롤로그</span><button class="sbtn" id="o_story">다시 보기</button></div>' +
    '<div class="row"><span>저장 데이터 초기화<small>레벨·아이템·능력치가 모두 지워져요</small></span><button class="sbtn danger" id="o_wipe">초기화</button></div>' +
    (ACCT.user && (LGN.me.mail || LGN.me.on)
      ? '<div class="row"><span>이메일<small>' +
        (LGN.me.mail ? ptEsc(LGN.me.mail) : "연결하면 비밀번호를 잊어도 들어올 수 있어요") +
        "</small></span>" +
        (LGN.me.on && LGN.me.pw
          ? '<button class="sbtn" id="o_mail">' + (LGN.me.mail ? "바꾸기" : "연결") + "</button>"
          : "") +
        "</div>"
      : "") +
    (ACCT.user
      ? '<div class="row"><span>계정 삭제<small>아이디와 기록이 서버에서 모두 지워져요</small></span><button class="sbtn danger" id="o_erase">삭제</button></div>'
      : "");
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
  } else if (/^o_(shake|edge|amb|sha|day|depth|sun)$/.test(t.id)) {
    OPT[t.id.slice(2)] = t.checked;
    if (t.id === "o_amb") ambZ = "?";
    saveOpt();
  }
});
$("setbody").addEventListener("click", function (e) {
  var t = e.target;
  /* 줄 아무 데나 눌러도 켜고 꺼짐 (네모 칸만 누르기에는 작음) */
  var bx =
    t.type !== "checkbox" && t.closest(".row") && t.closest(".row").querySelector("input[type=checkbox]");
  if (bx) return bx.click();
  if (t.dataset.gfx) {
    t.blur();
    OPT.gfx = t.dataset.gfx;
    saveOpt();
    liteReset();
    var y = this.scrollTop;
    renderSet();
    this.scrollTop = y;
  } else if (t.id === "o_dev") {
    $("setp").style.display = "none";
    if (typeof devToggle === "function") devToggle();
  } else if (t.id === "o_app") {
    t.blur();
    appInstall();
  } else if (t.id === "o_story") {
    $("setp").style.display = "none";
    playStory();
  } else if (t.id === "o_safe") {
    $("setp").style.display = "none";
    safeOpen();
  } else if (t.id === "o_ask") {
    $("setp").style.display = "none";
    safeAsk();
  } else if (t.id === "o_mail") {
    $("setp").style.display = "none";
    safeMail();
  } else if (t.id === "o_erase") {
    $("setp").style.display = "none";
    safeErase();
  } else if (t.id === "o_wipe") {
    var acc = typeof ACCT !== "undefined" && ACCT.user && !ACCT.off;
    askYes(
      "정말 저장 데이터를 모두 지울까요? 되돌릴 수 없어요." +
        (acc ? "\n(계정에 저장된 기록도 처음으로 돌아가요)" : ""),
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
    /* 계정: 서버 기록도 Lv.1 처음 상태로 덮어쓴다 (안 그러면 다시 불러와서 초기화가 안 됨) */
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
