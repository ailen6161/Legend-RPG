"use strict";
/* ===== 멀티플레이 (Supabase Realtime) =====
   채널 하나(NET_CH)에 모두 접속. 데이터베이스 표는 쓰지 않고 Presence(누가 접속했나) + Broadcast(메시지)만 쓴다.
   - 다른 플레이어: 위치·모습을 pos 메시지로 주고받아 others[id]에 두고 그린다 (netDrawOthers).
   - 일반 몬스터: 구역(MT.z)마다 "호스트" 한 명이 AI를 돌리고 mob 스냅샷을 보낸다. 나머지는 받아서 보여 준다.
     호스트 = 그 구역 근처에 있는 플레이어 중 id가 가장 작은 사람 (아무도 없으면 나).
     호스트가 아닌 사람의 공격은 hit 메시지로 호스트에게 가고, 호스트가 체력·찜·피해 기록을 계산한다.
     처치하면 호스트가 kill 메시지(피해 기록 + 떨어진 아이템)를 보내고, 각자 자기 몫 보상을 받는다.
   - 보스: 패턴이 복잡해서 각자 화면에서 따로 움직이고(자기를 쫓아옴), 체력·찜·처치만 호스트 기준으로 맞춘다.
   - 보스 졸개(skmin·gbmin, sync:1)는 보스 호스트가 소환하고 일반 몬스터처럼 맞춘다. */
var SB_URL = "https://skhkywvonaewrwyksjej.supabase.co",
  SB_KEY = "sb_publishable_UULeabNbIkMs7qHtee3PKQ_fB_BoFch", // 공개용 키 (브라우저에 넣는 용도)
  NET_CH = "legend-world-v1";
var netSb = null,
  netCh = null,
  netSeq = 0,
  netShort = MY_ID.slice(1, 6),
  netPosKey = "",
  netPosLast = 0,
  netHostT = 0,
  netHosts = {}, // 구역 키 -> 호스트 id
  netMeta = "",
  netMetaT = 0,
  NET_NEAR = 360, // 구역 근처 판정 여유
  NET_TICK = 350, // 보통 때 묶음 메시지 간격(ms). 가까이 같이 있을 때 · 서버가 바쁠 때는 netEvery()
  netTickT = 0,
  netQ = { h: {}, u: [], s: [], bh: [], f: [] }, // 다음 묶음에 넣을 공격(h)·피해(u)·화살(s)·보스 투사체(bh)·내 공격 이펙트(f)
  netJoinT = Date.now(),
  BEP = {}, // 보스 종류별 등장 번호(처치할 때마다 +1). 피해 합계는 같은 번호끼리만 더한다
  netBdT = {}; // 보스별로 마지막에 보낸 내 피해 합계
/* 테스트용 채널: 주소에 ?ch=이름 을 붙이면 실제 플레이어와 섞이지 않는 legend-test-이름 채널에 붙는다 */
(function () {
  var q = /[?&]ch=([\w-]{1,24})/.exec(location.search);
  if (q) NET_CH = "legend-test-" + q[1];
})();

/* ---------- 보스 재등장: 처치 시각을 모두가 같이 기억 ----------
   예전엔 각자 setTimeout으로 3시간을 셌다 → 새로고침하면 바로 다시 생기고, 나중에 온 사람은 보스가 살아 있어 화면마다 달랐다.
   이제 BOSS_DEATH[종류] = 처치 시각(ms)을 localStorage에 저장하고 Presence로 서로 나눠(가장 늦은 시각을 씀),
   netBossTick이 2초마다 "죽어 있어야 하는데 살아 있으면 치우고, 시간이 지났는데 없으면 생성"한다. 판 번호(BEP)도 같이 나눈다. */
var BOSS_DK = "legendrpg_bossd_v1",
  BOSS_DEATH = {},
  netBossT = 0;
try {
  BOSS_DEATH = JSON.parse(localStorage.getItem(BOSS_DK) || "{}") || {};
} catch (e) {
  BOSS_DEATH = {};
}
/* 재등장은 정시에 (유저 요청): 보스는 처치한 뒤 다음 정각, 용암 드래곤은 한국 시각 0·6·12·18시 */
function bossRespawnMs(type) {
  return type === "ldr" || type === "sdr" || BOSS_EXT[type]
    ? 21600000
    : 3600000; /* 용암 드래곤·천상의 용 6시간, 나머지 1시간 */
}
var BOSS_TZ = 9 * 3600000; /* 한국 시각(UTC+9) 기준으로 칸을 나눔 */
function bossNextAt(type, t) {
  var s = bossRespawnMs(type);
  return Math.floor((t + BOSS_TZ) / s) * s + s - BOSS_TZ;
}
function netBossDead(type) {
  var t = BOSS_DEATH[type];
  return !!t && Date.now() < bossNextAt(type, t);
}
/* 다음 등장까지 남은 ms (살아 있으면 0) */
function bossLeft(type) {
  var t = BOSS_DEATH[type];
  return t ? Math.max(0, bossNextAt(type, t) - Date.now()) : 0;
}
function bossLeftTxt(type) {
  var ms = bossLeft(type),
    s = Math.ceil(ms / 1000),
    h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    d = new Date(bossNextAt(type, BOSS_DEATH[type]) + BOSS_TZ);
  s %= 60;
  return {
    at: d.getUTCHours() + ":00",
    left: (h ? h + ":" + (m < 10 ? "0" : "") : "") + m + ":" + (s < 10 ? "0" : "") + s,
  };
}
function netBossDied(type, at) {
  if (!MT[type] || !MT[type].boss) return;
  at = +at || 0;
  var now = Date.now();
  if (at > now + 60000) at = now; /* 시계가 많이 앞선 사람 값은 지금으로 */
  if (at <= (BOSS_DEATH[type] || 0)) return;
  BOSS_DEATH[type] = at;
  try {
    localStorage.setItem(BOSS_DK, JSON.stringify(BOSS_DEATH));
  } catch (e) {}
  netMeta = ""; /* 다음 netTrack 때 바로 알림 */
}
function netBossMerge(bd, be) {
  if (bd && typeof bd === "object")
    Object.keys(bd).forEach(function (k) {
      netBossDied(k, bd[k]);
    });
  if (be && typeof be === "object")
    Object.keys(be).forEach(function (k) {
      if (!MT[k] || !MT[k].boss) return;
      var e = be[k] | 0;
      if (e > (BEP[k] || 0)) {
        BEP[k] = e;
        delete netBdT[k];
        mobs.forEach(function (m) {
          if (m.type === k && !m.dead) bossEpochReset(m);
        });
      }
    });
}
/* 개발자 모드: 재등장 시간과 상관없이 내 화면에 보스를 만든다 */
/* 예전엔 내 화면에만 생기고, 다른 사람은 처치 기록(재등장 대기) 때문에 안 생겨서 "나만 보임"(유저 제보 2026.12.19).
   → 판 번호를 올리고(새 판) 2초마다 묶음 bd에 개발자 표시(넷째 칸 = 소환한 사람 id)를 실어 보냄 → 받은 화면도 같은 판의 보스를 만들고 m.dev(재등장 시간 무시) */
function netBossForce(type) {
  bossEpochUp(type);
  netSpawn0(type);
  var m = mobs[mobs.length - 1];
  if (m && m.type === type) {
    m.nid = "B" + type;
    m.dev = MY_ID; /* 소환한 사람 → 방에 있으면 그 사람 화면이 보스를 움직임(bossHostId) */
    m.dmgBy = {};
    if (NET.online) {
      var bd = {};
      bd[type] = [BEP[type], 0, m.max, m.dev];
      NET.send("t", { bd: bd });
      netBdT[type] = { v: 0, t: performance.now() };
    }
  }
}
function netBossTick() {
  Object.keys(MT).forEach(function (k) {
    if (!MT[k].boss) return;
    var live = null;
    mobs.forEach(function (m) {
      if (m.type === k && !m.dead) live = m;
    });
    var dead = netBossDead(k);
    if (!dead && !live) spawn(k);
    else if (dead && live) {
      /* 다른 사람이 이미 싸우는 중(시계 차이)이면 그대로 둔다 */
      if (live.dev) return;
      var b = live.dmgBy || {};
      for (var id in b) if (id !== MY_ID && b[id] > 0) return;
      if (live.lateMine && !(b[MY_ID] > 0)) b[MY_ID] = live.lateMine; /* 판이 바뀌며 지워진 내 피해 */
      if (!bossLateWin(live)) netBossGone(live);
    }
  });
  mobs = mobs.filter(function (m) {
    return !(m.dead && MT[m.type].boss);
  });
}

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
  bd[m.type] = [BEP[m.type] || 0, Math.round(m.dmgBy[MY_ID]), m.max];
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
/* 다른 화면에서 이미 쓰러진 보스(내 화면엔 아직 체력이 남음)를 내가 때리고 있었으면, 조용히 없애지 말고 처치로 처리 → 보상·아이템.
   예전엔 판 번호가 올라가면 피해 기록을 지운 뒤 사라지게 해서 "보스가 갑자기 사라지고 나만 보상이 없음"(유저 제보 2026.12.18).
   판 번호·처치 시각은 이미 받은 것이라 다시 올리거나 보내지 않는다(m.late). */
