"use strict";
/* 산 · 바다 · 천공의 섬 입구 방 (천공의 섬은 유저 2026.12.20 "천공의 섬도 산 바다랑 똑같이 포탈 방", 룬 타일 여섯 = 섬 여섯 곳) (유저 2026.12.20 "차원 들어가면 바로 첫 번째 사냥터 말고 용암 지대처럼 사냥터 포탈만 있는 방으로,
   각 지형의 첫 번째 지형 스타일로 용암 지대를 그대로 따와서 — 보스방 · 성화는 따오면 안 되고")
   - 용암 지대 아래쪽 제단 모양: 둥근 바닥 + 둘레 띠(산 = 낭떠러지, 바다 = 물) + 아래 입구 길. 둘레 여섯 룬 타일 = 그 차원 사냥터 차원문(모자라면 봉인)
   - 차원의 유적 차원문 → 입구 방 아래, 입구 방 아래 끝 포탈 → 유적. 사냥터 야영지의 귀환 포탈은 입구 방(그 사냥터 룬 타일 앞)으로.
   - 보스 경기장 차원문은 그대로 그 차원 마지막 사냥터 동쪽 끝(boss-df.js)
   - 그림 · 걸을 곳 · 장식 = tools/build-df-hubs.py (js/dfh-data.js, img/dfh_*)
   boss-df.js 다음, mobile.js 앞에 로드 (dfh-data.js 다음) */
var DFH_W = 1120,
  DFH_H = 1120,
  DFH_X = DFA_X + 4000,
  DFH_MW = DFH_W / 8,
  DFH_C = { x: 560, y: 500 } /* 둥근 바닥 가운데 (build-df-hubs.py CX, CY) */,
  DFH_SLOTS = [
    [-118, -204],
    [118, -204],
    [235, 0],
    [118, 204],
    [-118, 204],
    [-235, 0],
  ];
