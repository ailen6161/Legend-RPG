"use strict";
/* ===== 파티 · 피해 비율 보상 · 바닥 드랍(위를 지나가면 줍기) =====
   - 찜(소유권)은 없다: 누구나 어떤 몬스터든 때릴 수 있다. 안전지대 안에서는 몬스터를 때릴 수 없다.
   - 처치 보상(경험치·골드)은 때린 사람 모두가 입힌 피해 비율(m.dmgBy)대로 나눈다.
   - 일반 몬스터 아이템은 누구나(먼저 줍는 사람이 임자, 무기 종류만 피해 1등 lootTop의 직업), 보스 아이템은 피해를 준 모두가 각자 5번씩 굴려 받는다. 바닥에 떨어지고 위를 지나가면 저절로 줍고(F 줍기·줍기 버튼은 유저 요청으로 없앰) 2분 뒤 사라진다.
   - 멀티 서버(NET)가 붙기 전까지 파티는 나 혼자. NET.* 는 서버 연결 시 채울 자리. */

/* 내 고유 id (저장) */
var MY_ID = (function () {
  var k = "legendrpg_pid_v1",
    v = null;
  try {
    v = localStorage.getItem(k);
    if (!v) {
      v = "p" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
      localStorage.setItem(k, v);
    }
  } catch (e) {
    v = "p" + Math.random().toString(36).slice(2, 10);
  }
  return v;
})();

/* 파티: 혼자면 파티 id = 내 id. 파티장 id를 파티 id로 쓴다. */
var PARTY = { id: MY_ID, leader: MY_ID, members: [MY_ID], names: {} };
function partyKey() {
  return PARTY.id;
}
function inMyParty(pid) {
  return PARTY.members.indexOf(pid) >= 0;
}

/* 서버 연결 자리 (뒤끝 등). 지금은 아무것도 안 보냄. */
/* players: 접속 중인 다른 플레이어 { id: {name, lv, zone} } — 서버가 채운다 (js/party-ui.js 참고) */
var NET = {
  online: false,
  players: {},
  send: function () {},
};

var LOOT_R = 58, // 이름이 뜨는 거리 (줍는 거리 LOOT_AUTO보다 조금 넓게)
  LOOT_LIFE = 120; // 바닥에 남는 시간(초)
var loot = [];

