"use strict";
/* ===== 빠칭코 (뽑기) =====
   마을 광장 오른쪽(방어구 상점 앞) 기계에 다가가 F. PC_COST 골드를 넣고 시작 → 공이 핀을 튕기며 아래 9칸 중 하나에 들어간다.
   결과는 시작할 때 확률(PC_PRIZE)로 먼저 정하고, 공이 그 칸으로 가도록 좌/우 경로를 만든다(갈톤 보드).
   양 끝 칸 = 전설 무기(보스에게서만 나오던 5등급, 내 직업 무기 · 전직 전이면 아무 직업)
   그림: tools/cut-pachinko-ui.py 가 assets-src/pachinko-ui-src.webp 에서 자른 img/pc_*.webp */
var PC_COST = 5000, // 한 번 가격 (유저 요청 300 → 5000)
  PC_GOLD = 4000, // 골드 칸 상품 (2500 → 6000 "보상 5000골드에 맞춰서" → 4000 유저 요청)
  PC_JACK = 20000, // 전설 칸: 전설 무기 + 이만큼 골드
  PCX = 555,
  PCY = 1504; /* 가게 문 앞 (월드 좌표, 북쪽 다리 건너 골목) */
/* 빠칭코 전용 장비 (유저 "빠칭코 전설은 고블린(61) 사냥터 정도에서 버틸 수치로", 보스·몬스터가 주는 일반 4·5등급은 그대로).
   일반 장비를 그림·등급 그대로 복사해 "pc_" + id, 이름 앞에 "행운의". 수치 = 고블린 사냥터 장비(무기 25×직업 계수 · 방어 6/9/5 · 주술사 목걸이 17%)
   4등급은 그보다 조금 낮게. 이미 뽑은 예전 장비(w_war5 등)는 바뀌지 않음 */
var PC_ST = {
  w5: { b: 25 },
  head5: { df: 6 },
  body5: { df: 9 },
  feet5: { df: 5 },
  head4: { df: 5 },
  body4: { df: 7 },
  feet4: { df: 4 },
  ring5: { ak: 8, mr: 16 },
  ring4: { ak: 6, mr: 12 },
  neck5: { hl: 17, mr: 16 },
  neck4: { hl: 13, mr: 12 },
};
function pcMake(id, st) {
  var src = ITEMS[id],
    it = {};
  for (var k in src) it[k] = src[k];
  for (k in st) it[k] = st[k];
  if (it.t === "w") it.b = Math.round(st.b * WF[it.cls]);
  it.n = "행운의 " + src.n;
  it.from = "빠칭코";
  it.d = "빠칭코 상품. 고블린 숲(Lv.61) 장비만큼 튼튼해요. " + (src.d || "");
  ITEMS["pc_" + id] = it;
}
["war", "arc", "hea", "ass", "mag"].forEach(function (c) {
  pcMake("w_" + c + "5", PC_ST.w5);
});
[4, 5].forEach(function (g) {
  ["head", "body", "feet"].forEach(function (sl) {
    pcMake("a_" + sl + g, PC_ST[sl + g]);
  });
  ["ring", "neck"].forEach(function (sl) {
    pcMake("x_" + sl + g, PC_ST[sl + g]);
  });
});
/* ---------- 레벨에 맞춰 올라가는 상품 (유저 2026.12.24 "60렙을 찍으면 120렙템이 최종 보상, 120렙을 찍으면 180렙이 최종 보상, 이런 식으로") ----------
   단계 = 레벨 / PC_STEP. 0단계(Lv.60 아래)는 예전 그대로(위 PC_ST, 고블린 61 수준), 그 뒤로는 (단계+1) × 60레벨에 가장 가까운 사냥터 장비.
   그 장비를 능력치 · 세트 효과 · 강화 재료까지 그대로 복사해 "행운의 …"(pc_<id>)로 줌. 파는 값만 낮춤(PC_V):
   진짜 값으로 두면 Lv.1200쯤부터 뽑아서 파는 것이 5000G보다 비싸져 골드가 끝없이 늘어남 */
var PC_STEP = 60,
  PC_V = { w: 3500, a: 1800, x: 1800 },
  PC_MOBS = null; /* 사냥터 장비가 있는 일반 몬스터, 레벨 순서 */
