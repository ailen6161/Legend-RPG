"use strict";
/* ===== 음식점 · 만남의 광장 (구역 r: x0~576, y3200~3616) =====
   배경 img/restbg.webp는 tools/build-restaurant.py가 원본을 절반 크기로 줄여 만든다(가구가 그림에 포함).
   여기서는 주인 NPC, 위쪽 간판, 의자에 앉기를 담당한다. */
var RS_OWNER = { x: 285, y: 3324 }, // 바 위로 보이는 주인 (발 위치가 아니라 바 윗면 높이)
  /* 앉을 자리: [x, y, 바라보는 방향] — 원본 그림 좌표/2 (y는 3200 + 원본/2) */
  RS_SEATS = [
    [112, 3346, "front"], [138, 3346, "front"], [437, 3346, "front"], [463, 3346, "front"],
    [115, 3414, "back"], [136, 3414, "back"], [440, 3414, "back"], [461, 3414, "back"],
    [112, 3443, "front"], [138, 3443, "front"], [437, 3443, "front"], [463, 3443, "front"],
    [115, 3509, "back"], [136, 3509, "back"], [440, 3509, "back"], [461, 3509, "back"],
    [220, 3386, "back"], [260, 3386, "back"], [316, 3386, "back"], [356, 3386, "back"],
    [59, 3345, "front"], [515, 3337, "front"], [59, 3540, "front"], [515, 3540, "front"],
  ],
  rsNear = null;
function rsIn() {
  return P.y >= 3200 && P.x < 600;
}
function rsSit(s) {
  P.sit = { x: s[0], y: s[1], d: s[2], rx: P.x, ry: P.y };
  P.x = s[0];
  P.y = s[1];
  P.tx = null;
  P.face = s[2] === "back" ? { x: 0, y: -1 } : { x: 0, y: 1 };
}
function rsStand() {
  if (!P.sit) return;
  P.x = P.sit.rx;
  P.y = P.sit.ry;
  P.sit = null;
}
/* update()에서 매 프레임: 가까운 의자 찾기, 간판·버튼 표시 */
function rsTick() {
  var inR = rsIn() && !P.dead;
  $("rsban").classList.toggle("on", inR);
  if (!inR && P.sit) P.sit = null;
  rsNear = null;
  if (inR && !P.sit) {
    var bd = 30;
    RS_SEATS.forEach(function (s) {
      var d = Math.hypot(P.x - s[0], P.y - s[1]);
      if (d < bd) {
        bd = d;
        rsNear = s;
      }
    });
  }
  var b = $("sitbtn");
  b.style.display = rsNear || P.sit ? "block" : "none";
  b.textContent = P.sit ? "일어나기 (E · 이동키)" : "앉기 (E)";
}
function rsKey() {
  if (P.sit) {
    rsStand();
    return true;
  }
  if (rsNear) {
    rsSit(rsNear);
    return true;
  }
  return false;
}
$("sitbtn").addEventListener("click", function () {
  this.blur();
  rsKey();
});
/* 바 뒤 주인: 바 윗면 위로 머리·상체만 보이게 잘라서 그림 */
function drawRSOwner() {
  if (!rsIn()) return;
  var im = IMG.rest_owner;
  if (!im || !im.complete) return;
  var t = performance.now(),
    bob = Math.round(Math.sin(t / 600));
  g.save();
  g.beginPath();
  g.rect(RS_OWNER.x - 20, RS_OWNER.y - 40, 40, 40);
  g.clip();
  g.drawImage(im, RS_OWNER.x - 16, RS_OWNER.y - 24 + bob, 32, 32);
  g.restore();
}