// prettier-ignore
var DFH = [
  { k: "mh", d: "m", n: "산 · 폐광 입구", bl: "폐광 입구로", o: { x: DFH_X, y: 0 }, fill: "#1c1712", c: "g" },
  { k: "oh", d: "o", n: "바다 · 산호 제단", bl: "산호 제단으로", o: { x: DFH_X + 1300, y: 0 }, fill: "#0b2a52", c: "b" },
  { k: "sk", d: "s", n: "천공의 섬 · 구름 제단", bl: "구름 제단으로", o: { x: DFH_X + 2600, y: 0 }, fill: "#5c86b8", c: "b", sky: 1 },
  /* 거꾸로 된 숲 · 별빛 도서관 (tools/build-new-dims.py, 좌표는 사냥터 DFX3 뒤) */
  { k: "fh", d: "f", n: "거꾸로 된 숲 · 뿌리 제단", bl: "뿌리 제단으로", o: { x: DFX3 + 17600, y: 0 }, fill: "#0c1712", c: "r" },
  { k: "wh", d: "w", n: "별빛 도서관 · 천문 광장", bl: "천문 광장으로", o: { x: DFX3 + 18900, y: 0 }, fill: "#0b0f22", c: "b" },
];
Object.assign(DFH_DATA, NDH_DATA);
W = Math.max(W, DFX3 + 20200);
var DFH_BITS = {};
(function () {
  var objIm = {};
  DFH.forEach(function (H) {
    var o = H.o,
      D = DFH_DATA[H.k];
    var bin = atob(D.m),
      b = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    DFH_BITS[H.k] = b;
    H.img = new Image();
    H.img.src = "img/dfh_" + H.k + "_bg.webp";
    H.inPt = { x: o.x + DFH_C.x, y: o.y + DFH_H - 120 };
    ZONES.push({
      id: H.k,
      x: o.x,
      y: o.y,
      w: DFH_W,
      h: DFH_H,
      i: 0,
      sky: 1,
      walk: [{ x: o.x, y: o.y, w: DFH_W, h: DFH_H }],
    });
    CAMPS[H.k] = { x: o.x, y: o.y, w: DFH_W, h: DFH_H }; /* 전체가 안전지대 (몬스터 없음) */
    D.o.forEach(function (t) {
      var key = "dfh_o_" + t[2];
      if (!objIm[key]) {
        objIm[key] = 1;
        var im = new Image();
        im.src = "img/" + key + ".png";
        IMG[key] = im;
      }
      trees.push([o.x + t[0], o.y + t[1], key, 0, 6]);
    });
    var OPEN = H.sky ? SKY_OPEN : DF_OPEN,
      gi = H.sky ? SKY_GATE : DF_DIM[H.d].g,
      IN = H.sky ? SKY_IN : DF_IN;
    if (!OPEN) ZONE_OFF[H.k] = 1;
    /* 룬 타일 차원문: 그 차원 사냥터 순서대로, 남는 자리는 봉인 (천공의 섬 = 섬 여섯 곳) */
    var L = H.sky
      ? SKYG
      : DFG.filter(function (q) {
          return q.d === H.d;
        });
    /* 첫 사냥터는 시계 방향 한 칸 뒤(오른쪽 위), 마지막 사냥터가 왼쪽 위 (유저 2026.12.20) */
    DFH_SLOTS.forEach(function (s, i) {
      var q = L[(i + 5) % 6],
        x = o.x + DFH_C.x + s[0],
        y = o.y + DFH_C.y + s[1];
      if (q) {
        q.hub = {
          x: x - s[0] * 0.45,
          y: y - s[1] * 0.45 + 20,
          n: H.n,
        }; /* 돌아올 자리: 룬 타일에서 가운데 쪽 */
        PORTALS.push({
          x: x,
          y: y,
          l: q.n + dfRo(q.n),
          t: q.n,
          lv: "Lv." + q.lv + "~" + q.to,
          c: H.c,
          off: OPEN ? 0 : 1,
          to: [q.o.x + IN.x, q.o.y + IN.y, q.n],
        });
      } else
        PORTALS.push({ x: x, y: y, l: "봉인된 차원문", t: "봉인", c: H.c, off: 1, to: [x, y + 40, H.n] });
    });
    /* 아래 입구 끝: 차원의 유적으로 */
    var I = drGate(gi);
    PORTALS.push({
      x: o.x + DFH_C.x,
      y: o.y + DFH_H - 26,
      l: "차원의 유적으로",
      t: "귀환",
      c: "p",
      to: [
        Math.round(DR_C.x + (DR_GR - 95) * Math.cos(I.a)),
        Math.round(DR_C.y + (DR_GR - 95) * Math.sin(I.a)),
        "차원의 유적",
      ],
    });
    /* 유적 차원문 → 입구 방 */
    var G = DR_GATES[gi];
    G.to = [H.inPt.x, H.inPt.y, H.n];
    for (i = 0; i < PORTALS.length; i++) {
      var p = PORTALS[i];
      if (Math.abs(p.x - Math.round(I.x)) < 2 && Math.abs(p.y - Math.round(I.y)) < 2) p.to = G.to;
    }
    /* 사냥터 야영지 귀환 포탈(유적으로) → 입구 방 */
    L.forEach(function (q) {
      var rx = q.o.x + (H.sky ? skS(110) : 143),
        ry = q.o.y + (H.sky ? skS(640) : 832);
      for (var j = 0; j < PORTALS.length; j++) {
        var p = PORTALS[j];
        if (Math.abs(p.x - rx) < 2 && Math.abs(p.y - ry) < 2) {
          p.l = H.bl;
          p.to = [Math.round(q.hub.x), Math.round(q.hub.y), H.n];
        }
      }
    });
    /* 여행 안내인 카드(천공의 섬)도 입구 방으로 */
    if (H.sky)
      ZDEST.forEach(function (d) {
        if (d.n === "천공의 섬") {
          d.x = H.inPt.x;
          d.y = H.inPt.y;
        }
      });
  });
})();
/* 여행 안내인 카드: 용암 지대와 천공의 섬 사이에 산 · 바다 (유저 그림 2026.12.20 travel-ui-dims-src, tools/cut-travel-dims.py).
   입장 레벨 = 유적 차원문과 같음(DR_NEED 산 500 · 바다 750), 도착 = 입구 방 */