function pcTier(lv) {
  return Math.floor((lv === undefined ? P.lv : lv) / PC_STEP);
}
/* 그 단계 최종 보상 장비를 떨어뜨리는 몬스터. 0단계면 "" */
function pcMob(t) {
  if (t < 1) return "";
  if (!PC_MOBS)
    PC_MOBS = Object.keys(ZI)
      .filter(function (k) {
        return MT[k] && !MT[k].boss && MT[k].lv > PC_STEP;
      })
      .sort(function (a, b) {
        return MT[a].lv - MT[b].lv;
      });
  /* 사냥터가 없는 구간(Lv.371~500)에서 내 레벨보다 낮은 장비가 나오지 않게, 단계 시작 레벨보다 높은 것 중에서 고름 */
  var want = (t + 1) * PC_STEP + 1,
    up = PC_MOBS.filter(function (k) {
      return MT[k].lv > t * PC_STEP;
    });
  return (up.length ? up : PC_MOBS.slice(-1)).reduce(function (a, b) {
    return Math.abs(MT[b].lv - want) < Math.abs(MT[a].lv - want) ? b : a;
  });
}
function pcTierLv(t) {
  var m = pcMob(t);
  return m ? MT[m].lv : MT.goblin.lv;
}
/* 단계 t의 상품 id: 종류 w(직업) · head/body/feet · ring/neck */
function pcGear(t, k, job) {
  var m = pcMob(t),
    a = k === "w" ? "w_" + job : k === "ring" || k === "neck" ? "x_" + k : "a_" + k;
  if (!m) return "pc_" + a + "5";
  return PC_GEAR[m][k === "w" ? job : k];
}
/* 모든 단계의 상품을 미리 만듦 (저장된 가방을 불러올 때 있어야 하므로). 낫까지 생긴 뒤 necro.js가 부름 */
var PC_GEAR = {};
function pcTiers() {
  for (var t = 1; t <= pcTier(LV_MAX); t++) {
    var m = pcMob(t);
    if (PC_GEAR[m]) continue;
    var G = (PC_GEAR[m] = {});
    ["war", "arc", "ass", "mag", "nec"].forEach(function (c) {
      G[c] = pcCopy(ZI[m].w[c][0], m);
    });
    ZI[m].a.concat(ZI[m].x).forEach(function (q) {
      G[ITEMS[q[0]].slot] = pcCopy(q[0], m);
    });
  }
}
function pcCopy(id, m) {
  var src = ITEMS[id],
    it = {};
  for (var k in src) it[k] = src[k];
  it.n = "행운의 " + src.n;
  it.r = 5;
  it.v = Math.min(src.v, PC_V[it.t]);
  it.from = "빠칭코";
  it.pz = m; /* 강화 재료는 이 몬스터 지역 (smith.js smZoneIdx) */
  it.d = "빠칭코 상품. Lv." + MT[m].lv + " 사냥터 장비와 똑같이 튼튼해요. " + (src.d || "");
  ITEMS["pc_" + id] = it;
  if (it.set && SETS[it.set]) SETS[it.set].p.push("pc_" + id);
  return "pc_" + id;
}
/* 칸 → 상품 종류. 확률은 좌우 두 칸을 합친 값.
   5000G 기준으로 맞췄다가 골드 칸 4000G · 전설 1%로 낮춤(유저 요청).
   top = 그 칸이 나왔을 때 최종 단계 장비일 확률(나머지는 한 단계 아래, 0단계의 한 단계 아래 = 4등급).
   전설 1% = 전설 무기 + 20000G · 장신구 10%(최종 2.5%) · 방어구 8%(최종 1%) · 물약 40% = 3등급 5개 · 골드 41% = 4000G
   방어구는 처음 18.5%(최종 5.5%)였음 → 유저 2026.12.27 "전설 방어구 뜨는게 너무 이득": Lv.1100이면 두 마리 골드로 한 번이라
   사냥(2% = 약 50마리에 하나)보다 다섯 배쯤 빨리 모였음. 지금은 최종 = 약 200마리어치, 한 단계 아래 = 약 30마리어치 */
