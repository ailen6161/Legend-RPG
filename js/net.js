"use strict";
/* ===== 멀티플레이 (Supabase Realtime) =====
   채널 하나(NET_CH)에 모두 접속. 데이터베이스 표는 쓰지 않고 Presence(누가 접속했나) + Broadcast(메시지)만 쓴다.
   - 다른 플레이어: 위치·모습을 pos 메시지로 주고받아 others[id]에 두고 그린다 (netDrawOthers).
   - 일반 몬스터: 구역(MT.z)마다 "호스트" 한 명이 AI를 돌리고 mob 스냅샷을 보낸다. 나머지는 받아서 보여 준다.
     호스트 = 그 구역 근처에 있는 플레이어 중 id가 가장 작은 사람 (아무도 없으면 나).
     호스트가 아닌 사람의 공격은 hit 메시지로 호스트에게 가고, 호스트가 체력·찜·피해 기록을 계산한다.
     처치하면 호스트가 kill 메시지(피해 기록 + 떨어진 아이템)를 보내고, 각자 자기 몫 보상을 받는다.
   - 보스: 패턴이 복잡해서 각자 화면에서 따로 움직이고(자기를 쫓아옴), 체력·찜·처치만 호스트 기준으로 맞춘다.
   - 보스 졸개(nor:1)는 각자 따로 (동기화 안 함). */
var SB_URL = "https://skhkywvonaewrwyksjej.supabase.co",
  SB_KEY = "sb_publishable_ie7gdMDoDLnv1Bhl0nzOmA_dA0r5YiW", // 공개용 키 (브라우저에 넣는 용도)
  NET_CH = "legend-world-v1";
var netSb = null,
  netCh = null,
  netSeq = 0,
  netShort = MY_ID.slice(1, 6),
  netPosT = 0,
  netPosKey = "",
  netPosLast = 0,
  netSnapT = 0,
  netHostT = 0,
  netHosts = {}, // 구역 키 -> 호스트 id
  netMeta = "",
  netMetaT = 0,
  NET_NEAR = 360, // 구역 근처 판정 여유
  NET_TICK = 350, // 묶음 메시지 간격(ms). 무료 요금제는 초당 100메시지(받는 사람 수만큼 곱해짐)라 자주 보내면 끊긴다
  netTickT = 0,
  netQ = { h: {}, u: [], s: [] }, // 다음 묶음에 넣을 공격(h)·피해(u)·화살(s)
  netJoinT = Date.now(),
  BEP = {}, // 보스 종류별 등장 번호(처치할 때마다 +1). 피해 합계는 같은 번호끼리만 더한다
  netBdT = {}; // 보스별로 마지막에 보낸 내 피해 합계

/* ---------- 보스 체력: 각자 입힌 피해 "합계"를 나눠 갖고, 체력 = 최대 - 모두의 합계 ----------
   호스트 한 사람이 계산하면 호스트가 바뀌는 순간 공격이 버려지고, 화면마다 체력이 되돌아가는 문제가 있었다.
   합계는 몇 번 다시 받아도 같으니 메시지가 빠지거나 겹쳐도 피해가 사라지지 않는다. */
