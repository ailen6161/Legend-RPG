"use strict";
/* ===== 음식점 · 만남의 광장 (구역 r: x0~634, y3200~3658) =====
   배경 img/restbg.webp는 tools/build-restaurant.py가 원본을 절반 크기로 줄여 만든다(가구가 그림에 포함).
   여기서는 주인 NPC, 위쪽 간판, 의자에 앉기를 담당한다. */
var RS_OWNER = { x: 314, y: 3336 }, // 바 위로 보이는 주인 (발 위치가 아니라 바 윗면 높이)
  /* 앉을 자리: [x, y, 바라보는 방향] — 원본 그림 좌표×0.55 (y는 3200 + 원본×0.55) */
  RS_SEATS = [
    [123, 3361, "front"],
    [152, 3361, "front"],
    [481, 3361, "front"],
    [509, 3361, "front"],
    [127, 3435, "back"],
    [150, 3435, "back"],
    [484, 3435, "back"],
    [507, 3435, "back"],
    [123, 3467, "front"],
    [152, 3467, "front"],
    [481, 3467, "front"],
    [509, 3467, "front"],
    [127, 3540, "back"],
    [150, 3540, "back"],
    [484, 3540, "back"],
    [507, 3540, "back"],
    [242, 3405, "back"],
    [286, 3405, "back"],
    [348, 3405, "back"],
    [392, 3405, "back"],
    [65, 3360, "front"],
    [566, 3351, "front"],
    [65, 3574, "front"],
    [566, 3574, "front"],
  ],
  rsNear = null;
function rsIn() {
  return P.y >= 3200 && P.x < 660;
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
  var st = kbTxt(P.sit ? "일어나기 (F · 이동키)" : "앉기 (F)");
  if (b.textContent !== st) b.textContent = st;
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
