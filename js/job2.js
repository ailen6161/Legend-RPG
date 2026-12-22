"use strict";
/* 2차 전직 스킬 (E 키 · #skl2) — 유저 요청 2026.12
   Lv.100이 되면 전직 교관에게 10만 골드를 내고 배움(P.j2). 직업마다 하나:
   검사 광분화 · 마법사 얼음 창(동결) · 힐러 빛의 창(실명) · 궁수 큰 화살(둔화) · 암살자 순간이동(다음 기본 공격 2배)
   몬스터 상태 이상 m.st = {f 동결, b 실명, s 둔화} (남은 초). 보스·결투 과녁은 면역.
   그림 img/j2_* = tools/cut-job2-fx.py */
var J2_LV = 100,
  J2_COST = 100000,
  J2_CD = 12,
  SLOW_Q = 2; /* 궁수 Q 화살 둔화(초) */
var J2_INFO = {
  war: ["광분화", "8초 동안 공격력 ×1.3 · 공격 속도 ×1.5"],
  mag: ["얼음 창", "바라보는 쪽으로 큰 얼음을 멀리 날려 꿰뚫고, 맞은 적을 2.5초 동결"],
  hea: ["빛의 창", "앞쪽 하늘에서 빛의 창이 떨어져 주변 적에게 피해 + 4초 실명"],
  arc: ["거대 화살", "하늘빛 큰 화살이 꿰뚫고 날아가 맞은 적을 4초 둔화(이동 -50%)"],
  ass: [
    "그림자 이동",
    "바라보는 쪽으로 순간이동하며 지나간 길의 적을 베고(×" + ASS_E_DM + "), 4초 안의 다음 기본 공격 피해 ×2",
  ],
};
[
  "j2_ic_war",
  "j2_ic_mag",
  "j2_ic_hea",
  "j2_ic_arc",
  "j2_ic_ass",
  "j2_st_frz",
  "j2_st_slow",
  "j2_st_blind",
  "j2_fx_ice",
  "j2_fx_arrow",
  "j2_fx_dash",
  "j2_fx_war",
  "j2_fx_spear",
  "j2_fx_impact",
].forEach(function (k) {
  SPR[k] = "img/" + k + ".webp";
  var im = new Image();
  im.src = SPR[k];
  IMG[k] = im;
});
var J2_HEA_R = 320 /* 빛의 창이 몬스터를 찾는 거리 */,
  j2Tgt = { x: 0, y: 0 },
  j2p = [] /* 날아가는 얼음·화살, 떨어지는 빛의 창 */,
  j2fx = []; /* 그림만 (순간이동 자국·창 충격) */

