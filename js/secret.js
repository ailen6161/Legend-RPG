"use strict";
/* ===== 숨은 방 (유저 2026.12.26 "이스터에그 몇개 만들어줘 — 서리 거미보면 동굴 디자인 있는데 거기 들어갈 수 있게 하고
   보상을 준다던지 뭐 서리거미 지역 무기나 방어구, 장신구 중 2개 고를 수 있다 이런식으로 다른 곳에도") =====
   사냥터에 이미 서 있는 그림(오두막 · 묘실 문 · 얼음 동굴 …) 앞에 서면 버튼만 뜸. 바닥 표시 · 이름표 없음(찾는 재미).
   - 방 그림 · 걸을 곳: tools/build-secret.py → img/sec_*.webp · js/secret-data.js
   - 들어가기 · 나가기 · 상자 = PORTALS에 sec 표시를 달아 넣음 (버튼 · F키를 그대로 씀. core.js · shade.js가 그림과 빛을 건너뜀)
   - 상자: 그 사냥터 무기(내 직업) · 머리 · 몸통 · 신발 · 장신구 가운데 2개. 캐릭터마다 방 하나에 한 번 (P.sec, 서버 저장)
     너무 이르게 센 장비를 얻지 않게 그 사냥터 몬스터 레벨 − SEC_LV부터 열림
   dungeon.js 다음, main.js 앞에 로드. 자리를 바꾸려면 at(구역 왼쪽 위에서 x, y)만 고치면 됨 */
var SEC_W = 800,
  SEC_H = 640,
  SEC_X = 94600 /* 첫 방 왼쪽 위 */,
  SEC_LV = 30,
  SEC_N = 2 /* 고를 수 있는 수 */,
  // prettier-ignore
  SEC_R = [
    { z: "nb", m: "goblin", at: [900, 262], n: "고블린 땅굴", l: "널빤지를 밀고 들어가기", bg: "#0e0a0a",
      s: "오두막 바닥 밑에 고블린들이 훔친 물건을 숨겨 두었어요." },
    { z: "nc", m: "skel", at: [698, 204], n: "잊힌 묘실", l: "묘실로 내려가기", bg: "#08090e",
      s: "이름이 지워진 기사들의 묘실. 푸른 불은 아직 꺼지지 않았어요." },
    { z: "ms", m: "mspider", at: [1430, 292], n: "거미 여왕의 얼음굴", l: "얼음 동굴로 들어가기", bg: "#0c1228",
      s: "여왕은 떠나고 알만 남았어요. 상자에는 거미줄이 겹겹이 감겨 있어요." },
    { z: "sn", m: "sangel", at: [1240, 222], n: "하늘 비밀 정원", l: "아치 너머로 가기", bg: "#96b2dc",
      s: "천사 석상들이 아무도 모르게 가꾸던 정원이에요." },
    { z: "op", m: "opirate", at: [1220, 316], n: "선장의 보물 창고", l: "석문 틈으로 들어가기", bg: "#080e22",
      s: "해골 선장이 배보다 아끼던 창고. 지도에는 없는 곳이에요." },
    { z: "fs", m: "fspore", at: [1690, 354], n: "통나무 속 집", l: "통나무 속으로 기어들기", bg: "#090c0b",
      s: "속이 빈 통나무 안에 누군가 살던 집이 있어요. 호박 등불이 아직 따뜻해요." },
    { z: "wo", m: "wgolem", at: [1163, 178], n: "숨은 서재", l: "튀어나온 책 당기기", bg: "#08080e",
      s: "책장이 빙글 돌며 열렸어요. 별을 처음 그린 마법사의 서재예요." },
  ];
