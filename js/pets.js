"use strict";
/* ===== 펫 조련사 · 펫 (유저 2026.12.22) =====
   "퀘스트 npc 근처, 그 지역 몬스터 100마리 잡으면 장착할 수 있고 같이 싸움. 지원용·공격용을 색으로만 구별,
    그 레벨대 최대 기준 플레이어의 20~30% 딜량 or 지원량. 보스 몹은 x"
   - 야영지마다 조련사(PTM, 퀘스트 NPC 둘레 빈 자리). F · #ptmbtn → #petw. 가방 창 "펫" 버튼으로도 길들인 펫을 바꿀 수 있음.
   - P.pet = {k: {몬스터: 처치 수(최대 PET_N)}, e: "몬스터:a|s" 장착}, 저장 칸 pet.
   - 공격형 a: 내가 마지막으로 때린 일반 몬스터를 1초마다 때림. 피해는 내 직업과 상관없이 그 펫 레벨의 "가장 센 직업" 실측 DPS(PET_REF) × 25%
     → 딜이 약한 힐러에게 가장 도움. 지원형 s: 4초마다 내 최대 체력의 7%(힐러 치유량의 약 25%) 회복 → 회복이 없는 검사에게 도움.
   - 보스는 펫이 될 수 없음. 보스·졸개와는 같이 싸움(유저 "펫도 보스랑 싸우게"). 결투에서는 쉼. 펫은 맞지 않음.
   - 다른 사람 화면: pos 묶음 pt = ["몬스터:a", x, y, 비트 1 공격 · 2 왼쪽]. 그림만. */
var PET_N = 100,
  PET_A = { share: 0.25, gap: 1 },
  PET_S = { gap: 4, p: 0.07 },
  PET_REF = [
    [1, 150], [20, 290], [40, 410], [80, 680], [140, 1350], [210, 2150], [330, 5200], [520, 8400], [670, 13000],
    [770, 15500], [920, 20000], [1020, 24000], [1170, 31500], [1250, 35000],
    [1370, 40500], [1590, 50500], [1750, 58000],
  ] /* 레벨별 한 마리 초당 피해, 가장 센 직업 (그 사냥터 장비 +5, 능력치 절반 공격력, 60fps 30초 실측을 부드럽게) */,
  PET_K = {
    a: { n: "공격형", c: "255,110,30", t: "rgba(255,70,30,.85)" },
    s: { n: "지원형", c: "70,230,160", t: "rgba(40,215,140,.85)" },
  }; // prettier-ignore
var PET_Z = {}, // 몬스터 → 퀘스트 구역 키
  PET_L = []; // 펫이 될 수 있는 몬스터 (레벨 순)
Object.keys(QD).forEach(function (k) {
  var t = QD[k].mon[0];
  if (!MT[t] || MT[t].boss || MT[t].nor || PET_Z[t]) return;
  PET_Z[t] = k;
  PET_L.push(t);
});
PET_L.sort(function (a, b) {
  return MT[a].lv - MT[b].lv;
});
P.pet = { k: {}, e: "" };

