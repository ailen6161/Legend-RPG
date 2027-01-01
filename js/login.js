"use strict";
/* ===== 로그인 창 (유저 2027.1.1 "그 로그인 개편해줘 그 구글 계정 로그인창 알음? 그런식으로") =====
   구글의 "계정을 선택하세요"처럼: 왼쪽에 큰 제목, 오른쪽에 이 기기에서 쓴 계정들. 고르면 비밀번호만 적음.
   - 쪽(LGN.pg): pick 고르기 · pw 고른 계정의 비밀번호 · in 다른 계정 · new 만들기
   - 목록(LGN_K)은 이 기기에만. 아이디 · 닉네임 · 레벨 · 직업뿐이고 비밀번호와 접속 표는 적지 않음
     (학교 컴퓨터는 여럿이 쓰니 다른 계정으로 바꾸면 앞 계정은 로그아웃됨 → 다시 고르면 비밀번호를 물음)
   - 진짜 로그인 · 가입은 account.js acctLogin, 약관 동의는 safety.js acctAgree. 글 칸 이름(#acid · #acpw)은 예전과 같음
   - 시작 화면 구석의 작은 칸 = acctRender. 로그인하지 않고 [시작하기]를 누르면 이 창이 뜨고, 로그인하면 바로 시작(LGN.go)
   safety.js 다음 */
var LGN_K = "legendrpg_accts_v1",
  LGN = { pg: "", go: false, L: [], cur: null, rm: false, busy: false },
  lgnBox = document.createElement("div");
lgnBox.id = "lgw";
lgnBox.innerHTML =
  '<div class="box" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="lgt"><button class="wx" data-lg="x" aria-label="닫기"></button>' +
  '<div class="lgl"><i class="lglogo"></i><h3 id="lgt"></h3><p id="lgs"></p></div><div class="lgr"></div>' +
  '<div class="lgf"><span></span><a data-p="privacy" target="_blank" rel="noopener">개인정보처리방침</a><a data-p="terms" target="_blank" rel="noopener">이용 약관</a></div></div>';
document.body.appendChild(lgnBox);

/* ---------- 이 기기에서 쓴 계정 목록: [{e 계정 열쇠, n 닉네임, l 레벨, j 직업, v 진화, t 마지막에 쓴 때}] ---------- */
try {
  LGN.L = (JSON.parse(ls(LGN_K)) || []).filter(function (a) {
    return a && acctOK(a.e);
  });
} catch (e) {}
function lgnSave() {
  LGN.L.sort(function (a, b) {
    return b.t - a.t;
  });
  LGN.L.length = Math.min(8, LGN.L.length);
  ls(LGN_K, JSON.stringify(LGN.L));
}
function lgnFind(em) {
  return LGN.L.find(function (a) {
    return a.e === em;
  });
}
/* 로그인했을 때 · 서버에 저장했을 때 (account.js). d = 저장 기록 */
function lgnNote(em, nick, d) {
  if (!acctOK(em)) return;
  var a = lgnFind(em);
  if (!a) LGN.L.push((a = { e: em }));
  a.t = Date.now();
  if (nick) a.n = String(nick).slice(0, 12);
  if (d && d.lv) {
    a.l = d.lv | 0;
    a.j = JOBS[d.job] ? d.job : "";
    a.v = d.ev ? 1 : 0;
  }
  lgnSave();
}
function lgnDrop(em) {
  LGN.L = LGN.L.filter(function (a) {
    return a.e !== em;
  });
  lgnSave();
}
/* 이 창이 생기기 전부터 하던 기기: 남아 있는 기록의 주인을 목록에 */
(function () {
  var o = ls(ACCT_OWNER);
  if (!acctOK(o) || lgnFind(o)) return;
  var d = null;
  try {
    d = JSON.parse(ls(SK));
  } catch (e) {}
  lgnNote(o, ls(NK), d);
})();