var PC_PRIZE = {
  leg: {
    bins: [0, 8],
    p: 0.01 /* 3% → 1% (유저 "전설 너무 많이 나옴") */,
    n: "전설 무기 + " + PC_JACK + "G",
    c: "#ffe066",
  },
  acc: { bins: [1, 7], p: 0.1, top: 0.25, n: "장신구", c: "#d6a3ff" },
  arm: { bins: [2, 6], p: 0.08, top: 0.125, n: "방어구", c: "#7cc4ff" },
  pot: { bins: [3, 5], p: 0.4, n: "물약 5개", c: "#9fe3a0" },
  gold: { bins: [4], p: 0.41, n: PC_GOLD + "G", c: "#ffd84d" },
};
var PC_ROWS = 8,
  PC_D = 46, // 핀 가로 간격
  PC_TOP = 58, // 첫 줄 핀 높이 (캔버스 500×500 기준)
  PC_DY = 34; // 줄 간격
var pcEl = $("pach"),
  pcCv = $("pccv"),
  pcG = pcCv.getContext("2d"),
  pcBall = null, // 굴러가는 공 {path, i, t}
  pcHit = {}, // 반짝이는 핀 "r,j" -> 남은 시간
  PC_RES_T = 2, // 결과 창이 떠 있는 시간 (초, 유저 요청)
  pcRes = null, // 결과 표시 {kind, id, n, t}
  pcRaf = 0,
  pcLast = 0,
  pcNearNow = false,
  pcSprImg = new Image();
pcSprImg.src = "img/pc_machine_sm.webp";

function pcBinOf(kind) {
  var b = PC_PRIZE[kind].bins;
  return b[Math.floor(Math.random() * b.length)];
}
function pcKindOfBin(bin) {
  for (var k in PC_PRIZE) if (PC_PRIZE[k].bins.indexOf(bin) >= 0) return k;
  return "gold";
}
function pcPick(a) {
  return a[Math.floor(Math.random() * a.length)];
}
/* 상품 굴리기 */
function pcRoll() {
  var r = Math.random(),
    acc = 0,
    kind = "gold";
  for (var k in PC_PRIZE) {
    acc += PC_PRIZE[k].p;
    if (r < acc) {
      kind = k;
      break;
    }
  }
  var id = null,
    n = 1;
  if (kind === "leg") id = pcGear(pcTier(), "w", wJob(P.job) || pcPick(["war", "arc", "ass", "mag"]));
  else if (kind === "acc") id = pcSide(pcPick(["ring", "neck"]), Math.random() < PC_PRIZE.acc.top);
  else if (kind === "arm") id = pcSide(pcPick(["head", "body", "feet"]), Math.random() < PC_PRIZE.arm.top);
  else if (kind === "pot") {
    id = "p_" + pcPick(["hp", "hp", "at", "sp"]) + "3";
    n = 5;
  }
  return { kind: kind, id: id, n: n };
}
/* 방어구 · 장신구: top이면 최종 단계, 아니면 한 단계 아래 */
function pcSide(k, top) {
  var t = pcTier();
  if (top || t > 0) return pcGear(top ? t : t - 1, k);
  return "pc_" + (k === "ring" || k === "neck" ? "x_" : "a_") + k + "4";
}
/* 칸 bin으로 가는 좌/우 경로 → 공이 지나갈 점들 */
function pegXY(r, j) {
  return [250 + (j - r / 2) * PC_D, PC_TOP + r * PC_DY];
}
function binX(j) {
  return 250 + (j - PC_ROWS / 2) * PC_D;
}
function pcPath(bin) {
  var steps = [];
  for (var i = 0; i < PC_ROWS; i++) steps.push(i < bin ? 1 : 0);
  for (i = steps.length - 1; i > 0; i--) {
    var k = Math.floor(Math.random() * (i + 1)),
      t = steps[i];
    steps[i] = steps[k];
    steps[k] = t;
  }
  var pts = [[250, 14, null]],
    j = 0;
  for (var r = 0; r < PC_ROWS; r++) {
    var p = pegXY(r, j);
    pts.push([p[0], p[1] - 11, r + "," + j]);
    j += steps[r];
  }
  pts.push([binX(j), PC_TOP + PC_ROWS * PC_DY + 34, null]);
  return pts;
}