function bossRecalc(m) {
  var s = 0,
    b = m.dmgBy || {};
  for (var k in b) s += b[k];
  m.hp = Math.max(0, m.max - s);
}
function bossLocalHit(m, dmg) {
  var real = Math.max(0, Math.min(dmg, m.hp));
  if (!m.dmgBy) m.dmgBy = {};
  m.dmgBy[MY_ID] = (m.dmgBy[MY_ID] || 0) + real;
  m.idleT = 0;
  bossRecalc(m);
}
function netBossFinal(m) {
  if (!NET.online || !m.dmgBy || !(m.dmgBy[MY_ID] > 0)) return;
  var bd = {};
  bd[m.type] = [BEP[m.type] || 0, Math.round(m.dmgBy[MY_ID])];
  NET.send("t", { bd: bd });
}
function bossEpochUp(type) {
  BEP[type] = (BEP[type] || 0) + 1;
  delete netBdT[type];
}
/* 보스방에 아무도(나 포함) 10초 넘게 없으면 피해 기록을 지워 체력을 채운다 */
function bossIdleHeal(m, dt) {
  var z = m.z,
    meIn = !P.dead && P.x > z.x && P.x < z.x + z.w && P.y > z.y && P.y < z.y + z.h;
  if (meIn || netBossBusy(m)) {
    m.idleT = 0;
    return;
  }
  m.idleT = (m.idleT || 0) + dt;
  if (m.idleT > 10 && m.dmgBy && Object.keys(m.dmgBy).length) {
    m.dmgBy = {};
    bossRecalc(m);
  }
}
/* 다른 사람의 보스 피해 합계를 받음 */
function netBossDmg(f, type, ep, tot) {
  if (!MT[type] || !MT[type].boss) return;
  var cur = BEP[type] || 0;
  if (ep < cur) return; /* 이미 끝난 판의 기록 */
  var m = null;
  for (var i = 0; i < mobs.length; i++) if (mobs[i].type === type && !mobs[i].dead) m = mobs[i];
  if (ep > cur) {
    /* 다른 사람들은 다음 판을 싸우는 중: 맞춰서 새로 시작 */
    BEP[type] = ep;
    delete netBdT[type];
    if (m) m.dmgBy = {};
    else {
      netSpawn0(type);
      m = mobs[mobs.length - 1];
      if (!m || m.type !== type) return;
      m.nid = "B" + type;
    }
  }
  if (!m) return;
  if (!m.dmgBy) m.dmgBy = {};
  tot = Math.max(0, Math.min(1e7, +tot || 0));
  if (tot > (m.dmgBy[f] || 0)) {
    m.dmgBy[f] = tot;
    m.idleT = 0;
    bossRecalc(m);
  }
  if (m.hp <= 0 && !m.dead) {
    mobDie(m);
    mobs = mobs.filter(function (q) {
      return !q.dead;
    });
  }
}

/* 서버로 보내기: 모든 메시지에 보낸 사람 id(f)·이름(n)을 붙인다 */
NET.send = function (ev, d) {
  if (!netCh || !NET.online) return;
  netCh.send({ type: "broadcast", event: ev, payload: { f: MY_ID, n: myName, d: d } }).catch(function () {});
};