/* ---------- 그림과 글 ---------- */
/* 얼굴: 직업 그림(turn.js)의 앞모습에서 머리만. 직업이 없으면 처음 모습, j = "?"면 사람 그림자(다른 계정) */
function lgnAva(c, j, ev) {
  var q = c.getContext("2d");
  q.clearRect(0, 0, 30, 30);
  if (j === "?") {
    /* [x, y, 너비, 높이]를 쌓아서 머리와 어깨 */
    q.fillStyle = "#8a6a4a";
    [
      [12, 5, 6, 12],
      [10, 6, 10, 10],
      [9, 8, 12, 6],
      [10, 19, 10, 9],
      [7, 20, 16, 8],
      [5, 22, 20, 6],
    ].forEach(function (r) {
      q.fillRect(r[0], r[1], r[2], r[3]);
    });
    return;
  }
  var im = imgOn(IMG[JOBS[j] ? "turn_" + j + (ev ? "e" : "") : "leo_front"]);
  if (!im || im.complete === false || !im.width) {
    /* 아직 받는 중: 조금 뒤에 다시 (화면에서 사라졌으면 그만) */
    setTimeout(function () {
      if (c.isConnected) lgnAva(c, j, ev);
    }, 120);
    return;
  }
  q.imageSmoothingEnabled = false;
  if (JOBS[j]) q.drawImage(im, 15, ev ? 9 : 12, 30, 30, 0, 0, 30, 30);
  else q.drawImage(im, 2, 3, 26, Math.round((im.height * 26) / im.width));
}
function lgnAvas(box) {
  box.querySelectorAll("canvas[data-j]").forEach(function (c) {
    lgnAva(c, c.dataset.j, c.dataset.v === "1");
  });
}
function lgnId(a) {
  return a.e.split("@")[0];
}
function lgnWho(a, tag) {
  return (
    '<canvas width="30" height="30" data-j="' +
    (a.j || "") +
    '" data-v="' +
    (a.v ? 1 : 0) +
    '"></canvas><span><b>' +
    ptEsc(safeName(a.n || lgnId(a))) +
    "</b><small>" +
    ptEsc(lgnId(a)) +
    (a.l ? " · Lv." + (a.l | 0) + " " + (a.j ? (a.v ? EV_N[a.j] : JOBS[a.j].n) : "모험가") : "") +
    "</small></span>" +
    (tag || "")
  );
}
/* 시작 화면 구석의 작은 칸 */
function acctRender() {
  var box = $("acct");
  if (!box) return;
  if (ACCT.user) {
    box.innerHTML =
      '<button id="acgo" class="lgrow" title="계정 바꾸기">' +
      lgnWho(lgnFind(ACCT.email) || { e: ACCT.email }) +
      '</button><div class="acb"><button id="acsw">계정 바꾸기</button><button id="acout">로그아웃</button></div>';
  } else
    box.innerHTML =
      '<button id="acgo" class="yes">로그인</button><small>다른 기기에서도 이어서 할 수 있어요</small>';
  lgnAvas(box);
}

