"use strict";
/* 천상의 수호룡 (보스 sdr, 처음 이름 천상의 용, Lv.1250 · 처음 1000 → 750 → 1250) — 천공의 섬 마지막 보스 (유저 2026.12.19 보스 시트 assets-src/sky-boss-dragon-src → "보스 + 새 섬 2곳 추가" · 보스방 "들어가는 조건 있게")
   - 경기장 = 천공의 섬 구역 sd(SKY_ARENA, sky-mobs.js): 큰 둥근 섬 + 바닥 별의 봉인 무늬 (tools/build-sky-isles.py)
   - 들어가기: 수정 용의 둥지(sy) 동쪽 끝 "천상의 제단" 차원문. 보스가 살아 있으면 제단 재료 6종(SDK: 각 섬 장비의 셋째 재료 + 축복의 돌)을 10개씩 바쳐야 열림
     (용암 성화 제단처럼 소모품, 한 번 바치면 그 보스를 잡거나 새로고침할 때까지 내 차원문은 열려 있음, 개인마다 따로)
   - 그림 = tools/cut-sky-boss.py → img/sd_<이름>.png (몸 = 오른쪽을 봄, 이펙트 = 바탕을 지운 빛 그림)
   - 패턴 (그림을 보고 정함): 초승달 날개 베기(앞 부채꼴) · 빛의 숨결(직선, 0.3초마다) · 별의 봉인(방 안 사람마다 발밑 + 무작위, 빛기둥) ·
     수정 가시 길(목표 쪽으로 차례로 솟음) · 빛기둥 비(경기장 여기저기) · 회전 돌진(날아올라 직선, 기절) ·
     분노(체력 50% 아래) = 천상의 심판: 빛의 장막(용 둘레) 밖 전체에 큰 피해 → 용 곁으로 모여야 함
   - 멀티: 보스 공통(net.js bossRun·bossSnap). 위험 지점은 모두 배열 sdZ(BHZ.sdZ)에 넣어 보내고, 각자 자기 화면에서 맞았는지 판정
   boss 파일들 · sky-mobs.js 다음, mobile.js·main.js 앞에 로드 */
var SD_OPEN = 1; /* 0이면 제단 차원문 닫힘 */
var SDA = SKY_ARENA,
  SDX = SDA.o.x + 1040 /* 보스 첫 자리 (경기장 가운데) */,
  SDY = SDA.o.y + 790,
  SD_IN = { x: SDA.o.x + 1040, y: SDA.o.y + 1170 } /* 경기장에 들어오는 자리 */,
  SD_ALT = { x: SKYZ.sy.o.x + skS(1450), y: SKYZ.sy.o.y + skS(700) }; /* 수정 용의 둥지 제단 차원문 */
/* 밸런스: Lv.1250(유저 2026.12.19 "하늘은 1250렙까지") = Lv.750 때 숫자(체력 850000 · 피해 16500 · 골드 120000)를 장비 공격 275→465 비율(×1.69)로 올림: 체력 1440000 · 피해 27900 · 골드 200000 (main.js BOSS_UP ×1.1 전).
   예전: 밸런스 (처음 Lv.1000 기준 체력 1200000 · 피해 22000 · 골드 150000 → 유저 "최종 보스 권장 750렙"으로 Lv.750: 장비 공격 333→238 비율로 체력 850000 · 피해 16500 · 골드 120000. 방식: 다른 보스와 같은 방식: 체력 = 5직업 DPS 합 × 0.6 × 600초를 용암 드래곤 때 유저가 정한 비율(약 0.53)만큼, 피해 = 보통 공격 한 대가 그 레벨 체력의 약 15%) */
// prettier-ignore
MT.sdr = { name: "천상의 수호룡", lv: 1250, hp: 1440000, xp: 60000, g: 200000, dmg: 27900, sp: 74, ad: 9999, th: 190, r: 46, z: "sd", boss: 1 };
SZ.sd = { x: SDA.o.x + 400, y: SDA.o.y + 300, w: 1290, h: 1080 };
BHB.sdr = [92, 58, 70];
BOSS_LEG.sdr = 0; /* 고유 신화 장비가 생겨서 무작위 전설은 없앰 (용암 드래곤과 같게) */
ZG.sdr = [9, 9];

/* ----- 입장 재료 (유저 2026.12.19 "수호룡 입장 조건은 폭풍의 눈, 하늘 보석, 고목의 심장, 축복의 돌, 바람 결정, 순풍의 핵 각각 10개씩"):
   천공의 섬 장비 재료(core.js ZI)의 셋째 재료. 들어갈 때 모두 씀 ----- */
