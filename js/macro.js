"use strict";
/* ===== 매크로 잡기 (유저 2026.12.23 "매크로를 쓰는 친구들이 나타났어 이거 잡을 수 있게 해줘") =====
   수상하면 바로 벌주지 않고 "사람 확인" 창을 띄운다. 맞히면 그대로 계속, 못 맞히면 광장으로 옮기고 맞힐 때까지 사냥을 못 함.
   창을 띄우는 때 (MC_WHY):
     u 스크립트가 만든 가짜 키(isTrusted 아님, 키 설정 keybind.js의 KB_SYN은 제외) — 키도 막음
     r 키 누르는 간격이나 누르고 있는 시간이 기계처럼 똑같음
     a 2분 넘게 아무것도 안 누르고(누른 채로 둠) 사냥 / 8분 넘게 거의 같은 자리에서 사냥
     b 보스방에서 5분 넘게 같은 자리 (유저 2026.12.23 "보스방에 벽에 대고 계속 있다고 함") — 벽으로 걷는 키를 눌러도 자리가 그대로면 같음
     t 오래 사냥 (25~40분마다 아무나 한 번)
   결투 중 · 보스와 싸우는 중 · 개발자에게는 안 띄운다(끝나고 나서. 오래 사냥 말고는 보스전도 3분까지만 기다림). 기록은 저장 칸 mc {u,r,a,b,t: 걸린 횟수, o: 통과, f: 실패, w: 마지막 이유, d: 마지막 시각} → tools/supabase-macro.sql로 봄 */
var MC_WHY = {
  u: "가짜 키 입력",
  r: "똑같은 간격으로 누름",
  a: "손 안 대고 사냥",
  b: "보스방에 계속 서 있음",
  t: "오래 사냥",
};
var MC_SEC = 60,
  MC_LS = "legendrpg_mc_v1",
  MC = {
    on: false,
    fail: false,
    want: "",
    hunt: 0,
    next: 0,
    killT: 0,
    quiet: 0,
    inT: 0,
    idleN: 0,
    spot: null,
    keys: {},
  };
function mcNext() {
  return (25 + Math.random() * 15) * 60;
}
/* 새로 고침으로 피하지 못하게 사냥 시간과 떠 있던 창을 기기에 남김 */
function mcKeep() {
  ls(MC_LS, JSON.stringify({ h: Math.round(MC.hunt), n: Math.round(MC.next), p: MC.on ? MC.why : "" }));
}
(function () {
  try {
    var o = JSON.parse(ls(MC_LS) || "{}");
    MC.hunt = Math.max(0, +o.h || 0);
    MC.next = +o.n || 0;
    MC.wantT = 0;
    if (MC_WHY[o.p]) MC.want = MC.back = o.p; /* 새로 고침 전에 떠 있던 창: 다시 띄우되 횟수는 안 셈 */
  } catch (e) {}
  if (!(MC.next >= 60 && MC.next <= 2400)) MC.next = mcNext();
  var s0 = snapSave,
    a0 = applySave;
  snapSave = function () {
    var o = JSON.parse(s0());
    if (P.mc) o.mc = P.mc;
    return JSON.stringify(o);
  };
  applySave = function (sv) {
    a0(sv);
    if (sv) P.mc = sv.mc && typeof sv.mc === "object" ? sv.mc : null;
  };
})();
function mcLog(k) {
  if (!P.mc) P.mc = {};
  P.mc[k] = (P.mc[k] | 0) + 1;
  if (MC_WHY[k]) P.mc.w = k;
  P.mc.d = Date.now();
}
/* 수상함 → 곧 창을 띄움. 방금 통과했으면 10분은 다시 안 띄움(가짜 키는 1분) */
function mcAsk(why) {
  if (
    MC.on ||
    MC.want ||
    DEV_OK ||
    !started ||
    performance.now() < (why === "u" ? MC.quiet - 540000 : MC.quiet)
  )
    return;
  MC.want = why;
  MC.wantT = performance.now();
}
/* 보스방(들머리까지)에 있는지 */
var MC_BZ = {};
Object.keys(MT).forEach(function (k) {
  if (MT[k].boss && SZ[MT[k].z]) MC_BZ[MT[k].z] = SZ[MT[k].z];
});
function mcBossRoom() {
  for (var k in MC_BZ) {
    var z = MC_BZ[k];
    if (P.x > z.x - 420 && P.x < z.x + z.w + 40 && P.y > z.y - 40 && P.y < z.y + z.h + 40) return true;
  }
  return false;
}
/* 보스방에서 같은 자리(70px)에 서 있은 시간 */
var MC_BSEC = 300;
function mcStand() {
  var now = performance.now(),
    s = MC.bs;
  if (!mcBossRoom() || P.dead || MC.on) MC.bs = null;
  else if (!s || Math.hypot(P.x - s.x, P.y - s.y) > 70) MC.bs = { x: P.x, y: P.y, t: now };
  else if (now - s.t > MC_BSEC * 1000) mcAsk("b");
}

