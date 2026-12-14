"use strict";
/* ===== 학교 구글 계정으로 로그인 → 기록을 서버(Supabase 표 saves)에 저장 =====
   - 시작 화면 "학교 구글 계정으로 로그인" → Google 로그인(학교 도메인만) → 돌아오면 로그인 상태.
   - 시작할 때 서버 기록을 불러와 이 기기 저장(localStorage)에 넣고 시작한다. 플레이 중에는 15초마다(레벨 업 등은 바로) 서버에 올린다.
   - 서버 표 saves: user_id(로그인한 사람) 한 줄 = 기록 하나. 각자 자기 줄만 읽고 쓸 수 있다(RLS). 만드는 SQL은 tools/supabase-saves.sql.
   - 표가 아직 없거나 로그인 설정이 안 돼 있으면 예전처럼 이 기기에만 저장한다(게임은 그대로 됨).
   - ACCT_REQUIRED를 true로 바꾸면 로그인해야만 시작할 수 있다. */
var ACCT_ON = false, // 서버 설정(구글 로그인·saves 표)이 끝나면 true로 → 시작 화면에 로그인 버튼이 생긴다
  /* 구글 클라우드에서 만든 "웹 애플리케이션" 클라이언트 ID (공개해도 되는 값). 넣으면 원탭 로그인을 쓴다 */
  GOOGLE_CLIENT_ID = "",
  ACCT_DOMAIN = "hanilgo.cnehs.kr",
  ACCT_REQUIRED = false,
  ACCT_OWNER = "legendrpg_owner_v1", // 이 기기 저장이 어느 계정 것인지
  ACCT = { user: null, email: "", off: false, t: 0, last: "", pend: false, busy: false };

function acctOK(email) {
  return /@/.test(email || "") && email.toLowerCase().split("@")[1] === ACCT_DOMAIN;
}
function acctRender() {
  var box = $("acct");
  if (!box) return;
  if (ACCT.user) {
    box.innerHTML =
      '<div class="acin">✅ <b>' +
      ACCT.email.replace(/[<>&]/g, "") +
      '</b></div><small>기록이 학교 계정에 저장돼요</small><button id="acout">로그아웃</button>';
  } else {
    box.innerHTML =
      '<div id="gbtn"></div><button id="acin">🏫 학교 구글 계정으로 로그인</button>' +
      "<small>로그인하면 다른 기기에서도 이어서 할 수 있어요</small>";
    gisButton();
  }
}
/* ===== 구글 원탭: 크롬에 로그인된 계정으로 "○○(으)로 계속하기" 한 번 =====
   accounts.google.com/gsi/client 가 띄우는 창에서 고르면 ID 토큰이 오고, 그걸 Supabase에 넘겨 로그인한다(signInWithIdToken).
   nonce: 원래 값은 Supabase에, sha256 값은 구글에 준다(토큰 재사용 막기). */
var gisNonce = "",
  gisReady = false;