/* hitMob 맨 앞에서 부름. false면 이 공격은 무시 */
var LOOT_REACH = 0; /* 몬스터가 쫓아오는 조건(update의 pin)과 똑같이: 활동 범위 안이어야 함. 예전 40은 범위 밖 틈에서 원거리로 때리는데 몬스터는 안 쫓아옴 */
function lootCanHit(m) {
  if (P.safe) return false; /* 안전지대 안에서는 몬스터를 때릴 수 없다 (날아가던 화살 등도) */
  /* 일반 몬스터는 내가 그 몬스터의 활동 범위(SZ) 안(+여유 LOOT_REACH)에 있을 때만 때릴 수 있다.
     몬스터는 활동 범위 밖으로 못 나오니, 보스방 길목·보스방 안처럼 몬스터가 닿지 않는 곳에 서서
     맞지 않고 잡몹만 잡아 레벨을 올리던 꼼수(유저 제보)를 막는다 — 안전지대와 같은 규칙 */
  var mz = MT[m.type] && !MT[m.type].boss ? m.z || SZ[MT[m.type].z] : null;
  if (
    mz &&
    !(
      P.x > mz.x - LOOT_REACH &&
      P.x < mz.x + mz.w + LOOT_REACH &&
      P.y > mz.y - LOOT_REACH &&
      P.y < mz.y + mz.h + LOOT_REACH
    )
  ) {
    if (!lootCanHit.t || performance.now() - lootCanHit.t > 900) {
      lootCanHit.t = performance.now();
      fx.push({
        x: P.x,
        y: P.y - 34,
        t: 1,
        s: "몬스터가 올 수 없는 곳에서는 공격할 수 없어요",
        c: "#ffb27a",
      });
    }
    return false;
  }
  /* 보스는 내가 보스방 안에 있을 때만 (방 밖 통로·안전지대에서 보스는 나를 안 노리는데 나만 때리던 문제) */
  if (MT[m.type] && MT[m.type].boss && !bossInRoom(m, P.x, P.y)) {
    if (!lootCanHit.t || performance.now() - lootCanHit.t > 900) {
      lootCanHit.t = performance.now();
      fx.push({ x: P.x, y: P.y - 34, t: 1, s: "보스방 안에서만 공격할 수 있어요", c: "#ffb27a" });
    }
    return false;
  }
  return true;
}
/* 피해를 가장 많이 준 사람 id (아이템 주인). 같으면 id가 작은 쪽 — 모든 화면에서 같은 답 */
function lootTop(m) {
  var b = m.dmgBy || {},
    best = null,
    bv = -1;
  for (var k in b)
    if (b[k] > bv || (b[k] === bv && k < best)) {
      bv = b[k];
      best = k;
    }
  return best || MY_ID;
}
/* hitMob에서 피해를 준 직후 부름 */
function lootOnHit(m, dmg, pid, pt) {
  pid = pid || MY_ID;
  if (!m.dmgBy) m.dmgBy = {};
  var real = Math.max(0, Math.min(dmg, m.hp + dmg)); // 남은 체력보다 많이 준 몫은 빼고
  m.dmgBy[pid] = (m.dmgBy[pid] || 0) + real;
  m.ownT = 0;
}
/* 피해 비율 → 내 몫 (0~1). 기록이 없으면 1 */
function lootShare(m, pid) {
  pid = pid || MY_ID;
  var b = m.dmgBy || {},
    sum = 0;
  for (var k in b) sum += b[k];
  if (m.late && m.max)
    sum = Math.max(
      sum,
      m.max,
    ); /* 다른 화면에서 쓰러진 보스: 다른 사람 피해를 다 못 받았을 수 있어 최대 체력 기준 */
  if (!sum) return 1;
  return (b[pid] || 0) / sum;
}
/* 처치 보상: 내 몫만큼 경험치·골드 */
/* 보스 1인 상한: 보스 레벨(적정 레벨)에서 SOLO_CAP_LV 레벨 오를 만큼. 골드도 같은 비율로 깎는다 */
var SOLO_CAP_LV = 7;
function bossXpCap(lv) {
  var t = 0;
  for (var i = 0; i < SOLO_CAP_LV; i++) t += xpNeed(lv + i);
  return t;
}
/* 보스 경험치 = 그 레벨 5명이 똑같이 나누면 1인당 약 3.5레벨 (xpNeed 곡선 기준으로 자동 계산) */
Object.keys(MT).forEach(function (k) {
  var L = MT[k].lv;
  if (MT[k].boss)
    MT[k].xp =
      Math.round((5 * (xpNeed(L) + xpNeed(L + 1) + xpNeed(L + 2) + 0.5 * xpNeed(L + 3))) / 100) * 100;
});
/* 파티 사냥 경험치 (유저 2026.12.19 "파티 사냥하면 같이 잡은 몬스터 경험치를 좀 올려주자", "파티원 1명당 +20%"):
   일반 몬스터를 내 파티원이 나 말고도 같이 때렸으면 (때린 파티원 수 - 1) × 20%를 더 줌 → 2명 ×1.2 · 5명 ×1.8. 그다음 피해 비율로 나눔. 보스는 그대로 */
var PARTY_XP_PER = 0.2;
function lootPartyBonus(m) {
  var b = m.dmgBy || {},
    n = 0;
  if (!(b[MY_ID] > 0) || PARTY.members.length < 2) return 0;
  for (var k in b) if (b[k] > 0 && inMyParty(k)) n++;
  return n > 1 ? PARTY_XP_PER * (n - 1) : 0;
}
/* 초록 슬라임(Lv.1~20): 경험치가 Lv.1 기준이라 Lv.6이면 29마리, Lv.20이면 180마리에 1레벨이었음(그 뒤 사냥터는 5~7마리).
   내 레벨에 맞춰 Lv.1 4마리 → Lv.20 20마리에 1레벨이 되게 (유저 2026.12.22 "경험치 적당한지") */
