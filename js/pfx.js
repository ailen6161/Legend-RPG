"use strict";
/* ===== pixelfx 이펙트 재생 =====
   pixelfx(MIT · https://github.com/patch-gg/pixelfx)에서 뽑은 스프라이트 시트(img/pfx_*.webp, 정보는 js/pfx-data.js)를
   월드 좌표에 재생한다. 시트를 다시 뽑거나 이펙트를 추가하려면 tools/build-pfx.py.
   pfx(이름, x, y, {a:각도(라디안), fy:위아래 뒤집기, sc:크기, sp:속도, follow:플레이어 따라가기, add:빛 더하기,
   oy:기준점을 위로 옮길 픽셀 — 회전하는 베기는 몸 가운데를 축으로 돌리려고 씀}) */
var pfxList = [];
Object.keys(PFX_DATA).forEach(function (k) {
  var im = new Image();
  im.src = PFX_DATA[k].src; // 경로를 데이터에 그대로 적어 둬야 build-single.py가 찾아서 넣는다
  IMG["pfx_" + k] = im;
});
function pfx(name, x, y, o) {
  var d = PFX_DATA[name];
  if (!d) return;
  o = o || {};
  pfxList.push({
    d: d,
    k: "pfx_" + name,
    x: x,
    y: y,
    t: 0,
    a: o.a || 0,
    fy: !!o.fy,
    sc: o.sc || 1,
    sp: o.sp || 1,
    add: !!o.add,
    oy: o.oy || 0,
    follow: o.follow ? { dx: x - P.x, dy: y - P.y } : null,
  });
}
function pfxTick(dt) {
  for (var i = 0; i < pfxList.length; i++) pfxList[i].t += dt * pfxList[i].sp;
  pfxList = pfxList.filter(function (e) {
    return e.t * e.d.fps < e.d.n;
  });
}
function drawPfx() {
  pfxList.forEach(function (e) {
    var im = IMG[e.k];
    if (!im || !im.complete || !im.naturalWidth) return;
    var d = e.d,
      f = Math.min(d.n - 1, Math.floor(e.t * d.fps)),
      sx = (f % d.cols) * d.w,
      sy = Math.floor(f / d.cols) * d.h,
      x = e.follow ? P.x + e.follow.dx : e.x,
      y = e.follow ? P.y + e.follow.dy : e.y;
    if (Math.abs(x - CCX) > 700 || Math.abs(y - CCY) > 500) return;
    g.save();
    if (e.add) g.globalCompositeOperation = "lighter";
    g.translate(Math.round(x), Math.round(y));
    if (e.a) g.rotate(e.a);
    g.scale(e.sc, e.fy ? -e.sc : e.sc);
    g.drawImage(im, sx, sy, d.w, d.h, -d.px, -d.py + e.oy, d.w, d.h);
    g.restore();
  });
}
