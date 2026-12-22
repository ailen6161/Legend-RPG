// Supabase Edge Function "game" — 게임 파일 전달 (학교 계정에서 github이 막혔을 때 한 파일 HTML의 자동 업데이트용)
// 만드는 법: Supabase → Edge Functions → Deploy a new function → Via Editor → 이름 game → 아래를 붙여넣고 Deploy
//           → 만들어진 함수의 Details(설정)에서 "Verify JWT" 끄기
// 비밀 열쇠를 쓰지 않는다. 공개 저장소(ailen6161/Legend-RPG)의 게임 파일만 그대로 전달한다.
const SRC = "https://raw.githubusercontent.com/ailen6161/Legend-RPG/main/";
const OK = /^(index\.html|version\.json|files\.json|(css|js|js\/vendor|img|audio|fonts)\/[\w.\-]+)$/;
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET, OPTIONS" };
const TYPE: Record<string, string> = { png: "image/png", webp: "image/webp", jpg: "image/jpeg", gif: "image/gif", mp3: "audio/mpeg", ogg: "audio/ogg", woff2: "font/woff2", json: "application/json" };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const u = new URL(req.url);
  const p = u.pathname.replace(/^\/(functions\/v1\/)?game\//, "");
  if (req.method !== "GET" || !OK.test(p)) return new Response("not found", { status: 404, headers: CORS });
  const r = await fetch(SRC + p + u.search);
  if (!r.ok) return new Response("error", { status: 502, headers: CORS });
  return new Response(r.body, {
    headers: { ...CORS, "content-type": TYPE[p.split(".").pop() ?? ""] ?? "text/plain; charset=utf-8", "cache-control": u.searchParams.has("v") ? "public, max-age=86400" : "no-store" },
  });
});