function lowLvXp(m) {
  if (m.type !== "slime") return 1;
  var l = Math.min(20, P.lv);
  return Math.max(1, xpNeed(l) / ((4 + ((l - 1) * 16) / 19) * XP_GAIN) / MT.slime.xp);
}
/* 차원 몬스터를 너무 낮은 레벨이 잡으면 한 마리에 최대 반 레벨 (유저 2026.12.24 차원 입장 레벨을 없앤 뒤:
   Lv.50이 도서관 몬스터 한 마리에 91레벨, 주운 무기로 한 대만 때리고 친구가 잡아 줘도 5레벨이 올랐음).
   예전 입장 레벨(241 · 500 · 750 · 1000 · 1250 · 1500)이 넘는 사람은 원래 한 마리에 0.2~0.49레벨이라 안 걸림 */
var FAR_XP = 0.5;
function farXp(m) {
  var t = MT[m.type] || {};
  if (t.boss || t.nor || !(t.lv > 240) || !(t.xp > 0)) return 1;
  return Math.min(1, (FAR_XP * xpNeed(P.lv)) / (t.xp * XP_GAIN));
}
function lootReward(m) {
  var sh = lootShare(m),
    mt = MT[m.type] || {};
  if (sh <= 0) return;
  if (typeof LDM !== "undefined" && LDM[m.type])
    return; /* 드래곤 알·새끼: 경험치·골드 없음 (유저 2026.12.19) */
  var xp = m.xp * lowLvXp(m) * farXp(m) * sh,
    gd = m.g * sh,
    pb = mt.boss ? 0 : lootPartyBonus(m);
  xp *= 1 + pb; /* 파티 사냥 보너스: 같이 때린 파티원 1명당 +20% (유저 2026.12.19) */
  if (mt.boss && xp > 0) {
    /* 내가 보스보다 낮으면 (유저 2026.12.20 "Lv.446이 수호룡을 잡았는데 1렙도 안 오름"): 내 레벨에서 실제로 약 7레벨(XP_GAIN 곱한 뒤)까지 */
    var cap = P.lv < mt.lv ? bossXpCap(P.lv) / XP_GAIN : bossXpCap(mt.lv),
      k = Math.min(1, cap / xp);
    xp *= k;
    gd *= k;
  }
  xp = Math.round(xp);
  gd = Math.round(gd * (1 + setBon("gd"))); /* 세트 효과: 골드 획득 */
  if (xp > 0) gainXp(xp);
  P.gold += gd;
  var pct = sh < 0.999 ? " (" + Math.round(sh * 100) + "%)" : "";
  fx.push({
    x: m.x,
    y: m.y - 26,
    t: 1,
    s:
      "+" +
      Math.round(xp * xpMul() * XP_GAIN) /* 실제로 들어오는 양 (gainXp와 같게) */ +
      " EXP" +
      pct +
      (pb > 0 ? " 파티+" + Math.round(pb * 100) + "%" : "") +
      (xpMul() > 1 ? " ×" + xpMul() : ""),
    c: "#f2c94c",
  });
  if (gd > 0) fx.push({ x: m.x, y: m.y - 42, t: 1, s: "+" + gd + "G", c: "#ffd84d" });
}
/* 힐러 (유저 요청 "힐러는 파티 사냥 할 때 딜 기여도가 낮아도 아이템 먹을 수 있게"):
   일반 몬스터 아이템 주인(피해 1등)과 같은 파티이고 그 사냥터 안에 있는 힐러는 피해와 상관없이 자기 몫 아이템을 따로 한 번 더 굴려 받는다 */