/* ---------- 입력 보기 ---------- */
/* 숫자들의 흔들림: 표준편차 / 평균, 표준편차(ms) */
function mcSd(a) {
  var n = a.length,
    m =
      a.reduce(function (x, y) {
        return x + y;
      }, 0) / n,
    v =
      a.reduce(function (x, y) {
        return x + (y - m) * (y - m);
      }, 0) / n;
  return [Math.sqrt(v) / (m || 1), Math.sqrt(v)];
}
/* 사람은 아무리 고르게 눌러도 간격이 8% 넘게 흔들린다. 매크로는 1~2% */
var MC_N = 50,
  MC_CV = 0.03,
  MC_HOLD = 2.5;
function mcKey(code, t, down) {
  var k = MC.keys[code] || (MC.keys[code] = { t: 0, d: [], h: [] });
  if (!down) {
    if (k.t) k.h.push(t - k.t);
    if (k.h.length > MC_N) k.h.shift();
    return;
  }
  var g = t - k.t;
  k.t = t;
  if (g > 15000) {
    k.d = [];
    k.h = [];
    return;
  }
  k.d.push(g);
  if (k.d.length > MC_N) k.d.shift();
  if (k.d.length < MC_N) return;
  if (mcSd(k.d)[0] < MC_CV || (k.h.length >= MC_N && mcSd(k.h)[1] < MC_HOLD)) {
    k.d = [];
    k.h = [];
    mcAsk("r");
  }
}
function mcInput(e) {
  if (!started) return;
  if (!e.isTrusted) {
    if (typeof KB_SYN !== "undefined" && KB_SYN) return; /* 키 설정이 바꿔 보낸 키 */
    if (e.type === "click" && !(e.target && e.target.id === "atk")) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    mcAsk("u");
    return;
  }
  if (e.type === "keydown" || e.type === "keyup") {
    if (!e.repeat) {
      MC.inT = performance.now();
      MC.idleN = 0;
      if (!MC.on && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName)))
        mcKey(e.code, e.timeStamp, e.type === "keydown");
    }
    if (MC.on) {
      /* 확인 창이 떠 있는 동안 키는 모두 막음 */
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  } else {
    MC.inT = performance.now();
    MC.idleN = 0;
  }
}
/* 키(keydown·keyup)는 keybind.js가 키를 바꾸기 전에 mcInput을 부른다 */
["click", "pointerdown", "pointermove"].forEach(function (ev) {
  window.addEventListener(ev, mcInput, true);
});

/* ---------- 사냥 보기 ---------- */
var mcReward0 = lootReward;
lootReward = function (m) {
  mcReward0(m);
  var now = performance.now();
  if (MT[m.type] && MT[m.type].boss) return;
  MC.hunt += Math.min(20, (now - MC.killT) / 1000);
  MC.killT = now;
  MC.idleN++;
  if (MC.idleN >= 10 && now - MC.inT > 120000) mcAsk("a");
  var s = MC.spot;
  if (!s || now - s.l > 60000 || Math.hypot(P.x - s.x, P.y - s.y) > 70)
    MC.spot = s = { x: P.x, y: P.y, t: now, n: 0 };
  s.l = now;
  s.n++;
  if (s.n >= 30 && now - s.t > 480000) mcAsk("a");
  if (MC.hunt >= MC.next) mcAsk("t");
  mcKeep();
};
/* 창이 떠 있는 동안: 공격·스킬 못 함, 대신 맞지도 않음 */
["attack", "skill", "skill2", "skill3"].forEach(function (f) {
  var f0 = window[f];
  window[f] = function () {
    if (!MC.on) return f0.apply(this, arguments);
  };
});
var mcHurt0 = hurt;
hurt = function () {
  if (!MC.on) return mcHurt0.apply(this, arguments);
};
/* 보스방 안이거나 결투 중 → 끝난 뒤에 */
function mcBusy() {
  if (P.dead || DUEL.st > 0 || DUEL.inv || DG.on) return true; /* 던전은 한 판이 끝난 뒤에 */
  if (MC.want !== "t" && performance.now() - MC.wantT > 180000) return false;
  return mobs.some(function (m) {
    var z = m.z;
    return (
      MT[m.type] &&
      MT[m.type].boss &&
      !m.dead &&
      z &&
      P.x > z.x &&
      P.x < z.x + z.w &&
      P.y > z.y &&
      P.y < z.y + z.h
    );
  });
}
setInterval(function () {
  if (!started) return;
  mcStand();
  if (MC.want && !MC.on && !mcBusy()) mcOpen(MC.want);
  if (!MC.on) return;
  var left = Math.ceil((MC.end - Date.now()) / 1000);
  if (!MC.fail && left <= 0) mcFail();
  $("mct").textContent = MC.fail
    ? "맞히면 다시 할 수 있어요 (시간 제한 없음)"
    : "남은 시간 " + Math.max(0, left) + "초";
}, 250);

