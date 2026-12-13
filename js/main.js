"use strict";
/* 시작: 모든 파일이 로드된 뒤 몬스터를 배치하고 게임 루프를 돌립니다 */
for (var i = 0; i < 8; i++) spawn("slime");
for (i = 0; i < 10; i++) spawn("goblin");
for (i = 0; i < 6; i++) spawn("skel");
for (i = 0; i < 4; i++) spawn("archer");
for (i = 0; i < 5; i++) spawn("golem1");
for (i = 0; i < 4; i++) spawn("golem2");
spawn("boss");
spawn("sking");
spawn("lich");
spawn("gbk");
spawn("ldr");

requestAnimationFrame(loop);
