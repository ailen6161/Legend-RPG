"use strict";
/* 시작: 모든 파일이 로드된 뒤 몬스터를 배치하고 게임 루프를 돌립니다 */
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
