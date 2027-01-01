"use strict";
/* ===== 아이디 + 비밀번호 계정 → 기록을 서버(Cloudflare, server/)에 저장 =====
   - 누구나 아이디를 만들 수 있음(유저 2026.12.29 "누구나 하게 공개"): 영문으로 시작하는 4~16자. 가입할 때 약관 동의(safety.js acctAgree). 로그인 창은 login.js.
     예전 학번 계정(202로 시작하는 8자리)은 그대로 로그인됨. 학번으로 새로 가입하는 것만 막음(서버 login).
   - 시작할 때 서버 기록을 불러와 이 기기 저장(localStorage)에 넣고 시작한다. 플레이 중에는 15초마다(레벨 업 등은 바로) 서버에 올린다.
   - ACCT.email = 서버가 알려 준 계정 열쇠(아이디@…). 화면에는 @ 앞만 보임. 다른 사람에게는 아이디를 보내지 않음(닉네임만).
   - ACCT_REQUIRED를 true로 바꾸면 로그인해야만 시작할 수 있다. */
var ACCT_ON = true,
  ACCT_ID_RE = /^[a-z][a-z0-9_]{3,15}$/,
  ACCT_OLD_RE = /^202\d{5}$/ /* 예전 학번 계정 (로그인만) */,
  ACCT_OLD_MAIL = "@hanilgo.cnehs.kr" /* 학번은 전체로 보냄: 서버가 새 판으로 바뀌기 전에도 로그인되게 */,
  ACCT_REQUIRED = true, // 로그인해야만 시작 (유저 요청)
  ACCT_OWNER = "legendrpg_owner_v1", // 이 기기 저장이 어느 계정 것인지
  ACCT = {
    user: null,
    email: "",
    off: false,
    t: 0,
    last: "",
    pend: false,
    busy: false,
    net: false,
    stamp: null,
    ok: 0,
    okLv: 0,
  };
/* 오프라인 저장 (유저 요청 2026.12.16 "오프라인으로 하면 저장해놨다가 연결돼서 들어왔을 때 반영"):
   서버에 못 올린 기록이 있으면 ACCT_UNSYNC(=계정 메일)를 적어 둔다. 다시 연결되면(같은 판이든 다음에 켤 때든)
   서버 기록보다 레벨·경험치가 낮지 않을 때만 올린다(다른 기기에서 더 한 기록을 덮어쓰지 않게). */
var ACCT_UNSYNC = "legendrpg_unsync_v1";
function acctNetErr(e) {
  var m = String((e && (e.message || e)) || "");
  return !navigator.onLine || /fetch|network|Load failed|timeout|NetworkError/i.test(m);
}
function acctProg(d) {
  d = d || {};
  return (d.lv | 0) * 1e12 + (+d.xp || 0);
}

function acctOK(email) {
  return /^[a-z0-9_]{4,16}@./.test((email || "").toLowerCase());
}
/* 시작 화면의 작은 칸(acctRender)과 계정 고르는 창은 login.js */
function acctSet(sess) {
  var u = sess && sess.user,
    em = u && (u.email || "").toLowerCase();
  if (!u && SBX.down && ACCT.user && ACCT.keep) return; /* 서버가 막힌 동안 이 기기 로그인 유지 (acctKeep) */
  if (u) ACCT.keep = 0;
  if (u && !acctOK(em)) {
    sbClient().auth.signOut();
    ACCT.user = null;
    ACCT.email = "";
  } else {
    ACCT.user = u || null;
    ACCT.email = em || "";
    if (u) {
      lgnNote(em);
      lgnMailGet();
    }
  }
  acctRender();
}
/* 서버가 막혀(한도 초과 402 등) 로그인을 새로 고칠 수 없을 때: 이 기기에 남은 로그인과 기록 주인이 같으면 그대로 인정.
   기록은 이 기기에 저장되고(오프라인 저장), 서버가 풀리면 다시 로그인된 뒤 올라간다 */