var LOOT_OWN = null; // rollDrops 동안 아이템 주인을 바꿔 끼움 (힐러 몫)
function lootPk(id) {
  if (id === MY_ID) return partyKey();
  var o = others[id];
  return o ? o.pk : null;
}
function lootHealers(m) {
  var top = lootTop(m),
    pk = lootPk(top),
    z = m.z,
    now = performance.now(),
    out = [],
    inz = function (x, y) {
      return z && x > z.x && x < z.x + z.w && y > z.y && y < z.y + z.h;
    };
  if (!pk || !z) return out;
  if (
    top !== MY_ID &&
    P.job === "hea" &&
    !P.dead &&
    PARTY.members.length > 1 &&
    partyKey() === pk &&
    inz(P.x, P.y)
  )
    out.push(MY_ID);
  Object.keys(others).forEach(function (id) {
    var o = others[id];
    if (id === top || o.job !== "hea" || o.dead || o.pk !== pk || now - (o.last || 0) > 4000) return;
    if (inz(netPX(o), netPY(o))) out.push(id);
  });
  return out;
}
/* 힐러 패시브: 경험치 2배 (유저 요청). gainXp와 경험치 표시에서 씀 */
function xpMul() {
  /* 수호기사 1.3배(2026.12.23 유저), 힐러 1.2배(2026.12.17 유저 "2배 → 1.5배 → 1.2배") × 경험치 버프(account.js, Supabase 표 boosts) */
  return (
    (P.job === "hea" ? 1.2 : P.job === "grd" ? 1.3 : 1) *
    (typeof acctBoostXp === "function" ? acctBoostXp() : 1)
  );
}
/* 아이템을 바닥에 떨어뜨림 */
function dropLoot(m, id, i) {
  id = HEA2MAG[id] || id;
  if (!ITEMS[id]) return;
  var boss = MT[m.type] && MT[m.type].boss,
    a = Math.random() * 6.283,
    r = (boss ? 30 : 10) + Math.random() * (boss ? 60 : 22),
    x = m.x + Math.cos(a) * r,
    y = m.y + 8 + Math.sin(a) * r * 0.6;
  /* 벽 안으로 떨어지면 몬스터 자리로 */
  if (blocked(x, y, 6)) {
    x = m.x;
    y = m.y + 8;
  }
  loot.push({
    k: Math.floor(Math.random() * 2e9) + 1,
    id: id,
    x: x,
    y: y,
    sx: m.x,
    sy: m.y,
    t: 0,
    own: MT[m.type] && MT[m.type].boss ? MY_ID : LOOT_OWN || null,
    d: i * 0.08,
  }); /* 보스는 모두 각자, 일반 몹은 누구나(먼저 줍는 사람이 임자, own null) + 같은 파티 힐러 몫은 그 힐러 것 */
}
/* 가장 가까운 주울 수 있는 아이템 */
function lootNear() {
  var best = null,
    bd = LOOT_R;
  for (var i = 0; i < loot.length; i++) {
    var l = loot[i];
    if (l.t < 0.45 + l.d || !lootMine(l)) continue;
    var d = Math.hypot(l.x - P.x, l.y - (P.y + 8));
    if (d < bd) {
      bd = d;
      best = l;
    }
  }
  return best;
}
function lootTake(l) {
  loot.splice(loot.indexOf(l), 1);
  addItem(l.id, 1);
  var it = ITEMS[l.id];
  /* 한꺼번에 여러 개 주우면 글자가 겹치지 않게 위로 쌓는다 */
  var now = performance.now();
  lootTake.n = now - (lootTake.t || 0) < 600 ? (lootTake.n || 0) + 1 : 0;
  lootTake.t = now;
  fx.push({ x: P.x, y: P.y - 40 - (lootTake.n % 6) * 14, t: 1.6, s: "+ " + it.n, c: FXC[it.r] });
  if (it.r >= 6) {
    fx.push({ x: P.x, y: P.y - 70, t: 3, s: "★ 신화 등급 획득! ★", c: FXC[6] });
    pfx("lvup", P.x, P.y + 12, { follow: 1 });
  }
  if (!l.own) LOOT_GOT[l.k] = { id: l.id, t: now };
  NET.send("pick", { k: l.k });
  if (invEl && invEl.style.display === "block") renderInv();
  return true;
}
/* 일반 몬스터 아이템 = 누구나 (유저 2026.12.19 "나온 아이템을 같이 먹을 수 있게, 빨리 먹는 사람이 임자. 보스처럼 각각 나오는 게 아님").
   줍는 즉시 내 가방에 넣고 pick을 보냄. 거의 같은 순간에 둘이 주웠으면(서로 pick이 엇갈림) id가 작은 사람이 임자 → 큰 쪽은 가방에서 다시 뺌 (양쪽 화면 답이 같음) */