(function () {
  SEC_R.forEach(function (R, i) {
    var D = SEC_DATA[R.z],
      bin = atob(D.m),
      b = new Uint8Array(bin.length),
      Z = ZONES.filter(function (q) {
        return q.id === R.z;
      })[0];
    for (var j = 0; j < bin.length; j++) b[j] = bin.charCodeAt(j);
    R.b = b;
    R.k = "hr_" + R.z; /* 구역 이름 (preload.js가 바닥 그림을 k로 찾음) */
    R.x = SEC_X + (i % 2) * 2200;
    R.y = 200 + (i >> 1) * 1000;
    R.lv = Math.max(1, MT[R.m].lv - SEC_LV);
    R.img = lzIm("img/sec_" + R.z + ".webp");
    /* 구역은 방보다 넓게(넓은 화면에서도 방이 가운데), 아래 끝은 방 아래 끝과 같게(문 밑이 안 보이게) */
    ZONES.push({
      id: R.k, x: R.x - 600, y: R.y - 200, w: SEC_W + 1200, h: SEC_H + 200, i: 0, sky: 1,
      walk: [{ x: R.x, y: R.y, w: SEC_W, h: SEC_H }],
    }); // prettier-ignore
    CAMPS[R.k] = { x: R.x, y: R.y, w: SEC_W, h: SEC_H };
    D.o.forEach(function (t) {
      if (!(t[2] in IMG)) IMG[t[2]] = lzIm("img/" + t[2] + ".png");
      trees.push([R.x + t[0], R.y + t[1], t[2], 0, 6]);
    });
    R.t = [R.x + 400, R.y + 312, "sec_ch0", 0, 6];
    trees.push(R.t);
    var ox = Z.x + R.at[0],
      oy = Z.y + R.at[1];
    PORTALS.push(
      { x: ox, y: oy, l: R.l, t: "", sec: 1, r: R, to: [R.x + 400, R.y + 536, R.n] },
      { x: R.x + 400, y: R.y + 616, l: "밖으로 나가기", t: "", sec: 2, r: R, to: [ox, oy + 14, "사냥터"] },
      (R.p = { x: R.x + 400, y: R.y + 330, l: "상자 열기", t: "", sec: 3, r: R, to: [R.x + 400, R.y + 336, R.n] }),
    ); // prettier-ignore
  });
  IMG.sec_ch0 = lzIm("img/sec_ch0.png");
  IMG.sec_ch1 = lzIm("img/sec_ch1.png");
  W = Math.max(W, SEC_X + 2200 + SEC_W + 700);
})();
function secAt(x, y) {
  if (x < SEC_X - 600) return null;
  for (var i = 0; i < SEC_R.length; i++) {
    var R = SEC_R[i];
    if (x >= R.x - 600 && x < R.x + SEC_W + 600 && y >= R.y - 200 && y < R.y + SEC_H) return R;
  }
  return null;
}
(function () {
  function cell(R, x, y) {
    var cx = Math.floor((x - R.x) / 8),
      cy = Math.floor((y - R.y) / 8);
    if (cx < 0 || cy < 0 || cx >= SEC_W / 8 || cy >= SEC_H / 8) return false;
    var i = (cy * SEC_W) / 8 + cx;
    return (R.b[i >> 3] >> (i & 7)) & 1;
  }
  var bl = blocked,
    gr = drawGround,
    lb = hubLabel,
    up = usePortal;
  blocked = function (x, y, r) {
    var R = secAt(x, y);
    if (R) {
      var rx = r * 0.7,
        ry = r * 0.4;
      if (
        !cell(R, x, y) ||
        !cell(R, x - rx, y) ||
        !cell(R, x + rx, y) ||
        !cell(R, x, y - ry) ||
        !cell(R, x, y + ry)
      )
        return true;
    }
    return bl(x, y, r);
  };
  drawGround = function (cx, cy, vw, vh) {
    var R = secAt(P.x, P.y);
    if (!R) return gr(cx, cy, vw, vh);
    g.fillStyle = R.bg;
    g.fillRect(cx, cy, vw, vh);
    var im = imgOn(R.img);
    if (im.complete && im.naturalWidth) g.drawImage(im, R.x, R.y);
    if (!secGot(R)) glow(R.x + 400, R.y + 290, 80, "255,220,130", 0.24);
  };
  hubLabel = function () {
    var R = secAt(P.x, P.y);
    return R ? R.n + " (안전지대)" : lb();
  };
  usePortal = function (p) {
    if (!p.sec) return up(p);
    if (p.sec === 3) return secOpen(p.r);
    P.x = p.to[0];
    P.y = p.to[1];
    if (p.sec === 1) secFind(p.r);
  };
})();

