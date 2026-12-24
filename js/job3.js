"use strict";
/* 3차 전직 궁극기 (R 키 · #skl3) — 유저 요청 2026.12.20 "궁극기 느낌이 강했으면"
   Lv.300(J3_LV)부터 전직 교관에게 50만 G(J3_COST)로 배움(P.j3). 쿨 30초, 마나는 마나표(stats-potions.js mpCost).
   검사 대지 붕괴: 칼을 바닥에 꽂아 둘레 적을 띄우고 기절 · 마법사 메테오: 힐러 치유 범위보다 조금 넓은 곳의 적에게 운석 ·
   궁수 폭풍 화살: 사방으로 화살 3번 · 힐러 축복의 날개: 주변 아군 공격력·공격 속도·이동 속도 버프 · 암살자 그림자 은신: 5초 은신 + 피해 ×1.5
   그림 img/j3_* = tools/cut-job3-fx.py (유저 캐릭터 시트 오른쪽 이펙트 · 아래 아이콘). 다른 사람 화면은 netFx "K"로 그림만 */
var J3_LV = 300,
  J3_COST = 500000,
  J3_CD = 30,
  J3_WAR = { r: 210, dm: 30, air: 0.9, stun: 3, delay: 0.35 } /* 반경 · 피해 배율 · 떠 있는 시간 · 기절 */,
  J3_MAG = {
    r: 310 /* 250 → 310 (2026.12.23 "범위가 작음") */,
    n: 14 /* 12 → 14 ("투사체 개수 조금만 더") */,
    dm: 4.8 /* 4 → 4.8 (2026.12.21 "마법사 좀 더 버프") */,
    hr: 90,
    fall: 0.6,
    gap: 0.12,
  } /* 범위(힐러 200보다 넓게) · 운석 수 · 한 개 피해 · 폭발 반경 */,
  J3_ARC = {
    waves: 3,
    n: 32,
    dm: 5,
    gap: 0.35,
    sp: 520,
    life: 0.8,
    pn: 3,
  } /* 3번 · 한 번에 32발 · 꿰뚫기 3마리 */,
  J3_HEA = {
    r: 300,
    t: 12,
    ak: 1.3,
    mv: 1.2,
  } /* 버프 반경 · 시간 · 공격력 · 이동 속도 (공격 속도 J3_HEA_AS) */,
  J3_HEA_AS = 1.3,
  J3_ASS = { t: 5, dm: 1.5 };
var J3_INFO = {
  war: [
    "대지 붕괴",
    "칼을 바닥에 꽂아 둘레 적을 공중에 띄우고(피해 ×" + J3_WAR.dm + ") " + J3_WAR.stun + "초 기절",
  ],
  mag: [
    "메테오",
    "주변 넓은 범위의 적들에게 운석 " + J3_MAG.n + "개가 떨어짐(한 개 ×" + J3_MAG.dm + ", 폭발 범위)",
  ],
  arc: [
    "폭풍 화살",
    "사방으로 화살 " + J3_ARC.n + "발을 " + J3_ARC.waves + "번 뿌림(한 발 ×" + J3_ARC.dm + ", 꿰뚫음)",
  ],
  hea: [
    "축복의 날개",
    "주변 아군(나 포함) " + J3_HEA.t + "초 동안 공격력 +30% · 공격 속도 +30% · 이동 속도 +20%",
  ],
  ass: ["그림자 은신", J3_ASS.t + "초 동안 은신(몬스터가 못 봄) · 기본 공격과 스킬 피해 ×" + J3_ASS.dm],
};
var J3_JOBS = ["war", "mag", "hea", "arc", "ass"];
[
  "j3_ic_war",
  "j3_ic_arc",
  "j3_ic_hea",
  "j3_ic_mag",
  "j3_ic_ass",
  "j3_war_pillar",
  "j3_war_rock",
  "j3_war_burst",
  "j3_mag_comet",
  "j3_mag_boom",
  "j3_mag_ring",
  "j3_mag_circle",
  "j3_arc_arrow",
  "j3_arc_ring",
  "j3_hea_circle",
  "j3_hea_wing",
  "j3_ass_smoke",
  "j3_ass_cloud",
].forEach(function (k) {
  SPR[k] = "img/" + k + ".webp";
  var im = new Image();
  im.src = SPR[k];
  IMG[k] = im;
});
var j3p = [] /* 피해 주는 것: 검사 꽂기 · 운석 · 화살 물결 · 화살 */,
  j3fx = [] /* 그림만 */,
  j3Flash = 0; /* 궁극기 쓸 때 화면 번쩍 */

