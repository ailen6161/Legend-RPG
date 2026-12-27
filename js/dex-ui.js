"use strict";
/* ===== 도감 · 칭호 창 (B키 · 오른쪽 책 버튼): 펼친 책 모양. 기록 · 칭호 표는 js/dex.js =====
   왼쪽 = 목록, 오른쪽 = 고른 것 자세히(몬스터는 사는 곳 바닥 위에 그려 움직임). 못 만난 것은 검은 그림자.
   표지(dx_cover) · 버튼(dx_btn) 그림 = 유저 도서관 시트에서 자름 (tools/cut-dex.py) */
var DX_TABS = [
    ["mob", "몬스터"],
    ["boss", "보스"],
    ["wep", "무기"],
    ["arm", "방어구"],
    ["mat", "재료"],
    ["pet", "펫"],
    ["ttl", "칭호"],
  ],
  DXU = { tab: "mob", sel: {}, chip: {}, on: false, tm: 0, n: 0, sig: "" };
var dexEl = document.createElement("div");
dexEl.id = "dex";
dexEl.innerHTML =
  '<div id="dxtabs"></div><button class="wx" id="dxx" aria-label="닫기">×</button>' +
  '<div class="dxbk"><div class="dxpg dxl"><div id="dxhd"></div><div id="dxls"></div></div><div class="dxpg dxr" id="dxdt"></div></div>';
$("shop").parentNode.appendChild(dexEl);

/* ---------- 묶음: 어느 사냥터 · 보스에서 나오나 ---------- */
var DX_NM = {}; // 몬스터 이름 → 종류 (보스는 " · " 앞까지)
PET_L.concat(DX_BOSS).forEach(function (t) {
  DX_NM[MT[t].name.split(" · ")[0]] = t;
});
DX_NM["슬라임"] = "slime";
DX_NM["골렘"] = "golem1";
/* 아이템 → 몬스터 종류 또는 "pc" 빠칭코 · "sh" 상점과 여러 사냥터 · "rn" 룬 · "p" 물약 · "q" 보상 */
function dxSrc(id) {
  var it = ITEMS[id],
    f = String(it.from || ""),
    t = DX_NM[f.replace(/ \(.*\)$/, "")];
  if (t) return t;
  if (it.rn) return "rn";
  if (it.t === "p") return "p";
  if (f === "빠칭코") return "pc";
  if (f.indexOf("퀘스트") >= 0) return "q";
  return "sh";
}
var DX_SN = {
    sh: "상점 · 여러 사냥터",
    pc: "빠칭코",
    rn: "스킬 룬",
    p: "물약",
    q: "퀘스트 · 접속 보상",
  },
  /* 큰 지역 (이름, 몬스터 · 보스) — 목록을 이 묶음으로 나눔 */
  DX_RG = [
    ["초원", ["slime", "bslime", "rslime", "sking"]],
    ["고블린 숲", ["goblin", "gknife", "orc", "gbk"]],
    ["스켈레톤 던전", ["skel", "archer", "sgiant", "lich"]],
    ["골렘 유적", ["golem1", "golem2", "golem3", "boss"]],
    ["용암 지대", ["lslime", "lhound", "lbeast", "lgolem", "lgarg", "lreaper", "ldr"]],
    ["산", ["mboar", "mgoat", "mminer", "mspider", "myeti", "mgriff", "migiant"]],
    ["바다", ["ocrab", "ojelly", "opirate", "omaid", "oangler", "otrident", "okraken"]],
    ["천공의 섬", ["scloud", "sharpy", "streant", "swind", "sangel", "swyrm", "sdr"]],
    ["거꾸로 된 숲", ["fspore", "fvine", "fmoth", "froot", "fstag", "fscorp", "ftree"]],
    ["별빛 도서관", ["wghost", "wgolem", "wlibr", "wgrim", "wpanther", "wknight", "wbook"]],
    ["상점 · 여러 사냥터", ["sh"]],
    ["물약", ["p"]],
    ["스킬 룬", ["rn"]],
    ["퀘스트 · 접속 보상", ["q"]],
    ["빠칭코", ["pc"]],
  ],
  DX_RO = {}; // 몬스터 · 출처 → [지역 차례, 그 안의 차례]
