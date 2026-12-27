"use strict";
/* 새 차원 보스 (유저 그림 2026.12.24): 거꾸로 된 숲 = 세계수의 그림자(ftree Lv.1500, 경기장 fb "세계수의 심장") · 별빛 도서관 = 금서의 수호자(wbook Lv.1750, 경기장 wx "금서의 봉인고")
   틀은 boss-df.js 그대로 — 이 파일은 표(경기장·몬스터·패턴·그림)만 만들고 boss-df.js가 NDB를 합쳐서 씀 → boss-df.js 바로 앞에 로드.
   새 위험 지점: d 도넛(r0 안쪽은 안전) · s에 nf(가짜 자리: 색이 다른 마법진) · pl(터진 자리가 남아 타는 웅덩이)
   그림 = tools/cut-nd-bosses.py (img/tb_* · bk_*, 발 자리 js/ndb-data.js), 바닥 = tools/build-new-dims.py arenas (NDA_DATA) */
var NDB_X = DFX3 + 20300;
W = Math.max(W, NDB_X + 4000);
Object.assign(DFA_DATA, NDA_DATA);
Object.assign(DFB_ANC, NDB_ANC);
// prettier-ignore
var NDB = [
  { k: "fb", d: "f", n: "세계수의 심장", t: "ftree", src: "fg", p: "tb", o: { x: NDB_X, y: 0 }, fill: "#0c1210", rgb: "255,150,70", nd: 1, front: 1, sh: [120, 30],
    need: ["fs_m3", "fv_m3", "fm_m3", "fg_m3", "fd_m3", "fa_m3"] },
  { k: "wx", d: "w", n: "금서의 봉인고", t: "wbook", src: "wl", p: "bk", o: { x: NDB_X + 2000, y: 0 }, fill: "#0a0709", rgb: "255,80,95", nd: 1, sh: [84, 22],
    need: ["wg_m3", "wo_m3", "wl_m3", "wb_m3", "wi_m3", "wk_m3"] },
];
/* 밸런스: 수호룡(Lv.1250, 체력 1440000 · 피해 27900 · 골드 200000)을 장비 공격 465 → 560 → 655에 비례해 올림.
   체력은 레벨이 오를수록 딜이 장비보다 조금 더 빨리 올라서 덤을 더함. main.js BOSS_UP 등 곱하기 전 */
// prettier-ignore
MT.ftree = { name: "세계수의 그림자", lv: 1500, hp: 3600000, xp: 100000, g: 240000, dmg: 58800, sp: 40, ad: 9999, th: 205, r: 60, z: "fb", boss: 1 };
// prettier-ignore
MT.wbook = { name: "금서의 수호자", lv: 1750, hp: 5750000, xp: 120000, g: 280000, dmg: 62900, sp: 66, ad: 9999, th: 200, r: 44, z: "wx", boss: 1 };
BHB.ftree = [92, 75, 75];
BHB.wbook = [66, 68, 68];

/* ===== 세계수의 그림자 =====
   할퀴기(앞 부채꼴, 분노면 두 번) · 뿌리 줄기(보스에서 사람 쪽으로 뿌리가 차례로 솟음) · 뿌리 울타리(가까이 붙어야 안전 → 멀리 가야 안전) ·
   낙엽 회오리(움직이는 원) · 불씨 비(터진 자리가 잠깐 탐) · 분노 = 심장의 고동: 세 번 고동치는 동안 치유 꽃 둘레만 안전, 고동마다 꽃 자리가 바뀜
   ===== 금서의 수호자 =====
   사슬 휘두르기(둘레 원 → 앞 직선) · 사슬 솟음(발밑, 묶여서 기절) · 종이 폭풍(보스에서 사방으로 퍼지는 회오리) · 봉인 바둑판(절반 칸 → 나머지 칸) ·
   별똥별(비) · 빛기둥 십자(네 줄 → 45도 돌려 네 줄) · 분노 = 금서의 심판: 붉은 마법진과 푸른 마법진 중 말한 색 안만 안전 */