function pcStart() {
  if (pcBall) return;
  if (P.gold < PC_COST) {
    pcToast("골드가 부족해요 (" + PC_COST + "G 필요)", "#ff9a8a");
    return;
  }
  P.gold -= PC_COST;
  pcRes = null;
  $("pcres").className = ""; /* 한 번 더 뽑으면 앞 결과는 바로 사라짐 */
  var res = pcRoll();
  pcBall = { path: pcPath(pcBinOf(res.kind)), i: 0, t: 0, res: res };
  pcUi();
}
function pcFinish(res) {
  if (res.kind === "gold") P.gold += PC_GOLD;
  else addItem(res.id, res.n);
  if (res.kind === "leg") P.gold += PC_JACK;
  if (invEl && invEl.style.display === "block") renderInv();
  pcRes = { kind: res.kind, id: res.id, n: res.n, t: 0 };
  var it = res.id && ITEMS[res.id],
    nm = it ? it.n + (res.n > 1 ? " ×" + res.n : "") : PC_GOLD + "G";
  $("pcrtx").innerHTML =
    (res.kind === "leg" ? '<b class="pcleg">★ 전설 ★</b><br>' : "") +
    (it ? '<span class="pcric">' + iconHtml(it) + "</span>" : "") +
    '<b style="color:' +
    (it ? rcol(it.r) : "#ffd84d") +
    '">' +
    nm +
    "</b>" +
    (res.kind === "leg" ? '<b style="color:#ffd84d">+ ' + PC_JACK + "G</b>" : "") +
    "<small>가방에 넣었어요</small>";
  $("pcrimg").src =
    res.kind === "leg"
      ? "img/pc_chest_gold.webp"
      : res.kind === "gold" || res.kind === "pot"
        ? "img/pc_chest.webp"
        : "img/pc_chest_open.webp";
  $("pcres").className = "show" + (res.kind === "leg" ? " leg" : "");
  if (res.kind === "leg") {
    fx.push({ x: P.x, y: P.y - 50, t: 2.6, s: "빠칭코 전설 무기 당첨! " + it.n, c: "#ffe066" });
    shk = Math.max(shk, 8);
  }
  pcBall = null;
  pcUi();
}
function pcToast(s, c) {
  var e = $("pcmsg");
  e.textContent = s;
  e.style.color = c || "#fff";
  e.classList.remove("on");
  void e.offsetWidth;
  e.classList.add("on");
}
function pcUi() {
  $("pcgo").classList.toggle("spin", !!pcBall);
  $("pccost").textContent = PC_COST + "G";
  $("pccostt").textContent = PC_COST + "G";
  $("pcgold").textContent = "내 골드 " + P.gold + "G";
  /* 지금 최종 보상과, 몇 레벨에 다음 장비로 바뀌는지 */
  var t = pcTier(),
    n = t + 1,
    e = pcTier(LV_MAX);
  while (n <= e && pcTierLv(n) === pcTierLv(t)) n++;
  setH(
    "pctier",
    "최종 보상 <b>Lv." +
      pcTierLv(t) +
      " 장비</b>" +
      (n <= e ? "<br />Lv." + n * PC_STEP + "이 되면 Lv." + pcTierLv(n) + " 장비" : ""),
  );
}