function bossLateWin(m) {
  if (!m || m.dead || m.dev || !m.dmgBy || !(m.dmgBy[MY_ID] > 0)) return false;
  m.late = 1;
  if (!netBossDead(m.type)) netBossDied(m.type, Date.now());
  fx.push({ x: m.x, y: m.y - 90, t: 2.4, s: "다른 사람이 마무리했어요", c: "#ffe08a" });
  mobDie(m);
  return true;
}
/* 판 번호가 올라감: 이번 시간에 처치 기록이 있으면(다른 화면에서 쓰러짐) 처치로 처리(true), 아니면 피해 기록을 지우되 내 피해는 남겨 둠 */
function bossEpochReset(m) {
  if (netBossDead(m.type) && bossLateWin(m)) return true;
  if (m.dmgBy && m.dmgBy[MY_ID] > 0) m.lateMine = m.dmgBy[MY_ID];
  m.dmgBy = {};
  bossRecalc(m);
  return false;
}
function netBossDmg(f, type, ep, tot, mx, dv) {
  if (!MT[type] || !MT[type].boss) return;
  var cur = BEP[type] || 0;
  if (ep < cur) return; /* 이미 끝난 판의 기록 */
  var m = null;
  for (var i = 0; i < mobs.length; i++) if (mobs[i].type === type && !mobs[i].dead) m = mobs[i];
  if (ep > cur) {
    /* 다른 사람들은 다음 판을 싸우는 중: 맞춰서 새로 시작 */
    BEP[type] = ep;
    delete netBdT[type];
    if (m && bossEpochReset(m)) m = null;
    if (!m) {
      netSpawn0(type);
      m = mobs[mobs.length - 1];
      if (!m || m.type !== type) return;
      m.nid = "B" + type;
    }
  } else if (dv && !m) {
    /* 개발자가 소환한 보스: 나는 처치 기록 때문에 없음 → 만들어서 같이 봄 */
    netSpawn0(type);
    m = mobs[mobs.length - 1];
    if (!m || m.type !== type) return;
    m.nid = "B" + type;
    m.dmgBy = {};
  }
  if (!m) return;
  if (dv) m.dev = typeof dv === "string" ? dv.slice(0, 40) : m.dev || 1;
  if (!m.dmgBy) m.dmgBy = {};
  mx = +mx || 0;
  if (mx > 1000 && mx < m.max) {
    /* 버전이 달라 최대 체력이 다르면 작은 쪽에 맞춤 → 모두 같은 때 쓰러짐 */
    m.max = mx;
    bossRecalc(m);
  }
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

/* ---------- 지역 채널 (유저 2026.12.23: 실시간 메시지 월 200만 한도를 9일 만에 1,279만으로 넘김) ----------
   메시지는 "보낸 1 + 받은 사람 수"로 세는데, 예전엔 위치·몬스터·공격이 다른 사냥터 사람에게도 전부 갔다.
   → 지금 있는 사냥터(netAreaKey)마다 채널 NET_CH + "-z-" + 키. 내 지역은 presence의 z로 알리고(들어간 뒤에만),
   같은 지역 사람이 있을 때만 그 채널로 보낸다. 혼자면 하나도 안 보냄. 전체 채널에는 채팅·파티·결투 신청·접속자만.
   z가 없는 사람 = 예전 판: 가까이 있으면 전체 채널로 보내 준다. */
var NZ = { key: "", ch: null, on: false };
function netAreaKey(x, y) {
  /* 결투 대기실 + 결투장 = 한 방: 나누면 결투장으로 옮겨지는 순간 상대가 목록에서 빠져 "나감"으로 취소됨 (구경도 대기실에서) */
  if (dwIn(x, y) || arIn(x, y)) return "du";
  var best = "etc",
    bd = 1e9;
  Object.keys(SZ).forEach(function (gk) {
    var z = SZ[gk],
      dx = Math.max(z.x - x, 0, x - z.x - z.w),
      dy = Math.max(z.y - y, 0, y - z.y - z.h),
      d = Math.hypot(dx, dy);
    if (d <= 60 && d < bd) {
      bd = d;
      best = gk;
    }
  });
  return best;
}
function netAreaClose() {
  var ch = NZ.ch;
  NZ.ch = null;
  NZ.key = "";
  NZ.on = false;
  if (ch)
    try {
      netSb.removeChannel(ch);
    } catch (e) {}
}
function netArea() {
  var k = netAreaKey(P.x, P.y);
  if (k === NZ.key) return;
  if (NZ.key) netDropClaims();
  netAreaClose();
  NZ.key = k;
  var ch = (NZ.ch = netSb.channel(NET_CH + "-z-" + k, netCfg({ broadcast: { self: false } })));
  ["t", "kill", "pick", "heal", "duel"].forEach(function (ev) {
    ch.on("broadcast", { event: ev }, netRecv(ev));
  });
  ch.subscribe(function (st) {
    if (ch !== NZ.ch) return;
    NZ.on = st === "SUBSCRIBED";
    netPosKey = "";
    netTrack();
    /* 내 위치가 "이 지역에 왔음"(presence)보다 먼저 닿으면 상대 화면에서 지워져 다음 위치(5초)까지 안 보였음 → 조금 뒤 한 번 더 */
    if (NZ.on)
      [700, 1800].forEach(function (ms) {
        setTimeout(function () {
          if (ch === NZ.ch) netPosKey = "";
        }, ms);
      });
    if (st === "CLOSED")
      /* 서버가 닫음: 라이브러리가 저절로 다시 붙지 않으므로 비워 두면 틱의 netArea가 새로 엶 */
      setTimeout(
        function () {
          if (ch === NZ.ch) netAreaClose();
        },
        2000 + Math.random() * 3000,
      );
  });
  netAreaClean();
}
/* 다른 지역에 있는 사람은 화면에서 뺀다 */
function netAreaClean() {
  Object.keys(others).forEach(function (id) {
    var p = NET.players[id];
    if (p && p.z !== undefined && p.z !== NZ.key) delete others[id];
  });
}
/* 같은 지역에 있는 사람: 2 = 예전 판도 가까이 있음(전체 채널로) · 1 = 있음 · 0 = 혼자 */
function netPeers() {
  var r = 0,
    now = performance.now();
  for (var id in NET.players) {
    var p = NET.players[id],
      o = others[id];
    if (p.z === undefined) {
      if (o && now - o.last < 6000 && Math.hypot(o.x - P.x, o.y - P.y) < 1500) return 2;
    } else if (p.z === NZ.key) r = 1;
  }
  return r;
}
function netRecv(ev) {
  return function (m) {
    var p = m.payload;
    if (!p || p.f === MY_ID) return;
    try {
      NETH[ev](p.f, p.n, p.d || {});
    } catch (e) {
      console.error(e);
    }
  };
}
/* 서버로 보내기: 모든 메시지에 보낸 사람 id(f)·이름(n)을 붙인다 */
NET.send = function (ev, d) {
  if (!netCh || !NET.online) return;
  var ch = netCh,
    to = d && NET.players[d.to];
  if (ev === "t" || ev === "kill" || ev === "pick" || ev === "heal") {
    var pr = netPeers();
    if (!pr) return;
    if (pr === 1) {
      if (!NZ.on) return;
      ch = NZ.ch;
    }
  } else if (ev === "duel" && (d.op === "hit" || d.op === "sk") && NZ.on && to && to.z === NZ.key) ch = NZ.ch;
  NET.sent = (NET.sent || 0) + 1;
  ch.send({ type: "broadcast", event: ev, payload: { f: MY_ID, n: myName, d: d } }).catch(function () {});
};

/* 서버가 막힘: 402(Supabase) · 429(Cloudflare) = 무료 한도를 넘어 제한됨. 인터넷이 끊긴 것처럼 다뤄서
   이 기기 기록으로 계속하고(account.js 오프라인 저장) 로그인도 지우지 않는다. 1분 동안은 다시 묻지 않음 */
var SBX = { down: false, full: 0 };
/* 방금(1분 안) 402를 받음 → 다시 물어볼 필요 없음. 잠깐 끊긴 것(down)만으로는 건너뛰지 않는다: 서버의 더 새 기록을 못 읽으면 안 됨 */
function sbFull() {
  return SBX.full > 0 && Date.now() - SBX.full < 60000;
}
function sbFetch(u, o) {
  if (sbFull()) return Promise.reject(new TypeError("Failed to fetch (402)"));
  return fetch(u, o).then(
    function (r) {
      if (r.status === 402 || r.status === 429) {
        SBX.full = Date.now();
        SBX.down = true;
        throw new TypeError("Failed to fetch (402)");
      }
      SBX.full = 0;
      SBX.down = false;
      return r;
    },
    function (e) {
      SBX.down = true;
      throw e;
    },
  );
}
/* Supabase 연결 하나만 만든다 (여러 개면 로그인 정보가 꼬인다) */
var sbOne = null;
function sbClient() {
  if (!sbOne && CF_URL) {
    /* 한 파일 HTML은 파일 글이 그대로일 때만 (build-single.py __SBK) */
    if (!SB_KEY && !(typeof __SBK === "function" && __SBK())) return null;
    sbOne = cfClient(CF_URL);
  }
  if (!sbOne && typeof supabase !== "undefined")
    /* 한 파일 HTML은 열쇠가 잠겨 있고 파일 글이 그대로일 때만 풀림 (build-single.py __SBK) */
    sbOne = supabase.createClient(SB_URL, SB_KEY || (typeof __SBK === "function" && __SBK()) || "x", {
      global: { fetch: sbFetch },
      realtime: { params: { eventsPerSecond: 40 } },
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" },
    });
  return sbOne;
}
/* ---------- 멀티 문지기 (tools/supabase-guard.sql, 유저 2026.12.22) ----------
   서버 함수 net_gate()가 ok면 비공개 채널로 붙는다(서버가 로그인·승인·정지를 확인).
   SQL을 아직 실행 안 한 서버면(함수 없음) 예전 공개 채널로 붙고, 1분마다 다시 물어 SQL이 실행되면 저절로 옮긴다. */
var NG = { st: "", busy: false, at: 0, msg: 0 };
NET.priv = false;
function netCfg(c) {
  if (NET.priv) c.private = true;
  return { config: c };
}
function netGate() {
  var now = Date.now();
  if (NG.busy || now < NG.at) return;
  NG.busy = true;
  function done(st, wait) {
    NG.busy = false;
    NG.st = st;
    NG.at = Date.now() + wait * 1000;
    netLabel();
  }
  sbClient()
    .rpc("net_gate")
    .then(
      function (r) {
        var test = NET_CH.indexOf("legend-test-") === 0;
        if (r.error) {
          if (r.error.code !== "PGRST202") return done(NG.st, 5); /* 인터넷·서버 문제: 곧 다시 */
          done("old", 60);
          if (!netCh) netOpen(false);
          return;
        }
        if (r.data === "ok" || test) {
          done("ok", 300); /* 5분마다 다시 확인(정지되면 나감) */
          if (netCh && !NET.priv) netClose();
          if (!netCh) netOpen(true);
          return;
        }
        if (netCh) netClose();
        done(r.data, r.data === "wait" ? 20 : 60);
        if (r.data === "wait" && !NG.msg++)
          fx.push({
            x: P.x,
            y: P.y - 56,
            t: 5,
            s: "가입 승인을 기다리는 중 (혼자 플레이는 돼요)",
            c: "#ffe066",
          });
      },
      function () {
        done(NG.st, 5);
      },
    );
}
function netClose() {
  var ch = netCh;
  netAreaClose();
  netCh = null;
  NET.online = false;
  NET.players = {};
  if (typeof duelChClose === "function") duelChClose();
  try {
    netSb.removeChannel(ch);
  } catch (e) {}
}
/* 1초마다 net.js 틱에서 부름 */
function netConnect() {
  if ((!CF_URL && typeof supabase === "undefined") || !siteOK())
    return; /* 링크가 아니면 서버에도 안 붙는다 */
  try {
    netSb = sbClient(); /* 로그인(js/account.js)과 같은 연결을 쓴다 */
  } catch (e) {
    console.error(e);
    return;
  }
  netGate();
}
async function netOpen(priv) {
  NET.priv = priv;
  if (priv)
    try {
      await netSb.realtime.setAuth(); /* 비공개 채널은 로그인 열쇠를 먼저 보내야 함 */
    } catch (e) {}
  if (netCh) return;
  var ch = (netCh = netSb.channel(NET_CH, netCfg({ presence: { key: MY_ID }, broadcast: { self: false } })));
  netCh.on("presence", { event: "sync" }, netPresence);
  [
    "t",
    "pos",
    "mob",
    "hit",
    "kill",
    "pick",
    "hurt",
    "heal",
    "shot",
    "pinvite",
    "preply",
    "pupdate",
    "pleave",
    "duel",
    "chat",
    "dg",
  ].forEach(function (ev) {
    netCh.on("broadcast", { event: ev }, netRecv(ev));
  });
  netCh.subscribe(function (st) {
    if (ch !== netCh) return; /* 채널을 바꾸면서 닫은 예전 것 */
    var was = NET.online;
    NET.online = st === "SUBSCRIBED";
    if (NET.online) {
      netMeta = "";
      netTrack();
      if (!was) fx.push({ x: P.x, y: P.y - 40, t: 1.6, s: "서버에 연결됐어요", c: "#9fe3a0" });
    } else if (was)
      fx.push({ x: P.x, y: P.y - 40, t: 1.6, s: "서버 연결이 끊겼어요 (다시 연결 중)", c: "#ff9a8a" });
    if (st === "CLOSED") {
      /* 서버가 채널을 닫으면 저절로 다시 붙지 않아 새로고침할 때까지 "연결 중"이었음 (유저 2026.12.23) → 비우고 몇 초 뒤 새로 */
      netClose();
      NG.at = Date.now() + 3000 + Math.random() * 4000;
    }
    netLabel();
    ptRender();
  });
}
function netTrack() {
  var m = JSON.stringify({
    name: myName,
    lv: P.lv,
    job: P.job || "",
    at: netJoinT,
    bd: BOSS_DEATH,
    be: BEP,
    z: NZ.on ? NZ.key : "",
  });
  if (m === netMeta || !NET.online) return;
  netMeta = m;
  netCh.track(JSON.parse(m)).catch(function () {});
}
function netLabel() {
  var e = $("net");
  if (!e) return;
  var n = Object.keys(NET.players).length;
  var now = Date.now();
  if (NET.online || !NG.off) NG.off = NET.online ? 0 : now;
  e.textContent =
    myName +
    (NET.online
      ? " · 온라인 " + (n + 1) + "명"
      : NG.st === "wait"
        ? " · 가입 승인 대기"
        : NG.st === "login"
          ? " · 로그인이 풀림 (새로고침하고 다시 로그인)"
          : now - NG.off > 20000
            ? " · 멀티 안 됨 (혼자 플레이 중 · 계속 다시 시도해요)"
            : " · 연결 중…");
}
/* Presence: 접속자 목록 */
function netPresence() {
  var st = netCh.presenceState(),
    map = {};
  Object.keys(st).forEach(function (id) {
    if (id === MY_ID || !st[id][0]) return;
    var p = st[id][0];
    map[id] = {
      name: safeName(String(p.name || "???").slice(0, 12)),
      lv: p.lv | 0,
      job: p.job || "",
      at: +p.at || 0,
    };
    if (typeof p.z === "string") map[id].z = p.z.slice(0, 8);
    var was = NET.players[id];
    if (map[id].z === NZ.key && (!was || was.z !== NZ.key))
      netPosKey = ""; /* 막 온 사람에게 내 위치를 바로 */
    netBossMerge(p.bd, p.be);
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
  netAreaClean();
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
      fx.push({
        x: P.x,
        y: P.y - 40,
        t: 2.6,
        s: josa("같은 이름이 접속 중이라 '" + nn + "'", "으로", "로") + " 바꿨어요",
        c: "#ffe28a",
      });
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
  return t && (!t.nor || t.sync); /* 보스 졸개(sync:1)는 일반 몬스터처럼 맞춘다 */
}
function netInSZ(type, x, y) {
  var z = SZ[MT[type].z];
  return !z || (x > z.x - 150 && x < z.x + z.w + 150 && y > z.y - 150 && y < z.y + z.h + 150);
}
function netGroup(m) {
  return MT[m.type].z;
}
function netNear(x, y, gk) {
  var z = SZ[gk];
  return (
    z && x > z.x - NET_NEAR && x < z.x + z.w + NET_NEAR && y > z.y - NET_NEAR && y < z.y + z.h + NET_NEAR
  );
}
/* 구역 호스트는 "붙박이": 이미 몬스터를 돌리고 있는 사람이 근처에 있는 동안 계속 호스트.
   예전엔 근처에서 id가 가장 작은 사람이 바로 호스트가 돼서, 새로 들어온 사람(아직 몬스터 상태를 못 받음)이
   자기 화면의 몬스터(체력 가득·다른 위치)를 모두에게 덮어써 "누가 들어오면 피랑 위치가 초기화"됐다(유저 제보). */
var netClaim = {}, // 구역 → 내가 호스트를 맡은 시각 (performance.now)
  netHeard = {}, // 구역 → 다른 호스트가 보낸 상태 { id, t, age }
  netNearT = {}, // 구역 → { 플레이어 id: 근처에 처음 보인 시각 }
  NET_HOST_GRACE = 2000; // 막 들어온 사람은 이 시간 동안 호스트 후보에서 뺀다
/* 다른 사람(id, 호스트 맡은 지 age ms)과 나 둘 다 호스트라고 할 때 그쪽이 이기나: 오래 맡은 쪽, 비슷하면 id 작은 쪽 */
function netHostWins(gk, id, age) {
  if (!netClaim[gk]) return true;
  var mine = performance.now() - netClaim[gk];
  if (Math.abs(age - mine) <= 500) return id < MY_ID;
  return age > mine;
}
function netCalcHosts() {
  var now = performance.now(),
    nh = {};
  Object.keys(SZ).forEach(function (gk) {
    var near = netNear(P.x, P.y, gk) ? [MY_ID] : [];
    Object.keys(others).forEach(function (id) {
      var o = others[id];
      if (now - o.last < 4000 && netNear(o.x, o.y, gk)) near.push(id);
    });
    var old = netNearT[gk] || {},
      nt = {};
    near.forEach(function (id) {
      nt[id] = old[id] || now;
    });
    netNearT[gk] = nt;
    if (near.indexOf(MY_ID) < 0) delete netClaim[gk];
    var h = netHeard[gk],
      heard = h && h.id !== MY_ID && now - h.t < 2000 && near.indexOf(h.id) >= 0,
      host;
    if (heard && (!netClaim[gk] || netHostWins(gk, h.id, h.age + (now - h.t)))) {
      host = h.id;
      delete netClaim[gk];
    } else if (netClaim[gk]) host = MY_ID;
    else {
      /* 지금 맡은 사람이 없음(혼자였거나 호스트가 떠남): 근처에 오래 있던 사람 중 id가 가장 작은 사람 */
      var el = near.filter(function (id) {
        return now - nt[id] >= NET_HOST_GRACE;
      });
      if (!el.length) el = near;
      el.sort();
      host = el[0] || MY_ID;
      if (host === MY_ID && near.length) netClaim[gk] = now;
    }
    nh[gk] = host;
  });
  netHosts = nh;
}
var NET_BROOM = {
  lk: "lich",
  gb: "gbk",
  ld: "ldr",
}; /* 보스방 졸개 구역 → 보스 (졸개 호스트 = 보스 호스트) */
function netHostOf(gk) {
  if (NET.online && NET_BROOM[gk]) {
    var bm = bossOf(NET_BROOM[gk]);
    if (bm) return bossHostId(bm);
  }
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
  if (performance.now() - (m.snapT || 0) < netHold()) {
    m.tx += (m.vx || 0) * dt;
    m.ty += (m.vy || 0) * dt;
  }
  /* 받은 위치가 걷는 방향의 반대쪽이면(밀려남·앞질러 간 것 되돌림) 미끄러지듯 따라가지 않고 바로 옮긴다.
     천천히 따라가면 앞을 보고 걸으면서 뒤로 미끄러져 "문워크"처럼 보였다(유저 제보). */
  var ex = m.tx - m.x,
    ey = m.ty - m.y;
  if (ex * (m.vx || 0) + ey * (m.vy || 0) < 0 && Math.abs(ex) + Math.abs(ey) > 6) {
    m.x = m.tx;
    m.y = m.ty;
    return;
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
  if (MT[type] && MT[type].boss) {
    if (netBossDead(type)) return; /* 아직 재등장 시간 전 */
    for (var j = 0; j < mobs.length; j++) if (mobs[j].type === type && !mobs[j].dead) return; /* 이미 있음 */
  }
  var n = mobs.length;
  netSpawn0(type);
  for (var i = n; i < mobs.length; i++) {
    var m = mobs[i];
    if (!m.nid) m.nid = MT[m.type].boss ? "B" + m.type : netShort + "." + ++netSeq;
  }
};

/* ---------- 몬스터 공격의 대상 (호스트가 계산) ---------- */
/* 구역 안에서 가장 가까운 플레이어. 나(P) 또는 others의 원격 플레이어 */
/* 아무도 없으면 null */
function netTarget(m, pin, d) {
  if (!NET.online) return pin ? P : null;
  var z = m.z,
    best = pin ? P : null,
    bd = pin ? d : 1e9,
    now = performance.now();
  Object.keys(others).forEach(function (id) {
    var o = others[id];
    if (o.dead || o.safe || now - o.last > 3000 || o.hid3T > now) return; /* 암살자 은신 (job3.js) */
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
/* 원격 플레이어의 지금 위치 추정: 마지막 위치 + 이동 속도 × 지난 시간(최대 0.4초, 광장은 0.65초) */
function netLead(o) {
  return Math.min(NZ.key === "etc" ? 0.65 : 0.4, (performance.now() - (o.last || 0)) / 1000);
}
function netPX(o) {
  return o.x + (o.vx || 0) * netLead(o);
}
function netPY(o) {
  return o.y + (o.vy || 0) * netLead(o);
}
/* src: 때린 몬스터(근접) 또는 {ax,ay,rx,ry}(범위). 맞는 사람 화면에서 다시 확인한다 */
function netHurt(tg, dmg, slow, src, bn, stun) {
  if (tg === P) {
    var h0 = P.hp;
    hurt(dmg);
    if (stun && P.hp < h0 && !P.dead) applyStun(stun);
    if (slow && !P.dead) applySlow(slow);
    if (bn && P.hp < h0 && !P.dead) applyBurn(bn); /* 화상 (용암 몬스터) */
    return;
  }
  var u = { to: tg.id, dmg: dmg, sl: slow || 0 };
  if (bn) u.bn = bn;
  if (stun) u.su = stun;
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
    if (!o.dead && !o.safe && inEll(netPX(o), netPY(o) + 12, cx, cy, rx, ry))
      netHurt(o, dmg, slow, { ax: cx, ay: cy, rx: rx, ry: ry });
  });
}
/* ---------- 공격: 호스트가 아니면 호스트에게 보낸다 ---------- */
/* hitMob에서 lootCanHit 다음에 부름. true면 여기서 끝 */
function netRemoteHit(m, dmg) {
  if (netIsHost(m)) return false;
  var q = netQ.h[m.nid] || (netQ.h[m.nid] = { dmg: 0, pt: partyKey(), to: netHostOf(netGroup(m)) });
  q.dmg += dmg;
  /* 바로 보이게: 체력 미리 깎기(스냅샷이 오면 맞춰짐) */
  m.hp = Math.max(1, m.hp - dmg);
  m.flash = 0.12;
  fx.push(dmgFx(m, dmg));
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
    e: m.elite ? 1 : 0,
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
    o.name = safeName(n);
    /* 결투 상대는 결투 채널(duel.js duelPos)이 초당 10번 보내는 위치가 더 새것 → 묶음 위치로 되돌리지 않음 */
    var fresh = o.dpT && performance.now() - o.dpT < 1000;
    if (!fresh) {
      o.x = d.x;
      o.y = d.y;
      o.face = { x: d.fx || 0, y: d.fy || 0 };
      if (!o.face.x && !o.face.y) o.face.y = 1;
      o.mv = !!d.mv;
    }
    o.job = d.j || null;
    o.ev = d.ev ? 1 : 0;
    o.tt = typeof d.tt === "string" ? d.tt : "";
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
    o.du = d.du || 0;
    var spd = +d.sp || 0;
    if (!fresh) {
      o.vx = o.mv ? o.face.x * spd : 0;
      o.vy = o.mv ? o.face.y * spd : 0;
    }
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
        NETH.hit(f, n, { n: nid, dmg: d.h[nid].dmg, pt: d.h[nid].pt, to: d.h[nid].to, st: d.h[nid].st });
      });
    (d.u || []).forEach(function (u) {
      NETH.hurt(f, n, u);
    });
    (d.s || []).forEach(function (sh) {
      NETH.shot(f, n, sh);
    });
    if (d.f) netFxRecv(f, d.f);
    if (d.bs || d.bh) bossRecv(f, d);
    if (d.bd)
      Object.keys(d.bd).forEach(function (type) {
        netBossDmg(f, type, d.bd[type][0] | 0, d.bd[type][1], d.bd[type][2], d.bd[type][3]);
      });
  },
  /* 호스트가 보낸 몬스터 상태 */
  mob: function (f, n, d) {
    var gk = d.g,
      age = +d.a || 0;
    /* 다른 지역 몬스터가 뜨던 문제(유저 제보): 예전 버전 html(사냥터 자리·몬스터가 다름)이 호스트면 엉뚱한 좌표를 보냄
       → 활동 범위(SZ) 밖이거나 모르는 몬스터가 섞인 묶음은 통째로 무시(그 사람을 호스트로 인정 안 함) */
    var bad = (d.l || []).some(function (e) {
      return !MT[e[1]] || (!MT[e[1]].boss && (MT[e[1]].z !== gk || !netInSZ(e[1], e[2], e[3])));
    });
    if (bad) return;
    netHeard[gk] = { id: f, t: performance.now(), age: age };
    if (netLastTick && performance.now() - netLastTick > 1000)
      netDropClaims(); /* 내 게임이 멈춰 있는 중(숨긴 탭) */
    /* 둘 다 호스트라고 하면 오래 맡은 쪽 상태만 받는다 (새로 온 사람의 몬스터로 덮어쓰지 않게) */
    if (NET_BROOM[gk] ? netHostOf(gk) === MY_ID : netClaim[gk] && !netHostWins(gk, f, age)) return;
    if (!NET_BROOM[gk]) {
      delete netClaim[gk];
      netHosts[gk] = f;
    }
    var seen = {};
    (d.l || []).forEach(function (e) {
      var nid = e[0],
        type = e[1];
      seen[nid] = 1;
      if (MT[type].boss) return; /* 보스는 피해 합계로 맞춘다 */
      var m = netById(nid);
      if (!m) {
        var k = mobs.length;
        netSpawn0(type);
        m = mobs[k];
        if (!m) return;
        m.nid = nid;
        m.x = e[2];
        m.y = e[3];
      }
      m.hp = Math.min(m.max, e[4]);
      m.snapT = performance.now();
      m.own = e[5] || null;
      m.ownT = 0;
      m.tx = e[2];
      m.ty = e[3];
      m.vx = e[6];
      m.vy = e[7];
      m.atk = e[8];
      m.wind = e[9];
      lvApply(m, e); /* 용암 몬스터 특기 상태 */
      if (Math.abs(m.x - m.tx) + Math.abs(m.y - m.ty) > 200) {
        m.x = m.tx;
        m.y = m.ty;
      }
    });
    /* 호스트에 없는 몬스터는 지운다 (이미 죽었거나 다른 데서 다시 생김) */
    mobs = mobs.filter(function (m) {
      return !netSynced(m) || MT[m.type].boss || netGroup(m) !== gk || seen[m.nid];
    });
  },
  /* 원격 플레이어의 공격 (내가 호스트일 때) */
  hit: function (f, n, d) {
    var m = netById(d.n);
    /* 보스는 각자 화면에서 따로 움직이니(잠복 등) 호스트 쪽 숨음 상태로는 막지 않는다 */
    /* 보낸 사람이 호스트라고 본 사람(to)이 처리한다 → 호스트가 바뀌는 순간에도 공격이 버려지지 않는다 */
    if (!m || m.dead || MT[m.type].boss || m.hide || (d.to ? d.to !== MY_ID : !netIsHost(m))) return;
    /* 예전엔 99,999에서 잘려서, 호스트가 아닌 사람의 큰 공격이 뒤쪽 사냥터에서 덜 들어갔음 (몬스터 체력 27만) */
    var dmg = Math.max(0, Math.min(m.max, d.dmg | 0));
    m.hp -= dmg;
    lootOnHit(m, dmg, f, d.pt);
    m.prov = mobPassive(m.type)
      ? LV_PROV
      : 8; /* 용암 몬스터는 15초 · 멀리서 때린 사람도 쫓아감 (core.js mobProvTg) */
    m.provId = f;
    m.flash = 0.12;
    fx.push({ x: m.x, y: m.y - 14, t: 0.7, s: "-" + dmg, c: "#cfe8ff" });
    if (d.st) mobStApply(m, d.st); /* 동결·실명·둔화 (job2.js) */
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
      m = { type: d.t, nid: d.n, x: d.x, y: d.y, xp: t.xp, g: t.g, max: mobHpOf(d.t), ghost: 1 };
      if (d.e && typeof eliteSet === "function") eliteSet(m, true);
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
    lootPickRecv(f, d.k); /* 같은 아이템을 나도 막 주웠으면 누가 임자인지 (party-loot.js) */
  },
  hurt: function (f, n, d) {
    if (d.to !== MY_ID || P.safe || P.dead) return;
    /* 내 화면 기준으로 다시 확인: 몬스터가 멀리 있거나 범위 밖이면 빗나감 */
    if (d.n) {
      var hm = netById(d.n);
      if (hm && Math.hypot(P.x - hm.x, P.y - hm.y) > hm.r + P.r + 30) return;
      if (hm && typeof dfApart === "function" && dfApart(hm.x, hm.y, P.x, P.y))
        return; /* 산 고원 높이가 다름 */
    }
    if (d.ax !== undefined && !inEll(P.x, P.y + 12, d.ax, d.ay, d.rx * 1.1 + 6, d.ry * 1.1 + 4)) return;
    var h0 = P.hp;
    hurt(Math.max(0, Math.min(999999, +d.dmg || 0)));
    if (d.sl && !P.dead) applySlow(d.sl);
    if (d.bn && P.hp < h0 && !P.dead) applyBurn(d.bn);
    if (d.su && P.hp < h0 && !P.dead) applyStun(Math.min(3, +d.su || 0));
  },
  heal: function (f, n, d) {
    if (d.to !== MY_ID || P.dead || duelOn()) return; /* 결투 중에는 회복 안 받음 (1 대 1) */
    var h = Math.round(P.max * Math.min(1, +d.p || 0));
    P.hp = Math.min(P.max, P.hp + h);
    fx.push({ x: P.x, y: P.y - 30, t: 1, s: "+" + h + " (" + n + ")", c: "#7fe08a" });
    pfx("heal", P.x, P.y + 12, { follow: 1 });
  },
  shot: function (f, n, d) {
    var sh = {
      x: d.x,
      y: d.y,
      vx: d.vx,
      vy: d.vy,
      t: 1.5,
      dmg: Math.max(0, Math.min(99999, d.dmg | 0)) /* 9,999면 Lv.1300 넘는 몬스터 투사체가 잘림 */,
      v: 1,
    };
    /* 용암 몬스터 투사체: 그림(lv_ 그림만) · 화상 · 맞는 반경 */
    if (typeof d.k === "string" && /^lv_[a-z]{2}_[a-z]+$/.test(d.k)) {
      sh.k = d.k;
      sh.bn = Math.max(0, Math.min(0.05, +d.bn || 0));
      sh.hr = Math.max(3, Math.min(20, +d.hr || 3));
      if (typeof d.bk === "string" && /^lv_[a-z]{2}_[a-z]+$/.test(d.bk)) sh.bk = d.bk;
    }
    shots.push(sh);
  },
  pinvite: function (f, n, d) {
    if (d.to === MY_ID && !safeBlocked(f)) netInvite(f, safeName(n), d.party);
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
    if (!o.dead && now - o.last < 4000 && o.x > z.x && o.x < z.x + z.w && o.y > z.y && o.y < z.y + z.h)
      return true;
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
  if (m.type === "sdr") sdDie(m);
  if (BOSS_EXT[m.type]) BOSS_EXT[m.type].die(m);
  /* 재등장은 netBossTick이 처치 시각을 보고 한다 */
}

/* ---------- 매 프레임 (update에서 부름) ---------- */
/* 몬스터 호스트였던 사람이 다른 창을 보다(탭 숨김 → 게임이 멈춤) 돌아오면, 멈춰 있던 예전 몬스터 상태(제자리·체력 가득)를
   "더 오래 맡았다"며 모두에게 덮어써서 몬스터가 갑자기 다른 자리로 가고 풀피가 됐다(유저 제보 2026.12.17).
   → 숨겨지거나 프레임이 1초 넘게 멈추면 맡던 구역을 모두 내려놓는다. 그동안 다른 사람이 맡은 상태를 받아 따라감 */
var netLastTick = 0;
/* 다음 묶음까지 몇 ms (유저 2026.12.28 "사양이 높아도 렉이 좀 걸리는 듯": 0.35초마다 소식이 와서 컴퓨터가 빨라도 늦게 느껴짐).
   광장 · 입구 방은 싸움이 없어 천천히, 화면 안에 다른 사람이 있으면 NET_FAST로 자주.
   NET.q = 서버가 알려 주는 오늘 통신량 단계 (cf.js, server count): 0 넉넉함 · 1 절반 가까이 씀 → 자주 안 보냄 · 2 거의 다 씀 → 아낌 */
var NET_FAST = 170;
function netEvery(now) {
  if (NZ.key === "etc" || NET.q === 2) return 600;
  if (NET.q === 0)
    for (var id in others) {
      var o = others[id];
      if (now - o.last < 4000 && Math.abs(o.x - P.x) < 800 && Math.abs(o.y - P.y) < 500) return NET_FAST;
    }
  return NET_TICK;
}
/* 다음 소식이 올 때까지 받은 속도로 앞질러 가는 시간 */
function netHold() {
  return NET.q === 2 ? 650 : NET_TICK + 50;
}
function netDropClaims() {
  netClaim = {};
  Object.keys(netNearT).forEach(function (gk) {
    if (netNearT[gk][MY_ID]) netNearT[gk][MY_ID] = performance.now(); /* 막 들어온 사람처럼 */
  });
}
document.addEventListener("visibilitychange", function () {
  if (document.hidden) netDropClaims();
});
function netTick(dt) {
  if (started && myName) netConnect();
  var now = performance.now();
  if (netLastTick && now - netLastTick > 1000) netDropClaims();
  netLastTick = now;
  if (now - netBossT > 2000) {
    netBossT = now;
    netBossTick();
    if (!NET.online) netLabel();
  }
  if (!NET.online) return;
  if (now - netHostT > 250) {
    netHostT = now;
    netArea();
    netCalcHosts();
  }
  if (now - netMetaT > 3000) {
    netMetaT = now;
    netTrack();
  }
  netFxStep(now);
  /* 원격 플레이어 공격 동작 시간 줄이기 */
  Object.keys(others).forEach(function (id) {
    var o = others[id];
    if (o.swing > 0) o.swing -= dt;
    if (o.aim > 0) o.aim -= dt;
  });
  /* 보낼 것을 모아 netEvery()마다 한 번에 보낸다: 위치 + 내가 호스트인 구역 몬스터 + 공격·피해·화살 */
  if (now - netTickT < netEvery(now)) return;
  netTickT = now;
  if (!netPeers()) {
    netQ = { h: {}, u: [], s: [], bh: [], f: [] };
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
      du: duelTag() /* 결투 상대 id (duel.js) */,
      nm: necNet() /* 네크로맨서 소환수 (necro.js) */,
      gd: grdNet() /* 수호기사 막기 · 도발 · 성역 (guardian.js) */,
      pt: petNet() /* 펫 (pets.js) */,
      ev: P.ev ? 1 : 0 /* 직업 진화 (evolve.js) */,
      tt: P.dex.t /* 단 칭호 (dex.js) */,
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
      a: netClaim[gk] ? Math.round(now - netClaim[gk]) : 0,
      l: (groups[gk] || []).map(function (m) {
        var r = [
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
        if (LVM[m.type]) lvSnap(m, r);
        return r;
      }),
      el: (groups[gk] || [])
        .filter(function (m) {
          return m.elite;
        })
        .map(function (m) {
          return m.nid;
        }) /* 엘리트 몬스터 (elite.js) */,
      nb: spNet(groups[gk]) /* 곧 나올 몬스터: 빨간 동그라미 (spawn.js) */,
    });
  });
  mobs.forEach(function (m) {
    if (!MT[m.type].boss || m.dead) return;
    /* 개발자가 소환한 보스는 피해를 안 줬어도 2초마다 알림 → 나중에 온 사람 화면에도 생김.
       개발자가 나간 뒤에도 그 보스를 본 사람이 이어서 알림(늦게 온 사람만 안 보이던 틈) */
    var dv = !!m.dev;
    if (!dv && (!m.dmgBy || !(m.dmgBy[MY_ID] > 0))) return;
    var tot = Math.round((m.dmgBy && m.dmgBy[MY_ID]) || 0),
      lb = netBdT[m.type];
    if (lb && lb.v === tot && now - lb.t < 2000) return;
    netBdT[m.type] = { v: tot, t: now };
    (b.bd = b.bd || {})[m.type] = [BEP[m.type] || 0, tot, m.max].concat(dv ? [m.dev] : []);
  });
  bossPack(b);
  if (Object.keys(netQ.h).length) b.h = netQ.h;
  if (netQ.u.length) b.u = netQ.u;
  if (netQ.s.length) b.s = netQ.s;
  if (netQ.f.length) {
    var f0 = netQ.f[0][0];
    b.f = netQ.f.map(function (e) {
      return [Math.round(e[0] - f0)].concat(e.slice(1));
    });
  }
  netQ = { h: {}, u: [], s: [], bh: [], f: [] };
  if (Object.keys(b).length) {
    NET.count = (NET.count || 0) + 1;
    NET.send("t", b);
  }
}

/* ---------- 다른 사람 공격 이펙트 (유저 요청 "남들 공격 이펙트 보이게") ----------
   내가 공격·스킬을 쓰면 [종류, x, y, 각도, 덧값]을 묶음 t의 f에 싣는다(메시지 수는 그대로).
   받는 쪽은 묶음 안 시간 차(첫 칸)를 지켜 그림만 재생: 피해 판정은 원래대로 공격한 사람 화면에서.
   종류: w 검사 베기 · s 암살자 베기 · h 힐러 원형 · ar 화살 · mo 마법 구슬 · W 회전 베기 · A 부채 화살 · D 사방 단검 · M 화염 폭발(x,y=폭발 자리) · H 힐러 스킬 */
var NET_FXQ = [];
function netFx(e) {
  if (!NET.online || netQ.f.length >= 24) return;
  netQ.f.push([
    performance.now(),
    e[0],
    Math.round(e[1]),
    Math.round(e[2]),
    Math.round((e[3] || 0) * 100),
    e[4] || 0,
  ]);
}
function netFxRecv(f, list) {
  if (!Array.isArray(list)) return;
  var now = performance.now();
  list.slice(0, 24).forEach(function (e) {
    if (!Array.isArray(e) || typeof e[1] !== "string") return;
    NET_FXQ.push({ t: now + Math.max(0, Math.min(400, +e[0] || 0)), f: f, e: e });
  });
}
function netFxStep(now) {
  if (!NET_FXQ.length) return;
  var keep = [];
  NET_FXQ.forEach(function (q) {
    if (q.t > now) keep.push(q);
    else netFxPlay(q.f, q.e);
  });
  NET_FXQ = keep;
}
function netFxPlay(f, e) {
  var k = e[1],
    x = +e[2] || 0,
    y = +e[3] || 0,
    a = (+e[4] || 0) / 100,
    ex = e[5] | 0,
    o = others[f],
    ca = Math.cos(a),
    sa = Math.sin(a),
    i;
  if (Math.abs(x - CCX) > 700 || Math.abs(y - CCY) > 520) return; /* 화면에서 먼 것은 건너뜀 */
  if (o) {
    if (k === "w" || k === "s" || k === "h") o.swing = 0.25;
    if (k === "ar" || k === "mo" || k === "M") {
      o.aim = k === "M" ? 0.4 : 0.2;
      o.aa = a;
    }
  }
  if (k === "G") {
    if (o && ex === 2) o.swing = 0.25;
    grdFxPlay(ex, x, y, a); /* 수호기사 (guardian.js) */
    if (ex === 0) grdVuln(x, y);
    return;
  }
  if (k === "K") {
    j3Cast(J3_JOBS[ex] || "", x, y, a, true, o); /* 3차 궁극기 그림 (job3.js) */
    return;
  }
  if (k === "J") {
    j2Cast(J3_JOBS[ex] || "", x, y, a, true); /* 2차 스킬 그림만 (job2.js) */
    return;
  }
  if (k === "w")
    pfx("slash", x, y - 8, { a: a, fy: ex & 1, oy: 40, sc: ex & 2 ? NEC_SLASH : SLASH_SC[0], sp: 1.3 });
  else if (k === "s") pfx("dslash", x, y - 8, { a: a, fy: ex, oy: 36, sc: SLASH_SC[1], sp: 1.6 });
  else if (k === "h") {
    var R = CLS.hea.R;
    rings.push({ x: x, y: y + 10, r: R, t: 0.4, T: 0.4, c: "150,255,170" });
    rings.push({ x: x, y: y + 10, r: R * 0.55, t: 0.3, T: 0.3, c: "255,240,160" });
  } else if (k === "ar")
    parr.push({ x: x + ca * 10, y: y - 4 + sa * 10, vx: ca * 460, vy: sa * 460, t: 0.75, d: 0, rm: 1 });
  else if (k === "mo")
    parr.push({
      x: x + ca * 10,
      y: y - 8 + sa * 10,
      vx: ca * 300,
      vy: sa * 300,
      t: 1,
      d: 0,
      orb: 1,
      rm: 1,
    });
  else if (k === "M") mcast.push({ tg: null, x: x, y: y, t: 0.2, T: 0.2, R: 95, d: 0, done: false, rm: 1 });
  else if (k === "W") sfx.push({ k: "fx_spin", x: x, y: y, t: 0.45, T: 0.45, sc: 1.25, spin: 1 });
  else if (k === "A") {
    for (i = -3; i <= 3; i++) {
      var aa = a + i * 0.17;
      parr.push({ x: x, y: y - 4, vx: Math.cos(aa) * 380, vy: Math.sin(aa) * 380, t: 1.05, d: 0, rm: 1 });
    }
    sfx.push({ k: "fx_fan", x: x + ca * 40, y: y + sa * 40, t: 0.35, T: 0.35, a: a, sc: 1 });
  } else if (k === "D") {
    for (i = 0; i < ASS_KN; i++) {
      var da = a + (i / ASS_KN) * 6.283;
      parr.push({
        x: x,
        y: y - 6,
        vx: Math.cos(da) * 400,
        vy: Math.sin(da) * 400,
        t: 1.1,
        d: 0,
        dg: 1,
        rm: 1,
      });
    }
    sfx.push({ k: "fx_shadow", x: x, y: y, t: 0.35, T: 0.35, a: a, sc: 0.9 });
    rings.push({ x: x, y: y + 6, r: 60, t: 0.3, T: 0.3, c: "214,163,255" });
  } else if (k === "H") {
    sfx.push({ k: "fx_heal", x: x, y: y, t: 0.6, T: 0.6, sc: 1 });
    pfx("heal", x, y + 12, {});
    rings.push({ x: x, y: y + 10, r: HEALR, t: 0.8, T: 0.8, c: "120,255,150" });
    if (ex) rings.push({ x: x, y: y + 10, r: HEALR * 0.92, t: 0.6, T: 0.6, c: "255,70,70" });
  }
}

/* ---------- 다른 플레이어 그리기 (draw에서 부름) ---------- */
var NET_SWAP = [
  "x",
  "y",
  "mv",
  "job",
  "aim",
  "face",
  "dead",
  "hit",
  "eqW",
  "swing",
  "aa",
  "sit",
  "hid3",
  "ev",
  "tn",
];
function netDrawOthers() {
  var now = performance.now();
  Object.keys(others).forEach(function (id) {
    var o = others[id];
    if (now - (o.last || 0) > 10000) return;
    /* 결투 상대(위치가 자주 옴)는 거의 바로 따라가서 보이는 자리 = 맞는 자리 */
    var k = o.dpT && now - o.dpT < 1000 ? 0.75 : 0.3;
    o.dx += (netPX(o) - o.dx) * k;
    o.dy += (netPY(o) - o.dy) * k;
    if (Math.abs(o.dx - CCX) > 600 || Math.abs(o.dy - CCY) > 420) return;
    footSha(o.dx, o.dy + 11, 13);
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
    P.ev = o.ev;
    P.aim = o.aim;
    P.face = o.face;
    P.tn = o.tn || (o.tn = {}); /* 돌아서는 중인 각도 (turn.js) */
    P.dead = o.dead;
    P.hit = 0;
    P.eqW = o.eqW && ITEMS[o.eqW] ? o.eqW : null;
    P.swing = o.swing;
    P.aa = o.aa;
    P.sit = o.sit;
    P.hid3 = o.hid3T > now ? (o.hid3T - now) / 1000 : 0;
    myName = (inMyParty(id) ? "★ " : "") + "Lv." + (o.lv || 1) + " " + (o.name || "");
    dxOth = o.tt || "";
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
      dxOth = null;
    }
    /* 파티원은 체력 바 */
    if (inMyParty(id) && o.max) {
      hpBar(o.dx, o.dy + 16, 30, o.hp / o.max, "g");
    }
  });
}