/* ---------- 데이터 ---------- */
function petCnt(t) {
  return P.pet.k[t] | 0;
}
function petOk(t) {
  return petCnt(t) >= PET_N;
}
/* "slime:a" → {t, k} (모르는 값이면 null) */
function petParse(e) {
  var a = typeof e === "string" ? e.split(":") : [];
  return PET_Z[a[0]] && PET_K[a[1]] ? { t: a[0], k: a[1] } : null;
}
/* 내 레벨보다 10 넘게 높은 펫은 내 레벨 + 10만큼만 (파티로 높은 사냥터 펫을 얻어 낮은 곳을 쓸고 다니지 못하게) */
function petDps(t) {
  var lv = Math.min(MT[t].lv + (MT[t].span || 19) / 2, P.lv + 10),
    L = PET_REF,
    i = 1;
  while (i < L.length - 1 && lv > L[i][0]) i++;
  var a = L[i - 1],
    b = L[i],
    q = Math.max(0, Math.min(1, (lv - a[0]) / (b[0] - a[0])));
  return (a[1] + (b[1] - a[1]) * q) * PET_A.share;
}
/* 회복량(최대 체력의 %): 펫 사냥터보다 내 레벨이 높으면 그만큼 줄어듦 */
function petHeal(t) {
  return PET_S.p * Math.max(0.15, Math.min(1, (MT[t].lv + (MT[t].span || 19) + 10) / P.lv));
}
function petEff(t, k) {
  return k === "a"
    ? "초당 피해 " + Math.round(petDps(t)).toLocaleString()
    : PET_S.gap + "초마다 체력 " + (petHeal(t) * 100).toFixed(1).replace(/\.0$/, "") + "% 회복";
}
function petTxt() {
  var e = petParse(P.pet.e);
  return e ? PET_K[e.k].n + " " + MT[e.t].name : "없음";
}
function petRest() {
  return P.dead || duelOn();
}
var petQk0 = questKill;
questKill = function (type) {
  petQk0(type);
  if (!PET_Z[type] || petOk(type)) return;
  P.pet.k[type] = petCnt(type) + 1;
  if (!petOk(type)) return;
  fx.push({ x: P.x, y: P.y - 52, t: 2.6, s: MT[type].name + " 펫을 얻었어요!", c: "#ffd84d", big: 1 });
  fx.push({ x: P.x, y: P.y - 34, t: 2.6, s: "펫 조련사나 가방에서 장착해요", c: "#fff2c0" });
  pfx("lvup", P.x, P.y + 12, { follow: 1 });
  saveNow(true);
};
(function () {
  var s0 = snapSave,
    a0 = applySave;
  snapSave = function () {
    var o = JSON.parse(s0());
    o.pet = P.pet;
    return JSON.stringify(o);
  };
  applySave = function (sv) {
    a0(sv);
    var p = (sv && sv.pet) || {},
      k = {};
    PET_L.forEach(function (t) {
      var n = Math.max(0, Math.min(PET_N, (p.k && p.k[t]) | 0));
      if (n) k[t] = n;
    });
    P.pet = { k: k, e: "" };
    var e = petParse(p.e);
    if (e && petOk(e.t)) P.pet.e = p.e;
  };
})();

/* ---------- 움직임 · 공격 · 회복 ---------- */
var PET = null /* 내 펫 {t, k, x, y, face, mv, atk, cd, hop} */,
  petTg = null,
  petTgT = 0 /* 내가 때린 몬스터 · 그 시각 */,
  petBusy = false;