/* ---------- 보드 그리기 ---------- */
function pcDraw(dt) {
  var g2 = pcG,
    t = performance.now() / 1000;
  g2.clearRect(0, 0, 500, 500);
  g2.save();
  g2.beginPath();
  g2.arc(250, 250, 250, 0, 6.2832);
  g2.clip();
  var bg = g2.createRadialGradient(250, 200, 30, 250, 250, 260);
  bg.addColorStop(0, "#4a3590");
  bg.addColorStop(1, "#1a1038");
  g2.fillStyle = bg;
  g2.fillRect(0, 0, 500, 500);
  /* 반짝이 */
  for (var s = 0; s < 18; s++) {
    var sx = ((s * 137) % 480) + 10,
      sy = ((s * 89) % 300) + 40,
      a = 0.25 + 0.25 * Math.sin(t * 2 + s);
    g2.fillStyle = "rgba(220,200,255," + a + ")";
    g2.fillRect(sx, sy, 2, 2);
  }
  /* 발사 구멍 */
  g2.fillStyle = "#c8282e";
  g2.beginPath();
  g2.moveTo(232, 2);
  g2.lineTo(268, 2);
  g2.lineTo(250, 30);
  g2.fill();
  /* 칸 */
  var by = PC_TOP + PC_ROWS * PC_DY + 8;
  for (var j = 0; j <= PC_ROWS; j++) {
    var bx = binX(j),
      kind = pcKindOfBin(j),
      pr = PC_PRIZE[kind],
      lit = pcRes && pcBall === null && pcRes.t < 3 && pcRes.kind === kind;
    g2.fillStyle = lit
      ? "rgba(255,230,120,.35)"
      : kind === "leg"
        ? "rgba(255,210,80,.18)"
        : "rgba(0,0,0,.25)";
    g2.fillRect(bx - PC_D / 2 + 2, by, PC_D - 4, 92);
    g2.fillStyle = "#c9a24a";
    g2.fillRect(bx - PC_D / 2 - 1, by - 4, 3, 96);
    var im = IMG[pcIcon(kind)];
    if (im && im.complete && im.naturalWidth) {
      var sz = 30;
      g2.save();
      if (kind === "leg") {
        g2.translate(bx, by + 34);
        g2.rotate(-0.785);
        g2.drawImage(im, -sz / 2, -sz / 4, sz, (sz * im.height) / im.width);
      } else g2.drawImage(im, bx - sz / 2, by + 20, sz, sz);
      g2.restore();
    }
    g2.font = "13px DungGeunMo, sans-serif";
    g2.textAlign = "center";
    g2.fillStyle = pr.c;
    g2.fillText(
      kind === "leg" ? "전설" : kind === "pot" ? "물약" : kind === "gold" ? PC_GOLD + "G" : pr.n,
      bx,
      by + 70,
    );
  }
  g2.fillStyle = "#c9a24a";
  g2.fillRect(binX(PC_ROWS) + PC_D / 2 - 2, by - 4, 3, 96);
  /* 핀 */
  for (var r = 0; r < PC_ROWS; r++)
    for (j = 0; j <= r; j++) {
      var p = pegXY(r, j),
        h = pcHit[r + "," + j] || 0;
      g2.fillStyle = "rgba(0,0,0,.35)";
      g2.beginPath();
      g2.arc(p[0] + 1, p[1] + 2, 6, 0, 6.2832);
      g2.fill();
      g2.fillStyle = h > 0 ? "#fff6c0" : "#e0a640";
      g2.beginPath();
      g2.arc(p[0], p[1], 6, 0, 6.2832);
      g2.fill();
      g2.fillStyle = "rgba(255,255,255,.7)";
      g2.fillRect(p[0] - 3, p[1] - 3, 2, 2);
      if (h > 0) {
        g2.strokeStyle = "rgba(255,240,160," + h * 3 + ")";
        g2.lineWidth = 2;
        g2.beginPath();
        g2.arc(p[0], p[1], 6 + (0.3 - h) * 30, 0, 6.2832);
        g2.stroke();
        pcHit[r + "," + j] = h - dt;
      }
    }
  /* 공 */
  if (pcBall) {
    var B = pcBall,
      dur = B.i === 0 ? 0.35 : 0.2;
    B.t += dt;
    if (B.t >= dur) {
      B.t -= dur;
      B.i++;
      var hp = B.path[B.i] && B.path[B.i][2];
      if (hp) pcHit[hp] = 0.3;
      if (B.i >= B.path.length - 1) {
        pcFinish(B.res);
        g2.restore();
        return;
      }
      dur = 0.2;
    }
    var a0 = B.path[B.i],
      a1 = B.path[B.i + 1],
      k = Math.min(1, B.t / dur),
      x = a0[0] + (a1[0] - a0[0]) * k,
      y = a0[1] + (a1[1] - a0[1]) * k - Math.sin(k * Math.PI) * (B.i === 0 ? 0 : 12);
    var bgr = g2.createRadialGradient(x - 3, y - 3, 1, x, y, 9);
    bgr.addColorStop(0, "#ffffff");
    bgr.addColorStop(1, "#8f96a8");
    g2.fillStyle = bgr;
    g2.beginPath();
    g2.arc(x, y, 9, 0, 6.2832);
    g2.fill();
  }
  /* 유리 반사 */
  g2.fillStyle = "rgba(255,255,255,.06)";
  g2.beginPath();
  g2.ellipse(170, 120, 120, 60, -0.6, 0, 6.2832);
  g2.fill();
  g2.restore();
  if (pcRes) {
    pcRes.t += dt;
    if (pcRes.t >= PC_RES_T && $("pcres").className) $("pcres").className = ""; /* 결과는 2초 뒤 사라짐 */
  }
}
function pcIcon(kind) {
  return {
    leg: ITEMS[pcGear(pcTier(), "w", wJob(P.job) || "war")].s,
    acc: "i_ring4",
    arm: "i_body3",
    pot: "p_hp3",
    gold: "ic_coin_goblin",
  }[kind];
}
function pcLoop(t) {
  if (pcEl.style.display !== "block") {
    pcRaf = 0;
    return;
  }
  var dt = Math.min(0.05, (t - (pcLast || t)) / 1000);
  pcLast = t;
  pcDraw(dt);
  pcRaf = requestAnimationFrame(pcLoop);
}
function togglePach(on) {
  var show = on === undefined ? pcEl.style.display !== "block" : on;
  if (!show && pcBall) pcFinish(pcBall.res); /* 굴러가는 중에 닫으면 결과는 바로 받음 */
  pcEl.style.display = show ? "block" : "none";
  if (show) {
    $("pcres").className = "";
    pcUi();
    pcPanel();
    pcLast = 0;
    if (!pcRaf) pcRaf = requestAnimationFrame(pcLoop);
  }
}
/* 오른쪽 "획득 가능 아이템" 판: 12칸에 지금 단계의 실제 상품 그림 + 확률 */
function pcPanel() {
  var job = wJob(P.job),
    t = pcTier(),
    cells = [
      [pcGear(t, "w", job || "war"), "leg"],
      job ? [pcSide("head", 1), "arm", 1] : [pcGear(t, "w", "arc"), "leg"],
      [pcSide("ring", 1), "acc", 1],
      [pcSide("neck", 1), "acc", 1],
      [pcSide("ring"), "acc"],
      [pcSide("body", 1), "arm", 1],
      [pcSide("head"), "arm"],
      [pcSide("feet"), "arm"],
      ["p_hp3", "pot"],
      ["p_at3", "pot"],
      ["p_sp3", "pot"],
      [null, "gold"],
    ];
  $("pcgrid").innerHTML = cells
    .map(function (c) {
      var it = c[0] && ITEMS[c[0]],
        pr = PC_PRIZE[c[1]],
        pc =
          Math.round(pr.p * (!pr.top ? 1 : c[2] ? pr.top : 1 - pr.top) * 1000) /
          10; /* 최종 단계와 한 단계 아래를 따로 */
      return (
        '<div class="pcc' +
        (c[1] === "leg" ? " leg" : "") +
        '" title="' +
        (it ? it.n : PC_GOLD + "G") +
        " · " +
        pr.n +
        " " +
        pc +
        '%">' +
        (it ? iconHtml(it) : '<img src="' + SPR.ic_coin_goblin + '" alt="">') +
        "<small>" +
        pc +
        "%</small></div>"
      );
    })
    .join("");
}

