"use strict";
/* ===== 누구나 하는 게임이라서 필요한 것 (유저 2026.12.29 "누구나 하게 공개") =====
   - 욕설 거르기 safeMask(글): 보낼 때와 받을 때 둘 다. 전화번호도 가림(모르는 사람과 하는 게임이라)
   - 차단 safeBlocked(기기 id): 채팅 · 파티 초대 · 결투 신청이 안 옴. 이 기기에만 저장
   - 신고: 서버(server/src/index.js report)가 직접 본 채팅만 증거로 남김. 신고하면 차단도 같이 됨
   - 약관 동의(acctAgree) · 계정 삭제(safeErase) · 문의(safeAsk) 창
   chat.js 다음 */
var SAFE_BLK = "legendrpg_block_v1",
  SAFE_AGREE = "legendrpg_agree_v1",
  SAFE = { b: {}, L: [], rep: "", done: {} };
try {
  SAFE.b = JSON.parse(ls(SAFE_BLK) || "{}") || {};
} catch (e) {}

/* ---------- 욕설 거르기 ----------
   한글은 붙어 있는 다른 말과 헷갈리는 것이 많아서("해보지 마" · "도시발전" · "자지 마"), 확실한 것만.
   글자 사이에 점 · 숫자 · 기호를 끼운 것도 잡음. 빈칸을 끼운 것은 보통 말("다시 발견")과 헷갈려서 안 잡음 */
var SAFE_RE = (function () {
  var W =
      "씨발 씨팔 시팔 시바알 씨바 쓰발 썅놈 썅년 병신 븅신 빙신새 지랄 개새끼 개색기 개색끼 개세끼 개쉐이 새끼야 새끼들아 이새끼 저새끼 그새끼 미친놈 미친년 미친새 좆 존나 존내 개년 걸레년 창녀 쌍년 쌍놈 니애미 니엄마 느금마 느금 엠창 애미뒤 애비뒤 보빨 자위하 섹스 쎅스 야동 한남충 김치녀 짱깨 쪽바리 깜둥이 똥꼬충 뒤져라 디져라 자살해 죽여버",
    gap = "[0-9.,_~!@#*^+=\\-]{0,3}",
    L = W.split(" ").map(function (w) {
      return w.split("").join(gap);
    });
  L.push(
    "시" + gap + "발(?![점역전견생행표송])",
    "ㅅ" + gap + "ㅂ",
    "ㅆ" + gap + "ㅂ",
    "ㅂ" + gap + "ㅅ(?!ㅂ)",
    "ㅄ",
    "ㅈ" + gap + "ㄹ",
    "ㅗㅗ+",
    "f+[u*]+c+k\\w*",
    "\\bsh[i1]t\\w*",
    "b[i1]tch\\w*",
    "assh[o0]le",
    "n[i1]gg(?:er|a)\\w*",
    "faggot",
    "\\bporn\\w*",
    "\\bsex\\b",
  );
  return new RegExp(L.join("|"), "gi");
})();
var SAFE_TEL = /01[016789][\s.\-]?\d{3,4}[\s.\-]?\d{4}/g;
function safeMask(s) {
  return String(s)
    .replace(SAFE_TEL, "○○○")
    .replace(SAFE_RE, function (m) {
      return "○".repeat(Math.min(4, m.length));
    });
}
function safeBad(s) {
  return safeMask(s) !== String(s);
}
/* 남의 이름: 같은 이름을 자꾸 거르지 않게 담아 둠 */
var safeNC = new Map();
function safeName(n) {
  n = String(n == null ? "" : n);
  var r = safeNC.get(n);
  if (r === undefined) {
    if (safeNC.size > 300) safeNC.clear();
    safeNC.set(n, (r = safeMask(n)));
  }
  return r;
}
/* 새 닉네임으로 쓸 수 없는 까닭 (없으면 "") */
function safeNick(n) {
  if (/운영자|관리자|admin|gm\d*$/i.test(n)) return "운영자처럼 보이는 이름은 쓸 수 없어요.";
  return safeBad(n) ? "쓸 수 없는 말이 들어 있어요." : "";
}