var petHit0 = hitMob;
hitMob = function (m, dmg, kb) {
  petHit0(m, dmg, kb);
  if (petBusy || !PET || PET.k !== "a" || m.dead || m.pvp) return;
  /* 여럿을 한꺼번에 때려도 노리던 놈을 계속: 죽었거나 멀어졌거나 2초 넘게 안 때린 놈이면 바꿈 */
  if (petTg === m || !petAim() || performance.now() - petTgT > 2000) {
    petTg = m;
    petTgT = performance.now();
  }
};
function petAim() {
  var m = petTg;
  if (
    !m ||
    m.dead ||
    (m.hide && !MT[m.type].boss) ||
    m.hp <= 0 ||
    mobs.indexOf(m) < 0 ||
    performance.now() - petTgT > 12000
  )
    return (petTg = null);
  if (m.hide || P.safe || Math.hypot(m.x - P.x, m.y - P.y) > 520 || aimOff(m)) return null;
  var z = m.z;
  if (z && (P.x < z.x || P.x > z.x + z.w || P.y < z.y || P.y > z.y + z.h)) return null;
  return m;
}
/* (tx, ty) 쪽으로, 멀수록 빠르게 */
function petGo(s, tx, ty, dt, sp) {
  var dx = tx - s.x,
    dy = ty - s.y,
    d = Math.hypot(dx, dy);
  if (d > 620) {
    s.x = tx;
    s.y = ty;
    return 0;
  }
  var v = Math.min(d, (sp + d * 1.6) * dt);
  if (d > 0.5) {
    s.x += (dx / d) * v;
    s.y += (dy / d) * v;
    if (Math.abs(dx) > 3) s.face = dx < 0 ? -1 : 1;
  }
  return d - v;
}
function petTick(dt) {
  var e = petParse(P.pet.e);
  if (!e || petRest()) {
    PET = petTg = null;
    return;
  }
  if (!PET || PET.t !== e.t || PET.k !== e.k) {
    PET = { t: e.t, k: e.k, x: P.x - 30, y: P.y + 6, face: 1, mv: 0, atk: 0, cd: 1, hop: 0 };
    pfx("poof", PET.x, PET.y + 12, { sc: 0.6, sp: 1.4 });
  }
  var s = PET;
  s.cd -= dt;
  if (s.hop > 0) s.hop -= dt;
  if (s.atk > 0) {
    var a0 = s.atk;
    s.atk -= dt;
    if (a0 > 0.2 && s.atk <= 0.2 && s.m && !s.m.dead && !s.m.hide && petTg === s.m && petAim()) {
      petBusy = true;
      hitMob.dot = 2; /* 치명타·각인 없이 숫자만 */
      hitMob(s.m, Math.max(1, Math.round(petDps(s.t) * PET_A.gap * (0.9 + Math.random() * 0.2))), 0);
      hitMob.dot = 0;
      petBusy = false;
      pfx("spark", s.m.x, s.m.y - 6, { sc: 0.7, sp: 1.3 });
      mobs = mobs.filter(function (m) {
        return !m.dead;
      });
    }
    return;
  }
  var m = s.k === "a" ? petAim() : null;
  if (m) {
    var side = s.x < m.x ? -1 : 1,
      big = BHB[m.type] /* 큰 보스는 몸통 옆에 붙고, 움직여도 따라잡게 */,
      left = petGo(s, m.x + side * (big ? big[0] * 0.8 + 14 : mobBR(m) + 12), m.y + 3, dt, big ? 320 : 200);
    s.mv = left > 4;
    if (left < (big ? 30 : 12) && s.cd <= 0) {
      s.face = m.x < s.x ? -1 : 1;
      s.m = m;
      s.atk = 0.4;
      s.cd = PET_A.gap;
    }
    return;
  }
  /* 주인 뒤를 따라감 */
  var hx = P.x + (P.face.x < -0.2 ? 32 : P.face.x > 0.2 ? -32 : s.x < P.x ? -32 : 32),
    hy = P.y + 6,
    far = Math.hypot(hx - s.x, hy - s.y);
  if (far > (s.mv ? 5 : 26)) {
    petGo(s, hx, hy, dt, 90);
    s.mv = 1;
  } else s.mv = 0;
  if (s.k === "s" && s.cd <= 0 && P.hp < P.max) {
    var h = Math.max(1, Math.round(P.max * petHeal(s.t)));
    P.hp = Math.min(P.max, P.hp + h);
    s.cd = PET_S.gap;
    s.hop = 0.35;
    fx.push({ x: P.x, y: P.y - 30, t: 1, s: "+" + h, c: "#8ff0c0" });
    pfx("heal", P.x, P.y + 12, { follow: 1, sc: 0.7 });
  }
}
function petNet() {
  if (!PET) return 0;
  return [
    PET.t + ":" + PET.k,
    Math.round(PET.x),
    Math.round(PET.y),
    (PET.atk > 0 ? 1 : 0) | (PET.face < 0 ? 2 : 0),
  ];
}
(function () {
  var p0 = NETH.pos,
    u0 = update,
    l0 = lvDrawFx,
    c0 = drawCampNpcs;
  NETH.pos = function (f, n, d) {
    p0(f, n, d);
    var o = others[f],
      a = d.pt,
      e = Array.isArray(a) ? petParse(a[0]) : null;
    if (!o) return;
    if (!e) {
      o.ptD = null;
      return;
    }
    var x = +a[1] || 0,
      y = +a[2] || 0;
    if (!o.ptD || o.ptD.t !== e.t || o.ptD.k !== e.k)
      o.ptD = { t: e.t, k: e.k, x: x, y: y, face: 1, mv: 0, atk: 0, hop: 0 };
    o.ptD.tx = x;
    o.ptD.ty = y;
    o.ptD.fc = a[3] & 2 ? -1 : 1;
    if (a[3] & 1) o.ptD.atk = 0.4;
  };
  update = function (dt) {
    u0(dt);
    dt = Math.min(dt, 0.1);
    petTick(dt);
    var now = performance.now();
    Object.keys(others).forEach(function (id) {
      var o = others[id],
        s = o.ptD;
      if (!s) return;
      if (now - (o.last || 0) > 4000 || o.dead) {
        o.ptD = null;
        return;
      }
      s.mv = petGo(s, s.tx, s.ty, dt, 60) > 3;
      if (!s.mv) s.face = s.fc;
      if (s.atk > 0) s.atk -= dt;
    });
  };
  lvDrawFx = function () {
    l0.apply(this, arguments);
    Object.keys(others).forEach(function (id) {
      if (others[id].ptD) petDraw(others[id].ptD, others[id].hid3T > performance.now() ? 0.35 : 1);
    });
    if (PET) petDraw(PET, P.hid3 > 0 ? 0.35 : 1);
  };
  drawCampNpcs = function () {
    c0();
    ptmDraw();
  };
})();