function netConnect() {
  if (netCh || typeof supabase === "undefined") return;
  try {
    netSb = supabase.createClient(SB_URL, SB_KEY, { realtime: { params: { eventsPerSecond: 40 } } });
  } catch (e) {
    console.error(e);
    return;
  }
  netCh = netSb.channel(NET_CH, { config: { presence: { key: MY_ID }, broadcast: { self: false } } });
  netCh.on("presence", { event: "sync" }, netPresence);
  ["t", "pos", "mob", "hit", "kill", "pick", "hurt", "heal", "shot", "pinvite", "preply", "pupdate", "pleave"].forEach(
    function (ev) {
      netCh.on("broadcast", { event: ev }, function (m) {
        var p = m.payload;
        if (!p || p.f === MY_ID) return;
        try {
          NETH[ev](p.f, p.n, p.d || {});
        } catch (e) {
          console.error(e);
        }
      });
    },
  );
  netCh.subscribe(function (st) {
    var was = NET.online;
    NET.online = st === "SUBSCRIBED";
    if (NET.online) {
      netMeta = "";
      netTrack();
      if (!was) fx.push({ x: P.x, y: P.y - 40, t: 1.6, s: "서버에 연결됐어요", c: "#9fe3a0" });
    } else if (was) fx.push({ x: P.x, y: P.y - 40, t: 1.6, s: "서버 연결이 끊겼어요 (다시 연결 중)", c: "#ff9a8a" });
    netLabel();
    ptRender();
  });
}
function netTrack() {
  var m = JSON.stringify({ name: myName, lv: P.lv, job: P.job || "", at: netJoinT });
  if (m === netMeta || !NET.online) return;
  netMeta = m;
  netCh.track(JSON.parse(m)).catch(function () {});
}
function netLabel() {
  var e = $("net");
  if (!e) return;
  var n = Object.keys(NET.players).length;
  e.textContent = myName + (NET.online ? " · 온라인 " + (n + 1) + "명" : " · 연결 중…");
}
/* Presence: 접속자 목록 */
function netPresence() {
  var st = netCh.presenceState(),
    map = {};
  Object.keys(st).forEach(function (id) {
    if (id === MY_ID || !st[id][0]) return;
    var p = st[id][0];
    map[id] = { name: String(p.name || "???").slice(0, 12), lv: p.lv | 0, job: p.job || "", at: +p.at || 0 };
  });
  /* 나간 사람 정리 */
  Object.keys(others).forEach(function (id) {
    if (!map[id]) delete others[id];
  });
  PARTY.members.slice().forEach(function (id) {
    if (id !== MY_ID && !map[id]) netPartyDrop(id);
  });
  netDupName(map);
  netPlayers(map);
  netLabel();
}
/* 같은 이름이 이미 접속 중이면 나중에 들어온 쪽 이름 뒤에 숫자를 붙인다 */
function netDupName(map) {
  var mine = myName;
  var clash = Object.keys(map).some(function (id) {
    var o = map[id];
    return o.name === mine && (o.at < netJoinT || (o.at === netJoinT && id < MY_ID));
  });
  if (!clash) return;
  var taken = {};
  Object.keys(map).forEach(function (id) {
    taken[map[id].name] = 1;
  });
  for (var k = 2; k < 100; k++) {
    var nn = mine.slice(0, 8 - String(k).length) + k;
    if (!taken[nn] && !isDevName(nn)) {
      myName = nn;
      ls(NK, nn);
      fx.push({ x: P.x, y: P.y - 40, t: 2.6, s: "같은 이름이 접속 중이라 '" + nn + "'(으)로 바꿨어요", c: "#ffe28a" });
      netTrack();
      return;
    }
  }
}
/* 파티원이 나가거나 접속을 끊음: 모두가 같은 규칙으로 목록에서 뺀다 */
function netPartyDrop(id) {
  var i = PARTY.members.indexOf(id);
  if (i < 0) return;
  PARTY.members.splice(i, 1);
  if (PARTY.members.length <= 1) {
    ptReset();
    fx.push({ x: P.x, y: P.y - 40, t: 1.6, s: "파티가 해산됐어요", c: "#ffe28a" });
  } else {
    if (PARTY.leader === id) PARTY.leader = PARTY.members[0];
    fx.push({ x: P.x, y: P.y - 40, t: 1.6, s: ptName(id) + "님이 파티를 떠났어요", c: "#ffe28a" });
  }
  ptRender();
}

/* ---------- 몬스터 id · 구역 호스트 ---------- */
function netSynced(m) {
  var t = MT[m.type];
  return t && !t.nor;
}
function netGroup(m) {
  return MT[m.type].z;
}
function netNear(x, y, gk) {
  var z = SZ[gk];
  return z && x > z.x - NET_NEAR && x < z.x + z.w + NET_NEAR && y > z.y - NET_NEAR && y < z.y + z.h + NET_NEAR;
}
function netCalcHosts() {
  netHosts = {};
  var now = performance.now();
  Object.keys(SZ).forEach(function (gk) {
    var best = netNear(P.x, P.y, gk) ? MY_ID : null;
    Object.keys(others).forEach(function (id) {
      var o = others[id];
      if (now - o.last > 4000 || !netNear(o.x, o.y, gk)) return;
      if (!best || id < best) best = id;
    });
    netHosts[gk] = best || MY_ID;
  });
}
function netHostOf(gk) {
  return (NET.online && netHosts[gk]) || MY_ID;
}
function netIsHost(m) {
  return !NET.online || !netSynced(m) || netHostOf(netGroup(m)) === MY_ID;
}
/* 일반 몬스터인데 다른 사람이 호스트 → AI 대신 받은 위치로 따라감 */
function netMirror(m) {
  return NET.online && netSynced(m) && !MT[m.type].boss && netHostOf(netGroup(m)) !== MY_ID;
}
function netInterp(m, dt) {
  if (m.tx === undefined) return;
  if (performance.now() - (m.snapT || 0) < 600) {
    m.tx += (m.vx || 0) * dt;
    m.ty += (m.vy || 0) * dt;
  }
  var k = Math.min(1, dt * 8);
  m.x += (m.tx - m.x) * k;
  m.y += (m.ty - m.y) * k;
}
function netById(nid) {
  for (var i = 0; i < mobs.length; i++) if (mobs[i].nid === nid) return mobs[i];
  return null;
}
/* spawn 감싸기: 새 몬스터에 id를 붙인다 (보스는 종류 이름 그대로) */
var netSpawn0 = spawn;
spawn = function (type) {
  var n = mobs.length;
  netSpawn0(type);
  for (var i = n; i < mobs.length; i++) {
    var m = mobs[i];
    if (!m.nid) m.nid = MT[m.type].boss ? "B" + m.type : netShort + "." + ++netSeq;
  }
};