function j3Ok() {
  return !!(P.job && P.j3);
}
function j3Cost() {
  return mpCost(2); /* 마나표 MP_LV·MP_JOB (stats-potions.js) */
}
function skill3() {
  if (!P.job || P.dead || P.stun > 0) return;
  if (!P.j3) {
    fx.push({ x: P.x, y: P.y - 30, t: 1.2, s: "Lv." + J3_LV + " 전직 교관에게 배우세요", c: "#ffd27a" });
    return;
  }
  if (P.sk3 > 0) return;
  if (P.job !== "hea" && P.job !== "ass" && safeNo()) return;
  var cost = j3Cost();
  if (P.mp < cost) {
    fx.push({ x: P.x, y: P.y - 30, t: 1, s: "마나 부족", c: "#8fb4ff" });
    return;
  }
  P.mp -= cost;
  P.sk3 = skCdMax(3);
  var fl = Math.hypot(P.face.x, P.face.y) || 1,
    a = Math.atan2(P.face.y / fl, P.face.x / fl);
  j3Cast(P.job, P.x, P.y, a, false);
  netFx(["K", P.x, P.y, a, J3_JOBS.indexOf(P.job)]);
}
/* 이름 크게 + 화면 흔들림 (나만) */
function j3Shout(job, x, y) {
  var c = {
    war: "#ff4a3a",
    mag: "#c89bff",
    arc: "#7dff8a",
    hea: "#ffe27a",
    ass: "#b98bff",
    nec: "#d07dff",
    grd: "#ffe27a",
  }[job];
  fx.push({ x: x, y: y - 46, t: 1.6, s: J3_INFO[job][0] + "!", c: c, big: 1 });
  j3Flash = 0.35;
  if (typeof shk !== "undefined") shk = Math.max(shk, 7);
}
/* rm = 다른 사람이 쓴 것(그림만), o = 그 사람(others) */
function j3Cast(job, x, y, a, rm, o) {
  if (!J3_INFO[job]) return;
  if (!rm) j3Shout(job, x, y);
  if (job === "war") {
    j3fx.push({ k: "pillar", x: x, y: y, t: 1.1, T: 1.1 });
    j3p.push({
      k: "war",
      x: x,
      y: y,
      t: J3_WAR.delay,
      rm: rm,
      d: rm ? 0 : Math.round(baseDmg() * J3_WAR.dm),
      cr: critTake(),
    });
  } else if (job === "mag") {
    j3fx.push({ k: "circle", x: x, y: y, t: 1.4, T: 1.4 });
    rings.push({
      x: x,
      y: y,
      r: J3_MAG.r,
      q: 0.6,
      t: 1.2,
      T: 1.2,
      c: "200,155,255",
    }); /* 운석이 떨어지는 범위 */
    /* 범위 안 적에게 차례로(가까운 순, 운석이 남으면 다시 처음부터). 적이 없으면 범위 안 아무 데나 */
    var tg = [];
    mobs.forEach(function (m) {
      if (m.dead || m.hide || m.pvp || (!rm && aimOff(m))) return;
      if (
        inEll(m.x, m.y, x, y, J3_MAG.r + mobBR(m), (J3_MAG.r + mobBR(m)) * 0.6) ||
        (BHB[m.type] && bHit(m, x, y - 8, J3_MAG.r * 0.6))
      )
        tg.push(m);
    });
    tg.sort(function (p, q) {
      return Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y);
    });
    for (var i = 0; i < J3_MAG.n; i++) {
      var m = tg.length ? tg[i % tg.length] : null,
        r = Math.random() * J3_MAG.r * 0.85,
        an = Math.random() * 6.28,
        tx = m ? m.x + rnd(-14, 14) : x + Math.cos(an) * r,
        ty = m ? m.y + rnd(-8, 8) : y + Math.sin(an) * r * 0.6;
      j3p.push({
        k: "met",
        x: tx,
        y: ty,
        t: J3_MAG.fall + i * J3_MAG.gap,
        T: J3_MAG.fall,
        rm: rm,
        d: rm ? 0 : Math.round(baseDmg() * J3_MAG.dm),
        cr: critTake(),
      });
    }
  } else if (job === "arc") {
    j3fx.push({
      k: "aring",
      x: x,
      y: y,
      t: J3_ARC.gap * J3_ARC.waves + 0.4,
      T: J3_ARC.gap * J3_ARC.waves + 0.4,
    });
    for (var w = 0; w < J3_ARC.waves; w++)
      j3p.push({ k: "wave", x: x, y: y, t: w * J3_ARC.gap, w: w, rm: rm, o: rm ? o : null });
  } else if (job === "hea") {
    j3fx.push({ k: "hcircle", x: x, y: y, t: 1.3, T: 1.3 });
    rings.push({ x: x, y: y + 10, r: J3_HEA.r, t: 0.9, T: 0.9, c: "255,230,140" });
    /* 나 + 범위 안 아군. 다른 사람이 썼으면 내가 범위 안일 때 나에게 버프 */
    if (
      !P.dead &&
      !(typeof duelOn === "function" && duelOn()) &&
      inEll(P.x, P.y, x, y, J3_HEA.r, J3_HEA.r * 0.6)
    ) {
      P.hb3 = J3_HEA.t;
      fx.push({ x: P.x, y: P.y - 34, t: 1.4, s: "축복! 공격·공속·이속 ↑", c: "#ffe27a" });
    }
    if (rm && o) o.hb3T = performance.now() + J3_HEA.t * 1000;
  } else if (job === "ass") {
    j3fx.push({ k: "smoke", x: x, y: y, t: 0.9, T: 0.9 });
    if (!rm) {
      P.hid3 = J3_ASS.t;
      /* 지금 나를 쫓던 몬스터는 놓침 */
      mobs.forEach(function (m) {
        if (!m.dead && (!m.provId || m.provId === MY_ID)) m.prov = 0;
      });
    } else if (o) o.hid3T = performance.now() + J3_ASS.t * 1000;
  }
}
/* 화살이 몸에서 이만큼 떨어진 곳에서 시작 (유저 2026.12.21 "몬스터에 붙어서 쏘면 한 방에 다 들어감" → 16 → 80) */
var J3_ARC_R0 = 80;
function j3Arrow(x, y, an, rm) {
  j3p.push({
    k: "arw",
    x: x + Math.cos(an) * J3_ARC_R0,
    y: y - 10 + Math.sin(an) * J3_ARC_R0,
    vx: Math.cos(an) * J3_ARC.sp,
    vy: Math.sin(an) * J3_ARC.sp,
    a: an,
    t: J3_ARC.life,
    hs: [],
    rm: rm,
    d: rm ? 0 : Math.round(sklDmg() * J3_ARC.dm),
    cr: critTake(),
  });
}
function j3Boss(m) {
  return !!MT[m.type].boss;
}
/* tickPlayer (j2Tick 감싸기) */
function j3Tick(dt) {
  if (P.sk3 > 0) P.sk3 -= dt;
  if (P.hb3 > 0) P.hb3 -= dt;
  if (P.hid3 > 0) {
    P.hid3 -= dt;
    if (P.hid3 <= 0) fx.push({ x: P.x, y: P.y - 34, t: 1, s: "은신 풀림", c: "#b98bff" });
  }
  if (j3Flash > 0) j3Flash -= dt;
  mobs.forEach(function (m) {
    if (m.air > 0) m.air -= dt;
  });
  var add = [];
  j3p.forEach(function (p) {
    p.t -= dt;
    if (p.k === "war") {
      if (p.t > 0 || p.done) return;
      p.done = 1;
      j3fx.push({ k: "rock", x: p.x, y: p.y, t: 0.8, T: 0.8 });
      j3fx.push({ k: "burst", x: p.x, y: p.y - 20, t: 0.5, T: 0.5 });
      mobs.forEach(function (m) {
        if (m.dead || m.hide || m.pvp) return;
        var R = J3_WAR.r + mobBR(m);
        if (!inEll(m.x, m.y, p.x, p.y, R, R * 0.6) && !(BHB[m.type] && bHit(m, p.x, p.y - 8, J3_WAR.r)))
          return;
        if (!j3Boss(m)) m.air = J3_WAR.air;
        if (p.rm) return;
        pfxCrit = !!p.cr;
        hitMob(m, p.d, 0);
        mobStatus(m, "n", J3_WAR.stun);
      });
      return;
    }
    if (p.k === "met") {
      if (p.t > 0 || p.done) return;
      p.done = 1;
      j3fx.push({ k: "boom", x: p.x, y: p.y, t: 0.5, T: 0.5 });
      if (typeof shk !== "undefined" && !p.rm) shk = Math.max(shk, 3);
      if (!p.rm)
        mobs.forEach(function (m) {
          if (m.dead || m.hide || m.pvp) return;
          var R = J3_MAG.hr + mobBR(m);
          if (inEll(m.x, m.y, p.x, p.y, R, R * 0.6) || (BHB[m.type] && bHit(m, p.x, p.y - 8, J3_MAG.hr))) {
            pfxCrit = !!p.cr;
            hitMob(m, p.d, 6);
          }
        });
      return;
    }
    if (p.k === "wave") {
      if (p.t > 0 || p.done) return;
      p.done = 1;
      /* 쏜 사람이 움직였으면 그 자리에서 (나만, 다른 사람은 받은 자리) */
      var sx = p.rm ? (p.o ? p.o.dx || p.x : p.x) : P.x,
        sy = p.rm ? (p.o ? p.o.dy || p.y : p.y) : P.y,
        off = (p.w * Math.PI) / J3_ARC.n;
      for (var i = 0; i < J3_ARC.n; i++) add.push([sx, sy, off + (i * 2 * Math.PI) / J3_ARC.n, p.rm]);
      return;
    }
    if (p.k === "arw") {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.rm) return;
      mobs.forEach(function (m) {
        if (p.t <= 0 || m.dead || m.hide || m.pvp || p.hs.indexOf(m) >= 0) return;
        if (BHB[m.type] ? bHit(m, p.x, p.y, 10) : Math.hypot(m.x - p.x, mobCY(m) - p.y) < 14 + mobBR(m)) {
          p.hs.push(m);
          pfxCrit = !!p.cr;
          hitMob(m, p.d, 6);
          if (p.hs.length >= J3_ARC.pn) p.t = 0;
        }
      });
    }
  });
  add.forEach(function (q) {
    j3Arrow(q[0], q[1], q[2], q[3]);
  });
  j3p = j3p.filter(function (p) {
    return p.k === "arw" ? p.t > 0 : !p.done;
  });
  j3fx.forEach(function (f) {
    f.t -= dt;
  });
  j3fx = j3fx.filter(function (f) {
    return f.t > 0;
  });
  mobs = mobs.filter(function (m) {
    return !m.dead;
  });
}
(function () {
  var t2 = j2Tick;
  j2Tick = function (dt) {
    t2(dt);
    j3Tick(dt);
  };
})();

