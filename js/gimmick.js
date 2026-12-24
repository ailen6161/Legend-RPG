"use strict";
/* ===== 새 차원 기믹 (유저 그림 2026.12.24 fr-gimmick · lb-gimmick → tools/cut-nd-gimmick.py → img/gm_*) =====
   유저: "움직이는 독 안개 · 부수면 주변 아군이 회복되는 꽃 / 마법진 색에 따라 물리·마법 피해가 바뀜", "레벨만 단순히 올리는 건 재미없으니 다른 컨텐츠도"
   거꾸로 된 숲 사냥터(fs·fv·fm·fg)
     독 안개 po: 천천히 떠다님. 안에 있으면 0.5초마다 최대 체력 1.2%(이걸로 죽지는 않음), 대신 안개 속 몬스터는 받는 피해 +30% → 끌고 들어가면 이득
     치유 꽃 fl: 활짝 핀 꽃을 공격하면 터지면서 둘레 아군 모두 최대 체력 35% 회복, 45초 뒤 다시 핌
     포자 지뢰 mn: 밟거나 때리면 0.7초 뒤 폭발 — 사람은 최대 체력 14%, 몬스터는 건드린 사람 기본 피해 ×4
     뿌리 룬 sw: 셋을 40초 안에 모두 밟으면 그 사냥터 모두에게 "세계수의 축복"
   별빛 도서관 사냥터(wg·wo·wl)
     색 마법진 rd·bl·gd: 15초마다 색이 바뀜. 빨강(검) = 물리 직업 ×1.35 · 마법 직업 ×0.85 / 파랑(별) = 반대 / 금(왕관) = 모두 ×1.5. 나와도 4초 남음
     책 받침대 st: 뿌리 룬과 같음(셋을 펼치면 "별빛의 축복")
   멀티: 자리는 씨앗으로 정해져 모두 같음. 안개 길·마법진 색은 시계(Date.now)로 정해서 메시지 없음. 부순 것·밟은 것만 netFx "Y"(덧값 = 종류×100 + 번호)로 보내고 효과는 각자 자기 화면에서.
   pets.js 다음, mobile.js 앞에 로드 */
var GM_F = { fs: 1, fv: 1, fm: 1, fg: 1 },
  GM_W = { wg: 1, wo: 1, wl: 1 };
// prettier-ignore
var GM = {
  po: { n: 4, rx: 104, ry: 50, leg: 11, hp: 0.012, tk: 0.5, vu: 1.3 },
  fl: { n: 6, r: 200, heal: 0.35, back: 45 },
  mn: { n: 9, near: 30, r: 96, fuse: 0.7, me: 0.14, mob: 4, back: 18 },
  sw: { n: 3, near: 34, t: 40, rest: 600, buff: 300 },
  ci: { n: 6, rx: 88, ry: 50, slot: 15, stay: 4, same: 1.35, diff: 0.85, gold: 1.5 },
};
var GM_PHY = { war: 1, grd: 1, arc: 1, ass: 1 };
var GMZ = {} /* 구역 → 물건 자리 */,
  GMS = {} /* "구역+종류+번호" → 상태 */,
  gmFx = [];