/* ---------- 차단 ---------- */
function safeBlocked(id) {
  return !!SAFE.b[id];
}
function safeBlock(id, name) {
  if (name === null) delete SAFE.b[id];
  else {
    SAFE.b[id] = String(name || "?").slice(0, 16);
    var k = Object.keys(SAFE.b);
    if (k.length > 200) delete SAFE.b[k[0]];
  }
  ls(SAFE_BLK, JSON.stringify(SAFE.b));
}
/* 받은 채팅 기억 (신고 창에 보여 줄 것만, 새로고침하면 사라짐) */
function safeSaid(id, name, msg) {
  SAFE.L.push({ id: id, n: name, m: msg });
  if (SAFE.L.length > 60) SAFE.L.shift();
}

/* ---------- 신고 · 차단 창 ---------- */
var safeWin = dgEl2(
  "safew",
  '<button id="safex" class="wx" aria-label="닫기">×</button><h2><span>신고 · 차단</span></h2><div id="safeb"></div>',
);
$("safex").addEventListener("click", function () {
  setDisp(safeWin, "none");
});
var SAFE_WHY = ["욕설 · 놀림", "나쁜 이름", "개인정보", "그 밖"];
function safeRow(id, name, msg) {
  var h =
    '<div class="sfr"><span><b>' +
    ptEsc(name) +
    "</b><small>" +
    (SAFE.done[id] ? "신고했어요. 이 사람의 글은 안 보여요" : ptEsc(msg)) +
    "</small></span>" +
    (SAFE.done[id]
      ? ""
      : '<button class="ibtn" data-sr="' +
        ptEsc(id) +
        '">신고</button><button class="ibtn" data-sb="' +
        ptEsc(id) +
        '">차단</button>') +
    "</div>";
  if (SAFE.rep === id)
    h +=
      '<div class="sfw">' +
      SAFE_WHY.map(function (w, i) {
        return '<button class="ibtn" data-sk="' + i + '">' + w + "</button>";
      }).join("") +
      "</div>";
  return h;
}
function safeRender() {
  var seen = {},
    h = "",
    L = SAFE.L.slice().reverse(),
    b = Object.keys(SAFE.b);
  L.forEach(function (c) {
    if (seen[c.id] || (safeBlocked(c.id) && !SAFE.done[c.id])) return;
    seen[c.id] = 1;
    h += safeRow(c.id, c.n, c.m);
  });
  Object.keys(NET.players || {}).forEach(function (id) {
    if (id === MY_ID || seen[id] || (safeBlocked(id) && !SAFE.done[id])) return;
    h += safeRow(id, safeName(NET.players[id].name), "Lv." + (NET.players[id].lv | 0 || 1));
  });
  $("safeb").innerHTML =
    '<div class="seth">채팅한 사람 · 접속한 사람</div>' +
    (h || '<p class="mt">지금은 다른 사람이 없어요.</p>') +
    '<div class="seth">차단한 사람</div>' +
    (b
      .map(function (id) {
        return (
          '<div class="sfr"><span><b>' +
          ptEsc(SAFE.b[id]) +
          '</b></span><button class="ibtn" data-su="' +
          ptEsc(id) +
          '">풀기</button></div>'
        );
      })
      .join("") || '<p class="mt">없어요.</p>');
}
function safeOpen(id) {
  SAFE.rep = id || "";
  SAFE.done = {};
  safeRender();
  setDisp(safeWin, "block");
  $("safeb").scrollTop = 0;
}
function safeWho(id) {
  for (var i = SAFE.L.length - 1; i >= 0; i--) if (SAFE.L[i].id === id) return SAFE.L[i].n;
  return safeName((NET.players[id] || {}).name || "?");
}
$("safeb").addEventListener("click", function (e) {
  var t = e.target.closest("button");
  if (!t) return;
  t.blur();
  var d = t.dataset;
  if (d.sr) SAFE.rep = SAFE.rep === d.sr ? "" : d.sr;
  else if (d.sb) safeBlock(d.sb, safeWho(d.sb));
  else if (d.su) {
    safeBlock(d.su, null);
    delete SAFE.done[d.su];
  } else if (d.sk) return safeReport(SAFE.rep, +d.sk);
  safeRender();
});
function safeSay(t, bad) {
  fx.push({ x: P.x, y: P.y - 46, t: 2.6, s: t, c: bad ? "#ff9a7a" : "#8affc1" });
}
function safeErrTx(m) {
  return /too many/.test(m)
    ? "신고 · 문의는 하루 10번까지예요"
    : /login|denied/.test(m)
      ? "로그인해야 할 수 있어요"
      : /gone/.test(m)
        ? "이미 나간 사람이에요. 차단은 할 수 있어요"
        : "서버에 닿지 않아요. 잠시 뒤에 다시 해 주세요";
}
function safeReport(id, kind) {
  var name = safeWho(id);
  sbClient()
    .rpc("report", { id: id, kind: kind, nick: name })
    .then(function (r) {
      if (r.error) return askYes(safeErrTx(r.error.message || ""), "확인", null);
      SAFE.rep = "";
      SAFE.done[id] = 1;
      safeBlock(id, name);
      safeRender();
    });
}