// prettier-ignore
var NDB_P = {
  ftree: {
    claw: { cd: 2.6, w: 0.66, A: 0.5, near: 330, twice: 1 }, root: { cd: 5, w: 0.75, A: 1.2 }, fence: { cd: 11, w: 1.25, A: 1.6 }, leaf: { cd: 9, w: 0.8, A: 4.2 },
    ember: { cd: 8, w: 0.9, A: 1.4 }, heart: { cd: 27, w: 2.6, A: 4.6, rage: 1 },
  },
  wbook: {
    whip: { cd: 2.8, w: 0.6, A: 0.75, near: 300 }, chain: { cd: 7, w: 0.85, A: 1.2 }, page: { cd: 9, w: 0.7, A: 3.6 }, seal: { cd: 10, w: 1.1, A: 1.5 },
    star: { cd: 8, w: 0.9, A: 1.5 }, cross: { cd: 9, w: 0.95, A: 1.3, twice: 1 }, judge: { cd: 27, w: 3.4, A: 0.9, rage: 1 },
  },
};
var NDB_NAME = {
  ftree: {
    claw: "할퀴기",
    root: "뿌리 줄기",
    fence: "뿌리 울타리",
    leaf: "낙엽 회오리",
    ember: "불씨 비",
    heart: "심장의 고동",
  },
  wbook: {
    whip: "사슬 휘두르기",
    chain: "사슬 솟음",
    page: "종이 폭풍",
    seal: "봉인 바둑판",
    star: "별똥별",
    cross: "빛기둥 십자",
    judge: "금서의 심판",
  },
};
/* 원 하나 (자주 쓰는 모양) */
function ndbC(m, x, y, r, t, dm, fk, o) {
  dfbHz(
    m,
    Object.assign(
      { k: "c", x: Math.round(x), y: Math.round(y), r: r, t: t, A: 0.45, dm: dm, fk: fk, fn: 6 },
      o || {},
    ),
  );
}
/* 사람마다 + 모자라면 무작위로 n곳 */
function ndbSpots(m, A, n, sc) {
  var L = dfbPeople(m).slice(0, 6);
  while (L.length < n) L.push(dfbRandPt(A, sc || 0.85));
  return L;
}
var NDB_START = {
  ftree: function (m, k, S, A) {
    var i, j, a, d, q;
    if (k === "claw") {
      dfbHz(m, {
        k: "f",
        x: m.x,
        y: m.y,
        a: m.la,
        r: 300,
        w: 0.95,
        t: S.w,
        A: 0.35,
        dm: 1.15,
        fk: "s",
        fn: 6,
      });
    } else if (k === "root") {
      var aa = [m.la];
      dfbPeople(m)
        .slice(0, 4)
        .forEach(function (p) {
          aa.push(Math.atan2(p[1] - m.y, p[0] - m.x));
        });
      if (aa.length < 3 || m.enr) aa.push(m.la + 0.55, m.la - 0.55);
      if (m.enr) aa.push(m.la + 1.1, m.la - 1.1);
      aa = aa.filter(function (b, n) {
        return aa.slice(0, n).every(function (c) {
          return Math.abs(Math.atan2(Math.sin(b - c), Math.cos(b - c))) > 0.3;
        });
      });
      aa.forEach(function (b) {
        for (j = 0; j < 8; j++) {
          d = 110 + j * 92;
          var x = m.x + Math.cos(b) * d,
            y = m.y + 10 + Math.sin(b) * d * 0.85;
          if (!inEll(x, y, A.C.x, A.C.y, A.C.rx * 1.02, A.C.ry * 1.02)) break;
          ndbC(m, x, y, 68, S.w + j * 0.11, 1.1, "r", { fs: 1.35, sl: 1.2 });
        }
      });
    } else if (k === "fence") {
      /* 처음: 가까이 붙어야 안전 → 다음: 멀리 떨어져야 안전 (분노면 반대로 한 번 더 앞에) */
      var y0 = m.y + 10;
      dfbHz(m, { k: "d", x: m.x, y: y0, r0: 165, r: 520, t: S.w, A: 0.4, dm: 1.4, fk: "r", fn: 6 });
      ndbC(m, m.x, y0, 250, S.w + 1.15, 1.4, "ring", { fn: 0, fs: 1.1 });
      if (m.enr)
        dfbHz(m, { k: "d", x: m.x, y: y0, r0: 165, r: 520, t: S.w + 2.25, A: 0.4, dm: 1.4, fk: "r", fn: 6 });
      fx.push({ x: m.x, y: m.y - 220, t: 1.8, s: "붙었다가 떨어지세요!", c: "#ffd9a0" });
    } else if (k === "leaf") {
      q = ndbSpots(m, A, 3);
      for (i = 0; i < (m.enr ? 6 : 4); i++) {
        a = Math.random() * 6.283;
        var sx = A.C.x + Math.cos(a) * A.C.rx * 0.88,
          sy = A.C.y + Math.sin(a) * A.C.ry * 0.88,
          b2 = Math.atan2(q[i % q.length][1] + rnd(-80, 80) - sy, q[i % q.length][0] + rnd(-110, 110) - sx);
        dfbHz(m, {
          k: "m",
          x: Math.round(sx),
          y: Math.round(sy),
          vx: Math.round(Math.cos(b2) * 205),
          vy: Math.round(Math.sin(b2) * 205),
          r: 84,
          t: S.w + i * 0.3,
          A: 4.6,
          tk: 0.5,
          dm: 0.55,
          sl: 1,
          fk: "w",
          fn: 6,
        });
      }
    } else if (k === "ember") {
      q = ndbSpots(m, A, m.enr ? 15 : 11);
      dfbPeople(m).forEach(function (p) {
        for (j = 0; j < 3; j++) q.push([p[0] + rnd(-150, 150), p[1] + rnd(-110, 110)]);
      });
      q.forEach(function (p, n) {
        ndbC(m, p[0], p[1] + 8, 80, S.w + (n % 5) * 0.16, 1.05, "e", {
          fs: 1.35,
          A: 2.4,
          tk: 0.6,
          pl: 1,
          d2: 1,
        });
      });
    } else if (k === "heart") {
      a = Math.random() * 6.283;
      for (i = 0; i < 3; i++) {
        var sf = [];
        for (j = 0; j < 3; j++) {
          var b = a + i * 0.9 + (j / 3) * 6.283;
          sf.push([Math.round(A.C.x + Math.cos(b) * 330), Math.round(A.C.y + Math.sin(b) * 235), 104]);
        }
        dfbHz(m, { k: "s", sf: sf, t: S.w + i * 2, t1: i ? 2 : S.w, A: 0.6, dm: 1.9, sp: "fl" });
      }
      fx.push({ x: m.x, y: m.y - 230, t: 3, s: "심장의 고동! 치유 꽃 곁으로! (세 번)", c: "#ffd9a0" });
    }
  },
  wbook: function (m, k, S, A) {
    var i, j, a, q;
    if (k === "whip") {
      dfbHz(m, { k: "c", x: m.x, y: m.y + 10, r: 225, t: S.w, A: 0.4, dm: 1.1, fk: "l", fn: 6, fs: 0.95 });
      (m.enr ? [0, 0.5, -0.5] : [0]).forEach(function (b) {
        dfbHz(m, {
          k: "l",
          x: m.x,
          y: m.y,
          a: m.la + b,
          L: 620,
          w: 84,
          t: S.w + 0.5,
          A: 0.4,
          dm: 1.15,
          fk: "n",
          fn: 6,
        });
      });
    } else if (k === "chain") {
      var pp = dfbPeople(m);
      ndbSpots(m, A, m.enr ? 9 : 6).forEach(function (p, n) {
        ndbC(m, p[0], p[1] + 10, 108, S.w + n * 0.07, 1.2, "n", { fs: 1.2, su: 0.9 });
      });
      pp.forEach(function (p) {
        for (j = 0; j < 6; j++) {
          a = (j / 6) * 6.283 + 0.3;
          ndbC(m, p[0] + Math.cos(a) * 178, p[1] + 10 + Math.sin(a) * 128, 88, S.w + 0.9, 1.05, "n", {
            fs: 1.25,
            su: 0.6,
          });
        }
      });
    } else if (k === "page") {
      var n = m.enr ? 10 : 7,
        o = Math.random() * 6.283;
      for (i = 0; i < n; i++) {
        a = o + (i / n) * 6.283;
        dfbHz(m, {
          k: "m",
          x: Math.round(m.x + Math.cos(a) * 60),
          y: Math.round(m.y + Math.sin(a) * 45),
          vx: Math.round(Math.cos(a) * 185),
          vy: Math.round(Math.sin(a) * 140),
          r: 74,
          t: S.w + (i % 2) * 0.7,
          A: 4.2,
          tk: 0.5,
          dm: 0.55,
          fk: "p",
          fn: 6,
        });
      }
    } else if (k === "seal") {
      /* 바둑판: 짝수 칸 → 홀수 칸 (분노면 짝수 칸 한 번 더) */
      var od = Math.random() < 0.5 ? 1 : 0;
      for (var w = 0; w < (m.enr ? 3 : 2); w++)
        for (i = -3; i <= 3; i++)
          for (j = -2; j <= 2; j++) {
            if (((i + j + 10) & 1) !== ((w + od) & 1)) continue;
            var x = A.C.x + i * 200,
              y = A.C.y + j * 190;
            if (!inEll(x, y, A.C.x, A.C.y, A.C.rx * 0.98, A.C.ry * 0.98)) continue;
            ndbC(m, x, y, 122, S.w + w * 1.15, 1.25, "l", { fs: 1.05 });
          }
    } else if (k === "star") {
      q = ndbSpots(m, A, m.enr ? 17 : 12);
      dfbPeople(m).forEach(function (p) {
        q.push([p[0] + rnd(-70, 70), p[1] + rnd(-50, 50)], [p[0] + rnd(-170, 170), p[1] + rnd(-120, 120)]);
      });
      q.forEach(function (p, n) {
        ndbC(m, p[0], p[1] + 8, 84, S.w + (n % 6) * 0.17, 1.1, "m", { fs: 1.3 });
      });
    } else if (k === "cross") {
      for (var h = 0; h < 2; h++)
        for (i = 0; i < 4; i++) {
          a = m.la + h * 0.785 + (i / 4) * 6.283;
          dfbHz(m, {
            k: "l",
            x: m.x,
            y: m.y,
            a: a,
            L: 860,
            w: 88,
            t: S.w + h * 0.95,
            A: 0.4,
            dm: 1.2,
            fk: "b",
            fn: 6,
          });
        }
    } else if (k === "judge") {
      /* 붉은 진 둘 · 푸른 진 둘, 말한 색만 안전 */
      var red = Math.random() < 0.5,
        L = [];
      a = Math.random() * 6.283;
      for (i = 0; i < 4; i++) {
        var b = a + (i / 4) * 6.283;
        L.push([
          Math.round(A.C.x + Math.cos(b) * 350),
          Math.round(A.C.y + Math.sin(b) * 250),
          108,
          i & 1 ? "rd" : "bl",
        ]);
      }
      var c = red ? "rd" : "bl";
      dfbHz(m, {
        k: "s",
        sf: L.filter(function (z) {
          return z[3] === c;
        }),
        nf: L.filter(function (z) {
          return z[3] !== c;
        }),
        t: S.w,
        A: 0.8,
        dm: 2.4,
        sp: c,
      });
      fx.push({
        x: m.x,
        y: m.y - 230,
        t: 3.4,
        s: red ? "금서의 심판! 붉은 마법진(검) 안으로!" : "금서의 심판! 푸른 마법진(별) 안으로!",
        c: red ? "#ff9a9a" : "#9ccbff",
      });
    }
  },
};
/* 몸 그림: 서기 i0~3 · 공격 a0~3 · 주문 c0~3 · 맞음 d0 */
function ndbPose(m) {
  var t = performance.now(),
    S = NDB_P[m.type][m.st];
  if (S) {
    var p = "claw|whip".indexOf(m.st) >= 0 ? "a" : "c",
      f = m.tm > 0 ? (m.tm > S.w * 0.35 ? 0 : 1) : -m.tm < 0.16 ? 2 : 3;
    if (m.tm > 0 && S.w > 2) f = (Math.floor(t / 260) & 1) + 1;
    return p + f;
  }
  if (m.flash > 0.05) return "d0";
  return "i" + (Math.floor(t / 260) & 3);
}
/* 발동 그림 (모든 화면): 여섯 칸짜리 이펙트는 A.fx에 n으로 */
function ndbFire(A, h) {
  var add = function (x, y, w, t, fl) {
    A.fx.push({ k: A.p + "_" + h.fk, n: h.fn || 0, x: x, y: y, t: t || 0.6, T: t || 0.6, w: w, fl: fl });
  };
  if (h.k === "c") {
    rings.push({ x: h.x, y: h.y, r: h.r, t: 0.45, T: 0.45, c: A.rgb });
    if (h.fk) add(h.x, h.y + h.r * (h.fk === "l" ? 0.62 : 0.24), h.r * 2 * (h.fs || 1), h.ft);
    if (h.r > 110) shk = Math.max(shk, 4);
    /* 남는 웅덩이는 처음 터질 때만 세게, 그 뒤는 약하게 */
    if (h.d2) {
      dfbJudge(A, h);
      h.tc = h.tk;
      h.d = Math.round(h.d * 0.3);
    }
  } else if (h.k === "f") {
    add(
      h.x + Math.cos(h.a) * h.r * 0.5,
      h.y + Math.sin(h.a) * h.r * 0.36 + 70,
      h.r * 1.25,
      0.45,
      Math.cos(h.a) < 0,
    );
    shk = Math.max(shk, 5);
  } else if (h.k === "l") {
    for (var i = 0; i < Math.floor(h.L / 105); i++) {
      var d = 70 + i * 105,
        x = h.x + Math.cos(h.a) * d,
        y = h.y + Math.sin(h.a) * d;
      if (!inEll(x, y, A.C.x, A.C.y, A.C.rx * 1.04, A.C.ry * 1.04)) break;
      add(x, y + 18, h.w * (h.fk === "b" ? 1.35 : 1.5), 0.45 + i * 0.03);
    }
    shk = Math.max(shk, 5);
  } else if (h.k === "d") {
    for (var r = h.r0 + 60; r < h.r; r += 115)
      for (i = 0; i < Math.round(r / 26); i++) {
        var a = (i / Math.round(r / 26)) * 6.283 + r;
        add(h.x + Math.cos(a) * r, h.y + Math.sin(a) * r * 0.6 + 22, 120, 0.7);
      }
    shk = Math.max(shk, 9);
  } else if (h.k === "s") {
    shk = Math.max(shk, 13);
    h.fk = A.p === "tb" ? "r" : "b";
    h.fn = 6;
    for (i = 0; i < 26; i++) {
      var b = i * 2.4,
        q = Math.sqrt((i + 0.5) / 26);
      x = A.C.x + Math.cos(b) * A.C.rx * 0.95 * q;
      y = A.C.y + Math.sin(b) * A.C.ry * 0.95 * q;
      if (
        h.sf.every(function (z) {
          return !inEll(x, y, z[0], z[1], z[2] + 60, z[2] * 0.6 + 40);
        })
      )
        add(x, y + 20, 150, 0.8);
    }
    h.sf.forEach(function (z) {
      if (h.sp === "fl") A.fx.push({ k: "gm_hl", n: 6, x: z[0], y: z[1] + 60, t: 0.7, T: 0.7, w: 230 });
    });
  }
}
/* 안전한 자리 그리기: 숲 = 치유 꽃, 도서관 = 붉은·푸른 마법진 (가짜 색도 같이) */
function ndbSafe(A, h, p) {
  if (h.t > (h.t1 || h.t)) return; /* 고동 두 번째·세 번째는 앞 고동이 끝난 뒤에 보임 */
  if (h.t1) p = 1 - h.t / h.t1;
  g.fillStyle = "rgba(" + A.rgb + "," + (0.05 + 0.13 * p) + ")";
  g.fillRect(A.o.x, A.o.y, DFA_W, DFA_H);
  var f = Math.floor(performance.now() / 130) % 3;
  h.sf.concat(h.nf || []).forEach(function (q) {
    if (h.sp === "fl") {
      g.beginPath();
      g.ellipse(q[0], q[1], q[2], q[2] * 0.6, 0, 0, 6.283);
      g.fillStyle = "rgba(255,240,170,.22)";
      g.fill();
      g.strokeStyle = "rgba(255,236,170,.9)";
      g.lineWidth = 2;
      g.stroke();
    }
    var im = dfbIm(h.sp === "fl" ? "gm_fl" + (p > 0.7 ? 3 : 2) : "gm_" + q[3] + (2 + f));
    if (!im) return;
    if (h.sp === "fl") g.drawImage(im, Math.round(q[0] - im.width / 2), Math.round(q[1] - im.height + 14));
    else {
      var w = q[2] * 2.12,
        hh = (im.height * w) / im.width;
      g.drawImage(im, q[0] - w / 2, q[1] - hh / 2, w, hh);
    }
  });
}
["fl", "hl", "rd", "bl", "gd", "po", "mn"].forEach(function (k) {
  for (var i = 0; i < 6; i++) {
    IMG["gm_" + k + i] = lzIm("img/gm_" + k + i + ".png");
  }
});