var LOOT_GOT = {};
function lootMine(l) {
  return !l.own || l.own === MY_ID;
}
function lootPickRecv(f, k) {
  var got = LOOT_GOT[k];
  if (!got) return;
  delete LOOT_GOT[k];
  if (performance.now() - got.t > 5000 || !(f < MY_ID)) return; /* 내가 먼저(id 작음) → 내 것 */
  if ((P.inv[got.id] | 0) <= 0) return;
  P.inv[got.id]--;
  if (P.enb && P.enb[got.id] && P.enb[got.id].length > P.inv[got.id]) P.enb[got.id].length = P.inv[got.id];
  if (P.lkb && P.lkb[got.id] && P.lkb[got.id].length > P.inv[got.id]) P.lkb[got.id].length = P.inv[got.id];
  if (!P.inv[got.id]) delete P.inv[got.id];
  var it = ITEMS[got.id],
    o = others[f] || NET.players[f];
  fx.push({
    x: P.x,
    y: P.y - 56,
    t: 1.8,
    s: ((o && (o.name || o.n)) || "다른 사람") + "님이 먼저 주웠어요: " + (it ? it.n : ""),
    c: "#ff9a8a",
  });
  if (invEl && invEl.style.display === "block") renderInv();
}
var LOOT_AUTO = 40; // 저절로 줍는 거리. 완전히 닿지 않아도 됨 (유저 2026.12.24, 예전 26)
function lootTick(dt) {
  for (var i = loot.length - 1; i >= 0; i--) {
    var l = loot[i];
    l.t += dt;
    if (l.t > LOOT_LIFE) loot.splice(i, 1);
    else if (!P.dead && lootMine(l) && l.t > 0.75 + l.d && Math.hypot(l.x - P.x, l.y - (P.y + 8)) < LOOT_AUTO)
      lootTake(l);
  }
}
/* 바닥 아이템 테두리: 그림 모양을 따라 도트 1칸 등급 색 + 바깥 1칸 옅은 어둠 (유저 2026.12.23 "동그라미는 짜침, 아이템 테두리만 도트로 은은하게").
   그림마다 한 번만 만들어 둠. 픽셀을 읽지 않고(다른 주소 그림도 되게) 겹쳐 찍기로만 만든다 */
var LOOT_SZ = 24,
  LOOT_ED = 3,
  lootEdMem = {};