/* ---------- 글을 적거나 고르는 작은 창 (askYes와 같은 모양) ---------- */
var safeBox = document.createElement("div"),
  safeRes = null;
safeBox.id = "acw";
document.body.appendChild(safeBox);
/* 안에 넣을 html, 확인 글자, 확인을 눌렀을 때 할 일(false나 글을 돌려주면 안 닫힘) → Promise(true/false) */
function safeForm(html, yes, ok, red) {
  if (safeRes) safeRes(false);
  safeBox.innerHTML =
    '<div class="box">' +
    html +
    '<p class="acerr"></p><div class="askb"><button class="' +
    (red ? "ca" : "no") +
    '">취소</button><button class="' +
    (red ? "no" : "bt") +
    ' yes">' +
    yes +
    "</button></div></div>";
  safeBox.style.display = "flex";
  return new Promise(function (res) {
    safeRes = function (v) {
      safeRes = null;
      safeBox.style.display = "none";
      safeBox.innerHTML = "";
      res(v);
    };
    var y = safeBox.querySelector(".yes");
    safeBox.querySelector(".askb button").onclick = function () {
      if (safeRes) safeRes(false);
    };
    y.onclick = async function () {
      y.disabled = true;
      var r = await ok();
      y.disabled = false;
      if (r === true) return safeRes && safeRes(true);
      var er = safeBox.querySelector(".acerr");
      if (er) er.textContent = r || "";
    };
  });
}
/* 글을 치는 동안 게임 키가 안 먹게. Esc = 취소 */
safeBox.addEventListener("keydown", function (e) {
  e.stopPropagation();
  if (e.key === "Escape" && safeRes) safeRes(false);
});
/* 약관 쪽 주소: 링크로 하면 같은 곳, 파일로 하면 서버 */
function safePage(k) {
  return location.protocol === "file:" ? CF_URL + "/" + k : k + ".html";
}
/* 약관 동의: 가입할 때, 예전부터 하던 사람은 이 기기에서 한 번 */
function acctAgree(isNew) {
  return safeForm(
    '<div class="qban"><b>' +
      (isNew ? "가입하기 전에" : "약관 동의") +
      "</b></div>" +
      '<label class="acl"><input type="checkbox" id="ag1"><span>만 14세 이상이에요</span></label>' +
      '<label class="acl"><input type="checkbox" id="ag2"><span>이용 약관과 개인정보처리방침에 동의해요</span></label>' +
      '<p class="aclk"><a href="' +
      safePage("terms") +
      '" target="_blank" rel="noopener">이용 약관 보기</a><a href="' +
      safePage("privacy") +
      '" target="_blank" rel="noopener">개인정보처리방침 보기</a></p>' +
      (isNew && LGN.pg !== "code"
        ? '<p class="mt">비밀번호를 잊으면 찾을 수 없어요. 꼭 적어 두세요.</p>'
        : ""),
    isNew ? "가입하기" : "시작하기",
    function () {
      if (!$("ag1").checked) return "만 14세 이상만 할 수 있어요.";
      if (!$("ag2").checked) return "약관에 동의해야 할 수 있어요.";
      ls(SAFE_AGREE, "1");
      return true;
    },
  );
}
/* 계정 삭제 (설정 창). 서버의 delete_me가 비밀번호를 다시 확인함. 비밀번호가 없는 이메일 계정은 메일로 받은 코드로 */
async function safeErase() {
  var id = ACCT.email.split("@")[0],
    info = await sbClient().rpc("mail_get", {}),
    byCode = !info.error && info.data && !info.data.pw;
  if (byCode) {
    if (
      !(await askYes(
        "계정을 지우려면 확인 코드가 필요해요.\n" + info.data.mail + "로 보낼까요?",
        "코드 보내기",
      ))
    )
      return;
    var sent = await sbClient().ask("code", { why: "del" });
    if (sent.error && !/^wait/.test(sent.error.message))
      return void askYes(lgnErr(sent.error.message), "확인", null);
  }
  safeForm(
    '<div class="qban"><b>계정 삭제</b></div><p>' +
      ptEsc(lgnTitle()) +
      " 계정과 레벨 · 장비가 서버에서 모두 지워져요. <b>되돌릴 수 없어요.</b></p>" +
      (byCode
        ? '<input id="erpw" inputmode="numeric" maxlength="12" placeholder="메일로 받은 코드 6자리" autocomplete="one-time-code">'
        : '<input id="erpw" type="password" maxlength="72" placeholder="비밀번호" autocomplete="current-password">'),
    "모두 지우기",
    async function () {
      var v = $("erpw").value;
      if (!v) return byCode ? "코드를 적어 주세요." : "비밀번호를 적어 주세요.";
      var r = await sbClient().ask("delete_me", byCode ? { code: v } : { email: id, pw: v });
      return r.error ? lgnErr(r.error.message) : true;
    },
    true,
  ).then(async function (ok) {
    if (!ok) return;
    started = false; /* 지운 기록을 다시 저장하지 않게 */
    lgnDrop(ACCT.email); /* 계정 고르는 창의 목록에서도 (login.js) */
    ACCT.off = true;
    [SK, NK, ACCT_OWNER, ACCT_UNSYNC, CF_AUTH].forEach(function (k) {
      try {
        localStorage.removeItem(k);
      } catch (e) {}
    });
    await askYes("계정을 지웠어요. 그동안 해 줘서 고마워요.", "확인", null);
    location.reload();
  });
}
/* 쓰던 계정에 이메일 연결 (설정 창): 비밀번호 확인 → 코드 → 연결. 다음부터 이메일로도 들어옴 */
async function safeMail() {
  var to = "";
  var ok = await safeForm(
    '<div class="qban"><b>이메일 연결</b></div><p>연결하면 비밀번호를 잊어도 이메일로 들어올 수 있어요. 캐릭터는 그대로예요.</p>' +
      '<input id="mlto" type="email" maxlength="100" placeholder="이메일" autocomplete="email"><input id="mlpw" type="password" maxlength="72" placeholder="지금 비밀번호" autocomplete="current-password">',
    "코드 받기",
    async function () {
      to = $("mlto").value.trim().toLowerCase();
      if (!LGN_MAIL.test(to)) return "이메일을 다시 확인해 주세요.";
      if (!$("mlpw").value) return "비밀번호를 적어 주세요.";
      var r = await sbClient().ask("code", { why: "link", to: to, pw: $("mlpw").value });
      return r.error ? lgnErr(r.error.message) : true;
    },
  );
  if (!ok) return;
  ok = await safeForm(
    '<div class="qban"><b>이메일 연결</b></div><p>' +
      ptEsc(to) +
      '로 코드를 보냈어요. 안 보이면 스팸함도 봐 주세요.</p><input id="mlcd" inputmode="numeric" maxlength="12" placeholder="코드 6자리" autocomplete="one-time-code">',
    "연결하기",
    async function () {
      var r = await sbClient().rpc("mail_link", { to: to, code: $("mlcd").value });
      return r.error ? lgnErr(r.error.message) : true;
    },
  );
  if (!ok) return;
  lgnMailGet(true);
  askYes("이메일을 연결했어요. 다음부터 이메일로도 로그인할 수 있어요.", "확인", null);
}
/* 문의 보내기 (관리 페이지 6번에 보임) */
function safeAsk() {
  safeForm(
    '<div class="qban"><b>문의 보내기</b></div><textarea id="astx" maxlength="500" placeholder="버그 · 신고 · 개인정보 문의를 적어 주세요 (500자)"></textarea><p class="mt">답장은 못 보내요. 전화번호나 이름은 적지 마세요.</p>',
    "보내기",
    async function () {
      var t = $("astx").value.trim();
      if (t.length < 2) return "내용을 적어 주세요.";
      var r = await sbClient().rpc("report", { kind: 4, text: t });
      return r.error ? safeErrTx(r.error.message || "") : true;
    },
  ).then(function (ok) {
    if (ok) safeSay("문의를 보냈어요. 고마워요!");
  });
}