DX_RG.forEach(function (r, i) {
  r[1].forEach(function (t, j) {
    DX_RO[t] = [i, j];
  });
});
function dxSrcName(s) {
  return DX_SN[s] || (MT[s].boss ? MT[s].name.split(" · ")[0] : MT[s].name);
}
/* 목록 L을 지역 묶음 [[이름, [열쇠…]], …]으로. f = 열쇠 → 몬스터 · 출처 */
function dxGroups(L, f) {
  var m = [];
  L.forEach(function (id) {
    var o = DX_RO[f(id)];
    (m[o[0]] = m[o[0]] || []).push([id, o[1]]);
  });
  return m
    .map(function (q, i) {
      q.sort(function (a, b) {
        return a[1] - b[1] || (ITEMS[a[0]] ? ITEMS[a[0]].r - ITEMS[b[0]].r : 0);
      });
      return [
        DX_RG[i][0],
        q.map(function (x) {
          return x[0];
        }),
      ];
    })
    .filter(Boolean);
}
function dxSelf(t) {
  return t;
}

/* ---------- 몬스터 그림 ---------- */
var DX_BG = {}; // 몬스터 → [바닥 그림, 가운데 x, 가운데 y]
/* 구역 (원점 o)에서 벽이 가장 적은 자리: 가운데부터 바깥으로 */
function dxSpot(o, w, h) {
  var best = [w / 2, h / 2],
    bs = 1e9;
  for (var r = 0; r < 420 && bs > 0; r += 70)
    for (var a = 0; a < (r ? 8 : 1); a++) {
      var x = w / 2 + Math.cos((a * Math.PI) / 4) * r,
        y = h / 2 + Math.sin((a * Math.PI) / 4) * r,
        n = r / 1000;
      for (var i = -2; i <= 2; i++)
        for (var j = -2; j <= 1; j++) if (blocked(o.x + x + i * 55, o.y + y + j * 40, 6)) n++;
      if (n < bs) {
        bs = n;
        best = [x, y];
      }
    }
  return best;
}
function dxBg(t) {
  if (DX_BG[t]) return DX_BG[t];
  var z = PET_Z[t],
    k = { a: "na", b: "nb", c: "nc", d: "nd" }[z] || z,
    B = {
      /* 보스는 자기 방 (js/boss-room.js) */
      sking: ["a", 522, 430],
      gbk: ["b", 464, 620],
      lich: ["c", 464, 560],
      boss: ["d", 596, 430],
      ldr: ["l", 528, 440],
      sdr: ["sd", 1040, 830],
      migiant: ["mb", 900, 1010],
      okraken: ["ob", 900, 760],
      ftree: ["fb", 900, 800],
      wbook: ["wx", 900, 760],
    }[t],
    im,
    c;
  if (B) {
    im = BRZ[B[0]].img;
    c = [B[1] + BR_M, B[2] + BR_M];
  } else if (FDZ[k]) {
    im = FDZ[k].img;
    c = dxSpot(FDZ[k], 1216, 1088);
  } else
    SKYG.concat(DFG).forEach(function (q) {
      if (q.k !== k) return;
      im = lzIm(DF_BG[k] || q.bg);
      c = dxSpot(q.o, DF_BG[k] ? DF_W : SKY_W, DF_BG[k] ? DF_H : SKY_H);
    });
  return (DX_BG[t] = [im, c ? c[0] : 0, c ? c[1] : 0, B ? BR_BG[B[0]] : ""]);
}
/* 보스 한 장 = [그림, x, y, 너비, 높이] */
function dxBossIm(t, tm) {
  var A, f;
  if (t === "sking") {
    A = IMG.sk_atlas;
    f = SKF.idle;
  } else if (t === "gbk") {
    A = IMG.gb_atlas;
    f = GBF["idle" + (Math.floor(tm / 160) % 8)];
  } else if (t === "lich") {
    A = IMG.lk_atlas;
    f = LKF["idle" + (Math.floor(tm / 220) % 4)];
  } else if (t === "ldr") {
    A = LZI.dr;
    f = LZ.dragon.frames[4];
  } else {
    var p = {
      migiant: ["ig_i", 2],
      okraken: ["kr_i", 5],
      sdr: ["sd_i", 3],
      ftree: ["tb_i", 4],
      wbook: ["bk_i", 4],
    }[t];
    A = IMG[p[0] + (Math.floor(tm / 260) % p[1])];
    return [A, 0, 0, A.naturalWidth || 1, A.naturalHeight || 1];
  }
  return [A, f[0], f[1], f[2], f[3]];
}
/* 캔버스에 몬스터 하나. z 배율, (ox, oy) 발끝. sil = 검은 그림자로 */
function dxPaint(cvs, t, z, ox, oy, o) {
  var x = cvs.getContext("2d"),
    im,
    s;
  o = o || {};
  x.imageSmoothingEnabled = false;
  if (MT[t].boss && t !== "boss") {
    im = dxBossIm(t, o.tm || 0);
    if (!imgOn(im[0]) || !im[0].complete || !im[0].naturalWidth) return;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.drawImage(
      im[0],
      im[1],
      im[2],
      im[3],
      im[4],
      ox - (im[3] * z) / 2,
      oy - im[4] * z,
      im[3] * z,
      im[4] * z,
    );
  } else {
    var m = petFake(t, 0, 0),
      g0 = g;
    m.vx = 3;
    s = 12 * z; /* 발끝 = 몬스터 자리에서 12 아래 */
    x.setTransform(z, 0, 0, z, ox, oy - s);
    g = x;
    try {
      eliteDraw0(m);
    } finally {
      g = g0;
    }
  }
  x.setTransform(1, 0, 0, 1, 0, 0);
}
function dxDark(cvs) {
  var x = cvs.getContext("2d");
  x.globalCompositeOperation = "source-in";
  x.fillStyle = "#4a3522";
  x.fillRect(0, 0, cvs.width, cvs.height);
  x.globalCompositeOperation = "source-over";
}
/* 만난 것: 그림 둘레에 흰 테두리 2칸 (유저 참고 사진 2026.12.26) */
var DXR = null;
function dxRim(cvs) {
  var W = cvs.width,
    H = cvs.height,
    x = cvs.getContext("2d"),
    q,
    i;
  if (!DXR) DXR = [document.createElement("canvas"), document.createElement("canvas")];
  DXR.forEach(function (c) {
    c.width = W;
    c.height = H;
    c.getContext("2d").drawImage(cvs, 0, 0);
  });
  q = DXR[1].getContext("2d");
  q.globalCompositeOperation = "source-in";
  q.fillStyle = "#fffdf2";
  q.fillRect(0, 0, W, H);
  x.clearRect(0, 0, W, H);
  for (i = 0; i < 8; i++) x.drawImage(DXR[1], [2, -2, 0, 0, 1, 1, -1, -1][i], [0, 0, 2, -2, 1, -1, 1, -1][i]);
  x.drawImage(DXR[0], 0, 0);
}
function dxLoad(t) {
  if (!MT[t].boss || t === "boss") plMob(t);
}
function dxH(t) {
  /* 그림 높이 (배율 정하기) */
  return MT[t].boss ? (t === "boss" ? 160 : dxBossIm(t, 0)[4] || 200) : (MT[t].th || 30) + 14;
}
function dxThumb(cvs, t) {
  var W = cvs.width,
    H = cvs.height,
    z = Math.min(1.9, (H - 14) / dxH(t));
  if (MT[t].boss && t !== "boss") z = Math.min(z, (W - 6) / (dxBossIm(t, 0)[3] || 1));
  cvs.width = W;
  dxPaint(cvs, t, z, W / 2, H - 6);
  if (dxK(t)) dxRim(cvs);
  else dxDark(cvs);
}
/* 오른쪽 그림 칸: 사는 곳 바닥 + 그림자 + 몬스터 */
var DXS = null; // 그림자(검은 것)용 도화지
function dxStage(cvs, t, k, tm) {
  var x = cvs.getContext("2d"),
    W = cvs.width,
    H = cvs.height,
    h = dxH(t),
    z = Math.max(0.55, Math.min(2.4, (H * 0.68) / h)),
    B = dxBg(t),
    bz = Math.min(2, Math.max(1, z)),
    fy = Math.round(H * 0.86),
    im = B[0],
    ok = k ? petOk(t) : dxK(t) > 0;
  if (MT[t].boss && t !== "boss") z = Math.min(z, (W * 0.86) / (dxBossIm(t, 0)[3] || 1));
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.imageSmoothingEnabled = false;
  x.fillStyle = B[3] || terTint(PET_Z[t]) || "#2c2620"; /* 새 지형은 물 · 허공 자리가 뚫려 있음 */
  x.fillRect(0, 0, W, H);
  if (im && imgOn(im) && im.complete && im.naturalWidth) {
    var w = W / bz,
      hh = H / bz,
      cx = B[1] || im.naturalWidth / 2,
      cy = B[2] || im.naturalHeight / 2;
    x.drawImage(im, Math.round(cx - w / 2), Math.round(cy - hh / 2), w, hh, 0, 0, W, H);
  }
  x.fillStyle = "rgba(20,12,6,.34)";
  x.beginPath();
  x.ellipse(
    W / 2,
    fy - 2,
    Math.min(W * 0.3, (MT[t].r || 14) * 1.5 * z),
    Math.max(5, (MT[t].r || 14) * 0.5 * z),
    0,
    0,
    6.28,
  );
  x.fill();
  if (!DXS) DXS = document.createElement("canvas");
  DXS.width = W;
  DXS.height = H;
  dxPaint(DXS, t, z, W / 2, fy, { tm: tm });
  if (!ok) {
    dxDark(DXS);
    x.globalAlpha = 0.92;
  } else if (k) petHue(DXS.getContext("2d"), 0, 0, W, H, PET_K[k].t);
  x.drawImage(DXS, 0, 0);
  x.globalAlpha = 1;
}