var SD_NEED = 2; /* 10 → 2 (유저 2026.12.21) */
var SDK = ["sc_m3", "sh_m3", "st_m3", "an_m3", "sy_m3", "sv_m3"];
["sharpy", "streant", "scloud", "swind", "sangel", "swyrm"].forEach(function (k) {
  ZG[k] = [4, 5]; /* 일반 장비 덤은 용암 몬스터처럼 4·5등급 */
});
/* 예전 입장 재료(섬 재료 5개)·천상의 별 결정: 이제 안 나옴. 가진 사람은 팔 수 있게 아이템만 남김 */
// prettier-ignore
[["skk_sh", "하피의 수정 깃털"], ["skk_st", "트렌트의 수정 잎"], ["skk_sc", "구름 정령의 숨결"], ["skk_sv", "바람 정령의 정수"],
 ["skk_sy", "아기 용의 수정 비늘"], ["sd_gem", "천상의 별 결정"]].forEach(function (a) {
  SPR["ic_" + a[0]] = "img/ic_" + a[0] + ".png";
  var im = new Image();
  im.src = SPR["ic_" + a[0]];
  IMG["ic_" + a[0]] = im;
  ITEMS[a[0]] = {
    n: a[1],
    t: "m",
    r: a[0] === "sd_gem" ? 5 : 4,
    v: a[0] === "sd_gem" ? 30000 : 2500,
    i: "ic_" + a[0],
    from: "예전 재료",
    d: "예전 천상의 제단 재료예요. 이제는 쓰지 않으니 상점에 팔 수 있어요.",
  };
});
var SD_PASS = false; /* 재료를 바쳐 내 차원문이 열렸는지 (저장 안 함) */
function sdMissing() {
  return SDK.filter(function (k) {
    return (P.inv[k] | 0) < SD_NEED;
  });
}
function sdBossAlive() {
  for (var i = 0; i < mobs.length; i++) if (mobs[i].type === "sdr" && !mobs[i].dead) return mobs[i];
  return null;
}
/* 제단 차원문을 탈 때: 보스가 있으면 재료(또는 이미 열린 상태)가 있어야 함 */
function sdGate() {
  if (DEV_OK || SD_PASS) return true;
  if (!sdBossAlive()) {
    var lt = typeof bossLeftTxt === "function" && bossLeft("sdr") > 0 ? bossLeftTxt("sdr") : null;
    fx.push({
      x: P.x,
      y: P.y - 40,
      t: 2.4,
      s: lt ? "천상의 수호룡은 " + lt.at + "에 돌아와요 (남은 시간 " + lt.left + ")" : "천상의 제단으로",
      c: "#cfe0ff",
    });
    return true; /* 보스가 없을 때는 재료 없이 구경 */
  }
  var miss = sdMissing();
  if (miss.length) {
    fx.push({
      x: P.x,
      y: P.y - 40,
      t: 2.6,
      s:
        "제단 재료가 모자라요 (각 " +
        SD_NEED +
        "개): " +
        miss
          .map(function (k) {
            return ITEMS[k].n + " " + (P.inv[k] | 0) + "/" + SD_NEED;
          })
          .join(", "),
      c: "#ff9a7a",
    });
    return false;
  }
  SDK.forEach(function (k) {
    P.inv[k] -= SD_NEED;
    if (P.inv[k] <= 0) delete P.inv[k];
  });
  SD_PASS = true;
  fx.push({
    x: P.x,
    y: P.y - 58,
    t: 2.4,
    s: "제단 재료 6종을 " + SD_NEED + "개씩 바쳤다 · 천상의 제단이 열렸다",
    c: "#ffe9a8",
  });
  if (typeof renderInv === "function") renderInv();
  if (typeof saveNow === "function") saveNow(true);
  return true;
}
var sdUsePortal0 = usePortal;
usePortal = function (p) {
  if (p.sdk && !(p.off && !DEV_OK) && !sdGate()) return;
  sdUsePortal0(p);
};
PORTALS.push({
  x: SD_ALT.x,
  y: SD_ALT.y,
  l: "천상의 제단으로",
  t: "천상의 제단",
  lv: "보스 Lv." + MT.sdr.lv + " · 제단 재료 6종 ×10",
  c: "b",
  sdk: 1,
  off: SD_OPEN ? 0 : 1,
  bt: "sdr",
  to: [SD_IN.x, SD_IN.y, "천상의 제단"],
});
PORTALS.push({
  x: SDA.o.x + 910,
  y: SDA.o.y + 1210,
  l: "수정 용의 둥지로",
  t: "귀환",
  c: "p",
  to: [SD_ALT.x, SD_ALT.y + 104, "수정 용의 둥지"],
});

