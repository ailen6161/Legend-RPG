"use strict";
/* ===== 도감 · 칭호: 기록 (유저 2026.12.24 "도감 만들어줘. b키 어떰?" · "펫을 몇마리 모으면 펫 수집가 라는 칭호가 붙고 이런식으로") =====
   move.js 다음, main.js 앞에 로드. 아이템 목록은 main.js가 옛 무기를 지운 뒤 dxInit()으로 채움. 창 = js/dex-ui.js. 여기는 무엇을 모았나와 칭호 조건, 저장, 이름표.
   - P.dex = { k: {몬스터 · 보스: 처치 수}, i: {얻어 본 아이템: 1}, c: {dg 던전 · du 결투 승리 · dq 일일 퀘스트},
     g: {얻은 칭호: 1}, t: 단 칭호 }. 저장 칸 dex (i · g는 띄어쓰기로 이은 글)
   - 처음 여는 사람은 지금까지의 기록(펫 처치 수 P.pet.k · 가방 · 장착)으로 채움
   - 칭호는 보이기만 하고 능력치는 없음. 한번 얻으면 안 없어짐. 다른 사람에게는 열쇠(글자 몇 개)만 보냄(net.js tt) */
P.dex = { k: {}, i: {}, c: {}, g: {}, t: "" };

/* ---------- 도감에 넣는 것 ---------- */
var DX_BOSS = ["sking", "gbk", "lich", "boss", "ldr", "migiant", "okraken", "sdr", "ftree", "wbook"],
  DX_GEAR = [], // 무기 · 방어구 · 장신구
  DX_MAT = [], // 재료 · 룬 · 물약
  DX_MY = [], // 신화 장비
  DX_RN = Object.keys(ITEMS).filter(function (id) {
    return ITEMS[id].rn;
  });