/* =====================================================================
   보스 함께 보기: 보스방 안에 있는 사람 중 id가 가장 작은 사람("보스 호스트")만 보스 AI를 돌린다.
   - 호스트는 방 안에서 보스와 가장 가까운 플레이어(원격 포함)를 노린다. AI는 P를 보고 움직이므로
     AI를 부르는 동안만 P의 위치를 그 플레이어로 잠깐 바꿔 끼운다(BOSSCTX).
   - AI 안의 즉발 범위 공격은 bHitAll로: 진짜 내 캐릭터 + 방 안의 원격 플레이어 모두 검사.
   - AI가 새로 만든 투사체·장판(BHZ 목록)은 묶음의 bh로 보내고, 다른 사람은 그대로 받아 자기 화면에서 맞는지 판정.
   - 보스 몸 상태(위치·패턴·타이머)는 묶음의 bs로 보내고, 다른 사람은 따라 그리기만 한다(bossMirrorStep).
   ===================================================================== */
var BOSSCTX = null;
/* 투사체·장판 배열: 이름 → [보스 종류, 배열 가져오기] */
var BHZ = {
  skB: ["sking", function () { return skB; }],
  skTr: ["sking", function () { return skTr; }],
  lkS: ["lich", function () { return lkS; }],
  lkE: ["lich", function () { return lkE; }],
  lkRings: ["lich", function () { return lkRings; }],
  gbAxes: ["gbk", function () { return gbAxes; }],
  gbWaves: ["gbk", function () { return gbWaves; }],
  gw: ["boss", function () { return gw; }],
  quakes: ["boss", function () { return quakes; }],
  lzB: ["ldr", function () { return lzD ? lzD.blasts : null; }],
}; // prettier-ignore
var BS_SKIP = { hp: 1, max: 1, dmgBy: 1, nid: 1, z: 1, type: 1, name: 1, lv: 1, xp: 1, g: 1, dmg: 1, sp: 1, ad: 1, th: 1, r: 1, dead: 1, flash: 1, own: 1, ownT: 1, idleT: 1, tx: 1, ty: 1, snapT: 1, ghost: 1, dev: 1 }; // prettier-ignore