/* ----- 그림 ----- */
(function () {
  // prettier-ignore
  ["i0", "i1", "i2", "m0", "m1", "m2", "m3", "fly0", "fly1", "fly2", "roar", "low", "crouch", "cast", "hurt", "guard", "beamb",
   "dead0", "dead1", "dead2", "slash", "spin", "beam", "orb", "dive", "seal1", "cres", "pill1", "seal", "pill2", "ring", "spike",
   "dome", "pill3", "crown", "rubble"].forEach(function (k) {
    var im = new Image();
    im.src = "img/sd_" + k + ".png";
    IMG["sd_" + k] = im;
  });
})();
function sdIm(k) {
  var im = IMG["sd_" + k];
  return im && im.complete && im.naturalWidth ? im : null;
}

/* ----- 위험 지점 (모두 sdZ에: 호스트가 만들고 보내면 각자 자기 화면에서 판정) -----
   {k: c 원 · l 직선 · f 부채꼴 · j 심판(장막 밖 전부), x, y, r, a, L, w, t 남은 경고, T 경고, A 발동 뒤 남는 시간, d 피해, tk 직선 반복 간격, su 기절, fk 그림} */
var sdZ = [],
  sdFx = [] /* 그림만 (발동 뒤 빛기둥·수정 등) */,
  sdCorpse = null;
BHZ.sdZ = [
  "sdr",
  function () {
    return sdZ;
  },
];
function sdHzIn(h, x, y) {
  if (h.k === "c") return inEll(x, y + 12, h.x, h.y, h.r, h.r * 0.55);
  if (h.k === "l") return lvInLine(x, y, h.x, h.y, h.a, h.L, h.w);
  if (h.k === "f") {
    var dx = x - h.x,
      dy = (y - h.y) / 0.7,
      dd = Math.hypot(dx, dy);
    if (dd > h.r) return false;
    var da = Math.atan2(dy, dx) - h.a;
    while (da > Math.PI) da -= 6.2832;
    while (da < -Math.PI) da += 6.2832;
    return Math.abs(da) < h.w || dd < 40;
  }
  if (h.k === "j") return !inEll(x, y + 12, h.x, h.y, h.r, h.r * 0.6) && skyZoneAt(x, y) === SDA;
  return false;
}
function sdTick(dt) {
  for (var i = sdZ.length - 1; i >= 0; i--) {
    var h = sdZ[i],
      was = h.t;
    h.t -= dt;
    if (was > 0 && h.t <= 0) sdFire(h);
    if (h.t <= 0 && h.k === "l" && h.tk) {
      /* 빛의 숨결: 발동 동안 tk초마다 다시 판정 */
      h.tc = (h.tc || 0) - dt;
      if (h.tc <= 0 && h.t > -h.A + 0.05) {
        h.tc = h.tk;
        sdJudge(h);
      }
    }
    if (h.t <= -(h.A || 0.3)) sdZ.splice(i, 1);
  }
  for (i = sdFx.length - 1; i >= 0; i--) {
    sdFx[i].t -= dt;
    if (sdFx[i].t <= 0) sdFx.splice(i, 1);
  }
  if (sdCorpse) {
    sdCorpse.t -= dt;
    if (sdCorpse.t <= 0) sdCorpse = null;
  }
}
function sdJudge(h) {
  if (P.dead || P.safe || !sdHzIn(h, P.x, P.y)) return;
  bHitMe(h.d, 0, null, 0, h.su || 0);
}
function sdFire(h) {
  if (!h.tk) sdJudge(h);
  else h.tc = 0;
  var c = "190,215,255";
  if (h.k === "c") {
    rings.push({ x: h.x, y: h.y, r: h.r, t: 0.45, T: 0.45, c: c });
    if (h.fk) sdFx.push({ k: h.fk, x: h.x, y: h.y + 8, t: 0.7, T: 0.7, s: (h.r * 2.3) / 200 });
  } else if (h.k === "f") {
    sdFx.push({
      k: "cres",
      x: h.x + Math.cos(h.a) * 120,
      y: h.y + Math.sin(h.a) * 70 + 30,
      t: 0.45,
      T: 0.45,
      s: 1.1,
      fl: Math.cos(h.a) < 0,
    });
  } else if (h.k === "j") {
    shk = Math.max(shk, 14);
    sdFx.push({ k: "pill2", x: h.x, y: h.y + 40, t: 1.0, T: 1.0, s: 4.2 });
    for (var i = 0; i < 10; i++) {
      var a = (i / 10) * 6.283;
      sdFx.push({
        k: "pill3",
        x: h.x + Math.cos(a) * 480,
        y: h.y + Math.sin(a) * 300,
        t: 0.9,
        T: 0.9,
        s: 1.6,
      });
    }
  } else if (h.k === "l" && h.su) shk = Math.max(shk, 6);
  if (h.k === "c" && h.r > 100) shk = Math.max(shk, 4);
}