function dxInit() {
  Object.keys(ITEMS).forEach(function (id) {
    var it = ITEMS[id];
    if (it.from === "예전 재료") return; /* 이제 안 나오는 것 */
    if (it.hid) return; /* 합성으로만 얻는 히든 무기: 도감에 없음 (fuse.js) */
    (it.t === "m" || it.t === "p" ? DX_MAT : DX_GEAR).push(id);
    if (it.r === 6 && it.t !== "m") DX_MY.push(id);
  });
}
/* 한 줄 설명 */
var DX_D = {
  slime: "풀밭 어디에나 있는 순한 슬라임. 화가 나면 온몸으로 덮쳐요.",
  bslime: "연못 물을 많이 먹어서 파랗게 변한 슬라임이에요.",
  rslime: "성질이 급해서 빨개졌다는 소문이 있어요. 덮치기가 매서워요.",
  goblin: "반짝이는 것이라면 무엇이든 주워 가는 숲의 말썽꾼.",
  gknife: "훔친 단검을 자랑처럼 들고 다녀요. 빠르게 두 번 찔러요.",
  orc: "힘으로는 숲에서 으뜸. 도끼를 들어 올리면 얼른 비켜서요.",
  skel: "오래전 이 던전을 지키던 병사. 아직도 명령을 기다려요.",
  archer: "눈은 없지만 활은 빗나가지 않아요. 가만히 서 있지 마세요.",
  sgiant: "여러 해골이 뭉쳐 커진 거인. 발소리에 바닥이 울려요.",
  golem1: "이끼가 덮일 만큼 오래 잠들었던 돌 거인이에요.",
  golem2: "룬의 힘이 넘쳐서 몸에서 빛이 새어 나와요.",
  golem3: "몸이 갈라진 자리마다 푸른 빛이 흘러요. 내려치기를 조심!",
  lslime: "용암을 먹고 자란 슬라임. 지나간 자리가 뜨거워요.",
  lhound: "무리를 지어 다니는 불꽃 늑대. 달려들기 전에 몸을 낮춰요.",
  lbeast: "바위 껍데기 속에 용암이 끓고 있어요.",
  lgolem: "식은 용암으로 된 거인. 느리지만 한 방이 무거워요.",
  lgarg: "석상인 척하다가 불을 내뿜어요.",
  lreaper: "용암 지대 가장 깊은 곳에서 큰 낫을 들고 기다려요.",
  mboar: "앞만 보고 달리는 바위 멧돼지. 옆으로 피하면 돼요.",
  mgoat: "가파른 협곡을 평지처럼 뛰어다니는 싸움꾼이에요.",
  mminer: "버려진 광산에서 아직도 보석을 캐요. 곡괭이가 아파요.",
  mspider: "눈밭에 얼음 실로 덫을 놓고 숨어 있어요.",
  myeti: "설원의 주인. 큰 눈덩이를 던지는 걸 좋아해요.",
  mgriff: "천둥이 치는 날 태어난 그리핀. 날개에서 번개가 튀어요.",
  ocrab: "등에 수정이 자란 게. 집게를 쾅 하고 닫아요.",
  ojelly: "예쁘다고 가까이 가면 찌릿! 물속을 둥둥 떠다녀요.",
  opirate: "가라앉은 배를 아직 자기 배라고 믿는 해적이에요.",
  omaid: "노래로 길을 잃게 만드는 바다 유적의 파수꾼.",
  oangler: "캄캄한 바다에서 이마의 불빛으로 먹이를 불러요.",
  otrident: "가라앉은 신전을 지키는 기사. 삼지창이 길어요.",
  scloud: "구름이 뭉쳐 생긴 정령. 기분이 나쁘면 비를 내려요.",
  sharpy: "수정 깃털을 날카롭게 갈아 날려요.",
  streant: "수정 잎이 달린 나무. 뿌리로 땅을 두드려요.",
  swind: "눈에 잘 안 보이는 바람이 모습을 얻은 것이에요.",
  sangel: "천사 석상인 줄 알았는데 눈을 떴어요.",
  swyrm: "아직 어리지만 용은 용. 수정 숨결을 내뿜어요.",
  fspore: "머리의 버섯에서 독 안개가 새어 나와요.",
  fvine: "덩굴 사이에 숨어 있다가 뒤에서 나타나요.",
  fmoth: "꽃밭을 나는 나방. 날개 가루를 맡으면 졸려요.",
  froot: "거꾸로 자란 뿌리가 모여 걷기 시작했어요.",
  wghost: "별빛 거리를 떠도는 유령. 책을 다 못 읽어 떠나지 못해요.",
  wgolem: "별의 움직임을 따라 도는 천구가 몸이 된 골렘.",
  wlibr: "금서를 읽고 변해 버린 도서관의 사서예요.",
  fstag: "뿔에 버섯 등불을 달고 다녀요. 돌진하다 나무에 박으면 한참 어지러워해요.",
  fscorp: "호박을 뱉어 먹이를 가둬요. 다치면 호박 껍질 속에 숨는데, 두드리면 깨져요.",
  wgrim: "누가 읽어 주기를 기다리다 먼저 달려드는 책. 광선을 쏠 때 뒤가 비어요.",
  wpanther: "쏟아진 잉크에서 태어났어요. 숨었을 때는 부글거리는 웅덩이를 보세요.",
  wknight: "자정이 오지 않게 시계탑을 지켜요. 다치면 시간을 되감으려 해요.",
  sking: "초원의 모든 슬라임을 다스리는 왕. 뛰어올랐다 내려찍어요.",
  gbk: "피도끼 그론. 고블린 부하를 불러 함께 싸워요.",
  lich: "죽음도 막지 못한 해골들의 왕. 파란 불을 조심하세요.",
  boss: "유적 가장 깊은 곳을 지키는 거대한 룬 골렘.",
  ldr: "불꽃의 군주. 알을 지키느라 화산을 떠나지 않아요.",
  migiant: "서리 거인들의 왕. 발을 구르면 빙하가 갈라져요.",
  okraken: "배를 통째로 끌고 들어가는 깊은 바다의 괴물.",
  sdr: "하늘 제단을 지키는 수호룡. 별빛을 모아 쏘아요.",
  ftree: "세계수가 드리운 그림자가 몸을 얻은 것이에요.",
  wbook: "읽으면 안 되는 책을 지켜요. 책장이 넘어가면 마법이 시작돼요.",
};
function dxK(t) {
  return P.dex.k[t] | 0;
}
/* 목록에서 모은 수 */
function dxHave(L) {
  var n = 0;
  L.forEach(function (id) {
    if (P.dex.i[id]) n++;
  });
  return n;
}
function dxMobN(L) {
  var n = 0;
  L.forEach(function (t) {
    if (dxK(t)) n++;
  });
  return n;
}
function dxPetN() {
  return PET_L.filter(petOk).length;
}
function dxKills(L) {
  var n = 0;
  L.forEach(function (t) {
    n += dxK(t);
  });
  return n;
}
var DX_NEW = {}; // 이번에 새로 얻은 것 (도감에서 보기 전까지 작은 점)
function dxSee(id, quiet) {
  id = HEA2MAG[id] || id;
  if (!ITEMS[id] || ITEMS[id].hid || P.dex.i[id]) return;
  P.dex.i[id] = 1;
  if (!quiet) DX_NEW[id] = 1;
}

