"use strict";
/* 시작: 모든 파일이 로드된 뒤 몬스터를 배치하고 게임 루프를 돌립니다 */
for (var i = 0; i < 12; i++) spawn("slime");
for (i = 0; i < 12; i++) spawn("bslime");
for (i = 0; i < 12; i++) spawn("rslime");
for (i = 0; i < 15; i++) spawn("goblin");
for (i = 0; i < 14; i++) spawn("gknife");
for (i = 0; i < 12; i++) spawn("orc");
for (i = 0; i < 14; i++) spawn("skel");
for (i = 0; i < 12; i++) spawn("archer");
for (i = 0; i < 10; i++) spawn("sgiant");
for (i = 0; i < 7; i++) spawn("golem1");
for (i = 0; i < 6; i++) spawn("golem2");
spawn("boss");
spawn("sking");
spawn("lich");
spawn("gbk");
spawn("ldr");

requestAnimationFrame(loop);
