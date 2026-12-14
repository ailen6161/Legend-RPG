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
function ntList() {
  var L = [
    [
      "up",
      "슬라임 초원 · 고블린 숲 3곳씩 · 보스·경험치·무기 드랍·빠칭코 업데이트",
      "2026.12.14",
      "<ul>" +
        "<li><b>슬라임 초원이 3곳</b>이 됐어요! 광장 동쪽 다리를 건너면 갈림길: 위 = <b style='color:#7fb8ff'>파랑 슬라임 초원</b> (Lv.21~40), 앞 = <b style='color:#8fe08a'>초록 슬라임 초원</b> (Lv.1~20), 아래 = <b style='color:#ff8a7a'>빨강 슬라임 초원</b> (Lv.41~60). 킹 슬라임 둥지는 원래대로 초록 슬라임 초원 동쪽 끝이에요.</li>" +
        "<li><b>고블린 숲도 3곳</b>! 광장 남쪽 다리를 건너면 갈림길: 앞 = <b>고블린 숲</b> (Lv.61~80, 고블린이 Lv.61로 강해졌어요), 왼쪽 = <b style='color:#c79aff'>칼 고블린 숲</b> (Lv.81~100), 오른쪽 = <b style='color:#ff9a6a'>오크 숲</b> (Lv.101~120). 고블린 족장 전쟁터는 원래 고블린 숲 남쪽 그대로예요.</li>" +
        "<li><b>보스 재등장 고침</b>: 보스가 죽은 시각을 모두가 같이 써요. 3시간(용암 드래곤 12시간)이 지나면 모든 사람 화면에 똑같이 다시 나와요. 늦게 들어온 사람도 같은 상태로 보여요.</li>" +
        "<li><b>경험치</b>: 레벨이 높을수록 필요한 경험치가 더 많아졌어요 (Lv.10 450 → 900, Lv.20 900 → 2700). 보스 경험치도 그만큼 올려서 보스 1번 = 약 3~4레벨은 그대로예요.</li>" +
        "<li><b>무기 드랍</b>: 전직 전에는 여러 무기가, 전직 후에는 <b>내 직업 무기</b>가 떨어져요. 일반 몬스터는 아이템 주인(피해 1등)의 직업, 보스는 피해를 준 사람마다 각자 자기 직업에 맞게 5번씩 떨어져요.</li>" +
        "<li><b>빠칭코</b>: 마을 광장 오른쪽(방어구 상점 앞)에 생겼어요. 낮은 확률로 <b>전설 무기</b>!</li>" +
        "<li><b>공지사항</b> 창이 생겼어요 (N 키).</li><li><b>장착한 무기</b>가 마법사·궁수·힐러 캐릭터 손에 보여요.</li><li><b>모든 보스</b>가 무작위 <b style='color:#ffe066'>전설 장비</b>를 떨어뜨릴 수 있어요. 높은 레벨 보스일수록 잘 나와요 (혼자 잡을 때 킹 슬라임·고블린 족장 약 3% · 해골 왕 약 7% · 골렘 약 41% · 용암 드래곤 약 67%).</li><li><b>마법사 Q 스킬</b>(화염 폭발)이 기다림 없이 바로 터져요.</li><li>몬스터가 쫓아올 수 없는 곳(활동 범위 밖)에서는 원거리로도 그 몬스터를 때릴 수 없어요.</li></ul>",
      1,
    ],
    [
      "key",
      "키보드 조작법",
      "PC",
      ntKeys([
        [["W", "A", "S", "D"], "이동 (방향키도 돼요)"],
        [["J"], "기본 공격 (누르고 있으면 계속)"],
        [["Q"], "직업 스킬 (마나 사용)"],
        [["E"], "대화 · 상점 · 앉기 · 성화 점화 · 빠칭코"],
        [["F"], "주변 아이템 모두 줍기 (위를 지나가도 저절로 주워요)"],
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
      "<ul><li>화면을 누르면 그쪽으로 걸어가요.</li><li>오른쪽 아래 큰 칼 버튼 = 공격, 그 옆 = 스킬.</li>" +
        "<li>NPC·상점 근처에 가면 위쪽에 버튼이 떠요 (대화, 성화 점화 등).</li>" +
        "<li>아이템 근처에 가면 아래쪽에 <b>줍기</b> 버튼이 떠요.</li>" +
        "<li>오른쪽 버튼들: 공지 · 파티 · 가방 · 능력치 · 퀘스트.</li></ul>",
    ],
    [
      "info",
      "레벨 · 능력치 · 전직",
      "기본",
      "<ul><li>레벨이 오를 때마다 능력치 1포인트 (O 키): 체력 · 마나 · 이동 속도 · 재생력.</li>" +
        "<li>레벨이 오르면 기본 공격력도 조금씩 올라요 (4레벨마다 +1, 100레벨 뒤엔 8레벨마다 +1).</li>" +
        "<li><b>10레벨</b>이 되면 광장 아래쪽 <b>전직 교관</b>에게서 직업을 골라요: 검사 · 궁수 · 힐러 · 암살자 · 마법사. 한 번 고르면 못 바꿔요.</li><li>전직 전(초보자)은 어떤 무기든 낄 수 있어요. 전직하면 내 직업 무기만 쓸 수 있어요.</li></ul>",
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
      "<ul><li>누구나 어떤 몬스터든 때릴 수 있어요. 경험치·골드는 <b>입힌 피해 비율</b>대로 나눠요.</li>" +
        "<li>일반 몬스터 아이템은 <b>피해를 가장 많이 준 사람</b>만 주울 수 있어요.</li>" +
        "<li>보스 아이템은 피해를 1이라도 준 사람 <b>모두</b>가 각자 5번씩 받아요 (각자 화면에 따로). 한 사람이 받는 경험치는 보스 레벨에서 7레벨 오를 만큼까지예요.</li>" +
        "<li>보스는 <b>보스방 안</b>에 있을 때만 때릴 수 있고, 몬스터가 올 수 없는 곳(보스방 길목·보스방 안)에서는 밖의 몬스터를 때릴 수 없어요.</li>" +
        "<li>U 키로 파티원을 초대할 수 있어요 (최대 5명).</li></ul>",
    ],
    [
      "info",
      "장비 강화 (대장간)",
      "기본",
      "<ul><li>대장간에서 무기·방어구·장신구를 +1 ~ +10까지 강화해요. 단계가 오를수록 골드·재료가 더 들고 성공 확률이 떨어져요.</li>" +
        "<li>실패해도 장비는 그대로예요 (골드·재료만 사라져요).</li><li>+10에는 보스 전리품이 필요해요.</li></ul>",
    ],
    [
      "tip",
      "빠칭코에서 전설 무기 노리기",
      "팁",
      "<ul><li>마을 광장 오른쪽, 방어구 상점 앞에 있어요. 가까이 가서 E.</li>" +
        "<li>한 번에 " +
        PC_COST +
        "G. 공이 떨어진 칸의 상품을 받아요.</li><li>양 끝 칸 = <b style='color:#ffe066'>전설 무기</b> (보스에게서만 나오던 등급, 내 직업에 맞춰서)! 나머지는 물약 · 방어구 · 장신구 · 골드.</li></ul>",
    ],
    [
      "tip",
      "물약은 미리 장착해 두세요",
      "팁",
      "<ul><li>가방에서 물약을 누르면 1~3번 칸에 장착돼요. 싸울 때 숫자 키로 바로 마셔요.</li><li>체력 물약은 10초에 한 번, 공격력·공속 물약은 1분 동안 효과가 있어요.</li></ul>",
    ],
    [
      "tip",
      "안전지대 · 부활",
      "팁",
      "<ul><li>야영지·마을은 안전지대라 몬스터가 쫓아오지 않아요. 대신 안전지대 안에서는 공격할 수 없어요.</li><li>죽으면 10초 뒤 부활 버튼으로 광장에서 다시 시작해요.</li>" +
        "<li>게임이 업데이트되면 화면 위에 <b>새 버전</b> 띠가 떠요. 누르면 저장하고 새로고침해요.</li></ul>",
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
  if (k === "ldr") rows.push('<div class="ntd"><b style="color:#ffe066">영웅 등급 장비</b><em>높음</em></div>');
  if (MT[k].boss) {
    /* 무작위 전설 장비: 혼자 잡았을 때(5번 굴림) 적어도 1개 나올 확률 */
    var lg = 1 - Math.pow(1 - bossLegCh(k), 5);
    rows.push(
      '<div class="ntd"><b style="color:#ffe066">무작위 전설 등급 장비</b><small>전설</small><em>' +
        (lg * 100 < 10 ? (lg * 100).toFixed(1) : Math.round(lg * 100)) +
        "%</em></div>",
    );
  }
  if (MT[k].boss) extra = "보스는 무작위 상급 장비가 추가로 떨어지고, 참여한 사람마다 각자 굴려요 (혼자 잡으면 5번).";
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
      return '<button class="' + (ntTab === t[0] ? "on" : "") + '" data-t="' + t[0] + '">' + (ntTab === t[0] ? "✦ " : "◆ ") + t[1] + "</button>";
    })
    .join("");
  L.forEach(function (r, i) {
    if (ntTab !== "all" && r[0] !== ntTab) return;
    if (ntTab === "all" && r[0] === "drop") return; /* 드랍 정보는 양이 많아 전체에서는 뺌 */
    var c = NT_CAT[r[0]],
      key = r[0] + ":" + r[1],
      open = ntOpen === key;
    h +=
      '<div class="ntr' + (open ? " open" : "") + '" data-k="' + key.replace(/"/g, "") + '">' +
      '<span class="ntp ' + c[1] + '">' + c[0] + "</span><b>" + r[1] + "</b><small>" + r[2] + "</small>" +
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
