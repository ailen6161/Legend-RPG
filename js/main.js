"use strict";
/* 시작: 모든 파일이 로드된 뒤 몬스터를 배치하고 게임 루프를 돌립니다 */
/* 사냥터 몬스터 경험치: 그 몬스터 레벨에서 xpKills(레벨)마리 잡으면 1레벨 (유저 2026.12.17 "처음엔 4마리에 1렙, 나중엔 좀 느려도 5마리에 1렙").
   Lv.1 4마리 → Lv.61 약 4.3 → Lv.121 약 4.5 → Lv.241 약 4.8 → Lv.341 5마리.
   경험치 배율 XP_GAIN을 곱한 뒤 값이 되게 나눠 둠. 보스·보스 졸개(nor)는 그대로. 용암 몬스터까지 MT에 다 들어온 뒤라 여기서 */
function xpKills(lv) {
  return 4 + Math.pow(Math.min(1, Math.max(0, (lv - 1) / 340)), 0.7);
}
Object.keys(MT).forEach(function (k) {
  var t = MT[k];
  if (!t.boss && !t.nor && t.lv)
    t.xp = Math.max(
      1,
      Math.ceil(xpNeed(t.lv) / (xpKills(t.lv) * XP_GAIN)),
    ); /* 올림: 반올림하면 한 마리 더 필요할 때가 있음 */
});
for (var i = 0; i < 17; i++) spawn("slime");
for (i = 0; i < 17; i++) spawn("bslime");
for (i = 0; i < 17; i++) spawn("rslime");
for (i = 0; i < 21; i++) spawn("goblin");
for (i = 0; i < 20; i++) spawn("gknife");
for (i = 0; i < 17; i++) spawn("orc");
for (i = 0; i < 20; i++) spawn("skel");
for (i = 0; i < 17; i++) spawn("archer");
for (i = 0; i < 14; i++) spawn("sgiant");
for (i = 0; i < 10; i++) spawn("golem1");
for (i = 0; i < 9; i++) spawn("golem2");
for (i = 0; i < 9; i++) spawn("golem3");
/* 용암 사냥터 5곳 (lava-mobs.js) */
for (i = 0; i < 12; i++) spawn("lslime");
for (i = 0; i < 12; i++) spawn("lhound");
for (i = 0; i < 11; i++) spawn("lbeast");
for (i = 0; i < 10; i++) spawn("lgolem");
for (i = 0; i < 10; i++) spawn("lgarg");
for (i = 0; i < 10; i++) spawn("lreaper");
spawn("boss");
spawn("sking");
spawn("lich");
spawn("gbk");
spawn("ldr");

requestAnimationFrame(loop);
