"use strict";
/* ===== 광장 새 건물 (유저 그림 2026.12.27 "결투장, 상점 등등 건물 다 다시 지으려 하는데") =====
   건물 자리 · 막는 네모 = core.js HB · HSOL, 말 거는 자리 = SMX · INNX · … · TRX. 그림 = tools/cut-town.py → img/tw_*.png
   여기: 소품(TOWN_OBJ) · 분수 3장면 · 결투장 문 안쪽 차원문 · 빠칭코 가게 안 기계 · 밤 불빛.
   북쪽 다리 건너 왼쪽 골목에 펫 조련사의 집과 빠칭코 가게 (광장 안에는 열한 채가 다 안 들어감) */
var HB_NL = [
  "hb_food",
  "tw_arena",
  "tw_travel",
  "tw_tower",
  "tw_pet",
  "tw_tent",
]; /* 이름을 따로 안 쓰는 집 */
/* [x, y(발끝), 이름, 막는 반지름]. 벽 옆 · 가장자리에만 둬서 길을 안 막음 */
// prettier-ignore
var TOWN_OBJ = [
  [612, 1846, "stall1", 24], [1190, 1846, "stall2", 24],
  [690, 2018, "bench", 12], [1118, 2016, "benchs", 14],
  [838, 1856, "pot", 8], [966, 1862, "pot", 8], [836, 2338, "pot", 8], [964, 2338, "pot", 8],
  [496, 2318, "flag", 4], [724, 2318, "flag", 4],
  [1304, 2352, "barrel", 14], [1040, 2500, "crate", 14], [622, 2478, "barrel", 12],
  [838, 1690, "bush", 0], [962, 1690, "bush", 0],
  [664, 1486, "cart", 0], [866, 1462, "bush", 0],
];
(function () {
  TOWN_OBJ.forEach(function (o) {
    var k = "tw_" + o[2];
    if (!(k in IMG)) IMG[k] = lzIm("img/" + k + ".png");
    trees.push([o[0], o[1], k, o[3], 0]);
  });
  IMG.tw_ft = lzIm("img/tw_ft.png");
  /* [가운데에서 옆, 발끝에서 위, 반지름, 색, 세기] */
  Object.assign(SUN_LT, {
    hb_shop: [[0, 44, 165, "w"]],
    hb_tav: [[0, 50, 175, "w"]],
    hb_pot: [[0, 45, 160, "w"]],
    hb_arm: [[0, 45, 165, "w"]],
    hb_food: [[-10, 42, 175, "w"]],
    smithy: [[7, 34, 165, "w"]],
    tw_travel: [[20, 45, 145, "w"]],
    tw_tower: [[10, 45, 125, "w"]],
    tw_pet: [[0, 60, 150, "w"]],
    tw_tent: [[0, 70, 150, "v", 0.8]],
    tw_arena: [
      [-90, 112, 75, "w"],
      [-32, 130, 80, "w"],
      [54, 130, 80, "w"],
      [100, 112, 75, "w"],
      [0, 26, 85, "r", 0.8],
    ],
  });
})();

/* ----- 분수: 물만 움직이는 3장면 ----- */
drawFountain = function () {
  var im = imgOn(IMG.tw_ft);
  if (!im.complete || !im.naturalWidth) return;
  var w = im.width / 3,
    f = Math.floor(performance.now() / 190) % 4;
  g.drawImage(
    im,
    (f === 3 ? 1 : f) * w,
    0,
    w,
    im.height,
    Math.round(fountain.x - w / 2),
    Math.round(fountain.y + 46 - im.height),
    w,
    im.height,
  );
};

/* ----- 결투장 가운데 문 안쪽의 붉은 차원문 · 빠칭코 가게 안의 기계 ----- */
var TW_DOOR = { x: 0, w: 38, h: 58, r: 19 }; /* 문 안쪽: 가운데에서 옆 · 너비 · 높이 · 위쪽 둥근 반지름 */
function twArena(t) {
  var im = IMG.portal_r,
    x = Math.round(t[0]) + TW_DOOR.x,
    y = Math.round(t[1]) - 4,
    T = performance.now();
  if (!im || !im.complete || !im.width) return;
  g.save();
  g.beginPath();
  g.arc(x, y - TW_DOOR.h + TW_DOOR.r, TW_DOOR.r, Math.PI, 0);
  g.lineTo(x + TW_DOOR.w / 2, y);
  g.lineTo(x - TW_DOOR.w / 2, y);
  g.closePath();
  g.clip();
  g.translate(x, y - 27);
  g.rotate(T / 1300);
  g.drawImage(im, -im.width / 2, -im.height / 2);
  g.restore();
}
var twDT0 = dT;
dT = function (t) {
  twDT0(t);
  if (t[2] === "tw_arena" && Math.abs(t[0] - CCX) < 560 && Math.abs(t[1] - CCY) < 380) twArena(t);
  else if (t[2] === "tw_tent") pcMachine();
};