/* ---------- 몬스터 공격의 대상 (호스트가 계산) ---------- */
/* 구역 안에서 가장 가까운 플레이어. 나(P) 또는 others의 원격 플레이어 */
/* 누가 찜한(m.own) 몬스터는 그 파티원만 노린다. 다른 파티는 못 때리니 공격도 안 받게. 아무도 없으면 null */
function netTarget(m, pin, d) {
  var mine = !m.own || m.own === partyKey();
  if (!NET.online) return pin && mine ? P : null;
  var z = m.z,
    best = pin && mine ? P : null,
    bd = pin && mine ? d : 1e9,
    now = performance.now();
  Object.keys(others).forEach(function (id) {
    var o = others[id];
    if (o.dead || o.safe || now - o.last > 3000) return;
    if (m.own && (o.pk || o.id) !== m.own) return;
    var ox = netPX(o),
      oy = netPY(o);
    if (!(ox > z.x && ox < z.x + z.w && oy > z.y && oy < z.y + z.h)) return;
    var dd = Math.hypot(ox - m.x, oy - m.y);
    if (dd < bd) {
      bd = dd;
      best = o;
    }
  });
  return best;
}
/* 원격 플레이어의 지금 위치 추정: 마지막 위치 + 이동 속도 × 지난 시간(최대 0.4초) */
function netPX(o) {
  return o.x + (o.vx || 0) * Math.min(0.4, (performance.now() - (o.last || 0)) / 1000);
}
function netPY(o) {
  return o.y + (o.vy || 0) * Math.min(0.4, (performance.now() - (o.last || 0)) / 1000);
}
/* src: 때린 몬스터(근접) 또는 {ax,ay,rx,ry}(범위). 맞는 사람 화면에서 다시 확인한다 */
function netHurt(tg, dmg, slow, src) {
  if (tg === P) {
    hurt(dmg);
    if (slow && !P.dead) applySlow(slow);
    return;
  }
  var u = { to: tg.id, dmg: dmg, sl: slow || 0 };
  if (src && src.nid) u.n = src.nid;
  else if (src && src.ax !== undefined) {
    u.ax = Math.round(src.ax);
    u.ay = Math.round(src.ay);
    u.rx = Math.round(src.rx);
    u.ry = Math.round(src.ry);
  }
  netQ.u.push(u);
}
/* 원 안에 있는 원격 플레이어에게 피해 (골렘 충격파) */
function netAreaHurt(cx, cy, rx, ry, dmg, slow) {
  if (!NET.online) return;
  Object.keys(others).forEach(function (id) {
    var o = others[id];
    if (!o.dead && !o.safe && inEll(netPX(o), netPY(o) + 12, cx, cy, rx, ry)) netHurt(o, dmg, slow, { ax: cx, ay: cy, rx: rx, ry: ry });
  });
}
/* 화살이 원격 플레이어에게 맞았나 (호스트) */
function netShotHit(s) {
  return false; /* 화살은 맞는 사람 화면에서 판정 (shot 메시지에 피해를 실어 보냄) */
  if (!NET.online || s.v) return false;
  for (var id in others) {
    var o = others[id];
    if (!o.dead && !o.safe && Math.hypot(o.x - s.x, o.y - s.y) < 12) {
      netHurt(o, s.dmg);
      return true;
    }
  }
  return false;
}

