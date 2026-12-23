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
function ntList() {
  var L = [
    [
      "up",
      "사람 확인 (매크로 금지)",
      "2026.12.23",
      "<ul><li>매크로로 사냥하는 것 같거나 오래 사냥하면 가끔 <b>사람 확인</b> 창이 떠요. 말한 숫자를 고르면 바로 이어서 할 수 있어요</li>" +
        "<li>1분 안에 못 풀면 광장으로 옮겨지고, 풀 때까지 사냥을 못 해요. 경험치나 아이템을 잃지는 않아요</li>" +
        "<li>창이 떠 있는 동안에는 몬스터에게 맞지 않아요. 보스전과 결투 중에는 뜨지 않아요</li></ul>",
      1,
    ],
    [
      "up",
      "서버가 쉬어도 이어서 하기",
      "2026.12.23",
      "<ul><li>서버가 막히거나 인터넷이 끊겨도 <b>전에 하던 기기</b>에서는 그 기기 기록으로 바로 시작할 수 있어요. 서버가 돌아오면 기록이 저절로 올라가요</li>" +
        "<li>그동안에는 새 기기에서 로그인하거나 친구와 같이 하는 건 안 돼요</li>" +
        "<li>멀티플레이는 이제 <b>같은 사냥터에 있는 사람</b>끼리만 위치와 공격을 주고받아요. 채팅과 파티 초대는 어디서나 돼요</li></ul>",
      1,
    ],
    [
      "up",
      "새 화면 디자인",
      "2026.12.23",
      "<ul><li>시작 화면 단추와 계정 칸, 대화 단추, 닫기(X), 대장간의 강화 축복 주문서 줄이 새 그림으로 바뀌었어요</li>" +
        "<li>강화 축복 주문서도 가방에서 그림으로 보여요</li><li>캐릭터가 움직이거나 방향을 바꿀 때 크기가 달라지던 것을 모든 직업에서 고쳤어요</li></ul>",
      1,
    ],
    [
      "up",
      "펫 조련사 · 펫",
      "2026.12.23",
      "<ul><li>사냥터 야영지마다 퀘스트 NPC 옆에 <b>펫 조련사</b>가 있어요. 그 사냥터 몬스터를 <b>" +
        PET_N +
        "마리</b> 잡으면 펫으로 데려갈 수 있어요 (보스는 펫으로 못 데려가요)</li>" +
        "<li><b>빨간색 공격형</b>: 내가 때린 몬스터를 같이 때려요 · <b>초록색 지원형</b>: " +
        PET_S.gap +
        "초마다 내 체력을 채워 줘요</li>" +
        "<li>높은 사냥터 펫일수록 세요. 가방 창의 <b>[🐾 펫]</b> 버튼으로 어디서든 바꿀 수 있어요. <b>보스와도 같이 싸워요</b>. 결투에서는 쉬어요</li></ul>",
      1,
    ],
    [
      "up",
      "능력치 개편",
      "2026.12.23",
      "<ul><li>1레벨마다 <b>능력치 2포인트</b>를 받고 Lv.1부터 찍을 수 있어요. 이미 찍은 포인트도 두 배로 바꿔 놨어요</li>" +
        "<li>새 능력치 <b>공격력</b>이 생겨서 모두 5가지예요. 한 번에 10 · 100포인트씩도 찍을 수 있어요</li>" +
        "<li><b>이동 속도</b>는 최대 +40%(예전 +30%), <b>재생력</b>은 최대 초당 8%(예전 5%)로 세졌어요</li>" +
        "<li>공격이 세진 만큼 보스 체력은 15% 늘었고, 결투는 한 판 길이가 예전과 비슷하게 맞췄어요</li></ul>",
      1,
    ],
    [
      "up",
      "퀘스트는 한 번에 하나",
      "2026.12.23",
      "<ul><li>퀘스트 NPC와 이야기하면 <b>수락 · 거절</b>을 고를 수 있어요. 받은 뒤 다시 말을 걸면 몇 마리 잡았는지 보여요</li>" +
        "<li>다른 퀘스트로 바꾸거나 포기해도 <b>잡은 수는 그대로 남아요</b></li></ul>",
      1,
    ],
    [
      "up",
      "물약 상점 · 이펙트 · 음악",
      "2026.12.23",
      "<ul><li><b>물약 상점</b>: 효과별로 나누고 그 안에서 소 · 중 · 대를 골라요</li>" +
        "<li><b>공격 이펙트</b>: 모든 직업의 이펙트 크기를 실제로 맞는 범위에 맞췄어요</li>" +
        "<li><b>암살자 은신</b>: 때린 뒤에 은신해도 몬스터와 보스가 더는 따라오며 때리지 않아요</li>" +
        "<li>음악이 없던 사냥터에서도 광장 음악이 나와요</li></ul>",
      1,
    ],
    [
      "up",
      "HTML 파일이 스스로 업데이트돼요",
      "2026.12.23",
      "<ul><li>새 HTML 파일은 <b>열 때마다 새 버전을 알아서 받아요</b>. 이제 파일을 다시 받지 않아도 돼요</li>" +
        "<li>게임 중에 새 버전이 나오면 위에 띠가 떠요. 누르면 저장하고 새 버전으로 바뀌어요</li>" +
        "<li>시작 화면 맨 아래에서 지금 버전과 자동 업데이트가 되는지 볼 수 있어요</li></ul>",
      1,
    ],
    [
      "up",
      "사냥터 18곳이 새 모습으로",
      "2026.12.23",
      "<ul><li>슬라임 · 고블린 · 스켈레톤 · 골렘 · 용암 사냥터가 <b>한 곳마다 다른 지도</b>가 됐어요. 네모난 바닥 줄도 없어졌어요</li>" +
        "<li>연못과 용암 웅덩이는 걸어서 못 지나가지만 <b>화살과 마법은 지나가요</b></li></ul>",
      1,
    ],
    [
      "up",
      "스킬 마나가 직업마다 달라졌어요",
      "2026.12.23",
      "<ul><li>Q · E · R에 드는 마나가 <b>직업과 레벨</b>에 따라 정해져요</li>" +
        "<li><b>많이 씀</b>: 마법사 · 힐러 · 네크로맨서 (능력치 포인트의 약 40%를 마나에) · <b>보통</b>: 궁수 (약 20%) · <b>적게 씀</b>: 검사 · 암살자 · 수호기사 (약 10%)</li>" +
        "<li>능력치 창에서 지금 마나로 스킬을 얼마나 이어 쓸 수 있는지 볼 수 있어요</li></ul>",
      1,
    ],
    [
      "up",
      "결투장 직업 밸런스",
      "2026.12.23",
      "<ul><li>직업마다 결투 피해를 다시 맞췄어요. 같은 레벨 · 같은 장비면 한 판이 <b>20~40초</b> 정도예요</li>" +
        "<li>힐러는 결투 중 <b>자기 회복이 줄었고</b>, 회복 능력치를 올려도 결투 회복은 늘지 않아요</li></ul>",
      1,
    ],
    [
      "up",
      "가방 정리 · 자동 조준 · 초반 경험치",
      "2026.12.23",
      "<ul><li>가방 위 버튼으로 <b>종류 · 등급 · ㄱㄴㄷ · 수치</b> 순서로 정리해요. 한 번 더 누르면 거꾸로</li>" +
        "<li>마법사처럼 알아서 겨누는 공격이 <b>큰 보스의 몸통</b>에 맞아요</li>" +
        "<li>Lv.20까지 슬라임 경험치가 늘었어요</li></ul>",
      1,
    ],
    [
      "up",
      "멀티 접속 안내",
      "2026.12.22",
      "<ul><li>새로 가입한 학번은 <b>개발자가 승인한 뒤</b>에 멀티가 돼요. 기다리는 동안 혼자 플레이는 할 수 있어요</li>" +
        "<li>친구가 안 보이면 둘 다 <b>새로고침</b>해 주세요. 예전 HTML 파일이면 새 파일을 받아 주세요</li></ul>",
      0,
    ],
    [
      "up",
      "결투장: 물약 금지 · 해골 조정",
      "2026.12.22",
      "<ul><li>결투 중에는 <b>물약을 쓸 수 없어요</b>. 미리 마신 물약 효과도 결투가 시작되면 사라져요</li>" +
        "<li>네크로맨서의 해골이 버티는 횟수가 <b>때리는 직업마다</b> 달라요. 마법사는 스켈레톤 " +
        NEC_PVP.mag.join("번 · 거대 해골 ") +
        "번, 네크로맨서는 " +
        NEC_PVP.nec.join("번 · ") +
        "번, 다른 직업은 " +
        NEC_PVP.war.join("번 · ") +
        "번이에요</li></ul>",
      0,
    ],
    [
      "up",
      "내 정보 창 (" + kbL("info") + " 키)",
      "2026.12.22",
      "<ul><li><b>" +
        kbL("info") +
        " 키</b>를 누르면 한 대 피해 · 치명타 · 공격 속도 · 받는 피해 감소 · 세트 효과까지 지금 내 능력치를 한눈에 볼 수 있어요</li>" +
        "<li>휴대폰은 능력치 창 아래 <b>[내 정보 자세히]</b> 버튼을 누르세요. 물약과 버프를 쓰면 숫자가 바로 바뀌어요</li></ul>",
      0,
    ],
    [
      "up",
      "새 직업: 수호기사",
      "2026.12.22",
      "<ul><li><b>수호기사</b>: 적을 몰아 놓고 한꺼번에 터뜨리는 탱커. 전직 교관에서 고를 수 있고 <b>검사 무기</b>를 같이 써요. 받는 피해 -30%</li>" +
        "<li><b>기본 공격 방패 치기</b>: 앞쪽 여러 적을 밀어내지 않고 때려요</li>" +
        "<li><b>도발</b>: 둘레 적을 앞으로 끌어당기고 " +
        GRD_Q.t +
        "초 동안 나만 노리게 해요. 보스도 노려요</li>" +
        "<li><b>방패 막기</b>(2차): " +
        GRD_E.t +
        "초 동안 받는 피해 -70%, 끝나면 둘레가 폭발해요. 많이 막을수록 세져요</li>" +
        "<li><b>수호의 성역</b>(3차): " +
        GRD_R.t +
        "초 동안 성역 안의 나와 <b>파티원</b>이 받는 피해 -30%, 안의 적은 계속 피해</li></ul>",
      0,
    ],
    [
      "up",
      "네크로맨서 버프",
      "2026.12.22",
      "<ul><li><b>스켈레톤 피해 2배</b></li>" +
        "<li><b>다중 공격</b>(Z)일 때 스켈레톤이 노린 적 옆에 있는 <b>내가 때린 적</b>도 같이 베요 (60% 피해) → 몰이 사냥이 훨씬 빨라져요. 단일 공격은 그대로 한 놈만</li>" +
        "<li><b>결투장</b>: 네크로맨서의 해골을 때려서 없앨 수 있어요. 피해량과 상관없이 정해진 횟수만큼 때리면 사라져요 (머리 위 네모 = 남은 정도)</li></ul>",
      0,
    ],
    [
      "up",
      "용암 드래곤 새 패턴",
      "2026.12.21",
      "<ul><li><b>불바다</b>: 화염 폭발이 터진 자리가 잠깐 불타요. 밟고 있으면 피해 + 화상</li>" +
        "<li><b>화상</b>: 드래곤의 모든 공격에 맞으면 5초 동안 불타요 (불꽃 군주 세트 3개 = 화상 면역)</li>" +
        "<li><b>알</b>: 드래곤이 알을 낳아요. " +
        LD_EGG_T +
        "초 안에 못 부수면 새끼 드래곤이 나와요</li>" +
        "<li>가까이 붙으면 물기 · 휩쓰는 브레스 · 화염 유성우 · 비행 돌진 3번(맞으면 기절)</li></ul>",
      0,
    ],
    [
      "up",
      "마법사 버프 · 네크로맨서 기본 공격 범위",
      "2026.12.21",
      "<ul><li><b>마법사</b>: 기본 공격 피해 +22% · Q 화염 폭발 +25% · E 얼음 창 +25% · R 메테오 +20%</li>" +
        "<li><b>네크로맨서</b>: 기본 공격 범위 1.5배, 한 번에 8마리까지 · 스켈레톤 5마리 · 거대 해골 2마리 · 보스는 해골들이 훨씬 빠르게 쫓아가고, 보스가 숨거나 뛰어올라도 놓치지 않아요</li></ul>",
      0,
    ],
    [
      "up",
      "새 직업: 네크로맨서",
      "2026.12.21",
      "<ul><li><b>네크로맨서</b>: 보랏빛 스켈레톤을 불러 대신 싸우게 하는 직업. 전직 교관에서 고를 수 있어요. 전용 무기 <b>낫</b>만 쓸 수 있어요(사냥터마다 하나, 그 사냥터 무기 대신 나와요 · 상점에도 있어요)</li>" +
        "<li><b>기본 공격(J)</b> = 낫으로 앞쪽 반원 베기. <b>내가 때린 적만</b> 소환수가 공격해요(소환해도 바로 공격 안 함, 발밑 붉은 해골 원)</li>" +
        "<li><b>Z = 공격 방식</b>: 다중(때린 적들에게 나눠서) ↔ 단일(모두 한 놈만). 스킬 버튼 위 '다중/단일' 버튼도 같아요</li>" +
        "<li><b>Q 스켈레톤 소환</b>: 스켈레톤 5마리 8초(쿨 10초) · 적을 따라다니며 공격, 적이 없으면 나를 따라와요. 스켈레톤 피해는 내 무기 공격력 기준</li>" +
        "<li><b>E 스켈레톤 강화</b>(2차): 10초 동안 스켈레톤 피해 ×1.5 · 공격 속도 ×1.3(쿨 15초) · <b>R 거대 해골 소환</b>(3차): 거대 해골 2마리가 18초(쿨 25초) 동안 땅을 찍어 둘레 모든 적에게 큰 피해</li></ul>",
      0,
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
        [[kbL("info")], "내 정보 (공격력 · 방어 · 치명타 등 한눈에)"],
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
      "<ul><li>레벨마다 능력치 2포인트 (O 키)</li>" +
        "<li><b>Lv.10</b> 전직 (광장 아래 전직 교관)</li>" +
        "<li><b>Lv.100</b> 2차 전직 스킬 (10만 G, E 키)</li>" +
        "<li><b>Lv.300</b> 3차 전직 궁극기 (50만 G, R 키)</li></ul>",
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
        "<li>일반 몬스터 아이템 = 먼저 줍는 사람 · 보스 아이템 = 피해 준 사람 모두</li>" +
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
