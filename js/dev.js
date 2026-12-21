"use strict";
var DV_BEXT = []; /* 나중 파일이 붙이는 보스 줄 (boss-df.js) — DV_B와 같은 모양 */
/* 개발자 모드 창 (닉네임 개발자 + 비밀번호일 때만, DEV_OK) (core.js에서 옮김: core.js 바로 다음에 로드) */
/* ===== 개발자 모드 (F2 · 백틱(`) · 구역 표시줄 5번 탭) ===== */
(function () {
  var st = document.createElement("style");
  st.textContent =
    '#dev{display:none;position:fixed;right:8px;top:8px;bottom:8px;width:min(300px,92vw);z-index:90;overflow:auto;background:rgba(14,18,22,.94);color:#dfe8ee;border:2px solid #3fd0e8;border-radius:8px;padding:10px;font:12px "DungGeunMo",sans-serif}#dev h3{margin:0 0 6px;font-size:14px;color:#7fe8ff;display:flex;justify-content:space-between}#dev h4{margin:10px 0 4px;font-size:12px;color:#ffd84d;border-top:1px solid #35444d;padding-top:6px}#dev button,#dev select,#dev input{font:inherit;color:#fff;background:#26343c;border:1px solid #4f6672;border-radius:4px;padding:4px 7px;margin:2px 2px 2px 0;cursor:pointer}#dev button:hover{background:#34505c}#dev button.on{background:#1b8aa0;border-color:#7fe8ff}#dev input{width:64px;cursor:text}#dev select{max-width:100%}#dev small{opacity:.7;display:block;margin-top:6px}#dev .dvsub{margin:6px 0 2px;color:#9fd6e6}#dev .dvt{color:#ffb27a}#dev .dvrow{display:flex;flex-wrap:wrap}#dev .dvrow button{padding:3px 6px}#dev select[size]{width:100%;background:#162026}';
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
    DV_TP = [
      [
        "마을",
        [
          [900, 2300, "마을 광장"],
          [317, 3563, "음식점"],
          [14344, 1700, "결투장 대기실"] /* duel.js DWX+544, DWY+600 */,
          [16250, 870, "차원의 유적"] /* dim-ruins.js DR_IN */,
        ],
      ],
      ["사냥터", null] /* ZDEST에서 (레벨 순) */,
      ["용암 사냥터", null] /* LVG에서 */,
      ["천공의 섬", null] /* SKG에서 (sky-mobs.js) */,
      ["산 · 바다", null] /* DFG에서 (dim-fields.js) */,
      [
        "보스방",
        [
          [1050, 436, "킹 슬라임 둥지"],
          [2256, 1560, "고블린 족장"],
          [3248, 1560, "해골 왕"],
          [5100, 420, "골렘 보스방"],
          [2528, 3640, "용암 성화 제단"],
          [2528, 2860, "용암 드래곤 둥지"],
        ],
      ],
    ],
    /* 보스: 소환·분노·처치 + 패턴 강제 (힘 = 패턴 글자를 받는 함수) */
    DV_B = [
      {
        t: "sking",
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
  function dvTp() {
    var L = [];
    DV_TP.forEach(function (gr, gi) {
      var list = gr[1];
      if (gi === 1)
        list = ZDEST.filter(function (d) {
          return !/용암|천공/.test(d.n);
        }).map(function (d) {
          return [d.x, d.y, d.n + " " + d.r];
        });
      if (gi === 2)
        list = LVG.map(function (v) {
          return [v.o.x + 120, v.o.y + 420, v.n + " Lv." + v.lv];
        });
      if (gi === 3)
        list = (typeof SKYG !== "undefined" ? SKYG : [])
          .map(function (v) {
            return [v.o.x + SKY_IN.x, v.o.y + SKY_IN.y, v.n + " Lv." + v.lv];
          })
          .concat(typeof SD_IN !== "undefined" ? [[SD_IN.x, SD_IN.y, "천상의 제단 (보스)"]] : []);
      if (gi === 4)
        list = (typeof DFG !== "undefined" ? DFG : []).map(function (v) {
          return [v.o.x + DF_IN.x, v.o.y + DF_IN.y, v.n + " Lv." + v.lv];
        });
      L.push([gr[0], list]);
    });
    return L;
  }
  var dvTpL = [];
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
  function build() {
    dvTpL = dvTp();
    var tpi = 0,
      tp = dvTpL
        .map(function (gr) {
          return (
            '<div class="dvsub">' +
            gr[0] +
            "</div>" +
            gr[1]
              .map(function (t) {
                return mk("t" + tpi++, t[2]);
              })
              .join("")
          );
        })
        .join("");
    el.innerHTML =
      '<h3><span>🛠 개발자 모드</span><button data-d="close">✕</button></h3>' +
      "<h4>치트</h4>" +
      mk("god", "무적") +
      mk("ohk", "한방 공격") +
      mk("spd", "이동속도 x2") +
      mk("heal", "체력·마나 회복") +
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
      "<h4>플레이어 관리 (이름으로 찾아 주기)</h4>" +
      '<div id="dvpl"></div>' +
      "<h4>아이템 지급</h4>" +
      '<div id="dvitems">' +
      dvItems() +
      "</div>" +
      '<h4>직업</h4><select id="dvjob">' +
      Object.keys(JOBS)
        .map(function (k) {
          return '<option value="' + k + '">' + JOBS[k].n + "</option>";
        })
        .join("") +
      "</select>" +
      mk("setjob", "직업 변경") +
      mk("nojob", "직업 해제") +
      "<h4>이동</h4>" +
      tp +
      "<h4>보스</h4>" +
      DV_B.concat(DV_BEXT)
        .map(function (B) {
          var t = MT[B.t],
            lf = bossLeft(B.t);
          return (
            '<div class="dvsub">' +
            t.name.split(" · ")[0] +
            " Lv." +
            t.lv +
            (lf ? ' <span class="dvt">' + bossLeftTxt(B.t).at + " 등장</span>" : "") +
            "</div>" +
            mk("bs:" + B.t, "소환") +
            mk("bh:" + B.t, "체력 49%") +
            mk("bk:" + B.t, "처치") +
            B.p
              .map(function (q) {
                return mk("bp:" + B.t + ":" + q[0], q[1]);
              })
              .join("")
          );
        })
        .join("") +
      "<br>" +
      mk("bclr", "보스 재등장 기록 지우기 (바로 다시 생김)") +
      "<h4>기타</h4>" +
      mk("story", "프롤로그 보기") +
      mk("mobs", "필드 몬스터 전부 처치") +
      "<small>단축키: F2 / ` · 모바일: 설정(⚙) → 개발자 창</small>";
    dvaRender();
    dvaCheck();
    refresh();
  }
  function refresh() {
    ["god", "ohk"].forEach(function (k) {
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
    if (a === "god") {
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
      P.gold += 1000;
    } else if (a === "g2") {
      P.gold += 100000;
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
    } else if (a === "nojob") {
      P.job = "";
      P.sk = 0;
      wpnFix();
    } else if (/^t\d+$/.test(a)) {
      var ti = +a.slice(1),
        tt = null;
      dvTpL.forEach(function (gr) {
        if (!tt && ti < gr[1].length) tt = gr[1][ti];
        else if (!tt) ti -= gr[1].length;
      });
      if (tt) teleport(tt[0], tt[1], tt[2]);
    } else if (/^b[shkp]:/.test(a)) {
      var bp = a.split(":"),
        bt = bp[1],
        BB = DV_B.concat(DV_BEXT).filter(function (q) {
          return q.t === bt;
        })[0],
        bm = bOf(bt);
      if (bp[0] === "bs") {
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
  el.addEventListener("keydown", function (e) {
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