/* ---------- 목록 (왼쪽) ---------- */
function dxList() {
  var c = DXU.chip[DXU.tab];
  switch (DXU.tab) {
    case "mob":
    case "pet":
      return PET_L;
    case "boss":
      return DX_BOSS;
    case "wep":
      return DX_GEAR.filter(function (id) {
        var it = ITEMS[id];
        return it.t === "w" && (c === "all" || !it.cls || it.cls === c);
      });
    case "arm":
      return DX_GEAR.filter(function (id) {
        return ITEMS[id].t !== "w" && (c === "all" || ITEMS[id].slot === c);
      });
    case "mat":
      return DX_MAT.filter(function (id) {
        return (
          c === "all" ||
          (c === "rn" ? ITEMS[id].rn : c === "p" ? ITEMS[id].t === "p" : ITEMS[id].t === "m" && !ITEMS[id].rn)
        );
      });
  }
  return Object.keys(DXT);
}
function dxOk(tab, id) {
  return tab === "mob" || tab === "boss"
    ? dxK(id) > 0
    : tab === "pet"
      ? petOk(id)
      : tab === "ttl"
        ? !!P.dex.g[id]
        : !!P.dex.i[id];
}
function dxCnt(L) {
  var n = 0;
  L.forEach(function (id) {
    if (dxOk(DXU.tab, id)) n++;
  });
  return n;
}
function dxBar(a, b) {
  return '<div class="dxbar"><i style="width:' + Math.min(100, (a / b) * 100).toFixed(1) + '%"></i></div>';
}
function dxChips() {
  var C =
    DXU.tab === "wep"
      ? [["all", "전체"]].concat(
          ["war", "arc", "mag", "ass", "nec"].map(function (j) {
            return [j, j === "mag" ? "마법사 · 힐러" : j === "war" ? "검사 · 수호기사" : JOBS[j].n];
          }),
        )
      : DXU.tab === "arm"
        ? [["all", "전체"], ["head", "머리"], ["body", "몸통"], ["feet", "신발"], ["ring", "반지"], ["neck", "목걸이"]]
        : DXU.tab === "mat"
          ? [["all", "전체"], ["m", "재료"], ["rn", "스킬 룬"], ["p", "물약"]]
          : null; // prettier-ignore
  if (!C) return "";
  return (
    '<div class="dxch">' +
    C.map(function (q) {
      return (
        '<button data-ch="' +
        q[0] +
        '"' +
        (DXU.chip[DXU.tab] === q[0] ? ' class="on"' : "") +
        ">" +
        q[1] +
        "</button>"
      );
    }).join("") +
    "</div>"
  );
}
function dxItemCell(id) {
  var it = ITEMS[id],
    ok = P.dex.i[id];
  return (
    '<button class="dxi g' + it.r + (ok ? "" : " no") + (DXU.sel[DXU.tab] === id ? " sel" : "") + '" data-id="' + id + '" aria-label="' +
    (ok ? it.n : "아직 못 얻은 아이템") + '">' + iconHtml(it).replace("<img ", '<img loading="lazy" ') + (DX_NEW[id] ? "<u></u>" : "") + "</button>"
  ); // prettier-ignore
}
function dxMobCell(t) {
  var tab = DXU.tab,
    ok = dxOk(tab, t),
    bs = tab === "boss";
  return (
    '<button class="dxm' + (ok ? "" : " no") + (DXU.sel[tab] === t ? " sel" : "") + '" data-id="' + t + '"><canvas width="' +
    (bs ? 190 : 104) + '" height="' + (bs ? 124 : 96) + '"></canvas><b>' + (dxK(t) ? MT[t].name.split(" · ")[0] : "???") + "</b><small>" +
    (tab !== "pet" ? "Lv." + MT[t].lv : ok ? "길들임" : petCnt(t) + " / " + PET_N) + "</small>" +
    (tab !== "pet" && DX_NEW[t] ? "<u></u>" : "") + "</button>"
  ); // prettier-ignore
}
function dxHead(q) {
  return "<h4><span>" + q[0] + "</span><small>" + dxCnt(q[1]) + " / " + q[1].length + "</small></h4>";
}
function dxDraw() {
  var tab = DXU.tab,
    L = dxList(),
    n = dxCnt(L),
    h;
  if (!DXU.chip[tab]) DXU.chip[tab] = "all";
  $("dxtabs").innerHTML = DX_TABS.map(function (q) {
    var dot = q[0] === "ttl" && Object.keys(dxTNew).length;
    return (
      '<button data-tab="' +
      q[0] +
      '" class="t_' +
      q[0] +
      (q[0] === tab ? " on" : "") +
      '">' +
      q[1] +
      (dot ? "<u></u>" : "") +
      "</button>"
    );
  }).join("");
  $("dxhd").innerHTML =
    "<h3>" + DX_TABS.filter(function (q) { return q[0] === tab; })[0][1] + " <small>" + n + " / " + L.length + "</small></h3>" +
    dxBar(n, L.length) + dxChips(); // prettier-ignore
  if (tab === "boss") h = '<div class="dxgm bs">' + L.map(dxMobCell).join("") + "</div>";
  else if (tab === "mob" || tab === "pet")
    h = dxGroups(L, dxSelf)
      .map(function (q) {
        return dxHead(q) + '<div class="dxgm">' + q[1].map(dxMobCell).join("") + "</div>";
      })
      .join("");
  else if (tab === "ttl") {
    h = DX_T.map(function (q) {
      return (
        '<h4><span>' + q[0] + "</span></h4>" +
        q[1].map(function (t) {
          var ok = P.dex.g[t[0]];
          return (
            '<button class="dxt' + (ok ? "" : " no") + (DXU.sel.ttl === t[0] ? " sel" : "") + '" data-id="' + t[0] + '"><b class="tt' + t[2] + '">' +
            t[1] + "</b><small>" + t[3] + "</small>" + (P.dex.t === t[0] ? "<em>달고 있음</em>" : "") + (dxTNew[t[0]] ? "<u></u>" : "") + "</button>"
          );
        }).join("")
      );
    }).join(""); // prettier-ignore
  } else
    h = dxGroups(L, dxSrc)
      .map(function (q) {
        return (
          '<section style="contain-intrinsic-size:auto ' + (30 + Math.ceil(q[1].length / 7) * 58) + 'px">' + dxHead(q) +
          '<div class="dxgi">' + q[1].map(dxItemCell).join("") + "</div></section>"
        );
      })
      .join(""); // prettier-ignore
  $("dxls").innerHTML = h || '<p class="dxno">아직 아무것도 없어요.</p>';
  dxThumbs();
}
/* 그림을 이제 받기 시작한 몬스터가 있으니 몇 번 다시 */
var dxTh = [];
function dxThumbs() {
  dxTh.forEach(clearTimeout);
  var C = [].slice.call($("dxls").querySelectorAll("canvas"));
  if (!C.length) return;
  C.forEach(function (c) {
    dxThumb(c, c.parentNode.dataset.id); /* 쓰는 한 장만 받아짐 (IMG는 쓸 때 받음) */
  });
  dxTh = [250, 700, 1500, 3500].map(function (ms) {
    return setTimeout(function () {
      if (DXU.on)
        C.forEach(function (c) {
          dxThumb(c, c.parentNode.dataset.id);
        });
    }, ms);
  });
}

