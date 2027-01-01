"use strict";
/* 공격 모션 (유저 2026.12.31 "캐릭터들 공격할 때 모션도 있었으면 좋겠음").
   새 그림 없이 8방향 그림(turn.js)을 프레임마다 옮기고 · 숙이고 · 돌려서 움직임. 크기는 절대 안 바꿈(유저 "움직일 때마다 크기가 다름").
   도트 느낌이 나게 부드럽게 잇지 않고 프레임으로 끊음. 판정 · 피해 · 맞는 때는 그대로 (그림만).

   프레임 = [길이(ms), 값들]
     f 앞으로(보는 쪽) 나간 칸 · l 상체 숙이기(+ 앞, - 뒤로 젖힘, 머리가 움직이는 칸 수) · c 무릎 굽히기 · z 뜬 높이
     n 몸 돌리기(45도씩, 휘두르는 쪽이 +) · g 다리(1 · 2 = 걷는 그림) · q 떨림
     무기: w 휘두르는 각도(보는 쪽이 0, 라디안) + e 팔 길이 (sp = 몸이 도는 쪽을 따라감, v = 정한 각도를 겨눔)  /  h [옆, 아래, 각도, 몸 뒤에] 정한 자리에 들기(왼쪽을 보면 뒤집힘)
           둘 다 없으면 평소처럼 들고 몸을 따라감 · k 지팡이 끝 빛 · sg 활에 화살을 걸어 당긴 정도
   검사 · 네크로맨서 · 암살자는 이펙트(pfx slash)가 도는 쪽으로 휘두름 (s = 1 / -1).
   마법사 · 힐러는 지팡이로 치는 느낌이 나면 안 됨 (유저 2026.12.24) → 세워서 들어 올리기만 */