/* ---------- 버프 · 은신 효과 ---------- */
(function () {
  var am = atkMul,
    sm = spdMul,
    bd = baseDmg;
  atkMul = function () {
    return am() * (P.hb3 > 0 ? J3_HEA.ak : 1);
  };
  spdMul = function () {
    return sm() * (P.hb3 > 0 ? J3_HEA.mv : 1);
  };
  baseDmg = function () {
    var d = bd();
    return P.hid3 > 0 && P.job === "ass" ? Math.round(d * J3_ASS.dm) : d;
  };
})();

/* ---------- 그리기 ---------- */
/* 떠오른 몬스터(검사 궁극기)는 위로 들어 올려 그림 */
(function () {
  var dm = drawMob;
  drawMob = function (m) {
    if (!(m.air > 0)) return dm(m);
    var q = 1 - m.air / J3_WAR.air,
      lift = Math.sin(Math.PI * q) * 46;
    g.save();
    g.translate(0, -lift);
    try {
      dm(m);
    } finally {
      g.restore();
    }
  };
})();
/* 은신 중인 캐릭터(나 · 다른 사람)는 흐리게: drawPlayer는 core.js에서 P.hid3를 봄, 무기는 여기서 */
(function () {
  var dw = drawWeapon;
  drawWeapon = function (pass) {
    if (!(P.hid3 > 0) && !P.asc) return dw(pass);
    var a0 = g.globalAlpha;
    g.globalAlpha = P.asc ? 0.15 : 0.3;
    try {
      dw(pass);
    } finally {
      g.globalAlpha = a0;
    }
  };
})();
function j3Img(im, x, y, w, a, al) {
  if (!im || !im.width) return;
  var h = (w * im.height) / im.width;
  g.save();
  g.globalAlpha = Math.max(0, Math.min(1, al == null ? 1 : al));
  g.translate(Math.round(x), Math.round(y));
  if (a) g.rotate(a);
  g.drawImage(im, -w / 2, -h / 2, w, h);
  g.restore();
}
function drawJ3() {
  var now = performance.now();
  /* 기절 별 */
  mobs.forEach(function (m) {
    if (!m.st || !(m.st.n > 0) || m.dead || m.hide) return;
    if (Math.abs(m.x - CCX) > 700 || Math.abs(m.y - CCY) > 520) return;
    var cy = mobCY(m) - Math.max(14, mobBR(m)) - 10 - (m.air > 0 ? 40 : 0);
    g.fillStyle = "#ffe066";
    g.font = "12px DungGeunMo, sans-serif";
    g.textAlign = "center";
    for (var i = 0; i < 3; i++) {
      var an = now / 260 + (i * 6.28) / 3;
      g.fillText("★", m.x + Math.cos(an) * 14, cy + Math.sin(an) * 4);
    }
  });
  /* 축복 받은 사람: 등 뒤 날개 */
  if (P.hb3 > 0 && !P.dead)
    j3Img(IMG.j3_hea_wing, P.x, P.y - 22, 64, 0, Math.min(1, P.hb3) * (0.55 + 0.15 * Math.sin(now / 150)));
  Object.keys(others).forEach(function (id) {
    var o = others[id];
    if (o.hb3T > now && !o.dead && o.dx != null)
      j3Img(IMG.j3_hea_wing, o.dx, o.dy - 22, 64, 0, 0.55 + 0.15 * Math.sin(now / 150));
  });
  j3fx.forEach(function (f) {
    var q = f.t / f.T,
      p = 1 - q;
    if (f.k === "pillar") j3Img(IMG.j3_war_pillar, f.x, f.y - 40, 150 + p * 40, 0, Math.min(1, q * 2));
    else if (f.k === "rock")
      j3Img(IMG.j3_war_rock, f.x, f.y - 10 - p * 20, 2 * J3_WAR.r * (0.8 + p * 0.3), 0, q);
    else if (f.k === "burst") j3Img(IMG.j3_war_burst, f.x, f.y, 200 + p * 120, 0, q);
    else if (f.k === "circle") j3Img(IMG.j3_mag_circle, f.x, f.y - 50, 150, 0, Math.min(1, q * 2));
    else if (f.k === "boom") j3Img(IMG.j3_mag_boom, f.x, f.y - 30, 2 * J3_MAG.hr * (0.7 + p * 0.35), 0, q);
    else if (f.k === "aring") j3Img(IMG.j3_arc_ring, f.x, f.y - 20, 190, 0, Math.min(1, q * 2));
    else if (f.k === "hcircle")
      j3Img(IMG.j3_hea_circle, f.x, f.y - 20, 2 * J3_HEA.r * (0.7 + p * 0.3), 0, Math.min(1, q * 2));
    else if (f.k === "smoke") j3Img(IMG.j3_ass_smoke, f.x, f.y - 30, 110 + p * 40, 0, q);
  });
  j3p.forEach(function (p) {
    if (p.k === "met" && p.t > 0) {
      /* 떨어질 자리 + 비스듬히 떨어지는 운석 (마지막 T초) */
      if (p.t <= p.T) {
        var q = 1 - p.t / p.T;
        j3Img(IMG.j3_mag_ring, p.x, p.y, 2 * J3_MAG.hr, 0, 0.4 + 0.5 * q);
        var h = (1 - q) * 300,
          an = Math.atan2(1, 0.45);
        j3Img(IMG.j3_mag_comet, p.x - h * 0.45, p.y - 20 - h, 90, an, 1);
      }
    } else if (p.k === "arw") j3Img(IMG.j3_arc_arrow, p.x, p.y, 46, p.a, Math.min(1, p.t * 4));
  });
}
(function () {
  var d2 = drawJ2;
  drawJ2 = function () {
    d2();
    drawJ3();
  };
})();

