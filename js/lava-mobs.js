"use strict";
/* 용암 지대 사냥터 6곳 (유저 요청: 성화 제단 둘레 룬 타일 6개 → 사냥터 가는 차원문. 6번째 = 마지막 용암 사신).
   몬스터 Lv.241 · 261 · 281 · 301 · 321 · 341, 종류마다 특기 공격 2개(사신은 3개, 바닥 경고 → 발동) + 모든 공격에 화상(5초).
   모양 = 골렘 유적(nd) 복사 + 용암 색·장식. 아이템은 보류(드랍 없음). 아직 닫힘(LV_OPEN). 그림 = tools/cut-lava-mobs.py → img/lv_<p>_<프레임>.png
   이 파일은 core.js·lava-zone.js·quest-log.js·notice.js 다음, main.js 앞에 로드한다 (최상위에서 ZONES·SZ·MT·QD 등에 넣음) */
var LV_OPEN = 1; /* 열림 (유저 요청 "용암 사냥터 열기"). 0이면 사냥터 5곳·제단 차원문 5개가 닫힘 (용암 지대 자체는 core.js ZONE_OFF.l) */
var LV_BURN_T = 5; /* 화상 지속 시간(초): 1초마다 최대 체력 × bn */
// prettier-ignore
var LVG = [
  { k: "ls", mt: "lslime", p: "ls", o: { x: 11136, y: 0 }, n: "용암 슬라임 지대", lv: 241, tile: [411, 1512], rgb: "255,140,50", tint: "rgba(255,80,20,.2)" },
  { k: "lh", mt: "lhound", p: "lh", o: { x: 11136, y: 1152 }, n: "불꽃 늑대 지대", lv: 261, tile: [293, 1308], rgb: "255,110,40", tint: "rgba(255,60,10,.22)" },
  { k: "lr", mt: "lbeast", p: "lr", o: { x: 11136, y: 2304 }, n: "용암 바위 짐승 지대", lv: 281, tile: [410, 1104], rgb: "255,120,60", tint: "rgba(200,50,20,.24)" },
  { k: "lm", mt: "lgolem", p: "lm", o: { x: 12416, y: 0 }, n: "용암 골렘 지대", lv: 301, tile: [646, 1104], rgb: "255,150,60", tint: "rgba(230,70,10,.26)" },
  { k: "lw", mt: "lgarg", p: "lw", o: { x: 12416, y: 1152 }, n: "불꽃 가고일 지대", lv: 321, tile: [763, 1308], rgb: "255,90,60", tint: "rgba(170,20,30,.28)" },
  { k: "lp", mt: "lreaper", p: "lp", o: { x: 12416, y: 2304 }, n: "용암 사신 지대", lv: 341, to: 370 /* 마지막 사냥터는 30레벨 (유저 2026.12.20) */, tile: [646, 1512], rgb: "255,90,110", tint: "rgba(110,15,55,.3)" },
];
LVG.forEach(function (q) {
  q.to = q.to || q.lv + 19;
});
/* 몬스터 (피해는 유저 요청으로 처음 안의 0.85배 + 화상). bn = 화상 1초 피해(최대 체력 비율) */
// prettier-ignore
var LV_MT = {
  /* 체력은 처음 값의 0.6배 (유저 "용암지대 애들 체력이 개많음, 신화 풀강으로 한세월") */
  lslime: { name: "용암 슬라임", lv: 241, hp: 10200, xp: 3500, g: 460, dmg: 230, sp: 62, ad: 200, th: 40, r: 18, z: "ls" },
  lhound: { name: "불꽃 늑대", lv: 261, hp: 11400, xp: 4000, g: 520, dmg: 242, sp: 90, ad: 230, th: 50, r: 18, z: "lh" },
  lbeast: { name: "용암 바위 짐승", lv: 281, hp: 13200, xp: 4600, g: 590, dmg: 255, sp: 60, ad: 210, th: 56, r: 22, z: "lr" },
  lgolem: { name: "용암 골렘", lv: 301, hp: 15000, xp: 5200, g: 660, dmg: 272, sp: 52, ad: 230, th: 76, r: 24, z: "lm" },
  lgarg: { name: "불꽃 가고일", lv: 321, hp: 16800, xp: 5900, g: 740, dmg: 289, sp: 70, ad: 260, th: 96, r: 24, z: "lw" },
  lreaper: { name: "용암 사신", lv: 341, hp: 18600, xp: 6600, g: 820, dmg: 306, sp: 74, ad: 270, th: 76, r: 22, z: "lp" },
};
/* 특기: k 종류 · T 경고 시간 · A 동작 시간 · cd 쿨타임 · rmin/rmax 거리 · dm 피해 배율 · tf/af 경고·동작 그림
   shot 투사체(pk 그림, ps 속도, hr 맞는 반경) · dive 뛰어올라 목표에 착지(R) · dash 직선 돌진(L 길이, w 폭) · erupt 목표 자리 분출(R) · slam 제자리 내려찍기(R) · breath 앞쪽 직선 불길(L, w) */