function j2Ok() {
  return !!(P.job && P.j2);
}
/* ---------- 상태 이상 ---------- */
function mobStatus(m, k, sec) {
  if (!m || m.dead || m.pvp) return;
  if (MT[m.type].boss) {
    if (!m._imT || m._imT < performance.now()) {
      m._imT = performance.now() + 800;
      fx.push({ x: m.x, y: m.y - 40, t: 0.8, s: "면역", c: "#cccccc" });
    }
    return;
  }
  m.st = m.st || {};
  m.st[k] = Math.max(m.st[k] || 0, sec);
  if (k === "f") {
    m.vx = 0;
    m.vy = 0;
  }
  /* 다른 사람이 이 구역 호스트면 공격(hit) 묶음에 실어 보냄 (net.js NETH.hit) */
  if (typeof netQ !== "undefined" && m.nid && netQ.h[m.nid]) {
    var q = netQ.h[m.nid];
    q.st = q.st || {};
    q.st[k] = Math.max(q.st[k] || 0, sec);
  }
}
function mobStApply(m, st) {
  if (!st || typeof st !== "object") return;
  ["f", "b", "s", "n"].forEach(function (k) {
    var v = +st[k];
    if (v > 0) mobStatus(m, k, Math.min(6, v));
  });
}
/* core 몬스터 루프에서 부름. 동결이면 true (AI 건너뜀) */
function mobStTick(m, dt) {
  var s = m.st;
  if (!s) return false;
  var any = false;
  ["f", "b", "s", "n"].forEach(function (k) {
    if (s[k] > 0) {
      s[k] -= dt;
      if (s[k] > 0) any = true;
      else s[k] = 0;
    }
  });
  if (!any) {
    m.st = null;
    return false;
  }
  if (s.f > 0 || s.n > 0) {
    /* 동결 · 기절(n, 검사 궁극기) */
    m.vx = 0;
    m.vy = 0;
    m.atk = 0;
    if (m.cd < 0.3) m.cd = 0.3;
    if (m.wind > 0) m.wind = 0;
    return true;
  }
  if (s.b > 0) {
    /* 실명: 어그로가 풀리고 그 자리에서 좌우를 두리번거리며 머뭇거림 */
    m.prov = 0;
    m.ch = false;
    m.atk = 0;
    if (m.cd < 0.3) m.cd = 0.3;
    if (m.wind > 0) m.wind = 0;
    m.bwt = (m.bwt || 0) - dt;
    if (m.bwt <= 0) {
      m.bwt = 0.45 + Math.random() * 0.4;
      m.bdir = m.bdir > 0 ? -1 : 1;
    }
    m.vx = m.bdir * 2.5; /* 움직이지는 않고(AI·이동을 건너뜀) 바라보는 쪽만 바꿈 */
    m.vy = 0;
    return true;
  }
  return false;
}
function mobBlind(m) {
  return !!(m.st && m.st.b > 0);
}
function mobSlowMul(m) {
  return m.st && m.st.s > 0 ? 0.5 : 1;
}
/* 몬스터 위에 상태 그림 (draw에서 drawSfx 앞) */
function drawMobSt() {
  mobs.forEach(function (m) {
    var s = m.st;
    if (!s || m.dead || m.hide) return;
    if (Math.abs(m.x - CCX) > 700 || Math.abs(m.y - CCY) > 520) return;
    var r = Math.max(14, mobBR(m)),
      cy = mobCY(m);
    if (s.f > 0) {
      var im = IMG.j2_st_frz,
        w = r * 2.6,
        h = (w * im.height) / (im.width || 1);
      g.save();
      g.globalAlpha = 0.72 + 0.1 * Math.sin(performance.now() / 160);
      g.drawImage(im, Math.round(m.x - w / 2), Math.round(m.y + 6 - h), Math.round(w), Math.round(h));
      g.restore();
    }
    var ic = [];
    if (s.b > 0) ic.push(IMG.j2_st_blind);
    if (s.s > 0) ic.push(IMG.j2_st_slow);
    var top = cy - r - 18;
    ic.forEach(function (im2, i) {
      var sz = 20,
        w2 = (sz * im2.width) / (im2.height || 1),
        x = m.x - (ic.length * 22) / 2 + i * 22 + 11;
      g.drawImage(im2, Math.round(x - w2 / 2), Math.round(top - sz), Math.round(w2), sz);
    });
  });
}