/* ---------- 찾은 기록: P.sec = {방: 1 찾음 · 2 상자까지 받음} ---------- */
P.sec = {};
function secGot(R) {
  return P.sec[R.z] === 2;
}
function secN() {
  return Object.keys(P.sec).length;
}
function secSync() {
  SEC_R.forEach(function (R) {
    var got = secGot(R);
    R.t[2] = got ? "sec_ch1" : "sec_ch0";
    R.p.y = got ? -9e6 : R.y + 330; /* 받은 상자는 버튼이 안 뜨게 */
  });
}
function secFind(R) {
  if (P.sec[R.z]) return;
  P.sec[R.z] = 1;
  dgBig(R.n, "숨은 방을 찾았어요");
  dgBigEl.style.top = "45%"; /* 상자를 안 가리게 가운데로 */
  setTimeout(function () {
    dgBigEl.style.top = "";
  }, 3400);
  saveNow(true);
}
(function () {
  var ss = snapSave,
    as = applySave;
  snapSave = function () {
    var s = ss();
    if (!secN()) return s;
    var o = JSON.parse(s);
    o.sec = P.sec;
    return JSON.stringify(o);
  };
  applySave = function (s) {
    var r = as.apply(this, arguments),
      d = (s && s.sec) || {};
    P.sec = {};
    SEC_R.forEach(function (R) {
      if (d[R.z]) P.sec[R.z] = d[R.z] === 2 ? 2 : 1;
    });
    secSync();
    setDisp(secWin, "none");
    return r;
  };
})();

/* ---------- 상자: 둘 고르기 ---------- */
var secWin = dgEl2(
    "secw",
    '<button id="secx" class="wx" aria-label="닫기">×</button><h2><span>숨은 상자</span></h2><div id="secb"></div>',
  ),
  secCur = null,
  secPick = [];
/* 이 방에서 고를 수 있는 것 (무기는 내 직업 것) */
function secItems(R) {
  var z = ZI[R.m],
    w = z.w[wJob(P.job)] || z.w.war;
  return [w[0]].concat(
    z.a.concat(z.x).map(function (q) {
      return q[0];
    }),
  );
}
function secOpen(R) {
  if (secGot(R)) return;
  if (P.lv < R.lv && !DEV_OK) {
    fx.push({ x: P.x, y: P.y - 34, t: 2, s: "꿈쩍도 안 해요. Lv." + R.lv + "부터 열려요", c: "#ffd9a0" });
    return;
  }
  secCur = R;
  secPick = [];
  secDraw();
  setDisp(secWin, "block");
}
function secDraw() {
  var SL = { head: "머리", body: "몸통", feet: "신발", ring: "반지", neck: "목걸이" },
    h =
      '<p class="scs">' +
      secCur.s +
      '</p><p class="scn">마음에 드는 것 두 가지를 고르세요</p><div class="scg">';
  secItems(secCur).forEach(function (id) {
    var it = ITEMS[id],
      on = secPick.indexOf(id) >= 0;
    h +=
      '<button data-id="' + id + '" class="' + (on ? "on" : "") + '"><i style="border-color:' + rcol(it.r) + '">' +
      iconHtml(it) + "</i><span><b>" + it.n + "</b><small>" + (it.t === "w" ? "무기" : SL[it.slot]) + " · " + GN[it.r] +
      (P.inv[id] ? " · 가지고 있음" : "") + "</small><small>" + stTxt(it, id, 0).split("<br>")[0] + "</small></span></button>"; // prettier-ignore
  });
  h += '</div><button id="secok"' + (secPick.length === SEC_N ? "" : " disabled") + ">" +
    (secPick.length === SEC_N ? "이 두 가지 가져가기" : secPick.length + "/" + SEC_N + " 골랐어요") + "</button>"; // prettier-ignore
  setH("secb", h);
}
secWin.addEventListener("click", function (e) {
  if (e.target.id === "secx") return setDisp(secWin, "none");
  var b = e.target.closest ? e.target.closest("button") : null;
  if (!b || !secCur) return;
  var id = b.getAttribute("data-id");
  if (id) {
    var i = secPick.indexOf(id);
    if (i >= 0) secPick.splice(i, 1);
    else {
      if (secPick.length >= SEC_N) secPick.shift(); /* 셋째를 누르면 먼저 고른 것과 바뀜 */
      secPick.push(id);
    }
    secDraw();
  } else if (b.id === "secok" && secPick.length === SEC_N && !secGot(secCur) && secAt(P.x, P.y) === secCur) {
    P.sec[secCur.z] = 2;
    secPick.forEach(function (q, k) {
      addItem(q, 1);
      fx.push({ x: P.x, y: P.y - 34 - k * 16, t: 2.4, s: "+ " + ITEMS[q].n, c: "#ffe9a8" });
    });
    pfx("lvup", secCur.x + 400, secCur.y + 300, {});
    secSync();
    setDisp(secWin, "none");
    saveNow(true);
  }
});