// prettier-ignore
var LV_DMG = 0.5; /* 용암 사냥터 몬스터 공격력 배율 (MOB_BAL 공격력에 곱함, 특기·근접 모두, 2026.12.17 유저 "너무 쎔 0.7배" → 2026.12.18 "적정 레벨인데도 많이 아픔" 0.5) */
var LV_BURN_MUL = 0.6; /* 화상 세기 배율 (bn × 0.6, 2026.12.18 같이 낮춤) */
var LV_PROV = 15; /* 용암 몬스터가 맞은 뒤 때린 사람을 쫓는 시간(초), 다른 몬스터는 8 (2026.12.17 유저 "15초로") */
var LVM = {
  lslime: {
    p: "ls",
    bn: 0.006,
    mel: "wind",
    idle: ["i0", "i1", "i2", "i3"],
    s: [
      {
        k: "shot",
        T: 0.6,
        A: 0.25,
        cd: 4.5,
        rmin: 0,
        rmax: 320,
        dm: 0.9,
        tf: "cast",
        af: "wind",
        pk: "lv_ls_proj",
        ps: 240,
        hr: 10,
      },
    ],
  } /* 뛰어올라 덮치기(dive)는 뺌 (2026.12.17 유저 "너무 빡셈") */,
  lhound: {
    p: "lh",
    bn: 0.007,
    mel: "wind",
    idle: ["i0", "i1", "i2", "i3"],
    s: [
      {
        k: "dash",
        T: 0.65,
        A: 0.4,
        cd: 5,
        rmin: 0,
        rmax: 230,
        dm: 1.2,
        L: 250,
        w: 34,
        tf: "wind",
        af: "dash",
      },
      {
        k: "shot",
        T: 0.55,
        A: 0.3,
        cd: 5.5,
        rmin: 0,
        rmax: 320,
        dm: 1.0,
        tf: "cast",
        af: "cast",
        pk: "lv_lh_fire",
        ps: 300,
        hr: 14,
      },
    ],
  },
  lbeast: {
    p: "lr",
    bn: 0.008,
    mel: "wind",
    idle: ["i0", "i1", "i2", "i3"],
    s: [
      {
        k: "dash",
        T: 0.75,
        A: 0.45,
        cd: 5.5,
        rmin: 0,
        rmax: 220,
        dm: 1.3,
        L: 230,
        w: 44,
        tf: "wind",
        af: "dash",
      },
      {
        k: "erupt",
        T: 0.9,
        A: 0.4,
        cd: 6,
        rmin: 0,
        rmax: 280,
        dm: 1.4,
        R: 72,
        tf: "cast",
        af: "cast",
        fk: "lv_lr_erupt",
      },
    ],
  },
  lgolem: {
    p: "lm",
    bn: 0.009,
    mel: "throw",
    idle: ["i0", "i1", "i2", "i3"],
    s: [
      {
        k: "slam",
        T: 0.85,
        A: 0.45,
        cd: 5.5,
        rmin: 0,
        rmax: 100,
        dm: 1.3,
        R: 112,
        tf: "wind",
        af: "land",
        fk: "lv_lm_boom",
      },
      {
        k: "shot",
        T: 0.7,
        A: 0.35,
        cd: 5,
        rmin: 0,
        rmax: 330,
        dm: 1.2,
        tf: "cast",
        af: "throw",
        pk: "lv_lm_proj",
        ps: 220,
        hr: 16,
        bk: "lv_lm_boom",
      },
    ],
  },
  lgarg: {
    p: "lw",
    bn: 0.01,
    mel: "cast",
    idle: ["i1", "i2", "i3", "i2"],
    s: [
      {
        k: "breath",
        T: 0.7,
        A: 0.5,
        cd: 5,
        rmin: 0,
        rmax: 190,
        dm: 1.2,
        L: 210,
        w: 56,
        tf: "cast",
        af: "breath",
        fk: "lv_lw_fire",
      },
      { k: "dive", T: 0.95, A: 0.4, cd: 6.5, rmin: 0, rmax: 280, dm: 1.4, R: 96, tf: "air", af: "land" },
    ],
  },
  lreaper: {
    p: "lp",
    bn: 0.011,
    mel: "swing",
    idle: ["i0", "i1", "i2", "i3"],
    s: [
      {
        k: "dash",
        T: 0.7,
        A: 0.4,
        cd: 5.5,
        rmin: 0,
        rmax: 240,
        dm: 1.3,
        L: 270,
        w: 46,
        tf: "dash0",
        af: "dash",
      },
      {
        k: "slam",
        T: 0.85,
        A: 0.45,
        cd: 6,
        rmin: 0,
        rmax: 110,
        dm: 1.4,
        R: 124,
        tf: "wind",
        af: "land",
        fk: "lv_lp_burst",
      },
      {
        k: "shot",
        T: 0.55,
        A: 0.3,
        cd: 4.5,
        rmin: 0,
        rmax: 330,
        dm: 1.1,
        tf: "wind",
        af: "swing",
        pk: "lv_lp_proj",
        ps: 300,
        hr: 14,
        bk: "lv_lp_boom",
      },
    ],
  },
};
var LV_SWAP = {
  rn_crys: "rn_stal",
  rn_rock: "rn_rock2",
}; /* 골렘 유적 장식 중 용암에 안 어울리는 것: 수정 → 석순, 이끼 바위 → 회색 바위 */
/* 투사체 그림 접두사(lv_<p>) → 빛 색 · 날아가는 방향으로 돌리는 투사체 그림 → 그림 각도 보정 (천공의 섬 sky-mobs.js도 여기에 넣음) */
var LV_KRGB = {},
  LV_KDIR = { lv_lh_fire: 0, lv_lp_proj: 0 };
var LVZ = {} /* 구역 id → LVG 줄 */,
  lvFx = []; /* 잠깐 보이는 그림 {k, x, y, t, T, a(회전), sx(가로 배율), c(가운데 기준)} */