/* ---------- 그리기 ---------- */
/* 몬스터 그림 함수(core drawMob · lvDrawMob)에 넘길 가짜 몬스터 */
function petFake(t, x, y) {
  var q = MT[t];
  return {
    type: t, x: x, y: y, vx: 0, vy: 0, wind: 0, atk: 0, flash: 0, lk: 0, lt: 0, r: q.r, th: q.th || 30, z: SZ[q.z], hp: 1, max: 1,
  }; // prettier-ignore
}
/* 어떤 몬스터든 키 28~38px 안팎으로 */
function petSc(t) {
  var th = MT[t].th || 30;
  return Math.max(0.4, Math.min(0.9, (24 + th * 0.18) / th));
}
/* 캔버스 x의 한 칸을 밝기는 그대로 두고 색만 col로 (바깥 투명은 그대로). x의 변환은 기본값이어야 함 */
var PTH = null;
function petHue(x, sx, sy, sw, sh, col) {
  if (!PTH) PTH = document.createElement("canvas").getContext("2d");
  var c = PTH.canvas;
  if (c.width < sw || c.height < sh) {
    c.width = Math.max(c.width, sw);
    c.height = Math.max(c.height, sh);
  }
  PTH.clearRect(0, 0, sw, sh);
  PTH.drawImage(x.canvas, sx, sy, sw, sh, 0, 0, sw, sh);
  x.save();
  x.beginPath();
  x.rect(sx, sy, sw, sh); /* destination-in이 칸 밖을 지우지 않게 */
  x.clip();
  x.globalAlpha = 1;
  x.globalCompositeOperation = "color";
  x.fillStyle = col;
  x.fillRect(sx, sy, sw, sh);
  x.globalCompositeOperation = "destination-in";
  x.drawImage(c, 0, 0, sw, sh, sx, sy, sw, sh);
  x.restore();
}
/* 펫 그림 한 장 (색 바꾸기는 느려서 0.09초마다, 또는 방향·동작이 바뀔 때만 다시 그림) */
function petPic(s, sc) {
  var z = g.getTransform().a,
    now = performance.now(),
    key = [s.t, s.k, s.face, s.mv ? 1 : 0, s.atk > 0 ? 1 : 0, z].join(),
    q = MT[s.t],
    c = s.pc;
  if (c && s.pkey === key && now - s.pat < 90) return c;
  if (!c) {
    c = s.pc = document.createElement("canvas");
    c.sunLive = 1; /* 계속 다시 그리는 그림 (shade.js) */
  }
  s.pkey = key;
  s.pat = now;
  c.hw = Math.max(70, (q.r || 14) * 4) * sc;
  c.hh = ((q.th || 30) * 1.4 + 50) * sc;
  c.width = Math.ceil(c.hw * 2 * z);
  c.height = Math.ceil((c.hh + 30 * sc) * z);
  c.z = z;
  var m = petFake(s.t, 0, 0);
  m.vx = s.face * (s.mv ? 40 : 3);
  m.atk = s.atk > 0 ? s.atk : 0;
  petPaint(c, m, z * sc, c.hw * z, c.hh * z, PET_K[s.k].t);
  return c;
}
/* 캔버스 c의 (ox, oy)에 몬스터 m을 z배로 그리고 색을 바꿈 */
function petPaint(c, m, z, ox, oy, col) {
  var x = c.getContext("2d"),
    g0 = g;
  x.setTransform(z, 0, 0, z, ox, oy);
  x.imageSmoothingEnabled = g0.imageSmoothingEnabled;
  g = x;
  try {
    eliteDraw0(m);
  } finally {
    g = g0;
  }
  x.setTransform(1, 0, 0, 1, 0, 0);
  petHue(x, 0, 0, c.width, c.height, col);
}
function petBody(s, x, y, sc, al, gy) {
  var c = petPic(s, sc);
  g.globalAlpha = al;
  /* 그림자: 발끝 = 도화지 가운데에서 12 × 크기 아래 */
  if (gy === undefined) gy = y; /* 뛰는 중이면 땅 높이 */
  if (c.width)
    sunAdd(c, x, gy + 11, gy - y, false, 1 / c.z, [
      0,
      0,
      c.width,
      c.height,
      c.hw * c.z,
      (c.hh + 12 * sc) * c.z,
    ]);
  g.drawImage(c, x - c.hw, y + 11 - 12 * sc - c.hh, c.width / c.z, c.height / c.z);
  g.globalAlpha = 1;
}
function petDraw(s, al) {
  if (Math.abs(s.x - CCX) > 660 || Math.abs(s.y - CCY) > 460) return;
  var K = PET_K[s.k],
    q = s.atk > 0 ? Math.sin((1 - s.atk / 0.4) * Math.PI) : 0;
  g.strokeStyle = "rgba(" + K.c + "," + 0.75 * al + ")";
  g.fillStyle = "rgba(" + K.c + "," + 0.22 * al + ")";
  g.lineWidth = 1.5;
  g.beginPath();
  g.ellipse(s.x, s.y + 11, 13, 5.5, 0, 0, 6.28);
  g.fill();
  g.stroke();
  petBody(
    s,
    s.x + s.face * q * 12,
    s.y - (s.hop > 0 ? Math.sin((s.hop / 0.35) * Math.PI) * 9 : 0),
    petSc(s.t),
    al,
    s.y,
  );
}
/* 창 안 그림 칸 */
function petIcon(cvs, t, k) {
  var z = Math.min(1.9, 88 / (MT[t].th || 30)),
    m = petFake(t, 0, 0);
  m.vx = 3;
  cvs.width = cvs.width; /* 지움 */
  petPaint(cvs, m, z, cvs.width / 2, cvs.height - 6 - 12 * z, PET_K[k].t);
}