var AP_T = 0; /* 모션 시계 (초) — 게임이 멈추면 같이 멈춤 */
function apSpin(n, ms, o) {
  var r = [];
  for (var i = 1; i <= n; i++) r.push([ms, Object.assign({ n: i }, o)]);
  return r;
}
function apUp(k, x, z, o) {
  /* 지팡이 들기: k 0~1 (평소 → 다 든 자세) */
  return Object.assign({ up: k, k: k, l: x, z: z }, o);
}
var AP = {
  /* ---- 기본 공격 ---- */
  war: [
    [35, { f: -2, l: -2, w: -2.1, n: -1 }],
    [35, { f: 4, l: 3, w: -0.8, g: 1 }],
    [35, { f: 7, l: 4, w: 0.6, e: 2, g: 1 }],
    [100, { f: 7, l: 4, w: 1.75, n: 1, g: 1 }],
    [55, { f: 4, l: 2, w: 1.95, n: 1, g: 1 }],
    [55, { f: 1, l: 1, w: 1.3 }],
  ],
  nec: [
    [45, { f: -3, l: -3, w: -2.4, n: -1 }],
    [40, { f: 1, l: 1, w: -1.1 }],
    [40, { f: 4, l: 4, w: 0.3, e: 2, g: 1 }],
    [40, { f: 5, l: 4, w: 1.4, n: 1, g: 1 }],
    [100, { f: 5, l: 3, w: 2.1, n: 1, g: 1 }],
    [55, { f: 2, l: 1, w: 1.7 }],
  ],
  ass: [
    [25, { f: 3, l: 2, w: -1.7, n: -1, g: 2 }],
    [30, { f: 9, l: 5, w: -0.2, e: 4, g: 1 }],
    [75, { f: 11, l: 5, w: 1.5, n: 1, g: 1 }],
    [40, { f: 6, l: 3, w: 1.7, g: 1 }],
    [40, { f: 2, l: 1, w: 1.2 }],
  ],
  grd: [
    [40, { f: -3, l: -3 }],
    [35, { f: 5, l: 4, g: 1 }],
    [100, { f: 10, l: 5, g: 1 }],
    [50, { f: 6, l: 3, g: 1 }],
    [50, { f: 2 }],
  ],
  arc: [
    [40, { f: -3, l: -3, w: 0, e: 6 }],
    [50, { f: -5, l: -3, w: 0.3, e: 6 }],
    [60, { f: -3, l: -2, w: 0.2, e: 5 }],
    [50, { f: -1, w: 0.1, e: 4 }],
  ],
  mag: [
    [35, apUp(0.5, -2, 0, { f: -1, c: 1 })],
    [45, apUp(1, 2, 2, { f: 2, hi: 3 })],
    [70, apUp(1, 4, 1, { f: 4, hi: 3 })],
    [45, apUp(0.75, 2, 0, { f: 2 })],
    [45, apUp(0.4, 0, 0)],
  ],
  hea: [
    [45, apUp(0.4, 0, 0, { c: 2 })],
    [50, apUp(1, -1, 3)],
    [90, apUp(1, -1, 4)],
    [45, apUp(0.8, 0, 2)],
    [50, apUp(0.5, 0, 0, { c: 1 })],
    [50, apUp(0.2, 0, 0)],
  ],
};
/* ---- 스킬 (직업 + q · e · r, 진화는 대문자) ---- */
(function () {
  function rep(n, L) {
    var r = [];
    while (n--) r = r.concat(L);
    return r;
  }
  var A = AP,
    up = [0, 0, 0, 1];
  up[0] = 15;
  up[1] = -12;
  up[2] = -1.4; /* 머리 옆으로 높이 든 자세 (얼굴을 안 가리고 손잡이 · 팔이 보이게) */
  /* 검사: Q 빙글 돌며 베기 · E 칼을 치켜들고 포효 · R 뛰어올라 내려찍기 */
  A.warq = [[40, { c: 3, w: -1.6, n: -1 }]].concat(apSpin(16, 26, { w: 0, e: 4, z: 2, g: 1, sp: 1 }), [
    [120, { c: 3, w: 1.4, n: 1, g: 1 }],
    [60, { c: 1, w: 1.2 }],
  ]);
  A.warQ = [[40, { c: 3, w: -1.6, n: -1 }]].concat(
    apSpin(8, 26, { w: 0, e: 4, z: 2, g: 1, sp: 1 }),
    [[60, { c: 3, w: 0.4, g: 1 }]],
    apSpin(8, 26, { w: 0, e: 5, z: 5, g: 2, sp: 1 }),
    [
      [130, { c: 3, w: 1.4, n: 1, g: 1 }],
      [60, { c: 1, w: 1.2 }],
    ],
  );
  A.ware = A.warE = [
    [120, { c: 4, l: 2, h: [6, 4, 0.5, 0] }],
    [50, { l: -2, h: [14, -8, -1.2, 1] }],
  ].concat(
    rep(5, [
      [45, { l: -3, z: 1, h: up, q: 1 }],
      [45, { l: -3, z: 1, h: up, q: -1 }],
    ]),
    [[70, { l: -1, h: [13, -4, -0.9, 0] }]],
  );
  A.warr = [
    [60, { c: 4, l: 2, h: [-6, 2, -2.6, 1] }],
    [40, { z: 14, l: -2, h: [14, -10, -1.5, 1] }],
    [50, { z: 28, l: -3, h: [15, -12, -1.6, 1] }],
    [90, { z: 36, l: -3, h: [15, -13, -1.68, 1] }],
    [50, { z: 30, l: 1, h: [15, -12, -0.9, 0] }],
    [40, { z: 12, l: 4, h: [12, -3, 0.7, 0] }],
    [420, { c: 4, l: 5, g: 1, h: [12, 0, 1.35, 0], hit: 1 }],
    [80, { c: 2, l: 3, g: 1, h: [11, -3, 0.9, 0] }],
    [70, { l: 1, h: [10, -1, 0, 0] }],
  ];
  A.warR = [
    [90, { c: 4, l: 2, h: [6, 4, 0.5, 0] }],
    [60, { l: -2, h: [14, -9, -1.35, 1] }],
    [330, { l: -4, z: 1, h: up }],
    [40, { l: 0, f: 1, h: [14, -9, -0.7, 0] }],
    [40, { l: 4, f: 5, g: 1, h: [12, -2, 0.4, 0] }],
    [260, { c: 3, l: 5, f: 6, g: 1, h: [11, 3, 0.95, 0] }],
    [70, { l: 2, f: 2, g: 1, h: [10, 0, 0.3, 0] }],
  ];
  /* 궁수: Q 뒤로 뛰며 쏘기 · E 크게 당겼다 반동 · R 빙글 돌며 쏘기(신궁은 하늘로) */
  A.arcq = A.arcQ = [
    [35, { f: -4, l: -4, z: 3, w: 0, e: 5 }],
    [40, { f: -8, l: -4, z: 7, w: 0.15, e: 6, g: 1 }],
    [50, { f: -10, l: -3, z: 6, w: 0.25, e: 5, g: 1 }],
    [45, { f: -10, l: -1, z: 2, w: 0.2, e: 5, g: 1 }],
    [80, { f: -9, c: 3, l: 1, w: 0.15, e: 6, g: 1 }],
    [50, { f: -5, c: 1, g: 2 }],
    [40, { f: -2 }],
  ];
  A.arce = A.arcE = [
    [45, { f: -5, l: -5, w: 0, e: 6, g: 1 }],
    [60, { f: -8, l: -5, w: 0.3, e: 6, g: 1 }],
    [140, { f: -8, l: -4, c: 1, w: 0.4, e: 5, g: 1 }],
    [70, { f: -5, l: -2, w: 0.25, e: 4 }],
    [60, { f: -2, l: -1, w: 0.1, e: 4 }],
  ];
  A.arcr = apSpin(24, 45, { w: 0, e: 4, z: 3, sp: 1 }).concat([[90, { c: 3, w: 0, g: 1 }]]);
  A.arcR = [[80, { c: 3, l: 1 }]].concat(
    rep(5, [
      [70, { l: -4, v: -0.8, w: 0, e: 14, sg: 1 }],
      [40, { l: -5, z: 1, v: -0.8, w: 0, e: 17 }],
      [60, { l: -3, v: -0.8, w: 0.12, e: 13.5 }],
    ]),
    [[70, { l: -1 }]],
  );
  /* 마법사: Q 들어 올려 터뜨리기 · E 앞으로 밀기 · R 떠올라서 부르기 */
  A.magq = A.magQ = [
    [50, apUp(0.6, 1, 0, { c: 2 })],
    [50, apUp(1, -2, 2, { hi: 4 })],
    [110, apUp(1, -3, 3, { hi: 6 })],
    [45, apUp(1, 3, 1, { f: 3, hi: 2 })],
    [110, apUp(1, 4, 0, { f: 4, g: 1 })],
    [60, apUp(0.6, 1, 0, { f: 1 })],
  ];
  A.mage = [
    [45, apUp(0.8, -3, 0, { f: -2 })],
    [40, apUp(1, 3, 1, { f: 4, g: 1 })],
    [150, apUp(1, 5, 0, { f: 6, g: 1 })],
    [60, apUp(0.7, 2, 0, { f: 3 })],
    [50, apUp(0.4, 0, 0)],
  ];
  A.magE = [
    [60, apUp(0.5, 2, 0, { c: 3 })],
    [40, apUp(1, -2, 6, { hi: 6 })],
    [160, apUp(1, -2, 9, { hi: 7 })],
    [40, apUp(1, 0, 4, { hi: 3 })],
    [160, apUp(0.8, 3, 0, { c: 3 })],
    [60, apUp(0.4, 1, 0, { c: 1 })],
  ];
  var fl = [];
  [2, 5, 8, 10, 11, 11, 10, 10, 11, 12, 12, 11, 10, 10, 11].forEach(function (z, i) {
    fl.push([70, apUp(1, i < 3 ? -1 : -2, z, { hi: Math.min(7, 2 + i * 2) })]);
  });
  A.magr = A.magR = [[60, apUp(0.5, 2, 0, { c: 3 })]].concat(fl, [
    [50, apUp(1, 0, 6, { hi: 3 })],
    [50, apUp(0.8, 1, 2)],
    [90, apUp(0.5, 2, 0, { c: 2 })],
  ]);
  /* 힐러: Q 두 손 모아 들기 · E 하늘을 가리키고 내리기 · R 떠올라서 축복 */
  A.heaq = A.heaQ = [
    [60, apUp(0.5, 2, 0, { c: 3 })],
    [45, apUp(1, -1, 4, { hi: 3 })],
    [70, apUp(1, -2, 7, { hi: 5 })],
    [180, apUp(1, -2, 8, { hi: 6 })],
    [50, apUp(1, -1, 5, { hi: 3 })],
    [50, apUp(0.8, 0, 1)],
    [80, apUp(0.5, 1, 0, { c: 2 })],
  ];
  A.heae = A.heaE = [
    [50, apUp(0.8, -2, 1, { hi: 3 })],
    [130, apUp(1, -4, 2, { hi: 7 })],
    [40, apUp(1, 2, 0, { f: 3, hi: 2 })],
    [150, apUp(1, 4, 0, { f: 4, g: 1 })],
    [60, apUp(0.5, 1, 0, { f: 1 })],
  ];
  A.hear = A.heaR = A.magr;
  /* 암살자: Q 돌면서 던지기 · R 웅크렸다 사라지기 (E는 몸이 안 보임) */
  A.assq = A.assQ = [[35, { c: 4, l: 2, w: -1.4 }]].concat(apSpin(8, 26, { w: 0, e: 3, z: 5, sp: 1, g: 1 }), [
    [110, { c: 4, l: 2, w: 1.6, n: 1, g: 1 }],
    [50, { c: 1, w: 1.2 }],
  ]);
  A.assr = A.assR = [
    [70, { c: 2, l: 2, h: [11, 1, 0.2, 0] }],
    [320, { c: 4, l: 3, h: [11, 2, 0.5, 0] }],
    [60, { c: 2, l: 1 }],
  ];
  /* 네크로맨서: Q 낫을 들어 땅에 꽂기 · E 치켜들기 · R 떠올라서 부르기 */
  A.necq = A.necQ = [
    [60, { c: 3, l: 2 }],
    [50, { l: -2, z: 3, h: [14, -7, -1.35, 1], k: 1 }],
    [110, { l: -3, z: 4, h: [15, -10, -1.4, 1], k: 1 }],
    [35, { l: 1, z: 1, h: [16, -3, -1.45, 0], k: 1 }],
    [280, { c: 3, l: 3, g: 1, h: [17, 3, -1.45, 0], k: 1 }],
    [60, { c: 1, l: 1, h: [13, 0, -1.15, 0] }],
  ];
  A.nece = A.necE = [
    [70, { c: 3, l: 2 }],
    [45, { l: -2, h: [14, -7, -1.35, 1], k: 1 }],
  ].concat(
    rep(4, [
      [45, { l: -3, z: 1, q: 1, h: [15, -10, -1.4, 1], k: 1 }],
      [45, { l: -3, z: 1, q: -1, h: [15, -10, -1.4, 1], k: 1 }],
    ]),
    [[60, { l: -1, h: [13, -2, -1.1, 0] }]],
  );
  A.necr = A.necR = [[70, { c: 3, l: 2 }]].concat(
    [3, 6, 9, 11, 12, 12, 11, 11, 12, 13, 12, 11].map(function (z, i) {
      return [70, { z: z, l: -2, h: [15, -6 - Math.min(5, i * 2), -1.4, 1], k: 1 }];
    }),
    [
      [45, { z: 5, l: 1, h: [16, -3, -1.45, 0] }],
      [240, { c: 3, l: 4, g: 1, h: [17, 3, -1.45, 0], k: 1 }],
      [60, { c: 1, l: 1 }],
    ],
  );
  /* 수호기사: Q 방패를 앞에 세우고 버티기 · E 칼을 치켜들고 도발 · R 뛰어올라 성역 */
  A.grdq = A.grdQ = [
    [45, { f: -2, l: -2 }],
    [45, { f: 4, c: 2, l: 2, g: 1 }],
    [420, { f: 4, c: 4, l: 3, g: 1 }],
    [60, { f: 2, c: 1 }],
  ];
  A.grde = A.grdE = [
    [80, { c: 3, l: 2 }],
    [45, { l: -2, h: [14, -7, -1.15, 1] }],
  ].concat(
    rep(5, [
      [45, { l: -4, z: 1, q: 1, h: [15, -10, -1.35, 1] }],
      [45, { l: -4, z: 1, q: -1, h: [15, -10, -1.35, 1] }],
    ]),
    [[60, { l: -1 }]],
  );
  A.grdr = A.grdR = [
    [60, { c: 4, l: 2 }],
    [45, { z: 10, l: -2, h: [14, -9, -1.35, 1] }],
    [120, { z: 18, l: -3, h: [15, -11, -1.4, 1] }],
    [40, { z: 9, l: 1, h: [14, -6, -0.5, 0] }],
    [340, { c: 4, l: 4, g: 1, h: [11, 1, 1.3, 0] }],
    [70, { c: 2, l: 2, g: 1, h: [11, -1, 0.7, 0] }],
  ];
})();