/* ---------- 공격: 호스트가 아니면 호스트에게 보낸다 ---------- */
/* hitMob에서 lootCanHit 다음에 부름. true면 여기서 끝 */
function netRemoteHit(m, dmg) {
  if (netIsHost(m)) return false;
  var q = netQ.h[m.nid] || (netQ.h[m.nid] = { dmg: 0, pt: partyKey(), to: netHostOf(netGroup(m)) });
  q.dmg += dmg;
  /* 바로 보이게: 체력 미리 깎기(스냅샷이 오면 맞춰짐) */
  m.hp = Math.max(1, m.hp - dmg);
  if (!m.own) m.own = partyKey();
  m.flash = 0.12;
  fx.push({ x: m.x, y: m.y - 14, t: 0.7, s: "-" + dmg, c: "#fff" });
  var ha = Math.atan2(m.y - P.y, m.x - P.x),
    big = MT[m.type].boss ? 1.3 : 1;
  if (pfxCrit) pfx("crit", m.x, m.y + 12, { sc: 0.7 * big, sp: 1.2 });
  else pfx("spark", m.x - Math.cos(ha) * m.r * 0.6, m.y - 8, { a: ha, sc: 0.7 * big, sp: 1.2 });
  pfxCrit = false;
  return true;
}
/* 호스트: 처치 알림 (mobDie에서 부름). 새로 떨어진 아이템도 같이 */
function netKillSend(m, newLoot) {
  if (!NET.online || !netSynced(m)) return;
  NET.send("kill", {
    n: m.nid,
    t: m.type,
    x: Math.round(m.x),
    y: Math.round(m.y),
    own: m.own,
    by: m.dmgBy || {},
    loot: newLoot.map(function (l) {
      return { k: l.k, id: l.id, x: Math.round(l.x), y: Math.round(l.y), d: l.d, own: l.own };
    }),
  });
}

