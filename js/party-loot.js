"use strict";
/* ===== 파티 · 몬스터 소유권 · 피해 비율 보상 · 바닥 드랍(F 줍기) =====
   - 몬스터를 처음 때린 사람의 파티(혼자면 자기 자신)가 그 몬스터를 "찜"한다(m.own).
     다른 파티는 그 몬스터를 때릴 수 없고 보상도 없다. 20초(보스 60초) 동안 아무도 안 때리면 찜이 풀리고 체력이 다시 찬다.
   - 처치 보상(경험치·골드)은 찜한 파티 안에서 입힌 피해 비율(m.dmgBy)대로 나눈다.
   - 아이템은 바닥에 떨어지고 F(모바일은 줍기 버튼)로 줍는다. 찜한 파티원만 주울 수 있고 2분 뒤 사라진다.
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

var LOOT_R = 44, // 줍기 거리
  LOOT_LIFE = 120, // 바닥에 남는 시간(초)
  OWN_RESET = 20; // 찜 풀리는 시간(초)
var loot = [],
  lootSeq = 0;

/* hitMob 맨 앞에서 부름. false면 이 공격은 무시 */
function lootCanHit(m) {
  if (MT[m.type] && MT[m.type].boss) return true; /* 보스는 찜 없음: 누구나 때릴 수 있다 */
  if (m.own && m.own !== partyKey()) {
    if (!m._nmT || performance.now() - m._nmT > 900) {
      m._nmT = performance.now();
      fx.push({ x: m.x, y: m.y - 30, t: 0.9, s: "다른 플레이어의 몬스터", c: "#ff9a8a" });
    }
    return false;
  }
  return true;
}
/* hitMob에서 피해를 준 직후 부름 */
function lootOnHit(m, dmg, pid, pt) {
  pid = pid || MY_ID;
  if (!m.own) m.own = pt || partyKey();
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
  if (!sum) return 1;
  return (b[pid] || 0) / sum;
}
/* 처치 보상: 내 몫만큼 경험치·골드 */
/* 보스 1인 상한: 보스 레벨(적정 레벨)에서 SOLO_CAP_LV 레벨 오를 만큼. 골드도 같은 비율로 깎는다 */
var SOLO_CAP_LV = 7;
function bossXpCap(lv) {
  var t = 0;
  for (var i = 0; i < SOLO_CAP_LV; i++) t += 45 * (lv + i);
  return t;
}
function lootReward(m) {
  var sh = lootShare(m),
    mt = MT[m.type] || {};
  if (sh <= 0) return;
  var xp = m.xp * sh,
    gd = m.g * sh;
  if (mt.boss && xp > 0) {
    var k = Math.min(1, bossXpCap(mt.lv) / xp);
    xp *= k;
    gd *= k;
  }
  xp = Math.round(xp);
  gd = Math.round(gd);
  if (xp > 0) gainXp(xp);
  P.gold += gd;
  var pct = sh < 0.999 ? " (" + Math.round(sh * 100) + "%)" : "";
  fx.push({ x: m.x, y: m.y - 26, t: 1, s: "+" + xp + " EXP" + pct, c: "#f2c94c" });
  if (gd > 0) fx.push({ x: m.x, y: m.y - 42, t: 1, s: "+" + gd + "G", c: "#ffd84d" });
}
/* 아이템을 바닥에 떨어뜨림 */
function dropLoot(m, id, i) {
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
  loot.push({ k: Math.floor(Math.random() * 2e9) + 1, id: id, x: x, y: y, sx: m.x, sy: m.y, t: 0, own: m.own || partyKey(), d: i * 0.08 });
}
/* 가장 가까운 주울 수 있는 아이템 */
function lootNear() {
  var best = null,
    bd = LOOT_R;
  for (var i = 0; i < loot.length; i++) {
    var l = loot[i];
    if (l.t < 0.45 + l.d || l.own !== partyKey()) continue;
    var d = Math.hypot(l.x - P.x, l.y - (P.y + 8));
    if (d < bd) {
      bd = d;
      best = l;
    }
  }
  return best;
}
function lootPick() {
  if (P.dead) return false;
  var l = lootNear();
  if (!l) return false;
  loot.splice(loot.indexOf(l), 1);
  addItem(l.id, 1);
  var it = ITEMS[l.id];
  fx.push({ x: P.x, y: P.y - 40, t: 1.6, s: "+ " + it.n, c: FXC[it.r] });
  NET.send("pick", { k: l.k });
  if (invEl && invEl.style.display === "block") renderInv();
  return true;
}
function lootTick(dt) {
  for (var i = loot.length - 1; i >= 0; i--) {
    loot[i].t += dt;
    if (loot[i].t > LOOT_LIFE) loot.splice(i, 1);
  }
  /* 찜 풀기: 20초 동안 안 맞으면 찜 해제 + 체력 회복 */
  for (i = 0; i < mobs.length; i++) {
    var m = mobs[i];
    if (!m.own || m.dead || MT[m.type].boss || !netIsHost(m)) continue; /* 멀티: 찜 해제는 호스트가 */
    m.ownT = (m.ownT || 0) + dt;
    if (m.ownT > (MT[m.type].boss ? 60 : OWN_RESET)) {
      m.own = null;
      m.dmgBy = null;
      m.hp = m.max;
    }
  }
  var b = $("pkbtn"),
    on = !!lootNear();
  if (b && b._on !== on) {
    b._on = on;
    b.style.display = on ? "block" : "none";
  }
}
/* 바닥 아이템 그리기 (drawExtras 다음) */
function drawLoot() {
  var t = performance.now() / 1000,
    near = lootNear();
  for (var i = 0; i < loot.length; i++) {
    var l = loot[i];
    if (Math.abs(l.x - CCX) > 560 || Math.abs(l.y - CCY) > 400) continue;
    var it = ITEMS[l.id];
    if (!it) continue;
    var im = IMG[it.t === "w" ? it.s : it.i];
    /* 튀어나오는 포물선 (0.45초) */
    var p = Math.min(1, Math.max(0, (l.t - l.d) / 0.45)),
      x = l.sx + (l.x - l.sx) * p,
      y = l.sy + (l.y - l.sy) * p - Math.sin(p * Math.PI) * 26,
      bob = p >= 1 ? Math.sin(t * 3 + l.k) * 2 : 0,
      mine = l.own === partyKey(),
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
      var gr = g.createLinearGradient(0, l.y - 40, 0, l.y + 4);
      gr.addColorStop(0, "rgba(255,255,255,0)");
      gr.addColorStop(1, col);
      g.globalAlpha = (0.25 + 0.1 * Math.sin(t * 4)) * fade;
      g.fillStyle = gr;
      g.fillRect(x - 3, l.y - 40, 6, 44);
      g.globalAlpha = (mine ? 1 : 0.45) * fade;
    }
    if (im && im.complete && im.naturalWidth) {
      var s = 20 / Math.max(im.width, im.height);
      g.drawImage(im, Math.round(x - (im.width * s) / 2), Math.round(y - bob - im.height * s + 4), im.width * s, im.height * s);
    } else {
      g.fillStyle = col;
      g.fillRect(x - 5, y - bob - 8, 10, 10);
    }
    if (l === near) {
      g.font = "12px DungGeunMo, sans-serif";
      g.textAlign = "center";
      g.lineWidth = 3;
      g.strokeStyle = "rgba(0,0,0,.75)";
      var tx = "[F] " + it.n;
      g.strokeText(tx, x, y - 24);
      g.fillStyle = col;
      g.fillText(tx, x, y - 24);
    }
    g.restore();
  }
}
document.getElementById("pkbtn").addEventListener("click", function () {
  lootPick();
});
