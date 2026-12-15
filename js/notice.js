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
var NT_ZN = { a: "초록 슬라임 초원 (Lv.1~20)", sb: "파랑 슬라임 초원 (Lv.21~40)", sr: "빨강 슬라임 초원 (Lv.41~60)", b: "고블린 숲 (Lv.61~80)", gk: "칼 고블린 숲 (Lv.81~100)", go: "오크 숲 (Lv.101~120)", c: "스켈레톤 던전 (Lv.121~140)", sa: "스켈레톤 궁수 던전 (Lv.141~160)", sg: "거대 스켈레톤 던전 (Lv.161~180)", d: "골렘 유적 (Lv.181~200)", ga: "흑요석 골렘 유적 (Lv.201~220)", gn: "푸른 균열 골렘 유적 (Lv.221~240)" };
function ntGear() {
  return Object.keys(ZI)
    .map(function (mob) {
      var z = ZI[mob],
        s = SETS[z.set[0]],
        h = "<h4 class='ntzh'>" + NT_ZN[z.zn] + " · " + GN[z.r] + "</h4><div class='ntdl'>";
      function row(id, txt) {
        var it = ITEMS[id];
        return '<div class="ntd"><span class="ntic">' + iconHtml(it) + '</span><b style="color:' + rcol(it.r) + '">' + it.n + "</b><small>" + txt + "</small></div>";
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
        h += row(x[0], (it.ak ? "공격력 +" + it.ak + "%" : "피회복 +" + it.hl + "%") + " · 마나 재생 +" + it.mr + "%");
      });
      z.m.forEach(function (m) {
        h += row(m[0], "재료");
      });
      return h + "</div><p class='ntnote'><b>" + s.n + "</b> — 2개: " + setBonTxt(s.b2) + " · 3개: " + setBonTxt(s.b3) + "</p>";
    })
    .join("");
}
function ntList() {
  var L = [
    [
      "up",
      "용암 드래곤 Lv.400으로 강해짐",
      "2026.12.15",
      "<ul>" +
        "<li><b>용암 드래곤</b>이 Lv.400 보스가 됐어요 (예전 Lv.60). 체력 45만 · 한 방 피해가 크게 올랐어요. 5명 파티로 약 3분 기준이에요.</li>" +
        "<li>경험치는 Lv.400 기준으로 늘었고(혼자 잡으면 최대 7레벨치), 골드는 60000이에요.</li>" +
        "<li>용암 사냥터(Lv.241~340)에서 장비를 맞춘 뒤 도전하세요.</li>" +
        "<li>새 등급 <b style='color:#ff7ad6'>신화</b>가 생겼어요. 전설보다 위 등급으로, 용암 드래곤 고유 장비(준비 중)에만 붙어요. 가방 칸 테두리가 무지개빛으로 빛나요.</li></ul>",
      1,
    ],
    [
      "up",
      "용암 지대 · 용암 사냥터 5곳 열림!",
      "2026.12.15",
      "<ul>" +
        "<li>용암 지대 성화 제단 둘레의 룬 타일 6개가 <b>차원문</b>으로 바뀌었어요. 5개는 새 사냥터로, 1개는 아직 닫힌 차원문이에요.</li>" +
        "<li>새 사냥터: <b>용암 슬라임</b>(Lv.241) · <b>불꽃 늑대</b>(Lv.261) · <b>용암 바위 짐승</b>(Lv.281) · <b>용암 골렘</b>(Lv.301) · <b>불꽃 가고일</b>(Lv.321). 야영지마다 퀘스트 NPC가 있어요.</li>" +
        "<li>용암 몬스터는 종류마다 특기가 2개씩 있어요. 바닥에 주황색 경고(원 · 직선 · 조준선)가 뜨면 피하세요: 불덩이 · 뛰어올라 덮치기 · 돌진 · 용암 분출 · 내려찍기 · 불길 뿜기.</li>" +
        "<li>용암 몬스터에게 맞으면 <b>🔥 화상</b> 5초: 1초마다 최대 체력의 0.6~1%만큼 피해(높은 레벨 몬스터일수록 셈). 대신 한 방 피해는 조금 낮췄어요.</li>" +
        "<li>용암 지대는 여행 안내인으로 가요. 성화 제단 둘레의 붉은 차원문으로 각 사냥터에 들어가고, 사냥터 야영지의 귀환 차원문으로 제단에 돌아와요.</li>" +
        "<li>장비·재료는 아직 준비 중이라 지금은 떨어뜨리지 않아요 (경험치·골드·퀘스트는 있음).</li></ul>",
      1,
    ],
    [
      "up",
      "골렘 유적 3곳 열림!",
      "2026.12.15",
      "<ul>" +
        "<li><b>골렘 유적</b>이 열렸어요. 광장 북쪽 길 끝 갈림길: 앞 = <b>골렘 유적</b>(이끼 골렘 Lv.181~200) · 왼쪽 = <b>흑요석 골렘 유적</b>(Lv.201~220) · 오른쪽 = <b>푸른 균열 골렘 유적</b>(Lv.221~240). 여행 안내인으로도 갈 수 있어요.</li>" +
        "<li>유적마다 퀘스트 NPC(로웬 · 룬 학자 미라 · 광부 두란)와 전용 장비(5직업 무기 · 방어구 세트 · 반지 · 목걸이 · 재료)가 있어요.</li>" +
        "<li>골렘 보스방은 원래 자리 그대로예요. 골렘 유적 동쪽 끝 붉은 포탈로 가요. 용암 지대는 아직 닫혀 있어요.</li></ul>",
      1,
    ],
    [
      "up",
      "원래 사냥터 3곳도 1.3배로 넓어짐 · 골렘 유적 3단계 준비",
      "2026.12.15",
      "<ul>" +
        "<li><b>초록 슬라임 초원 · 고블린 숲 · 스켈레톤 던전</b>도 1.3배로 넓어졌어요(몬스터 약 1.4배). 광장 포탈·여행 안내인으로 가면 넓어진 사냥터로 가요. 퀘스트 NPC도 그쪽 야영지에 있어요.</li>" +
        "<li><b>보스는 원래 자리 그대로</b>예요. 사냥터 안 포탈로 가요: 초록 초원 동쪽 끝 → 킹 슬라임 둥지 · 고블린 숲 남쪽 → 고블린 족장 전쟁터 · 스켈레톤 던전 남쪽 → 해골 왕의 방.</li>" +
        "<li><b>골렘 유적</b>도 3곳으로 나누는 중이에요: 이끼 골렘(Lv.181~) · 흑요석 골렘(Lv.201~) · 새 <b>푸른 균열 골렘</b>(Lv.221~). 아직 닫혀 있고, 준비되면 광장 북쪽 갈림길로 열려요.</li>" +
        "<li>골렘 유적 3곳 장비도 준비했어요: 유적마다 5직업 무기 · 방어구 세트(화강암 / 흑요석 룬 / 푸른 균열) · 반지 · 목걸이 · 재료 3종.</li></ul>",
      1,
    ],
    [
      "up",
      "새 사냥터 1.3배 넓어짐 · 힐러 스킬 공격",
      "2026.12.15",
      "<ul>" +
        "<li><b>파랑·빨강 슬라임 초원, 칼 고블린·오크 숲, 스켈레톤 궁수·거대 스켈레톤 던전</b>이 가로·세로 1.3배로 넓어졌어요. 몬스터 수도 약 1.4배로 늘었어요. 가는 길(광장 갈림길 포탈·여행 안내인)은 그대로예요.</li>" +
        "<li><b>힐러 스킬(치유의 빛)</b>: 범위 안 동료는 회복, <b>범위 안 적에게는 기본 피해의 3배</b>를 줘요 (빨간 빛).</li>" +
        "<li>멀티에서 몬스터가 맞고 밀려날 때 뒤로 미끄러지던(문워크) 문제를 고쳤어요.</li></ul>",
      1,
    ],
    [
      "up",
      "사냥터 퀘스트 · 어그로 범위 · 골렘 유적·용암 지대 잠시 닫음",
      "2026.12.15",
      "<ul>" +
        "<li><b>모든 사냥터에 퀘스트</b>가 생겼어요! 파랑·빨강 슬라임 초원, 칼 고블린·오크 숲, 스켈레톤 궁수·거대 스켈레톤 던전 야영지에 퀘스트를 주는 사람이 있어요 (E). 고블린 숲·스켈레톤 던전 퀘스트 보상도 레벨에 맞게 올렸어요.</li>" +
        "<li><b>몬스터가 알아채는 거리</b>가 짧아졌어요 (약 35% 줄어듦). 대신 때리면 6초 동안은 멀리서도 쫓아와요.</li>" +
        "<li>스켈레톤 궁수 던전에 <b>망령 기사 장검 · 망령 등불 홀 · 그림자 해골 지팡이</b>가 추가돼서 이제 모든 직업 무기가 나와요.</li>" +
        "<li><b>골렘 유적과 용암 지대는 다시 만드는 중이라 잠시 닫았어요.</b></li>" +
        "<li>파랑·빨강 슬라임 초원 등의 색이 사냥터 끝까지 고르게 칠해지게 고쳤어요.</li></ul>",
      1,
    ],
    [
      "up",
      "스켈레톤 던전 장비 추가",
      "2026.12.15",
      "<ul>" +
        "<li><b>스켈레톤 던전 3곳에서도 사냥터 장비</b>가 나와요! 직업 무기 · 방어구 세트 · 반지 · 목걸이 · 전용 재료 (자세한 건 기본 정보 &gt; 사냥터 장비 · 세트 효과).</li>" +
        "<li>스켈레톤 던전 (4등급, 공격 45): 갈비뼈 활 · 뼈 송곳 단검 · 푸른 혼불 지팡이 + 해골 대검 · 묘지기 메이스, <b>해골 기사 세트</b> (2부위 최대 체력 +450 · 3부위 공격력 +8%).</li>" +
        "<li>스켈레톤 궁수 던전 (4등급, 공격 50): 망령의 장궁 · 망령의 단검, <b>망령 궁수 세트</b> (2부위 치명타 +6% · 3부위 공격 속도 +12%), 아주 드문 재료 망령 깃털.</li>" +
        "<li>거대 스켈레톤 던전 (<b>5등급</b>, 공격 56): 거인 뼈 도끼 · 거인 척추 장궁 · 거인 두개골 홀 · 거인 송곳니 단검 · 붉은 눈 해골 지팡이, <b>거인 뼈 세트</b> (2부위 최대 체력 +700 · 3부위 받는 피해 -12%).</li>" +
        "<li>예전 스켈레톤 장비(해골 대검·해골 투구·흉갑·장화·망령의 장궁 등)도 던전 레벨에 맞게 강해졌어요.</li></ul>",
      1,
    ],
    [
      "up",
      "스켈레톤 던전 3곳 · 몬스터 공격력 낮춤 · 마법사 스킬 강화",
      "2026.12.14",
      "<ul>" +
        "<li><b>스켈레톤 던전도 3곳</b>이 됐어요! 광장 서쪽 다리를 건너면 갈림길: 앞 = <b>스켈레톤 던전</b> (Lv.121~140, 스켈레톤 병사), 위 = <b style='color:#c79aff'>스켈레톤 궁수 던전</b> (Lv.141~160), 아래 = <b style='color:#ff9a6a'>거대 스켈레톤 던전</b> (Lv.161~180). 해골 왕의 왕좌는 원래대로 스켈레톤 던전 남쪽이에요.</li>" +
        "<li><b>모든 몬스터 공격력 0.7배</b>: 일반 몬스터와 보스 모두 맞는 피해가 30% 줄었어요.</li>" +
        "<li><b>마법사 Q 스킬</b>(화염 폭발) 피해가 <b>2배</b>가 됐어요. 마법진이 0.2초 동안 커지다 터져요.</li>" +
        "<li>새 사냥터 몬스터(파랑·빨강 슬라임, 고블린, 칼 고블린, 오크) 체력이 15% 줄었어요.</li>" +
        "<li><b>강화 재료 정리</b>: 모든 무기·방어구·장신구 강화 재료가 <b>그 장비가 나오는 지역이나 그 아래 지역</b> 재료로 바뀌었어요. 대장간 재료 옆에 어디서 나오는지도 적혀 있어요.</li></ul>",
      1,
    ],
    [
      "up",
      "사냥터 장비 업데이트: 사냥터마다 5직업 무기 · 방어구 세트 · 장신구 · 전용 재료",
      "2026.12.14",
      "<ul>" +
        "<li><b>사냥터 6곳</b>(초록·파랑·빨강 슬라임, 고블린·칼 고블린·오크)마다 <b>다섯 직업 무기가 모두</b> 떨어져요. 전직 후에는 내 직업 무기로 바뀌어 떨어져요.</li>" +
        "<li>사냥터마다 <b>방어구 세트</b>(투구·갑옷·장화)가 있어요. 같은 세트를 <b>2개, 3개</b> 입으면 세트 효과가 켜져요. 가방에서 방어구를 누르면 세트 효과가 보여요.</li>" +
        "<li>사냥터마다 <b>반지·목걸이</b>와 <b>전용 재료</b> 3가지(흔함·귀함·아주 드묾)가 생겼어요. 아주 드문 재료는 상점에 비싸게 팔 수 있어요.</li>" +
        "<li>사냥터 장비를 <b>대장간에서 강화</b>할 때는 그 사냥터 재료가 들어요 (예: 칼잡이 세트 = 부러진 칼날 + 독 묻은 천).</li>" +
        "<li>고블린 숲이 Lv.61이 되면서 <b>고블린 장비</b>(단검·새총·투구·갑옷·장화·주술사 목걸이)도 더 강해졌어요.</li>" +
        "<li>세트 효과와 아이템 목록은 <b>기본 정보 → 사냥터 장비 · 세트 효과</b>, 확률은 <b>드랍 정보</b> 탭에서 볼 수 있어요.</li></ul>" +
        "<h4 class='ntzh'>세트 효과</h4><ul>" +
        Object.keys(SETS)
          .map(function (k) {
            var s = SETS[k];
            return "<li><b>" + s.n + "</b> — 2개: " + setBonTxt(s.b2) + " · 3개: " + setBonTxt(s.b3) + "</li>";
          })
          .join("") +
        "</ul>",
      0,
    ],
    ["info", "사냥터 장비 · 세트 효과", "장비", ntGear],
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
      0,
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
        "<li>실패해도 장비는 그대로예요 (골드·재료만 사라져요).</li><li>재료는 그 장비가 나오는 지역 재료(흔한 재료 + 귀한 재료)와 한 단계 아래 지역의 귀한 재료예요. 상점 장비는 등급에 맞는 낮은 지역 재료예요.</li><li>+10에는 그 지역 보스 전리품이 필요해요 (슬라임 = 킹 슬라임 왕관, 고블린 = 족장 투구, 스켈레톤 = 해골 왕 두개골, 골렘 = 골렘 수정).</li></ul>",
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