/* ---------- 받은 메시지 ---------- */
var NETH = {
  pos: function (f, n, d) {
    var o = others[f];
    if (!o) {
      o = others[f] = { id: f, x: d.x, y: d.y, dx: d.x, dy: d.y, face: { x: 0, y: 1 } };
    }
    o.name = n;
    o.x = d.x;
    o.y = d.y;
    o.face = { x: d.fx || 0, y: d.fy || 0 };
    if (!o.face.x && !o.face.y) o.face.y = 1;
    o.mv = !!d.mv;
    o.job = d.j || null;
    o.eqW = d.w || null;
    o.swing = d.sw || 0;
    o.aim = d.am || 0;
    o.aa = d.aa || 0;
    o.hp = d.hp;
    o.max = d.mx;
    o.lv = d.lv;
    o.dead = !!d.dd;
    o.safe = !!d.sf;
    o.sit = !!d.si;
    o.pk = d.pk || f;
    var spd = +d.sp || 0;
    o.vx = o.mv ? o.face.x * spd : 0;
    o.vy = o.mv ? o.face.y * spd : 0;
    o.last = performance.now();
  },
  /* 묶음 메시지: 위치 · 몬스터 상태 · 공격 · 피해 · 화살 */
  t: function (f, n, d) {
    if (d.p) NETH.pos(f, n, d.p);
    (d.m || []).forEach(function (sn) {
      NETH.mob(f, n, sn);
    });
    if (d.h)
      Object.keys(d.h).forEach(function (nid) {
        NETH.hit(f, n, { n: nid, dmg: d.h[nid].dmg, pt: d.h[nid].pt, to: d.h[nid].to });
      });
    (d.u || []).forEach(function (u) {
      NETH.hurt(f, n, u);
    });
    (d.s || []).forEach(function (sh) {
      NETH.shot(f, n, sh);
    });
    if (d.bd)
      Object.keys(d.bd).forEach(function (type) {
        netBossDmg(f, type, d.bd[type][0] | 0, d.bd[type][1]);
      });
  },
  /* 호스트가 보낸 몬스터 상태 */
  mob: function (f, n, d) {
    var gk = d.g;
    if (netHostOf(gk) === MY_ID && f > MY_ID) return; /* 내가 호스트라고 보는 동안은 무시 (id가 더 작은 쪽 우선) */
    var seen = {};
    (d.l || []).forEach(function (e) {
      var nid = e[0],
        type = e[1],
        boss = MT[type] && MT[type].boss;
      seen[nid] = 1;
      if (boss) return; /* 보스는 피해 합계로 맞춘다 */
      var m = netById(nid);
      if (!m) {
        if (boss) {
          if (e[4] <= 0) return;
          mobs = mobs.filter(function (q) {
            return !(q.type === type && q.dead);
          });
          netSpawn0(type);
          m = mobs[mobs.length - 1];
          if (!m || m.type !== type) return;
          m.nid = nid;
        } else {
          var k = mobs.length;
          netSpawn0(type);
          m = mobs[k];
          if (!m) return;
          m.nid = nid;
          m.x = e[2];
          m.y = e[3];
        }
      }
      m.hp = Math.min(m.max, e[4]);
      m.snapT = performance.now();
      m.own = e[5] || null;
      m.ownT = 0;
      if (!boss) {
        m.tx = e[2];
        m.ty = e[3];
        m.vx = e[6];
        m.vy = e[7];
        m.atk = e[8];
        m.wind = e[9];
        if (Math.abs(m.x - m.tx) + Math.abs(m.y - m.ty) > 200) {
          m.x = m.tx;
          m.y = m.ty;
        }
      }
    });
    /* 호스트에 없는 몬스터는 지운다 (이미 죽었거나 다른 데서 다시 생김) */
    mobs = mobs.filter(function (m) {
      if (!netSynced(m) || MT[m.type].boss || netGroup(m) !== gk || seen[m.nid]) return true;
      if (MT[m.type].boss && !m.dead) netBossGone(m);
      return false;
    });
  },
  /* 원격 플레이어의 공격 (내가 호스트일 때) */
  hit: function (f, n, d) {
    var m = netById(d.n);
    /* 보스는 각자 화면에서 따로 움직이니(잠복 등) 호스트 쪽 숨음 상태로는 막지 않는다 */
    /* 보낸 사람이 호스트라고 본 사람(to)이 처리한다 → 호스트가 바뀌는 순간에도 공격이 버려지지 않는다 */
    if (!m || m.dead || MT[m.type].boss || m.hide || (d.to ? d.to !== MY_ID : !netIsHost(m))) return;
    if (m.own && m.own !== d.pt) return;
    var dmg = Math.max(0, Math.min(99999, d.dmg | 0));
    m.hp -= dmg;
    lootOnHit(m, dmg, f, d.pt);
    m.flash = 0.12;
    fx.push({ x: m.x, y: m.y - 14, t: 0.7, s: "-" + dmg, c: "#cfe8ff" });
    if (m.hp <= 0) {
      mobDie(m);
      mobs = mobs.filter(function (q) {
        return !q.dead;
      });
    }
  },
  /* 호스트가 처치를 알림 → 내 몫 보상 + 아이템 */
  kill: function (f, n, d) {
    if (MT[d.t] && MT[d.t].boss) return; /* 보스는 각자 피해 합계로 처치를 판단 */
    var m = netById(d.n);
    if (m && m.dead) return;
    if (!m) {
      var t = MT[d.t];
      if (!t) return;
      m = { type: d.t, nid: d.n, x: d.x, y: d.y, xp: t.xp, g: t.g, max: t.hp, ghost: 1 };
    }
    m.dmgBy = d.by;
    m.own = d.own;
    mobDie(m, d.loot || []);
    mobs = mobs.filter(function (q) {
      return !q.dead;
    });
  },
  pick: function (f, n, d) {
    for (var i = loot.length - 1; i >= 0; i--) if (loot[i].k === d.k) loot.splice(i, 1);
  },
  hurt: function (f, n, d) {
    if (d.to !== MY_ID || P.safe || P.dead) return;
    /* 내 화면 기준으로 다시 확인: 몬스터가 멀리 있거나 범위 밖이면 빗나감 */
    if (d.n) {
      var hm = netById(d.n);
      if (hm && Math.hypot(P.x - hm.x, P.y - hm.y) > hm.r + P.r + 30) return;
    }
    if (d.ax !== undefined && !inEll(P.x, P.y + 12, d.ax, d.ay, d.rx * 1.1 + 6, d.ry * 1.1 + 4)) return;
    hurt(Math.max(0, Math.min(99999, +d.dmg || 0)));
    if (d.sl && !P.dead) applySlow(d.sl);
  },
  heal: function (f, n, d) {
    if (d.to !== MY_ID || P.dead) return;
    var h = Math.round(P.max * Math.min(1, +d.p || 0));
    P.hp = Math.min(P.max, P.hp + h);
    fx.push({ x: P.x, y: P.y - 30, t: 1, s: "+" + h + " (" + n + ")", c: "#7fe08a" });
    pfx("heal", P.x, P.y + 12, { follow: 1 });
  },
  shot: function (f, n, d) {
    shots.push({ x: d.x, y: d.y, vx: d.vx, vy: d.vy, t: 1.5, dmg: Math.max(0, Math.min(9999, d.dmg | 0)), v: 1 });
  },
  pinvite: function (f, n, d) {
    if (d.to === MY_ID) netInvite(f, n, d.party);
  },
  preply: function (f, n, d) {
    if (d.to === MY_ID) netInviteReply(f, n, !!d.ok);
  },
  pupdate: function (f, n, d) {
    if (!d || !d.members) return;
    if (d.members.indexOf(MY_ID) >= 0 || (PARTY.id === d.id && PARTY.members.length > 1)) netParty(d);
  },
  pleave: function (f, n, d) {
    if (d.party === PARTY.id) netPartyDrop(f);
  },
};
/* 보스방 안에 다른 플레이어가 있나 (있으면 보스 체력 회복을 멈춤) */
function netBossBusy(m) {
  if (!NET.online) return false;
  var z = m.z,
    now = performance.now();
  for (var id in others) {
    var o = others[id];
    if (!o.dead && now - o.last < 4000 && o.x > z.x && o.x < z.x + z.w && o.y > z.y && o.y < z.y + z.h) return true;
  }
  return false;
}
/* 호스트 쪽에서 이미 없는 보스: 조용히 사라지게 */
function netBossGone(m) {
  m.dead = true;
  if (m.type === "sking") skDie(m);
  if (m.type === "lich") lkDie(m);
  if (m.type === "gbk") gbDie(m);
  if (m.type === "ldr") ldDie(m);
  netRespawn(m.type);
}

