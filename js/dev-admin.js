"use strict";
/* ===== 개발자 창 "플레이어 관리" (유저 요청 2026.12.19 "이름 넣고 경험치 버프, 레벨 조정, 무기 지급") =====
   - 공개 키라 네트워크 메시지로 주면 누구나 흉내 낼 수 있어서, Supabase 표 dev_cmds를 거친다(tools/supabase-dev.sql).
     넣기는 devs 표에 있는 학번 계정만(서버가 로그인한 메일로 확인), 받는 사람은 자기 명령만 읽고 dev_claim()으로 한 번만 받는다.
   - 대상: 학번 8자리(saves 표에 있으면 닉네임·레벨 표시). 접속하지 않은 사람은 다음에 시작했을 때 받는다.
   - 경험치 버프는 boosts 표에 줄을 넣고(예전엔 대시보드로만), 받는 사람에게 다시 읽으라고 명령 boost를 보낸다.
   (account.js 다음에 로드) */
var DVA = { ok: null, why: "", res: [], tg: null, busy: false, ch: null, tm: 0 };

/* 레벨 바꾸기 (개발자 창 내 레벨 설정 · 받은 명령 같이 씀) */
function devSetLv(n) {
  n = Math.max(1, Math.min(LV_MAX, n | 0 || 1));
  P.lv = n;
  if (statUsed() > statMax()) P.st = statNew();
  recalc();
  P.xp = 0;
  P.hp = P.max;
  P.mp = P.mm;
  return n;
}

/* ---------- 받는 쪽 ---------- */
function dvaApply(c) {
  var d = c.data || {},
    s = "";
  if (c.kind === "lv") s = josa("레벨이 Lv." + devSetLv(d.lv), "으로", "로") + " 바뀌었어요";
  else if (c.kind === "item") {
    var it = ITEMS[d.id],
      n = Math.max(1, Math.min(999, d.n | 0 || 1));
    if (!it) return;
    addItem(d.id, n);
    s = it.n + " ×" + n + " 받았어요";
  } else if (c.kind === "gold") {
    var gg = Math.max(-1e9, Math.min(1e9, d.g | 0));
    P.gold = Math.max(0, P.gold + gg);
    s = (gg >= 0 ? "+" : "") + gg.toLocaleString() + " G";
  } else if (c.kind === "boost") {
    acctBoostLoad(false);
    s = +d.xp > 1 ? "경험치 ×" + d.xp + " 버프 (" + (d.h || 0) + "시간)" : "경험치 버프가 끝났어요";
  } else return;
  fx.push({ x: P.x, y: P.y - 56, t: 3.5, s: "🎁 개발자: " + s, c: "#7fe8ff" });
  if (typeof invEl !== "undefined" && invEl && invEl.style.display === "block") renderInv();
  saveNow(true);
}
function dvaPoll() {
  var c = ACCT.user && !ACCT.off && !ACCT.net && sbClient();
  if (!c || !started || tabLock || DVA.busy) return;
  DVA.busy = true;
  c.rpc("dev_claim").then(
    function (r) {
      DVA.busy = false;
      if (r.error || !r.data) return; /* 표가 아직 없음 */
      r.data
        .sort(function (a, b) {
          return a.id - b.id;
        })
        .forEach(function (q) {
          try {
            dvaApply(q);
          } catch (e) {
            console.error(e);
          }
        });
    },
    function () {
      DVA.busy = false;
    },
  );
}
setInterval(dvaPoll, 20000);
/* 명령이 들어오면 바로 (Realtime, 안 되면 20초마다 위에서) */
function dvaListen() {
  if (DVA.ch || !ACCT.user || !started) return;
  if (!NET.online) return void setTimeout(dvaListen, 5000); /* 비공개 채널인지 정해진 뒤에 */
  try {
    DVA.ch = sbClient()
      .channel("dev-cmds-" + MY_ID, netCfg({}))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "dev_cmds" }, function () {
        clearTimeout(DVA.tm);
        DVA.tm = setTimeout(dvaPoll, 300);
      })
      .subscribe();
  } catch (e) {}
}
(function dvaStart() {
  if (!started) return setTimeout(dvaStart, 1000);
  setTimeout(function () {
    dvaPoll();
    dvaListen();
  }, 3000);
})();