/* 신화: 무지개로 도는 색. 처음 빛 기둥 값(한 바퀴 4초) 그대로, 스물네 가지로 끊어서 테두리 그림을 다시 쓸 수 있게 */
function rbCol(o) {
  return "hsl(" + (Math.floor(performance.now() / 167 + (o || 0)) % 24) * 15 + ",90%,65%)";
}
function lootEdge(im, c) {
  var k = im.src + c;
  if (lootEdMem[k]) return lootEdMem[k];
  var s = LOOT_SZ / Math.max(im.width, im.height),
    w = Math.max(1, Math.round(im.width * s)),
    h = Math.max(1, Math.round(im.height * s)),
    mk = function () {
      var e = document.createElement("canvas");
      e.width = w + LOOT_ED * 2;
      e.height = h + LOOT_ED * 2;
      return e;
    },
    m = mk(),
    q = m.getContext("2d"),
    i;
  q.drawImage(im, LOOT_ED, LOOT_ED, w, h);
  /* 옅은 빛 번짐은 지우고(투명도를 여러 번 곱함) 진한 곳만 남겨 또렷하게 */
  q.globalCompositeOperation = "destination-in";
  for (i = 0; i < 3; i++) q.drawImage(im, LOOT_ED, LOOT_ED, w, h);
  q.globalCompositeOperation = "source-over";
  for (i = 0; i < 4; i++) q.drawImage(m, 0, 0);
  function fat(src, col) {
    var e = mk(),
      f = e.getContext("2d");
    f.drawImage(src, 1, 0);
    f.drawImage(src, -1, 0);
    f.drawImage(src, 0, 1);
    f.drawImage(src, 0, -1);
    f.globalCompositeOperation = "source-in";
    f.fillStyle = col;
    f.fillRect(0, 0, e.width, e.height);
    return e;
  }
  var a = fat(m, c),
    d = fat(a, "#120c18"),
    o = mk(),
    g2 = o.getContext("2d");
  g2.globalAlpha = 0.45;
  g2.drawImage(d, 0, 0);
  g2.globalAlpha = 1;
  g2.drawImage(a, 0, 0);
  return (lootEdMem[k] = o);
}
/* 바닥 아이템 그리기 (drawExtras 다음) */
/* 바닥 아이템 그림: IMG에 없으면 SPR 주소로 그때 만들고, 그림 파일이 없으면(산·바다 장비 등) 등급 색 칸 */
function lootIm(it) {
  var k = it.t === "w" ? it.s : it.i;
  if (!k) return null;
  if (!IMG[k] && SPR[k]) IMG[k] = imgOn(lzIm(SPR[k]));
  return IMG[k];
}
function drawNoArt(x, y, r) {
  g.fillStyle = "#1a1410";
  g.fillRect(x - 9, y - 9, 18, 18);
  g.fillStyle = rcol(r);
  g.fillRect(x - 7, y - 7, 14, 14);
  g.fillStyle = "rgba(255,255,255,.35)";
  g.fillRect(x - 7, y - 7, 14, 3);
}
function drawLoot() {
  var t = performance.now() / 1000,
    near = lootNear();
  for (var i = 0; i < loot.length; i++) {
    var l = loot[i];
    if (Math.abs(l.x - CCX) > 560 || Math.abs(l.y - CCY) > 400) continue;
    var it = ITEMS[l.id];
    if (!it) continue;
    var im = lootIm(it);
    /* 튀어나오는 포물선 (0.45초) */
    var p = Math.min(1, Math.max(0, (l.t - l.d) / 0.45)),
      x = l.sx + (l.x - l.sx) * p,
      y = l.sy + (l.y - l.sy) * p - Math.sin(p * Math.PI) * 26,
      bob = p >= 1 ? Math.sin(t * 3 + l.k) * 2 : 0,
      mine = lootMine(l),
      fade = l.t > LOOT_LIFE - 10 ? (Math.floor(t * 6) % 2 ? 0.45 : 1) : 1,
      col = FXC[it.r] || "#fff";
    g.save();
    g.globalAlpha = (mine ? 1 : 0.45) * fade;
    g.fillStyle = "rgba(0,0,0,.25)";
    g.beginPath();
    g.ellipse(x, l.y + 6, 9, 3.5, 0, 0, 6.283);
    g.fill();
    /* 등급색 빛 기둥 */
    if (p >= 1 && it.r >= 3) {
      var my = it.r >= 6 /* 신화: 무지개로 도는 더 높은 빛 기둥 */,
        ph = my ? 70 : 40,
        gr = g.createLinearGradient(0, l.y - ph, 0, l.y + 4);
      if (my) col = rbCol(l.k);
      gr.addColorStop(0, "rgba(255,255,255,0)");
      gr.addColorStop(1, col);
      g.globalAlpha = ((my ? 0.4 : 0.25) + 0.1 * Math.sin(t * 4)) * fade;
      g.fillStyle = gr;
      g.fillRect(x - (my ? 5 : 3), l.y - ph, my ? 10 : 6, ph + 4);
      g.globalAlpha = (mine ? 1 : 0.45) * fade;
    }
    var by = y - bob - 8;
    if (im && im.complete && im.naturalWidth) {
      var s = LOOT_SZ / Math.max(im.width, im.height),
        iw = Math.max(1, Math.round(im.width * s)),
        ih = Math.max(1, Math.round(im.height * s)),
        ix = Math.round(x - iw / 2),
        iy = Math.round(by - ih / 2),
        ga = g.globalAlpha;
      g.globalAlpha = ga * (0.72 + 0.18 * Math.sin(t * 2.4 + l.k)); /* 천천히 숨 쉬듯 */
      g.drawImage(lootEdge(im, it.r >= 6 ? rbCol(l.k) : FXC[it.r] || "#fff"), ix - LOOT_ED, iy - LOOT_ED);
      g.globalAlpha = ga;
      g.drawImage(im, ix, iy, iw, ih);
    } else if (!im || im.complete) drawNoArt(x, by, it.r); /* 아직 받는 중이면 네모를 안 그림 */
    if (l === near || (it.r >= 6 && p >= 1)) {
      /* 신화는 멀리서도 이름 (전설은 요즘 사냥터에서 너무 많아 글자가 겹침) */
      lbl(it.n, x, by - LOOT_SZ / 2 - 7, 11, col); /* 줍기 키(F)는 없앰 — 위를 지나가면 저절로 */
    }
    g.restore();
  }
}
