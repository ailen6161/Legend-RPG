"use strict";
/* 전방향 캐릭터 (유저 2026.12.24 "캐릭터들 sprite stacking 방법으로 전방향" · "위에서 안 보고 지금 각도에서").
   그림 img/turn_<직업>.webp (진화는 끝에 e) = tools/build-turn.py: 5칸(앞 → 45도씩 → 오른쪽 옆 → 뒤) × 3줄(서기 · 걷기 둘).
   왼쪽을 볼 때는 뒤집어 그려서 모두 8방향. 처음엔 16방향으로 빙글 돌았는데 몬스터·배경은 납작한데 캐릭터만
   부드럽게 돌아 튀어 보여서(유저 "불쾌한 골짜기 느낌") 돌아설 때 바로 바뀌는 8방향으로 줄임. 아직 덜 받았으면 예전 4방향 그림(core.js drawPlayer).
   core.js drawPlayer · drawWeapon이 부름. 다른 사람은 netDrawOthers가 P.tn까지 바꿔 끼움 */
var TN_W = 60,
  TN_H = 56;
["war", "arc", "hea", "mag", "ass", "nec", "grd"].forEach(function (j) {
  [j, j + "e"].forEach(function (k) {
    SPR["turn_" + k] = "img/turn_" + k + ".webp";
    IMG["turn_" + k] = lzIm(SPR["turn_" + k]);
  });
});
/* 지금 P가 보는 쪽. {i 칸 0(앞) 1 2(옆) 3 4(뒤), f 1 오른쪽 / -1 왼쪽, im 그림}, 그림이 없으면 null */
function tnNow() {
  var im = P.job && IMG["turn_" + evCh()];
  if (!im || !im.complete || !im.width) return null;
  var o = P.tn || (P.tn = {}),
    q = (Math.atan2(P.face.x, P.face.y) * 4) / Math.PI; /* 0 앞 · 2 오른쪽 · 4 뒤 */
  /* 두 방향 사이에서 떨리지 않게: 반 칸보다 조금 더 돌아야 다음 칸 */
  if (o.s == null || Math.abs(((q - o.s + 12) % 8) - 4) > 0.62) o.s = Math.round(q);
  o.i = Math.abs(o.s);
  /* 똑바로 앞 · 뒤일 때는 방금 보던 쪽 그대로 (무기와 머리 장식이 반대쪽으로 튀지 않게) */
  if (o.i > 0 && o.i < 4) o.f = o.s < 0 ? -1 : 1;
  o.f = o.f || 1;
  o.im = im;
  /* 공격 모션이 몸을 돌리는 중이면 그 방향으로 (pose.js, 화면에서 시계 방향이 +) */
  var p = apNow();
  if (p && p.n) {
    var s = ((((o.s - p.n * P.ap.s) % 8) + 12) % 8) - 4;
    s = Math.round(s);
    /* 한 바퀴 도는 것이 아니면 등을 보이게 돌지는 않음 (평타마다 얼굴이 사라져 어지러움) */
    if (!p.sp && o.i < 3 && Math.abs(s) > 2) return o;
    return { i: Math.abs(s), f: s % 4 === 0 ? o.f : s < 0 ? -1 : 1, im: im };
  }
  return o;
}
/* 몸 그리기 (발끝 = P.y + 12). 이름을 붙일 머리 위 자리를 돌려줌 */
function tnDraw(o, sh) {
  var t = performance.now(),
    side = o.i === 2,
    r = 0,
    bob = 0;
  if (P.mv) {
    if (side) r = Math.floor(t / 140) % 2 ? 1 : 2;
    else {
      if (Math.floor(t / 180) % 2) r = Math.floor(t / 360) % 2 ? 2 : 1;
      bob = Math.abs(Math.sin(t / 90)) * 2;
    }
  }
  var p = apNow() /* 공격 모션 */,
    m = p ? apOff(p) : [0, 0],
    b = p && apBend(p, o.i),
    z = p ? p.z || 0 : 0;
  if (p && p.g && !P.mv) r = p.g;
  if (z || (p && p.g)) bob = 0;
  var x = Math.round(P.x + sh) + m[0],
    y = Math.round(P.y + 12 - TN_H - bob) + m[1],
    fr = IMG["ch_" + evCh() + "_front"];
  if (!P.sit)
    sunAdd(o.im, P.x + m[0], P.y + 12 + m[1] + z, bob + z, o.f < 0, 1, [
      o.i * TN_W,
      r * TN_H,
      TN_W,
      TN_H,
      TN_W / 2,
      TN_H,
    ]); /* 그림자 */
  g.save();
  g.translate(x, y);
  if (o.f < 0) g.scale(-1, 1);
  if (b && (b[0] || b[1])) g.drawImage(apBody(o, r, b), -TN_W / 2 - AP_PAD, -AP_PAD);
  else g.drawImage(o.im, o.i * TN_W, r * TN_H, TN_W, TN_H, -TN_W / 2, 0, TN_W, TN_H);
  g.restore();
  return P.y + 12 - ((fr && fr.height) || 46) - bob - (z > 6 ? z : 0);
}
/* 손 자리 (유저 2026.12.24 "무기들이 캐릭터한테서 좀 떨어져 있어 이상해": 예전엔 직업과 상관없이 몸 가운데에서
   12~22칸 옆 · 발 높이라 손잡이가 허공에 떠 있었음). 그림(서기 줄)에서 잰 것: 칸마다 [가운데에서 옆, P.y에서 아래].
   수호기사 뒷모습은 오른쪽이 방패라 왼손 쪽(-) */