function gisLoad(cb) {
  if (!GOOGLE_CLIENT_ID) return;
  if (window.google && google.accounts && google.accounts.id) return cb();
  var sc = document.createElement("script");
  sc.src = "https://accounts.google.com/gsi/client";
  sc.async = true;
  sc.onload = cb;
  document.head.appendChild(sc);
}
async function gisInit() {
  var raw = Array.from(crypto.getRandomValues(new Uint8Array(16)), function (b) {
      return ("0" + b.toString(16)).slice(-2);
    }).join(""),
    h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  gisNonce = raw;
  google.accounts.id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: gisCallback,
    nonce: Array.from(new Uint8Array(h), function (b) {
      return ("0" + b.toString(16)).slice(-2);
    }).join(""),
    hd: ACCT_DOMAIN,
    auto_select: true, // 전에 고른 계정이면 저절로
    cancel_on_tap_outside: false,
    use_fedcm_for_prompt: true,
    context: "signin",
  });
  gisReady = true;
  gisButton();
  if (!ACCT.user && !started) google.accounts.id.prompt();
}
function gisButton() {
  var el = $("gbtn");
  if (!el || !gisReady || ACCT.user) return;
  el.innerHTML = "";
  google.accounts.id.renderButton(el, { theme: "outline", size: "large", text: "continue_with", locale: "ko", width: 260 });
  var b = $("acin");
  if (b) b.style.display = "none"; /* 구글 버튼이 나오면 예전 버튼은 숨김 */
}
function gisCallback(resp) {
  if (!resp || !resp.credential) return;
  sbClient()
    .auth.signInWithIdToken({ provider: "google", token: resp.credential, nonce: gisNonce })
    .then(function (r) {
      if (r.error) tmsg("로그인하지 못했어요: " + r.error.message, true);
      else acctSet(r.data && r.data.session);
    });
}
function acctSet(sess) {
  var u = sess && sess.user,
    em = u && (u.email || "").toLowerCase();
  if (u && !acctOK(em)) {
    /* 학교 계정이 아니면 바로 로그아웃 */
    sbClient().auth.signOut();
    ACCT.user = null;
    ACCT.email = "";
    tmsg("학교 계정(@" + ACCT_DOMAIN + ")으로만 로그인할 수 있어요.", true);
  } else {
    ACCT.user = u || null;
    ACCT.email = em || "";
  }
  acctRender();
}
function acctLogin() {
  var c = sbClient();
  if (!c) return;
  c.auth
    .signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: location.origin + location.pathname,
        queryParams: { hd: ACCT_DOMAIN, prompt: "select_account" },
      },
    })
    .then(function (r) {
      if (r && r.error) tmsg("로그인을 시작하지 못했어요: " + r.error.message, true);
    });
}
function acctLogout() {
  if (started) return;
  if (gisReady) google.accounts.id.disableAutoSelect(); /* 다음엔 저절로 로그인하지 않게 */
  if (!confirm("로그아웃할까요?\n이 기기에 있던 기록은 지워지고, 다음에 로그인하면 서버에서 다시 불러와요.")) return;
  sbClient().auth.signOut();
  try {
    localStorage.removeItem(SK);
    localStorage.removeItem(NK);
    localStorage.removeItem(ACCT_OWNER);
  } catch (e) {}
  ACCT.user = null;
  ACCT.email = "";
  acctRender();
  tmsg("로그아웃했어요.");
}
function lvOf(json) {
  try {
    return (JSON.parse(json) || {}).lv | 0;
  } catch (e) {
    return 0;
  }
}
/* 시작하기를 누른 직후 (core.js begin). false면 시작하지 않음 */
async function acctBeforeStart() {
  if (!ACCT.user) {
    if (ACCT_REQUIRED) {
      tmsg("학교 구글 계정으로 로그인해야 시작할 수 있어요.", true);
      return false;
    }
    return true;
  }
  var c = sbClient(),
    uid = ACCT.user.id,
    local = ls(SK),
    owner = ls(ACCT_OWNER) || "";
  tmsg("서버에서 기록을 불러오는 중…");
  var r = await c.from("saves").select("data,nick,lv").eq("user_id", uid).maybeSingle();
  tmsg("");
  if (r.error) {
    /* 표가 없거나 서버 문제: 이 기기에만 저장 */
    console.warn("saves:", r.error.message);
    ACCT.off = true;
    tmsg("서버 저장을 지금은 쓸 수 없어요. 이 기기에만 저장돼요.", true);
    return true;
  }
  var row = r.data;
  if (owner && owner !== uid) local = null; /* 다른 계정이 쓰던 기기 기록은 안 섞는다 */
  if (row) {
    var sj = JSON.stringify(row.data),
      llv = lvOf(local);
    if (local && llv > (row.lv | 0) && !confirm(
      "이 기기에 더 높은 기록(Lv." + llv + ")이 있어요.\n" +
      "[확인] 서버 기록(Lv." + (row.lv | 0) + ")으로 시작\n[취소] 이 기기 기록을 내 계정에 올리기")) {
      /* 이 기기 기록 유지 → 시작 후 서버에 올림 */
    } else ls(SK, sj);
    if (row.nick) ls(NK, row.nick);
  } else if (local) {
    if (!confirm("이 기기의 기록(Lv." + lvOf(local) + ")을 내 학교 계정으로 가져갈까요?\n[취소]를 누르면 새로 시작해요.")) {
      localStorage.removeItem(SK);
      localStorage.removeItem(NK);
    }
  } else {
    try {
      localStorage.removeItem(SK);
      if (owner && owner !== uid) localStorage.removeItem(NK);
    } catch (e) {}
  }
  ls(ACCT_OWNER, uid);
  ACCT.pend = true; /* 시작하면 한 번 올린다 */
  return true;
}
/* core.js saveNow에서 부름: 15초마다, force(레벨 업 등)는 3초 간격으로 서버에 올린다 */
function acctPush(force) {
  if (!ACCT.user || ACCT.off || !started || tabLock) return;
  var now = Date.now(),
    j = snapSave();
  if (j === ACCT.last && !ACCT.pend) return;
  var gap = force || ACCT.pend ? 3000 : 15000;
  if (ACCT.busy || now - ACCT.t < gap) {
    ACCT.pend = true;
    /* 간격이 지나면 바로 다시 (레벨 업 직후 등) */
    if (!ACCT.tm)
      ACCT.tm = setTimeout(function () {
        ACCT.tm = 0;
        acctPush(true);
      }, Math.max(300, gap - (now - ACCT.t) + 50));
    return;
  }
  ACCT.t = now;
  ACCT.pend = false;
  ACCT.busy = true;
  sbClient()
    .from("saves")
    .upsert({
      user_id: ACCT.user.id,
      email: ACCT.email,
      nick: myName,
      lv: P.lv,
      data: JSON.parse(j),
      updated_at: new Date().toISOString(),
    })
    .then(function (r) {
      ACCT.busy = false;
      if (r.error) {
        console.warn("save upload:", r.error.message);
        ACCT.pend = true;
      } else ACCT.last = j;
    });
}
/* 올리지 못한 게 있으면 5초마다 다시 시도 */
setInterval(function () {
  if (ACCT.pend) acctPush(true);
}, 5000);

(function () {
  if (!siteOK() || (!ACCT_ON && !window.__acctTest)) return;
  var c = sbClient();
  if (!c) return;
  /* 구글 로그인에서 돌아오면 주소에 ?code=… 가 붙는다: 로그인 처리 후 주소 정리 */
  c.auth.getSession().then(function (r) {
    acctSet(r.data && r.data.session);
    if (/[?&](code|error)=/.test(location.search))
      try {
        history.replaceState(null, "", location.pathname + location.hash);
      } catch (e) {}
    var q = /error_description=([^&]+)/.exec(location.search);
    if (q) tmsg("로그인하지 못했어요: " + decodeURIComponent(q[1].replace(/\+/g, " ")), true);
  });
  c.auth.onAuthStateChange(function (ev, sess) {
    acctSet(sess);
  });
  $("acct").addEventListener("click", function (e) {
    if (e.target.closest("#acin")) acctLogin();
    else if (e.target.closest("#acout")) acctLogout();
  });
  acctRender();
  gisLoad(function () {
    gisInit().catch(function (e) {
      console.warn("google one tap:", e);
    });
  });
})();