/* ---------- 확인 창 ---------- */
/* 문제와 숫자를 모두 그림(캔버스)으로 그려서 매크로가 글자를 읽지 못하게. 자리도 매번 바뀜 */
var MC_HAN = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
function mcHan(n) {
  var t = Math.floor(n / 10);
  return (t > 1 ? MC_HAN[t] : "") + "십" + MC_HAN[n % 10];
}
function mcEl() {
  var w = $("mcw");
  if (w) return w;
  w = document.createElement("div");
  w.id = "mcw";
  w.innerHTML =
    '<div class="box"><b>잠깐! 사람인지 확인할게요</b><canvas id="mcc" width="640" height="420"></canvas><p id="mcm"></p><p id="mct"></p></div>';
  document.body.appendChild(w);
  $("mcc").addEventListener("click", function (e) {
    if (!e.isTrusted || !MC.on) return;
    var r = this.getBoundingClientRect(),
      x = ((e.clientX - r.left) * 640) / r.width,
      y = ((e.clientY - r.top) * 420) / r.height;
    var hit = MC.box.filter(function (b) {
      return Math.abs(x - b.x) < 88 && Math.abs(y - b.y) < 58;
    })[0];
    if (!hit) return;
    if (hit.n === MC.ans) return mcPass();
    MC.left--;
    if (MC.left <= 0 && !MC.fail) mcFail();
    else {
      $("mcm").textContent = MC.fail ? "틀렸어요. 다시 해 보세요" : "틀렸어요. " + MC.left + "번 남았어요";
      mcDraw();
    }
  });
  return w;
}
function mcDraw() {
  var g = $("mcc").getContext("2d"),
    ns = [],
    i;
  while (ns.length < 6) {
    var n = 11 + Math.floor(Math.random() * 89);
    if (n % 10 && ns.indexOf(n) < 0) ns.push(n);
  }
  MC.ans = ns[Math.floor(Math.random() * 6)];
  MC.box = [];
  g.fillStyle = "#1a1220";
  g.fillRect(0, 0, 640, 420);
  g.textAlign = "center";
  g.textBaseline = "middle";
  var ft = getComputedStyle(document.body).fontFamily;
  g.font = "bold 40px " + ft;
  g.fillStyle = "#ffe28a";
  g.fillText("“" + mcHan(MC.ans) + "”을 숫자로 고르세요", 320 + rnd(-14, 14), 52);
  for (i = 0; i < 6; i++) {
    var b = {
      n: ns[i],
      x: 120 + (i % 3) * 200 + rnd(-14, 14),
      y: 170 + Math.floor(i / 3) * 145 + rnd(-10, 10),
    };
    MC.box.push(b);
    g.fillStyle = "#4a3428";
    g.fillRect(b.x - 80, b.y - 50, 160, 100);
    g.strokeStyle = "#c89a5a";
    g.lineWidth = 5;
    g.strokeRect(b.x - 80, b.y - 50, 160, 100);
    g.save();
    g.translate(b.x, b.y);
    g.rotate(rnd(-20, 20) / 100);
    g.font = "bold " + Math.round(rnd(54, 66)) + "px " + ft;
    g.fillStyle = "#fff";
    g.fillText(String(b.n), 0, 0);
    g.restore();
  }
  for (i = 0; i < 9; i++) {
    g.strokeStyle = "rgba(255,255,255,.16)";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(rnd(0, 640), rnd(100, 420));
    g.lineTo(rnd(0, 640), rnd(100, 420));
    g.stroke();
  }
}
function mcOpen(why) {
  MC.on = true;
  MC.fail = false;
  MC.want = "";
  MC.why = why;
  MC.left = 3;
  MC.end = Date.now() + MC_SEC * 1000;
  for (var k in keys) keys[k] = false;
  atkHold = false;
  if (MC.back !== why) mcLog(why);
  MC.back = "";
  mcKeep();
  mcEl().style.display = "flex";
  $("mcm").textContent = "맞히면 바로 이어서 할 수 있어요";
  mcDraw();
}
function mcReset() {
  MC.hunt = 0;
  MC.next = mcNext();
  MC.keys = {};
  MC.spot = MC.bs = null;
  MC.idleN = 0;
  MC.inT = performance.now();
}
function mcPass() {
  MC.on = false;
  MC.fail = false;
  $("mcw").style.display = "none";
  mcLog("o");
  mcReset();
  MC.quiet = performance.now() + 600000;
  mcKeep();
  fx.push({ x: P.x, y: P.y - 40, t: 2, s: "확인됐어요!", c: "#8affc1" });
}
function mcFail() {
  MC.fail = true;
  mcLog("f");
  teleport(900, 2300, "마을 광장");
  $("mcm").textContent = "확인이 안 돼서 광장으로 옮겼어요. 잃은 것은 없어요";
  mcDraw();
  saveNow(true);
}
