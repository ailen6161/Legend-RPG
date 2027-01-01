# 새 서버 (Cloudflare) 만들고 옮기기

계정에서 하는 일은 모두 대시보드에서만 해요. 비밀번호나 키는 이 저장소에도, 채팅에도 적지 않아요.

1. **서버 만들기**: Workers & Pages → Create → Import a repository → GitHub 연결 → `Legend-RPG`
   - 이름 `legend-server` · Root directory `server` · Build command 비움 · Deploy command `npx wrangler deploy`
   - 만든 뒤 Settings → Build → Build watch paths(Include)를 `server/*`로 (게임만 고쳤을 때 서버가 다시 켜지지 않게)
2. **관리 비밀번호**: 그 Worker의 Settings → Variables and Secrets → Add → Type **Secret** · 이름 `ADMIN_KEY` · 값은 길게 → Deploy
3. **기록 뽑기**: Supabase SQL Editor에서 `tools/supabase-export.sql` (No limit) → Export → CSV
4. **기록 넣기**: `https://(서버 주소)/admin` → 1번 칸에서 CSV 넣기
5. `js/cf.js`의 `CF_URL`에 서버 주소를 넣고 게임을 올림 → 관리 페이지에서 **서버 열기**

## 이메일 로그인 켜기 (돈 안 듦)

1. 게임용 구글 계정을 새로 만듦 (내 이름이나 학교가 안 드러나는 주소로. 받는 사람에게 보임)
2. 그 계정에서 **2단계 인증**을 켠 뒤 https://myaccount.google.com/apppasswords 에서 앱 비밀번호 16자리를 만듦
3. Worker의 Settings → Variables and Secrets에 **Secret** 두 개: `GMAIL_USER`(주소 전체) · `GMAIL_PASS`(16자리) → Deploy
4. 관리 페이지의 **시험 메일 보내기** → 받은 편지함에 오면 끝. 게임 로그인 창이 저절로 이메일로 바뀜

끄기: 두 Secret 중 하나를 지움 → 예전처럼 아이디로만. (이메일로 만든 계정은 그동안 새로 로그인할 수 없음)

되돌리기: `CF_URL = ""` → 예전 서버(Supabase)를 씀.