/* ---------- 칭호 ----------
   [열쇠, 이름, 급(1 흔함 ~ 4 아주 드묾), 조건 글, 지금 값, 목표] */
function dxE10() {
  return Object.keys(P.enh).filter(function (id) {
    return P.enh[id] >= 10;
  }).length;
}
function dxC(k) {
  return function () {
    return P.dex.c[k] | 0;
  };
}
function dxB1(t, name, tier) {
  return [
    "b_" + t,
    name,
    tier,
    MT[t].name.split(" · ")[0] + " 10번 처치",
    function () {
      return dxK(t);
    },
    10,
  ];
}
function dxSec() {
  return Object.keys(P.sec || {}).length; /* 숨은 방 (secret.js) */
}
function dxLv() {
  return P.lv;
}
function dxAll() {
  return dxKills(PET_L);
}
function dxMob() {
  return dxMobN(PET_L);
}
function dxBossK() {
  return dxKills(DX_BOSS);
}
function dxGear() {
  return dxHave(DX_GEAR);
}
function dxMyth() {
  return dxHave(DX_MY);
}
function dxRune() {
  return dxHave(DX_RN);
}
var DX_T = [
  ["펫", [
    ["pet1", "펫 친구", 1, "펫 1마리 길들이기", dxPetN, 1],
    ["pet5", "펫 수집가", 2, "펫 5마리 길들이기", dxPetN, 5],
    ["pet15", "펫 조련의 달인", 3, "펫 15마리 길들이기", dxPetN, 15],
    ["pet30", "펫 박사", 3, "펫 30마리 길들이기", dxPetN, 30],
    ["petx", "모든 펫의 친구", 4, "모든 펫 길들이기", dxPetN, PET_L.length],
  ]],
  ["사냥", [
    ["mob10", "초보 탐험가", 1, "몬스터 10종 만나 이기기", dxMob, 10],
    ["mob25", "몬스터 연구가", 2, "몬스터 25종 만나 이기기", dxMob, 25],
    ["mobx", "몬스터 박사", 4, "모든 몬스터 이기기", dxMob, PET_L.length],
    ["k1", "사냥꾼", 1, "몬스터 500마리 처치", dxAll, 500],
    ["k2", "노련한 사냥꾼", 2, "몬스터 5,000마리 처치", dxAll, 5000],
    ["k3", "사냥의 달인", 3, "몬스터 30,000마리 처치", dxAll, 30000],
    ["k4", "전설의 사냥꾼", 4, "몬스터 100,000마리 처치", dxAll, 100000],
    ["slm", "슬라임의 천적", 2, "슬라임 1,000마리 처치 (초록 · 파랑 · 빨강)", function () {
      return dxKills(["slime", "bslime", "rslime"]);
    }, 1000],
  ]],
  ["보스", [
    ["bs1", "보스 도전자", 1, "보스 처음 이기기", dxBossK, 1],
    ["bs50", "보스 사냥꾼", 3, "보스 50번 처치", dxBossK, 50],
    ["bsx", "왕들의 정복자", 4, "모든 보스 한 번씩 이기기", function () {
      return dxMobN(DX_BOSS);
    }, DX_BOSS.length],
    dxB1("sking", "슬라임 왕을 이긴 자", 2),
    dxB1("gbk", "피도끼를 꺾은 자", 2),
    dxB1("lich", "망자를 재운 자", 2),
    dxB1("boss", "룬을 깨뜨린 자", 2),
    dxB1("ldr", "불꽃 용 사냥꾼", 3),
    dxB1("migiant", "빙하의 정복자", 3),
    dxB1("okraken", "심해의 정복자", 3),
    dxB1("sdr", "하늘 용 사냥꾼", 3),
    dxB1("ftree", "세계수를 구한 자", 4),
    dxB1("wbook", "금서를 펼친 자", 4),
  ]],
  ["성장", [
    ["lv100", "떠오르는 모험가", 1, "레벨 100", dxLv, 100],
    ["lv300", "숙련된 모험가", 2, "레벨 300", dxLv, 300],
    ["lv500", "영웅", 2, "레벨 500", dxLv, 500],
    ["lv1000", "차원의 영웅", 3, "레벨 1000", dxLv, 1000],
    ["lvx", "살아있는 전설", 4, "최고 레벨 " + LV_MAX, dxLv, LV_MAX],
    ["job3", "궁극의 힘", 2, "3차 전직 (궁극기)", function () {
      return P.j3 ? 1 : 0;
    }, 1],
    ["evo", "한계를 넘은 자", 3, "직업 진화", function () {
      return P.ev ? 1 : 0;
    }, 1],
    ["en1", "강화 장인", 2, "+10 장비 만들기", dxE10, 1],
    ["en5", "강화의 신", 4, "+10 장비 5종", dxE10, 5],
    ["gold", "알부자", 2, "골드 1,000,000 모으기", function () {
      return P.gold;
    }, 1e6],
  ]],
  ["수집", [
    ["ge30", "수집 새내기", 1, "장비 30종 얻기", dxGear, 30],
    ["ge120", "장비 수집가", 2, "장비 120종 얻기", dxGear, 120],
    ["ge250", "보물 사냥꾼", 3, "장비 250종 얻기", dxGear, 250],
    ["ge400", "박물관장", 4, "장비 400종 얻기", dxGear, 400],
    ["my1", "신화를 쥔 자", 3, "신화 장비 1종 얻기", dxMyth, 1],
    ["my10", "신화 수집가", 4, "신화 장비 10종 얻기", dxMyth, 10],
    ["rn10", "룬 학자", 2, "스킬 룬 10종 얻기", dxRune, 10],
    ["rnx", "룬의 지배자", 4, "모든 스킬 룬 얻기", dxRune, DX_RN.length],
  ]],
  ["도전", [
    ["dg1", "던전 탐험가", 1, "파티 던전 처음 깨기", dxC("dg"), 1],
    ["dg30", "던전 정복자", 3, "파티 던전 30번 깨기", dxC("dg"), 30],
    ["du10", "결투사", 2, "결투 10번 이기기", dxC("du"), 10],
    ["du50", "결투장의 왕", 3, "결투 50번 이기기", dxC("du"), 50],
    ["dq30", "성실한 모험가", 2, "일일 퀘스트 30개 하기", dxC("dq"), 30],
    ["sec1", "문틈을 본 자", 2, "숨은 방 하나 찾기", dxSec, 1],
    ["sec7", "비밀을 모은 자", 4, "숨은 방 일곱 곳 모두 찾기", dxSec, 7],
  ]],
], // prettier-ignore
  DXT = {}; // 열쇠 → 칭호
