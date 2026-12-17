"use strict";
/* 배경음악: 구역별 곡 선택·페이드·음소거 (core.js에서 옮김: core.js 바로 다음에 로드) */
/* ===== 배경음악 ===== */
var MUS = {
    title: new Audio("audio/title.mp3"),
    plaza: new Audio("audio/plaza.mp3"),
    sking: new Audio("audio/sking.mp3"),
    slime: new Audio("audio/slime.mp3"),
    lava: new Audio("audio/lava.mp3"),
  },
  VOL = 0.45,
  muted = ls("legendrpg_mute") === "1",
  musBlocked = false;
Object.keys(MUS).forEach(function (k) {
  MUS[k].loop = true;
  /* 처음엔 타이틀 음악만 받는다. 나머지는 그 구역 음악을 처음 틀 때 받음 (휴대폰 데이터 약 8MB 절약) */
  MUS[k].preload = k === "title" ? "auto" : "none";
  MUS[k].volume = 0;
});
function wantTrack() {
  if (!started) return "title";
  if (P.y >= 900 || P.x >= 6000) {
    var wz = zoneOf(P.x, P.y).id;
    if (wz === "l" && lzInRoom(P.x, P.y)) return "lava";
    if (wz === "sb" || wz === "na") return "slime";
    if (wz === "sr") return "slime";
    if (/^(b|c|gk|go|sa|sg|nb|nc|nd|ga|gn)$/.test(wz) || LVZ[wz] || wz === "l")
      /* 음악 없는 사냥터·용암 지대도 야영지(귀환 포탈)·제단(차원문)에서는 광장 음악 (2026.12.17 유저 "포탈 있는 곳까지") */
      return inCampXY(P.x, P.y) || wz === "l" ? "plaza" : null;
    return "plaza";
  }
  if (P.x >= 940 && P.x < 1740) return "sking";
  if (P.x < 1792) return "slime";
  return null;
}
function tryPlay(a) {
  if (a._pl || musBlocked) return;
  a._pl = true;
  var r = a.play();
  if (r && r.then)
    r.then(function () {
      a._pl = false;
    }).catch(function () {
      a._pl = false;
      musBlocked = true;
    });
  else a._pl = false;
}
function musTick(dt) {
  if (document.hidden) {
    Object.keys(MUS).forEach(function (k) {
      if (!MUS[k].paused) MUS[k].pause();
    });
    return;
  }
  var w = wantTrack();
  Object.keys(MUS).forEach(function (k) {
    var a = MUS[k],
      tg = k === w && !muted ? VOL : 0,
      d = tg - a.volume,
      s = dt * 0.9;
    a.volume = Math.max(0, Math.min(1, Math.abs(d) <= s ? tg : a.volume + (d > 0 ? s : -s)));
    if (a.volume > 0 && a.paused) tryPlay(a);
    else if (a.volume === 0 && !a.paused && k !== w) a.pause();
  });
}
function unlockMus() {
  if (musBlocked) {
    musBlocked = false;
  }
}
["pointerdown", "keydown", "touchstart"].forEach(function (ev) {
  window.addEventListener(ev, unlockMus, true);
});
function muteIcon() {
  var t = muted ? "🔇" : "🔊";
  $("mute1").textContent = t;
  $("mute2").textContent = t;
}
["mute1", "mute2"].forEach(function (id) {
  $(id).addEventListener("click", function (e) {
    e.stopPropagation();
    this.blur();
    muted = !muted;
    ls("legendrpg_mute", muted ? "1" : "0");
    muteIcon();
    unlockMus();
  });
});
muteIcon();