/* ---------- HUD · 버프 줄 · 전직 교관 창 ---------- */
function j3Hud() {
  var b = $("skl3");
  if (!b) return;
  setDisp(b, j3Ok() ? "flex" : "none");
  if (!j3Ok()) return;
  b.classList.toggle("nomp", P.mp < j3Cost());
  b.classList.toggle("ready", !(P.sk3 > 0));
  var key = skIc(3) + "|" + (P.sk3 > 0 ? Math.ceil(P.sk3) : kbL("sk3"));
  if (b._k !== key) {
    b._k = key;
    b.innerHTML =
      '<img src="' +
      SPR[skIc(3)] +
      '" alt=""><span>' +
      (P.sk3 > 0 ? Math.ceil(P.sk3) : kbL("sk3")) +
      "</span>";
  }
  var deg = P.sk3 > 0 ? Math.round((P.sk3 / skCdMax(3)) * 360) : 0;
  if (b._deg !== deg) {
    b._deg = deg;
    b.style.background = "conic-gradient(rgba(20,20,20,.62) " + deg + "deg,var(--panel) 0)";
  }
}
(function () {
  var h2 = j2Hud,
    bt = j2BuffTxt,
    jh = j2JobHtml;
  j2Hud = function () {
    h2();
    j3Hud();
  };
  j2BuffTxt = function () {
    var t = bt();
    if (P.hb3 > 0) t += "🪽 축복 " + Math.ceil(P.hb3) + "초  ";
    if (P.hid3 > 0) t += "🌑 은신 " + Math.ceil(P.hid3) + "초  ";
    return t;
  };
  j2JobHtml = function () {
    var h = jh();
    if (!P.job) return h;
    var I = skInf(3);
    h +=
      '<div class="j2box j3box"><img src="' +
      SPR[skIc(3)] +
      '" alt=""><div><b>3차 전직 궁극기: ' +
      I[0] +
      " (" +
      kbL("sk3") +
      ")</b><small>" +
      I[1] +
      " · 쿨타임 " +
      skCdMax(3) +
      "초</small>";
    if (P.j3) h += '<small class="j2ok">✔ 배웠어요 · ' + kbL("sk3") + " 키로 사용</small>";
    else if (P.lv < J3_LV)
      h += '<small class="j2no">Lv.' + J3_LV + "부터 배울 수 있어요 (지금 Lv." + P.lv + ")</small>";
    else if (!P.j2) h += '<small class="j2no">2차 전직 스킬을 먼저 배워야 해요</small>';
    else
      h +=
        '<button class="j2learn" data-j3="1"' +
        (P.gold < J3_COST ? " disabled" : "") +
        ">" +
        J3_COST.toLocaleString() +
        "G 내고 배우기</button>";
    return h + "</div></div>";
  };
})();
function j3Learn() {
  if (!P.job || P.j3 || !P.j2 || P.lv < J3_LV) return;
  if (P.gold < J3_COST) {
    fx.push({ x: P.x, y: P.y - 30, t: 1.2, s: "골드가 모자라요", c: "#ff8a8a" });
    return;
  }
  askYes(
    J3_COST.toLocaleString() + "골드를 내고 궁극기 " + josa(J3_INFO[P.job][0], "을", "를") + " 배울까요?",
    "배우기",
  ).then(function (ok) {
    if (ok && !P.j3 && P.gold >= J3_COST) j3LearnGo();
  });
}
function j3LearnGo() {
  P.gold -= J3_COST;
  P.j3 = 1;
  P.sk3 = 0;
  fx.push({ x: P.x, y: P.y - 30, t: 1.8, s: J3_INFO[P.job][0] + " 습득!", c: "#ffe066", big: 1 });
  pfx("lvup", P.x, P.y, { sc: 1.2 });
  renderJob();
  saveNow(true);
}
(function () {
  var b = $("skl3");
  if (b)
    b.addEventListener("click", function () {
      skill3();
    });
  $("jbody").addEventListener("click", function (e) {
    if (e.target.closest("[data-j3]")) j3Learn();
  });
})();