/* ---------- 자세히 (오른쪽) ---------- */
function dxRow(a, b) {
  return "<div><span>" + a + "</span><b>" + b + "</b></div>";
}
function dxChip(s) {
  /* 얻는 곳 단추: 몬스터 · 보스면 그 쪽으로 */
  return MT[s]
    ? '<button class="dxgo" data-go="' +
        (MT[s].boss ? "boss" : "mob") +
        ":" +
        s +
        '">' +
        dxSrcName(s) +
        " ›</button>"
    : "<b>" + dxSrcName(s) + "</b>";
}
function dxMobHtml(t) {
  var q = MT[t],
    ok = dxK(t) > 0,
    N = function (n) {
      return Math.round(n).toLocaleString();
    },
    drops = {},
    h;
  (DROPS[t] || []).forEach(function (d) {
    if (DX_GEAR.indexOf(d[0]) >= 0 || DX_MAT.indexOf(d[0]) >= 0) drops[d[0]] = 1;
  });
  DX_GEAR.concat(DX_MAT).forEach(function (id) {
    if (dxSrc(id) === t) drops[id] = 1;
  });
  drops = Object.keys(drops).sort(function (a, b) {
    return ITEMS[b].r - ITEMS[a].r;
  });
  h =
    '<canvas id="dxst" width="380" height="190"></canvas><h3>' + (ok ? q.name : "???") + "<small>Lv." + q.lv + "</small></h3>" +
    '<p class="dxd">' + (ok ? DX_D[t] : "아직 만난 적이 없어요. " + (q.boss ? "보스를 이기면" : "한 마리 잡으면") + " 이름과 이야기가 적혀요.") + "</p>" +
    '<div class="dxrw">' + dxRow("쓰러뜨린 수", N(dxK(t))) + dxRow("사는 곳", q.boss ? "보스 방" : QL_ZN[PET_Z[t]]) +
    (ok ? dxRow("체력", N(q.hp)) + dxRow("공격력", N(q.dmg)) : "") + "</div>"; // prettier-ignore
  if (!q.boss)
    h +=
      '<div class="dxpt"><span>펫 길들이기</span>' + dxBar(petCnt(t), PET_N) + "<b>" +
      (petOk(t) ? "완료" : petCnt(t) + " / " + PET_N) + "</b></div>"; // prettier-ignore
  if (drops.length)
    h +=
      "<h4><span>떨어뜨리는 것</span><small>" + dxHave(drops) + " / " + drops.length + '</small></h4><div class="dxgi sm">' +
      drops.map(dxItemCell).join("").replace(/ data-id="/g, ' data-it="') + "</div>"; // prettier-ignore
  return h;
}
function dxItHtml(id) {
  var it = ITEMS[id],
    ok = P.dex.i[id],
    s = dxSrc(id),
    ty =
      it.t === "w"
        ? "무기" + (it.cls ? " · " + clsName(it.cls) : "")
        : it.t === "p"
          ? "물약"
          : it.t === "m"
            ? it.rn
              ? "스킬 룬"
              : "재료"
            : (it.t === "a" ? "방어구" : "장신구") + " · " + SLOTN[it.slot];
  return (
    '<div class="dxbig g' + it.r + (ok ? "" : " no") + '">' + iconHtml(it) + "</div>" +
    "<h3>" + (ok ? it.n : "???") + '<small style="color:' + rcol(it.r) + '">' + GN[it.r] + "</small></h3>" +
    '<p class="dxty">' + ty + "</p>" +
    '<p class="dxd">' + (ok ? it.d || "" : "아직 얻은 적이 없어요.") + "</p>" +
    (ok && it.t !== "m" && it.t !== "p" ? '<div class="dxst">' + stTxt(it, id, 0) + "</div>" : "") +
    '<div class="dxfr"><span>얻는 곳</span>' + dxChip(s) + "</div>" +
    (it.pr ? '<div class="dxfr"><span>상점 값</span><b>' + it.pr.toLocaleString() + " G</b></div>" : "")
  ); // prettier-ignore
}
function dxPetHtml(t) {
  var ok = petOk(t);
  return (
    '<canvas id="dxst" width="380" height="190"></canvas><h3>' + (dxK(t) || ok ? MT[t].name : "???") + " 펫<small>" + QL_ZN[PET_Z[t]] + "</small></h3>" +
    (ok
      ? '<p class="dxd">어떤 모습으로 데리고 다닐까요? 같은 것을 한 번 더 누르면 돌려보내요.</p><div class="dxp2">' +
        ["a", "s"].map(function (k) {
          return (
            '<button class="' + k + (P.pet.e === t + ":" + k ? " on" : "") + '" data-pe="' + t + ":" + k + '"><b>' + PET_K[k].n +
            (P.pet.e === t + ":" + k ? " ✓" : "") + "</b><small>" +
            (k === "a" ? "초당 피해 " + Math.round(petDps(t)).toLocaleString() : "4초마다 체력 " + (petHeal(t) * 100).toFixed(1).replace(/\.0$/, "") + "% 회복") +
            "</small></button>"
          );
        }).join("") + "</div>"
      : '<p class="dxd">' + PET_N + "마리를 잡으면 길들일 수 있어요. 야영지의 펫 조련사가 도와줘요.</p>" +
        '<div class="dxpt"><span>지금까지</span>' + dxBar(petCnt(t), PET_N) + "<b>" + petCnt(t) + " / " + PET_N + "</b></div>" +
        '<div class="dxfr"><span>몬스터</span>' + dxChip(t) + "</div>")
  ); // prettier-ignore
}
function dxTtHtml(k) {
  var t = DXT[k],
    ok = P.dex.g[k],
    v = Math.min(t[5], Math.floor(t[4]())),
    on = P.dex.t === k;
  return (
    '<div class="dxme"><b class="tt' + t[2] + '">' + t[1] + "</b><span>" + myName.replace(/[<>&]/g, "") + '</span><img src="' +
    (P.job ? SPR["ch_" + evCh() + "_front"] : SPR.leo_front) + '" alt=""></div>' +
    "<h3>" + t[1] + "<small>" + ["", "흔한 칭호", "좋은 칭호", "귀한 칭호", "아주 드문 칭호"][t[2]] + "</small></h3>" +
    '<p class="dxd">' + t[3] + "</p>" +
    '<div class="dxpt"><span>' + (ok ? "이룸" : "지금까지") + "</span>" + dxBar(ok ? 1 : v, ok ? 1 : t[5]) + "<b>" +
    (ok ? "완료" : v.toLocaleString() + " / " + t[5].toLocaleString()) + "</b></div>" +
    (ok ? '<button class="dxeq' + (on ? " on" : "") + '" data-tt="' + k + '">' + (on ? "칭호 떼기" : "이 칭호 달기") + "</button>" : "") +
    '<p class="dxno">칭호는 이름 위에 보여요. 다른 친구 화면에도 보여요.</p>'
  ); // prettier-ignore
}
function dxDetail() {
  var tab = DXU.tab,
    id = DXU.sel[tab],
    d = $("dxdt");
  if (!id) {
    d.innerHTML = dxHome();
    return;
  }
  d.innerHTML =
    tab === "mob" || tab === "boss"
      ? dxMobHtml(id)
      : tab === "pet"
        ? dxPetHtml(id)
        : tab === "ttl"
          ? dxTtHtml(id)
          : dxItHtml(id);
  d.scrollTop = 0;
  if (tab === "mob" || tab === "boss" || tab === "pet") dxLoad(id);
  DXU.n = 0;
  dxTick();
}
/* 아무것도 안 골랐을 때: 모험 기록 한눈에 */
function dxHome() {
  var R = [
      ["몬스터", dxMobN(PET_L), PET_L.length],
      ["보스", dxMobN(DX_BOSS), DX_BOSS.length],
      ["장비", dxHave(DX_GEAR), DX_GEAR.length],
      ["재료", dxHave(DX_MAT), DX_MAT.length],
      ["펫", dxPetN(), PET_L.length],
      ["칭호", Object.keys(P.dex.g).length, Object.keys(DXT).length],
    ],
    a = 0;
  R.forEach(function (r) {
    a += r[1] / r[2] / R.length;
  });
  return (
    '<div class="dxhm"><h3>모험 기록</h3><p class="dxpc"><b>' + (a * 100).toFixed(1) + "%</b> 채웠어요</p>" +
    R.map(function (r) {
      return '<div class="dxpt"><span>' + r[0] + "</span>" + dxBar(r[1], r[2]) + "<b>" + r[1] + " / " + r[2] + "</b></div>";
    }).join("") +
    '<p class="dxd">지금까지 몬스터 ' + dxKills(PET_L).toLocaleString() + "마리, 보스 " + dxKills(DX_BOSS).toLocaleString() + "번을 쓰러뜨렸어요.</p>" +
    '<p class="dxno">왼쪽에서 하나를 눌러 보세요.</p></div>'
  ); // prettier-ignore
}

/* ---------- 열기 · 누르기 ---------- */
function dxTick() {
  var c = $("dxst"),
    id = DXU.sel[DXU.tab];
  if (!DXU.on || !c || !id) return;
  /* 펫은 공격형 · 지원형 색을 번갈아 (데리고 다니는 중이면 그 색) */
  var k =
    DXU.tab === "pet"
      ? petParse(P.pet.e) && petParse(P.pet.e).t === id
        ? petParse(P.pet.e).k
        : Math.floor(DXU.n / 20) % 2
          ? "s"
          : "a"
      : "";
  DXU.n++;
  dxStage(c, id, k, performance.now());
}
function dexToggle(on) {
  if (on === undefined) on = !DXU.on;
  if (on && !started) return;
  DXU.on = on;
  setDisp(dexEl, on ? "block" : "none");
  clearInterval(DXU.tm);
  dxTh.forEach(clearTimeout);
  if (!on) return;
  if (!DXU.chip.wep) DXU.chip.wep = P.job ? wJob(P.job) : "all";
  if (Object.keys(dxTNew).length) DXU.tab = "ttl";
  dxDraw();
  dxDetail();
  DXU.tm = setInterval(dxTick, 110);
}
function dxPick(tab, id) {
  var same = DXU.tab === tab;
  DXU.tab = tab;
  DXU.sel[tab] = id;
  delete DX_NEW[id];
  if (tab === "ttl") {
    delete dxTNew[id];
    dxBadge();
  }
  if (!same) {
    if (id && (tab === "wep" || tab === "arm" || tab === "mat")) DXU.chip[tab] = "all";
    dxDraw();
    var e = $("dxls").querySelector(".sel");
    if (e) e.scrollIntoView({ block: "center" });
  } else
    [].forEach.call($("dxls").querySelectorAll("[data-id]"), function (b) {
      b.classList.toggle("sel", b.dataset.id === id);
      if (b.dataset.id === id && b.querySelector("u")) b.querySelector("u").remove();
    });
  dxDetail();
}
function dxBadge() {
  var n = Object.keys(dxTNew).length,
    b = $("dexbtn");
  b.classList.toggle("has", n > 0);
  b.querySelector("em").textContent = n > 9 ? "9+" : n || "";
}
$("dexbtn").addEventListener("click", function () {
  this.blur();
  dexToggle();
});
dexEl.addEventListener("click", function (e) {
  var b = e.target.closest("button");
  if (!b) return;
  b.blur();
  if (b.id === "dxx") return dexToggle(false);
  var d = b.dataset;
  if (d.tab) {
    if (DXU.tab === "ttl" && d.tab !== "ttl") {
      dxTNew = {};
      dxBadge();
    }
    DXU.tab = d.tab;
    dxDraw();
    dxDetail();
    $("dxls").scrollTop = 0;
  } else if (d.ch) {
    DXU.chip[DXU.tab] = d.ch;
    dxDraw();
    $("dxls").scrollTop = 0;
  } else if (d.id) dxPick(DXU.tab, d.id);
  else if (d.go) dxPick(d.go.split(":")[0], d.go.split(":")[1]);
  else if (d.it)
    dxPick(
      ITEMS[d.it].t === "w" ? "wep" : ITEMS[d.it].t === "m" || ITEMS[d.it].t === "p" ? "mat" : "arm",
      d.it,
    );
  else if (d.pe) {
    P.pet.e = P.pet.e === d.pe ? "" : d.pe;
    saveNow(true);
    dxDetail();
  } else if (d.tt) {
    P.dex.t = P.dex.t === d.tt ? "" : d.tt;
    saveNow(true);
    dxDraw();
    dxDetail();
  }
});
/* 내 정보 창 이름 아래에 칭호 (누르면 도감 칭호 쪽) */
(function () {
  var h0 = ciHtml;
  ciHtml = function () {
    var t = DXT[P.dex.t];
    return h0().replace(
      "</b><span>Lv.",
      '</b><button id="cittl" class="tt' +
        (t ? t[2] : 0) +
        '">' +
        (t ? t[1] : "칭호 달기") +
        "</button><span>Lv.",
    );
  };
  $("cibody").addEventListener("click", function (e) {
    if (e.target.id !== "cittl") return;
    toggleInfo(false);
    DXU.tab = "ttl";
    DXU.sel.ttl = P.dex.t || "";
    dexToggle(true);
  });
})();