DX_T.forEach(function (g) {
  g[1].forEach(function (t) {
    DXT[t[0]] = t;
  });
});
var DX_TC = ["", "#efe3c4", "#a9d8ff", "#dcb8ff", "#ffd873"]; // 이름표 색 (급마다 은은하게)

/* 새로 채운 칭호 찾기 (2초마다). 한꺼번에 여러 개면 알림은 한 줄로 */
var dxTNew = {}; // 얻고 아직 안 본 칭호
function dxCheck() {
  var got = [];
  for (var k in DXT) {
    if (P.dex.g[k] || !(DXT[k][4]() >= DXT[k][5])) continue;
    P.dex.g[k] = 1;
    dxTNew[k] = 1;
    got.push(DXT[k]);
  }
  if (!got.length) return;
  got.sort(function (a, b) {
    return b[2] - a[2];
  });
  dxToast(got[0], got.length);
  dxBadge();
  saveNow(true);
}
setInterval(function () {
  if (started && !P.dead) dxCheck();
}, 2000);

/* ---------- 세는 곳 ---------- */
(function () {
  var q0 = questKill,
    a0 = addItem,
    d0 = duelFinish,
    g0 = dgReward,
    c0 = dqClaim;
  questKill = function (type) {
    q0(type);
    if (PET_Z[type] || DX_BOSS.indexOf(type) >= 0) {
      if (!dxK(type)) DX_NEW[type] = 1;
      P.dex.k[type] = dxK(type) + 1;
    }
  };
  addItem = function (id, n) {
    a0(id, n);
    if (n > 0) dxSee(id);
  };
  duelFinish = function (res, why) {
    if (res === "win" && DUEL.st === 3) P.dex.c.du = (P.dex.c.du | 0) + 1;
    d0(res, why);
  };
  dgReward = function () {
    P.dex.c.dg = (P.dex.c.dg | 0) + 1;
    g0();
  };
  dqClaim = function (i) {
    var q = dqGet().q[i],
      w = q && !q.ok;
    c0(i);
    if (w && q.ok) P.dex.c.dq = (P.dex.c.dq | 0) + 1;
  };
})();