(function () {
  var at = ZT.indexOf("sky");
  if (at < 0) at = ZT.length;
  var add = [],
    add2 = [] /* 천공의 섬 다음 (숲 · 도서관) */,
    TT = { m: "mtn", o: "sea", f: "wood", w: "star" },
    LR = {
      f:
        "다섯 번째 차원. 세계수가 거꾸로 자라 뿌리가 하늘을 덮은 숲이에요. 뿌리 제단 방의 룬 타일로 사냥터 네 곳(포자 버섯 숲 · 덩굴 그늘 · 꿈나방 꽃밭 · 뿌리 절벽)에 가요. " +
        "뿌리 절벽 동쪽 끝 차원문으로 세계수의 그림자에게 가요(숲 사냥터 네 곳의 셋째 재료 각 2개).",
      w:
        "여섯 번째 차원. 마법사들이 떠난 뒤 책과 별만 남은 도시예요. 천문 광장의 룬 타일로 사냥터 세 곳(별빛 거리 · 천구의 전당 · 타락한 서고)에 가요. " +
        "타락한 서고 동쪽 끝 차원문으로 금서의 수호자에게 가요(도서관 사냥터 세 곳의 셋째 재료 각 2개).",
    };
  DFH.forEach(function (H) {
    if (H.sky) return;
    var L = DFG.filter(function (q) {
        return q.d === H.d;
      }),
      A = DFA.filter(function (a) {
        return a.d === H.d;
      })[0],
      need = DR_NEED[DF_DIM[H.d].g] || 0;
    (LR[H.d] ? add2 : add).push([
      {
        n: DF_DIM[H.d].n,
        r:
          "사냥터 Lv." +
          L[0].lv +
          "~" +
          L[L.length - 1].to +
          (A ? " · 보스 Lv." + MT[A.t].lv : "") +
          " · 입장 Lv." +
          need,
        lv: L[0].lv,
        need: need,
        x: H.inPt.x,
        y: H.inPt.y,
        off: DF_OPEN ? 0 : 1,
      },
      TT[H.d],
      L[0].k,
      LR[H.d]
        ? LR[H.d]
        : H.d === "m"
        ? "두 번째 차원. 눈 덮인 봉우리와 절벽이 이어진 산이에요. 폐광 입구 방의 룬 타일 차원문으로 사냥터 여섯 곳(고블린 광산 · 설인의 설원 · 천둥 그리핀 절벽 · 바위 멧돼지 숲 · 산양 수인 협곡 · 서리 거미 둥지)에 가요. " +
          "서리 거미 둥지 동쪽 끝 차원문으로 서리 거인왕에게 가요(산 사냥터 여섯 곳의 셋째 재료 각 2개)."
        : "세 번째 차원. 산호초와 난파선, 가라앉은 신전이 있는 바다예요. 산호 제단 방의 룬 타일 차원문으로 사냥터 여섯 곳에 가요. " +
          "가라앉은 신전 동쪽 끝 차원문으로 크라켄에게 가요(바다 사냥터 여섯 곳의 셋째 재료 각 2개).",
    ]);
  });
  add.forEach(function (a, k) {
    ZDEST.splice(at + k, 0, a[0]);
    ZT.splice(at + k, 0, a[1]);
    ZQ.splice(at + k, 0, a[2]);
    LORE.splice(at + k, 0, a[3]);
  });
  add2.forEach(function (a) {
    ZDEST.push(a[0]);
    ZT.push(a[1]);
    ZQ.push(a[2]);
    LORE.push(a[3]);
  });
})();
function dfhAt(x, y) {
  if (x < DFH_X || y < 0 || y >= DFH_H) return null;
  for (var i = 0; i < DFH.length; i++) {
    var H = DFH[i];
    if (x >= H.o.x && x < H.o.x + DFH_W) return H;
  }
  return null;
}
function dfhCell(H, x, y) {
  var cx = Math.floor((x - H.o.x) / 8),
    cy = Math.floor((y - H.o.y) / 8);
  if (cx < 0 || cy < 0 || cx >= DFH_MW || cy >= DFH_H / 8) return false;
  var i = cy * DFH_MW + cx;
  return (DFH_BITS[H.k][i >> 3] >> (i & 7)) & 1;
}
var dfhBlocked0 = blocked;
blocked = function (x, y, r) {
  var H = dfhAt(x, y);
  if (H) {
    var rx = r * 0.7,
      ry = r * 0.4;
    if (
      !dfhCell(H, x, y) ||
      !dfhCell(H, x - rx, y) ||
      !dfhCell(H, x + rx, y) ||
      !dfhCell(H, x, y - ry) ||
      !dfhCell(H, x, y + ry)
    )
      return true;
  }
  return dfhBlocked0(x, y, r);
};
var dfhGround0 = drawGround;
drawGround = function (cx, cy, vw, vh) {
  var H = dfhAt(P.x, P.y);
  if (!H || (typeof DSPEC !== "undefined" && DSPEC.on)) return dfhGround0(cx, cy, vw, vh);
  g.fillStyle = H.fill;
  g.fillRect(cx, cy, vw, vh);
  var im = H.img;
  if (im.complete && im.naturalWidth) {
    var x0 = Math.max(H.o.x, Math.floor(cx)),
      y0 = Math.max(H.o.y, Math.floor(cy)),
      x1 = Math.min(H.o.x + DFH_W, Math.ceil(cx + vw)),
      y1 = Math.min(H.o.y + DFH_H, Math.ceil(cy + vh));
    if (x1 > x0 && y1 > y0)
      g.drawImage(im, x0 - H.o.x, y0 - H.o.y, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
  }
};
var dfhLabel0 = hubLabel;
hubLabel = function () {
  var H = dfhAt(P.x, P.y);
  if (H && !(typeof DSPEC !== "undefined" && DSPEC.on)) return H.n + " (안전지대)";
  return dfhLabel0();
};