/* ---------- 스킬 ---------- */
function j2Cost() {
  return mpCost(1); /* 마나표 MP_LV·MP_JOB (stats-potions.js) */
}
function skill2() {
  if (!P.job || P.dead || P.stun > 0) return;
  if (!P.j2) {
    fx.push({ x: P.x, y: P.y - 30, t: 1.2, s: "Lv." + J2_LV + " 전직 교관에게 배우세요", c: "#ffd27a" });
    return;
  }
  if (P.sk2 > 0) return;
  if (P.job !== "hea" && safeNo()) return;
  var cost = j2Cost();
  if (P.mp < cost) {
    fx.push({ x: P.x, y: P.y - 30, t: 1, s: "마나 부족", c: "#8fb4ff" });
    return;
  }
  P.mp -= cost;
  P.sk2 = skCdMax(2);
  var fl = Math.hypot(P.face.x, P.face.y) || 1,
    fxv = P.face.x / fl,
    fyv = P.face.y / fl,
    a = Math.atan2(fyv, fxv);
  j2Cast(P.job, P.x, P.y, a, false);
  var sx = P.job === "hea" ? j2Tgt.x : P.x,
    sy = P.job === "hea" ? j2Tgt.y : P.y;
  netFx(["J", sx, sy, a, J3_JOBS.indexOf(P.job)]); /* 직업 번호 = J3_JOBS 순서 (job3.js, 네크로맨서 포함) */
}
/* rm = 다른 사람이 쓴 것(그림만) */
function j2Cast(job, x, y, a, rm) {
  var cx = Math.cos(a),
    cy = Math.sin(a);
  if (job === "war") {
    if (!rm) {
      P.bz = 8;
      fx.push({ x: x, y: y - 36, t: 1.2, s: "광분화!", c: "#ff4a3a", big: 1 });
    }
    j2fx.push({ k: "war", x: x, y: y, t: 0.6, T: 0.6 });
  } else if (job === "mag") {
    j2p.push({
      k: "ice",
      x: x + cx * 20,
      y: y - 10 + cy * 20,
      vx: cx * 420,
      vy: cy * 420,
      a: a,
      t: 1.2 /* 사거리 357 → 504, 맞는 굵기 30 → 55 (2026.12.17 유저 "마법사 e스킬 범위 늘려") */,
      d: rm
        ? 0
        : Math.round(
            baseDmg() * 4.7,
          ) /* 3 → 3.75 (2026.12.19 "마법사 스킬 딜 좀 높여줘") → 4.7 (2026.12.21 "마법사 좀 더 버프") */,
      cr: critTake(),
      hs: [],
      rm: rm,
    });
  } else if (job === "arc") {
    j2p.push({
      k: "arw",
      x: x + cx * 20,
      y: y - 10 + cy * 20,
      vx: cx * 560,
      vy: cy * 560,
      a: a,
      t: 0.8,
      d: rm ? 0 : Math.round(sklDmg() * 4.2) /* 3.5 → 4.2 (2026.12.19 "궁수 버프") */,
      cr: critTake(),
      hs: [],
      rm: rm,
    });
  } else if (job === "hea") {
    /* 가장 가까운 몬스터 위로 (J2_HEA_R 안, 없으면 앞쪽). 다른 사람이 쓴 것은 x,y가 곧 떨어질 자리 */
    var tx = x + cx * 130,
      ty = y + cy * 130;
    if (rm) {
      tx = x;
      ty = y;
    } else {
      var best = null,
        bd = J2_HEA_R;
      mobs.forEach(function (m) {
        if (m.dead || m.hide || m.pvp || aimOff(m)) return;
        var dd = aimDist(m, x, y);
        if (dd < bd) {
          bd = dd;
          best = m;
        }
      });
      if (best) {
        tx = best.x;
        ty = best.y;
      }
    }
    j2Tgt.x = tx;
    j2Tgt.y = ty;
    j2p.push({
      k: "spear",
      x: tx,
      y: ty,
      t: 0.35,
      T: 0.35,
      d: rm ? 0 : Math.round(baseDmg() * 3.5),
      cr: critTake(),
      rm: rm,
    });
  } else if (job === "ass") {
    if (!rm) {
      var ox = P.x,
        oy = P.y,
        dist = 160,
        nx = ox,
        ny = oy;
      for (var s = dist; s >= 0; s -= 8) {
        var qx = ox + cx * s,
          qy = oy + cy * s;
        if (!blocked(qx, qy, P.r)) {
          nx = qx;
          ny = qy;
          break;
        }
      }
      P.x = nx;
      P.y = ny;
      P.as2 = 4;
      j2DashHit(ox, oy, nx, ny);
      j2fx.push({ k: "dash", x: (ox + nx) / 2, y: (oy + ny) / 2 - 10, a: a, t: 0.4, T: 0.4 });
      fx.push({ x: nx, y: ny - 36, t: 1, s: "다음 공격 ×2", c: "#c89bff" });
    } else j2fx.push({ k: "dash", x: x + cx * 80, y: y + cy * 80 - 10, a: a, t: 0.4, T: 0.4 });
  }
}
/* tickPlayer에서 부름 */
function j2Tick(dt) {
  if (P.sk2 > 0) P.sk2 -= dt;
  if (P.bz > 0) P.bz -= dt;
  if (P.as2 > 0) P.as2 -= dt;
  j2p.forEach(function (p) {
    p.t -= dt;
    if (p.k === "spear") {
      if (p.t <= 0 && !p.done) {
        p.done = 1;
        j2fx.push({ k: "imp", x: p.x, y: p.y, t: 0.45, T: 0.45 });
        if (!p.rm)
          mobs.forEach(function (m) {
            if (m.dead || m.hide) return;
            if (
              inEll(m.x, m.y, p.x, p.y, 95 + mobBR(m), (95 + mobBR(m)) * 0.6) ||
              (BHB[m.type] && bHit(m, p.x, p.y, 40))
            ) {
              pfxCrit = !!p.cr;
              hitMob(m, p.d, 10);
              mobStatus(m, "b", 4);
            }
          });
      }
      return;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (blocked(p.x, p.y, 1)) p.t = 0;
    if (p.rm) return;
    var hr = p.k === "ice" ? 55 : 26;
    mobs.forEach(function (m) {
      if (m.dead || m.hide || p.hs.indexOf(m) >= 0) return;
      if (BHB[m.type] ? bHit(m, p.x, p.y, hr) : Math.hypot(m.x - p.x, mobCY(m) - p.y) < hr + mobBR(m)) {
        p.hs.push(m);
        pfxCrit = !!p.cr;
        hitMob(m, p.d, 12);
        if (p.k === "ice") mobStatus(m, "f", 2.5);
        else mobStatus(m, "s", 4);
      }
    });
  });
  j2p = j2p.filter(function (p) {
    return p.t > 0 || (p.k === "spear" && !p.done);
  });
  j2fx.forEach(function (f) {
    f.t -= dt;
  });
  j2fx = j2fx.filter(function (f) {
    return f.t > 0;
  });
}
function j2Img(im, x, y, w, a, al) {
  if (!im || !im.width) return;
  var h = (w * im.height) / im.width;
  g.save();
  g.globalAlpha = al == null ? 1 : al;
  g.translate(Math.round(x), Math.round(y));
  if (a) g.rotate(a);
  g.drawImage(im, -w / 2, -h / 2, w, h);
  g.restore();
}
/* draw에서 drawSfx 옆 */
function drawJ2() {
  drawMobSt();
  /* 광분화 오라 (나) */
  if (P.bz > 0 && !P.dead) {
    var im = IMG.j2_fx_war,
      pl = 0.5 + 0.15 * Math.sin(performance.now() / 120);
    j2Img(im, P.x, P.y - 14, 70, 0, Math.min(1, P.bz) * pl);
  }
  j2p.forEach(function (p) {
    if (p.k === "ice") j2Img(IMG.j2_fx_ice, p.x, p.y, 150, p.a, 1);
    else if (p.k === "arw") j2Img(IMG.j2_fx_arrow, p.x, p.y, 104, p.a, 1);
    else if (p.k === "spear" && !p.done) {
      var pr = 1 - Math.max(0, p.t) / p.T,
        im2 = IMG.j2_fx_spear,
        w = 40,
        h = im2.width ? (w * im2.height) / im2.width : 120;
      /* 떨어질 자리 표시 */
      g.save();
      g.globalAlpha = 0.35 + 0.3 * pr;
      g.strokeStyle = "#fff3a0";
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(p.x, p.y, 95, 57, 0, 0, 6.28);
      g.stroke();
      g.restore();
      j2Img(im2, p.x, p.y - h / 2 - (1 - pr) * 260 + 10, w, 0, 0.5 + 0.5 * pr);
    }
  });
  j2fx.forEach(function (f) {
    var q = f.t / f.T;
    if (f.k === "imp") j2Img(IMG.j2_fx_impact, f.x, f.y - 20, 200, 0, q);
    else if (f.k === "dash") j2Img(IMG.j2_fx_dash, f.x, f.y, 210, f.a, q); /* 길이 160 + 양 끝 몸 둘레 */
    else if (f.k === "war") j2Img(IMG.j2_fx_war, f.x, f.y - 14, 90 + (1 - q) * 40, 0, q);
  });
}
/* 스킬 버튼 (#skl2) — 매 프레임 HUD에서 */
function j2Hud() {
  var b = $("skl2");
  if (!b) return;
  setDisp(b, j2Ok() ? "flex" : "none");
  if (!j2Ok()) return;
  b.classList.toggle("nomp", P.mp < j2Cost());
  var key = P.job + "|" + (P.sk2 > 0 ? Math.ceil(P.sk2) : kbL("sk2"));
  if (b._k !== key) {
    b._k = key;
    b.innerHTML =
      '<img src="' +
      SPR["j2_ic_" + P.job] +
      '" alt=""><span>' +
      (P.sk2 > 0 ? Math.ceil(P.sk2) : kbL("sk2")) +
      "</span>";
  }
  var deg = P.sk2 > 0 ? Math.round((P.sk2 / skCdMax(2)) * 360) : 0;
  if (b._deg !== deg) {
    b._deg = deg;
    b.style.background = "conic-gradient(rgba(20,20,20,.62) " + deg + "deg,var(--panel) 0)";
  }
}
function j2BuffTxt() {
  var t = "";
  if (P.bz > 0) t += "🔥 광분화 " + Math.ceil(P.bz) + "초  ";
  if (P.as2 > 0) t += "🗡 다음 공격 ×2 " + Math.ceil(P.as2) + "초  ";
  return t;
}
/* 전직 교관 창 아래쪽: 2차 스킬 배우기 */
function j2JobHtml() {
  if (!P.job) return "";
  var I = J2_INFO[P.job],
    h =
      '<div class="j2box"><img src="' +
      SPR["j2_ic_" + P.job] +
      '" alt=""><div><b>2차 전직 스킬: ' +
      I[0] +
      " (" +
      kbL("sk2") +
      ")</b><small>" +
      I[1] +
      "</small>";
  if (P.j2) h += '<small class="j2ok">✔ 배웠어요 · ' + kbL("sk2") + " 키로 사용</small>";
  else if (P.lv < J2_LV)
    h += '<small class="j2no">Lv.' + J2_LV + "부터 배울 수 있어요 (지금 Lv." + P.lv + ")</small>";
  else
    h +=
      '<button class="j2learn" data-j2="1"' +
      (P.gold < J2_COST ? " disabled" : "") +
      ">" +
      J2_COST.toLocaleString() +
      "G 내고 배우기</button>";
  return h + "</div></div>";
}
function j2Learn() {
  if (!P.job || P.j2 || P.lv < J2_LV) return;
  if (P.gold < J2_COST) {
    fx.push({ x: P.x, y: P.y - 30, t: 1.2, s: "골드가 모자라요", c: "#ff8a8a" });
    return;
  }
  askYes(J2_COST.toLocaleString() + "골드를 내고 " + J2_INFO[P.job][0] + "을(를) 배울까요?", "배우기").then(
    function (ok) {
      if (ok && !P.j2 && P.gold >= J2_COST) j2LearnGo();
    },
  );
}
function j2LearnGo() {
  P.gold -= J2_COST;
  P.j2 = 1;
  P.sk2 = 0;
  fx.push({ x: P.x, y: P.y - 30, t: 1.8, s: J2_INFO[P.job][0] + " 습득!", c: "#ffe066", big: 1 });
  pfx("lvup", P.x, P.y, { sc: 1 });
  renderJob();
  saveNow(true);
}
(function () {
  var b = $("skl2");
  if (b) b.addEventListener("click", skill2);
  $("jbody").addEventListener("click", function (e) {
    var t = e.target.closest("[data-j2]");
    if (t) j2Learn();
  });
})();

/* 암살자 E: 그림자 이동 전·후 사이 길 위의 적에게 피해 (2026.12.18 유저 "e 쓰기 전·후 사이 거리에 딜") */
function j2DashHit(ox, oy, nx, ny) {
  var len = Math.hypot(nx - ox, ny - oy),
    d = Math.round(baseDmg() * ASS_E_DM),
    cr = critTake(),
    st = Math.max(1, Math.ceil(len / 12));
  mobs.forEach(function (m) {
    if (m.dead || m.hide) return;
    for (var i = 0; i <= st; i++) {
      var px = ox + ((nx - ox) * i) / st,
        py = oy - 8 + ((ny - oy) * i) / st;
      if (BHB[m.type] ? bHit(m, px, py, 24) : Math.hypot(m.x - px, mobCY(m) - py) < 30 + mobBR(m)) {
        pfxCrit = cr;
        hitMob(m, d, 10);
        pfx("dslash", m.x, m.y - 8, { a: Math.atan2(ny - oy, nx - ox), sc: 0.7, sp: 1.6 });
        break;
      }
    }
  });
  mobs = mobs.filter(function (m) {
    return !m.dead;
  });
}