/* ---------- 저장 ---------- */
(function () {
  var s0 = snapSave,
    a0 = applySave;
  snapSave = function () {
    var o = JSON.parse(s0()),
      d = P.dex;
    o.dex = { k: d.k, i: Object.keys(d.i).join(" "), c: d.c, g: Object.keys(d.g).join(" "), t: d.t };
    return JSON.stringify(o);
  };
  applySave = function (sv) {
    a0(sv);
    var d = (sv && sv.dex) || {},
      o = { k: {}, i: {}, c: {}, g: {}, t: "" },
      W = function (s) {
        return typeof s === "string" ? s.split(" ") : [];
      };
    PET_L.concat(DX_BOSS).forEach(function (t) {
      /* 도감이 생기기 전 처치 수 = 펫 칸에 센 수(최대 100). 용암 드래곤은 진화 기록 */
      var n = Math.max(Math.floor((d.k && +d.k[t]) || 0), petCnt(t), t === "ldr" && P.ldk ? 1 : 0);
      if (n > 0) o.k[t] = n;
    });
    ["dg", "du", "dq"].forEach(function (k) {
      var n = Math.floor((d.c && +d.c[k]) || 0);
      if (n > 0) o.c[k] = n;
    });
    W(d.i).forEach(function (id) {
      if (ITEMS[id]) o.i[id] = 1;
    });
    W(d.g).forEach(function (k) {
      if (DXT[k]) o.g[k] = 1;
    });
    if (typeof d.t === "string" && o.g[d.t]) o.t = d.t;
    P.dex = o;
    /* 지금 가지고 있는 것 */
    [P.inv, P.enb, P.enh].forEach(function (L) {
      for (var id in L || {}) dxSee(id, 1);
    });
    for (var s in P.eq) if (P.eq[s]) dxSee(P.eq[s], 1);
    if (P.eqW) dxSee(P.eqW, 1);
  };
})();