// prettier-ignore
var TN_HAND = {
    war: [[10, 1], [10, 1], [10, -1], [10, 1], [11, 1]],
    ware: [[10, 0], [9, 0], [7, 0], [9, 1], [11, 1]],
    arc: [[9, 0], [9, 0], [8, 0], [9, 0], [11, 0]],
    arce: [[8, -2], [8, -1], [6, -1], [9, 0], [11, 0]],
    hea: [[9, 0], [9, 0], [8, 0], [10, 0], [12, 0]],
    heae: [[9, -1], [8, -1], [7, -1], [9, 0], [12, 0]],
    mag: [[9, -1], [8, -1], [7, -1], [10, 0], [12, 0]],
    mage: [[9, -2], [9, -2], [7, -1], [11, 0], [13, 0]],
    ass: [[9, 0], [9, 0], [9, 0], [9, 0], [11, 0]],
    asse: [[9, -1], [8, -1], [6, -1], [8, 0], [10, 0]],
    nec: [[9, -3], [9, -3], [7, -3], [9, -3], [11, -3]],
    nece: [[9, -2], [8, -2], [6, -2], [9, -3], [11, -3]],
    grd: [[11, -3], [13, -4], [14, -2], [-10, -3], [-12, -4]],
    grde: [[9, -3], [10, -3], [10, -2], [-10, -3], [-12, -3]],
  },
  /* 손잡이를 쥔 손 (작은 점): 살색 또는 장갑색 */
  TN_FIST = {
    war: "#5b5a68",
    arc: "#f2cbaa",
    hea: "#f6d6ba",
    mag: "#f5d6c4",
    ass: "#4a4456",
    nec: "#f3dfdc",
    grd: "#d3d6e0",
  };
/* 지금 손 자리 [x(몸 가운데에서, 왼쪽을 보면 뒤집힌 값), y, 바깥쪽 1/-1, 뒤에 그리나] */
function tnHandAt(tn, pd) {
  var i = tn ? tn.i : pd === "front" ? 0 : pd === "back" ? 4 : 2,
    f = tn ? tn.f : pd === "left" ? -1 : 1,
    h = (
      P.job && TN_HAND[evCh()]
        ? TN_HAND[evCh()]
        : [
            [9, 1],
            [9, 1],
            [8, 1],
            [9, 1],
            [10, 1],
          ]
    )[i],
    bob = P.mv && i !== 2 ? Math.abs(Math.sin(performance.now() / 90)) * 2 : 0;
  return [h[0] * f, h[1] - bob, h[0] < 0 ? -f : f, i > 2, i];
}
function tnFist(x, y) {
  var c = TN_FIST[P.job] || "#f2cbaa";
  x = Math.round(x);
  y = Math.round(y);
  g.fillStyle = "#1b141c";
  g.fillRect(x - 2, y - 1, 4, 3);
  g.fillRect(x - 1, y - 2, 2, 5);
  g.fillStyle = c;
  g.fillRect(x - 1, y - 1, 2, 3);
}