/* 씨앗 난수 (모든 화면이 같은 자리) */
function gmRnd(s) {
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
/* 둘레가 트인 바닥에서 자리 n개. R = 트여야 하는 반지름, sep = 서로 떨어질 거리, dn = 아래쪽으로 더 비울 거리(책장 뒤에 가려지지 않게) */
function gmPick(q, rnd, n, R, sep, taken, dn) {
  var out = [],
    ok = function (x, y) {
      for (var j = -R; j <= R; j += 16)
        for (var i = -R; i <= R; i += 16)
          if (i * i + j * j * 2.2 <= R * R && (!dfCell(q, x + i, y + j) || dfHgt(q, x + i, y + j)))
            return false;
      for (j = R; dn && j <= R + dn; j += 16)
        for (i = -R; i <= R; i += 16) if (!dfCell(q, x + i, y + j)) return false;
      return true;
    };
  for (var t = 0; t < 6000 && out.length < n; t++) {
    var x = q.o.x + 500 + Math.floor(rnd() * (DF_W - 600)),
      y = q.o.y + 90 + Math.floor(rnd() * (DF_H - 180));
    if (!ok(x, y)) continue;
    if (
      out.concat(taken).some(function (p) {
        return Math.hypot(p[0] - x, (p[1] - y) * 1.3) < (out.indexOf(p) >= 0 ? sep : 130);
      }) ||
      PORTALS.some(function (p) {
        return Math.hypot(p.x - x, p.y - y) < 150;
      })
    ) {
      if (t % 900 === 899) sep *= 0.8; /* 자리가 모자라면 조금씩 좁힘 */
      continue;
    }
    out.push([x, y]);
  }
  out.forEach(function (p) {
    taken.push(p);
  });
  return out;
}
function gmZone(k) {
  if (GMZ[k]) return GMZ[k];
  var q = DFZ[k],
    r = gmRnd(k.charCodeAt(0) * 7919 + k.charCodeAt(1) * 104729),
    T = [],
    Z = { k: k, f: !!GM_F[k] };
  if (Z.f) {
    Z.sw = gmPick(q, r, GM.sw.n, 40, 620, T, 48);
    Z.fl = gmPick(q, r, GM.fl.n, 36, 330, T, 40);
    Z.mn = gmPick(q, r, GM.mn.n, 32, 230, T);
    Z.po = [];
    for (var i = 0; i < GM.po.n; i++) Z.po.push(gmPick(q, r, 7, 48, 260, []));
  } else {
    Z.sw = gmPick(q, r, GM.sw.n, 40, 620, T, 48);
    Z.ci = gmPick(q, r, GM.ci.n, 72, 380, T, 64);
  }
  return (GMZ[k] = Z);
}
function gmHere() {
  var q = started && dfZoneAt(P.x, P.y);
  return q && (GM_F[q.k] || GM_W[q.k]) ? gmZone(q.k) : null;
}
function gmS(k, t, i) {
  var id = k + t + i;
  return GMS[id] || (GMS[id] = { on: 0, b: 0 });
}

/* ----- 움직이는 독 안개: 자리들을 차례로 이어 다님 ----- */
function gmFog(Z, i) {
  var L = Z.po[i];
  if (!L.length) return null;
  var t = Date.now() / 1000 / GM.po.leg + i * 1.7,
    s = Math.floor(t),
    f = t - s,
    a = L[s % L.length],
    b = L[(s + 1) % L.length];
  f = f * f * (3 - 2 * f);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}
function gmInFog(Z, x, y) {
  for (var i = 0; Z.po && i < Z.po.length; i++) {
    var c = gmFog(Z, i);
    if (c && inEll(x, y, c[0], c[1], GM.po.rx, GM.po.ry)) return true;
  }
  return false;
}
/* ----- 마법진 색: 0 빨강 · 1 파랑 · 2 금 ----- */
function gmCol(Z, i, slot) {
  var r = gmRnd(slot * 7349 + i * 911 + Z.k.charCodeAt(1) * 31);
  r();
  r();
  var v = r();
  return v < 0.44 ? 0 : v < 0.88 ? 1 : 2;
}
function gmColNow(Z, i) {
  var t = Date.now() / 1000 / GM.ci.slot + i * 0.37,
    s = Math.floor(t);
  return { c: gmCol(Z, i, s), f: t - s, n: gmCol(Z, i, s + 1) };
}
function gmMul(c) {
  if (c === 2) return GM.ci.gold;
  return !!GM_PHY[atkJob() || "war"] === (c === 0) ? GM.ci.same : GM.ci.diff;
}

/* ----- 부수기 · 밟기 (내가 한 것은 rm 없이, 남이 한 것은 rm = 보낸 사람) ----- */
var GM_T = { fl: 1, mn: 2, sw: 3 },
  GM_TN = ["", "fl", "mn", "sw"];
function gmDo(Z, t, i, rm) {
  var s = gmS(Z.k, t, i),
    p = Z[t] && Z[t][i],
    now = performance.now();
  if (!p) return;
  if (t !== "sw" ? s.b > now : s.on > now || s.b > now) return;
  if (!rm) netFx(["Y", p[0], p[1], 0, GM_T[t] * 100 + i]);
  if (t === "fl") {
    s.b = now + GM.fl.back * 1000;
    gmFx.push({ k: "hl", x: p[0], y: p[1] - 14, t: 0.8, T: 0.8, w: GM.fl.r * 1.9 });
    rings.push({ x: p[0], y: p[1], r: GM.fl.r, t: 0.7, T: 0.7, c: "255,225,140", q: 0.6 });
    if (!P.dead && inEll(P.x, P.y + 10, p[0], p[1], GM.fl.r, GM.fl.r * 0.6)) {
      var h = Math.round(P.max * GM.fl.heal);
      P.hp = Math.min(P.max, P.hp + h);
      fx.push({ x: P.x, y: P.y - 30, t: 1.1, s: "+" + h, c: "#7fe08a" });
      pfx("heal", P.x, P.y + 12, { follow: 1 });
    }
  } else if (t === "mn") {
    s.on = now + GM.mn.fuse * 1000;
    s.b = s.on + GM.mn.back * 1000;
    s.me = !rm;
    s.dn = 0;
  } else {
    s.on = now + GM.sw.t * 1000;
    rings.push({ x: p[0], y: p[1], r: 60, t: 0.5, T: 0.5, c: Z.f ? "255,190,90" : "170,200,255", q: 0.6 });
    var n = 0;
    for (var j = 0; j < Z.sw.length; j++) if (gmS(Z.k, "sw", j).on > now) n++;
    var nm = Z.f ? "뿌리 룬" : "별빛 책";
    if (n < Z.sw.length) {
      if (!rm || Math.hypot(P.x - p[0], P.y - p[1]) < 1200)
        fx.push({
          x: P.x,
          y: P.y - 46,
          t: 2.2,
          s: nm + " " + n + "/" + Z.sw.length + " · " + GM.sw.t + "초 안에 모두!",
          c: "#ffe9a8",
        });
    } else gmBless(Z);
  }
}
/* 셋을 다 켬: 그 사냥터에 있는 모두에게 축복 (10분에 한 번) */
function gmBless(Z) {
  var now = performance.now();
  for (var j = 0; j < Z.sw.length; j++) {
    var s = gmS(Z.k, "sw", j);
    s.on = now + 6000;
    s.b = now + GM.sw.rest * 1000;
  }
  if (Date.now() < (P.gmT || 0)) {
    fx.push({ x: P.x, y: P.y - 46, t: 2.4, s: "축복은 10분에 한 번 받을 수 있어요", c: "#c9d2ff" });
    return;
  }
  P.gmT = Date.now() + GM.sw.rest * 1000;
  P.gmB = Date.now() + GM.sw.buff * 1000;
  fx.push({
    x: P.x,
    y: P.y - 50,
    t: 3,
    s: (Z.f ? "세계수의 축복!" : "별빛의 축복!") + " 5분 동안 경험치 · 골드 +20%",
    c: "#ffe27a",
  });
  pfx("lvup", P.x, P.y + 12, { follow: 1 });
  if (typeof runeRoll === "function") runeRoll("gm", Z.k); /* 스킬 룬 하나 (rune.js) */
}
/* 공격이 닿은 자리의 꽃 · 지뢰 */
function gmStrike(Z, x, y, r) {
  if (!Z || !Z.f) return;
  ["fl", "mn"].forEach(function (t) {
    Z[t].forEach(function (p, i) {
      if (Math.hypot(p[0] - x, p[1] - 12 - y) < r) gmDo(Z, t, i);
    });
  });
}

/* ----- 매 프레임 ----- */
var gmTk = 0,
  gmBuf = { c: -1, t: 0 };
function gmTick(dt) {
  for (var i = gmFx.length - 1; i >= 0; i--) if ((gmFx[i].t -= dt) <= 0) gmFx.splice(i, 1);
  if (gmBuf.t > 0) gmBuf.t -= dt;
  var Z = gmHere();
  if (!Z) {
    gmBuf.t = 0;
    return;
  }
  var now = performance.now();
  Z.sw.forEach(function (p, i) {
    if (!P.dead && inEll(P.x, P.y + 10, p[0], p[1], GM.sw.near, GM.sw.near * 0.7)) gmDo(Z, "sw", i);
  });
  if (Z.f) {
    Z.mn.forEach(function (p, i) {
      var s = gmS(Z.k, "mn", i);
      if (!P.dead && inEll(P.x, P.y + 10, p[0], p[1], GM.mn.near, GM.mn.near * 0.7)) gmDo(Z, "mn", i);
      if (s.on && s.on <= now && !s.dn) gmBoom(Z, p, s);
    });
    /* 날아가는 화살 · 마법이 닿으면 */
    parr.concat(j2p).forEach(function (a) {
      if (!a.rm && a.k !== "spear") gmStrike(Z, a.x, a.y, 24);
    });
    gmTk -= dt;
    if (gmTk <= 0) {
      gmTk = GM.po.tk;
      if (!P.dead && !P.safe && !P.asc && !DEV.god && !hidMiss() && gmInFog(Z, P.x, P.y + 8)) {
        var d = Math.max(1, Math.round(P.max * GM.po.hp));
        if (P.hp - d >= 1) {
          P.hp -= d;
          fx.push({ x: P.x + rnd(-8, 8), y: P.y - 26, t: 0.7, s: "-" + d, c: "#d08bff" });
        }
      }
    }
  } else
    Z.ci.forEach(function (p, i) {
      if (P.dead || !inEll(P.x, P.y + 10, p[0], p[1], GM.ci.rx, GM.ci.ry)) return;
      var c = gmColNow(Z, i).c;
      if (gmBuf.t <= 0 || gmBuf.c !== c)
        fx.push({
          x: P.x,
          y: P.y - 40,
          t: 1.3,
          s: "공격력 ×" + gmMul(c),
          c: ["#ff9a9a", "#9ccbff", "#ffe27a"][c],
        });
      gmBuf.c = c;
      gmBuf.t = GM.ci.stay;
    });
}
function gmBoom(Z, p, s) {
  s.dn = 1;
  gmFx.push({ k: "mn4", x: p[0], y: p[1] + 14, t: 0.45, T: 0.45, w: 230, one: 1 });
  rings.push({ x: p[0], y: p[1], r: GM.mn.r, t: 0.4, T: 0.4, c: "255,120,70", q: 0.6 });
  if (Math.hypot(P.x - p[0], P.y - p[1]) < 420) shk = Math.max(shk, 5);
  if (
    !P.dead &&
    !P.safe &&
    !P.asc &&
    !DEV.god &&
    !hidMiss() &&
    inEll(P.x, P.y + 10, p[0], p[1], GM.mn.r, GM.mn.r * 0.6)
  ) {
    var d = Math.min(P.hp - 1, Math.round(P.max * GM.mn.me));
    if (d > 0) {
      P.hp -= d;
      P.hit = 0.25;
      fx.push({ x: P.x, y: P.y - 28, t: 0.9, s: "-" + d, c: "#ff8b6b" });
    }
  }
  if (!s.me || P.dead) return;
  var dm = Math.round(baseDmg() * GM.mn.mob),
    cr = critTake();
  mobs.forEach(function (m) {
    if (
      m.dead ||
      m.hide ||
      m.pvp ||
      !inEll(m.x, m.y + 8, p[0], p[1], GM.mn.r + m.r * 0.5, GM.mn.r * 0.6 + m.r * 0.3)
    )
      return;
    pfxCrit = cr;
    hitMob(m, dm, 10);
  });
  mobs = mobs.filter(function (m) {
    return !m.dead;
  });
}

/* ----- 그림 ----- */
function gmIm(k) {
  var im = IMG["gm_" + k];
  return im && im.naturalWidth ? im : null;
}
function gmPut(im, x, y, w, foot, a) {
  var h = (im.height * w) / im.width;
  g.globalAlpha = a === undefined ? 1 : a;
  g.drawImage(im, Math.round(x - w / 2), Math.round(y - (foot ? h : h / 2)), Math.round(w), Math.round(h));
  g.globalAlpha = 1;
}
function gmSee(p, r) {
  return Math.abs(p[0] - CCX) < 640 + r && Math.abs(p[1] - CCY) < 420 + r;
}
function gmDrawLow() {
  var Z = gmHere();
  if (!Z) return;
  var now = performance.now(),
    im;
  g.save();
  if (Z.ci)
    Z.ci.forEach(function (p, i) {
      if (!gmSee(p, 100)) return;
      var q = gmColNow(Z, i),
        left = (1 - q.f) * GM.ci.slot,
        nm = ["rd", "bl", "gd"],
        inr = inEll(P.x, P.y + 10, p[0], p[1], GM.ci.rx, GM.ci.ry);
      /* 색이 바뀌기 2.5초 전부터 다음 색이 비침 */
      var k = left < 2.5 ? 0.5 + 0.5 * Math.sin(now / 110) : 0;
      if ((im = gmIm(nm[q.c] + (inr ? 3 + (Math.floor(now / 160) % 3) : 1 + (Math.floor(now / 420) & 1)))))
        gmPut(im, p[0], p[1], 186, 0, 0.92 - k * 0.6);
      if (k > 0 && q.n !== q.c && (im = gmIm(nm[q.n] + 1))) gmPut(im, p[0], p[1], 186, 0, k * 0.6);
    });
  Z.sw.forEach(function (p, i) {
    if (!gmSee(p, 80)) return;
    var s = gmS(Z.k, "sw", i),
      on = s.on > now;
    im = gmIm(
      Z.f
        ? "sw" + (on ? 4 + (Math.floor(now / 220) & 1) : s.b > now ? 0 : 1 + (Math.floor(now / 500) & 1))
        : "st" + (on ? 3 + (Math.floor(now / 200) % 3) : 0),
    );
    if (!im) return;
    if (Z.f) gmPut(im, p[0], p[1] + 4, 101, 0, s.b > now && !on ? 0.6 : 1);
    else gmPut(im, p[0], p[1] + 26, 85, 1, s.b > now && !on ? 0.75 : 1);
    if (on && s.b <= now) {
      g.font = "12px DungGeunMo, sans-serif";
      g.textAlign = "center";
      g.fillStyle = "rgba(0,0,0,.6)";
      g.fillText(Math.ceil((s.on - now) / 1000), p[0] + 1, p[1] - 39);
      g.fillStyle = "#ffe9a8";
      g.fillText(Math.ceil((s.on - now) / 1000), p[0], p[1] - 40);
    }
  });
  if (Z.f) {
    Z.fl.forEach(function (p, i) {
      if (!gmSee(p, 60)) return;
      var left = (gmS(Z.k, "fl", i).b - now) / 1000,
        f =
          left > GM.fl.back - 0.5
            ? 4
            : left > GM.fl.back * 0.5
              ? 5
              : left > 3
                ? 0
                : left > 0
                  ? 1
                  : 2 + (Math.floor(now / 520 + i) & 1);
      if ((im = gmIm("fl" + f))) gmPut(im, p[0], p[1] + 14, 80, 1);
    });
    Z.mn.forEach(function (p, i) {
      if (!gmSee(p, 60)) return;
      var s = gmS(Z.k, "mn", i),
        f = -1;
      if (s.on > now) f = 2 + (Math.floor(now / 90) & 1);
      else if (s.b > now) f = now - s.on < 900 ? (now - s.on < 380 ? -1 : 5) : s.b - now < 1200 ? 0 : -1;
      else f = Math.floor(now / 600 + i) & 1;
      if (f >= 0 && (im = gmIm("mn" + f)))
        gmPut(
          im,
          p[0],
          p[1] + 14,
          s.on > now ? 88 + 12 * (1 - (s.on - now) / 700) : 78,
          1,
          f === 5 ? 1 - (now - s.on - 380) / 600 : 1,
        );
      if (s.on > now) {
        var r = GM.mn.r;
        g.strokeStyle = "rgba(255,130,90,.75)";
        g.lineWidth = 2;
        g.beginPath();
        g.ellipse(p[0], p[1], r, r * 0.6, 0, 0, 6.283);
        g.stroke();
      }
    });
  }
  g.restore();
}
function gmDrawTop() {
  g.save();
  gmFx.forEach(function (f) {
    var p = 1 - f.t / f.T,
      im = gmIm(f.one ? f.k : f.k + Math.min(5, Math.floor(p * 6)));
    if (im) gmPut(im, f.x, f.y, f.w * (f.one ? 0.8 + 0.3 * p : 1), f.one, Math.min(1, (f.t / f.T) * 2.5));
  });
  var Z = gmHere();
  if (Z && Z.f) {
    var now = performance.now();
    for (var i = 0; i < Z.po.length; i++) {
      var c = gmFog(Z, i);
      if (!c || !gmSee(c, 140)) continue;
      var t = now / 420 + i * 2,
        s = Math.floor(t),
        L = [1, 2, 3, 4, 3, 2],
        a = gmIm("po" + L[s % 6]),
        b = gmIm("po" + L[(s + 1) % 6]),
        k = t - s;
      /* 두 칸을 겹쳐서 부드럽게 (안에 있으면 앞이 보이게 옅게) */
      var al = inEll(P.x, P.y, c[0], c[1], 130, 70) ? 0.5 : 0.8;
      if (a) gmPut(a, c[0], c[1] - 6, 258, 0, al * (1 - k * 0.5));
      if (b) gmPut(b, c[0], c[1] - 6, 258, 0, al * k * 0.5);
    }
  }
  g.restore();
}

/* ----- 원래 함수에 끼우기 ----- */
(function () {
  var up = update,
    e0 = drawExtras,
    t0 = drawSDTop,
    at = attack,
    sk = skill,
    s2 = skill2,
    s3 = skill3,
    am = atkMul,
    hm = hitMob,
    np = netFxPlay,
    bt = j2BuffTxt,
    xm = xpMul,
    sb = setBon,
    ss = snapSave,
    as = applySave;
  update = function (dt) {
    up(dt);
    gmTick(dt);
  };
  drawExtras = function () {
    e0.apply(this, arguments);
    gmDrawLow();
  };
  drawSDTop = function () {
    t0.apply(this, arguments);
    gmDrawTop();
  };
  /* 때린 자리: 근접은 앞쪽(무기 닿는 거리), 모든 직업이 바로 곁 60px. 화살·구슬은 gmTick이 날아가는 것을 봄 */
  attack = function () {
    var c0 = P.cd;
    at();
    if (P.cd <= c0 || P.cd <= 0) return;
    var Z = gmHere();
    if (!Z || !Z.f) return;
    var J = atkJob(),
      R = J === "arc" || J === "mag" ? 60 : clsOf().R,
      fl = Math.hypot(P.face.x, P.face.y) || 1;
    if (J === "hea") gmStrike(Z, P.x, P.y - 8, R);
    else gmStrike(Z, P.x + (P.face.x / fl) * R * 0.5, P.y - 8 + (P.face.y / fl) * R * 0.5, R * 0.5 + 24);
  };
  function around(fn, key) {
    return function () {
      var c0 = P[key];
      fn();
      if (P[key] > c0 && P[key] > 0) gmStrike(gmHere(), P.x, P.y - 8, 110);
    };
  }
  skill = around(sk, "sk");
  skill2 = around(s2, "sk2");
  skill3 = around(s3, "sk3");
  atkMul = function () {
    return am() * (gmBuf.t > 0 ? gmMul(gmBuf.c) : 1);
  };
  hitMob = function (m, dmg, kb) {
    var z = !m.pvp && (MT[m.type] || {}).z;
    if (z && GM_F[z] && gmInFog(gmZone(z), m.x, m.y + 6)) dmg = Math.round(dmg * GM.po.vu);
    return hm(m, dmg, kb);
  };
  netFxPlay = function (f, e) {
    if (e[1] !== "Y") return np(f, e);
    var Z = gmHere(),
      v = e[5] | 0,
      t = GM_TN[Math.floor(v / 100)],
      p = Z && Z[t] && Z[t][v % 100];
    if (p && Math.abs(p[0] - e[2]) < 3) gmDo(Z, t, v % 100, f);
  };
  j2BuffTxt = function () {
    var t = bt();
    if (gmBuf.t > 0) t += ["🔴 붉은", "🔵 푸른", "🟡 금빛"][gmBuf.c] + " 마법진 ×" + gmMul(gmBuf.c) + "  ";
    if (P.gmB > Date.now()) t += "🌟 축복 " + Math.ceil((P.gmB - Date.now()) / 60000) + "분  ";
    return t;
  };
  setBon = function (k) {
    return sb(k) + (k === "gd" && P.gmB > Date.now() ? 0.2 : 0);
  };
  xpMul = function () {
    return xm.apply(this, arguments) * (P.gmB > Date.now() ? 1.2 : 1);
  };
  snapSave = function () {
    var s = ss();
    if (!(P.gmT > Date.now())) return s;
    var o = JSON.parse(s);
    o.gm = [P.gmT, P.gmB || 0];
    return JSON.stringify(o);
  };
  applySave = function (s) {
    var r = as.apply(this, arguments);
    if (s && Array.isArray(s.gm)) {
      P.gmT = Math.min(+s.gm[0] || 0, Date.now() + GM.sw.rest * 1000);
      P.gmB = Math.min(+s.gm[1] || 0, Date.now() + GM.sw.buff * 1000);
    }
    return r;
  };
})();
["fl", "hl", "po", "sw", "mn", "rd", "bl", "gd", "st"].forEach(function (k) {
  for (var i = 0; i < 6; i++) {
    if (IMG["gm_" + k + i]) continue;
    var im = new Image();
    im.src = "img/gm_" + k + i + ".png";
    IMG["gm_" + k + i] = im;
  }
});
