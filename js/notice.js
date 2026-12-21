"use strict";
/* ===== 공지사항 (N 키 · 오른쪽 두루마리 버튼) =====
   탭: 전체 / 업데이트 / 조작법 / 기본 정보 / 팁 / 드랍 정보. 줄을 누르면 내용이 펼쳐진다.
   게임을 시작하면 하루 한 번 자동으로 뜬다("오늘 하루 보지 않기" 체크 시 그날은 안 뜸).
   드랍 정보는 DROPS 표에서 자동으로 만든다 → 드랍을 바꾸면 공지도 저절로 맞춰진다.
   그림: tools/cut-notice-ui.py 가 assets-src/notice-ui-src.webp 에서 자른 img/nt_*.webp */
var NT_DAY = "legendrpg_notice_day_v1",
  ntEl = $("notice"),
  ntTab = "all",
  ntOpen = null;
var NT_CAT = {
  up: ["업데이트", "c-up"],
  key: ["조작법", "c-key"],
  info: ["기본 정보", "c-info"],
  tip: ["팁", "c-tip"],
  drop: ["드랍 정보", "c-drop"],
};
function ntKey(k) {
  return '<kbd class="ntk">' + k + "</kbd>";
}
function ntKeys(list) {
  return (
    '<div class="ntkeys">' +
    list
      .map(function (r) {
        return "<div>" + r[0].map(ntKey).join("") + "<span>" + r[1] + "</span></div>";
      })
      .join("") +
    "</div>"
  );
}
/* 공지 목록 [분류, 제목, 오른쪽 작은 글씨, 내용 HTML(또는 함수), NEW 여부] */
/* 사냥터 장비 표: core.js ZI·SETS에서 자동 (무기 공격력·방어구·세트 효과·장신구·재료) */
var NT_ZN = {
  a: "초록 슬라임 초원 (Lv.1~20)",
  sb: "파랑 슬라임 초원 (Lv.21~40)",
  sr: "빨강 슬라임 초원 (Lv.41~60)",
  b: "고블린 숲 (Lv.61~80)",
  gk: "칼 고블린 숲 (Lv.81~100)",
  go: "오크 숲 (Lv.101~120)",
  c: "스켈레톤 던전 (Lv.121~140)",
  sa: "스켈레톤 궁수 던전 (Lv.141~160)",
  sg: "거대 스켈레톤 던전 (Lv.161~180)",
  d: "골렘 유적 (Lv.181~200)",
  ga: "흑요석 골렘 유적 (Lv.201~220)",
  gn: "푸른 균열 골렘 유적 (Lv.221~240)",
  l: "용암 드래곤 (보스 Lv.400)",
};
function ntGear() {
  return Object.keys(ZI)
    .map(function (mob) {
      var z = ZI[mob],
        s = SETS[z.set[0]],
        h = "<h4 class='ntzh'>" + NT_ZN[z.zn] + " · " + GN[z.r] + "</h4><div class='ntdl'>";
      function row(id, txt) {
        var it = ITEMS[id];
        return (
          '<div class="ntd"><span class="ntic">' +
          iconHtml(it) +
          '</span><b style="color:' +
          rcol(it.r) +
          '">' +
          it.n +
          "</b><small>" +
          txt +
          "</small></div>"
        );
      }
      Object.keys(z.w).forEach(function (c) {
        var id = z.w[c][0];
        h += row(id, clsName(c) + " · 공격력 " + ITEMS[id].b);
      });
      s.p.forEach(function (id) {
        h += row(id, SLOTN[ITEMS[id].slot] + " · 방어 " + ITEMS[id].df);
      });
      z.x.forEach(function (x) {
        var it = ITEMS[x[0]];
        h += row(
          x[0],
          (it.ak ? "공격력 +" + it.ak + "%" : "피회복 +" + it.hl + "%") + " · 마나 재생 +" + it.mr + "%",
        );
      });
      z.m.forEach(function (m) {
        h += row(m[0], "재료");
      });
      return (
        h +
        "</div><p class='ntnote'><b>" +
        s.n +
        "</b> — 2개: " +
        setBonTxt(s.b2) +
        " · 3개: " +
        setBonTxt(s.b3) +
        "</p>"
      );
    })
    .join("");
}
function ntList() {
  var L = [
    [
      "up",
      "새 직업: 네크로맨서",
      "2026.12.21",
      "<ul><li><b>네크로맨서</b>: 보랏빛 스켈레톤을 불러 대신 싸우게 하는 직업. 전직 교관에서 고를 수 있어요. 전용 무기 <b>낫</b>만 쓸 수 있어요(사냥터마다 하나, 그 사냥터 무기 대신 나와요 · 상점에도 있어요)</li>" +
        "<li><b>기본 공격(J)</b> = 낫으로 앞쪽 반원 베기. <b>내가 때린 적만</b> 소환수가 공격해요(소환해도 바로 공격 안 함, 발밑 붉은 해골 원)</li>" +
        "<li><b>Z = 공격 방식</b>: 다중(때린 적들에게 나눠서) ↔ 단일(세 마리 모두 한 놈만). 스킬 버튼 위 '다중/단일' 버튼도 같아요</li>" +
        "<li><b>Q 스켈레톤 소환</b>: 스켈레톤 3마리 8초(쿨 10초) · 적을 따라다니며 공격, 적이 없으면 나를 따라와요. 스켈레톤 피해는 내 무기 공격력 기준</li>" +
        "<li><b>E 스켈레톤 강화</b>(2차): 10초 동안 스켈레톤 피해 ×1.5 · 공격 속도 ×1.3(쿨 15초) · <b>R 거대 해골 소환</b>(3차): 18초(쿨 25초) 동안 땅을 찍어 둘레 모든 적에게 큰 피해</li></ul>",
      1,
    ],
    [
      "up",
      "엘리트 몬스터 · 산 고원 높이 표시",
      "2026.12.21",
      "<ul><li><b>엘리트 몬스터</b>: 몸이 붉게 물들고 조금 큰 몬스터예요. 체력 · 공격력 1.5배, 경험치 2배</li>" +
        "<li>산 사냥터의 고원(절벽 위)에는 일반 몬스터 없이 엘리트만 2마리 나와요. 다른 사냥터는 10마리 중 1마리 꼴</li>" +
        "<li><b>산 고원 높이 표시</b>: 고원 가장자리에 금빛 테두리, 위 고원일수록 밝게, 절벽 아래는 그림자 → 높이가 한눈에 보여요</li>" +
        "<li><b>산 계단</b>: 보이는 계단 폭 전체로 오를 수 있게 넓혔어요(예전엔 가운데로만 올라가졌음)</li></ul>",
      0,
    ],
    [
      "key",
      "키보드 조작법",
      "PC",
      ntKeys([
        [[kbL("up"), kbL("left"), kbL("down"), kbL("right")], "이동 (방향키도 돼요)"],
        [[kbL("atk")], "기본 공격 (누르고 있으면 계속)"],
        [[kbL("sk1")], "직업 스킬 (마나 사용)"],
        [[kbL("sk2")], "2차 전직 스킬 (Lv.100, 전직 교관에게 배움)"],
        [[kbL("sk3")], "3차 전직 궁극기 (Lv.300, 전직 교관에게 배움)"],
        [[kbL("act")], "대화 · 상점 · 앉기 · 성화 점화 · 빠칭코 · 포탈 · 결투 신청"],
        [[kbL("p1"), kbL("p2"), kbL("p3"), kbL("p4"), kbL("p5")], "장착한 물약 마시기"],
        [[kbL("inv")], "가방"],
        [[kbL("stat")], "능력치"],
        [[kbL("qlog")], "퀘스트 목록"],
        [[kbL("party")], "파티"],
        [[kbL("notice")], "공지사항"],
        [[kbL("spec")], "결투 관전 (대기실)"],
        [["Esc"], "창 닫기 · 설정 (설정에서 키를 바꿀 수 있어요)"],
      ]),
    ],
    [
      "key",
      "휴대폰 · 태블릿 조작법",
      "모바일",
      "<ul><li><b>가로 화면</b>으로 해 주세요</li><li>화면 왼쪽을 누르고 끌면 조이스틱으로 이동</li><li>오른쪽 아래: 공격 · 스킬 · 2차 스킬</li>" +
        "<li>NPC 근처에 가면 대화 버튼이 떠요</li></ul>",
    ],
    [
      "info",
      "레벨 · 능력치 · 전직",
      "기본",
      "<ul><li>레벨 업마다 능력치 1포인트 (O 키)</li>" +
        "<li><b>Lv.10</b> 전직 (광장 아래 전직 교관, 한 번만)</li>" +
        "<li><b>Lv.100</b> 2차 전직 스킬 (10만 G, E 키)</li></ul>",
    ],
    [
      "info",
      "사냥터 안내",
      "기본",
      "<ul>" +
        ZDEST.map(function (d) {
          return "<li><b>" + d.n + "</b> " + d.r + "</li>";
        }).join("") +
        "<li>마을 광장의 <b>여행 안내인</b>에게 말을 걸면 바로 이동할 수 있어요.</li>" +
        "<li>보스: 킹 슬라임(초록 슬라임 초원 동쪽) · 고블린 족장(숲 남쪽) · 해골 왕(던전 남쪽) · 고대 룬 골렘(유적 동쪽 끝) · 용암 드래곤(용암 지대 북쪽, 성화를 밝혀야 문이 열려요).</li></ul>",
    ],
    [
      "info",
      "파티 · 보상 나누기",
      "멀티",
      "<ul><li>경험치·골드는 <b>입힌 피해 비율</b>대로 나눠요</li>" +
        "<li>일반 몬스터 아이템 = 피해 1등만 · 보스 아이템 = 피해 준 사람 모두</li>" +
        "<li>보스는 보스방 안에서만 때릴 수 있어요</li>" +
        "<li>U 키로 파티 초대 (최대 5명)</li></ul>",
    ],
    [
      "info",
      "장비 강화 (대장간)",
      "기본",
      "<ul><li>+1 ~ +10, 실패해도 장비는 그대로 (골드·재료만 사라짐)</li>" +
        "<li>실패할 때마다 다음 확률 +5%</li>" +
        "<li>재료 = 그 장비가 나오는 지역 재료, +10은 보스 전리품</li></ul>",
    ],
    [
      "tip",
      "빠칭코에서 전설 무기 노리기",
      "팁",
      "<ul><li>광장 방어구 상점 앞, F · 한 번 " +
        PC_COST +
        "G</li><li>양 끝 칸(1%) = <b style='color:#ffe066'>전설 무기 + " +
        PC_JACK +
        "G</b></li></ul>",
    ],
    [
      "tip",
      "물약은 미리 장착해 두세요",
      "팁",
      "<ul><li>가방에서 물약을 누르면 1~5번 칸에 장착 (체력 · 공격력 · 공격 속도 · 마나 · 이동 속도) → 숫자 키로 마셔요</li></ul>",
    ],
    [
      "tip",
      "안전지대 · 부활",
      "팁",
      "<ul><li>야영지·마을 = 안전지대 (몬스터 X, 공격 X)</li><li>죽으면 10초 뒤 광장에서 부활</li></ul>",
    ],
  ];
  /* 드랍 정보: DROPS 표에서 자동 */
  Object.keys(MT)
    .filter(function (k) {
      return DROPS[k] || MT[k].boss;
    })
    .sort(function (a, b) {
      return MT[a].lv - MT[b].lv || (MT[a].boss ? 1 : 0) - (MT[b].boss ? 1 : 0);
    })
    .forEach(function (k) {
      var t = MT[k];
      L.push(["drop", t.name + " (Lv." + t.lv + ")", t.boss ? "보스" : "몬스터", ntDrops.bind(null, k)]);
    });
  return L;
}
function ntDrops(k) {
  var seen = {},
    rows = [];
  (DROPS[k] || []).forEach(function (d) {
    var it = ITEMS[d[0]];
    if (!it) return;
    /* 같은 아이템이 여러 줄이면 "적어도 1개" 확률로 합침 */
    seen[d[0]] = 1 - (1 - (seen[d[0]] || 0)) * (1 - d[1]);
  });
  /* 사냥터 무기 5종은 한 줄로: 전직 후에는 내 직업 무기로 바뀌어 떨어지므로 합친 확률 */
  var zw = Object.keys(seen).filter(function (id) {
    return ITEMS[id].t === "w" && ITEMS[id].zn;
  });
  if (zw.length > 1) {
    var zp = 0;
    zw.forEach(function (id) {
      zp += seen[id];
      delete seen[id];
    });
    var w0 = ITEMS[zw[0]];
    rows.push(
      '<div class="ntd ntdw"><span class="ntic">' +
        iconHtml(w0) +
        '</span><b style="color:' +
        rcol(w0.r) +
        '">직업 무기 ' +
        zw.length +
        "종 중 1개 <small>(" +
        zw
          .map(function (id) {
            return ITEMS[id].n;
          })
          .join(" · ") +
        ")</small></b><small>" +
        GN[w0.r] +
        "</small><em>" +
        (zp * 100 < 1 ? (zp * 100).toFixed(1) : (zp * 100).toFixed(1).replace(/\.0$/, "")) +
        "%</em></div>",
    );
  }
  Object.keys(seen).forEach(function (id) {
    var it = ITEMS[id],
      p = seen[id];
    rows.push(
      '<div class="ntd"><span class="ntic">' +
        iconHtml(it) +
        '</span><b style="color:' +
        rcol(it.r) +
        '">' +
        it.n +
        "</b><small>" +
        GN[it.r] +
        "</small><em>" +
        (p >= 0.995 ? "확정" : (p * 100 < 1 ? (p * 100).toFixed(1) : Math.round(p * 100)) + "%") +
        "</em></div>",
    );
  });
  var extra = "";
  if (ZG[k] && GN[ZG[k][0]])
    extra = GN[ZG[k][0]] + "~" + GN[ZG[k][1]] + " 등급 장비가 낮은 확률로 추가로 떨어져요.";
  if (k === "ldr" || k === "sdr")
    rows.push('<div class="ntd"><b style="color:#ffe066">영웅 등급 장비</b><em>높음</em></div>');
  if (MT[k].boss && bossLegCh(k) > 0) {
    /* 무작위 전설 장비: 혼자 잡았을 때(5번 굴림) 적어도 1개 나올 확률 (드래곤은 고유 신화 장비라 없음) */
    var lg = 1 - Math.pow(1 - bossLegCh(k), 5);
    rows.push(
      '<div class="ntd"><b style="color:#ffe066">무작위 전설 등급 장비</b><small>전설</small><em>' +
        (lg * 100 < 10 ? (lg * 100).toFixed(1) : Math.round(lg * 100)) +
        "%</em></div>",
    );
  }
  if (MT[k].boss)
    extra = "보스는 무작위 상급 장비가 추가로 떨어지고, 참여한 사람마다 각자 굴려요 (혼자 잡으면 5번).";
  return (
    '<div class="ntdl">' +
    rows.join("") +
    "</div><p class='ntnote'>" +
    extra +
    " 무기는 전직 후 <b>내 직업 무기</b>로 바뀌어 떨어져요.</p>"
  );
}
function ntRender() {
  var L = ntList(),
    h = "";
  $("nttabs").innerHTML = [["all", "전체"]]
    .concat(
      Object.keys(NT_CAT).map(function (k) {
        return [k, NT_CAT[k][0]];
      }),
    )
    .map(function (t) {
      return (
        '<button class="' +
        (ntTab === t[0] ? "on" : "") +
        '" data-t="' +
        t[0] +
        '">' +
        (ntTab === t[0] ? "✦ " : "◆ ") +
        t[1] +
        "</button>"
      );
    })
    .join("");
  L.forEach(function (r, i) {
    if (ntTab !== "all" && r[0] !== ntTab) return;
    if (ntTab === "all" && r[0] === "drop") return; /* 드랍 정보는 양이 많아 전체에서는 뺌 */
    var c = NT_CAT[r[0]],
      key = r[0] + ":" + r[1],
      open = ntOpen === key;
    h +=
      '<div class="ntr' +
      (open ? " open" : "") +
      '" data-k="' +
      key.replace(/"/g, "") +
      '">' +
      '<span class="ntp ' +
      c[1] +
      '">' +
      c[0] +
      "</span><b>" +
      r[1] +
      "</b><small>" +
      r[2] +
      "</small>" +
      (r[4] ? '<i class="ntnew">NEW</i>' : "") +
      "</div>";
    if (open) h += '<div class="ntbody">' + (typeof r[3] === "function" ? r[3]() : r[3]) + "</div>";
  });
  if (ntTab === "all") h += '<div class="ntmore">몬스터별 드랍은 <b>드랍 정보</b> 탭에서 볼 수 있어요.</div>';
  $("ntlist").innerHTML = h;
}
function toggleNotice(on) {
  var show = on === undefined ? ntEl.style.display !== "block" : on;
  ntEl.style.display = show ? "block" : "none";
  if (show) {
    $("ntday").checked = false;
    ntRender();
  } else if ($("ntday").checked) {
    try {
      localStorage.setItem(NT_DAY, new Date().toDateString());
    } catch (e) {}
  }
}
$("nttabs").addEventListener("click", function (e) {
  var b = e.target.closest("button");
  if (!b) return;
  ntTab = b.dataset.t;
  ntOpen = null;
  ntRender();
  $("ntlist").scrollTop = 0;
});
$("ntlist").addEventListener("click", function (e) {
  var r = e.target.closest(".ntr");
  if (!r) return;
  ntOpen = ntOpen === r.dataset.k ? null : r.dataset.k;
  ntRender();
});
$("ntx").addEventListener("click", function () {
  toggleNotice(false);
});
$("ntbtn").addEventListener("click", function () {
  this.blur();
  toggleNotice();
});
/* 게임 시작 후 하루 한 번 자동으로 */
(function () {
  var iv = setInterval(function () {
    if (!started) return;
    clearInterval(iv);
    var d = null;
    try {
      d = localStorage.getItem(NT_DAY);
    } catch (e) {}
    if (d !== new Date().toDateString()) {
      ntTab = "all";
      ntOpen = "up:" + ntList()[0][1];
      toggleNotice(true);
    }
  }, 500);
})();
