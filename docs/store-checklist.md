# 앱스토어 준비 목록 (2026.12.29 조사)

스팀은 [steam-checklist.md](steam-checklist.md).

순서: **구글 플레이 먼저**, 애플은 그다음. 규칙은 바뀔 수 있으니 올리기 직전에 아래 링크를 다시 볼 것.

## 1. 먼저 정할 것 (유저)

- [x] **누가 하는 앱인지**: 누구나 하게 공개 (유저 2026.12.29)
- [ ] **문의받을 이메일**: 스토어와 개인정보처리방침에 적어야 함. 학교 메일 말고 게임용으로 새로 만들기
- [ ] **개발자 계정**: 구글 · 애플 모두 성인만 만들 수 있음 → 미성년자면 부모님(보호자) 계정으로. 한국 개발자는 이메일 · 전화번호가 스토어에 공개됨
- [ ] **빠칭코**: 도박 흉내로 보이면 한국에서는 따로 등급을 받아야 함 → 이름과 모양을 바꿀지, 앱에서는 뺄지
- [ ] **음악 5곡(lava · plaza · sking · slime · title)과 그림**: 어디서 났는지, 앱에 넣어도 되는지. 모르면 바꾸기

## 2. 게임에서 만들 것 (Claude)

- [x] 로그인: 누구나 만들 수 있는 아이디 (예전 학번 계정은 그대로). 로그인해야만 시작하는 것은 유지
- [x] 앱 안에서 **계정 삭제**(설정), 웹에서도 삭제(delete.html)
- [x] 채팅 · 닉네임: **신고, 차단, 욕설 거르기**
- [x] **개인정보처리방침 · 이용 약관** 페이지와 게임 안 링크, 처음 할 때 동의
- [ ] 개인정보처리방침에 연락처 넣고, 부모님과 한 번 읽어 보기
- [ ] 빠칭코 바꾸기 (위에서 정한 대로)
- [ ] 뽑기 확률 보여 주기
- [ ] 만든 사람들 · 쓴 자료(글꼴 · 이펙트 · supabase-js) 화면
- [ ] 안드로이드 앱 파일 만들기 (GitHub Actions, API 36 이상)
- [ ] 스토어 그림: 아이콘 512, 큰 그림 1024×500, 휴대폰 화면 사진, 짧은 설명 · 긴 설명
- [ ] 사람이 많아질 때 서버 무료 한도 확인

## 3. 구글 플레이에 올리는 순서

1. 개발자 계정 만들기 (부모님, 가입비 한 번)
2. 앱 만들기 → 등급 설문 · 데이터 안전 · 대상 연령 적기
3. **비공개 테스트: 12명 이상이 14일 연속** 참여 (2023.11.13 뒤에 만든 개인 계정)
4. 출시 신청 → 심사 → 공개

## 4. 애플은 나중에

- 1년에 99달러, 성인 계정
- 웹사이트를 그냥 감싼 앱은 거절될 수 있음(4.2) → 파일을 앱에 담고 휴대폰다운 기능이 있어야 함
- 앱 만들기에 맥이 필요 (GitHub Actions의 맥으로도 됨)
- 앱 안 계정 삭제(5.1.1), 욕설 거르기 · 신고 · 차단(1.2)은 구글과 같음

## 5. 근거

- 비공개 테스트: https://support.google.com/googleplay/android-developer/answer/14151465?hl=en
- 계정 만들기: https://support.google.com/googleplay/android-developer/answer/6223646?hl=en
- 유저가 쓰는 글(신고 · 차단): https://support.google.com/googleplay/android-developer/answer/9876937?hl=en
- 계정 삭제: https://support.google.com/googleplay/android-developer/answer/13327111?hl=en
- API 36: https://support.google.com/googleplay/android-developer/answer/11926878?hl=en
- 등급: https://support.google.com/googleplay/android-developer/answer/9859655?hl=en · https://support.google.com/googleplay/answer/6209544?hl=en
- 도박 정책: https://support.google.com/googleplay/android-developer/answer/9877032?hl=en
- 애플 심사 규칙: https://developer.apple.com/app-store/review/guidelines/
- 애플 가입: https://developer.apple.com/programs/enroll/