/* ---------- 창 ---------- */
function lgnOn() {
  return lgnBox.style.display === "flex";
}
/* go = [시작하기]를 눌러서 떴음 → 로그인하면 바로 시작 */
function lgnOpen(go) {
  if (started) return;
  LGN.go = !!go;
  LGN.rm = false;
  lgnBox.style.display = "flex";
  $("title").inert = true;
  tmsg("");
  lgnBox.querySelectorAll("[data-p]").forEach(function (a) {
    a.href = safePage(a.dataset.p);
  });
  lgnPage(LGN.L.length ? "pick" : "in");
}
function lgnClose() {
  lgnBox.style.display = "none";
  lgnBox.querySelector(".lgr").innerHTML = ""; /* 적던 비밀번호를 남겨 두지 않음 */
  $("title").inert = false;
  LGN.pg = "";
}
function lgnSay(t, err) {
  var e = lgnOn() && $("lger");
  if (!e) return tmsg(t, err);
  e.textContent = t || "";
  e.className = err ? "bad" : "";
}
function lgnPage(pg, a) {
  LGN.pg = pg;
  LGN.cur = a || null;
  var H = {
      pick: LGN.rm
        ? ["지울 계정을 선택하세요", "이 기기의 목록에서만 지워요. 계정과 기록은 그대로 있어요."]
        : ["계정을 선택하세요", "고른 계정으로 모험을 이어서 해요"],
      pw: ["반가워요", "비밀번호를 적어 주세요"],
      in: ["로그인", "내 계정으로 모험을 이어서 해요"],
      new: ["계정 만들기", "다른 기기에서도 이어서 할 수 있어요"],
    }[pg],
    r = lgnBox.querySelector(".lgr"),
    pwOld =
      '<label class="lgi"><span>비밀번호</span><input id="acpw" type="password" maxlength="40" autocomplete="current-password"></label>',
    show = '<label class="acl"><input type="checkbox" id="lgsh"><span>비밀번호 보기</span></label>',
    err = '<p id="lger" role="alert"></p>';
  $("lgt").textContent = H[0];
  $("lgs").textContent = H[1];
  lgnBox.querySelector(".box").className = "box p-" + pg;
  if (pg === "pick") {
    r.innerHTML =
      '<div class="lglist">' +
      LGN.L.map(function (a, i) {
        var on = ACCT.user && ACCT.email === a.e;
        return (
          '<button class="lgrow' +
          (on ? " on" : "") +
          '" data-i="' +
          i +
          '">' +
          lgnWho(a, "<em>" + (LGN.rm ? "지우기" : on ? "로그인됨" : "로그아웃됨") + "</em>") +
          "</button>"
        );
      }).join("") +
      "</div>" +
      (LGN.rm
        ? ""
        : '<button class="lgrow" data-lg="in"><canvas width="30" height="30" data-j="?"></canvas><span><b>다른 계정 사용</b></span></button>') +
      '<div class="lgb"><button class="lgk" data-lg="rm">' +
      (LGN.rm ? "돌아가기" : "목록에서 지우기") +
      "</button></div>";
  } else
    r.innerHTML =
      "<form>" +
      (pg === "pw"
        ? '<button type="button" class="lgrow on" data-lg="back" title="다른 계정 고르기">' +
          lgnWho(a, "<em>바꾸기</em>") +
          '</button><input id="acid" class="lghid" autocomplete="username" tabindex="-1" aria-hidden="true" readonly value="' +
          ptEsc(lgnId(a)) +
          '">' +
          pwOld +
          show
        : '<label class="lgi"><span>아이디</span><input id="acid" maxlength="16" autocomplete="username" autocapitalize="off" spellcheck="false"' +
          (pg === "new" ? ' placeholder="영문으로 시작하는 4~16자"' : "") +
          "></label>" +
          (pg === "in"
            ? pwOld + show
            : '<label class="lgi"><span>비밀번호</span><input id="acpw" type="password" maxlength="40" placeholder="6자 이상" autocomplete="new-password"></label>' +
              '<label class="lgi"><span>한 번 더</span><input id="acpw2" type="password" maxlength="40" autocomplete="new-password"></label>' +
              show)) +
      err +
      '<div class="lgb">' +
      (pg === "pw"
        ? '<button type="button" class="lgk" data-lg="lost">비밀번호를 잊었어요</button>'
        : pg === "in"
          ? '<button type="button" class="lgk" data-lg="new" id="lgnew">계정 만들기</button>'
          : '<button type="button" class="lgk" data-lg="in">이미 계정이 있어요</button>') +
      '<button type="submit" class="yes" id="' +
      (pg === "new" ? "acnew" : "acin") +
      '">' +
      (pg === "new" ? "가입하기" : "로그인") +
      "</button></div></form>" +
      (pg === "new" ? "" : '<p class="lgn">여럿이 쓰는 컴퓨터라면 다 하고 나서 로그아웃해 주세요.</p>');
  lgnAvas(r);
  /* 휴대폰은 글자판이 화면을 가리므로 저절로 띄우지 않음 */
  var f =
    pg === "pick"
      ? r.querySelector(".lgrow")
      : document.body.classList.contains("touch")
        ? lgnBox.firstChild /* 창이 Esc를 받게 */
        : $(pg === "pw" ? "acpw" : "acid");
  if (f) f.focus({ preventScroll: true });
  r.scrollTop = 0;
}
/* 창 안에서 뒤로: 비밀번호 · 만들기 → 고르기(목록이 있으면) → 닫기 */
function lgnBack() {
  if (LGN.rm) LGN.rm = false;
  else if (LGN.pg === "pick" || !LGN.L.length) return lgnClose();
  lgnPage("pick");
}
/* 로그인 · 가입이 됨 (account.js acctLogin) */
function lgnDone(isNew) {
  var go = LGN.go;
  lgnClose();
  if (go) $("tstart").click();
  else tmsg(isNew ? "가입했어요! 시작하기를 눌러 주세요." : "로그인했어요! 시작하기를 눌러 주세요.");
}
/* 로그인 · 가입하기 단추. 다른 계정으로 바꾸는 것이면 앞 계정의 기록을 먼저 서버에 올림 (account.js acctLeave) */
async function lgnSubmit() {
  if (LGN.busy || !$("acpw")) return;
  var isNew = LGN.pg === "new",
    id = $("acid").value.trim().toLowerCase();
  if (isNew && $("acpw2").value !== $("acpw").value) return lgnSay("비밀번호 두 칸이 서로 달라요.", true);
  LGN.busy = true;
  var ok = !ACCT.user || lgnId({ e: ACCT.email }) === id || (await acctLeave());
  LGN.busy = false;
  if (ok && $("acpw")) acctLogin(isNew);
}
function lgnPickRow(a) {
  var on = ACCT.user && ACCT.email === a.e;
  if (!LGN.rm) return on ? lgnDone() : lgnPage("pw", a);
  askYes(
    (a.n || lgnId(a)) +
      " 계정을 목록에서 지울까요?\n" +
      (on ? "이 기기에서 로그아웃돼요. " : "") +
      "계정과 서버 기록은 그대로 있어요.",
    "지우기",
  ).then(async function (ok) {
    if (!ok || (on && !(await acctLeave())) || started) return;
    lgnDrop(a.e);
    if (on) acctLogoutGo();
    if (!LGN.L.length) LGN.rm = false;
    lgnPage(LGN.L.length ? "pick" : "in");
  });
}
lgnBox.addEventListener("click", function (e) {
  var b = e.target.closest("button"),
    k = b && b.dataset.lg;
  if (!b) return;
  if (b.dataset.i) lgnPickRow(LGN.L[b.dataset.i]);
  else if (k === "x") lgnClose();
  else if (k === "back") lgnBack();
  else if (k === "in" || k === "new") lgnPage(k);
  else if (k === "lost")
    lgnSay("비밀번호는 아무도 볼 수 없어서 찾아 줄 수는 없어요. 게임을 만든 사람에게 말하면 새로 정해 줘요.");
  else if (k === "rm") {
    LGN.rm = !LGN.rm;
    lgnPage("pick");
  }
});
lgnBox.addEventListener("submit", function (e) {
  e.preventDefault();
  lgnSubmit();
});
lgnBox.addEventListener("input", function (e) {
  var t = e.target;
  if (t.id === "acid")
    t.value = t.value
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "")
      .slice(0, 16);
  else if (t.id === "lgsh")
    ["acpw", "acpw2"].forEach(function (k) {
      if ($(k)) $(k).type = t.checked ? "text" : "password";
    });
});
/* 글을 치는 동안 게임 키가 안 먹게. Esc = 뒤로, ↑ ↓ = 계정 고르기 */
lgnBox.addEventListener("keydown", function (e) {
  e.stopPropagation();
  if (e.key === "Escape") return lgnBack();
  if (LGN.pg !== "pick" || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
  e.preventDefault();
  var L = Array.from(lgnBox.querySelectorAll(".lgr .lgrow")),
    i = L.indexOf(document.activeElement) + (e.key === "ArrowDown" ? 1 : -1);
  L[(i + L.length) % L.length].focus();
});