/* ----- 보스 AI (호스트만, net.js bossRun) ----- */
var sdForce = null; /* 개발자 창: 다음 패턴 */
// prettier-ignore
var SD_P = {
  claw: { cd: 2.2, w: 0.46, A: 0.8 }, beam: { cd: 7, w: 0.8, A: 1.7 }, seal: { cd: 8, w: 1.05, A: 1.3 },
  spike: { cd: 5.5, w: 0.55, A: 0.9 }, pill: { cd: 10, w: 0.9, A: 1.2 }, dive: { cd: 7, w: 0.75, A: 0.5 }, judg: { cd: 26, w: 2.6, A: 0.8 },
};
var SD_NAME = {
  claw: "초승달 날개 베기",
  beam: "빛의 숨결",
  seal: "별의 봉인",
  spike: "수정 가시",
  pill: "빛기둥 비",
  dive: "회전 돌진",
  judg: "천상의 심판",
};
function sdInit(m) {
  m.x = SDX;
  m.y = SDY;
  m.st = "idle";
  m.tm = 0;
  m.gcd = 2.2;
  m.enr = false;
  m.la = 0;
  m.lift = 0;
  m.face = -1;
  Object.keys(SD_P).forEach(function (k) {
    m["c_" + k] = k === "judg" ? 0 : rnd(1, 4);
  });
  sdZ.length = 0;
  sdCorpse = null;
}
function sdHz(m, h) {
  h.d = Math.round(m.dmg * h.dm);
  delete h.dm;
  h.T = h.t;
  sdZ.push(h);
}
/* 방 안 사람들 자리 (호스트 화면 기준) */
function sdPeople(m) {
  var L = [];
  var R = BOSSCTX ? BOSSCTX.real : P;
  if (!R.dead && bossInRoom(m, R.x, R.y)) L.push([R.x, R.y]);
  if (NET.online) {
    var now = performance.now();
    for (var id in others) {
      var o = others[id];
      if (o.dead || now - o.last > 3000) continue;
      var x = netPX(o),
        y = netPY(o);
      if (bossInRoom(m, x, y)) L.push([x, y]);
    }
  }
  return L;
}
function sdRandPt() {
  for (var i = 0; i < 30; i++) {
    var a = Math.random() * 6.283,
      r = Math.sqrt(Math.random()),
      x = SDA.o.x + 1040 + Math.cos(a) * 560 * r,
      y = SDA.o.y + 830 + Math.sin(a) * 400 * r;
    if (!blocked(x, y, 10)) return [x, y];
  }
  return [SDX, SDY];
}
function sdStart(m, k, tx, ty) {
  var S = SD_P[k];
  m.st = k;
  m.tm = S.w;
  m.tT = S.w;
  m["c_" + k] = S.cd * (m.enr ? 0.75 : 1);
  m.la = Math.atan2(ty - m.y, tx - m.x);
  m.face = Math.cos(m.la) < 0 ? -1 : 1;
  m.vx = 0;
  m.vy = 0;
  var em = m.enr ? 1.25 : 1;
  if (k === "claw") {
    sdHz(m, { k: "f", x: m.x, y: m.y, a: m.la, r: 290, w: 0.95, t: S.w, A: 0.35, dm: 1.0 });
    sdHz(m, {
      k: "f",
      x: m.x,
      y: m.y,
      a: m.la + Math.PI,
      r: 250,
      w: 1.2,
      t: S.w + 0.4,
      A: 0.35,
      dm: 0.9,
    }); /* 뒤로 꼬리 휩쓸기 */
  } else if (k === "beam") {
    var BA = m.enr ? [0, 0.42, -0.42, 0.84, -0.84] : [0, 0.45, -0.45];
    BA.forEach(function (da, i) {
      sdHz(m, {
        k: "l",
        x: m.x + Math.cos(m.la + da) * 40,
        y: m.y,
        a: m.la + da,
        L: 820,
        w: 104,
        t: S.w + i * 0.3,
        A: 0.8,
        tk: 0.3,
        dm: 0.42,
      });
    });
  } else if (k === "seal") {
    var pts = sdPeople(m).slice(0, 6);
    var pp = pts.slice();
    for (var i = 0, n = m.enr ? 7 : 4; i < n; i++) pts.push(sdRandPt());
    /* 두 번째 물결: 처음 자리 둘레 여섯 곳 (밖으로 멀리 피해야 함) */
    pp.forEach(function (p) {
      for (var j = 0; j < 6; j++) {
        var a = (j / 6) * 6.283 + Math.random() * 0.5;
        sdHz(m, {
          k: "c",
          x: p[0] + Math.cos(a) * 190,
          y: p[1] + 10 + Math.sin(a) * 140,
          r: 100,
          t: S.w + 0.85,
          A: 0.4,
          dm: 1.1,
          fk: "pill2",
          sk: "seal1",
        });
      }
    });
    pts.forEach(function (p, i) {
      sdHz(m, {
        k: "c",
        x: p[0],
        y: p[1] + 10,
        r: 128,
        t: S.w + i * 0.08,
        A: 0.4,
        dm: 1.3,
        fk: "pill2",
        sk: "seal1",
      });
    });
  } else if (k === "spike") {
    var LA = [m.la];
    sdPeople(m)
      .slice(0, 3)
      .forEach(function (p) {
        var a = Math.atan2(p[1] - m.y, p[0] - m.x);
        if (
          LA.every(function (b) {
            return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) > 0.3;
          })
        )
          LA.push(a);
      });
    if (m.enr) LA.push(m.la + 0.5, m.la - 0.5);
    LA.forEach(function (la) {
      for (i = 0; i < 10; i++) {
        var dd = 90 + i * 80;
        var sx = m.x + Math.cos(la) * dd,
          sy = m.y + 10 + Math.sin(la) * dd * 0.8;
        sdHz(m, { k: "c", x: sx, y: sy, r: 62, t: S.w + i * 0.07, A: 0.5, dm: 0.95, fk: "spike" });
      }
    });
  } else if (k === "pill") {
    for (i = 0, n = Math.round(16 * em); i < n; i++) {
      var p = sdRandPt();
      sdHz(m, {
        k: "c",
        x: p[0],
        y: p[1],
        r: 88,
        t: S.w + Math.random() * 0.7,
        A: 0.5,
        dm: 1.1,
        fk: "pill1",
        sk: "ring",
      });
    }
    var ppl = sdPeople(m);
    ppl.forEach(function (p) {
      sdHz(m, {
        k: "c",
        x: p[0],
        y: p[1] + 10,
        r: 88,
        t: S.w + 0.35,
        A: 0.5,
        dm: 1.1,
        fk: "pill1",
        sk: "ring",
      });
    });
    m.pill2 = 0.95; /* 0.95초 뒤 그때 자리에 한 번 더 (sdAI) */
  } else if (k === "dive") {
    /* 목표를 지나 경기장 끝까지 (막히기 전까지) */
    var L = 0,
      ex = m.x,
      ey = m.y;
    for (var s = 20; s <= 760; s += 20) {
      var nx = m.x + Math.cos(m.la) * s,
        ny = m.y + Math.sin(m.la) * s;
      if (blocked(nx, ny, 30) || !bossInRoom(m, nx, ny)) break;
      L = s;
      ex = nx;
      ey = ny;
    }
    m.dx2 = Math.round(ex);
    m.dy2 = Math.round(ey);
    m.dsx = Math.round(m.x);
    m.dsy = Math.round(m.y);
    sdHz(m, {
      k: "l",
      x: m.x,
      y: m.y,
      a: m.la,
      L: Math.max(80, L),
      w: 120,
      t: S.w,
      A: 0.3,
      dm: 1.4,
      su: 1.0,
    });
  } else if (k === "judg") {
    sdHz(m, { k: "j", x: m.x, y: m.y + 20, r: 175, t: S.w, A: 0.8, dm: 2.6 });
    fx.push({ x: m.x, y: m.y - 220, t: 3.2, s: "천상의 심판! 용 곁 빛의 장막 안으로!", c: "#ffe9a8" });
  }
}
function sdAI(m, dt, pin, d, dx, dy) {
  m.tm -= dt;
  m.gcd -= dt;
  Object.keys(SD_P).forEach(function (k) {
    m["c_" + k] -= dt;
  });
  if (!m.enr && m.hp < m.max * 0.5) {
    m.enr = true;
    m.c_judg = 0;
    fx.push({ x: m.x, y: m.y - 230, t: 2.6, s: "천상의 수호룡이 분노했다!", c: "#ffd27a" });
    shk = Math.max(shk, 10);
  }
  /* 패턴 중 */
  if (m.st !== "idle") {
    var S = SD_P[m.st];
    if (m.st === "dive") {
      if (m.tm > 0) m.lift = Math.min(60, (1 - m.tm / S.w) * 90);
      else {
        var p = Math.min(1, -m.tm / 0.3);
        m.x = m.dsx + (m.dx2 - m.dsx) * p;
        m.y = m.dsy + (m.dy2 - m.dsy) * p;
        m.lift = 60 * (1 - p);
      }
    }
    if (m.st === "pill" && m.pill2 > 0) {
      m.pill2 -= dt;
      if (m.pill2 <= 0)
        sdPeople(m).forEach(function (p) {
          sdHz(m, {
            k: "c",
            x: p[0],
            y: p[1] + 10,
            r: 92,
            t: 0.55,
            A: 0.5,
            dm: 1.1,
            fk: "pill1",
            sk: "ring",
          });
        });
    }
    if (m.tm <= -S.A) {
      var was = m.st;
      m.st = "idle";
      m.lift = 0;
      m.gcd = m.enr ? 0.55 : 0.85;
      /* 분노: 돌진은 두 번 연속, 다른 패턴도 45%는 쉬지 않고 이어서 (2026.12.19 유저 "패턴이 피하기 개쉬움") */
      if (was === "dive" && m.enr && !m.dv2) {
        m.dv2 = 1;
        m.gcd = 0;
        sdForce = sdForce || "dive";
      } else {
        m.dv2 = 0;
        if (m.enr && Math.random() < 0.45) m.gcd = 0.15;
      }
    }
    return;
  }
  if (!pin) {
    /* 아무도 안 노리면 가운데로 돌아감 */
    var hx = SDX - m.x,
      hy = SDY - m.y,
      hd = Math.hypot(hx, hy);
    if (hd > 20) {
      m.vx = (hx / hd) * m.sp;
      m.vy = (hy / hd) * m.sp;
      bossMove(m, dt);
    } else m.vx = m.vy = 0;
    return;
  }
  m.face = dx < 0 ? -1 : 1;
  if (m.gcd <= 0) {
    var k = sdForce;
    sdForce = null;
    if (!k) {
      var can = [];
      if (m.enr && m.c_judg <= 0) can = ["judg"];
      else {
        if (d < 300 && m.c_claw <= 0) can.push("claw", "claw");
        ["beam", "seal", "spike", "pill", "dive"].forEach(function (q) {
          if (m["c_" + q] <= 0) can.push(q);
        });
      }
      k = can.length ? can[Math.floor(Math.random() * can.length)] : null;
    }
    if (k) {
      sdStart(m, k, m.x + dx, m.y + dy);
      return;
    }
  }
  /* 걷기: 가까이 붙음 */
  if (d > 200) {
    m.vx = (dx / d) * m.sp * (m.enr ? 1.2 : 1);
    m.vy = (dy / d) * m.sp * (m.enr ? 1.2 : 1);
    bossMove(m, dt);
  } else m.vx = m.vy = 0;
}
function sdDie(m) {
  sdZ.length = 0;
  sdCorpse = { x: m.x, y: m.y, face: m.face || 1, t: 4, T: 4 };
  SD_PASS = false; /* 다음 판은 재료를 다시 바쳐야 함 */
  if (!m.ghost) {
    fx.push({ x: m.x, y: m.y - 200, t: 3, s: "천상의 수호룡 처치!", c: "#ffe9a8" });
    shk = Math.max(shk, 16);
  }
}

