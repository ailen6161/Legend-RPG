"use strict";
/* ===== 용암 지대 (첫 번째 차원, 예전 이름 세 번째 차원) — 최종장 스테이지 모듈(assets-src/final-stage-module.txt)을 게임에 붙인 것 =====
   원본은 독립 좌표 0,0~1056,1760. 여기서는 월드 (LZX, LZY)에 그대로 옮겨 놓는다.
   - 성화 제단(F)으로 불을 붙이면 북쪽 문이 열리고, 원형 둥지에 용암 드래곤(보스 ldr)이 있다.
   - 드래곤 체력은 몹(mobs의 ldr)이 기준. 움직임·패턴은 아래 lzD 상태가 하고, 매 프레임 서로 맞춘다. */
var LZX = 2000,
  LZY = 2200;
// prettier-ignore
var LZ={"id":"final","w":1056,"h":1760,"bg":"img/lava_bg.webp","walkRects":[{"x":480,"y":780,"w":96,"h":280},{"x":480,"y":1540,"w":96,"h":220}],"walkCircles":[{"x":528,"y":440,"r":392},{"x":528,"y":1300,"r":288}],"blockRects":[{"x":462,"y":1721,"w":16,"h":14},{"x":584,"y":1721,"w":16,"h":14},{"x":432,"y":1308,"w":192,"h":50}],"blockCircles":[{"x":278,"y":270,"r":54},{"x":778,"y":270,"r":54},{"x":218,"y":520,"r":46},{"x":838,"y":520,"r":46},{"x":564,"y":97,"r":16},{"x":377,"y":130,"r":16},{"x":740,"y":168,"r":16},{"x":235,"y":257,"r":16},{"x":852,"y":322,"r":16},{"x":183,"y":440,"r":16},{"x":852,"y":558,"r":16},{"x":235,"y":623,"r":16},{"x":740,"y":712,"r":16},{"x":377,"y":750,"r":16},{"x":410,"y":1104,"r":20},{"x":646,"y":1104,"r":20},{"x":763,"y":1308,"r":20},{"x":293,"y":1308,"r":20},{"x":646,"y":1512,"r":20},{"x":411,"y":1512,"r":20}],"dragonRoom":{"x":528,"y":440,"r":392,"spawn":{"x":528,"y":320},"entry":{"x":528,"y":830}},"gate":{"x":480,"y":836,"w":96,"h":44,"open":false,"requiresFlame":true},"flameSlot":{"x":528,"y":1300,"r":46},"entry":{"x":480,"y":1746,"w":96,"h":14},"playerStart":{"x":528,"y":1700},"dragon":{"img":"img/lava_dragon.webp","scale":1.2,"anim":{"idle":[0,1,2,3,4],"walk":[5,6,7,8,9],"stomp":[15,16,17,18,19],"tail":[20,21,22,23,24],"death":[25,26,27,28,29],"roar":[10,11],"breath":[12],"blast":[14]},"frames":[[0.0,20,307.2,191,153.6,186],[307.2,20,307.2,191,153.6,186],[614.4,20,307.2,191,153.6,186],[921.6,20,307.2,191,153.6,186],[1228.8,20,307.2,191,153.6,186],[0.0,235,307.2,148,153.6,142],[307.2,235,307.2,148,153.6,142],[614.4,235,307.2,148,153.6,142],[921.6,235,307.2,148,153.6,142],[1228.8,235,307.2,148,153.6,142],[0.0,394,307.2,159,153.6,154],[307.2,394,307.2,159,153.6,154],[614.4,394,307.2,159,153.6,154],[921.6,394,307.2,159,153.6,154],[1228.8,394,307.2,159,153.6,154],[0.0,553,307.2,175,153.6,170],[307.2,553,307.2,175,153.6,170],[614.4,553,307.2,175,153.6,170],[921.6,553,307.2,175,153.6,170],[1228.8,553,307.2,175,153.6,170],[0.0,733,307.2,157,153.6,151],[307.2,733,307.2,157,153.6,151],[614.4,733,307.2,157,153.6,151],[921.6,733,307.2,157,153.6,151],[1228.8,733,307.2,157,153.6,151],[0.0,890,307.2,134,153.6,119],[307.2,890,307.2,134,153.6,119],[614.4,890,307.2,134,153.6,119],[921.6,890,307.2,134,153.6,119],[1228.8,890,307.2,134,153.6,119]],"fx":{"fire":[866,400,400,140],"blast":[1285,395,239,154]},"mouth":[116,-108],"head":[176,40,108,88]},"flame":{"x":528,"y":1300,"footY":1360,"w":227,"h":211,"ax":113.5,"ay":204,"interactR":130,"lit":false,"gateLinked":true,"litImg":"img/lava_flame_lit.webp","ruinImg":"img/lava_flame_ruin.webp"}};
(function () {
  /* 스테이지 좌표 → 월드 좌표 */
  function o(q) {
    if (q.x !== undefined) q.x += LZX;
    if (q.y !== undefined) q.y += LZY;
    if (q.footY !== undefined) q.footY += LZY;
  }
  ["walkRects", "walkCircles", "blockRects", "blockCircles"].forEach(function (k) {
    LZ[k].forEach(o);
  });
  [
    LZ.dragonRoom,
    LZ.dragonRoom.spawn,
    LZ.dragonRoom.entry,
    LZ.gate,
    LZ.flameSlot,
    LZ.entry,
    LZ.playerStart,
    LZ.flame,
  ].forEach(o);
  ZONES.push({ id: "l", x: LZX, y: LZY, w: LZ.w, h: LZ.h, i: 0, walk: LZ.walkRects, disc: LZ.walkCircles });
  var R = LZ.dragonRoom;
  SZ.ld = { x: R.x - R.r, y: R.y - R.r, w: R.r * 2, h: R.r * 2 };
  /* Lv.400 밸런스 (유저 요청 "드래곤 400렙 맞춰서"): Lv.370~400 · 가고일 장비 +5(체력 약 4600 · 방어 약 124) 기준 밟기 약 10% · 잠복 기습 약 12%,
     골렘 장비(체력 3500 · 방어 80)면 20~25%. 체력은 5인 파티 약 3분. 예전 Lv.60 · 체력 60000 · 피해 150 · 골드 12000. 경험치는 party-loot.js가 레벨로 계산 */
  MT.ldr = {
    name: "용암 드래곤 · 불꽃의 군주",
    lv: 400,
    hp: 630000, // 2026.12.17 유저가 직접 정함 (보스 체력 정리: 15만·27만·39만·51만·63만) ← 1180000 ← 450000 → 300000 → 1180000 (유저 "드래곤 체력도 맞춰", Lv.400 사신 장비 +0 5인 DPS 합 3291 × 0.6 × 600초)
    xp: 48000,
    g: 100000, // 60000 → 100000 (2026.12.17 유저)
    dmg: 6750, // 4500 → 6750 (유저 "드래곤 공격력 좀 올려줘", 1.5배)
    sp: 75,
    ad: 9999,
    th: 200,
    r: 60,
    z: "ld",
    boss: 1,
  };
  BHB.ldr = [94, 80, 74];
  PORTALS.push({ x: LZX + 528, y: LZY + 1745, l: "마을 광장으로", t: "귀환", to: [900, 1090, "마을 광장"] });
})();
/* 용암 지대에 들어올 때 함께 받음 (preload.js) */
var LZI = {
  bg: lzIm(LZ.bg),
  dr: lzIm(LZ.dragon.img),
  lit: lzIm(LZ.flame.litImg),
  ruin: lzIm(LZ.flame.ruinImg),
};

/* 패턴별 피해 배율 (몹 피해 150 기준. 원본: 밟기 180 · 꼬리 150 · 폭발 170 · 브레스 45/0.2초 · 잠복 220) */
var LZ_MUL = { stomp: 1.2, tail: 1.0, blast: 1.13, breath: 0.3, burrow: 1.47 };
var LZ_CFG = {
  speed: 75,
  cd: [1.5, 2.3],
  enrageAt: 0.5,
  stompR: 250,
  tailR: 200,
  blastR: 85,
  burrowR: 160,
  fireLen: 400,
  fireHalf: 44,
  roomLimit: 300,
};
var LZ_SC = LZ.dragon.scale,
  lzD = null,
  lzEm = [],
  lzIg = -1,
  lzT = 0;

