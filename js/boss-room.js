"use strict";
/* ===== 보스 방 새 그림 (유저 2026.12.27 "지금 디자인 새로 안한 곳 리모델링 해줘") =====
   a 킹 슬라임 둥지 · b 고블린 족장의 전쟁터 · c 해골 왕의 왕좌 · d 골렘 유적 보스방 · l 용암 지대 ·
   차원 입구 방 다섯(mh oh sk fh wh, df-hub.js) · 보스 경기장 다섯(mb ob fb wx = boss-df.js · boss-nd.js, sd = boss-sky.js) · du 결투장 · dw 대기실(duel.js).
   걸을 곳(ZONES walk · 비트) · 막는 자리 · 보스 활동 범위는 예전 그대로이고, 바닥 그림 한 장과 앞뒤로 서는 장식만 새것.
   - 그림 · 장식 자리: tools/build-boss-rooms.py → img/br_<방>.webp · js/br-data.js (둘레 BR_M칸은 넓은 화면에서 옆이 까맣지 않게)
   - 장식은 trees에 넣되 여섯째 칸에 방 이름을 적음 → 그 방에 있을 때만 보이고, 그 방에서는 이웃 구역 장식이 안 보임(trHere).
     둘레까지 숲이 있어서 옆 구역(광장 동쪽 끝 등)과 자리가 겹치기 때문
   - 그림이 뚫린 자리(BR_DATA h = 네모 목록)에는 움직이는 것을 밑에 먼저 깖: 용암(img/br_lava.webp, 256px 8장면) · 바다(ter_w1) · 구름바다(terSky) */
var BR_M = 96,
  // prettier-ignore
  BR_BG = { a: "#2a4a26", b: "#33401f", c: "#05050a", d: "#06080a", l: "#6a1e12", mh: "#1f3a1e", oh: "#4cb0c0", sk: "#9ac4ee", fh: "#080e0e",
    wh: "#1a1210", mb: "#2c3c5e", ob: "#080c34", fb: "#080e0e", wx: "#120d10", sd: "#9ac4ee", du: "#2c5226", dw: "#1c181e" },
  BR_UN = { l: ["br_lava", 256, 240], oh: ["ter_w1", 128, 150] } /* 무늬 이름 · 크기 · 장면 시간 */,
  BR_SKY = { sk: ["#9ac4ee", "ter_cloud"], sd: ["#9ac4ee", "ter_cloud"] },
  BRZ = {},
  BR_LAVA = lzIm("img/br_lava.webp");
IMG.br_lava = BR_LAVA;
/* 지금 보고 있는 방 이름 (아니면 ""). 결투 관전 중에는 몸이 대기실에 있어도 결투장 */
function brIn() {
  var id = DSPEC.on ? "du" : zoneOf(P.x, P.y).id;
  return BRZ[id] ? id : "";
}
function trHere(t) {
  return (t[5] || "") === brNow;
}
var brNow = "";
(function () {
  Object.keys(BR_DATA).forEach(function (k) {
    var z = ZONES.filter(function (q) {
      return q.id === k;
    })[0];
    BRZ[k] = { k: k, z: z, img: lzIm("img/br_" + k + ".webp"), h: BR_DATA[k].h || [] };
    var out = function (t) {
      return !(t[0] >= z.x + (k === "b" ? 8 : 0) && t[0] < z.x + z.w && t[1] >= z.y && t[1] < z.y + z.h);
    };
    /* 예전 장식은 걷어 냄 (b의 왼쪽 8칸은 광장 동쪽 끝 숲) */
    trees = trees.filter(out);
    DEC = DEC.filter(out);
    BR_DATA[k].o.forEach(function (t) {
      if (!(t[2] in IMG)) IMG[t[2]] = lzIm("img/" + t[2] + ".png");
      trees.push([z.x + t[0], z.y + t[1], t[2], t[3], 6, k]);
    });
  });
  trees.sort(function (a, b) {
    return a[1] - b[1];
  });
  var gr = drawGround,
    dr = draw;
  draw = function () {
    brNow = brIn();
    return dr.apply(this, arguments);
  };
  drawGround = function (cx, cy, vw, vh) {
    var R = BRZ[brIn()];
    if (!R) return gr(cx, cy, vw, vh);
    var im = imgOn(R.img),
      ox = R.z.x - BR_M,
      oy = R.z.y - BR_M;
    g.fillStyle = BR_BG[R.k];
    g.fillRect(cx, cy, vw, vh);
    if (!im.complete || !im.naturalWidth) return;
    var U = BR_UN[R.k],
      S = BR_SKY[R.k],
      L = U && terPat(U[0], 8, U[1], U[1]),
      V = [],
      t = performance.now();
    if (L || S) {
      var T = g.getTransform();
      if (L) g.fillStyle = L[Math.floor(t / U[2]) & 7];
      R.h.forEach(function (h) {
        var x0 = Math.max(cx, R.z.x + h[0]),
          y0 = Math.max(cy, R.z.y + h[1]),
          x1 = Math.min(cx + vw, R.z.x + h[0] + h[2]),
          y1 = Math.min(cy + vh, R.z.y + h[1] + h[3]);
        if (x1 <= x0 || y1 <= y0) return;
        x0 = terAl(x0, T.a, T.e);
        y0 = terAl(y0, T.d, T.f);
        x1 = terAl(x1, T.a, T.e) - x0;
        y1 = terAl(y1, T.d, T.f) - y0;
        if (S) V.push([x0, y0, x1, y1]);
        else g.fillRect(x0, y0, x1, y1);
      });
      if (S) terSky(S, V, cx, cy, t / 1000);
    }
    var a = Math.max(ox, Math.floor(cx)),
      b = Math.max(oy, Math.floor(cy)),
      c = Math.min(ox + im.naturalWidth, Math.ceil(cx + vw)),
      d = Math.min(oy + im.naturalHeight, Math.ceil(cy + vh));
    if (c > a && d > b) g.drawImage(im, a - ox, b - oy, c - a, d - b, a, b, c - a, d - b);
  };
})();
