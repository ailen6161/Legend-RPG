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
  musBlocked = false,
  MUS_SRC = {} /* 곡 주소 */,
  /* 아이폰 · 아이패드는 웹 페이지가 소리 크기를 못 바꿈(늘 최대). 소리 0으로 줄여 끄는 방식이 안 통해서
     다섯 곡이 한꺼번에 나왔음(유저 2026.12.26 "드래곤 음악이랑 일반 BGM이랑 겹쳐서") → 재생기 하나로 곡만 갈아 끼움 */
  MUS_ONE = (function () {
    var a = new Audio();
    a.volume = 0.5;
    return Math.abs(a.volume - 0.5) > 0.1 ? MUS.title : null;
  })();
/* 아이폰 옆의 무음 스위치를 따르게 (되는 버전만) */
try {
  if (MUS_ONE && navigator.audioSession) navigator.audioSession.type = "ambient";
} catch (e) {}
Object.keys(MUS).forEach(function (k) {
  MUS_SRC[k] = MUS[k].src;
  MUS[k].loop = true;
  /* 처음엔 타이틀 음악만 받는다. 나머지는 그 구역 음악을 처음 틀 때 받음 (휴대폰 데이터 약 8MB 절약) */
  MUS[k].preload = k === "title" ? "auto" : "none";
  MUS[k].volume = 0;
});
/* 전용 곡이 있는 곳: 슬라임 초원 3곳(slime) · 킹 슬라임 둥지(sking) · 용암 드래곤 둥지(lava).
   나머지는 사냥터·보스방까지 모두 광장 음악 (유저 2026.12.22 "원래 브금 있던 사냥터 말고는 다 광장 브금으로 통일") */
function wantTrack() {
  if (!started) return "title";
  if (P.y >= 900 || P.x >= 6000) {
    var wz = zoneOf(P.x, P.y).id;
    if (wz === "l" && lzInRoom(P.x, P.y)) return "lava";
    return wz === "sb" || wz === "na" || wz === "sr" ? "slime" : "plaza";
  }
  if (P.x >= 940 && P.x < 1740) return "sking";
  return P.x < 1792 ? "slime" : "plaza";
}
function tryPlay(a) {
  if (a._pl || musBlocked || a._w > performance.now()) return;
  a._pl = true;
  var r = a.play();
  if (r && r.then)
    r.then(function () {
      a._pl = false;
    }).catch(function (e) {
      a._pl = false;
      /* 브라우저가 막음 = 다음에 누를 때 다시. 곡을 바꾸다 끊긴 것(AbortError)은 막힌 게 아님. 못 받았으면 3초 뒤 다시 */
      if (e && e.name === "NotAllowedError") musBlocked = true;
      else if (!e || e.name !== "AbortError") a._w = performance.now() + 3000;
    });
  else a._pl = false;
}
function musStop() {
  Object.keys(MUS).forEach(function (k) {
    if (!MUS[k].paused) MUS[k].pause();
  });
}
/* 나오는 곡은 늘 하나: 앞 곡이 다 작아져 멈춘 뒤에 다음 곡이 나옴 */
function musTick(dt) {
  if (document.hidden) return musStop();
  var w = muted || (!MUS_ONE && VOL < 0.01) ? "" : wantTrack(),
    busy = false;
  if (MUS_ONE) {
    if (!w) return musStop();
    if ((MUS_ONE._k || "title") !== w) {
      MUS_ONE._k = w;
      MUS_ONE.src = MUS_SRC[w];
    }
    if (MUS_ONE.paused) tryPlay(MUS_ONE);
    return;
  }
  Object.keys(MUS).forEach(function (k) {
    var a = MUS[k];
    if (k === w || a.paused) return;
    a.volume = Math.max(0, a.volume - dt * 1.8);
    if (a.volume > 0) busy = true;
    else a.pause();
  });
  if (!w || busy) return;
  var m = MUS[w];
  if (m.paused) {
    m.volume = 0;
    tryPlay(m);
  } else m.volume = m.volume > VOL ? Math.max(VOL, m.volume - dt * 0.9) : Math.min(VOL, m.volume + dt * 0.9);
}
function unlockMus() {
  musBlocked = false;
  /* 아이폰은 누른 바로 그 순간에 재생을 불러야 허락해 줌 */
  if (MUS_ONE) musTick(0);
}
["pointerdown", "keydown", "touchstart", "touchend", "click"].forEach(function (ev) {
  window.addEventListener(ev, unlockMus, true);
});
/* 다른 앱으로 가거나 화면을 끄면 바로 멈춤 (화면이 안 보이면 게임이 안 돌아 musTick도 안 불림) */
document.addEventListener("visibilitychange", function () {
  if (document.hidden) musStop();
});
window.addEventListener("pagehide", musStop);
function muteIcon() {
  /* 스피커 그림은 css(.mutebtn), 끄면 회색 + 빗금 */
  $("mute1").classList.toggle("off", muted);
  $("mute2").classList.toggle("off", muted);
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