(function () {
  /* 그림 */
  var FR = {
    ls: ["air", "cast", "hurt", "land", "proj", "wind"],
    lh: ["cast", "dash", "fire", "hurt", "wind"],
    lr: ["cast", "dash", "erupt", "hurt", "wind"],
    lm: ["boom", "cast", "hurt", "land", "proj", "throw", "wind"],
    lw: ["air", "breath", "cast", "fire", "hurt", "land", "proj"],
    lp: ["boom", "burst", "dash", "dash0", "hurt", "land", "proj", "swing", "wind"],
  };
  Object.keys(FR).forEach(function (p) {
    FR[p].concat(["i0", "i1", "i2", "i3", "m0", "m1", "m2", "m3", "d0", "d1"]).forEach(function (f) {
      var k = "lv_" + p + "_" + f,
        im = new Image();
      im.src = "img/" + k + ".png";
      IMG[k] = im;
    });
  });
  /* 골렘 유적(nd) 장식 원본: nd 구역 안의 나무(석주·수정·바위)·바닥 장식 */
  var inND = function (t) {
    return t[0] >= GLD.x && t[0] < GLD.x + NZ_W && t[1] >= GLD.y && t[1] < GLD.y + NZ_H;
  };
  var nt = trees.filter(inND),
    nd = DEC.filter(inND);
  LVG.forEach(function (q, qi) {
    var o = q.o,
      ox = o.x - GLD.x,
      oy = o.y - GLD.y;
    LVZ[q.k] = q;
    MT[q.mt] = LV_MT[q.mt];
    MT[q.mt].span = q.to - q.lv;
    ZONES.push({
      id: q.k,
      x: o.x,
      y: o.y,
      w: NZ_W,
      h: NZ_H,
      i: 0,
      walk: [{ x: o.x + 32, y: o.y + 32, w: NZ_W - 64, h: NZ_H - 64 }],
    });
    SZ[q.k] = { x: o.x + 48, y: o.y + 48, w: 832 + NZ_BX, h: 736 + NZ_BY };
    CAMPS[q.k] = { x: o.x + 48, y: o.y + 48, w: 200, h: NZ_H - 96 };
    GL_TINT[q.k] = q.tint;
    nt.forEach(function (t) {
      trees.push([t[0] + ox, t[1] + oy, LV_SWAP[t[2]] || t[2], t[3], t[4]]);
    });
    nd.forEach(function (d) {
      DEC.push([d[0] + ox, d[1] + oy, LV_SWAP[d[2]] || d[2]]);
    });
    /* 용암 웅덩이·바위 장식 (충돌 없음): 정해진 순서의 의사 난수, 나무·야영지·포탈 근처는 피함 */
    var s = 7919 * (qi + 3),
      n = 0,
      tries = 0;
    function rr() {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    }
    while (n < 8 && tries++ < 400) {
      var x = o.x + 360 + rr() * (NZ_W - 460),
        y = o.y + 110 + rr() * (NZ_H - 200),
        ok = true;
      for (var i = 0; i < trees.length && ok; i++)
        if (Math.abs(trees[i][0] - x) < 80 && Math.abs(trees[i][1] - y) < 60) ok = false;
      for (i = DEC.length - 1; i >= 0 && ok; i--) {
        var dd = DEC[i];
        if (
          typeof dd[2] === "string" &&
          dd[2].indexOf("lv_") === 0 &&
          Math.abs(dd[0] - x) < 170 &&
          Math.abs(dd[1] - y) < 120
        )
          ok = false;
        if (dd[0] < o.x) break;
      }
      if (Math.abs(x - (o.x + NZ_W - 70)) < 120 && Math.abs(y - (o.y + 416)) < 90) ok = false;
      if (!ok) continue;
      DEC.push([Math.round(x), Math.round(y), "lv_" + q.p + "_d" + (n & 1)]);
      n++;
    }
  });
  if (!LV_OPEN)
    LVG.forEach(function (q) {
      ZONE_OFF[q.k] = 1;
    });
  /* 성화 제단 룬 타일 → 차원문 (용암 지대 좌표 LZX/LZY) + 각 사냥터 귀환 차원문 */
  LVG.forEach(function (q) {
    PORTALS.push(
      {
        x: LZX + q.tile[0],
        y: LZY + q.tile[1],
        l: q.n + "으로",
        t: q.n,
        lv: "Lv." + q.lv + "~" + q.to,
        c: "r",
        off: LV_OPEN ? 0 : 1,
        to: [q.o.x + 120, q.o.y + 420, q.n],
      },
      {
        x: q.o.x + 76,
        y: q.o.y + 400,
        l: "용암 제단으로",
        t: "귀환",
        c: "r",
        to: [LZX + q.tile[0] + (q.tile[0] < 528 ? 46 : -46), LZY + q.tile[1] + 30, "용암 지대 · 성화 제단"],
      },
    );
  });
  /* 퀘스트: 처치 수 10·25·40·30(반복), 보상 = 처치 수 × 경험치 0.5 · 골드 0.8 */
  // prettier-ignore
  var QT = {
    ls: [["끓어오르는 젤리", "용암 슬라임 토벌", "녹아내린 대지", "끝없는 용암 (반복)"], "용암 탐험가 이그나", "gorman", "hue-rotate(-25deg) saturate(1.5)", "탐험가 퀘스트"],
    lh: [["불꽃 발자국", "늑대 무리 사냥", "불꽃 우두머리", "끝없는 사냥 (반복)"], "불꽃 사냥꾼 로크", "brak", "hue-rotate(-40deg) saturate(1.6)", "사냥꾼 퀘스트"],
    lr: [["흔들리는 바위", "바위 짐승 토벌", "협곡의 포식자", "끝없는 분출 (반복)"], "광맥 탐사가 벨라", "ethan", "hue-rotate(-60deg) saturate(1.3)", "탐사가 퀘스트"],
    lm: [["타오르는 거인", "용암 골렘 파괴", "화산의 심장", "끝없는 파괴 (반복)"], "화산 대장장이 하르크", "brak", "hue-rotate(-15deg) saturate(1.8) brightness(.9)", "대장장이 퀘스트"],
    lw: [["날개 달린 불꽃", "가고일 사냥", "첨탑의 수호자", "끝없는 화염 (반복)"], "화염 감시자 세린", "ethan", "hue-rotate(-90deg) saturate(1.5)", "감시자 퀘스트"],
    lp: [["낫을 든 그림자", "용암 사신 사냥", "죽음의 불꽃", "끝없는 심판 (반복)"], "망자 사냥꾼 카엘", "ethan", "hue-rotate(-30deg) saturate(.7) brightness(.85)", "망자 사냥꾼 퀘스트"],
  };
  LVG.forEach(function (q) {
    var m = LV_MT[q.mt],
      a = QT[q.k];
    QD[q.k] = {
      list: [10, 25, 40, 30].map(function (n, i) {
        return { t: a[0][i], n: n, g: Math.round(n * m.g * 0.8), x: Math.round(n * m.xp * 0.5) };
      }),
      mon: [q.mt],
      lbl: q.n.replace(" 지대", "") + " (용암 지대)",
      title: a[4],
      off: LV_OPEN ? 0 : 1,
    };
    QPK[q.k] = [q.k + "i", q.k + "k"];
    P[q.k + "i"] = 0;
    P[q.k + "k"] = 0;
    NPCS.push({
      k: q.k,
      x: q.o.x + 184,
      y: q.o.y + 310,
      pre: a[2],
      name: a[1],
      lbl: a[1] + "와 대화 (F)",
      tint: a[3],
    });
    if (typeof QL_LV !== "undefined") {
      QL_LV[q.k] = q.lv;
      QL_ZN[q.k] = q.n;
    }
    if (typeof NT_ZN !== "undefined") NT_ZN[q.k] = q.n + " (Lv." + q.lv + "~" + q.to + ")";
  });
})();
function lvLabel(id) {
  var q = LVZ[id];
  return P.safe ? q.n + " 야영지 (안전지대)" : q.n + " (Lv." + q.lv + "~" + q.to + ")";
}
/* 몬스터의 사냥터 줄 (용암 LVZ · 천공의 섬 SKYZ · 산·바다 DFZ) */
function lvQ(m) {
  var z = MT[m.type] && MT[m.type].z;
  return LVZ[z] || (typeof SKYZ !== "undefined" && SKYZ[z]) || (typeof DFZ !== "undefined" && DFZ[z]) || {};
}
function lvRGB(m) {
  return lvQ(m).rgb || "255,120,50";
}
function lvBurn(m) {
  return (LVM[m.type] && LVM[m.type].bn) || 0;
}