/* ---------- 펫 조련사 (그림 = tools/cut-pet-tamer.py) ---------- */
["idle", "wave0", "wave1", "pet0", "pet1", "pet2", "pet3", "big"].forEach(function (k) {
  var id = "ptm_" + k;
  SPR[id] = "img/" + id + ".png";
  IMG[id] = new Image();
  IMG[id].src = SPR[id];
});
var PTM = null,
  petNear = null,
  petNearL = "",
  petFrom = ""; /* 창을 연 곳: 조련사 구역 키 · "" 가방 */
/* 퀘스트 NPC 둘레에서 걸을 수 있고, 말을 거는 범위(NPC 80 · 포탈 60 · 조련사 70)가 서로 안 겹치는 자리.
   (예전엔 NPC에서 96칸이라 버튼이 겹쳤음, 유저 2026.12.24). 그런 자리가 없으면 가장 덜 겹치는 자리 */
function ptmPlace() {
  PTM = [];
  NPCS.forEach(function (n) {
    if (!QD[n.k] || QD[n.k].off || !PET_Z[QD[n.k].mon[0]]) return;
    var best = null,
      bs = -1e9;
    [156, 170, 186, 204, 224, 140, 124, 110, 96].some(function (d) {
      return [90, 270, 75, 105, 285, 255, 60, 120, 300, 240, 0, 180, 30, 150, 330, 210].some(function (a) {
        var x = Math.round(n.x + Math.cos((a * Math.PI) / 180) * d),
          y = Math.round(n.y + Math.sin((a * Math.PI) / 180) * d),
          m = d - 152; /* 범위 사이 남는 칸 (0보다 작으면 겹침) */
        if (!inCampXY(x + 26, y) || !inCampXY(x - 30, y) || !inCampXY(x, y - 30) || !inCampXY(x, y + 24))
          return false;
        for (var q = 0; q <= 1; q += 0.125)
          if (blocked(n.x + (x - n.x) * q, n.y + (y - n.y) * q, 14) && q > 0.12) return false;
        if (blocked(x + 26, y, 10) || blocked(x - 26, y, 10)) return false;
        PORTALS.forEach(function (p) {
          m = Math.min(m, Math.hypot(p.x - x, p.y - y) - 132);
        });
        NPCS.forEach(function (o) {
          if (o !== n) m = Math.min(m, Math.hypot(o.x - x, o.y - y) - 152);
        });
        if (m > bs) {
          bs = m;
          best = { k: n.k, t: QD[n.k].mon[0], x: x, y: y };
        }
        return m >= 0;
      });
    });
    if (best) PTM.push(best);
  });
  PTM.push({ k: "h", t: "slime", x: 769, y: 1492 }); /* 광장: 펫 조련사의 집 앞 (길들인 펫 바꾸기) */
}
/* bd = 지금 가장 가까운 NPC · 포탈까지 (없으면 70). 조련사가 그보다 가까우면 true (core.js) */
function petNearTick(bd) {
  if (!PTM) {
    if (!started) return false;
    ptmPlace();
  }
  var b = null;
  bd = Math.min(70, bd);
  PTM.forEach(function (p) {
    var d = Math.hypot(P.x - p.x, P.y - p.y);
    if (d < bd) {
      bd = d;
      b = p;
    }
  });
  petNear = b;
  var l = kbTxt("펫 조련사와 대화 (F)");
  if (b && petNearL !== l) {
    petNearL = l;
    $("ptmbtn").textContent = l;
  }
  setDisp("ptmbtn", b ? "block" : "none");
  if (!b && petFrom) petShow(false);
  return !!b;
}
function ptmDraw() {
  if (!PTM) return;
  PTM.forEach(function (p) {
    if (Math.abs(p.x - CCX) < 620 && Math.abs(p.y - CCY) < 420)
      standAt(p.y, ptmDraw1, p); /* 앞뒤 차례는 core.js standTrees */
  });
}
function ptmDraw1(p) {
  var t = performance.now(),
    d = Math.hypot(P.x - p.x, P.y - p.y),
    k = "idle",
    open = petFrom === p.k && petEl.style.display === "block";
  if (open) k = "pet" + (Math.floor(t / 260) & 3);
  else if (d < 170) k = "wave" + (Math.floor(t / 320) & 1);
  var im = IMG["ptm_" + k];
  footSha(p.x, p.y + 11, 14);
  sunAdd(im, p.x + (k === "wave0" ? im.width / 2 - 17 : 0), p.y + 13, 0);
  if (im && im.complete && im.naturalWidth)
    g.drawImage(im, Math.round(p.x - (k === "wave0" ? 17 : im.width / 2)), p.y + 13 - im.height);
  /* 옆에 앉아 있는 이 지역 몬스터 새끼 (길들인 모습 = 지원형 색) */
  if (!p.baby) p.baby = { t: p.t, k: "s", face: -1, mv: 0, atk: 0 };
  petBody(p.baby, p.x + 32, p.y + 2, petSc(p.t) * 0.85, 1);
  lbl("펫 조련사", p.x, p.y + 26, 10.5, "#fff");
}