/* ----- 신규 유저 경험치 2배 (유저 2026.12.21 "처음 시작하는 유저는 24시간 동안 경험치 2배") -----
   P.born = 처음 시작한 시각(저장 칸 born). 예전 기록(born 없음)은 Lv.1·경험치 0이면 지금부터, 아니면 0(이벤트 없음).
   기록 없이 처음 시작하면 begin()의 lastSaved = snapSave()에서 정해짐. xpMul(party-loot.js)에 곱함 */
var NEW_XP_MUL = 2,
  NEW_XP_MS = 24 * 3600 * 1000;
function newbieLeft() {
  return P.born > 0 ? P.born + NEW_XP_MS - Date.now() : 0;
}
function newbieXp() {
  return newbieLeft() > 0 ? NEW_XP_MUL : 1;
}
(function () {
  var sp = snapSave,
    ap = applySave,
    xm = xpMul,
    bt = j2BuffTxt;
  function fresh(lv, xp) {
    return (lv | 0) <= 1 && !(xp > 0) ? Date.now() : 0;
  }
  applySave = function (sv) {
    ap(sv);
    if (!sv) return;
    P.born = typeof sv.born === "number" ? sv.born : fresh(sv.lv, sv.xp);
    /* 모아 둔 경험치가 이미 다음 레벨을 넘으면(예전 Lv.500 상한 때 쌓인 것) 시작하자마자 레벨 업 */
    setTimeout(function () {
      if (started && P.lv < LV_MAX && P.xp >= xpNeed(P.lv)) gainXp(0);
    }, 1500);
  };
  snapSave = function () {
    if (typeof P.born !== "number") P.born = fresh(P.lv, P.xp);
    var o = JSON.parse(sp());
    o.born = P.born;
    return JSON.stringify(o);
  };
  xpMul = function () {
    return xm() * newbieXp();
  };
  j2BuffTxt = function () {
    var t = bt(),
      l = newbieLeft();
    if (l > 0) {
      var m = Math.ceil(l / 60000);
      t +=
        "🎉 신규 유저 경험치 ×" +
        NEW_XP_MUL +
        " " +
        (m >= 60 ? Math.floor(m / 60) + "시간 " : "") +
        (m % 60) +
        "분  ";
    }
    return t;
  };
})();

