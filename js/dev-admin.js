"use strict";
/* ===== 개발자 창 "플레이어 관리" (유저 요청 2026.12.19 "이름 넣고 경험치 버프, 레벨 조정, 무기 지급") =====
   - 공개 키라 네트워크 메시지로 주면 누구나 흉내 낼 수 있어서, Supabase 표 dev_cmds를 거친다(tools/supabase-dev.sql).
     넣기는 devs 표에 있는 학번 계정만(서버가 로그인한 메일로 확인), 받는 사람은 자기 명령만 읽고 dev_claim()으로 한 번만 받는다.
   - 찾기: saves 표의 닉네임·학번(개발자만 읽기 가능). 접속하지 않은 사람은 다음에 시작했을 때 받는다.
   - 경험치 버프는 boosts 표에 줄을 넣고(예전엔 대시보드로만), 받는 사람에게 다시 읽으라고 명령 boost를 보낸다.
   (account.js 다음에 로드) */
var DVA = { ok: null, why: "", res: [], tg: null, busy: false, ch: null, tm: 0 };

/* 레벨 바꾸기 (개발자 창 내 레벨 설정 · 받은 명령 같이 씀) */
function devSetLv(n) {
  n = Math.max(1, Math.min(LV_MAX, n | 0 || 1));
  P.lv = n;
  if (statUsed() > n - 1) P.st = { hp: 0, mp: 0, spd: 0, reg: 0 };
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
  if (c.kind === "lv") s = "레벨이 Lv." + devSetLv(d.lv) + "(으)로 바뀌었어요";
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
  try {
    DVA.ch = sbClient()
      .channel("dev-cmds-" + MY_ID)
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
    DVA.why = "학번으로 로그인해야 써요";
    return dvaRender();
  }
  c.rpc("is_dev").then(function (r) {
    if (r.error) {
      DVA.ok = false;
      DVA.why = "서버 설정 필요: tools/supabase-dev.sql 실행";
    } else {
      DVA.ok = !!r.data;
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
  var on = Object.keys(NET.players || {})
    .filter(function (k) {
      return k !== MY_ID;
    })
    .map(function (k) {
      return NET.players[k];
    });
  return (
    '<div class="dvsub" id="dvast">' +
    (DVA.ok === null
      ? "서버 권한 확인 중…"
      : DVA.ok
        ? "✅ 서버 권한 있음 (" + dvaSafe(ACCT.email.split("@")[0]) + ")"
        : '<span class="dvt">⚠ ' + dvaSafe(DVA.why) + "</span>") +
    "</div>" +
    '<input id="dvaq" placeholder="닉네임 또는 학번" maxlength="12" style="width:130px">' +
    '<button data-d="pa:find">찾기</button>' +
    (on.length
      ? '<div class="dvsub">접속 중</div><div class="dvrow">' +
        on
          .map(function (o) {
            return '<button data-d="pa:on" data-n="' + dvaSafe(o.name) + '">' + dvaSafe(o.name) + "</button>";
          })
          .join("") +
        "</div>"
      : "") +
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
    (DVA.tg ? DVA.tg.lv | 0 : 100) +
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
function dvaFind(q) {
  q = String(q || "")
    .trim()
    .replace(/[%_,()*\\]/g, "");
  var c = ACCT.user && sbClient();
  if (!c || !q) return;
  if (!DVA.ok) return dvaMsg("서버 권한이 없어요: " + DVA.why, true);
  var req = c.from("saves").select("email,nick,lv").order("lv", { ascending: false }).limit(20);
  req = /^\d+$/.test(q) ? req.ilike("email", q + "%") : req.ilike("nick", "%" + q + "%");
  dvaMsg("찾는 중…");
  req.then(function (r) {
    if (r.error) return dvaMsg("찾지 못했어요: " + r.error.message, true);
    DVA.res = r.data || [];
    if (DVA.res.length === 1) DVA.tg = DVA.res[0];
    dvaRender();
    dvaMsg(DVA.res.length ? DVA.res.length + "명 찾음" : "그런 이름이 없어요", !DVA.res.length);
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
/* dev.js 클릭에서 부름 (data-d가 pa:로 시작) */
function dvaClick(a, b) {
  if (a === "pa:find") dvaFind($("dvaq").value);
  else if (a === "pa:on") {
    $("dvaq").value = b.getAttribute("data-n");
    dvaFind($("dvaq").value);
  } else if (a.indexOf("pa:pick:") === 0) {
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
