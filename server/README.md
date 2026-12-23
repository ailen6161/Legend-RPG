# 새 서버 (Cloudflare) 만들고 옮기기

계정에서 하는 일은 모두 대시보드에서만 해요. 비밀번호나 키는 이 저장소에도, 채팅에도 적지 않아요.

1. **서버 만들기**: Workers & Pages → Create → Import a repository → GitHub 연결 → `Legend-RPG`
   - 이름 `legend-server` · Root directory `server` · Build command 비움 · Deploy command `npx wrangler deploy`
   - 만든 뒤 Settings → Build → Build watch paths(Include)를 `server/*`로 (게임만 고쳤을 때 서버가 다시 켜지지 않게)
2. **관리 비밀번호**: 그 Worker의 Settings → Variables and Secrets → Add → Type **Secret** · 이름 `ADMIN_KEY` · 값은 길게 → Deploy
3. **기록 뽑기**: Supabase SQL Editor에서 `tools/supabase-export.sql` (No limit) → Export → CSV
4. **기록 넣기**: `https://(서버 주소)/admin` → 1번 칸에서 CSV 넣기
5. `js/cf.js`의 `CF_URL`에 서버 주소를 넣고 게임을 올림 → 관리 페이지에서 **서버 열기**

되돌리기: `CF_URL = ""` → 예전 서버(Supabase)를 씀.
