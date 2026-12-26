"use strict";
var DV_BEXT = []; /* 나중 파일이 붙이는 보스 줄 (boss-df.js) — DV_B와 같은 모양 */
/* 개발자 모드 창 (닉네임 개발자 + 비밀번호일 때만, DEV_OK) (core.js에서 옮김: core.js 바로 다음에 로드) */
/* ===== 개발자 모드 (F2 · 백틱(`) · 구역 표시줄 5번 탭) ===== */
(function () {
  var st = document.createElement("style");
  st.textContent =
    '#dev{display:none;position:fixed;right:8px;top:8px;bottom:8px;width:min(340px,94vw);z-index:90;overflow:auto;background:rgba(14,18,22,.94);color:#dfe8ee;border:2px solid #3fd0e8;border-radius:8px;padding:10px;font:12px "DungGeunMo",sans-serif}#dev h3{margin:0 0 6px;font-size:14px;color:#7fe8ff;display:flex;justify-content:space-between}#dev h4{margin:10px 0 4px;font-size:12px;color:#ffd84d;border-top:1px solid #35444d;padding-top:6px}#dev button,#dev select,#dev input{font:inherit;color:#fff;background:#26343c;border:1px solid #4f6672;border-radius:4px;padding:4px 7px;margin:2px 2px 2px 0;cursor:pointer}#dev button:hover{background:#34505c}#dev button.on{background:#1b8aa0;border-color:#7fe8ff}#dev input{width:64px;cursor:text}#dev select{max-width:100%}#dev small{opacity:.7;display:block;margin-top:6px}#dev .dvsub{margin:6px 0 2px;color:#9fd6e6}#dev .dvt{color:#ffb27a}#dev .dvrow{display:flex;flex-wrap:wrap}#dev .dvrow button{padding:3px 6px}#dev select[size]{width:100%;background:#162026}' +
    "#dev .dvtop{position:sticky;top:-10px;z-index:2;background:#0e1216;margin:-10px -10px 0;padding:10px 10px 6px;border-bottom:1px solid #35444d}#dev .dvtabs{display:flex;gap:3px;margin-top:4px}#dev .dvtabs button{flex:1;padding:7px 0;margin:0}" +
    "#dev [data-tab]{display:none}#dev [data-tab].on{display:block}#dev #dvq{width:100%;box-sizing:border-box;padding:8px;font-size:13px;margin:8px 0 4px;background:#162026}#dev .dvgo{display:flex;width:100%;gap:8px;align-items:center;text-align:left;margin:2px 0;padding:7px 8px}" +
    "#dev .dvgo b{flex:0 0 62px;color:#9fd6e6;font-weight:400}#dev .dvgo span{flex:1}#dev .dvgo i{font-style:normal;opacity:.65;font-size:11px}#dev .dvgo.bs{border-color:#a8763a;background:#33291d}#dev .dvgo.bs b{color:#ffcf7a}#dev .dvgo.here{border-color:#7fe8ff;box-shadow:inset 3px 0 #7fe8ff}" +
    "#dev .dvnx{display:flex;gap:4px}#dev .dvnx button{flex:1;margin:4px 0;padding:8px 4px}#dev .dvbc{border:1px solid #35444d;border-radius:6px;padding:7px;margin:6px 0}#dev .dvbc.here{border-color:#7fe8ff}#dev .dvbc>div:first-child{display:flex;justify-content:space-between;margin-bottom:4px}#dev .dvbc summary{cursor:pointer;color:#9fd6e6;padding:5px 0 2px}";
  document.head.appendChild(st);
  var el = document.createElement("div");
  el.id = "dev";
  document.body.appendChild(el);
  var open = false;
  function mk(id, label) {
    return '<button data-d="' + id + '">' + label + "</button>";
  }
  /* 아이템 지급: 등급 · 종류로 거른 목록 (아이템이 많아서 한 줄로 내려 찾기 어려움 → 유저 요청) */
  var dvR = 0 /* 0 = 모든 등급 */,
    dvT = "" /* "" 모든 종류 · w 무기 · a 방어구 · x 장신구 · m 재료 · p 물약 */,
    DV_T = [
      ["", "전체"],
      ["w", "무기"],
      ["a", "방어구"],
      ["x", "장신구"],
      ["m", "재료"],
      ["p", "물약"],
    ],
    /* 거점: 사냥터·보스방이 아닌 곳 */
    DV_HUB = [
      [900, 2300, "마을 광장"],
      [16250, 870, "차원의 유적"] /* dim-ruins.js DR_IN */,
      [2528, 3880, "용암 입구"],
      [2528, 3640, "성화 제단"],
      [317, 3563, "음식점"],
      [14344, 1700, "결투장"] /* duel.js DWX+544, DWY+600 */,
    ],
    /* 보스: 소환·분노·처치 + 패턴 강제 (힘 = 패턴 글자를 받는 함수) */
    DV_B = [
      {
        t: "sking",
        go: [1050, 436],
        p: [
          ["j", "점프"],
          ["d", "돌진"],
          ["b", "잠복"],
          ["t", "던지기"],
        ],
        f: function (c) {
          skForce = c;
        },
        clr: function () {
          skClear();
        },
      },
      {
        t: "gbk",
        go: [2256, 1560],
        p: [
          ["c", "내려찍기"],
          ["d", "돌진"],
          ["r", "함성"],
          ["a", "도끼"],
        ],
        f: function (c) {
          gbForce = c;
        },
        clr: function () {
          gbClear();
        },
        min: "gbmin",
      },
      {
        t: "lich",
        go: [3248, 1560],
        p: [
          ["b", "다크 볼트"],
          ["e", "뼈 폭발"],
          ["s", "해골 소환"],
          ["c", "마법진"],
        ],
        f: function (c) {
          lkForce = c;
        },
        clr: function () {
          lkClear();
        },
        min: "skmin",
      },
      {
        t: "boss",
        go: [5100, 420],
        p: [
          ["w1", "내려찍기"],
          ["w2", "큰 내려찍기"],
          ["w3", "지진"],
          ["w4", "대지 가르기"],
        ],
        f: function (c, m) {
          /* bossAI(core.js): w1·w4는 바로 그 동작, w2·w3은 쿨타임을 비움(w3은 시작할 때 지진 자리를 만듦) */
          m.st = "idle";
          if (c === "w2") m.cd2 = 0;
          else if (c === "w3") {
            m.cd2 = Math.max(m.cd2, 2);
            m.cd3 = 0;
          } else {
            m.st = c;
            m.tT = m.tm = 1.1;
          }
        },
        clr: function () {
          quakes.length = 0;
        },
      },
      {
        t: "ldr",
        go: [2528, 2860],
        p: [
          ["stomp", "밟기"],
          ["tail", "꼬리"],
          ["bite", "물기(평타)"],
          ["breath", "브레스"],
          ["blast", "화염 폭발"],
          ["meteor", "유성우"],
          ["burrow", "잠복"],
          ["fly", "비행 돌진"],
          ["egg", "알 낳기"],
          ["hatch", "알 즉시 부화"],
        ],
        f: function (c) {
          if (c === "hatch") {
            mobs.forEach(function (q) {
              if (q.type === "ldegg") q.wind = Math.max(q.wind || 0, LD_EGG_T - 0.05);
            });
            return;
          }
          if (lzD && !lzD.dead) {
            lzD.want = c;
            lzD.cd = 0;
            lzD.sure = 1;
          }
        },
        clr: function () {
          ldClearMin();
          if (lzD) lzD.pools = [];
        },
        min: "ldegg",
      },
      {
        t: "sdr",
        go: null /* SD_IN (boss-sky.js) */,
        p: [
          ["claw", "날개 베기"],
          ["beam", "빛의 숨결"],
          ["seal", "별의 봉인"],
          ["spike", "수정 가시"],
          ["pill", "빛기둥 비"],
          ["dive", "회전 돌진"],
          ["judg", "천상의 심판"],
        ],
        f: function (c) {
          sdForce = c;
          var m = sdBossAlive();
          if (m) m.gcd = 0;
        },
        clr: function () {
          sdZ.length = 0;
        },
      },
    ];
  /* ----- 이동 (유저 2026.12.23 "사냥터 이동이랑 보스방 이동 너무 불편함"): 사냥터 + 보스방을 레벨 순서 한 줄로, 이름·몬스터·레벨로 찾기 ----- */
  var dvTab = "go",
    dvG = "" /* 지역 거르기 */,
    dvQ = "" /* 찾는 말 */,
    dvPl = [] /* 모든 자리 {n, x, y, lv, to, g, mon, z, bt} */,
    dvHub = [],
    DV_G = [
      ["", "전체"],
      ["old", "~240"],
      ["l", "용암"],
      ["m", "산"],
      ["o", "바다"],
      ["s", "천공"],
      ["f", "숲"],
      ["w", "도서관"],
      ["b", "👑 보스"],
    ],
    DV_RK = "legendrpg_devrec";
  function dvZone(x, y) {
    var r = null;
    ZONES.forEach(function (z) {
      if (x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h && (!r || z.w * z.h < r.w * r.h)) r = z;
    });
    return r;
  }
  function dvBosses() {
    return DV_B.concat(DV_BEXT)
      .map(function (B) {
        var go = B.go || (B.t === "sdr" ? [SD_IN.x, SD_IN.y] : null);
        return { B: B, go: go, lv: MT[B.t].lv, n: MT[B.t].name.split(" · ")[0] };
      })
      .sort(function (a, b) {
        return a.lv - b.lv;
      });
  }
  function dvPlaces() {
    var L = [];
    function add(n, x, y, lv, to, g, mt) {
      var z = dvZone(x, y),
        mon = mt ? [MT[mt].name] : [];
      if (!mt && z)
        for (var k in MT) {
          var q = SZ[MT[k].z];
          if (!MT[k].boss && q && dvZone(q.x + q.w / 2, q.y + q.h / 2) === z) mon.push(MT[k].name);
        }
      L.push({ n: n, x: x, y: y, lv: lv, to: to, g: g, z: z, mon: mon[0] || "" });
    }
    ZDEST.forEach(function (d) {
      var m = /^Lv\.(\d+)~(\d+)$/.exec(d.r);
      if (m) add(d.n, d.x, d.y, +m[1], +m[2], "old");
    });
    LVG.forEach(function (v) {
      add(v.n, v.o.x + 120, v.o.y + 420, v.lv, v.to, "l", v.mt);
    });
    DFG.forEach(function (v) {
      add(v.n, v.o.x + DF_IN.x, v.o.y + DF_IN.y, v.lv, v.to || v.lv + 29, v.d, v.mt);
    });
    SKYG.forEach(function (v) {
      add(v.n, v.o.x + SKY_IN.x, v.o.y + SKY_IN.y, v.lv, v.to, "s", v.mt);
    });
    dvBosses().forEach(function (b) {
      if (b.go)
        L.push({
          n: b.n,
          x: b.go[0],
          y: b.go[1],
          lv: b.lv,
          to: b.lv,
          g: "b",
          z: dvZone(b.go[0], b.go[1]),
          mon: "보스방",
          bt: b.B.t,
        });
    });
    L.sort(function (a, b) {
      return a.lv - b.lv || (a.bt ? 1 : 0) - (b.bt ? 1 : 0);
    });
    dvPl = L;
    dvHub = DV_HUB.concat(
      DFH.map(function (H) {
        return [H.inPt.x, H.inPt.y, H.n.split(" · ")[0].replace("천공의 섬", "천공") + " 입구"];
      }),
      SEC_R.map(function (R) {
        return [R.x + 400, R.y + 536, R.n];
      }),
    );
  }
  function dvHere() {
    var z = dvZone(P.x, P.y);
    for (var i = 0; i < dvPl.length; i++) if (z && dvPl[i].z === z) return i;
    return -1;
  }
  /* 찾기: 숫자면 그 레벨이 들어가는 곳(없으면 가까운 레벨 3곳), 글자면 이름·몬스터 */
  function dvFound() {
    var q = dvQ.replace(/\s/g, "").replace(/^lv\.?/i, ""),
      ix = dvPl.map(function (p, i) {
        return i;
      });
    if (/^\d+$/.test(q)) {
      var n = +q,
        far = function (i) {
          var p = dvPl[i];
          return n < p.lv ? p.lv - n : n > p.to ? n - p.to : 0;
        },
        hit = ix.filter(function (i) {
          return !far(i);
        });
      return hit.length
        ? hit
        : ix
            .sort(function (a, b) {
              return far(a) - far(b);
            })
            .slice(0, 3);
    }
    if (q)
      return ix.filter(function (i) {
        return (dvPl[i].n + dvPl[i].mon).replace(/\s/g, "").indexOf(q) >= 0;
      });
    return ix.filter(function (i) {
      return !dvG || dvPl[i].g === dvG;
    });
  }
  function dvRec() {
    try {
      return JSON.parse(ls(DV_RK) || "[]").filter(function (n) {
        return dvByName(n);
      });
    } catch (e) {
      return [];
    }
  }
  function dvByName(n) {
    for (var i = 0; i < dvPl.length; i++) if (dvPl[i].n === n) return dvPl[i];
    return null;
  }
  function dvGoList() {
    var here = dvHere(),
      F = dvFound();
    return (
      F.map(function (i) {
        var p = dvPl[i];
        return (
          '<button class="dvgo' +
          (p.bt ? " bs" : "") +
          (i === here ? " here" : "") +
          '" data-d="go:' +
          i +
          '"><b>' +
          (p.bt ? "👑 " + p.lv : p.lv + "~" + p.to) +
          "</b><span>" +
          p.n +
          "</span><i>" +
          (i === here ? "지금 여기" : p.mon) +
          "</i></button>"
        );
      }).join("") || '<div class="dvsub">찾는 곳이 없어요</div>'
    );
  }
  function dvGoHtml() {
    var rec = dvRec();
    return (
      '<input id="dvq" type="search" placeholder="🔍 이름 · 몬스터 · 레벨 (Enter = 맨 위로 이동)" autocomplete="off" value="' +
      dvQ.replace(/[&<>"]/g, "") +
      '"><div class="dvnx">' +
      mk("prev", "◀ 이전 사냥터") +
      mk("next", "다음 사냥터 ▶") +
      "</div>" +
      (rec.length
        ? '<div class="dvsub">최근</div><div class="dvrow">' +
          rec
            .map(function (n) {
              return mk("rec:" + n, (dvByName(n).bt ? "👑 " : "") + n);
            })
            .join("") +
          "</div>"
        : "") +
      '<div class="dvsub">거점</div><div class="dvrow">' +
      dvHub
        .map(function (h, i) {
          return mk("hub:" + i, h[2]);
        })
        .join("") +
      '</div><div class="dvsub">사냥터 · 보스방</div><div class="dvrow">' +
      DV_G.map(function (g) {
        return (
          '<button data-d="gf:' + g[0] + '" class="' + (dvG === g[0] ? "on" : "") + '">' + g[1] + "</button>"
        );
      }).join("") +
      '</div><div id="dvgl">' +
      dvGoList() +
      "</div>"
    );
  }
  function dvMove(x, y, n, keep) {
    P.sit = null;
    P.asc = null;
    teleport(x, y, n);
    if (!keep) {
      var r = dvRec().filter(function (q) {
        return q !== n;
      });
      r.unshift(n);
      ls(DV_RK, JSON.stringify(r.slice(0, 5)));
    }
    if (innerWidth < 760) toggle(); /* 좁은 화면은 창이 게임을 가리니 닫음 */
    else sec("go", dvGoHtml());
  }
  function dvGo(i) {
    var p = dvPl[i];
    if (p) dvMove(p.x, p.y, p.n);
  }
  /* 이전·다음 사냥터 (보스방은 건너뜀). 사냥터 밖이면 내 레벨에 맞는 곳부터 */
  function dvStep(d) {
    var F = dvPl.filter(function (p) {
        return !p.bt;
      }),
      h = dvHere(),
      p = null,
      k;
    if (h >= 0 && !dvPl[h].bt) {
      k = F.indexOf(dvPl[h]) + d;
      p = F[(k + F.length) % F.length];
    } else {
      var lv = h >= 0 ? dvPl[h].lv : P.lv;
      for (k = 0; k < F.length; k++) if (F[k].lv <= lv) p = F[k];
      if (h >= 0 && d > 0) p = F[Math.min(F.length - 1, F.indexOf(p) + 1)];
      p = p || F[0];
    }
    dvGo(dvPl.indexOf(p));
  }
  function sec(t, h) {
    var e = el.querySelector('[data-s="' + t + '"]');
    if (e) e.innerHTML = h;
  }
  /* ----- 보스 탭 ----- */
  function dvBossSt(t) {
    var m = bOf(t);
    if (m) return "살아 있음 " + Math.ceil((m.hp / m.max) * 100) + "%";
    return bossLeft(t) ? '<span class="dvt">' + bossLeftTxt(t).at + " 등장</span>" : "없음";
  }
  function dvBossHtml() {
    var z = dvZone(P.x, P.y);
    return (
      dvBosses()
        .map(function (b) {
          var B = b.B,
            here = b.go && z && dvZone(b.go[0], b.go[1]) === z;
          return (
            '<div class="dvbc' +
            (here ? " here" : "") +
            '"><div><span>👑 ' +
            b.n +
            " Lv." +
            b.lv +
            '</span><span data-bst="' +
            B.t +
            '">' +
            dvBossSt(B.t) +
            "</span></div>" +
            mk("bg:" + B.t, "보스방으로") +
            mk("bsg:" + B.t, "소환하고 이동") +
            mk("bs:" + B.t, "소환만") +
            "<details" +
            (here ? " open" : "") +
            "><summary>체력 · 패턴</summary>" +
            mk("bh:" + B.t, "체력 49%") +
            mk("bk:" + B.t, "처치") +
            B.p
              .map(function (q) {
                return mk("bp:" + B.t + ":" + q[0], q[1]);
              })
              .join("") +
            "</details></div>"
          );
        })
        .join("") + mk("bclr", "보스 재등장 기록 지우기 (바로 다시 생김)")
    );
  }
  function dvBossGo(t) {
    dvBosses().forEach(function (b) {
      if (b.B.t === t && b.go) dvMove(b.go[0], b.go[1], b.n);
    });
    sec("boss", dvBossHtml());
  }
  /* 쿨타임 초기화 (유저 2026.12.23): Q·E·R·기본 공격 */
  function dvCd() {
    P.cd = P.sk = P.sk2 = P.sk3 = 0;
    fx.push({ x: P.x, y: P.y - 40, t: 0.9, s: "쿨타임 초기화", c: "#7fe8ff" });
  }
  /* 쿨타임 없음: 0.25초보다 길게 안 남게 (0이면 누르고 있을 때 한 프레임마다 나감) */
  var _dvUp = update;
  update = function (dt) {
    _dvUp(dt);
    if (!DEV.nocd || !DEV_OK) return;
    if (P.sk > 0.25) P.sk = 0.25;
    if (P.sk2 > 0.25) P.sk2 = 0.25;
    if (P.sk3 > 0.25) P.sk3 = 0.25;
  };
  function dvList() {
    return Object.keys(ITEMS)
      .filter(function (k) {
        var it = ITEMS[k];
        return (!dvR || it.r === dvR) && (!dvT || it.t === dvT);
      })
      .sort(function (a, b) {
        var A = ITEMS[a],
          B = ITEMS[b];
        return (A.t < B.t ? -1 : A.t > B.t ? 1 : 0) || B.r - A.r || (A.n < B.n ? -1 : 1);
      });
  }
  function dvItems() {
    var ids = dvList(),
      tn = { w: "무기", a: "방어구", x: "장신구", m: "재료", p: "물약" };
    return (
      '<div class="dvrow">' +
      [0, 1, 2, 3, 4, 5, 6]
        .map(function (r) {
          return (
            '<button data-d="r' +
            r +
            '" class="' +
            (dvR === r ? "on" : "") +
            '"' +
            (r > 1 ? ' style="color:' + rcol(r) + '"' : "") +
            ">" +
            (r ? GN[r] : "전체") +
            "</button>"
          );
        })
        .join("") +
      '</div><div class="dvrow">' +
      DV_T.map(function (t) {
        return (
          '<button data-d="y' + t[0] + '" class="' + (dvT === t[0] ? "on" : "") + '">' + t[1] + "</button>"
        );
      }).join("") +
      '</div><select id="dvit" size="7">' +
      (ids.length
        ? ids
            .map(function (k, i) {
              var it = ITEMS[k];
              return (
                '<option value="' +
                k +
                '"' +
                (i ? "" : " selected") +
                ">[" +
                GN[it.r] +
                "] " +
                (dvT ? "" : tn[it.t] + " · ") +
                it.n +
                "</option>"
              );
            })
            .join("")
        : "<option disabled>없음</option>") +
      '</select><br>개수 <input id="dvn" type="number" min="1" max="999" value="1">' +
      mk("give", "고른 것 지급") +
      mk("giveall", "목록 전종 지급 (" + ids.length + "종)") +
      "<br>" +
      mk("givepot", "물약 전종 지급") +
      mk("givemat", "재료 전종 지급") +
      "<small>목록 전종: 장비는 1개씩, 재료·물약은 위 개수만큼</small>"
    );
  }
  function tab(k, h) {
    return '<div data-tab="' + k + '" data-s="' + k + '">' + h + "</div>";
  }
  function build() {
    dvPlaces();
    el.innerHTML =
      '<div class="dvtop"><h3><span>🛠 개발자 모드</span><button data-d="close">✕</button></h3>' +
      mk("cd", "쿨타임 초기화 (F3)") +
      mk("nocd", "쿨타임 없음") +
      mk("heal", "회복") +
      mk("god", "무적") +
      mk("ohk", "한방") +
      mk("spd", "이동 x2") +
      '<div class="dvtabs">' +
      [
        ["go", "이동"],
        ["boss", "보스"],
        ["me", "내 캐릭터"],
        ["item", "아이템"],
        ["pl", "플레이어"],
      ]
        .map(function (t) {
          return '<button data-d="tab:' + t[0] + '">' + t[1] + "</button>";
        })
        .join("") +
      "</div></div>" +
      tab("go", dvGoHtml()) +
      tab("boss", dvBossHtml()) +
      tab(
        "me",
        '<h4>레벨 / 골드</h4><input id="dvlv" type="number" min="1" max="' +
          LV_MAX +
          '" value="' +
          P.lv +
          '">' +
          mk("setlv", "레벨 설정") +
          "<br>" +
          mk("g1", "+1만 G") +
          mk("g2", "+100만 G") +
          mk("g3", "골드 0") +
          '<h4>직업</h4><select id="dvjob">' +
          Object.keys(JOBS)
            .map(function (k) {
              return (
                '<option value="' + k + '"' + (k === P.job ? " selected" : "") + ">" + JOBS[k].n + "</option>"
              );
            })
            .join("") +
          "</select>" +
          mk("setjob", "직업 변경") +
          mk("nojob", "직업 해제") +
          mk("evo", "진화 켜기/끄기") +
          "<h4>기타</h4>" +
          mk("story", "프롤로그 보기") +
          mk("mobs", "필드 몬스터 전부 처치") +
          "<h4>시각 (내 화면만)</h4>" +
          [
            ["", "지금 시각"],
            [5.2, "새벽"],
            [7, "아침"],
            [13, "낮"],
            [18.7, "저녁"],
            [22, "밤"],
          ]
            .map(function (t) {
              return mk("sun:" + t[0], t[1]);
            })
            .join("") +
          "<small>단축키: F2 / ` 창 열기 · F3 쿨타임 초기화 · 모바일: 설정(⚙) → 개발자 창</small>",
      ) +
      tab("pl", '<h4>플레이어 관리</h4><div id="dvpl"></div>') +
      /* 아이템 목록은 플레이어 탭에서도 씀 (고른 것을 대상에게) */
      '<div data-tab="item pl"><h4>아이템 지급</h4><div id="dvitems">' +
      dvItems() +
      "</div></div>";
    dvaRender();
    dvaCheck();
    showTab();
    refresh();
  }
  function showTab() {
    el.querySelectorAll("[data-tab]").forEach(function (e) {
      e.classList.toggle("on", e.getAttribute("data-tab").split(" ").indexOf(dvTab) >= 0);
    });
    el.querySelectorAll(".dvtabs button").forEach(function (b) {
      b.classList.toggle("on", b.getAttribute("data-d") === "tab:" + dvTab);
    });
  }
  function refresh() {
    ["god", "ohk", "nocd"].forEach(function (k) {
      var b = el.querySelector('[data-d="' + k + '"]');
      if (b) b.classList.toggle("on", DEV[k]);
    });
    var b = el.querySelector('[data-d="spd"]');
    if (b) b.classList.toggle("on", DEV.spd > 1);
  }
  function toggle() {
    if (!DEV_OK) return;
    open = !open;
    el.style.display = open ? "block" : "none";
    if (open) build();
  }
  function bOf(t) {
    for (var i = 0; i < mobs.length; i++) if (mobs[i].type === t && !mobs[i].dead) return mobs[i];
    return null;
  }
  el.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    var a = b.getAttribute("data-d");
    b.blur();
    if (a === "close") {
      toggle();
      return;
    }
    if (a.indexOf("pa:") === 0) {
      dvaClick(a, b); /* 플레이어 관리 (js/dev-admin.js) */
      return;
    }
    if (a.indexOf("tab:") === 0) {
      dvTab = a.slice(4);
      if (dvTab === "go") sec("go", dvGoHtml());
      if (dvTab === "boss") sec("boss", dvBossHtml());
      showTab();
      el.scrollTop = 0;
      return;
    }
    if (/^gf:/.test(a)) {
      dvG = a.slice(3);
      dvQ = "";
      sec("go", dvGoHtml());
      return;
    }
    if (/^sun:/.test(a)) {
      sunSet = a.length > 4 ? +a.slice(4) : null; /* shade.js */
    } else if (a === "cd") {
      dvCd();
    } else if (a === "nocd") {
      DEV.nocd = !DEV.nocd;
      if (DEV.nocd) dvCd();
    } else if (/^go:/.test(a)) {
      dvGo(+a.slice(3));
    } else if (/^rec:/.test(a)) {
      dvGo(dvPl.indexOf(dvByName(a.slice(4))));
    } else if (/^hub:/.test(a)) {
      var hb = dvHub[+a.slice(4)];
      dvMove(hb[0], hb[1], hb[2], 1);
    } else if (a === "prev" || a === "next") {
      dvStep(a === "next" ? 1 : -1);
    } else if (/^bg:/.test(a)) {
      dvBossGo(a.slice(3));
    } else if (a === "god") {
      DEV.god = !DEV.god;
    } else if (a === "ohk") {
      DEV.ohk = !DEV.ohk;
    } else if (a === "spd") {
      DEV.spd = DEV.spd > 1 ? 1 : 2;
    } else if (a === "heal") {
      P.hp = P.max;
      P.mp = P.mm;
    } else if (a === "setlv") {
      devSetLv(parseInt($("dvlv").value) || 1);
      saveNow(true);
    } else if (a === "g1") {
      P.gold += 10000;
    } else if (a === "g2") {
      P.gold += 1000000;
    } else if (a === "g3") {
      P.gold = 0;
    } else if (/^r\d$/.test(a) || /^y[waxmp]?$/.test(a)) {
      if (a.charAt(0) === "r") dvR = +a.slice(1);
      else dvT = a.slice(1);
      $("dvitems").innerHTML = dvItems();
      return;
    } else if (a === "give") {
      var id = $("dvit").value,
        n2 = Math.max(1, Math.min(999, parseInt($("dvn").value) || 1));
      if (!ITEMS[id]) return;
      addItem(id, n2);
      fx.push({ x: P.x, y: P.y - 40, t: 1.4, s: "+ " + ITEMS[id].n + " x" + n2, c: "#7fe8ff" });
    } else if (a === "giveall" || a === "givepot" || a === "givemat") {
      var gn = Math.max(1, Math.min(999, parseInt($("dvn").value) || 1)),
        gl =
          a === "giveall"
            ? dvList()
            : Object.keys(ITEMS).filter(function (k) {
                return ITEMS[k].t === (a === "givepot" ? "p" : "m");
              });
      gl.forEach(function (k) {
        addItem(k, invOne(ITEMS[k]) ? 1 : gn);
      });
      fx.push({ x: P.x, y: P.y - 40, t: 1.4, s: gl.length + "종 지급", c: "#7fe8ff" });
    } else if (a === "setjob") {
      var jk = $("dvjob").value;
      P.job = jk;
      P.mp = P.mm;
      P.sk = 0;
      wpnFix();
      fx.push({ x: P.x, y: P.y - 30, t: 1.4, s: JOBS[jk].n + " 변경!", c: "#ffe066" });
    } else if (a === "evo") {
      /* 조건 없이 바로 (evolve.js) */
      P.ev = P.ev ? 0 : 1;
      evp = [];
      P.sk = P.sk2 = P.sk3 = 0;
      fx.push({ x: P.x, y: P.y - 30, t: 1.4, s: jobNm() + (P.ev ? " (진화)" : " (진화 끔)"), c: "#ffe066" });
    } else if (a === "nojob") {
      P.job = "";
      P.sk = 0;
      wpnFix();
    } else if (/^b[shkp]g?:/.test(a)) {
      var bp = a.split(":"),
        bt = bp[1],
        BB = DV_B.concat(DV_BEXT).filter(function (q) {
          return q.t === bt;
        })[0],
        bm = bOf(bt);
      if (bp[0] === "bsg") dvBossGo(bt);
      if (bp[0] === "bs" || bp[0] === "bsg") {
        mobs = mobs.filter(function (m) {
          return m.type !== bt && m.type !== BB.min;
        });
        if (BB.clr) BB.clr();
        netBossForce(bt);
      } else if (bp[0] === "bh") {
        if (bm) devBossHp(bm, 0.49);
      } else if (bp[0] === "bk") {
        if (bm) {
          bm.hide = false;
          devBossHp(bm, 0);
          if (!bm.dead) mobDie(bm);
          mobs = mobs.filter(function (m) {
            return !m.dead;
          });
        }
      } else if (bm) {
        if (BB.f) {
          BB.f(bp[2], bm);
          if (bm.st === "idle") bm.gcd = 0;
        }
      }
    } else if (a === "bclr") {
      BOSS_DEATH = {};
      try {
        localStorage.setItem(BOSS_DK, "{}");
      } catch (e2) {}
    } else if (a === "story") {
      toggle();
      playStory();
    } else if (a === "mobs") {
      mobs.forEach(function (m) {
        if (!MT[m.type].boss && !m.dead) {
          m.dead = true;
        }
      });
      mobs = mobs.filter(function (m) {
        return !m.dead;
      });
    }
    if (P.dead && (a === "heal" || a === "setlv")) {
      P.dead = false;
      P.dt = 0;
      $("dead").style.display = "none";
    }
    if (invEl && invEl.style.display === "block") renderInv();
    refresh();
  });
  el.addEventListener("input", function (e) {
    if (e.target.id !== "dvq") return;
    dvQ = e.target.value;
    $("dvgl").innerHTML = dvGoList();
  });
  setInterval(function () {
    if (!open || dvTab !== "boss") return;
    el.querySelectorAll("[data-bst]").forEach(function (e) {
      var h = dvBossSt(e.getAttribute("data-bst"));
      if (e.innerHTML !== h) e.innerHTML = h;
    });
  }, 1000);
  el.addEventListener("keydown", function (e) {
    if (e.target.id === "dvq" && e.key === "Enter") {
      var f = dvFound()[0];
      e.target.blur();
      dvQ = "";
      if (f !== undefined) dvGo(f);
      return;
    }
    if (e.target.id === "dvaq" && e.key === "Enter") dvaFind(e.target.value);
  });
  window.addEventListener(
    "keydown",
    function (e) {
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT")) return;
      if (e.code === "F2" || e.code === "Backquote") {
        e.preventDefault();
        e.stopPropagation();
        toggle();
      } else if (e.code === "F3" && DEV_OK && started) {
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) dvCd();
      }
    },
    true,
  );
  window.devToggle = toggle;
  var zc = 0,
    zt = 0;
  $("zone").addEventListener("click", function () {
    var n = Date.now();
    zc = n - zt > 2000 ? 1 : zc + 1;
    zt = n;
    if (zc >= 5) {
      zc = 0;
      toggle();
    }
  });
})();