/* ---------- 매 프레임 (update에서 부름) ---------- */
function netTick(dt) {
  if (!netCh && started && myName) netConnect();
  if (!NET.online) return;
  var now = performance.now();
  if (now - netHostT > 250) {
    netHostT = now;
    netCalcHosts();
  }
  if (now - netMetaT > 3000) {
    netMetaT = now;
    netTrack();
  }
  /* 원격 플레이어 공격 동작 시간 줄이기 */
  Object.keys(others).forEach(function (id) {
    var o = others[id];
    if (o.swing > 0) o.swing -= dt;
    if (o.aim > 0) o.aim -= dt;
  });
  /* 보낼 것을 모아 NET_TICK(0.35초)마다 한 번에 보낸다: 위치 + 내가 호스트인 구역 몬스터 + 공격·피해·화살 */
  if (now - netTickT < NET_TICK) return;
  netTickT = now;
  var any = Object.keys(NET.players).length > 0;
  if (!any) {
    netQ = { h: {}, u: [], s: [] };
    return;
  }
  var b = {},
    d = {
      x: Math.round(P.x),
      y: Math.round(P.y),
      fx: Math.round(P.face.x * 100) / 100,
      fy: Math.round(P.face.y * 100) / 100,
      mv: P.mv ? 1 : 0,
      sp: P.mv ? Math.round(150 * (P.slow > 0 ? 0.5 : 1) * spdMul()) : 0,
      j: P.job || "",
      w: P.eqW || "",
      sw: P.swing > 0 ? Math.round(P.swing * 100) / 100 : 0,
      am: P.aim > 0 ? Math.round(P.aim * 100) / 100 : 0,
      aa: Math.round((P.aa || 0) * 100) / 100,
      hp: Math.round(P.hp),
      mx: P.max,
      lv: P.lv,
      dd: P.dead ? 1 : 0,
      sf: P.safe ? 1 : 0,
      si: P.sit ? 1 : 0,
      pk: partyKey(),
    },
    key = JSON.stringify(d);
  if (key !== netPosKey || now - netPosLast > 2000) {
    netPosKey = key;
    netPosLast = now;
    b.p = d;
  }
  /* 내가 호스트인 구역 몬스터 상태 (근처에 다른 사람이 있을 때만) */
  var groups = {};
  mobs.forEach(function (m) {
    if (!netSynced(m) || m.dead || MT[m.type].boss) return;
    var gk = netGroup(m);
    if (netHostOf(gk) !== MY_ID) return;
    (groups[gk] = groups[gk] || []).push(m);
  });
  Object.keys(SZ).forEach(function (gk) {
    if (netHostOf(gk) !== MY_ID) return;
    var someone = Object.keys(others).some(function (id) {
      var o = others[id];
      return now - o.last < 4000 && netNear(o.x, o.y, gk);
    });
    if (!someone) return;
    (b.m = b.m || []).push({
      g: gk,
      l: (groups[gk] || []).map(function (m) {
        return [
          m.nid,
          m.type,
          Math.round(m.x),
          Math.round(m.y),
          Math.round(m.hp),
          m.own || 0,
          Math.round(m.vx || 0),
          Math.round(m.vy || 0),
          Math.round((m.atk || 0) * 100) / 100,
          Math.round((m.wind || 0) * 100) / 100,
        ];
      }),
    });
  });
  mobs.forEach(function (m) {
    if (!MT[m.type].boss || m.dead || !m.dmgBy || !(m.dmgBy[MY_ID] > 0)) return;
    var tot = Math.round(m.dmgBy[MY_ID]),
      lb = netBdT[m.type];
    if (lb && lb.v === tot && now - lb.t < 2000) return;
    netBdT[m.type] = { v: tot, t: now };
    (b.bd = b.bd || {})[m.type] = [BEP[m.type] || 0, tot];
  });
  if (Object.keys(netQ.h).length) b.h = netQ.h;
  if (netQ.u.length) b.u = netQ.u;
  if (netQ.s.length) b.s = netQ.s;
  netQ = { h: {}, u: [], s: [] };
  if (Object.keys(b).length) {
    NET.count = (NET.count || 0) + 1;
    NET.send("t", b);
  }
}

