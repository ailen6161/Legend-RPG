"use strict";
/* 전방향 캐릭터 (유저 2026.12.24 "캐릭터들 sprite stacking 방법으로 전방향" · "위에서 안 보고 지금 각도에서").
   그림 img/turn_<직업>.webp (진화는 끝에 e) = tools/build-turn.py: 9칸(앞 → 22.5도씩 → 오른쪽 옆 → 뒤) × 3줄(서기 · 걷기 둘).
   왼쪽을 볼 때는 뒤집어 그려서 모두 16방향. 아직 덜 받았으면 예전 4방향 그림(core.js drawPlayer).
   core.js drawPlayer · drawWeapon이 부름. 다른 사람은 netDrawOthers가 P.tn까지 바꿔 끼움 */
var TN_W = 60,
  TN_H = 56,
  TN_SPIN = 1100; /* 돌아서는 빠르기 (1초에 몇 도): 반대쪽으로 0.16초 */
["war", "arc", "hea", "mag", "ass", "nec", "grd"].forEach(function (j) {
  [j, j + "e"].forEach(function (k) {
    SPR["turn_" + k] = "img/turn_" + k + ".webp";
    IMG["turn_" + k] = lzIm(SPR["turn_" + k]);
  });
});
/* 지금 P가 보는 쪽. {i 칸 0(앞)~8(뒤), f 1 오른쪽 / -1 왼쪽, im 그림}, 그림이 없으면 null.
   한 화면에 여러 번 불러도 됨(지난 시간만큼만 돎) */
function tnNow() {
  var im = P.job && IMG["turn_" + evCh()];
  if (!im || !im.complete || !im.width) return null;
  var o = P.tn || (P.tn = {}),
    now = performance.now(),
    to = (Math.atan2(P.face.x, P.face.y) * 180) / Math.PI; /* 0 앞 · 90 오른쪽 · 180 뒤 */
  if (o.a == null || now - o.t > 400) {
    o.a = to;
    o.s = null;
  } else {
    var d = ((to - o.a + 540) % 360) - 180,
      m = (TN_SPIN * (now - o.t)) / 1000;
    o.a += Math.abs(d) <= m ? d : d < 0 ? -m : m;
    o.a = ((o.a + 540) % 360) - 180;
  }
  o.t = now;
  /* 두 방향 사이에서 떨리지 않게: 반 칸보다 조금 더 돌아야 다음 칸 */
  var q = o.a / 22.5;
  if (o.s == null || Math.abs(((q - o.s + 24) % 16) - 8) > 0.62) o.s = Math.round(q);
  o.i = Math.abs(o.s) > 8 ? 16 - Math.abs(o.s) : Math.abs(o.s);
  /* 똑바로 앞 · 뒤일 때는 방금 보던 쪽 그대로 (무기와 머리 장식이 반대쪽으로 튀지 않게) */
  if (o.i > 0 && o.i < 8) o.f = o.s < 0 ? -1 : 1;
  o.f = o.f || 1;
  o.im = im;
  return o;
}
/* 몸 그리기 (발끝 = P.y + 12). 이름을 붙일 머리 위 자리를 돌려줌 */
function tnDraw(o, sh) {
  var t = performance.now(),
    side = o.i > 2 && o.i < 6,
    r = 0,
    bob = 0;
  if (P.mv) {
    if (side) r = Math.floor(t / 140) % 2 ? 1 : 2;
    else {
      if (Math.floor(t / 180) % 2) r = Math.floor(t / 360) % 2 ? 2 : 1;
      bob = Math.abs(Math.sin(t / 90)) * 2;
    }
  }
  var x = Math.round(P.x + sh),
    y = Math.round(P.y + 12 - TN_H - bob),
    fr = IMG["ch_" + evCh() + "_front"];
  g.save();
  g.translate(x, y);
  if (o.f < 0) g.scale(-1, 1);
  g.drawImage(o.im, o.i * TN_W, r * TN_H, TN_W, TN_H, -TN_W / 2, 0, TN_W, TN_H);
  g.restore();
  return P.y + 12 - ((fr && fr.height) || 46) - bob;
}
/* 가만히 든 무기: 앞(f) · 옆(r) 자리 사이를 각도만큼 (WP_HOLD, core.js). 비스듬히 뒤를 보면 몸 뒤에 */
function tnHold(o, H) {
  var k = 1 - Math.abs(o.i - 4) / 4;
  return H.f.map(function (v, n) {
    return v + (H.r[n] - v) * k;
  });
}