function lzIn() {
  return zoneOf(P.x, P.y).id === "l";
}
function lzInRoom(x, y) {
  var Q = LZ.dragonRoom;
  return Math.hypot(x - Q.x, y - Q.y) <= Q.r;
}
/* blocked()에서 부름: 닫힌 문, 기둥·용암 웅덩이·바위 */
function lzBlocked(x, y, r) {
  if (x < LZX || y < LZY || x > LZX + LZ.w || y > LZY + LZ.h) return false;
  var Q, i;
  if (!LZ.gate.open) {
    Q = LZ.gate;
    if (x > Q.x - r && x < Q.x + Q.w + r && y > Q.y - r && y < Q.y + Q.h + r) return true;
  }
  var rs = r * 0.55;
  for (i = 0; i < LZ.blockRects.length; i++) {
    Q = LZ.blockRects[i];
    if (x > Q.x - rs && x < Q.x + Q.w + rs && y > Q.y - rs && y < Q.y + Q.h + rs) return true;
  }
  for (i = 0; i < LZ.blockCircles.length; i++) {
    Q = LZ.blockCircles[i];
    if (Math.hypot(x - Q.x, y - Q.y) < Q.r + rs) return true;
  }
  return false;
}
function drawLZGround(z, cx, cy, vw, vh) {
  var im = imgOn(LZI.bg);
  if (!im.complete || !im.naturalWidth) return;
  var x0 = Math.max(z.x, Math.floor(cx)),
    y0 = Math.max(z.y, Math.floor(cy)),
    x1 = Math.min(z.x + z.w, Math.ceil(cx + vw)),
    y1 = Math.min(z.y + z.h, Math.ceil(cy + vh));
  if (x1 > x0 && y1 > y0) g.drawImage(im, x0 - z.x, y0 - z.y, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
}

/* ----- 성화 제단 ----- */
function lzNearFlame() {
  var F = LZ.flame;
  return !F.lit && !P.dead && Math.hypot(P.x - F.x, P.y - (F.footY - 20)) < F.interactR;
}
function lzLight() {
  var F = LZ.flame;
  if (F.lit) return false;
  F.lit = true;
  lzIg = 0;
  LZ.gate.open = true;
  fx.push({ x: F.x, y: F.footY - F.ay - 10, t: 2.2, s: "성화가 타오른다! 북쪽 문이 열렸다", c: "#ffb060" });
  shk = Math.max(shk, 6);
  return true;
}
/* 성화를 밝히려면 네 지역 보스의 전리품을 하나씩 가지고 있어야 한다.
   2026.12.19 유저 "드래곤 보스 들어갈 때 필요한 재료 한 번 쓰면 사라지게 소모품 형식으로" → 밝힐 때 하나씩 써서 없어짐 (lzKey).
   개인마다 따로: 다른 사람이 밝혀도 내 문은 안 열린다 (성화·문 상태는 각자 화면에만 있음) */
var LZ_KEYS = ["king_crown", "gb_helm", "lich_skull", "boss_crystal"];
LZ_KEYS.forEach(function (k) {
  if (ITEMS[k]) ITEMS[k].d += " 용암 지대 성화 제단을 밝히는 열쇠예요 (밝힐 때 하나씩 써서 없어져요).";
});
function lzMissing() {
  return LZ_KEYS.filter(function (k) {
    return !(lockFree(k) > 0); /* 잠근 것은 안 씀 */
  });
}
var lzNoT = 0;
function lzKey() {
  if (!lzNearFlame()) return false;
  var miss = lzMissing();
  if (miss.length) {
    lzNoT = 3;
    var lkd = miss.some(function (k) {
      return P.inv[k] > 0;
    });
    fx.push({
      x: P.x,
      y: P.y - 40,
      t: 2,
      s: "보스 전리품이 " + miss.length + "개 모자라요" + (lkd ? " (잠근 것은 안 써요)" : ""),
      c: "#ff9a7a",
    });
    return true;
  }
  if (lzLight()) {
    /* 소모품: 네 전리품을 하나씩 씀 */
    LZ_KEYS.forEach(lockUse);
    fx.push({ x: P.x, y: P.y - 58, t: 2.2, s: "보스 전리품 4개를 바쳤다", c: "#ffd38a" });
    if (typeof renderInv === "function") renderInv();
    if (typeof saveNow === "function") saveNow(true);
  }
  return true;
}

/* ----- 용암 드래곤 ----- */
function ldOf() {
  for (var i = 0; i < mobs.length; i++) if (mobs[i].type === "ldr" && !mobs[i].dead) return mobs[i];
  return null;
}
function ldInit(m) {
  var s = LZ.dragonRoom.spawn;
  m.x = s.x;
  m.y = s.y;
  lzD = {
    x: s.x,
    y: s.y,
    hp: m.hp,
    max: m.max,
    face: 1,
    atk: null,
    cd: 2.5,
    anim: 0,
    flash: 0,
    dead: false,
    dt: 0,
    en: false,
    moving: false,
    blasts: [],
    ring: null,
    last: "",
    pref: 170,
    back: 0,
    want: null,
    pools: [],
    eggT: 12,
    bt: 0,
  };
}
function ldDie(m) {
  var d = lzD;
  if (!d) return;
  d.dead = true;
  d.dt = 0;
  d.atk = null;
  d.ring = null;
  d.blasts = [];
  d.pools = [];
  mobs.forEach(function (q) {
    if (LDM[q.type]) q.dead = true;
  });
  fx.push({ x: m.x, y: m.y - 140, t: 2.8, s: "용암 드래곤 처치!", c: "#ffb060" });
  shk = 14;
}
function lzMouth() {
  var d = lzD;
  return [d.x + d.face * LZ.dragon.mouth[0] * LZ_SC, d.y + LZ.dragon.mouth[1] * LZ_SC];
}
function lzClamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
function lzAim() {
  var m = lzMouth();
  return lzClamp(Math.atan2(P.y - m[1], (P.x - m[0]) * lzD.face), -1.2, 1.2);
}
function lzInFire(ang, px, py) {
  if (px === undefined) {
    px = P.x;
    py = P.y;
  }
  var m = lzMouth(),
    d = lzD,
    dx = d.face * Math.cos(ang),
    dy = Math.sin(ang),
    rx = px - m[0],
    ry = py - m[1],
    al = rx * dx + ry * dy,
    pp = -rx * dy + ry * dx;
  return al > 20 && al < LZ_CFG.fireLen * LZ_SC + P.r && Math.abs(pp) < LZ_CFG.fireHalf * LZ_SC + P.r * 0.5;
}
/* 드래곤 AI의 즉발 공격: 방 안 모든 플레이어 검사 (net.js bHitAll) */
function lzHitAll(k, test, once, stun) {
  var m = ldOf();
  bHitAll(
    test,
    Math.round((m ? m.dmg : MT.ldr.dmg * MOB_DMG_MUL) * LZ_MUL[k]),
    0,
    null,
    once || null,
    lzV2() ? LZ_BN[k] || 0 : 0,
    stun || 0,
  );
  if (k === "stomp" || k === "burrow") shk = Math.max(shk, 8);
}
function lzHit(k, bn) {
  if (P.dead) return;
  var m = ldOf(),
    h0 = P.hp;
  hurt(Math.round((m ? m.dmg : MT.ldr.dmg * MOB_DMG_MUL) * LZ_MUL[k]));
  if (bn && P.hp < h0 && !P.dead) applyBurn(bn);
  if (k === "stomp" || k === "burrow") shk = Math.max(shk, 8);
}
function lzStart(k) {
  var d = lzD,
    v2 = lzV2(),
    w = (d.en ? 0.8 : 1) * (v2 ? 0.72 : 1),
    A = { k: k, t: 0, hit: false, v2: v2 ? 1 : 0 };
  d.face = P.x >= d.x ? 1 : -1;
  if (k === "stomp") A.wu = (v2 ? 1.0 : 1.4) * (d.en ? 0.9 : 1);
  else if (k === "tail") A.wu = 0.7 * w;
  else if (k === "bite") A.wu = d.en ? 0.38 : 0.45;
  else if (k === "egg") A.wu = 0.9;
  else if (k === "fly") {
    /* 비행 돌진: 날아올라 둥지를 가로질러 3번 돌진 (맞으면 기절) */
    A.wu = 0;
    A.ph = 0;
    A.pt = 0;
    A.pass = 0;
    A.n = 3;
  } else if (k === "meteor") {
    A.wu = 0.7;
    A.n = d.en ? 16 : 11;
    A.sp = 0;
    A.nextT = A.wu;
  } else if (k === "breath") {
    A.wu = 0.95 * w;
    A.dur = d.en ? 1.9 : 1.4;
    A.tick = 0;
    A.ang = lzAim();
    if (v2) {
      /* 휩쓰는 브레스: 겨눈 곳을 가로질러 쓸고 지나감 */
      A.sw = (Math.random() < 0.5 ? 1 : -1) * (d.en ? 0.75 : 0.55);
      A.ang = lzClamp(A.ang - (A.sw * A.dur) / 2, -1.2, 1.2);
    }
  } else if (k === "burrow") {
    A.ph = 0;
    A.pt = 0;
    A.r = 0;
    A.rounds = d.en ? 2 : 1;
    A.track = 1.1;
    A.lock = 1.1;
    A.mx = d.x;
    A.my = d.y;
    A.wu = 0;
  } else {
    A.wu = 0.8 * w;
    A.n = v2 ? (d.en ? 8 : 6) : d.en ? 6 : 4;
    A.sp = 0;
    A.nextT = A.wu;
  }
  d.atk = A;
  d.last = k;
}
function lzEnd() {
  var d = lzD,
    k = d.atk ? d.atk.k : "",
    v2 = d.atk && d.atk.v2;
  d.atk = null;
  d.ring = null;
  if (k === "bite" || k === "egg") return; /* 평타·알 낳기는 패턴 쿨타임을 건드리지 않음 */
  var C = v2 ? LZ_CFG.cd2 : LZ_CFG.cd;
  d.cd = rnd(C[0], C[1]) * (d.en ? 0.7 : 1);
  d.pref = [150, 260, 340][(Math.random() * 3) | 0];
}
function lzChoose() {
  var d = lzD,
    dist = Math.hypot(P.x - d.x, P.y - d.y),
    r = Math.random(),
    k,
    forced = d.want,
    sure = d.sure; /* 개발자 창 버튼: 붙어 있어도 브레스를 화염 폭발로 바꾸지 않음 */
  d.want = null;
  d.sure = 0;
  if (dist < 250)
    k = r < 0.28 ? "stomp" : r < 0.48 ? "tail" : r < 0.63 ? "breath" : r < 0.78 ? "blast" : "burrow";
  else k = r < 0.35 ? "breath" : r < 0.65 ? "blast" : "burrow";
  if (k === d.last && Math.random() < 0.7)
    k = k === "stomp" ? "tail" : k === "tail" ? "stomp" : k === "breath" ? "blast" : "breath";
  if (lzV2() && d.last !== "meteor" && Math.random() < (d.en ? 0.24 : 0.14)) k = "meteor";
  if (lzV2() && d.last !== "fly" && Math.random() < (d.en ? 0.2 : 0.13)) k = "fly";
  d.face = P.x >= d.x ? 1 : -1;
  if (forced) k = forced;
  if (k === "breath" && !sure) {
    var mm = lzMouth();
    if (Math.abs(Math.atan2(P.y - mm[1], (P.x - mm[0]) * d.face)) > 1.0) {
      if (!forced) {
        d.back = 1.1;
        d.want = "breath";
        d.cd = 0.05;
        return;
      }
      k = "blast";
    }
  }
  lzStart(k);
}
function lzStep(dt) {
  var d = lzD,
    A = d.atk,
    t = (A.t += dt),
    k = A.k;
  if (k === "stomp") {
    if (!A.hit && t >= A.wu) {
      A.hit = true;
      d.ring = { t: 0 };
      d.rn = (d.rn || 0) + 1;
      lzHitAll("stomp", function (x, y) { return Math.hypot(x - d.x, y - d.y) < LZ_CFG.stompR + P.r * 0.5; }); // prettier-ignore
    }
    if (
      A.v2 &&
      t >= A.wu + 0.55 &&
      Math.hypot(P.x - d.x, P.y - d.y) < LZ_CFG.tailR + 40 &&
      Math.random() < 0.55
    ) {
      lzEnd(); /* 밟기 → 바로 꼬리 휘두르기 */
      d.want = "tail";
      d.cd = 0;
    } else if (t >= A.wu + 1) lzEnd();
  } else if (k === "bite") {
    if (!A.hit && t >= A.wu) {
      A.hit = true;
      lzHitAll("bite", function (x, y) {
        var ex = x - d.x,
          ey = y - d.y,
          el = Math.hypot(ex, ey);
        return el < LZ_CFG.biteR + P.r * 0.5 && Math.abs(Math.atan2(ey, ex * d.face)) < LZ_CFG.biteA;
      });
    }
    if (t >= A.wu + 0.35) lzEnd();
  } else if (k === "fly") {
    A.pt += dt;
    if (A.ph === 0) {
      if (A.pt >= LZ_CFG.flyUp) {
        A.ph = 1;
        A.pt = 0;
        lzFlyLine(A);
      }
    } else if (A.ph === 1) {
      if (A.pt >= A.tele) {
        A.ph = 2;
        A.pt = 0;
        A.once = {};
      }
    } else if (A.ph === 2) {
      var fp = Math.min(1, A.pt / LZ_CFG.flyT),
        ox = d.x,
        oy = d.y;
      d.x = A.sx + (A.ex - A.sx) * fp;
      d.y = A.sy + (A.ey - A.sy) * fp;
      lzHitAll(
        "fly",
        function (x, y) {
          return lzSegD(x, y, ox, oy, d.x, d.y) < LZ_CFG.flyW + P.r * 0.5;
        },
        A.once,
        LZ_CFG.flyStun,
      );
      if (fp >= 1) {
        A.pass++;
        A.ph = A.pass < A.n ? 4 : 3;
        A.pt = 0;
        shk = Math.max(shk, 6);
      }
    } else if (A.ph === 5) {
      /* 시작 끝으로 날아가기 */
      var rp = Math.min(1, A.pt / (A.rt || 0.3));
      d.x = A.rx0 + (A.sx - A.rx0) * rp;
      d.y = A.ry0 + (A.sy - A.ry0) * rp;
      if (rp >= 1) {
        A.ph = 1;
        A.pt = 0;
        d.face = A.ex >= A.sx ? 1 : -1;
      }
    } else if (A.ph === 4) {
      if (A.pt >= 0.25) {
        A.ph = 1;
        A.pt = 0;
        lzFlyLine(A);
      }
    } else if (A.pt >= LZ_CFG.flyUp) {
      d.ring = { t: 0, R: 150 };
      d.rn = (d.rn || 0) + 1;
      lzEnd();
    }
  } else if (k === "egg") {
    if (!A.hit && t >= A.wu) {
      A.hit = true;
      d.ring = { t: 0, R: 120 };
      d.rn = (d.rn || 0) + 1;
      ldLayEggs(d.en ? 2 : 1);
    }
    if (t >= A.wu + 0.6) lzEnd();
  } else if (k === "meteor") {
    var L = lzRoomPlayers();
    while (A.sp < A.n && t >= A.nextT) {
      A.sp++;
      A.nextT += 0.13;
      var pt = A.sp % 3 === 0 && L.length ? L[(Math.random() * L.length) | 0] : lzRoomPt(0);
      lzBlastAt(pt.x + rnd(-20, 20), pt.y + rnd(-20, 20), 1.1);
    }
    if (A.sp >= A.n && t > A.nextT + 0.5) lzEnd();
  } else if (k === "tail") {
    if (!A.hit && t >= A.wu + 0.15) {
      A.hit = true;
      lzHitAll("tail", function (x, y) {
        var ex = x - d.x,
          el = Math.hypot(ex, y - d.y);
        return el < LZ_CFG.tailR + P.r * 0.5 && (ex * d.face) / (el || 1) > -0.25;
      });
    }
    if (t >= A.wu + 0.9) lzEnd();
  } else if (k === "breath") {
    if (t < A.wu - 0.35 && !A.sw) A.ang += lzClamp(lzAim() - A.ang, -2 * dt, 2 * dt);
    if (A.sw && t >= A.wu && t < A.wu + A.dur) A.ang = lzClamp(A.ang + A.sw * dt, -1.2, 1.2);
    if (t >= A.wu && t < A.wu + A.dur) {
      A.tick -= dt;
      if (A.tick <= 0) {
        A.tick = 0.2;
        lzHitAll("breath", function (x, y) { return lzInFire(A.ang, x, y); }); // prettier-ignore
      }
    }
    if (t >= A.wu + A.dur + 0.6) lzEnd();
  } else if (k === "burrow") {
    A.pt += dt;
    var Q = LZ.dragonRoom;
    if (A.ph === 0) {
      if (A.pt >= 0.6) {
        A.ph = 1;
        A.pt = 0;
        A.mx = d.x;
        A.my = d.y;
      }
    } else if (A.ph === 1) {
      var ddx = P.x - A.mx,
        ddy = P.y - A.my,
        dl = Math.hypot(ddx, ddy) || 1,
        sp = 95 * dt * (d.en ? 1.25 : 1);
      if (dl > sp) {
        A.mx += (ddx / dl) * sp;
        A.my += (ddy / dl) * sp;
      }
      var cx = A.mx - Q.x,
        cy = A.my - Q.y,
        cl = Math.hypot(cx, cy);
      if (cl > 340) {
        A.mx = Q.x + (cx / cl) * 340;
        A.my = Q.y + (cy / cl) * 340;
      }
      if (A.pt >= A.track) {
        A.ph = 2;
        A.pt = 0;
      }
    } else if (A.ph === 2) {
      if (A.pt >= A.lock) {
        A.ph = 3;
        A.pt = 0;
        d.x = A.mx;
        d.y = A.my;
        d.face = P.x >= d.x ? 1 : -1;
        d.ring = { t: 0, R: LZ_CFG.burrowR + 30 };
        d.rn = (d.rn || 0) + 1;
        lzHitAll("burrow", function (x, y) { return Math.hypot(x - A.mx, y - A.my) < LZ_CFG.burrowR + P.r * 0.5; }); // prettier-ignore
      }
    } else if (A.ph === 3) {
      if (A.pt >= 0.55) {
        A.ph = 4;
        A.pt = 0;
      }
    } else if (A.pt >= 0.45) {
      if (++A.r < A.rounds) {
        A.ph = 0;
        A.pt = 0;
      } else lzEnd();
    }
  } else {
    while (A.sp < A.n && t >= A.nextT) {
      A.sp++;
      A.nextT += A.v2 ? 0.34 : 0.45;
      var L2 = A.v2 ? lzRoomPlayers() : [],
        tp = A.v2 && L2.length > 1 && A.sp % 2 === 0 ? L2[(Math.random() * L2.length) | 0] : P;
      lzBlastAt(tp.x + rnd(-30, 30), tp.y + rnd(-30, 30), A.v2 ? 0.8 : 1);
    }
    if (A.sp >= A.n && t > A.nextT + 0.35) lzEnd();
  }
}
function lzFrame() {
  var d = lzD,
    A = d.atk,
    t = A ? A.t : 0;
  if (d.dead) return 25 + Math.min(4, (d.dt / 0.14) | 0);
  if (!A) return d.moving ? 5 + (((d.anim * 8) | 0) % 5) : ((d.anim * 7) | 0) % 5;
  if (A.k === "stomp") return t < A.wu ? 15 : t < A.wu + 0.5 ? 16 + Math.min(3, ((t - A.wu) / 0.125) | 0) : 0;
  if (A.k === "tail") return t < A.wu ? 9 : t < A.wu + 0.5 ? 20 + Math.min(4, ((t - A.wu) / 0.1) | 0) : 0;
  if (A.k === "breath") return t < A.wu + A.dur ? 10 : 11;
  if (A.k === "bite") return t < A.wu ? 10 : 11;
  if (A.k === "fly")
    return A.ph === 0
      ? 15
      : A.ph === 3
        ? 16 + Math.min(3, (A.pt / 0.14) | 0)
        : 15; /* 날개를 든 그림 하나로 (걷는 그림은 공중에서 발이 움직여 이상함) */
  if (A.k === "egg") return t < A.wu ? 15 : 16 + Math.min(3, ((t - A.wu) / 0.15) | 0);
  if (A.k === "meteor") return t < 1.2 ? 10 : 11;
  if (A.k === "burrow")
    return A.ph === 0
      ? 25 + Math.min(4, (A.pt / 0.12) | 0)
      : A.ph === 1 || A.ph === 2
        ? -1
        : A.ph === 3
          ? 29 - Math.min(4, (A.pt / 0.11) | 0)
          : 0;
  return t < A.wu ? 10 : 11;
}
/* update()에서 매 프레임 */
function lzTick(dt) {
  lzT += dt;
  if (lzNoT > 0) lzNoT -= dt;
  /* 성화 불씨 */
  var F = LZ.flame,
    i;
  if (lzIg >= 0) {
    lzIg += dt;
    if (lzIg > 1.2) lzIg = -1;
  }
  if (F.lit && Math.random() < dt * 14)
    lzEm.push({
      x: F.x + (Math.random() - 0.5) * F.w * 0.28,
      y: F.footY - F.ay + F.h * 0.38,
      vx: (Math.random() - 0.5) * 14,
      vy: -(30 + Math.random() * 30),
      t: 0,
    });
  for (i = lzEm.length - 1; i >= 0; i--) {
    var e = lzEm[i];
    e.t += dt;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    if (e.t > 1.3) lzEm.splice(i, 1);
  }
  var btn = $("lzbtn"),
    nf = lzNearFlame();
  if (btn && btn._on !== nf) {
    btn._on = nf;
    btn.style.display = nf ? "block" : "none";
  }
  /* 버튼 안에 전리품 4개 ✓/✗ (가진 개수가 바뀔 때만 다시 그림) */
  if (btn && nf) {
    var have = LZ_KEYS.map(function (k) {
        return lockFree(k) > 0 ? 1 : 0;
      }),
      key = have.join("") + (lzNoT > 0 ? Math.floor(lzT * 6) % 2 : "");
    if (btn._k !== key) {
      btn._k = key;
      var all = have.indexOf(0) < 0;
      btn.innerHTML =
        (all ? "성화 점화 (F)" : "네 보스의 전리품이 필요해요") +
        '<span class="lzk">' +
        LZ_KEYS.map(function (k, i) {
          var it = ITEMS[k];
          return (
            '<i class="' +
            (have[i] ? "ok" : lzNoT > 0 && key.slice(-1) === "1" ? "no blink" : "no") +
            '"><img src="' +
            SPR[it.i] +
            '" alt="">' +
            (have[i] ? "✓ " : "✗ ") +
            it.n +
            "</i>"
          );
        }).join("") +
        "</span>";
    }
  }
  var d = lzD;
  if (!d) return;
  var m = ldOf();
  if (m) {
    d.hp = m.hp;
    d.max = m.max;
    if (m.flash > 0.06) d.flash = 0.08;
  }
  d.anim += dt;
  if (d.flash > 0) d.flash -= dt;
  for (i = d.blasts.length - 1; i >= 0; i--) {
    var b = d.blasts[i];
    b.t += dt;
    if (!b.done && b.t >= b.fuse) {
      b.done = true;
      if (Math.hypot(P.x - b.x, P.y - b.y) < LZ_CFG.blastR + P.r * 0.5) lzHit("blast", b.bn);
      if (b.pool) (d.pools = d.pools || []).push({ x: b.x, y: b.y, t: 0 });
    }
    if (b.t > b.fuse + 0.55) d.blasts.splice(i, 1);
  }
  if (d.ring) {
    d.ring.t += dt;
    if (d.ring.t > 0.5) d.ring = null;
  }
  lzPoolTick(dt);
  if (mobs.some(function (q) { return q.dead && LDM[q.type]; })) mobs = mobs.filter(function (q) { return !(q.dead && LDM[q.type]); }); // prettier-ignore
  if (d.dead || !m) {
    d.dt += dt;
    return;
  }
  /* 방 안의 한 사람(보스 호스트)만 AI를 돌리고, 나머지는 받은 상태를 따라 그린다 */
  bossRun(m, dt, !P.dead && !P.safe && !(P.hid3 > 0) && lzInRoom(P.x, P.y), 0, 0, 0, lzAI);
  m.x = d.x;
  m.y = d.y;
  m.hide = !!(d.atk && d.atk.k === "burrow" && (d.atk.ph === 1 || d.atk.ph === 2));
}
function lzAI(m, dt, aggro) {
  var d = lzD;
  d.moving = false;
  d.en = d.hp < d.max * LZ_CFG.enrageAt;
  if (!aggro) {
    if (d.atk) lzEnd();
    d.eggT = 12;
    if (ldMinCount()) ldClearMin(); /* 아무도 없으면 알·새끼도 치움 */
    /* 아무도 없으면 천천히 제자리로, 체력도 회복 */
    var s = LZ.dragonRoom.spawn,
      hx = s.x - d.x,
      hy = s.y - d.y,
      hl = Math.hypot(hx, hy);
    if (hl > 4) {
      d.x += (hx / hl) * LZ_CFG.speed * dt;
      d.y += (hy / hl) * LZ_CFG.speed * dt;
      d.moving = true;
      d.face = hx >= 0 ? 1 : -1;
    }
    if (!lzIn()) bossIdleHeal(m, dt);
  } else if (d.atk) {
    if (lzV2()) d.eggT -= dt;
    lzStep(dt);
  } else {
    var R = LZ.dragonRoom,
      dx = P.x - d.x,
      dy = P.y - d.y,
      dist = Math.hypot(dx, dy) || 1,
      k = d.en ? 1.3 : 1;
    d.face = dx >= 0 ? 1 : -1;
    if (lzV2()) {
      d.eggT -= dt;
      d.bt -= dt;
      if (d.eggT <= 0) {
        d.eggT = d.en ? 18 : 25;
        if (ldMinCount() < LD_MAX) {
          lzStart("egg");
          return;
        }
      }
      /* 평타: 가까이 붙어 있으면 물기 (힐러가 맞으면서 근접으로 잡던 것 막기) */
      if (dist < LZ_CFG.biteR && d.bt <= 0 && !(d.back > 0) && !d.want) {
        d.bt = d.en ? 1.0 : 1.4;
        lzStart("bite");
        return;
      }
    }
    if (d.back > 0) {
      d.back -= dt;
      var bx = d.x - (dx / dist) * LZ_CFG.speed * 1.3 * k * dt,
        by = d.y - (dy / dist) * LZ_CFG.speed * 1.3 * k * dt;
      if (Math.hypot(bx - R.x, by - R.y) < LZ_CFG.roomLimit) {
        d.x = bx;
        d.y = by;
      }
      d.moving = true;
    } else {
      if (dist > d.pref) {
        var nx = d.x + (dx / dist) * LZ_CFG.speed * k * dt,
          ny = d.y + (dy / dist) * LZ_CFG.speed * k * dt;
        if (Math.hypot(nx - R.x, ny - R.y) < LZ_CFG.roomLimit) {
          d.x = nx;
          d.y = ny;
          d.moving = true;
        }
      }
      d.cd -= dt * k;
      if (d.cd <= 0) lzChoose();
    }
  }
}
/* 멀티: 호스트가 보내는 드래곤 상태 / 받는 쪽 */
function lzSnap() {
  var d = lzD,
    s = { face: d.face, en: d.en, moving: d.moving, rn: d.rn || 0, rR: d.ring ? d.ring.R || 0 : 0 };
  if (d.atk) {
    s.atk = {};
    for (var k in d.atk) if (typeof d.atk[k] !== "object") s.atk[k] = d.atk[k];
  }
  return s;
}
function lzApply(s) {
  var d = lzD;
  if (!d) return;
  d.face = s.face;
  d.en = s.en;
  d.moving = s.moving;
  d.atk = s.atk || null;
  if (s.rn !== (d.rn || 0)) {
    d.rn = s.rn;
    d.ring = s.rR ? { t: 0, R: s.rR } : { t: 0 };
  }
  var far = d._bx === undefined || Math.abs(d.x - s.x) + Math.abs(d.y - s.y) > 220;
  d._bx = s.x;
  d._by = s.y;
  if (far) {
    d.x = s.x;
    d.y = s.y;
  }
}
function lzMirror(dt) {
  var d = lzD;
  if (d._bx !== undefined) {
    var k = Math.min(1, dt * 8);
    d.x += (d._bx - d.x) * k;
    d.y += (d._by - d.y) * k;
  }
  if (d.atk) {
    var A = d.atk;
    A.t = (A.t || 0) + dt;
    if (A.pt !== undefined) A.pt += dt;
    if (A.sw && A.t >= A.wu && A.t < A.wu + A.dur) A.ang = lzClamp(A.ang + A.sw * dt, -1.2, 1.2);
  }
}

/* ----- 그리기 ----- */
function lzSprite(i, x, y, face) {
  var f = LZ.dragon.frames[i];
  g.save();
  g.translate(x, y);
  g.scale(face * LZ_SC, LZ_SC);
  g.drawImage(LZI.dr, f[0], f[1], f[2], f[3], -f[4], -f[5], f[2], f[3]);
  g.restore();
}
function drawLZDragon() {
  var d = lzD;
  if (!d || !LZI.dr.complete) return;
  var fade = d.dead ? Math.max(0, 1 - Math.max(0, d.dt - 3) / 1.5) : 1;
  if (fade <= 0) return;
  var A = d.atk,
    t = A ? A.t : 0,
    i,
    b,
    m,
    fi = lzFrame(),
    C = LZ_CFG;
  lzDrawPools();
  g.save();
  if (A && t < A.wu && A.k !== "egg" && A.k !== "meteor") {
    var p = t / A.wu;
    g.fillStyle = "rgba(255,60,20," + (0.1 + 0.14 * p) + ")";
    g.strokeStyle = "rgba(255,90,40,.85)";
    g.lineWidth = 2;
    if (A.k === "stomp") {
      g.beginPath();
      g.arc(d.x, d.y, C.stompR, 0, 6.283);
      g.fill();
      g.stroke();
      g.beginPath();
      g.arc(d.x, d.y, C.stompR * p, 0, 6.283);
      g.stroke();
    } else if (A.k === "tail") {
      var c = d.face > 0 ? 0 : Math.PI,
        s = 1.83;
      g.beginPath();
      g.moveTo(d.x, d.y);
      g.arc(d.x, d.y, C.tailR, c - s, c + s);
      g.closePath();
      g.fill();
      g.stroke();
    } else if (A.k === "bite") {
      var c2 = d.face > 0 ? 0 : Math.PI;
      g.beginPath();
      g.moveTo(d.x, d.y);
      g.arc(d.x, d.y, C.biteR, c2 - C.biteA, c2 + C.biteA);
      g.closePath();
      g.fill();
      g.stroke();
    } else if (A.k === "breath") {
      m = lzMouth();
      g.save();
      g.translate(m[0], m[1]);
      g.scale(d.face, 1);
      g.rotate(A.ang);
      g.fillRect(0, -C.fireHalf * LZ_SC, C.fireLen * LZ_SC, C.fireHalf * 2 * LZ_SC);
      g.strokeRect(0, -C.fireHalf * LZ_SC, C.fireLen * LZ_SC, C.fireHalf * 2 * LZ_SC);
      g.restore();
    }
  }
  for (i = 0; i < d.blasts.length; i++) {
    b = d.blasts[i];
    if (!b.done) {
      var q = b.t / b.fuse;
      g.fillStyle = "rgba(255,60,20," + (0.1 + 0.2 * q) + ")";
      g.strokeStyle = "rgba(255,120,40,.9)";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(b.x, b.y, C.blastR, 0, 6.283);
      g.fill();
      g.stroke();
      g.beginPath();
      g.arc(b.x, b.y, C.blastR * q, 0, 6.283);
      g.stroke();
    }
  }
  if (d.ring) {
    g.strokeStyle = "rgba(255,190,90," + (1 - d.ring.t / 0.5) + ")";
    g.lineWidth = 6;
    g.beginPath();
    g.arc(d.x, d.y, (d.ring.R || C.stompR) * Math.min(1, d.ring.t / 0.35), 0, 6.283);
    g.stroke();
  }
  if (A && A.k === "fly") lzDrawFlyTele(A);
  var lift = lzLift(A),
    sk = 1 - lift / 260;
  g.globalAlpha = fade;
  if (fi >= 0) {
    g.fillStyle = "rgba(0,0,0," + 0.35 * sk + ")";
    g.beginPath();
    g.ellipse(d.x, d.y + 4, 70 * LZ_SC * sk, 16 * LZ_SC * sk, 0, 0, 6.283);
    g.fill();
    lzSprite(fi, d.x, d.y - lift, d.face);
  }
  g.globalAlpha = 1;
  if (A && A.k === "burrow") {
    if (A.ph === 1 || A.ph === 2) {
      var q2 = A.ph === 2 ? A.pt / A.lock : 0;
      g.fillStyle = "rgba(30,16,12,.6)";
      g.beginPath();
      g.ellipse(A.mx, A.my, 46, 18, 0, 0, 6.283);
      g.fill();
      g.strokeStyle = "rgba(255,120,40,.9)";
      g.lineWidth = 2;
      for (i = 0; i < 6; i++) {
        var an = i * 1.047 + A.pt * 2;
        g.beginPath();
        g.moveTo(A.mx + Math.cos(an) * 14, A.my + Math.sin(an) * 6);
        g.lineTo(A.mx + Math.cos(an) * 44, A.my + Math.sin(an) * 18);
        g.stroke();
      }
      if (A.ph === 2) {
        g.fillStyle = "rgba(255,60,20," + (0.12 + 0.2 * q2) + ")";
        g.strokeStyle = "rgba(255,90,40,.9)";
        g.beginPath();
        g.arc(A.mx, A.my, C.burrowR, 0, 6.283);
        g.fill();
        g.stroke();
        g.beginPath();
        g.arc(A.mx, A.my, C.burrowR * q2, 0, 6.283);
        g.stroke();
      }
    } else if (A.ph === 3 && A.pt < 0.5) {
      var e2 = A.pt / 0.5,
        fb2 = LZ.dragon.fx.blast,
        bs = C.burrowR / 94;
      g.globalAlpha = Math.max(0, 1 - e2 * e2);
      g.drawImage(
        LZI.dr,
        fb2[0],
        fb2[1],
        fb2[2],
        fb2[3],
        A.mx - (fb2[2] * bs) / 2,
        A.my - fb2[3] * bs * 0.8,
        fb2[2] * bs,
        fb2[3] * bs,
      );
      g.globalAlpha = 1;
    }
  }
  if (fi >= 0 && d.flash > 0) {
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = 0.5;
    lzSprite(fi, d.x, d.y - lift, d.face);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
  }
  if (A && A.k === "breath" && t >= A.wu && t < A.wu + A.dur) {
    m = lzMouth();
    var ext = Math.min(1, (t - A.wu) / 0.15),
      fx2 = LZ.dragon.fx.fire,
      fl = 1 + 0.07 * Math.sin(t * 40);
    g.save();
    g.translate(m[0], m[1]);
    g.scale(d.face, 1);
    g.rotate(A.ang);
    g.scale(LZ_SC * ext, LZ_SC * fl);
    g.drawImage(LZI.dr, fx2[0], fx2[1], fx2[2], fx2[3], 0, -fx2[3] / 2, fx2[2], fx2[3]);
    g.restore();
  }
  for (i = 0; i < d.blasts.length; i++) {
    b = d.blasts[i];
    if (b.done) {
      var e = (b.t - b.fuse) / 0.55,
        fb = LZ.dragon.fx.blast;
      g.globalAlpha = Math.max(0, 1 - e * e);
      g.drawImage(
        LZI.dr,
        fb[0],
        fb[1],
        fb[2],
        fb[3],
        b.x - fb[2] * 0.45,
        b.y - fb[3] * 0.8,
        fb[2] * 0.9,
        fb[3] * 0.9,
      );
      g.globalAlpha = 1;
    }
  }
  g.restore();
}
function drawLZFlame() {
  var F = LZ.flame,
    im = F.lit ? LZI.lit : LZI.ruin;
  if (!im.complete) return;
  var top = F.footY - F.ay,
    fy = top + F.h * 0.36,
    fl = 0.5 + 0.5 * Math.sin(lzT * 9) + 0.25 * Math.sin(lzT * 23),
    i;
  g.save();
  g.fillStyle = "rgba(0,0,0,.35)";
  g.beginPath();
  g.ellipse(F.x, F.footY - 4, F.w * 0.42, F.w * 0.09, 0, 0, 6.283);
  g.fill();
  if (F.lit) {
    var r = 130 + 10 * fl,
      gr = g.createRadialGradient(F.x, fy, 8, F.x, fy, r);
    gr.addColorStop(0, "rgba(255,170,60," + (0.38 + 0.06 * fl) + ")");
    gr.addColorStop(1, "rgba(255,90,20,0)");
    g.fillStyle = gr;
    g.fillRect(F.x - r, fy - r, r * 2, r * 2);
  }
  g.drawImage(im, F.x - F.ax, top, F.w, F.h);
  if (F.lit) {
    for (i = 0; i < lzEm.length; i++) {
      var e = lzEm[i];
      g.globalAlpha = Math.max(0, 1 - e.t / 1.3);
      g.fillStyle = i % 2 ? "#ffb040" : "#ffe070";
      g.fillRect(e.x, e.y, 2, 2);
    }
    g.globalAlpha = 1;
  }
  if (lzIg >= 0) {
    var q = lzIg / 1.2;
    g.strokeStyle = "rgba(255,200,90," + (1 - q) + ")";
    g.lineWidth = 5;
    g.beginPath();
    g.arc(F.x, fy, 40 + 260 * q, 0, 6.283);
    g.stroke();
  }
  g.restore();
}
/* draw(): 플레이어보다 뒤(낮은 y)에 있는 것 */
function drawLZLow() {
  if (!lzIn()) return;
  if (P.y > LZ.flame.footY - 30) drawLZFlame();
  if (lzD && P.y >= lzD.y) drawLZDragon();
}
/* draw(): 플레이어보다 앞에 있는 것 + 문 + 안내 */
function drawLZTop() {
  if (!lzIn()) return;
  if (P.y <= LZ.flame.footY - 30) drawLZFlame();
  if (lzD && P.y < lzD.y) drawLZDragon();
  if (!LZ.gate.open) {
    var G = LZ.gate,
      a = 0.45 + 0.12 * Math.sin(lzT * 4);
    g.fillStyle = "rgba(255,120,40," + a + ")";
    g.fillRect(G.x, G.y, G.w, G.h);
    g.font = "11px DungGeunMo, sans-serif";
    g.textAlign = "center";
    g.lineWidth = 3;
    g.strokeStyle = "rgba(0,0,0,.7)";
    g.strokeText("봉인된 문 · 남쪽 성화를 밝혀라", G.x + G.w / 2, G.y + G.h + 16);
    g.fillStyle = "#ffd9a8";
    g.fillText("봉인된 문 · 남쪽 성화를 밝혀라", G.x + G.w / 2, G.y + G.h + 16);
  }
  if (lzNearFlame()) {
    var F = LZ.flame,
      t0 = lzMissing().length ? "전리품 " + (4 - lzMissing().length) + "/4" : "F : 성화 점화";
    g.font = "13px DungGeunMo, sans-serif";
    g.textAlign = "center";
    g.lineWidth = 3;
    g.strokeStyle = "rgba(0,0,0,.7)";
    g.strokeText(t0, F.x, F.footY - F.ay - 6);
    g.fillStyle = lzMissing().length ? "#ffb08a" : "#ffd24a";
    g.fillText(t0, F.x, F.footY - F.ay - 6);
  }
}
document.getElementById("lzbtn").addEventListener("click", function () {
  lzKey();
});

/* 광장 북쪽 길 맨 위 용암 지대 포탈(900,1004)은 지움 (2026.12.19 유저 "용암 포탈 지우기") → 용암 지대는 차원의 유적 12시 차원문으로만 감 */

/* =====================================================================
   드래곤 밸런스 패치 (2026.12.19 유저 "알을 주기적으로 낳고 30초 안에 못 부수면 새끼 드래곤 · 패턴이 단순 · 평타가 없어 힐러가 맞으면서 잡으면 끝 · 화상 딜")
   - 새 버전(v2)은 2026.12.21부터 모두에게 열림(LZ_V2_OPEN). 끄면 개발자(DEV_OK)가 보스 호스트이거나 개발자가 소환한 드래곤(m.dev)일 때만 돈다 (유저 "드래곤만 내가 테스트할 수 있게").
   - 평타 물기(가까우면 쿨 1.4초, 분노 1.0) · 모든 공격에 화상 · 짧아진 경고 · 휩쓰는 브레스 · 화염 유성우 · 폭발 자리에 불바다 · 밟기 → 꼬리 연타.
   - 알(ldegg): 25초(분노 18)마다 낳음. 30초(LD_EGG_T) 안에 못 부수면 부화 → 새끼 드래곤(ldbaby, 불뿜기 + 화상).
     둘 다 보스 졸개(nor:1, sync:1)라 보스 호스트가 돌리고 일반 몬스터처럼 맞춤(net.js NET_BROOM.ld).
     알 나이는 m.wind(0→30), 새끼 부화 연출은 m.wind(1→0), 불뿜기 그림은 m.atk(1→0) → 몬스터 상태 묶음에 원래 있는 칸이라 다른 사람도 같은 그림.
   ===================================================================== */
var LZ_V2_OPEN = true; /* 2026.12.21 유저 "드래곤 새 패턴 열어줘" → 모두에게 */
function lzV2() {
  if (LZ_V2_OPEN || DEV_OK) return true;
  var m = ldOf();
  return !!(m && m.dev);
}
/* 화상: 1초마다 최대 체력 × (값 × LV_BURN_MUL 0.6) × 5초. 0.02 → 1.2%/초, 최대 6% */
var LZ_BN = { stomp: 0.02, tail: 0.02, blast: 0.02, breath: 0.015, burrow: 0.02, bite: 0.02, pool: 0.015 };
Object.assign(LZ_MUL, { bite: 0.75, pool: 0.12 });
Object.assign(LZ_CFG, { biteR: 200, biteA: 1.05, cd2: [1.0, 1.6], poolR: 62, poolT: 3.5 });
var LD_EGG_T = 30,
  LD_HATCH_T = 1.0,
  LD_MAX = 4 /* 알 + 새끼 합계 */,
  LD_BB = {
    rx: 100,
    ry: 34,
    off: 100,
    bn: 0.025,
  }; /* 새끼 불뿜기 범위 · 화상 (유저 2026.12.19 "좀 더 멀리서, 딜 높여": 닿는 거리 120 → 200) */
MT.ldegg = {
  name: "용암 드래곤 알",
  lv: 400,
  hp: 40000,
  xp: 0,
  g: 0,
  dmg: 0,
  sp: 0,
  ad: 9999,
  th: 58,
  r: 18,
  z: "ld",
  nor: 1,
  sync: 1,
};
MT.ldbaby = { name: "새끼 용암 드래곤", lv: 400, hp: 50000, xp: 0, g: 0, dmg: 3600, sp: 62, ad: 9999, th: 54, r: 18, z: "ld", nor: 1, sync: 1 }; // prettier-ignore
var LDM = { ldegg: 1, ldbaby: 1 };
var LDI = {};
[["egg", 4], ["bi", 4], ["bw", 6], ["bh", 5], ["bf", 4]].forEach(function (q) {
  LDI[q[0]] = [];
  for (var i = 0; i < q[1]; i++) {
    LDI[q[0]].push(lzIm("img/ld_" + q[0] + "_" + i + ".png"));
  }
}); // prettier-ignore

function ldMinCount() {
  var n = 0;
  for (var i = 0; i < mobs.length; i++) if (LDM[mobs[i].type] && !mobs[i].dead) n++;
  return n;
}
function ldClearMin() {
  mobs = mobs.filter(function (q) {
    return !LDM[q.type];
  });
}
/* 둥지 안 플레이어 위치들 (보스 호스트 화면 기준, 진짜 내 캐릭터 + 원격) */
function lzRoomPlayers() {
  var L = [],
    R = BOSSCTX ? BOSSCTX.real : P,
    now = performance.now();
  if (!R.dead && lzInRoom(R.x, R.y)) L.push({ x: R.x, y: R.y });
  if (NET.online)
    for (var id in others) {
      var o = others[id];
      if (o.dead || now - o.last > 3000) continue;
      var ox = netPX(o),
        oy = netPY(o);
      if (lzInRoom(ox, oy)) L.push({ x: ox, y: oy });
    }
  return L;
}
function lzRoomPt(minR) {
  var Q = LZ.dragonRoom;
  for (var n = 0; n < 20; n++) {
    var a = Math.random() * 6.283,
      r = Math.sqrt(Math.random()) * 320,
      x = Q.x + Math.cos(a) * r,
      y = Q.y + Math.sin(a) * r;
    if (!lzBlocked(x, y, 10) && (!minR || Math.hypot(x - lzD.x, y - lzD.y) > minR)) return { x: x, y: y };
  }
  return { x: Q.x, y: Q.y };
}
function lzBlastAt(x, y, fuse) {
  var v2 = lzV2();
  lzD.blasts.push({
    x: x,
    y: y,
    t: 0,
    fuse: fuse,
    done: false,
    bn: v2 ? LZ_BN.blast : 0,
    pool: v2 ? 1 : 0,
  });
}
/* 알 낳기 (보스 호스트) */
function ldLayEggs(n) {
  var d = lzD;
  for (var i = 0; i < n && ldMinCount() < LD_MAX; i++) {
    var a = Math.random() * 6.283,
      x = d.x + Math.cos(a) * rnd(110, 170),
      y = d.y + Math.sin(a) * rnd(70, 120);
    if (
      !lzInRoom(x, y) ||
      Math.hypot(x - LZ.dragonRoom.x, y - LZ.dragonRoom.y) > 330 ||
      lzBlocked(x, y, 20)
    ) {
      var p = lzRoomPt(120);
      x = p.x;
      y = p.y;
    }
    spawn("ldegg");
    var m = mobs[mobs.length - 1];
    m.x = m.ex = x;
    m.y = m.ey = y;
    m.wind = 0;
    rings.push({ x: x, y: y + 10, r: 46, t: 0.45, T: 0.45, c: "255,150,60" });
  }
  fx.push({ x: d.x, y: d.y - 200, t: 1.8, s: "드래곤이 알을 낳았다!", c: "#ffb060" });
}
/* 알·새끼 AI (core 몬스터 루프에서) */
function ldMinAI(m, dt, pin, d, dx, dy) {
  if (netMirror(m)) {
    if (m.type === "ldegg") m.wind = (m.wind || 0) + dt;
    else if (m.wind > 0) m.wind -= dt;
    netInterp(m, dt);
    return;
  }
  m.vx = 0;
  m.vy = 0;
  if (m.type === "ldegg") {
    if (m.ex !== undefined) {
      m.x = m.ex;
      m.y = m.ey;
    }
    m.wind = (m.wind || 0) + dt;
    if (m.wind >= LD_EGG_T && !m.dead) {
      m.dead = true; /* 조용히 치우고 같은 자리에 새끼 (lzTick이 배열에서 뺌) */
      spawn("ldbaby");
      var b = mobs[mobs.length - 1];
      b.x = m.x;
      b.y = m.y;
      b.wind = LD_HATCH_T;
      b.cd = 1.2;
      fx.push({ x: m.x, y: m.y - 60, t: 1.6, s: "새끼 드래곤 부화!", c: "#ff8a5a" });
    }
    return;
  }
  /* 새끼 드래곤 */
  if (m.wind > 0) {
    m.wind -= dt;
    return;
  }
  var tg = netTarget(m, pin, d),
    tx = tg === P ? P.x : tg ? netPX(tg) : 0,
    ty = tg === P ? P.y : tg ? netPY(tg) : 0;
  dx = tx - m.x;
  dy = ty - m.y;
  d = Math.hypot(dx, dy) || 1;
  if (m.atk > 0) {
    m.vx = m.fc || 1; /* 바라보는 쪽 표시 (너무 작아 걷는 그림은 안 나옴) */
    if (!m.bh && m.atk <= 0.55) {
      m.bh = 1;
      ldBabyFire(m);
    }
    return;
  }
  if (!tg) return;
  m.fc = dx >= 0 ? 1 : -1;
  if (d < LD_BB.off + LD_BB.rx - 25 && Math.abs(dy) < 50 && m.cd <= 0) {
    m.atk = 1;
    m.bh = 0;
    m.cd = 2;
    m.vx = m.fc;
    return;
  }
  /* 옆으로 다가가서(위아래 높이를 맞춰) 불을 뿜음 */
  var gx = tx - m.fc * (LD_BB.off + 40) - m.x,
    gy = ty - m.y,
    gl = Math.hypot(gx, gy) || 1;
  if (gl > 6) {
    var sp = m.sp * mobSlowMul(m),
      nx = m.x + (gx / gl) * sp * dt,
      ny = m.y + (gy / gl) * sp * dt,
      z = m.z;
    m.vx = (gx / gl) * sp;
    m.vy = (gy / gl) * sp;
    if (nx > z.x && nx < z.x + z.w && !mobBlocked(nx, m.y, m.r)) m.x = nx;
    if (ny > z.y && ny < z.y + z.h && !mobBlocked(m.x, ny, m.r)) m.y = ny;
  }
}
function ldBabyFire(m) {
  var fc = m.fc || 1,
    cx = m.x + fc * LD_BB.off,
    cy = m.y + 12,
    B = LD_BB;
  if (!P.dead && !P.safe && inEll(P.x, P.y + 12, cx, cy, B.rx, B.ry)) {
    var h0 = P.hp;
    hurt(m.dmg);
    if (P.hp < h0 && !P.dead) applyBurn(B.bn);
  }
  if (!NET.online) return;
  var now = performance.now();
  for (var id in others) {
    var o = others[id];
    if (o.dead || o.safe || now - o.last > 3000) continue;
    if (inEll(netPX(o), netPY(o) + 12, cx, cy, B.rx, B.ry))
      netHurt(o, m.dmg, 0, { ax: cx, ay: cy, rx: B.rx, ry: B.ry }, B.bn);
  }
}
/* 그리기 (core drawMob) */
function ldDrawMin(m) {
  var sc = 0.8,
    im,
    face = 1;
  if (m.type === "ldegg") {
    var age = m.wind || 0;
    im = LDI.egg[Math.min(3, Math.floor((age / LD_EGG_T) * 4))];
    if (age > LD_EGG_T - 5 && Math.floor(age * 8) % 2) sc *= 1.04; /* 곧 깨짐: 흔들림 */
  } else {
    face = m.vx < -0.5 ? -1 : m.vx > 0.5 ? 1 : m.fc || (P.x < m.x ? -1 : 1);
    var t = performance.now() / 1000,
      mv = Math.abs(m.vx) + Math.abs(m.vy) > 8;
    if (m.wind > 0) im = LDI.bh[Math.min(4, Math.floor((1 - m.wind / LD_HATCH_T) * 5))];
    else if (m.atk > 0) im = LDI.bf[Math.min(3, Math.floor((1 - m.atk) * 4))];
    else if (mv) im = LDI.bw[Math.floor(t * 10 + m.x / 30) % 6];
    else im = LDI.bi[Math.floor(t * 5 + m.x / 30) % 4];
  }
  if (!imgOn(im) || !im.complete || !im.width) return;
  var w = im.width * sc,
    h = im.height * sc;
  sunAdd(im, m.x, m.y + 14, 0, face < 0, sc, null, m);
  g.save();
  g.translate(m.x, m.y + 14);
  g.scale(face, 1);
  g.drawImage(im, -w / 2, -h, w, h);
  if (m.flash > 0) {
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = 0.5;
    g.drawImage(im, -w / 2, -h, w, h);
  }
  g.restore();
  /* 불뿜기 불길 (멀리까지 닿으니 그림도 길게, 용암 가고일 불길 lv_lw_fire) */
  var fim = IMG.lv_lw_fire;
  if (
    m.type === "ldbaby" &&
    !(m.wind > 0) &&
    m.atk > 0.12 &&
    m.atk < 0.6 &&
    fim &&
    fim.complete &&
    fim.width
  ) {
    var fl2 = Math.min(1, (0.6 - m.atk) / 0.12),
      L2 = (LD_BB.off + LD_BB.rx - 22) * fl2,
      H2 = LD_BB.ry * 2.2 * (1 + 0.06 * Math.sin(performance.now() / 40));
    g.save();
    g.translate(m.x + face * 22, m.y - 14);
    g.scale(face, 1);
    g.drawImage(fim, 0, -H2 / 2, L2, H2);
    g.restore();
  }
  if (m.type === "ldegg") {
    var left = Math.max(0, Math.ceil(LD_EGG_T - (m.wind || 0)));
    g.font = "11px DungGeunMo, sans-serif";
    g.textAlign = "center";
    g.lineWidth = 3;
    g.strokeStyle = "rgba(0,0,0,.75)";
    g.strokeText("부화까지 " + left + "초", m.x, m.y + 30);
    g.fillStyle = left <= 5 ? "#ff6a4a" : "#ffd2a0";
    g.fillText("부화까지 " + left + "초", m.x, m.y + 30);
  }
}
/* 불바다 (폭발 자리, 각자 화면에서 판정) */
function lzPoolTick(dt) {
  var d = lzD;
  if (!d || !d.pools) return;
  for (var i = d.pools.length - 1; i >= 0; i--) {
    var p = d.pools[i];
    p.t += dt;
    if (p.t > LZ_CFG.poolT) d.pools.splice(i, 1);
  }
  d.pk = (d.pk || 0) - dt;
  if (d.pk > 0 || P.dead || P.safe) return;
  for (i = 0; i < d.pools.length; i++) {
    var q = d.pools[i];
    if (inEll(P.x, P.y + 12, q.x, q.y, LZ_CFG.poolR, LZ_CFG.poolR * 0.55)) {
      d.pk = 0.5;
      lzHit("pool", LZ_BN.pool);
      return;
    }
  }
}
function lzDrawPools() {
  var d = lzD;
  if (!d || !d.pools || !d.pools.length) return;
  g.save();
  for (var i = 0; i < d.pools.length; i++) {
    var p = d.pools[i],
      a = Math.min(1, p.t / 0.2) * Math.min(1, (LZ_CFG.poolT - p.t) / 0.6),
      fl = 0.85 + 0.15 * Math.sin(lzT * 13 + i);
    g.globalAlpha = Math.max(0, a);
    var gr = g.createRadialGradient(p.x, p.y, 4, p.x, p.y, LZ_CFG.poolR);
    gr.addColorStop(0, "rgba(255,200,80," + 0.55 * fl + ")");
    gr.addColorStop(0.6, "rgba(255,90,20," + 0.4 * fl + ")");
    gr.addColorStop(1, "rgba(160,30,10,0)");
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(p.x, p.y, LZ_CFG.poolR, LZ_CFG.poolR * 0.55, 0, 0, 6.283);
    g.fill();
    /* 불꽃 혀 (화상 그림과 같은 모양, 밝게 겹침) + 불씨 */
    g.globalCompositeOperation = "lighter";
    for (var j = 0; j < 7; j++) {
      var ph = (lzT * 1.3 + j / 7 + i * 0.37) % 1,
        ox = Math.cos(j * 2.4 + i) * LZ_CFG.poolR * 0.62,
        oy = Math.sin(j * 2.4 + i) * LZ_CFG.poolR * 0.3,
        sc2 = (1 - ph) * (0.8 + 0.4 * ((j * 3) % 2)),
        w = 9 * sc2,
        h = 26 * sc2,
        bx = p.x + ox,
        by = p.y + oy - ph * 14;
      if (sc2 <= 0.05) continue;
      var lg = g.createLinearGradient(bx, by, bx, by - h);
      lg.addColorStop(0, "rgba(255,80,20," + 0.7 * (1 - ph) + ")");
      lg.addColorStop(0.55, "rgba(255,170,40," + 0.75 * (1 - ph) + ")");
      lg.addColorStop(1, "rgba(255,240,150,0)");
      g.fillStyle = lg;
      g.beginPath();
      g.moveTo(bx - w, by);
      g.quadraticCurveTo(bx - w * 0.9, by - h * 0.55, bx, by - h);
      g.quadraticCurveTo(bx + w * 0.9, by - h * 0.55, bx + w, by);
      g.quadraticCurveTo(bx, by + w * 0.6, bx - w, by);
      g.fill();
    }
    for (j = 0; j < 4; j++) {
      var e = (lzT * 0.8 + j * 0.27 + i * 0.13) % 1;
      g.fillStyle = "rgba(255," + (210 - Math.round(e * 130)) + ",60," + (1 - e) + ")";
      g.fillRect(Math.round(p.x + Math.sin(j * 2.2 + i) * 40), Math.round(p.y - e * 46), 2, 2);
    }
    g.globalCompositeOperation = "source-over";
  }
  g.restore();
}

/* ----- 비행 돌진 (유저 2026.12.19 "날아서 3번 맵을 가르면서 돌진, 맞으면 스턴") ----- */
Object.assign(LZ_MUL, { fly: 1.3 });
LZ_BN.fly = 0.02;
Object.assign(LZ_CFG, { flyW: 78, flyT: 0.5, flyUp: 0.55, flyLift: 110, flyStun: 1.5, flyR: 335 });
/* 점에서 선분까지 거리 */
function lzSegD(px, py, ax, ay, bx, by) {
  var vx = bx - ax,
    vy = by - ay,
    l2 = vx * vx + vy * vy,
    u = l2 ? Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / l2)) : 0;
  return Math.hypot(px - ax - vx * u, py - ay - vy * u);
}
/* 다음 돌진 길: 지금 자리에서 무작위 한 명 쪽으로, 둥지 반대편 끝까지 */
function lzFlyLine(A) {
  /* 돌진 길 = 노리는 사람을 지나는 둥지 끝 → 반대쪽 끝 (유저 "플레이어 기준으로 끝에서 끝으로, 가운데 붙어 있으면 돌진이 이상함").
     시작 끝이 지금 자리와 멀면 먼저 날아서 그 끝으로 옮겨 감(ph 5) */
  var d = lzD,
    Q = LZ.dragonRoom,
    R = LZ_CFG.flyR,
    L = lzRoomPlayers(),
    T0 = L.length ? L[(Math.random() * L.length) | 0] : P,
    tx = T0.x - Q.x,
    ty = T0.y - Q.y,
    tl = Math.hypot(tx, ty);
  if (tl > R - 30) {
    tx *= (R - 30) / tl;
    ty *= (R - 30) / tl;
  }
  var ux = Q.x + tx - d.x,
    uy = Q.y + ty - d.y,
    ul = Math.hypot(ux, uy);
  if (ul < 40) {
    var ra = Math.random() * 6.283;
    ux = Math.cos(ra);
    uy = Math.sin(ra);
    ul = 1;
  }
  ux /= ul;
  uy /= ul;
  /* 점 (tx,ty)에서 ±u 방향으로 원(반지름 R)을 나가는 곳 */
  var b = tx * ux + ty * uy,
    c = tx * tx + ty * ty - R * R,
    sq = Math.sqrt(Math.max(0, b * b - c)),
    tf = -b + sq,
    tb = b + sq;
  A.sx = Q.x + tx - ux * tb;
  A.sy = Q.y + ty - uy * tb;
  A.ex = Q.x + tx + ux * tf;
  A.ey = Q.y + ty + uy * tf;
  A.tele = (d.en ? 0.6 : 0.8) + (A.pass ? 0 : 0.2);
  var md = Math.hypot(A.sx - d.x, A.sy - d.y);
  A.pt = 0;
  if (md > 30) {
    A.ph = 5;
    A.rx0 = d.x;
    A.ry0 = d.y;
    A.rt = Math.max(0.2, md / 900);
    d.face = A.sx >= d.x ? 1 : -1;
  } else {
    A.ph = 1;
    d.face = ux >= 0 ? 1 : -1;
  }
}
function lzLift(A) {
  if (!A || A.k !== "fly") return 0;
  var H = LZ_CFG.flyLift;
  if (A.ph === 0) return H * Math.min(1, A.pt / LZ_CFG.flyUp);
  if (A.ph === 3) return H * (1 - Math.min(1, A.pt / LZ_CFG.flyUp));
  return H + (A.ph === 2 ? 0 : 5 * Math.sin((A.t || 0) * 5)); /* 떠 있는 동안 살짝 위아래로 */
}
/* 돌진 경고: 갈 길을 따라 넓은 띠, 점점 차오름 */
function lzDrawFlyTele(A) {
  if ((A.ph !== 1 && A.ph !== 5) || A.sx === undefined) return;
  var p = A.ph === 5 ? 0 : Math.min(1, A.pt / (A.tele || 0.8)),
    ang = Math.atan2(A.ey - A.sy, A.ex - A.sx),
    len = Math.hypot(A.ex - A.sx, A.ey - A.sy),
    W2 = LZ_CFG.flyW;
  g.save();
  g.translate(A.sx, A.sy);
  g.rotate(ang);
  g.fillStyle = "rgba(255,60,20," + (0.12 + 0.16 * p) + ")";
  g.strokeStyle = "rgba(255,110,40,.9)";
  g.lineWidth = 2;
  g.fillRect(0, -W2, len, W2 * 2);
  g.strokeRect(0, -W2, len, W2 * 2);
  g.fillStyle = "rgba(255,150,60,.3)";
  g.fillRect(0, -W2, len * p, W2 * 2);
  /* 방향 화살표 */
  g.fillStyle = "rgba(255,220,150,.75)";
  for (var x = 60; x < len - 20; x += 90) {
    g.beginPath();
    g.moveTo(x + 22, 0);
    g.lineTo(x - 6, -16);
    g.lineTo(x - 6, 16);
    g.closePath();
    g.fill();
  }
  g.restore();
}