/* ----- 그리기 ----- */
function sdPose(m) {
  var t = performance.now();
  if (m.st && m.st !== "idle") {
    var w = m.tm > 0;
    switch (m.st) {
      case "claw":
        return w ? "crouch" : "low";
      case "beam":
        return w ? "roar" : "beamb";
      case "dive":
        return w ? "fly0" : "fly1";
      case "judg":
        return "guard";
      default:
        return w ? "cast" : "roar";
    }
  }
  if (m.flash > 0.05) return "hurt";
  if (Math.abs(m.vx || 0) + Math.abs(m.vy || 0) > 8) return "m" + (Math.floor(t / 150) & 3);
  return ["i0", "i1", "i2", "i1"][Math.floor(t / 260) & 3];
}
function drawSD(m) {
  if (Math.abs(m.x - P.x) > 1200 || Math.abs(m.y - P.y) > 900) return;
  var k = sdPose(m),
    im = sdIm(k) || sdIm("i0");
  if (!im) return;
  var lift = (m.lift || 0) + (k === "fly0" || k === "fly1" ? Math.sin(performance.now() / 160) * 5 : 0),
    face = m.st && m.st !== "idle" ? (Math.cos(m.la || 0) < 0 ? -1 : 1) : m.face || 1;
  /* 그림자 */
  g.fillStyle = "rgba(20,30,70,.28)";
  g.beginPath();
  g.ellipse(m.x, m.y + 16, 96 - lift * 0.4, 26 - lift * 0.12, 0, 0, 6.283);
  g.fill();
  glow(m.x, m.y - 80 - lift, 170, m.enr ? "255,220,150" : "190,210,255", 0.2);
  var bx = Math.round(m.x),
    by = Math.round(m.y + 22 - lift);
  g.globalAlpha = m.flash > 0 ? 0.6 : 1;
  g.save();
  g.translate(bx, 0);
  if (face < 0) g.scale(-1, 1);
  g.drawImage(im, -Math.round(im.width / 2), by - im.height);
  g.restore();
  g.globalAlpha = 1;
}
/* 바닥: 경고 표시 (플레이어 아래) */
function drawSDFx() {
  if (!sdZ.length && !sdCorpse) return;
  var q = skyZoneAt(P.x, P.y);
  if (q !== SDA) return;
  if (sdCorpse) {
    var c = sdCorpse,
      f = c.t > c.T * 0.66 ? "dead0" : c.t > c.T * 0.33 ? "dead1" : "dead2",
      im = sdIm(f);
    if (im) {
      g.globalAlpha = Math.min(1, c.t / 1.2);
      g.save();
      g.translate(Math.round(c.x), 0);
      if (c.face < 0) g.scale(-1, 1);
      g.drawImage(im, -Math.round(im.width / 2), Math.round(c.y + 24 - im.height));
      g.restore();
      g.globalAlpha = 1;
    }
  }
  sdZ.forEach(function (h) {
    if (h.t <= 0 && h.k !== "l") return;
    var p = Math.max(0, Math.min(1, 1 - h.t / h.T));
    g.save();
    if (h.k === "c") {
      var sk = h.sk && sdIm(h.sk);
      if (sk) {
        var s = (h.r * 2.1) / sk.width;
        g.globalAlpha = 0.35 + 0.5 * p;
        g.drawImage(sk, h.x - (sk.width * s) / 2, h.y - (sk.height * s) / 2, sk.width * s, sk.height * s);
        g.globalAlpha = 1;
      }
      g.fillStyle = "rgba(255,236,170," + (0.1 + 0.22 * p) + ")";
      g.strokeStyle = "rgba(255,240,190,.85)";
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(h.x, h.y, h.r, h.r * 0.55, 0, 0, 6.283);
      g.fill();
      g.stroke();
      g.beginPath();
      g.ellipse(h.x, h.y, h.r * p, h.r * 0.55 * p, 0, 0, 6.283);
      g.fillStyle = "rgba(255,230,150,.22)";
      g.fill();
    } else if (h.k === "l") {
      if (h.t > 0) {
        g.translate(h.x, h.y);
        g.rotate(h.a);
        g.fillStyle = "rgba(255,236,170," + (0.1 + 0.25 * p) + ")";
        g.fillRect(0, -h.w / 2, h.L, h.w);
        g.fillStyle = "rgba(255,240,190,.28)";
        g.fillRect(0, -h.w / 2, h.L * p, h.w);
        g.strokeStyle = "rgba(255,240,190,.8)";
        g.lineWidth = 2;
        g.strokeRect(0, -h.w / 2, h.L, h.w);
      }
    } else if (h.k === "f") {
      g.translate(h.x, h.y);
      g.scale(1, 0.7);
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, h.r, h.a - h.w, h.a + h.w);
      g.closePath();
      g.fillStyle = "rgba(255,236,170," + (0.12 + 0.25 * p) + ")";
      g.fill();
      g.strokeStyle = "rgba(255,240,190,.85)";
      g.lineWidth = 2.5;
      g.stroke();
    } else if (h.k === "j") {
      /* 경기장 전체가 빛남 + 바닥 별의 봉인, 용 둘레 장막은 안전 */
      var se = sdIm("seal");
      if (se) {
        var s2 = 1400 / se.width;
        g.globalAlpha = 0.25 + 0.5 * p;
        g.drawImage(se, SDA.o.x + 1040 - 700, SDA.o.y + 850 - (se.height * s2) / 2, 1400, se.height * s2);
        g.globalAlpha = 1;
      }
      g.fillStyle = "rgba(255,240,180," + 0.08 * p + ")";
      g.fillRect(SDA.o.x, SDA.o.y, SKY_W, SKY_H);
      g.beginPath();
      g.ellipse(h.x, h.y, h.r, h.r * 0.6, 0, 0, 6.283);
      g.fillStyle = "rgba(140,220,255,.25)";
      g.fill();
      g.strokeStyle = "rgba(160,235,255,.95)";
      g.lineWidth = 3;
      g.stroke();
    }
    g.restore();
  });
}
/* 위: 발동 그림 (플레이어 위) */
function drawSDTop() {
  if (skyZoneAt(P.x, P.y) !== SDA) return;
  sdZ.forEach(function (h) {
    if (h.k === "l" && h.tk && h.t <= 0) {
      /* 빛의 숨결 */
      var im = sdIm("beam");
      if (!im) return;
      g.save();
      g.translate(h.x, h.y - 60);
      g.rotate(h.a);
      if (Math.cos(h.a) < 0) g.scale(1, -1);
      g.globalAlpha = Math.min(1, (h.t + h.A) / 0.25);
      g.globalCompositeOperation = "lighter";
      g.drawImage(im, 0, -h.w * 0.75, h.L, h.w * 1.5);
      g.restore();
    }
    if (h.k === "j" && h.t > 0) {
      var dm = sdIm("dome");
      if (dm) {
        var s = (h.r * 2.2) / dm.width;
        g.globalAlpha = 0.55;
        g.drawImage(dm, h.x - (dm.width * s) / 2, h.y + 20 - dm.height * s, dm.width * s, dm.height * s);
        g.globalAlpha = 1;
      }
    }
  });
  sdFx.forEach(function (f) {
    var im = sdIm(f.k);
    if (!im) return;
    var p = 1 - f.t / f.T,
      s = (f.s || 1) * (0.9 + 0.2 * p);
    g.save();
    g.globalAlpha = Math.min(1, (f.t / f.T) * 2.2);
    g.translate(f.x, f.y);
    if (f.fl) g.scale(-1, 1);
    g.drawImage(im, (-im.width * s) / 2, -im.height * s, im.width * s, im.height * s);
    g.restore();
  });
}
/* 여행 안내인: 용암 지대 뒤에 천공의 섬 (유저 2026.12.19 "3번째 차원 텔포 용암 지대 뒤에" → 천공의 섬, 카드 글자는 "두 번째 차원").
   간판·LORE·ENTER 그림 img/ui_t_{s,l,e}_skyi.webp = 유저 그림(tools/cut-travel-dims.py, 예전 make-sky-travel-ui.py 그림은 지움). 도착 = 하피 섬 야영지. MT.sdr 다음이라 boss-sky.js에 둠 */
(function () {
  var q = SKYG[0];
  ZDEST.push({
    n: "천공의 섬",
    r: "사냥터 Lv." + q.lv + "~" + SKYG[SKYG.length - 1].to + " · 보스 Lv." + MT.sdr.lv + " · 입장 Lv.1000",
    lv: q.lv,
    need: 1000,
    x: q.o.x + SKY_IN.x,
    y: q.o.y + SKY_IN.y,
    off: SKY_OPEN ? 0 : 1,
  });
  ZT.push("sky");
  ZQ.push(q.k);
  LORE.push(
    "네 번째 차원. 구름 위에 떠 있는 섬 여섯 곳(하피 · 트렌트 · 구름 정령 · 바람 정령 · 천사 석상 · 아기 수정 용)이 다리로 이어져 있어요. " +
      "수정 용의 둥지 동쪽 끝 차원문으로 천상의 수호룡에게 가요(폭풍의 눈·하늘 보석·고목의 심장·축복의 돌·바람 결정·순풍의 핵 각 2개). 광장 북동쪽 차원의 유적 4시 반 차원문으로도 가요.",
  );
})();