/* ---------- 화상 (플레이어) ---------- */
function applyBurn(p) {
  if (P.dead || (typeof DEV !== "undefined" && DEV.god)) return;
  if (setBon("bi")) return; /* 불꽃 군주 세트 3개: 화상 면역 */
  p = Math.max(0, Math.min(0.05, (+p || 0) * LV_BURN_MUL));
  if (!p) return;
  if (!(P.burn > 0)) {
    fx.push({ x: P.x, y: P.y - 44, t: 1.1, s: "화상! " + LV_BURN_T + "초", c: "#ffa050" });
    P.btk = 1;
    P.bp = 0;
  }
  P.burn = LV_BURN_T + 0.05;
  P.bp = Math.max(P.bp || 0, p);
}
function lvBurnTick(dt) {
  if (!(P.burn > 0)) return;
  if (P.dead) {
    P.burn = 0;
    return;
  }
  P.burn -= dt;
  P.btk -= dt;
  if (P.btk <= 0) {
    P.btk += 1;
    var n = Math.max(1, Math.round(P.max * (P.bp || 0)));
    P.hp -= n;
    P.nd = 0;
    P.hfx = Math.max(P.hfx, 0.5);
    fx.push({ x: P.x + rnd(-8, 8), y: P.y - 22, t: 0.6, s: "-" + n, c: "#ffa040" });
    if (P.hp <= 0) {
      P.burn = 0;
      die();
      return;
    }
  }
  if (P.burn <= 0) P.burn = 0;
}
/* 화상 그림 (유저 2026.12.19 "화상 이펙트가 안 보임" → 분출 그림을 몸에 얹었더니 "조잡함" → 다시 그림):
   발밑 주황 빛 + 몸 둘레에서 피어오르는 작은 불꽃 혀(노랑 → 주황 → 빨강, 밝게 겹침) + 튀는 불씨 */
function lvDrawBurn(x, y) {
  var t = performance.now() / 1000,
    i;
  g.save();
  g.globalCompositeOperation = "lighter";
  /* 발밑 빛 */
  var pu = 0.8 + 0.2 * Math.sin(t * 9),
    gr = g.createRadialGradient(x, y + 8, 2, x, y + 8, 22);
  gr.addColorStop(0, "rgba(255,150,50," + 0.45 * pu + ")");
  gr.addColorStop(1, "rgba(255,60,10,0)");
  g.fillStyle = gr;
  g.beginPath();
  g.ellipse(x, y + 8, 22, 9, 0, 0, 6.283);
  g.fill();
  /* 불꽃 혀: 몸 둘레 여섯 자리에서 차례로 피어올라 작아짐 */
  for (i = 0; i < 6; i++) {
    var ph = (t * 1.6 + i / 6) % 1,
      side = i % 2 ? 1 : -1,
      bx = x + side * (5 + ((i * 7) % 6)) + Math.sin(t * 6 + i) * 1.5,
      by = y + 6 - (i % 3) * 9 - ph * 20,
      s = (1 - ph) * (i % 3 === 0 ? 1.15 : 0.85),
      w = 5.5 * s,
      h = 15 * s;
    if (s <= 0.05) continue;
    var lg = g.createLinearGradient(bx, by, bx, by - h);
    lg.addColorStop(0, "rgba(255,90,20," + 0.75 * (1 - ph) + ")");
    lg.addColorStop(0.55, "rgba(255,170,40," + 0.8 * (1 - ph) + ")");
    lg.addColorStop(1, "rgba(255,240,150,0)");
    g.fillStyle = lg;
    g.beginPath();
    g.moveTo(bx - w, by);
    g.quadraticCurveTo(bx - w * 0.9, by - h * 0.55, bx + side * 1.5, by - h);
    g.quadraticCurveTo(bx + w * 0.9, by - h * 0.55, bx + w, by);
    g.quadraticCurveTo(bx, by + w * 0.7, bx - w, by);
    g.fill();
  }
  /* 불씨 */
  for (i = 0; i < 5; i++) {
    var e = (t * 0.9 + i * 0.21) % 1;
    g.fillStyle = "rgba(255," + (200 - Math.round(e * 120)) + ",60," + (1 - e) + ")";
    g.fillRect(Math.round(x + Math.sin(i * 2.4 + t * 2) * 11), Math.round(y - 4 - e * 40), 2, 2);
  }
  g.restore();
}

