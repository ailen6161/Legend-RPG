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
        h += row(id, JOBS[c].n + " · 공격력 " + ITEMS[id].b);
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
      "채팅 · 직업 버프 · 2차 전직 스킬",
      "2026.12.16",
      "<ul><li><b>채팅</b>: <b>Enter</b>로 바로 입력 · Enter 보내기 · Esc 닫기 (오른쪽 위) · 50자까지 · 1분에 10번 · 10초 뒤 사라져요</li>" +
        "<li><b>직업 버프</b>: 검사 스킬 마나 40% 적게 · 마법사 기본 공격이 가장 가까운 적에게 · 얼음 창 범위 크게 · 궁수 가만히 서서 쏘면 치명타 50% · 용암 슬라임 점프 덮치기 없앰</li>" +
        "<li><b>고침</b>: 골렘 포탈에 못 들어가던 문제 · 사냥터 맨 위·아래에서 공격 못 하던 문제 · 용암 몬스터 공격력 0.7 → 0.5배, 화상 약하게</li>" +
        "<li><b>새 물약</b>: 마나 물약(마나 20/35/60% 회복) · 이동 속도 물약(1분 +10/20/30%) — 물약 상점, <b>4 · 5번</b> 칸 · 모든 물약 값 3배</li>" +
        "<li><b>광장</b>: 결투장 입구를 예전 집 자리로 옮김 (집 없앰) · 북쪽 꼬불꼬불한 길 굽은 곳마다 <b>골렘 포탈</b> (이끼 → 흑요석 → 푸른 균열), 맨 위 끝에 <b>용암 지대 포탈</b></li>" +
        "<li><b>용암 사냥터</b>: 용암 몬스터는 먼저 때리기 전에는 쫓아오지 않아요 · 공격력 0.7배 · <b>스켈레톤 궁수</b>도 먼저 때려야 화살을 쏴요</li>" +
        "<li><b>직업 조정</b>: 암살자 Q 단검은 한 번 꼭 튕기고 40% 확률로 한 번 더 · 암살자 E는 지나간 길의 적도 벰 · 마법사 Q·E 마나 40% 적게 · 궁수 Q 사거리 늘림 · 힐러 Q 피해 3 → 2.4배, 결투 중 자기 회복 절반</li>" +
        "<li><b>보스</b>: 같이 잡다가 보스가 갑자기 사라지고 보상이 안 나오던 문제 고침 · <b>음악</b>: 사냥터 야영지와 용암 지대에서도 광장 음악</li>" +
        "<li><b>직업 버프 2</b>: 마법사 기본 공격 피해 +33%, 구슬 폭발 넓게 (주변 적 70%) · 궁수 화살이 적 3마리까지 꿰뚫음, Q 화살 피해 +27%</li>" +
        "<li>방어구 세트 효과 0.5배 → <b>0.8배</b> · 사냥터 몬스터가 갑자기 다른 자리로 가며 체력이 가득 차던 문제 고침</li>" +
        "<li><b>2차 전직 스킬</b>: Lv.100부터 전직 교관에게 <b>10만 G</b>로 배우고 <b>E 키</b>로 써요.<br>검사 광분화 · 마법사 얼음 창(동결) · 힐러 빛의 창(실명) · 궁수 거대 화살(둔화) · 암살자 그림자 이동(다음 공격 ×2)</li>" +
        "<li><b>크리티컬</b> 5% 확률로 피해 ×5 (빨간 큰 숫자)</li>" +
        "<li>경험치: 내 레벨과 같은 몬스터 <b>4~5마리에 1레벨</b> (낮은 레벨일수록 빨리) · 적정 레벨 퀘스트 1번 = <b>1레벨</b> · 힐러 경험치 패시브 2배 → 1.2배</li>" +
        "<li>사냥터 울타리·말뚝·통나무 등은 밟고 지나가요 (나무·큰 바위만 막힘)</li>" +
        "<li>직업 조정: 암살자 Q 단검 유도 · 궁수 Q 둔화 · 마법사 기본 공격 +최대 체력 0.5%</li>" +
        "<li>인터넷이 끊겨도 계속 저장되고, 다시 연결되면 서버에 올라가요</li></ul>",
      1,
    ],
    [
      "up",
      "최근 바뀐 것 (12월)",
      "2026.12",
      "<ul><li>상호작용 키 <b>E → F</b>, 아이템은 지나가면 저절로 주워요</li>" +
        "<li>파티창(U) 새 디자인</li>" +
        "<li>강화 골드 10배 (+1 1000G ~ +10 5500G), 실패하면 다음 확률 +5%</li>" +
        "<li>보스 레벨: 킹 슬라임 60 · 고블린 족장 120 · 해골 왕 180 · 골렘 240 · 용암 드래곤 400 (5명이 약 10분)</li>" +
        "<li>보스는 매 정각(드래곤은 6시간마다) 다시 나와요</li>" +
        "<li>빠칭코 전설은 '행운의' 장비 (고블린 숲 수준)</li>" +
        "<li>결투장 (전직 교관 오른쪽 위), 관전은 V</li></ul>",
      0,
    ],
    ["info", "사냥터 장비 · 세트 효과", "장비", ntGear],
    [
      "key",
      "키보드 조작법",
      "PC",
      ntKeys([
        [["W", "A", "S", "D"], "이동 (방향키도 돼요)"],
        [["J"], "기본 공격 (누르고 있으면 계속)"],
        [["Q"], "직업 스킬 (마나 사용)"],
        [["E"], "2차 전직 스킬 (Lv.100, 전직 교관에게 배움)"],
        [["F"], "대화 · 상점 · 앉기 · 성화 점화 · 빠칭코 · 포탈 · 결투 신청"],
        [["1", "2", "3"], "장착한 물약 마시기"],
        [["I"], "가방"],
        [["O"], "능력치"],
        [["P"], "퀘스트 목록"],
        [["U"], "파티"],
        [["N"], "공지사항"],
        [["Esc"], "창 닫기 · 설정"],
      ]),
    ],
    [
      "key",
      "휴대폰 · 태블릿 조작법",
      "모바일",
      "<ul><li>화면을 누르면 그쪽으로 걸어가요</li><li>오른쪽 아래: 공격 · 스킬 · 2차 스킬</li>" +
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
  if (ZG[k]) extra = GN[ZG[k][0]] + "~" + GN[ZG[k][1]] + " 등급 장비가 낮은 확률로 추가로 떨어져요.";
  if (k === "ldr")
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
$("ntclose").addEventListener("click", function () {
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