function acctKeep() {
  if (ACCT.user || !SBX.down || started) return;
  try {
    var s = JSON.parse(
        ls(CF_URL ? CF_AUTH : "sb-" + SB_URL.split("//")[1].split(".")[0] + "-auth-token") || "null",
      ),
      u = s && s.user,
      em = u && (u.email || "").toLowerCase();
    if (!acctOK(em) || ls(ACCT_OWNER) !== em || !ls(SK)) return;
    ACCT.user = u;
    ACCT.email = em;
    ACCT.keep = 1;
    acctRender();
    tmsg("서버가 잠깐 쉬는 중이에요. 이 기기 기록으로 할 수 있어요.");
  } catch (e) {}
}
setInterval(acctKeep, 1500);
/* 로그인(isNew=false) / 가입(isNew=true) */
function acctLogin(isNew, agreed) {
  var c = sbClient(),
    id = ($("acid").value || "").trim().toLowerCase(),
    pw = $("acpw").value || "";
  if (!c || ACCT.busy) return;
  if (isNew && /^\d/.test(id)) return lgnSay("학번으로는 가입할 수 없어요. 새 아이디를 적어 주세요.", true);
  if (!ACCT_ID_RE.test(id) && (isNew || !ACCT_OLD_RE.test(id)))
    return lgnSay("아이디는 영문으로 시작하는 4~16자로 적어 주세요.", true);
  if (pw.length < 6) return lgnSay("비밀번호는 6자 이상이어야 해요.", true);
  if (isNew && agreed !== true)
    return acctAgree(true).then(function (ok) {
      if (ok) acctLogin(true, true);
    });
  ACCT.busy = true;
  lgnSay(isNew ? "가입하는 중…" : "로그인하는 중…");
  var req = isNew
    ? c.auth.signUp({ email: id, password: pw, agree: 1 })
    : c.auth.signInWithPassword({ email: ACCT_OLD_RE.test(id) ? id + ACCT_OLD_MAIL : id, password: pw });
  req.then(function (r) {
    ACCT.busy = false;
    var e = r.error,
      msg = e ? (e.message || "") + " " + (e.code || "") : "";
    if (e) {
      if (SBX.down)
        lgnSay(
          "지금 서버가 쉬는 중이라 새로 로그인할 수 없어요. 전에 하던 기기에서는 그대로 할 수 있어요.",
          true,
        );
      else if (/banned/i.test(msg))
        /* 정지한 계정(tools/supabase-ban.sql): 일부러 평범한 서버 오류처럼 보이게 (유저 2026.12.22) */
        lgnSay("서버 오류로 접속하지 못했어요. 잠시 후 다시 시도해 주세요. (오류 503)", true);
      else if (/already|registered|exists/i.test(msg))
        lgnSay("이미 있는 아이디예요. 내 것이면 로그인하고, 아니면 다른 아이디로 해 주세요.", true);
      else if (/invalid.*credentials|invalid_credentials/i.test(msg))
        lgnSay(
          LGN.pg === "pw"
            ? "비밀번호가 틀렸어요. 다시 적어 주세요."
            : "아이디나 비밀번호가 틀렸어요. 처음이면 계정을 만들어 주세요.",
          true,
        );
      else if (/confirm/i.test(msg)) lgnSay("서버 설정이 아직이에요 (메일 확인 끄기 필요).", true);
      else if (/없는 학번/.test(msg))
        lgnSay(
          ACCT_OLD_RE.test(id)
            ? "없는 학번이에요. 다시 확인해 주세요."
            : "서버를 새로 바꾸는 중이에요. 몇 분 뒤에 다시 해 주세요.",
          true,
        );
      else if (/closed/i.test(msg)) lgnSay("지금은 서버가 닫혀 있어요. 다시 열리면 알려 줄게요.", true);
      else if (/too many/i.test(msg))
        lgnSay(
          isNew
            ? "지금 가입이 너무 많아요. 조금 뒤에 다시 해 주세요."
            : "비밀번호를 너무 많이 틀렸어요. 5분 뒤에 다시 해 주세요.",
          true,
        );
      else if (/weak|password/i.test(msg)) lgnSay("비밀번호가 너무 쉬워요. 더 길게 만들어 주세요.", true);
      else lgnSay("로그인하지 못했어요: " + e.message, true);
      return;
    }
    if (!r.data || !r.data.session) {
      lgnSay("서버 설정이 아직이에요 (메일 확인 끄기 필요).", true);
      return;
    }
    acctSet(r.data.session);
    lgnDone(isNew);
  });
}
/* 시작 화면에서 로그아웃하거나 계정을 바꾸기 전에: 이 기기 기록이 서버보다 앞서 있으면 먼저 올림
   (창을 닫기 직전 몇 초 · 인터넷 없이 한 것이 사라지지 않게). 못 올리면 false */