/* ---------- 특기 공격 ---------- */
/* 내 캐릭터가 맞으면 피해 + 화상 (회피·무적이면 화상도 없음) */
function lvHurtMe(dmg, bn, sl, su) {
  if (P.safe || P.dead) return;
  var h0 = P.hp;
  hurt(dmg);
  if (P.hp < h0 && !P.dead) {
    if (bn) applyBurn(bn);
    if (sl) applySlow(sl); /* 천공의 섬: 트렌트 가시 둔화 */
    if (su) applyStun(su); /* 구름 정령 회오리 기절 */
  }
}
/* 원격 플레이어 중 test(x, y)가 참인 사람에게 피해 (src = 맞는 쪽 화면에서 다시 확인할 범위) */
function lvHitOthers(test, dmg, bn, src, sl, su) {
  if (!NET.online) return;
  var now = performance.now();
  Object.keys(others).forEach(function (id) {
    var o = others[id];
    if (o.dead || o.safe || now - o.last > 3000) return;
    if (test(netPX(o), netPY(o))) netHurt(o, dmg, sl || 0, src, bn, su);
  });
}
function lvInLine(px, py, x, y, a, L, w) {
  var ux = Math.cos(a),
    uy = Math.sin(a),
    rx = px - x,
    ry = py - y,
    t = rx * ux + ry * uy,
    s = Math.abs(-rx * uy + ry * ux);
  return t > -10 && t < L + P.r && s < w / 2 + P.r;
}
function lvAddFx(k, x, y, T, o) {
  var f = { k: k, x: x, y: y, t: T, T: T };
  if (o) for (var key in o) f[key] = o[key];
  lvFx.push(f);
}
/* 발동: host면 피해·투사체, 아니면 그림만 */
function lvFire(m, S, host) {
  var L = LVM[m.type],
    dmg = Math.round(m.dmg * S.dm),
    bn = L.bn,
    rgb = lvRGB(m);
  if (S.k === "shot") {
    if (!host) return;
    var sn = S.n || 1;
    for (var si = 0; si < sn; si++) {
      var sa = m.la + (sn > 1 ? (si - (sn - 1) / 2) * (S.spr || 0.3) : 0) /* 부채꼴 여러 발 */,
        vx = Math.cos(sa) * S.ps,
        vy = Math.sin(sa) * S.ps,
        sy = m.y - 10;
      lvShot(m, S, vx, vy, sy, dmg, bn);
    }
    return;
  }
  if (S.k === "rain") {
    /* 목표 둘레 여러 곳에 동시에 떨어짐 (자리는 lx·ly로 정해져서 다른 화면도 같음) */
    var pts = lvRainPts(m, S),
      hitMe = false;
    pts.forEach(function (pt) {
      rings.push({ x: pt[0], y: pt[1], r: S.R, t: 0.45, T: 0.45, c: rgb });
      if (S.fk) lvAddFx(S.fk, pt[0], pt[1] + 6, 0.6);
      if (inEll(P.x, P.y + 12, pt[0], pt[1], S.R, S.R * 0.55)) hitMe = true;
    });
    if (host) {
      if (hitMe) lvHurtMe(dmg, bn, S.sl, S.su);
      lvHitOthers(
        function (x, y) {
          return pts.some(function (pt) {
            return inEll(x, y + 12, pt[0], pt[1], S.R, S.R * 0.55);
          });
        },
        dmg,
        bn,
        null,
        S.sl,
        S.su,
      );
    }
    return;
  }
  lvFire2(m, S, host, dmg, bn, rgb);
}
function lvShot(m, S, vx, vy, sy, dmg, bn) {
  shots.push({
    x: m.x,
    y: sy,
    vx: vx,
    vy: vy,
    t: 1.5,
    dmg: dmg,
    net: 1,
    k: S.pk,
    bn: bn,
    hr: S.hr,
    bk: S.bk,
  });
  if (NET.online)
    netQ.s.push({
      x: Math.round(m.x),
      y: Math.round(sy),
      vx: Math.round(vx),
      vy: Math.round(vy),
      dmg: dmg,
      k: S.pk,
      bn: bn,
      hr: S.hr,
      bk: S.bk,
    });
}
/* rain 자리: 목표 자리 + 둘레 (n-1)곳 */
function lvRainPts(m, S) {
  var pts = [[m.lx, m.ly + 10]],
    a0 = ((m.lx * 7 + m.ly * 13) % 628) / 100,
    z = m.z;
  for (var i = 1; i < S.n; i++) {
    var a = a0 + ((i - 1) * 6.283) / (S.n - 1);
    pts.push([
      Math.max(z.x, Math.min(z.x + z.w, m.lx + Math.cos(a) * S.d)),
      Math.max(z.y, Math.min(z.y + z.h, m.ly + 10 + Math.sin(a) * S.d * 0.6)),
    ]);
  }
  return pts;
}
function lvFire2(m, S, host, dmg, bn, rgb) {
  var cx, cy, R;
  if (S.k === "slam" || S.k === "erupt" || S.k === "dive") {
    R = S.R;
    cx = S.k === "slam" ? m.x : m.lx;
    cy = (S.k === "slam" ? m.y : m.ly) + 10;
    rings.push({ x: cx, y: cy, r: R, t: 0.45, T: 0.45, c: rgb });
    if (S.fk) lvAddFx(S.fk, cx, cy + 6, 0.55);
    if (S.k === "dive") {
      m.x = m.lx;
      m.y = m.ly;
    }
    if (host) {
      if (inEll(P.x, P.y + 12, cx, cy, R, R * 0.55)) lvHurtMe(dmg, bn, S.sl, S.su);
      lvHitOthers(
        function (x, y) {
          return inEll(x, y + 12, cx, cy, R, R * 0.55);
        },
        dmg,
        bn,
        { ax: cx, ay: cy, rx: R, ry: R * 0.55 },
        S.sl,
        S.su,
      );
    }
    return;
  }
  /* dash · breath: 직선 */
  var x0 = m.x,
    y0 = m.y,
    a = m.la,
    Ln = S.L,
    w = S.w;
  if (S.k === "breath") {
    x0 += Math.cos(a) * 14;
    lvAddFx(S.fk, x0, y0 - 18, 0.5, { a: a, sx: Ln / ((IMG[S.fk] && IMG[S.fk].width) || 103), c: 1 });
  }
  if (host) {
    if (lvInLine(P.x, P.y, x0, y0, a, Ln, w)) lvHurtMe(dmg, bn, S.sl, S.su);
    lvHitOthers(
      function (x, y) {
        return lvInLine(x, y, x0, y0, a, Ln, w);
      },
      dmg,
      bn,
      null,
      S.sl,
      S.su,
    );
  }
}
/* 호스트 AI: 특기 중이면 움직임까지 맡고 true. 아니면 쓸 수 있는 특기를 시작(true)하거나 false(보통 쫓기·근접 공격) */
function lvAI(m, dt, tg, pin, d, dx, dy) {
  var L = LVM[m.type];
  if (!m.lcd) {
    m.lcd = L.s.map(function () {
      return rnd(1, 3);
    });
    m.lg = 0;
  }
  if (m.lk) {
    var S = L.s[m.lk - 1],
      z = m.z;
    m.lt -= dt;
    m.vx = 0;
    m.vy = 0;
    if (S.k === "dive" && m.lt > 0) {
      var r = Math.max(0.05, m.lt);
      m.x += (m.lx - m.x) * Math.min(1, dt / r);
      m.y += (m.ly - m.y) * Math.min(1, dt / r);
    }
    if (!m.lf && m.lt <= 0) {
      m.lf = 1;
      lvFire(m, S, true);
    }
    if (S.k === "dash" && m.lt <= 0 && m.lt > -S.A) {
      var sp = S.L / S.A,
        nx = m.x + Math.cos(m.la) * sp * dt,
        ny = m.y + Math.sin(m.la) * sp * dt;
      m.vx = Math.cos(m.la) * sp;
      m.vy = Math.sin(m.la) * sp;
      if (nx > z.x && nx < z.x + z.w && ny > z.y && ny < z.y + z.h && !mobBlocked(nx, ny, m.r)) {
        m.x = nx;
        m.y = ny;
      } else m.lt = Math.min(m.lt, -S.A + 0.05);
    }
    if (m.lt <= -S.A) {
      m.lk = 0;
      m.vx = 0;
      m.vy = 0;
      m.lg = rnd(1, 1.8);
      m.cd = Math.max(m.cd, 0.6);
    }
    return true;
  }
  for (var i = 0; i < m.lcd.length; i++) m.lcd[i] -= dt;
  m.lg -= dt;
  if (!pin || !tg || m.lg > 0 || m.atk > 0) return false;
  var order = L.s.map(function (_, i) {
    return i;
  });
  for (var oi = order.length - 1; oi > 0; oi--) {
    var oj = Math.floor(Math.random() * (oi + 1)),
      ot = order[oi];
    order[oi] = order[oj];
    order[oj] = ot;
  }
  for (var j = 0; j < order.length; j++) {
    var k = order[j],
      s = L.s[k];
    if (!s || m.lcd[k] > 0 || d < s.rmin || d > s.rmax) continue;
    var tx = m.x + dx,
      ty = m.y + dy;
    if (s.k === "dive" || s.k === "erupt" || s.k === "rain") {
      var zz = m.z;
      tx = Math.max(zz.x + 20, Math.min(zz.x + zz.w - 20, tx));
      ty = Math.max(zz.y + 20, Math.min(zz.y + zz.h - 20, ty));
      if (s.k === "dive" && mobBlocked(tx, ty, m.r)) continue;
    }
    m.lk = k + 1;
    m.lt = s.T;
    m.lf = 0;
    m.lx = Math.round(tx); /* 다른 화면도 같은 자리(rain)가 되게 정수로 */
    m.ly = Math.round(ty);
    m.la = Math.atan2(dy, dx);
    m.lcd[k] = s.cd * rnd(0.85, 1.15);
    m.vx = 0;
    m.vy = 0;
    return true;
  }
  return false;
}
/* 호스트가 아닌 화면: 받은 특기 상태로 시간만 흘리고 발동 그림 */
function lvMirror(m, dt) {
  if (!m.lk) return;
  var S = LVM[m.type].s[m.lk - 1];
  if (!S) {
    m.lk = 0;
    return;
  }
  m.lt -= dt;
  if (!m.lf && m.lt <= 0) {
    m.lf = 1;
    var sx = m.x,
      sy = m.y;
    lvFire(m, S, false);
    if (S.k === "dive") {
      m.x = sx; /* 위치는 받은 값으로 따라감 */
      m.y = sy;
    }
  }
  if (m.lt <= -S.A) m.lk = 0;
}
/* 받은 몬스터 상태 [.., lk, lt, lx, ly, la×100] (net.js) */
function lvApply(m, e) {
  if (!LVM[m.type]) return;
  var nk = e.length > 10 ? e[10] | 0 : 0;
  if (!nk) {
    if (m.lk && m.lt > 0) m.lk = 0; /* 호스트에서 끝났거나 취소됨 */
    return;
  }
  var lt = +e[11] || 0;
  if (nk !== m.lk || lt > (m.lt || 0) + 0.5 || !m.lk) {
    m.lf = lt <= 0 ? 1 : 0; /* 이미 지난 발동은 다시 그리지 않음 */
    m.lt = lt;
  }
  m.lk = nk;
  m.lx = +e[12] || 0;
  m.ly = +e[13] || 0;
  m.la = (+e[14] || 0) / 100;
}
function lvSnap(m, r) {
  if (m.lk)
    r.push(
      m.lk,
      Math.round((m.lt || 0) * 100) / 100,
      Math.round(m.lx || 0),
      Math.round(m.ly || 0),
      Math.round((m.la || 0) * 100),
    );
  return r;
}

