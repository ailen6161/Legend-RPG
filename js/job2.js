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
    "그림자 연격",
    "가까운 적들에게 그림자로 번쩍이며 " +
      ASS_E.n +
      "번 베고(한 번 ×" +
      ASS_E.dm +
      ", 곁의 적도 ×" +
      ASS_E.sd +
      ") 마지막 적의 등 뒤로 이동 · 치명타 확률 +" +
      Math.round(ASS_SK_CR * 100) +
      "%. 베는 동안 안 맞음 · 적이 없으면 앞으로 순간이동",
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
  if (P.sk2 > 0 || P.asc) return;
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
    if (ascStart(x, y, a, rm)) return;
    /* 근처에 적이 없으면 앞으로 순간이동만 (예전 그림자 이동) */
    if (!rm) {
      for (var s = 160; s >= 0; s -= 8) {
        var qx = P.x + cx * s,
          qy = P.y + cy * s;
        if (!blocked(qx, qy, P.r)) {
          j2fx.push({ k: "dash", x: (P.x + qx) / 2, y: (P.y + qy) / 2 - 10, a: a, t: 0.4, T: 0.4 });
          P.x = qx;
          P.y = qy;
          break;
        }
      }
    } else
      j2fx.push({
        k: "dash",
        x: x - cx * 80,
        y: y - cy * 80 - 10,
        a: a,
        t: 0.4,
        T: 0.4,
      }); /* x,y = 옮긴 뒤 자리 */
  }
}
/* tickPlayer에서 부름 */
function j2Tick(dt) {
  if (P.sk2 > 0) P.sk2 -= dt;
  if (P.bz > 0) P.bz -= dt;
  ascTick(dt);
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
  if (P.bz > 0 && !P.dead && !P.ev) {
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
    else if (f.k === "asc") ascDraw(f, q);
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
  var key = skIc(2) + "|" + (P.sk2 > 0 ? Math.ceil(P.sk2) : kbL("sk2"));
  if (b._k !== key) {
    b._k = key;
    b.innerHTML =
      '<img src="' +
      SPR[skIc(2)] +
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
  return t;
}
/* 전직 교관 창 아래쪽: 2차 스킬 배우기 */
function j2JobHtml() {
  if (!P.job) return "";
  var I = skInf(2),
    h =
      '<div class="j2box"><img src="' +
      SPR[skIc(2)] +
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
  askYes(
    J2_COST.toLocaleString() + "골드를 내고 " + josa(J2_INFO[P.job][0], "을", "를") + " 배울까요?",
    "배우기",
  ).then(function (ok) {
    if (ok && !P.j2 && P.gold >= J2_COST) j2LearnGo();
  });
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
  if (b)
    b.addEventListener("click", function () {
      skill2();
    });
  $("jbody").addEventListener("click", function (e) {
    var t = e.target.closest("[data-j2]");
    if (t) j2Learn();
  });
})();

/* ---------- 암살자 E: 그림자 연격 (유저 2026.12.23) ----------
   가까운 적을 저절로 골라 ASS_E.n번 벤다(덜 맞은 적 먼저 → 한 마리면 다 맞음). 베는 동안 나는 제자리에서 흐려지고(화면이 안 흔들리게)
   그림자만 적 곁을 옮겨 다니다가, 끝나면 마지막 적의 등 뒤로 간다. P.asc가 있는 동안 안 맞음(hurt · bHitMe).
   다른 사람 것은 내 화면의 몬스터로 그림만(피해 없음). 방·절벽 너머로는 못 감(ascWay) */
var ascRm = [];
function ascWay(x0, y0, x1, y1) {
  /* 벽을 40px 넘게 지나야 하면 못 감 (나무 하나쯤은 넘어감) */
  var n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8),
    w = 0;
  for (var i = 1; i < n; i++) if (blocked(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, 1)) w += 8;
  return w <= 40;
}
function ascList(A) {
  return mobs.filter(function (m) {
    if (m.dead || m.hide || (A.rm && m.pvp) || aimDist(m, A.x, A.y) > A.E.R) return false;
    if (A.rm) return true;
    return !aimOff(m) && lootCanHit(m) && (BHB[m.type] || ascWay(A.x, A.y, m.x, m.y));
  });
}
/* E = 숫자 표: 암살왕은 EV.ass.e (evolve.js) */
function ascStart(x, y, a, rm, E) {
  E = E || ASS_E;
  var A = { x: x, y: y, sx: x, sy: y - 10, n: E.n, t: 0.04, rm: rm, hs: [], a: a, E: E };
  if (!ascList(A).length) return false;
  if (rm) ascRm.push(A);
  else P.asc = A;
  return true;
}
/* 몸통 가운데: 큰 보스는 몸통, 나머지는 몸 가운데 */
function ascAt(m) {
  var b = BHB[m.type];
  return { x: m.x, y: b ? m.y - b[2] * 0.6 : mobCY(m) };
}
function ascHit(A) {
  var L = ascList(A),
    cnt = function (m) {
      return A.hs.filter(function (h) {
        return h === m;
      }).length;
    };
  if (!L.length) return false;
  L.sort(function (p, q) {
    return cnt(p) - cnt(q) || aimDist(p, A.sx, A.sy) - aimDist(q, A.sx, A.sy);
  });
  var m = L[0],
    c = ascAt(m),
    sd = A.n % 2 ? 1 : -1,
    r = Math.min(46, mobBR(m) + 14);
  A.hs.push(m);
  A.m = m;
  /* 그림자는 적의 양옆을 번갈아 */
  var nx = c.x + sd * r,
    ny = c.y + (A.n % 3 ? 6 : -8);
  j2fx.push({ k: "asc", x: nx, y: ny, ox: A.sx, oy: A.sy, f: -sd, t: 0.3, T: 0.3 });
  pfx("dslash", c.x, c.y, { a: Math.atan2(c.y - ny, -sd), fy: A.n % 2, sc: A.n === 1 ? 1 : 0.75, sp: 1.8 });
  if (A.E !== ASS_E) evAscFx(A, m, c.y);
  A.sx = nx;
  A.sy = ny;
  if (A.rm) return true;
  var d = assDmg() * A.E.dm * (m.pvp ? A.E.pv : 1);
  var cr = pfxCrit;
  hitMob(m, Math.round(d), 0);
  mobs.forEach(function (o) {
    if (o === m || o.dead || o.hide || o.pvp || aimOff(o)) return;
    if (Math.hypot(o.x - c.x, mobCY(o) - c.y) > A.E.sr + mobBR(o) * 0.5) return;
    pfxCrit = cr;
    hitMob(o, Math.round(assDmg() * A.E.sd), 0);
  });
  mobs = mobs.filter(function (o) {
    return !o.dead;
  });
  return true;
}
/* 끝: 마지막 적의 등 뒤(처음 있던 쪽의 반대편). 막혔으면 옆으로 돌려 보고, 다 막혔으면 제자리 */
function ascEnd(A) {
  var m = A.m;
  P.asc = null;
  if (!m) return;
  var big = BHB[m.type],
    a0 = Math.atan2(m.y - A.y, m.x - A.x),
    r = (m.r || 12) + P.r + 14;
  if (big) {
    /* 큰 보스는 몸통 속으로 안 들어가게, 온 쪽 가장자리 앞에 */
    var go = Math.max(0, aimDist(m, A.x, A.y) - 24);
    for (; go > 0; go -= 8) {
      var bx = A.x + Math.cos(a0) * go,
        by = A.y + Math.sin(a0) * go;
      if (!blocked(bx, by, P.r)) {
        P.x = bx;
        P.y = by;
        break;
      }
    }
  } else
    [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.5, -2.5, 3.14].some(function (d) {
      var x = m.x + Math.cos(a0 + d) * r,
        y = m.y + Math.sin(a0 + d) * r * 0.8;
      if (blocked(x, y, P.r) || !ascWay(m.x, m.y, x, y)) return false;
      P.x = x;
      P.y = y;
      return true;
    });
  var fx1 = m.x - P.x,
    fy1 = m.y - P.y,
    fl = Math.hypot(fx1, fy1);
  if (fl > 1) P.face = { x: fx1 / fl, y: fy1 / fl };
}
function ascTick(dt) {
  var A = P.asc;
  /* 죽거나 다른 곳으로 옮겨지면(포탈 · 결투 시작/끝) 그만 */
  if (A && (P.dead || P.job !== "ass" || Math.hypot(P.x - A.x, P.y - A.y) > 400)) A = P.asc = null;
  if (A && ascStep(A, dt)) ascEnd(A);
  ascRm = ascRm.filter(function (R) {
    return !ascStep(R, dt);
  });
}
/* 끝났으면 true */
function ascStep(A, dt) {
  A.t -= dt;
  while (A.t <= 0) {
    if (A.n <= 0 || !ascHit(A)) return true;
    A.n--;
    A.t += A.E.gap;
  }
  return false;
}
/* 그림자: 암살자 옆모습을 보라색으로 물들인 것(한 번만 만듦) + 옮겨 간 자국 */
var ascImg = null;
function ascDraw(f, q) {
  var im = IMG.ch_ass_right;
  if (!ascImg && im && im.complete && im.width) {
    ascImg = document.createElement("canvas");
    ascImg.width = im.width;
    ascImg.height = im.height;
    var c = ascImg.getContext("2d");
    c.drawImage(im, 0, 0);
    c.globalCompositeOperation = "source-atop";
    c.fillStyle = "rgba(58,18,110,.78)";
    c.fillRect(0, 0, im.width, im.height);
  }
  g.save();
  g.globalAlpha = q * 0.7;
  g.strokeStyle = "#b98bff";
  g.lineWidth = 1 + 4 * q;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(f.ox, f.oy);
  g.lineTo(f.x, f.y);
  g.stroke();
  if (ascImg) {
    g.globalAlpha = Math.min(1, q * 1.4);
    g.translate(Math.round(f.x), Math.round(f.y));
    g.scale(f.f, 1);
    g.drawImage(ascImg, -ascImg.width / 2, -ascImg.height / 2);
  }
  g.restore();
}