/* 모션 시작. o = P 또는 다른 사람(others), s = 휘두르는 쪽 */
function apGo(o, k, s, ms) {
  var L = AP[k];
  if (!L) return;
  var T = 0;
  L.forEach(function (f) {
    T += f[0];
  });
  o.ap = { L: L, t0: AP_T, s: s || 1, v: ms && ms < T ? T / ms : 1, T: T, k: k };
}
var AP_DRAW = [
  { l: -1, w: 0, e: 4.5 },
  { f: -1, l: -2, w: 0, e: 5, sg: 1 },
];
/* 활에 걸어 당긴 화살 (drawWeapon이 활을 그린 좌표에서: 아래쪽 = 겨누는 쪽).
   시위까지 당겨 그려 봤더니 활마다 시위 자리가 달라 줄이 따로 놀아서 화살만 */
function apArrow(p, im, gy, q) {
  var k = (p && p.sg) || 0;
  if (!k || !im.width) return;
  var y1 = im.height * q * (1 - gy) + 6 - 6 * k,
    y0 = y1 - 19;
  g.fillStyle = "#1b141c";
  g.fillRect(-2, y0 - 1, 4, 20);
  g.fillStyle = "#c99a62";
  g.fillRect(-1, y0, 2, 17);
  g.fillStyle = "#eef3ff";
  g.fillRect(-2, y0, 1, 3);
  g.fillRect(1, y0, 1, 3);
  g.fillRect(-2, y1 - 2, 4, 2);
  g.fillRect(-1, y1, 2, 2);
}
/* 무기를 치켜들 때 어깨에서 손까지 팔 (그림에는 내린 팔뿐이라 칼이 머리에 꽂힌 것처럼 보였음). 어깨는 몸 가운데에서 7칸 옆 */
var AP_ARM = {
  war: "#4a4954",
  ware: "#57443a",
  ass: "#37304a",
  asse: "#3d3650",
  nec: "#3a2c42",
  nece: "#cfc3b4",
  grd: "#b9bdcb",
  grde: "#b58c45",
  mag: "#3f3266",
  mage: "#46305f",
  hea: "#d9d2dc",
  heae: "#dccdb0",
};
function apArm(x0, y0, x1, y1) {
  var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1),
    c = AP_ARM[evCh()] || "#4a4954";
  for (var k = 0; k < 2; k++) {
    g.fillStyle = k ? c : "#1b141c";
    for (var i = 0; i <= n; i++)
      g.fillRect(
        Math.round(x0 + ((x1 - x0) * i) / n) - 2 + k,
        Math.round(y0 + ((y1 - y0) * i) / n) - 2 + k,
        4 - 2 * k,
        4 - 2 * k,
      );
  }
}
/* 떠 있는 높이 (날개처럼 몸에 붙은 그림이 같이 뜨게). o = P 또는 다른 사람 */
function apZ(o) {
  var p = apFr(o);
  return (p && p.z) || 0;
}
function apFr(o) {
  var a = o.ap,
    t = a ? (AP_T - a.t0) * 1000 * a.v : -1;
  if (t < 0 || t >= a.T) return null;
  for (var i = 0; t >= a.L[i][0]; i++) t -= a.L[i][0];
  return a.L[i][1];
}
/* 지금 프레임 (P 기준 — 다른 사람은 netDrawOthers가 P.ap을 바꿔 끼움). 없으면 null */
function apNow() {
  if (!P.ap || P.dead || P.sit) return null;
  var p = apFr(P);
  /* 활: 공격을 누르고 있으면 다음 화살을 미리 당겨 둠 (내 화면만) */
  if (!p && P.ap.k === "arc" && dxOth === null && (keys.j || atkHold) && P.cd > 0)
    return AP_DRAW[P.cd > 0.13 ? 0 : 1];
  return p;
}
/* 몸이 옮겨진 만큼 [x, y] (y는 아래로 +). 위아래로 볼 때는 원근 때문에 조금만 */
function apOff(p) {
  var m = Math.hypot(P.face.x, P.face.y) || 1,
    f = p.f || 0;
  return [Math.round((P.face.x / m) * f + (p.q || 0)), Math.round((P.face.y / m) * f * 0.7 - (p.z || 0))];
}
/* 칸 i에서 상체가 옮겨지는 만큼 [옆(보는 쪽이 +), 아래] */
var AP_LX = [0, 0.7, 1, 0.7, 0],
  AP_LY = [0.4, 0.25, 0.1, 0.25, 0.4];