/* ---------- 이름표 위 칭호 (나 · 다른 사람 · 결투 상대) ---------- */
var dxOth = null; // 다른 사람을 그리는 동안 그 사람 칭호 열쇠 (net.js netDrawOthers), 내 캐릭터면 null
var dxTag0 = nameTag;
nameTag = function (n, x, y) {
  dxTag0(n, x, y);
  var t = DXT[dxOth === null ? P.dex.t : dxOth];
  if (t && n) lbl(t[1], x, y - 13, 9.5, DX_TC[t[2]]);
};
/* 새 칭호 알림 (유저 2026.12.26 "새칭호 얻으면 좀 더 티나게 · AI 티 안나게"):
   유저 두루마리가 옆으로 펼쳐지고 급 색 도장이 찍힘. 그림 = tools/cut-title-scroll.py, 움직임 = style.css #dxtoast.
   보여 주는 동안 또 얻으면 기다렸다가 이어서, 보스 체력 줄이 있으면 싸움이 끝난 뒤에 */
var dxTo = document.createElement("div");
dxTo.id = "dxtoast";
/* 빈 두루마리를 미리 넣어 두면 그림을 먼저 받아 둠 (안 보임) */
dxTo.innerHTML = '<div class="pp"></div><i class="rl"></i><i class="sl"></i>';
$("shop").parentNode.appendChild(dxTo);
var dxToQ = [],
  dxToOn = false;
function dxToast(t, n) {
  dxToQ.push([t, n]);
  if (!dxToOn) dxToNext();
}
function dxToNext() {
  dxToOn = dxToQ.length > 0;
  if (!dxToOn) return;
  if ($("bossbar").offsetHeight) return setTimeout(dxToNext, 700); /* 보스와 싸우는 동안은 안 가림 */
  var q = dxToQ.shift();
  var t = q[0],
    n = q[1],
    touch = document.body.classList.contains("touch");
  dxTo.innerHTML =
    '<div class="pp"><div class="tx"><small>새 칭호를 ' +
    (n > 1 ? n + "개 " : "") +
    "얻었어요</small><b>" +
    t[1] +
    "</b><small>" +
    (n > 1 ? "외 " + (n - 1) + "개 · " : "") +
    (touch ? "도감에서" : kbL("book") + "키로") +
    ' 달 수 있어요</small></div></div><i class="rl"></i><i class="rr"></i><i class="sl"></i>';
  /* 글자 길이만큼만 펼침. 도트가 흐려지지 않게 짝수 칸 · 딱 떨어지는 자리에 */
  var w = Math.ceil(dxTo.querySelector(".tx").offsetWidth / 2) * 2 + 134;
  dxTo.style.width = w + "px";
  var mid = dxTo.parentNode.clientWidth / 2,
    k = 1;
  if (touch) {
    /* 휴대폰: 골드와 도감 단추 사이 (아이폰은 카메라 여백 때문에 더 좁음) */
    var x0 = dxTo.parentNode.getBoundingClientRect().left,
      a = $("goldw").getBoundingClientRect().right - x0 + 4,
      b = $("dexbtn").getBoundingClientRect().left - x0 - 4;
    k = 0.72;
    if (b - a > 120 && b > mid) {
      k = Math.max(0.55, Math.min(k, (b - a) / w));
      mid = Math.max(a + (w * k) / 2, Math.min(mid, b - (w * k) / 2));
      if (w * k > b - a) mid = (a + b) / 2;
    }
  }
  dxTo.style.scale = k === 1 ? "" : k.toFixed(3);
  dxTo.style.left = Math.round(mid - w / 2) + "px";
  dxTo.className = "on t" + t[2];
  setTimeout(function () {
    dxTo.classList.add("off");
    setTimeout(function () {
      dxTo.className = "";
      dxToNext();
    }, 700);
  }, 5000);
}