/* ----- 직업 바꾸기 (유저 2026.12.21 "전직 교관 탭에 100만 골드 내고 직업 바꿀 수 있게") -----
   2차 스킬·궁극기를 배운 것(P.j2·P.j3)은 그대로 → 새 직업의 스킬로 바뀜. 못 쓰는 무기는 가방으로 */
var JOB_CHG_COST = 1000000;
(function () {
  var jh = j2JobHtml;
  j2JobHtml = function () {
    var h = jh();
    if (!P.job) return h;
    h +=
      '<div class="j2box jcbox"><div><b>직업 바꾸기</b><small>' +
      JOB_CHG_COST.toLocaleString() +
      'G · 배운 2차 스킬 · 궁극기는 새 직업 것으로 바뀌어요</small><div class="jcrow">';
    Object.keys(JOBS).forEach(function (k) {
      if (k === P.job) return;
      h +=
        '<button class="j2learn" data-jc="' +
        k +
        '"' +
        (P.gold < JOB_CHG_COST ? " disabled" : "") +
        ">" +
        JOBS[k].n +
        "</button>";
    });
    return h + "</div></div></div>";
  };
})();
function jobChange(k) {
  if (!P.job || !JOBS[k] || k === P.job) return;
  if (P.gold < JOB_CHG_COST) {
    fx.push({ x: P.x, y: P.y - 30, t: 1.2, s: "골드가 모자라요", c: "#ff8a8a" });
    return;
  }
  askYes(
    JOB_CHG_COST.toLocaleString() +
      "골드를 내고 " +
      JOBS[P.job].n +
      " → " +
      josa(JOBS[k].n, "으로", "로") +
      " 직업을 바꿀까요?",
    "바꾸기",
  ).then(function (ok) {
    if (!ok || !P.job || k === P.job || P.gold < JOB_CHG_COST) return;
    P.gold -= JOB_CHG_COST;
    P.sk = P.sk2 = P.sk3 = 0;
    P.bz = P.hb3 = P.hid3 = 0;
    P.asc = null;
    jobPick(k);
  });
}
$("jbody").addEventListener("click", function (e) {
  var b = e.target.closest("[data-jc]");
  if (b && !b.disabled) jobChange(b.getAttribute("data-jc"));
});