/* ---------- 그리기 ---------- */
/* 바닥 경고 (drawExtras: 몬스터·플레이어보다 아래) */
function lvDrawTele() {
  mobs.forEach(function (m) {
    if (!m.lk || !(m.lt > 0) || m.dead) return;
    if (Math.abs(m.x - CCX) > 600 || Math.abs(m.y - CCY) > 420) return;
    var S = LVM[m.type] && LVM[m.type].s[m.lk - 1];
    if (!S) return;
    var p = Math.max(0, Math.min(1, 1 - m.lt / S.T)),
      c = lvRGB(m),
      cs = "rgba(" + c + ",";
    g.save();
    if (S.k === "rain") {
      lvRainPts(m, S).forEach(function (pt) {
        g.fillStyle = cs + (0.14 + 0.18 * p) + ")";
        g.beginPath();
        g.ellipse(pt[0], pt[1], S.R, S.R * 0.55, 0, 0, 6.28);
        g.fill();
        g.strokeStyle = cs + ".9)";
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(pt[0], pt[1], S.R * p, S.R * p * 0.55, 0, 0, 6.28);
        g.stroke();
        g.strokeStyle = cs + ".55)";
        g.beginPath();
        g.ellipse(pt[0], pt[1], S.R, S.R * 0.55, 0, 0, 6.28);
        g.stroke();
      });
    } else if (S.k === "slam" || S.k === "erupt" || S.k === "dive") {
      var cx = S.k === "slam" ? m.x : m.lx,
        cy = (S.k === "slam" ? m.y : m.ly) + 10,
        R = S.R;
      g.fillStyle = cs + (0.12 + 0.16 * p) + ")";
      g.beginPath();
      g.ellipse(cx, cy, R, R * 0.55, 0, 0, 6.28);
      g.fill();
      g.strokeStyle = cs + ".85)";
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(cx, cy, R * p, R * p * 0.55, 0, 0, 6.28);
      g.stroke();
      g.strokeStyle = cs + ".5)";
      g.beginPath();
      g.ellipse(cx, cy, R, R * 0.55, 0, 0, 6.28);
      g.stroke();
    } else if (S.k === "dash" || S.k === "breath") {
      g.translate(m.x, m.y + 6);
      g.rotate(m.la);
      g.fillStyle = cs + (0.12 + 0.14 * p) + ")";
      g.fillRect(0, -S.w / 2, S.L, S.w);
      g.fillStyle = cs + (0.18 + 0.2 * p) + ")";
      g.fillRect(0, -S.w / 2, S.L * p, S.w);
      g.strokeStyle = cs + ".6)";
      g.lineWidth = 1.5;
      g.strokeRect(0, -S.w / 2, S.L, S.w);
    } else if (S.k === "shot") {
      g.translate(m.x, m.y - 4);
      g.rotate(m.la);
      g.strokeStyle = cs + (0.25 + 0.4 * p) + ")";
      g.setLineDash([6, 5]);
      g.lineWidth = 2;
      var sn = S.n || 1;
      for (var si = 0; si < sn; si++) {
        var sa = sn > 1 ? (si - (sn - 1) / 2) * (S.spr || 0.3) : 0;
        g.beginPath();
        g.moveTo(Math.cos(sa) * 10, Math.sin(sa) * 10);
        g.lineTo(Math.cos(sa) * 150, Math.sin(sa) * 150);
        g.stroke();
      }
      g.setLineDash([]);
    }
    g.restore();
  });
}
/* 동작 그림: 글자 하나면 그대로, 목록이면 진행 정도(0~1)로 차례로 */
function lvSeq(f, p) {
  return typeof f === "string" ? f : f[Math.max(0, Math.min(f.length - 1, Math.floor(p * f.length)))];
}
function lvDrawMob(m) {
  if (m.nid0 === undefined) m.nid0 = Math.floor(Math.random() * 6);
  var L = LVM[m.type],
    t = performance.now(),
    S = m.lk ? L.s[m.lk - 1] : null,
    mv = Math.abs(m.vx) + Math.abs(m.vy) > 8,
    face = m.vx < -2 ? -1 : m.vx > 2 ? 1 : P.x < m.x ? -1 : 1,
    key,
    lift = 0;
  if (S && (S.k === "dash" || S.k === "breath" || S.k === "shot")) face = Math.cos(m.la || 0) < 0 ? -1 : 1;
  if (S && (S.k === "dive" || S.k === "rain" || S.k === "erupt")) face = m.lx < m.x ? -1 : 1;
  if (S && m.lt > 0) {
    key = lvSeq(S.tf, 1 - m.lt / S.T);
    if (S.k === "dive" && !S.nl) lift = Math.sin(Math.max(0, Math.min(1, 1 - m.lt / S.T)) * Math.PI) * 46;
  } else if (S && m.lt > -S.A) key = lvSeq(S.af, -m.lt / S.A);
  else if (m.atk > 0) key = lvSeq(L.mel, 1 - m.atk / 0.4);
  else if (m.flash > 0) key = "hurt";
  else if (mv && L.mv) key = L.mv[Math.floor(t / (L.mf || 95) + m.nid0) % L.mv.length];
  else if (mv) key = "m" + (Math.floor(t / 110 + m.x / 31) & 3);
  else key = L.idle[Math.floor(t / (L.if || 190) + m.x / 29) % L.idle.length];
  var im = IMG["lv_" + L.p + "_" + key];
  if (!im || !im.complete || !im.naturalWidth) im = IMG["lv_" + L.p + "_" + (L.mv ? "m0" : "i0")];
  if (!im || !im.complete || !im.naturalWidth) return;
  m.lface = face;
  var bx = Math.round(m.x),
    by = Math.round(m.y + 12 - lift);
  glow(m.x, m.y - m.th * 0.4, 30 + m.th * 0.4, lvRGB(m), 0.16);
  g.globalAlpha = m.flash > 0 ? 0.55 : 1;
  if (face < 0) {
    g.save();
    g.translate(bx, 0);
    g.scale(-1, 1);
    g.drawImage(im, -Math.round(im.width / 2), by - im.height);
    g.restore();
  } else g.drawImage(im, Math.round(bx - im.width / 2), by - im.height);
  g.globalAlpha = 1;
}
/* 발동 그림 (몬스터 위, 플레이어 아래) */
function lvDrawFx(dt) {
  lvFx.forEach(function (f) {
    var im = IMG[f.sq ? f.k + lvSeq(f.sq, (1 - f.t / f.T) * 1.35) : f.k];
    if (!im || !im.complete || !im.naturalWidth) return;
    var p = 1 - f.t / f.T;
    if (f.sq) {
      /* 쓰러지는 모습 (크기 그대로) */
      g.save();
      g.globalAlpha = Math.min(1, (f.t / f.T) * 3.5);
      g.translate(Math.round(f.x), Math.round(f.y));
      if (f.fl) g.scale(-1, 1);
      if (f.sc) g.scale(f.sc, f.sc);
      g.drawImage(im, -Math.round(im.width / 2), -im.height);
      g.restore();
      return;
    }
    g.save();
    g.globalAlpha = Math.min(1, (f.t / f.T) * 2.2);
    g.translate(f.x, f.y);
    if (f.a !== undefined) {
      g.rotate(f.a);
      if (Math.cos(f.a) < 0) g.scale(1, -1); /* 거꾸로 서지 않게 */
      var sx = f.sx || 1;
      g.drawImage(im, 0, -im.height / 2, im.width * sx, im.height);
    } else {
      var sc = 0.85 + 0.25 * p;
      g.drawImage(im, (-im.width * sc) / 2, -im.height * sc, im.width * sc, im.height * sc);
    }
    g.restore();
  });
}
function lvTickFx(dt) {
  for (var i = lvFx.length - 1; i >= 0; i--) {
    lvFx[i].t -= dt;
    if (lvFx[i].t <= 0) lvFx.splice(i, 1);
  }
}
/* 투사체 그림 (shots에 k가 있으면) */
function lvDrawShot(s) {
  var im = IMG[s.k];
  if (!im || !im.complete || !im.naturalWidth) return false;
  glow(s.x, s.y, 26, LV_KRGB[s.k.substr(3, 2)] || "255,130,40", 0.35);
  g.save();
  g.translate(s.x, s.y);
  var off = LV_KDIR[s.k],
    dir = off !== undefined; /* 앞쪽이 있는 투사체: 날아가는 방향으로 */
  if (!dir) g.rotate(performance.now() / 160);
  else {
    g.rotate(Math.atan2(s.vy, s.vx) + off);
    if (!off && s.vx < 0) g.scale(1, -1);
  }
  var sc = dir ? 0.7 : 0.6;
  g.drawImage(im, (-im.width * sc) / 2, (-im.height * sc) / 2, im.width * sc, im.height * sc);
  g.restore();
  return true;
}
/* 투사체가 내게 맞았을 때 */
function lvShotHit(s) {
  if (s.bk) lvAddFx(s.bk, s.x, s.y + 20, 0.4);
  else
    rings.push({ x: s.x, y: s.y + 8, r: 26, t: 0.3, T: 0.3, c: LV_KRGB[s.k.substr(3, 2)] || "255,140,50" });
  var h0 = P.hp;
  hurt(s.dmg);
  if (s.bn && P.hp < h0 && !P.dead) applyBurn(s.bn);
}
/* 야영지 불빛 */
function lvCampFx(fl) {
  LVG.forEach(function (q) {
    glow(q.o.x + 224, q.o.y + 322, 54 * fl, q.rgb, 0.3);
    glow(q.o.x + 224, q.o.y + 490, 54 * fl, q.rgb, 0.3);
  });
}

/* 쓰러지는 그림이 있는 몬스터(d0~d3): 처치 때 연기 대신 쓰러지는 모습 (거꾸로 된 숲 · 별빛 도서관) */
var lvPfx0 = pfx;
pfx = function (k, x, y, o) {
  if (LV_DEAD && k === "poof") {
    var m = LV_DEAD;
    LV_DEAD = null;
    var L = LVM[m.type];
    lvAddFx("lv_" + L.p + "_", m.x, m.y + 12, 0.75, {
      sq: ["d0", "d1", "d2", "d3"],
      fl: (m.lface || 1) < 0,
      sc: m.elite ? 1.18 : 0,
    });
    return;
  }
  return lvPfx0(k, x, y, o);
};
var LV_DEAD = null,
  lvMobDie0 = mobDie;
mobDie = function (m, ext) {
  LV_DEAD = LVM[m.type] && LVM[m.type].mv && !m.ghost ? m : null;
  lvMobDie0(m, ext);
  LV_DEAD = null;
};