/* ---------- 개발자 쪽 ---------- */
function dvaSafe(t) {
  return String(t == null ? "" : t).replace(/[<>&"]/g, "");
}
function dvaMsg(t, bad) {
  var e = $("dvamsg");
  if (e) {
    e.textContent = t;
    e.style.color = bad ? "#ff9a8a" : "#8affc1";
  }
}
/* 서버 권한 확인 → DVA.ok true/false, DVA.why */
function dvaCheck() {
  var c = ACCT.user && sbClient();
  if (!c) {
    DVA.ok = false;
    DVA.why = "로그인해야 써요";
    return dvaRender();
  }
  c.rpc("is_dev").then(function (r) {
    if (r.error) {
      DVA.ok = false;
      DVA.why = "서버 설정 필요: tools/supabase-dev.sql 실행";
    } else {
      DVA.ok = !!r.data;
      if (DVA.ok) dvpLoad(false);
      DVA.why = r.data ? "" : "devs 표에 " + ACCT.email.split("@")[0] + " 학번 넣기 필요";
    }
    dvaRender();
  });
}
function dvaOnline(nick) {
  var P2 = NET.players || {};
  for (var k in P2) if (P2[k].name === nick) return true;
  return false;
}
function dvaHtml() {
  return (
    '<div class="dvsub" id="dvast">' +
    (DVA.ok === null
      ? "서버 권한 확인 중…"
      : DVA.ok
        ? "✅ 서버 권한 있음 (" + dvaSafe(ACCT.email.split("@")[0]) + ")"
        : '<span class="dvt">⚠ ' + dvaSafe(DVA.why) + "</span>") +
    "</div>" +
    dvpHtml() +
    '<input id="dvaq" placeholder="아이디 또는 학번" maxlength="16" autocapitalize="off" style="width:110px">' +
    '<button data-d="pa:find">대상 정하기</button>' +
    '<div id="dvares" class="dvrow">' +
    DVA.res
      .map(function (r, i) {
        return (
          '<button data-d="pa:pick:' +
          i +
          '" class="' +
          (DVA.tg && DVA.tg.email === r.email ? "on" : "") +
          '">' +
          (dvaOnline(r.nick) ? "● " : "") +
          dvaSafe(r.nick || "(이름 없음)") +
          " · " +
          r.email.split("@")[0] +
          " · Lv." +
          (r.lv | 0) +
          "</button>"
        );
      })
      .join("") +
    "</div>" +
    '<div class="dvsub">대상: <b id="dvatg">' +
    (DVA.tg ? dvaSafe(DVA.tg.nick) + " (" + DVA.tg.email.split("@")[0] + ")" : "없음") +
    "</b></div>" +
    'Lv <input id="dvalv" type="number" min="1" max="' +
    LV_MAX +
    '" value="' +
    (DVA.tg && DVA.tg.lv ? DVA.tg.lv | 0 : 100) +
    '"><button data-d="pa:lv">레벨 설정</button><br>' +
    '경험치 ×<input id="dvaxp" type="number" min="1" max="10" step="0.5" value="2" style="width:44px">' +
    '<input id="dvah" type="number" min="1" max="720" value="24" style="width:48px">시간 ' +
    '<button data-d="pa:boost">버프 주기</button><button data-d="pa:unboost">버프 끄기</button><br>' +
    '골드 <input id="dvag" type="number" value="100000" style="width:90px"><button data-d="pa:gold">골드 주기</button><br>' +
    '<button data-d="pa:item">아래 "아이템 지급"에서 고른 것을 대상에게</button>' +
    '<div id="dvamsg" class="dvsub"></div>' +
    "<small>접속하지 않은 사람은 다음에 시작할 때 받아요. ● = 지금 접속 중</small>"
  );
}
function dvaRender() {
  var e = $("dvpl");
  if (!e) return;
  var q = $("dvaq") ? $("dvaq").value : "";
  e.innerHTML = dvaHtml();
  if ($("dvaq")) $("dvaq").value = q;
}
/* 아이디(예전 계정은 학번)로만 고름 (유저 2026.12.20 "학번 8자리로 하자, 이름으로 버프 주지 말고": 닉네임으로는 안 됨).
   saves 표에 줄이 있으면 닉네임·레벨을 보여 주고, 없어도(아직 서버 저장 전·읽기 정책 없음) 그 학번으로 보냄 */
function dvaFind(q) {
  q = String(q || "")
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "");
  var c = ACCT.user && sbClient();
  if (!c) return;
  if (!ACCT_ID_RE.test(q) && !ACCT_OLD_RE.test(q)) return dvaMsg("아이디나 학번 8자리를 넣어 주세요", true);
  if (!DVA.ok) return dvaMsg("서버 권한이 없어요: " + DVA.why, true);
  var em = q; /* 서버가 계정 열쇠로 바꿈 (mail) */
  DVA.tg = { email: em, nick: q, lv: 0 };
  DVA.res = [];
  dvaRender();
  dvaMsg("확인 중…");
  c.from("saves")
    .select("email,nick,lv")
    .eq("email", em)
    .maybeSingle()
    .then(function (r) {
      if (!DVA.tg || DVA.tg.email !== em) return;
      if (r.data) {
        em = r.data.email;
        DVA.tg = r.data;
        dvaRender();
        dvaMsg("대상: " + (r.data.nick || q) + " (Lv." + (r.data.lv | 0) + ")");
      } else dvaMsg("서버 기록은 못 찾았지만 이 아이디로 보낼 수 있어요 (다음 접속 때 받아요)");
    });
}
function dvaSend(kind, data, done) {
  var c = sbClient(),
    tg = DVA.tg;
  if (!tg) return dvaMsg("먼저 대상을 골라 주세요", true);
  if (!DVA.ok) return dvaMsg("서버 권한이 없어요: " + DVA.why, true);
  c.from("dev_cmds")
    .insert({ kind: kind, email: tg.email, data: data })
    .then(function (r) {
      if (r.error) return dvaMsg("보내지 못했어요: " + r.error.message, true);
      dvaMsg(
        "✔ " + tg.nick + "에게 보냄" + (dvaOnline(tg.nick) ? " (바로 받아요)" : " (다음 접속 때 받아요)"),
      );
      if (done) done();
    });
}
function dvaBoost(on) {
  var tg = DVA.tg,
    c = sbClient();
  if (!tg) return dvaMsg("먼저 대상을 골라 주세요", true);
  if (!DVA.ok) return dvaMsg("서버 권한이 없어요: " + DVA.why, true);
  var sid = tg.email.split("@")[0],
    xp = Math.max(1, Math.min(10, +$("dvaxp").value || 2)),
    h = Math.max(1, Math.min(720, +$("dvah").value || 24)),
    now = new Date().toISOString();
  /* 끌 때는 그 학번의 남은 버프를 지금 끝나게, 줄 때는 새 줄 */
  var req = on
    ? c.from("boosts").insert({
        sid: sid,
        xp: xp,
        until: new Date(Date.now() + h * 3600000).toISOString(),
        memo: "개발자 창",
      })
    : c.from("boosts").update({ until: now }).eq("sid", sid).gt("until", now);
  req.then(function (r) {
    if (r.error) return dvaMsg("버프를 못 바꿨어요: " + r.error.message, true);
    dvaSend("boost", on ? { xp: xp, h: h } : { xp: 1 });
  });
}
/* ---------- 가입 승인 (tools/supabase-guard.sql dev_pending · dev_approve · dev_reject) ----------
   새로 가입한 학번은 여기서 승인해야 멀티가 된다. 거절 = 계정 삭제(진짜 주인이 다시 가입할 수 있게) */
var DVP = { list: null, t: 0 };
function dvpHtml() {
  if (!DVA.ok || !DVP.list) return "";
  return (
    '<div class="dvsub">가입 승인 대기 <b>' +
    DVP.list.length +
    '명</b> <button data-d="pa:pload">새로고침</button></div>' +
    DVP.list
      .map(function (u, i) {
        var d = new Date(u.at);
        return (
          '<div class="dvrow">' +
          dvaSafe(u.email.split("@")[0]) +
          " · " +
          dvaSafe(u.nick || "(시작 전)") +
          (u.lv ? " · Lv." + (u.lv | 0) : "") +
          " · " +
          (d.getMonth() + 1) +
          "/" +
          d.getDate() +
          " " +
          d.getHours() +
          ":" +
          ("0" + d.getMinutes()).slice(-2) +
          ' <button data-d="pa:pok:' +
          i +
          '">승인</button><button data-d="pa:pno:' +
          i +
          '">거절</button></div>'
        );
      })
      .join("")
  );
}
function dvpLoad(tell) {
  var c = ACCT.user && !ACCT.net && sbClient();
  if (!c) return;
  c.rpc("dev_pending").then(function (r) {
    if (r.error) return; /* 아직 SQL을 실행 안 함 */
    var n = DVP.list ? DVP.list.length : 0;
    DVP.list = r.data || [];
    if (tell && DVP.list.length > n)
      fx.push({
        x: P.x, y: P.y - 56, t: 4, s: "새 가입 " + DVP.list.length + "명이 승인을 기다려요 (개발자 창)", c: "#7fe8ff",
      }); // prettier-ignore
    dvaRender();
  });
}
function dvpDo(i, ok) {
  var u = DVP.list && DVP.list[i];
  if (!u) return;
  var id = u.email.split("@")[0];
  (ok
    ? Promise.resolve(true)
    : askYes(
        id + " 가입을 거절할까요?\n그 계정과 새로 만든 기록이 지워지고, 그 학번으로 다시 가입할 수 있어요.",
        "거절",
      )
  ).then(function (y) {
    if (!y) return;
    sbClient()
      .rpc(ok ? "dev_approve" : "dev_reject", { uid: u.user_id })
      .then(function (r) {
        if (r.error) return dvaMsg("바꾸지 못했어요: " + r.error.message, true);
        DVP.list = DVP.list.filter(function (q) {
          return q !== u;
        });
        dvaRender();
        dvaMsg("✔ " + id + (ok ? " 승인 (20초 안에 멀티에 들어와요)" : " 거절"));
      });
  });
}
/* 개발자로 들어와 있으면 2분마다 새 가입 확인 */
setInterval(function () {
  if (started && DEV_OK) dvpLoad(true);
}, 120000);

/* dev.js 클릭에서 부름 (data-d가 pa:로 시작) */
function dvaClick(a, b) {
  if (a === "pa:pload") return dvpLoad(false);
  if (a.indexOf("pa:pok:") === 0) return dvpDo(+a.slice(7), true);
  if (a.indexOf("pa:pno:") === 0) return dvpDo(+a.slice(7), false);
  if (a === "pa:find") dvaFind($("dvaq").value);
  else if (a.indexOf("pa:pick:") === 0) {
    DVA.tg = DVA.res[+a.slice(8)] || null;
    dvaRender();
  } else if (a === "pa:lv") {
    var n = Math.max(1, Math.min(LV_MAX, parseInt($("dvalv").value) || 1));
    dvaSend("lv", { lv: n }, function () {
      if (DVA.tg) DVA.tg.lv = n;
    });
  } else if (a === "pa:gold") {
    var g = parseInt($("dvag").value) || 0;
    if (g) dvaSend("gold", { g: g });
  } else if (a === "pa:item") {
    var id = $("dvit") && $("dvit").value,
      k = Math.max(1, Math.min(999, parseInt($("dvn").value) || 1));
    if (!ITEMS[id]) return dvaMsg('아래 "아이템 지급" 목록에서 아이템을 골라 주세요', true);
    dvaSend("item", { id: id, n: k });
  } else if (a === "pa:boost") dvaBoost(true);
  else if (a === "pa:unboost") dvaBoost(false);
}