function bossInRoom(m, x, y) {
  if (m.type === "ldr") return lzInRoom(x, y);
  var z = m.z;
  return x > z.x && x < z.x + z.w && y > z.y && y < z.y + z.h;
}
/* 이 보스를 움직일 사람: 방 안 플레이어 중 id가 가장 작은 사람 (아무도 없으면 나).
   개발자가 소환한 보스는 소환한 사람이 방에 있으면 그 사람 (2026.12.21: 다른 사람이 움직이면 드래곤이 옛날 패턴으로 돌고
   개발자 창 패턴 버튼도 안 먹던 문제) */
function bossHostId(m) {
  if (!NET.online) return MY_ID;
  var best = !P.dead && bossInRoom(m, P.x, P.y) ? MY_ID : null,
    now = performance.now();
  if (best && m.dev === MY_ID) return MY_ID;
  for (var id in others) {
    var o = others[id];
    if (o.dead || now - o.last > 4000 || !bossInRoom(m, netPX(o), netPY(o))) continue;
    if (id === m.dev) return id;
    if (!best || id < best) best = id;
  }
  return best || MY_ID;
}
/* 즉발 범위 공격: test(x, y)가 참인 모든 플레이어에게 피해 (kb = [dx, dy, 횟수] 밀쳐내기) */
function bHitAll(test, dmg, slow, kb, once, bn, stun) {
  var R = BOSSCTX ? BOSSCTX.real : P;
  if (!R.dead && !R.safe && !(once && once[MY_ID]) && test(R.x, R.y)) {
    if (once) once[MY_ID] = 1;
    if (BOSSCTX) BOSSCTX.pend.push([dmg, slow || 0, kb || null, bn || 0, stun || 0]);
    else bHitMe(dmg, slow, kb, bn, stun);
  }
  if (!NET.online) return;
  var now = performance.now();
  for (var id in others) {
    var o = others[id];
    if (o.dead || o.safe || now - o.last > 3000 || (once && once[id])) continue;
    if (test(netPX(o), netPY(o))) {
      if (once) once[id] = 1;
      netHurt(o, dmg, slow || 0, null, bn || 0, stun || 0);
    }
  }
}
function bHitMe(dmg, slow, kb, bn, stun) {
  if (P.asc) return; /* 그림자 연격 중에는 안 맞음 (job2.js) */
  var h0 = P.hp;
  hurt(dmg);
  if (stun && P.hp < h0 && !P.dead) applyStun(stun); /* 기절 (용암 드래곤 비행 돌진) */
  if (bn && P.hp < h0 && !P.dead) applyBurn(bn); /* 화상 (용암 드래곤) */
  if (slow && !P.dead) applySlow(slow);
  if (kb && !P.dead) for (var k = 0; k < kb[2]; k++) move(P, kb[0], kb[1]);
}
var BOSS_AGGRO_T = 7;
/* 보스 AI 한 번: 호스트면 목표를 골라 AI 실행, 아니면 받은 상태를 따라감 */
function bossRun(m, dt, pin, d, dx, dy, ai) {
  if (bossHostId(m) !== MY_ID) {
    if (m.type === "ldr") lzMirror(dt);
    else bossMirrorStep(m, dt);
    return;
  }
  /* 노릴 사람: 방 안 플레이어 중 무작위 한 명을 BOSS_AGGRO_T(7)초 동안 (유저 요청: 가장 가까운 사람을 매번 고르니
     여럿이면 목표가 계속 바뀌어 움직임이 너무 복잡했다). 그 사람이 나가거나 죽으면 바로 다시 고름 */
  var now = performance.now(),
    cand = {};
  /* 은신한 암살자는 노리지 않음 (유저 2026.12.22 "은신해도 날 막 때림": 다른 사람 화면·드래곤은 은신을 안 봤음).
     방에 은신한 사람뿐이면 마지막으로 본 자리(m.seenX/Y)를 계속 공격 */
  var hidden = P.hid3 > 0 && !P.dead && bossInRoom(m, P.x, P.y);
  if (pin) cand[MY_ID] = P;
  if (NET.online)
    for (var id in others) {
      var o = others[id];
      if (o.dead || o.safe || now - o.last > 3000) continue;
      var ox = netPX(o),
        oy = netPY(o);
      if (!bossInRoom(m, ox, oy)) continue;
      if (o.hid3T > now) hidden = true;
      else cand[id] = { x: ox, y: oy };
    }
  var ids = Object.keys(cand);
  m.aggT = (m.aggT || 0) - dt;
  var tau = grdBossTaunt(
    cand,
    m.aggId,
  ); /* 수호기사 도발: 도발한 사람만 노림, 끝나면 바로 다시 고름 (guardian.js) */
  if (tau) {
    m.aggId = tau;
    m.aggT = 0.1;
  }
  if (!cand[m.aggId] || m.aggT <= 0) {
    var pick =
      ids.length > 1 && cand[m.aggId]
        ? ids.filter((i) => i !== m.aggId)
        : ids; /* 7초가 지나면 다른 사람으로 */
    m.aggId = pick.length ? pick[Math.floor(Math.random() * pick.length)] : null;
    m.aggT = BOSS_AGGRO_T;
  }
  var T = m.aggId ? cand[m.aggId] : null;
  if (T) m.seenP = [T.x, T.y];
  else if (hidden && m.seenP) T = { x: m.seenP[0], y: m.seenP[1] };
  var real = { x: P.x, y: P.y, dead: P.dead, safe: P.safe };
  BOSSCTX = { real: real, pend: [] };
  var swap = T && T !== P;
  if (swap) {
    P.x = T.x;
    P.y = T.y;
    P.dead = false;
    P.safe = false;
    pin = true;
    dx = T.x - m.x;
    dy = T.y - m.y;
    d = Math.hypot(dx, dy) || 1;
  }
  try {
    ai(m, dt, pin, d, dx, dy);
  } finally {
    if (swap) {
      P.x = real.x;
      P.y = real.y;
      P.dead = real.dead;
      P.safe = real.safe;
    }
    var pend = BOSSCTX.pend;
    BOSSCTX = null;
    pend.forEach(function (h) {
      if (!P.dead) bHitMe(h[0], h[1], h[2], h[3], h[4]);
    });
  }
  bossScanHz(m.type);
}
/* 호스트: AI가 새로 만든 투사체·장판을 다음 묶음에 싣는다 */
function bossScanHz(type) {
  for (var nm in BHZ) {
    if (BHZ[nm][0] !== type) continue;
    var arr = BHZ[nm][1]();
    if (!arr) continue;
    for (var i = 0; i < arr.length; i++) {
      var o = arr[i];
      if (o._s) continue;
      o._s = 1;
      /* 만든 순간의 사본을 보냄: 원본을 넣으면 묶음이 나가는 0.35초 사이에 이미 날아간 상태(d·t)로 전달돼
         골렘 수정 충격파가 다른 사람 화면에서 보스 가운데를 건너뛰고 시작했다 (유저 제보 "맨 가운데 있으면 안 맞음") */
      if (NET.online) netQ.bh.push([nm, JSON.parse(JSON.stringify(o))]);
    }
  }
}
/* 호스트가 아닌 사람: 위치는 받은 값 쪽으로 부드럽게, 패턴 타이머는 계속 흐르게 */
function bossMirrorStep(m, dt) {
  if (m._bx !== undefined) {
    /* 다음 상태가 올 때까지(0.35초)만 받은 속도로 앞질러 가고, 벽·방 밖으로는 가지 않는다
       (돌진이 끝난 뒤에도 계속 밀려 벽을 뚫었다가 되돌아가던 문제) */
    if (performance.now() - (m._bT || 0) < netHold()) {
      var nx = m._bx + (m.vx || 0) * dt,
        ny = m._by + (m.vy || 0) * dt,
        z = m.z;
      if (nx > z.x && nx < z.x + z.w && ny > z.y && ny < z.y + z.h && !mobBlocked(nx, ny, m.r)) {
        m._bx = nx;
        m._by = ny;
      }
    }
    var k = Math.min(1, dt * 10);
    m.x += (m._bx - m.x) * k;
    m.y += (m._by - m.y) * k;
  }
  if (m.tm > 0) m.tm -= dt;
}
function bossSnap(m) {
  var o = {};
  for (var k in m) {
    if (BS_SKIP[k] || k.charAt(0) === "_") continue;
    var v = m[k],
      t = typeof v;
    if (t === "number") o[k] = Math.round(v * 100) / 100;
    else if (t === "boolean" || (t === "string" && v.length < 24)) o[k] = v;
  }
  return o;
}
function bossApply(m, s) {
  for (var k in s) {
    if (BS_SKIP[k]) continue;
    if (k === "x" || k === "y") continue;
    m[k] = s[k];
  }
  var far = m._bx === undefined || Math.abs(m.x - s.x) + Math.abs(m.y - s.y) > 220;
  m._bx = s.x;
  m._by = s.y;
  m._bT = performance.now();
  if (far) {
    m.x = s.x;
    m.y = s.y;
  }
}
function bossOf(type) {
  for (var i = 0; i < mobs.length; i++) if (mobs[i].type === type && !mobs[i].dead) return mobs[i];
  return null;
}
/* 묶음에 실을 보스 상태 (내가 호스트이고 방에 다른 사람이 있을 때만) */
function bossPack(b) {
  var now = performance.now();
  mobs.forEach(function (m) {
    if (!MT[m.type].boss || m.dead || bossHostId(m) !== MY_ID) return;
    var someone = false;
    for (var id in others) {
      var o = others[id];
      if (now - o.last < 4000 && bossInRoom(m, netPX(o), netPY(o))) someone = true;
    }
    if (!someone) return;
    var s = m.type === "ldr" ? lzSnap() : bossSnap(m);
    s.x = Math.round(m.x);
    s.y = Math.round(m.y);
    (b.bs = b.bs || {})[m.type] = s;
  });
  if (netQ.bh.length) {
    b.bh = netQ.bh.map(function (e) {
      var c = {};
      for (var k in e[1]) if (k !== "_s") c[k] = e[1][k];
      return [e[0], c];
    });
  }
}
function bossRecv(f, d) {
  if (d.bs)
    Object.keys(d.bs).forEach(function (type) {
      var m = bossOf(type);
      if (!m || bossHostId(m) !== f) return;
      if (type === "ldr") lzApply(d.bs[type]);
      else bossApply(m, d.bs[type]);
    });
  (d.bh || []).forEach(function (e) {
    var hz = BHZ[e[0]];
    if (!hz) return;
    var m = bossOf(hz[0]);
    if (!m || bossHostId(m) !== f) return;
    var arr = hz[1]();
    if (!arr) return;
    var o = e[1];
    o._s = 1;
    arr.push(o);
  });
}