function acctFlush() {
  var em = ACCT.email,
    d = null;
  try {
    d = JSON.parse(ls(SK));
  } catch (e) {}
  if (!ACCT.user || !d || ls(ACCT_OWNER) !== em || (CF_URL && !ls("legendrpg_cf_v1")))
    return Promise.resolve(true);
  return new Promise(function (res) {
    acctServer(function (s, err) {
      if (err) return res(ls(ACCT_UNSYNC) !== em);
      if (s && acctProg({ lv: s.dlv, xp: s.dxp }) >= acctProg(d)) return res(true);
      sbClient()
        .from("saves")
        .upsert({
          email: em,
          user_id: ACCT.user.id,
          nick: ls(NK) || "",
          lv: d.lv | 0,
          data: d,
          updated_at: new Date().toISOString(),
        })
        .then(
          function (r) {
            if (!r.error && ls(ACCT_UNSYNC) === em) localStorage.removeItem(ACCT_UNSYNC);
            res(!r.error);
          },
          function () {
            res(false);
          },
        );
    });
  });
}
/* 지금 계정을 떠나도 되는지 (못 올린 기록이 있으면 물어봄) */
async function acctLeave() {
  return (
    !ACCT.user ||
    (await acctFlush()) ||
    askYes(
      lgnTitle() +
        " 계정에 아직 서버로 못 올린 기록이 있어요.\n지금 나가면 그 기록은 사라져요. 그래도 나갈까요?",
      "나가기",
    )
  );
}
function acctLogout() {
  if (started) return;
  askYes(
    "로그아웃할까요?\n이 기기에 있던 기록은 지워지고, 다음에 로그인하면 서버에서 다시 불러와요.",
    "로그아웃",
  ).then(async function (ok) {
    if (ok && (await acctLeave()) && !started) acctLogoutGo();
  });
}
function acctLogoutGo() {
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
      lgnOpen(true); /* 계정 고르는 창 → 로그인하면 바로 시작 */
      return false;
    }
    return true;
  }
  /* 예전부터 하던 사람도 채팅 · 신고 약관에 한 번 동의 (이 기기에서) */
  if (!ls(SAFE_AGREE) && !(await acctAgree(false))) return false;
  var c = sbClient(),
    uid = ACCT.email /* 기록은 메일 주소 기준 */,
    local = ls(SK),
    owner = ls(ACCT_OWNER) || "";
  tmsg("서버에서 기록을 불러오는 중…");
  var r;
  try {
    /* 서버가 한도 초과(402)로 막힌 걸 이미 알면 여러 번 다시 물으며 기다리지 않고 바로 이 기기 기록으로 */
    r = sbFull()
      ? { error: new TypeError("Failed to fetch") }
      : await c.from("saves").select("data,nick,lv,updated_at").eq("email", uid).maybeSingle();
  } catch (e) {
    r = { error: e };
  }
  tmsg("");
  if (r.error && acctNetErr(r.error)) {
    /* 인터넷이 안 됨: 이 기기 기록으로 시작, 다시 연결되면 올림 */
    if (owner && owner !== uid) {
      tmsg("인터넷에 연결되지 않았어요. 이 기기는 다른 계정 기록이라 오프라인으로 시작할 수 없어요.", true);
      return false;
    }
    ls(ACCT_OWNER, uid);
    ACCT.net = true;
    ACCT.pend = true;
    ls(ACCT_UNSYNC, uid);
    tmsg("오프라인으로 시작해요. 인터넷에 다시 연결되면 기록을 서버에 올려요.", true);
    return true;
  }
  if (r.error) {
    /* 표가 없거나 서버 문제: 이 기기에만 저장 */
    console.warn("saves:", r.error.message);
    ACCT.off = true;
    tmsg("서버 저장을 지금은 쓸 수 없어요. 이 기기에만 저장돼요.", true);
    return true;
  }
  var row = r.data;
  if (owner && owner !== uid) local = null; /* 다른 계정이 쓰던 기기 기록은 안 섞는다 */
  /* 새 서버(Cloudflare)로 옮긴 뒤 이 기기가 처음: 서버를 닫은 시각의 기록으로 시작 (유저 "이때 저장된 애들 기록으로").
     닫힌 뒤 이 기기에서만 더 한 것은 지우지 않고 따로 치워 둠 */
  if (CF_URL && !ls("legendrpg_cf_v1")) {
    if (row && local) {
      ls("legendrpg_premove_v1", local);
      local = null;
    }
    ls("legendrpg_cf_v1", "1");
  }
  var unsync = local && ls(ACCT_UNSYNC) === uid;
  var lj = null;
  try {
    lj = unsync ? JSON.parse(local) : null;
  } catch (e) {}
  if (row && lj && acctProg(lj) >= acctProg(row.data)) {
    /* 오프라인으로 한 기록이 서버보다 앞섬 → 묻지 않고 이 기기 기록을 올린다 */
    if (row.nick && !ls(NK)) ls(NK, row.nick);
  } else if (row) {
    var sj = JSON.stringify(row.data),
      llv = lvOf(local);
    if (
      local &&
      llv > (row.lv | 0) &&
      !(await askYes(
        "이 기기에 더 높은 기록(Lv." + llv + ")이 있어요.\n어느 기록으로 시작할까요?",
        "서버 기록 (Lv." + (row.lv | 0) + ")",
        "이 기기 기록을 계정에 올리기",
      ))
    ) {
      /* 이 기기 기록 유지 → 시작 후 서버에 올림 */
    } else ls(SK, sj);
    if (row.nick) ls(NK, row.nick);
    lgnNote(uid, row.nick, row.data);
  } else if (local) {
    if (
      !(await askYes(
        "이 기기의 기록(Lv." + lvOf(local) + ")을 내 계정으로 가져갈까요?",
        "가져가기",
        "새로 시작",
      ))
    ) {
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
  /* 서버 줄의 저장 시각: 올리기 전에 이것과 다르면 다른 기기가 그 사이 저장한 것 (acctPush) */
  ACCT.stamp = row ? row.updated_at : null;
  acctNote(
    row && ls(SK) === JSON.stringify(row.data)
      ? "☁ 서버 기록(Lv." + (row.lv | 0) + ")으로 시작해요"
      : row
        ? "☁ 이 기기 기록을 서버에 올려요"
        : "☁ 서버에 기록이 없어 새로 저장해요",
  );
  ACCT.pend = true; /* 시작하면 한 번 올린다 */
  acctBoostLoad(true);
  return true;
}
/* ===== 경험치 버프 (유저 요청 "몇몇 애들한테 경험치 2배", 표 boosts — tools/supabase-boosts.sql) =====
   Supabase 대시보드 Table Editor → boosts에 줄을 넣는다: sid = 아이디나 학번(또는 * = 모두), xp = 배율, until = 끝나는 시각.
   학생은 자기 학번 줄(과 * 줄)만 읽을 수 있고 아무도 쓸 수 없다(RLS, 대시보드만 씀). 시작할 때 + 5분마다 다시 읽는다. */
var BOOST = { xp: 1, until: 0 };
function acctBoostXp() {
  return BOOST.xp > 1 && Date.now() < BOOST.until ? BOOST.xp : 1;
}
function acctBoostLeft() {
  var s = Math.max(0, Math.floor((BOOST.until - Date.now()) / 1000));
  if (s >= 86400) return Math.floor(s / 86400) + "일 " + Math.floor((s % 86400) / 3600) + "시간";
  return (
    Math.floor(s / 3600) +
    ":" +
    ("0" + Math.floor((s % 3600) / 60)).slice(-2) +
    ":" +
    ("0" + (s % 60)).slice(-2)
  );
}
/* 확인 모드: 주소 끝에 ?boostdbg=1 → 시작할 때 버프를 어떻게 읽었는지 알림 창으로 보여 줌 (자기 줄만 보임) */
var BOOST_DBG = /[?&]boostdbg=1/.test(location.search);
function acctBoostLoad(first) {
  var c = ACCT.user && sbClient();
  if (!c) {
    if (BOOST_DBG && first) alert("[버프 확인] 로그인이 안 돼 있어요");
    return;
  }
  /* 내 학번 줄과 * 줄만 (2026.12.20 고침: 개발자 계정은 RLS boosts_select_dev로 모든 학생 줄이 보여서,
     다른 학생에게 준 버프가 개발자 자신에게도 걸렸음 — 유저 "갑자기 나 경험치 2배 9일 1시간") */
  var sid = String(ACCT.email || "").split("@")[0];
  c.from("boosts")
    .select("xp,until")
    .in("sid", ["*", sid])
    .gt("until", new Date().toISOString())
    .then(function (r) {
      if (BOOST_DBG && first)
        alert(
          "[버프 확인]\n계정: " +
            ACCT.email +
            "\n지금: " +
            new Date().toISOString() +
            "\n" +
            (r.error
              ? "오류: " + r.error.code + " " + r.error.message
              : "받은 줄 " + (r.data || []).length + "개: " + JSON.stringify(r.data)),
        );
      if (r.error) return; /* 표가 아직 없음 → 버프 없음 */
      var best = { xp: 1, until: 0 };
      (r.data || []).forEach(function (b) {
        var x = Math.max(1, Math.min(10, +b.xp || 1)),
          u = Date.parse(b.until) || 0;
        if (x > best.xp || (x === best.xp && u > best.until)) best = { xp: x, until: u };
      });
      var was = acctBoostXp();
      BOOST.xp = best.xp;
      BOOST.until = best.until;
      var now = acctBoostXp();
      if (now > 1 && (first || now !== was))
        (function show() {
          if (!started) return setTimeout(show, 1000); /* 시작 화면에서 불러왔으면 시작한 뒤에 알림 */
          fx.push({ x: P.x, y: P.y - 46, t: 3, s: "경험치 ×" + now + " 버프 받는 중!", c: "#8affc1" });
        })();
    });
}
setInterval(function () {
  if (started) acctBoostLoad(false);
}, 300000);
/* core.js saveNow에서 부름: 15초마다, force(레벨 업 등)는 3초 간격으로 서버에 올린다 */
function acctPush(force) {
  if (!ACCT.user || ACCT.off || !started || tabLock) return;
  if (ACCT.net) return acctResync();
  var now = Date.now(),
    j = snapSave();
  if (j === ACCT.last && !ACCT.pend) return;
  var gap = force || ACCT.pend ? 3000 : 15000;
  if (ACCT.busy || now - ACCT.t < gap) {
    ACCT.pend = true;
    /* 간격이 지나면 바로 다시 (레벨 업 직후 등) */
    if (!ACCT.tm)
      ACCT.tm = setTimeout(
        function () {
          ACCT.tm = 0;
          acctPush(true);
        },
        Math.max(300, gap - (now - ACCT.t) + 50),
      );
    return;
  }
  ACCT.t = now;
  ACCT.pend = false;
  ACCT.busy = true;
  var mine = JSON.parse(j);
  /* 올리기 전에 서버 줄을 먼저 본다: 다른 기기(한 파일 HTML ↔ 링크·휴대폰)가 그 사이 더 높은 기록을 올렸으면
     예전 기록이 열려 있던 이 화면이 덮어쓰지 않게 멈춘다 (유저 제보 2026.12.19 "같은 학번으로 했는데 기록이 안 옴") */
  acctServer(function (s, err) {
    if (err) {
      ACCT.busy = false;
      ACCT.pend = true;
      if (acctNetErr(err)) acctOffline();
      return;
    }
    if (acctNewer(s, mine)) {
      ACCT.busy = false;
      acctAhead(s.lv);
      return;
    }
    var stamp = new Date().toISOString();
    sbClient()
      .from("saves")
      .upsert({
        email: ACCT.email,
        user_id: ACCT.user.id,
        nick: myName,
        lv: P.lv,
        data: mine,
        updated_at: stamp,
      })
      .then(
        function (r) {
          ACCT.busy = false;
          if (r.error) {
            console.warn("save upload:", r.error.message);
            ACCT.pend = true;
            if (acctNetErr(r.error)) acctOffline();
          } else {
            ACCT.last = j;
            ACCT.stamp = stamp;
            ACCT.ok = Date.now();
            ACCT.okLv = mine.lv | 0;
            lgnNote(ACCT.email, myName, mine); /* 계정 고르는 창의 레벨 · 직업 */
            if (!ACCT.pend) localStorage.removeItem(ACCT_UNSYNC);
          }
        },
        function (e) {
          ACCT.busy = false;
          ACCT.pend = true;
          acctOffline();
        },
      );
  });
}
/* 서버 줄의 레벨·경험치·저장 시각만 읽음 → cb(줄 또는 null, 오류) */
function acctServer(cb) {
  sbClient()
    .from("saves")
    .select("lv,updated_at,dlv:data->lv,dxp:data->xp")
    .eq("email", ACCT.email)
    .maybeSingle()
    .then(
      function (r) {
        cb(r.error ? null : r.data, r.error);
      },
      function (e) {
        cb(null, e || "network");
      },
    );
}
/* 서버 줄이 내가 마지막으로 읽거나 쓴 뒤에 다른 곳에서 바뀌었고, 내 기록보다 앞서 있음 */
function acctNewer(s, mine) {
  if (!s) return false;
  var same = ACCT.stamp && Date.parse(s.updated_at) === Date.parse(ACCT.stamp);
  return !same && acctProg({ lv: s.dlv, xp: s.dxp }) > acctProg(mine);
}
/* 다른 기기에 더 높은 기록 → 이 화면은 더 저장하지 않고 새로고침 안내 */
function acctAhead(lv) {
  ACCT.off = true;
  ACCT.pend = false;
  localStorage.removeItem(ACCT_UNSYNC);
  if (typeof tabLock !== "undefined") tabLock = true; /* 이 기기 저장도 멈춤 → 새로고침하면 서버 기록으로 */
  if ($("tablock")) return;
  var b = document.createElement("div");
  b.id = "tablock";
  b.textContent =
    "다른 기기에서 더 높은 기록(Lv." + (lv | 0) + ")이 저장됐어요. 이 화면의 진행은 저장되지 않아요.";
  var rb = document.createElement("button");
  rb.textContent = "최신 기록 불러오기";
  rb.onclick = function () {
    location.reload();
  };
  b.appendChild(rb);
  document.body.appendChild(b);
}
/* 다른 앱·탭에 갔다가 돌아오면(휴대폰에서 링크 탭을 켜 둔 채 다른 기기로 한 경우) 바로 확인 */
document.addEventListener("visibilitychange", function () {
  if (document.hidden || !started || !ACCT.user || ACCT.off || ACCT.net || ACCT.busy) return;
  acctServer(function (s, err) {
    if (!err && !ACCT.off && acctNewer(s, JSON.parse(snapSave()))) acctAhead(s.lv);
  });
});
/* 시작한 뒤 머리 위에 잠깐 */
function acctNote(t) {
  (function show() {
    if (!started) return setTimeout(show, 500);
    fx.push({ x: P.x, y: P.y - 50, t: 3, s: t, c: "#9fd8ff" });
  })();
}
/* 설정 창에 보여 줄 서버 저장 상태 */
function acctStatus() {
  if (!ACCT.user) return "로그인 안 함 (이 기기에만 저장)";
  if (ACCT.off) return "지금은 서버에 저장하지 않아요";
  if (ACCT.net) return "인터넷 끊김: 연결되면 올려요";
  if (!ACCT.ok) return "아직 올리는 중…";
  var s = Math.round((Date.now() - ACCT.ok) / 1000);
  return "☁ " + (s < 60 ? s + "초 전" : Math.floor(s / 60) + "분 전") + " 저장됨 (Lv." + ACCT.okLv + ")";
}
/* 플레이 중 인터넷이 끊김 → 이 기기에 저장해 두고 다시 연결되면 맞춰서 올림 */
function acctOffline() {
  if (ACCT.net) return;
  ACCT.net = true;
  ls(ACCT_UNSYNC, ACCT.email);
  fx.push({
    x: P.x,
    y: P.y - 40,
    t: 2.5,
    s: "인터넷 끊김: 이 기기에 저장 중 (연결되면 서버에 올려요)",
    c: "#ffd27a",
  });
}
/* 다시 연결: 서버 기록이 내 것보다 앞서 있지 않을 때만 올린다 */
function acctResync() {
  if (ACCT.busy || !ACCT.user) return;
  ACCT.busy = true;
  sbClient()
    .from("saves")
    .select("data,lv")
    .eq("email", ACCT.email)
    .maybeSingle()
    .then(
      function (r) {
        ACCT.busy = false;
        if (r.error) return; /* 아직 안 됨: 5초 뒤 다시 */
        ACCT.net = false;
        if (r.data && acctProg(r.data.data) > acctProg(JSON.parse(snapSave()))) {
          /* 다른 기기에서 더 한 기록이 서버에 있음 → 덮어쓰지 않음 */
          acctAhead(r.data.lv);
          return;
        }
        fx.push({ x: P.x, y: P.y - 40, t: 2, s: "다시 연결됨: 기록을 서버에 올려요", c: "#7fd67f" });
        ACCT.pend = true;
        ACCT.t = 0;
        acctPush(true);
      },
      function () {
        ACCT.busy = false;
      },
    );
}
addEventListener("online", function () {
  if (ACCT.net) acctResync();
});
/* 올리지 못한 게 있으면 5초마다 다시 시도 */
setInterval(function () {
  if (ACCT.pend || ACCT.net) acctPush(true);
}, 5000);

/* 한 파일 HTML의 바꾼 파일 검사(__SBK)는 모든 스크립트가 들어온 뒤라야 맞아서, 페이지를 다 읽은 다음에 시작 */
function acctInit() {
  if (!siteOK() || (!ACCT_ON && !window.__acctTest)) return;
  var c = sbClient();
  if (!c) return;
  c.auth.getSession().then(function (r) {
    acctSet(r.data && r.data.session);
  });
  c.auth.onAuthStateChange(function (ev, sess) {
    acctSet(sess);
  });
  var box = $("acct");
  box.addEventListener("click", function (e) {
    if (e.target.closest("#acout")) acctLogout();
    else if (e.target.closest("#acgo, #acsw")) lgnOpen();
  });
  box.addEventListener("keydown", function (e) {
    e.stopPropagation();
  });
  acctRender();
}
if (document.readyState === "loading") addEventListener("DOMContentLoaded", acctInit);
else acctInit();