/* ---------- 월드: 기계 그리기 · 가까이 가면 F ---------- */
function pcNear() {
  return !P.dead && Math.hypot(P.x - PCX, P.y - PCY) < 70;
}
/* 가게(img/tw_tent.png) 안에 놓인 기계. 가게를 그린 바로 뒤에 (town.js dT) */
function pcMachine() {
  var im = pcSprImg;
  if (!im.complete || !im.naturalWidth || Math.abs(PCX - CCX) > 600 || Math.abs(PCY - CCY) > 420) return;
  var t = performance.now() / 1000,
    y = PCY - 6;
  g.fillStyle = "rgba(0,0,0,.35)";
  g.beginPath();
  g.ellipse(PCX, y - 1, 24, 5, 0, 0, 6.28);
  g.fill();
  g.drawImage(im, Math.round(PCX - im.width / 2), Math.round(y - im.height));
  /* 반짝 */
  g.fillStyle = "rgba(255,240,170," + (0.4 + 0.4 * Math.sin(t * 4)) + ")";
  g.fillRect(PCX - 14 + ((t * 30) % 28), y - 54, 2, 2);
}
function pcDrawLow() {}
function pcDrawTop() {
  if (Math.abs(PCX - CCX) < 600 && Math.abs(PCY - CCY) < 420) lbl("빠칭코", PCX, PCY + 16, 11, "#ffe9a8");
}
function pcTick() {
  var n = pcNear();
  if (n !== pcNearNow) {
    pcNearNow = n;
    $("pcbtn").style.display = n ? "block" : "none";
  }
  if (!n && pcEl.style.display === "block" && !pcBall) togglePach(false);
}
$("pcbtn").addEventListener("click", function () {
  this.blur();
  togglePach(true);
});
$("pcgo").addEventListener("click", pcStart);
$("pcx").addEventListener("click", function () {
  togglePach(false);
});
$("pcres").addEventListener("click", function () {
  this.className = "";
});