/* ---------- 창 ---------- */
var petEl = document.createElement("div");
petEl.id = "petw";
petEl.innerHTML =
  '<button id="petx" class="wx" aria-label="닫기">×</button><h2><span>펫 조련사</span></h2><div id="petb"></div>';
$("shop").parentNode.appendChild(petEl);
(function () {
  var b = document.createElement("button");
  b.id = "ptmbtn";
  $("npcbtn").parentNode.insertBefore(b, $("npcbtn"));
  b.addEventListener("click", function () {
    b.blur();
    petToggle();
  });
})();
function petShow(on, from) {
  petFrom = on ? from || "" : "";
  setDisp(petEl, on ? "block" : "none");
  if (on) petRender();
}
function petToggle() {
  var open = petEl.style.display === "block";
  petShow(!open, petNear ? petNear.k : "");
}
function petCard(t) {
  var n = petCnt(t),
    ok = petOk(t);
  return (
    '<div class="petc"><div class="pth"><b>' +
    MT[t].name +
    "</b><small>Lv." +
    MT[t].lv +
    " · " +
    (QL_ZN[PET_Z[t]] || "") +
    "</small></div>" +
    (ok
      ? ""
      : '<div class="petbar"><i style="width:' +
        n +
        '%"></i><span>' +
        n +
        " / " +
        PET_N +
        "마리</span></div>") +
    '<div class="pet2">' +
    ["a", "s"]
      .map(function (k) {
        var id = t + ":" + k,
          on = P.pet.e === id;
        return (
          '<button class="' +
          k +
          (on ? " on" : "") +
          '" data-pet="' +
          id +
          '"' +
          (ok ? "" : " disabled") +
          '><canvas width="104" height="104"></canvas><span><b>' +
          PET_K[k].n +
          (on ? " ✓" : "") +
          "</b>" +
          petEff(t, k) +
          "</span></button>"
        );
      })
      .join("") +
    "</div>" +
    (DEV_OK && !ok ? '<button class="pdev" data-pdev="' + t + '">개발자: 바로 길들이기</button>' : "") +
    "</div>"
  );
}
function petRender() {
  var here = petFrom && QD[petFrom] ? QD[petFrom].mon[0] : "",
    own = PET_L.filter(function (t) {
      return petOk(t) && t !== here;
    }).reverse(),
    h = "";
  petEl.querySelector("h2 span").textContent = here || petFrom === "h" ? "펫 조련사" : "내 펫";
  if (here)
    h +=
      '<div class="ptop"><img src="' +
      SPR.ptm_big +
      '" alt=""><p>' +
      (petOk(here)
        ? josa(MT[here].name, "이", "가") + " 자네를 잘 따르는군! 데려갈 모습을 고르게."
        : "이 지역의 " +
          josa(MT[here].name, "을", "를") +
          " " +
          PET_N +
          "마리 잡아 오면 한 마리 길들여 주지!") +
      "</p></div>" +
      petCard(here);
  if (own.length) h += (here ? '<p class="mt">길들인 펫</p>' : "") + own.map(petCard).join("");
  else if (!here)
    h +=
      '<p class="mt">아직 길들인 펫이 없어요. 사냥터 몬스터를 ' +
      PET_N +
      "마리 잡고 야영지의 펫 조련사에게 가 보세요.</p>";
  h += '<p class="mt">같은 펫을 한 번 더 누르면 돌려보내요. 결투에서는 펫이 쉬어요.</p>';
  $("petb").innerHTML = h.replace(/([가-힣])(가|를) /g, petJosa);
  petIcons();
  /* 그림을 이제 받기 시작한 몬스터는 받아진 뒤 다시 그림 */
  clearTimeout(petRe);
  [200, 700, 2000].forEach(function (t) {
    petRe = setTimeout(petIcons, t);
  });
}
var petRe = 0;
function petIcons() {
  if (petEl.style.display !== "block") return;
  [].forEach.call($("petb").querySelectorAll("[data-pet]"), function (b) {
    var e = petParse(b.getAttribute("data-pet"));
    plMob(e.t);
    petIcon(b.querySelector("canvas"), e.t, e.k);
  });
}
/* "슬라임를" → "슬라임을" */
function petJosa(s, c, j) {
  var f = (c.charCodeAt(0) - 44032) % 28;
  return c + (j === "가" ? (f ? "이" : "가") : f ? "을" : "를") + " ";
}
petEl.addEventListener("click", function (e) {
  if (e.target.id === "petx") {
    petShow(false);
    return;
  }
  var d = e.target.closest("[data-pdev]"),
    b = e.target.closest("[data-pet]");
  if (d && DEV_OK) {
    P.pet.k[d.getAttribute("data-pdev")] = PET_N;
    saveNow(true);
    petRender();
    return;
  }
  if (!b) return;
  var id = b.getAttribute("data-pet"),
    p = petParse(id);
  if (!p || !petOk(p.t)) return;
  P.pet.e = P.pet.e === id ? "" : id;
  saveNow(true);
  fx.push({
    x: P.x,
    y: P.y - 34,
    t: 1.4,
    s: P.pet.e ? petTxt() + " 장착!" : "펫을 돌려보냈어요",
    c: "#ffe9a8",
  });
  petRender();
});
/* 가방 창의 "펫" 버튼 */
(function () {
  var r0 = renderInv;
  renderInv = function () {
    r0();
    if ($("invpet")) return;
    var b = document.createElement("button");
    b.id = "invpet";
    invEl.querySelector("h2").insertBefore(b, $("ig"));
    b.textContent = "펫";
    b.addEventListener("click", function () {
      b.blur();
      toggleInv();
      petShow(true, "");
    });
  };
})();