/* ---------- 다른 플레이어 그리기 (draw에서 부름) ---------- */
var NET_SWAP = ["x", "y", "mv", "job", "aim", "face", "dead", "hit", "eqW", "swing", "aa", "sit"];
function netDrawOthers() {
  var now = performance.now();
  Object.keys(others).forEach(function (id) {
    var o = others[id];
    if (now - (o.last || 0) > 10000) return;
    o.dx += (netPX(o) - o.dx) * 0.3;
    o.dy += (netPY(o) - o.dy) * 0.3;
    if (Math.abs(o.dx - CCX) > 600 || Math.abs(o.dy - CCY) > 420) return;
    g.fillStyle = "rgba(0,0,0,.2)";
    g.beginPath();
    g.ellipse(o.dx, o.dy + 11, 12, 5, 0, 0, 6.28);
    g.fill();
    /* 내 캐릭터 그리기 함수를 그대로 쓰려고 P 값을 잠깐 바꿔 끼운다 */
    var keep = {},
      nm = myName;
    NET_SWAP.forEach(function (k) {
      keep[k] = P[k];
    });
    P.x = o.dx;
    P.y = o.dy;
    P.mv = o.mv;
    P.job = o.job;
    P.aim = o.aim;
    P.face = o.face;
    P.dead = o.dead;
    P.hit = 0;
    P.eqW = o.eqW && ITEMS[o.eqW] ? o.eqW : null;
    P.swing = o.swing;
    P.aa = o.aa;
    P.sit = o.sit;
    myName = (inMyParty(id) ? "★ " : "") + "Lv." + (o.lv || 1) + " " + (o.name || "");
    try {
      if (o.sit) {
        g.save();
        g.beginPath();
        g.rect(P.x - 60, P.y - 90, 120, 96);
        g.clip();
      }
      drawWeapon(0);
      drawPlayer(pdir());
      drawWeapon(1);
      if (o.sit) g.restore();
    } finally {
      NET_SWAP.forEach(function (k) {
        P[k] = keep[k];
      });
      myName = nm;
    }
    /* 파티원은 체력 바 */
    if (inMyParty(id) && o.max) {
      R("#0008", o.dx - 15, o.dy + 16, 30, 4);
      R("#5fd35a", o.dx - 15, o.dy + 16, 30 * Math.max(0, Math.min(1, o.hp / o.max)), 4);
    }
  });
}