function apBend(p, i) {
  var l = p.l || 0;
  return [
    Math.round(l * AP_LX[i]),
    Math.min(4, Math.round((l > 0 ? l * AP_LY[i] : l * AP_LY[i] * 0.4) + (p.c || 0))),
  ];
}
/* 숙인 몸 그림: 머리는 통째로, 허리는 한 줄씩 비스듬히, 발은 제자리. 한 번 만든 것은 담아 둠
   (바로 여러 조각으로 그리면 화면을 늘릴 때 조각 사이에 줄이 보임).
   무릎 굽히기: 세로줄마다 무릎께의 몇 줄을 빼서 짧게 함 → 발과 망토 끝의 테두리가 그대로 남음. 땅에 닿는 줄은 제자리,
   떠 있는 망토 끝은 조금만 내려옴 (예전엔 무릎 줄에서 잘라 내려서 다리 · 망토가 일자로 잘려 땅에 묻힌 것처럼 보였음,
   유저 2027.1.1 "도트상으로 봤을 때 부자연스럽거나 형태 안나온 거") */
var apC = {},
  apN = 0,
  AP_PAD = 10,
  AP_NECK = 34,
  AP_KNEE = 50;
/* 세로줄마다 맨 아래 칸이 있는 줄 (없으면 -1) */
function apFeet(q) {
  var r = [],
    d = null;
  try {
    d = q.getImageData(0, 0, TN_W, TN_H).data;
  } catch (e) {} /* 파일로 연 화면에서 막히면 모두 발로 봄 */
  for (var x = 0; x < TN_W; x++) {
    var y = TN_H - 1;
    while (d && y >= 0 && d[(y * TN_W + x) * 4 + 3] < 90) y--;
    r.push(y);
  }
  return r;
}
function apCv(w, h) {
  var c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
function apBody(o, r, b) {
  var k = o.im.src.slice(-22) + o.i + r + "," + b[0] + "," + b[1],
    c = apC[k];
  if (c) return c;
  if (++apN > 400) {
    apC = {};
    apN = 0;
  }
  var H = TN_H + AP_PAD,
    m = apCv(TN_W, TN_H),
    t = apCv(TN_W, H) /* 굽힌(또는 젖혀 올라간) 몸 */,
    q = m.getContext("2d"),
    n = AP_KNEE - AP_NECK,
    d = b[1],
    y;
  q.drawImage(o.im, o.i * TN_W, r * TN_H, TN_W, TN_H, 0, 0, TN_W, TN_H);
  q = t.getContext("2d");
  if (d > 0) {
    apFeet(m.getContext("2d")).forEach(function (f, x) {
      if (f < 0) return;
      var e = Math.round(d * Math.min(1, Math.max(0, TN_H - 1 - f) / 9)) /* 맨 아래가 내려오는 만큼 */,
        cut = Math.max(1, f - 5); /* 여기 위는 d만큼, 아래는 e만큼 내려옴 */
      q.drawImage(m, x, 0, 1, cut - (d - e), x, AP_PAD + d, 1, cut - (d - e));
      q.drawImage(m, x, cut, 1, f + 1 - cut, x, AP_PAD + cut + e, 1, f + 1 - cut);
    });
  } else {
    q.drawImage(
      m,
      0,
      AP_KNEE + d,
      TN_W,
      TN_H - AP_KNEE - d,
      0,
      AP_PAD + AP_KNEE + d,
      TN_W,
      TN_H - AP_KNEE - d,
    );
    q.drawImage(m, 0, 0, TN_W, AP_KNEE, 0, AP_PAD + d, TN_W, AP_KNEE);
  }
  c = apC[k] = apCv(TN_W + AP_PAD * 2, H);
  q = c.getContext("2d");
  function row(y, h, dx) {
    q.drawImage(t, 0, y, TN_W, h, AP_PAD + dx, y, TN_W, h);
  }
  var nk = AP_PAD + AP_NECK + d;
  row(nk + n, H - nk - n, 0);
  for (y = n - 1; y >= 0; y--) row(nk + y, 1, Math.round(b[0] * (1 - y / n)));
  row(0, nk, b[0]);
  return c;
}

/* ---------- 부르는 곳 ---------- */
(function () {
  var u0 = update,
    a0 = attack,
    np = netFxPlay,
    S = [skill, skill2, skill3],
    K = ["sk", "sk2", "sk3"];
  update = function (dt) {
    AP_T += dt;
    u0(dt);
  };
  attack = function () {
    var c = P.cd;
    a0();
    if (P.cd > c && P.cd > 0) apGo(P, atkJob() || "war", P.wc ? -1 : 1, P.cd * 950);
  };
  S = S.map(function (f, i) {
    return function () {
      var c = P[K[i]];
      f();
      if (P[K[i]] > c && P[K[i]] > 0) apGo(P, P.job + (evOn() ? "QER" : "qer")[i], 1);
    };
  });
  skill = S[0];
  skill2 = S[1];
  skill3 = S[2];
  /* 다른 사람 */
  var J = { ar: "arc", mo: "mag", M: "magq", W: "warq", A: "arcq", D: "assq", H: "heaq", h: "hea" };
  netFxPlay = function (f, e) {
    var o = others[f],
      k = e[1],
      x = e[5] | 0;
    if (o) {
      if (k === "w") apGo(o, x & 2 ? "nec" : "war", x & 1 ? -1 : 1);
      else if (k === "s") apGo(o, "ass", x ? -1 : 1);
      else if (k === "G") apGo(o, x === 2 ? "grd" : x === 0 ? "grde" : "");
      else if (k === "J" || k === "K") apGo(o, (J3_JOBS[x] || "") + (k === "J" ? "e" : "r"));
      else if (k === "V") {
        if (x & 3) apGo(o, (J3_JOBS[x >> 2] || "") + " QER"[x & 3]);
      } else if (J[k]) apGo(o, J[k] === "heaq" && o.ev ? "heaQ" : J[k]);
    }
    return np(f, e);
  };
  /* 네크로 Q(소환) · 수호기사 Q(막기)는 따로 보내는 신호가 없어서, 자리 신호에서 새로 생긴 것을 보고 앎 */
  var ps = NETH.pos;
  function low(o) {
    return (o.nmD || []).filter(function (s) {
      return !(s.st & 8);
    }).length;
  }
  NETH.pos = function (f, n, d) {
    var o = others[f],
      b = o && o.gb,
      m = o && o.nmD ? low(o) : 99;
    ps(f, n, d);
    o = others[f];
    if (!o || o.dead) return;
    if (b === 0 && o.gb) apGo(o, "grdq");
    if (!o.ev && low(o) > m + 1) apGo(o, "necq");
  };
  NET_SWAP.push("ap");
})();
