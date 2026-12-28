/* ---------- 예전 사냥터 18곳 새 지형 (유저 2026.12.22 "그냥 옮겨놓기만한 슬라임 던전들과 불편한 바닥 타일들") ----------
   슬라임 3 · 고블린 3 · 스켈레톤 3 · 골렘 3 · 용암 6: 예전엔 32px 타일을 이어 깔아 격자 줄이 보이고, 지역마다 색만 다른 같은 지도였음.
   - 바닥 그림 img/fd_<구역>_bg.webp · 장식 img/fd_o_*.png · 자리 js/fd-data.js = tools/build-old-fields.py (유저 시트)
   - 야영지 것(울타리 · 문기둥 · 토템 · 화로 · 모닥불 · 상자)과 NPC · 포탈 · 구역 크기는 js/core.js 그대로
   - 연못 · 용암 웅덩이: 사람 · 몬스터만 막고 화살 · 마법은 지나감 */
var FD_BG = {
  na: "img/fd_na_bg.webp?v=6dc42d3c",
  sb: "img/fd_sb_bg.webp?v=9780d32d",
  sr: "img/fd_sr_bg.webp?v=8b04883e",
  nb: "img/fd_nb_bg.webp?v=f150ef8b",
  gk: "img/fd_gk_bg.webp?v=c2afb6a0",
  go: "img/fd_go_bg.webp?v=7be3e5c4",
  nc: "img/fd_nc_bg.webp?v=e7131c2c",
  sa: "img/fd_sa_bg.webp?v=fbd2c90c",
  sg: "img/fd_sg_bg.webp?v=33ecebb7",
  nd: "img/fd_nd_bg.webp?v=19e9d4b4",
  ga: "img/fd_ga_bg.webp?v=e6a635a4",
  ls: "img/fd_ls_bg.webp?v=1783a097",
  lh: "img/fd_lh_bg.webp?v=71aaf600",
  lr: "img/fd_lr_bg.webp?v=96efc56a",
  lm: "img/fd_lm_bg.webp?v=e14f5fac",
  lw: "img/fd_lw_bg.webp?v=da65e064",
  lp: "img/fd_lp_bg.webp?v=1e546956",
  gn: "img/fd_gn_bg.webp?v=7156d5a8",
};
var FDZ = {}; /* 구역 id → { x, y, img, p } */
(function () {
  var O = {
      na: NA,
      sb: SLB,
      sr: SLR,
      nb: NB,
      gk: GKB,
      go: GOB,
      nc: NC,
      sa: SKA,
      sg: SKG,
      nd: GLD,
      ga: GLA,
      gn: GLN,
    },
    CAMP = /^(fence|oc_|gy_|brz|rn_pil|rn_torch|rn_arch)/; /* 그대로 둘 야영지 것 (왼쪽 280px 안) */
  LVG.forEach(function (q) {
    O[q.k] = q.o;
  });
  function inZ(t) {
    for (var z in O) {
      var o = O[z];
      if (t[0] >= o.x && t[0] < o.x + NZ_W && t[1] >= o.y && t[1] < o.y + NZ_H) return o;
    }
    return null;
  }
  trees = trees.filter(function (t) {
    var o = inZ(t);
    return !o || (t[0] - o.x < 280 && CAMP.test(String(t[2])));
  });
  for (var i = DEC.length - 1; i >= 0; i--) if (inZ(DEC[i])) DEC.splice(i, 1);
  for (var z in O) {
    var o = O[z],
      D = FD_DATA[z];
    FDZ[z] = { x: o.x, y: o.y, img: lzIm(FD_BG[z]), p: D.p };
    D.o.forEach(function (t) {
      var k = t[2].indexOf("lv_")
        ? "fd_o_" + t[2]
        : t[2]; /* lv_* = 용암 몬스터 시트의 웅덩이 그림(이미 있음) */
      if (!(k in IMG)) IMG[k] = lzIm("img/" + k + ".png");
      trees.push([o.x + t[0], o.y + t[1], k, t[3], 5]);
    });
  }
})();
/* 연못은 못 지나감 (r < 4 = 화살 · 마법 구슬은 지나감) */
var fdBlocked0 = blocked;
var fdL = Object.values(FDZ),
  fdLast = fdL[0];
function fdIn(q, x, y) {
  return x >= q.x && x < q.x + NZ_W && y >= q.y && y < q.y + NZ_H;
}
blocked = function (x, y, r) {
  if (r >= 4) {
    var q = fdLast; /* 거의 늘 방금 그 사냥터 */
    if (!fdIn(q, x, y)) {
      q = null;
      for (var j = 0; j < fdL.length && !q; j++) if (fdIn(fdL[j], x, y)) q = fdLast = fdL[j];
    }
    if (q)
      for (var i = 0; i < q.p.length; i++) {
        var p = q.p[i],
          dx = (x - q.x - p[0]) / (p[2] + r * 0.5),
          dy = (y - q.y - p[1]) / (p[3] + r * 0.4);
        if (dx * dx + dy * dy < 1) return true;
      }
  }
  return fdBlocked0(x, y, r);
};
/* 바닥 그림 (아직 안 받아졌으면 예전 타일) */
var fdGround0 = drawGround;
drawGround = function (cx, cy, vw, vh) {
  var q = typeof DSPEC !== "undefined" && DSPEC.on ? null : FDZ[zoneOf(P.x, P.y).id],
    im = q && imgOn(q.img);
  if (!im || !im.complete || !im.naturalWidth) return fdGround0(cx, cy, vw, vh);
  var x0 = Math.max(q.x, Math.floor(cx)),
    y0 = Math.max(q.y, Math.floor(cy)),
    x1 = Math.min(q.x + NZ_W, Math.ceil(cx + vw)),
    y1 = Math.min(q.y + NZ_H, Math.ceil(cy + vh));
  if (x1 > x0 && y1 > y0) g.drawImage(im, x0 - q.x, y0 - q.y, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
};
