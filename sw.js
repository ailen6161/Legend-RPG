/* ===== 파일 담아 두기 (서비스 워커. js/app.js가 링크로 열었을 때만 켬) =====
   유저 2026.12.27 "친구가 겜 만든거 크롬북에 앱처럼 설치 되던데 … 참고해봐": 한 번 받은 그림 · 코드를 기기에 담아 둬서
   다시 켤 때 새로 묻지 않아 빨리 열리고, 인터넷이 잠깐 끊겨도 열림.
   옛 파일이 남지 않게: 게임을 열 때마다 files.json(파일마다 해시)을 새로 받아, 담아 둔 것의 해시가 다르면 안 씀.
   담을 때도 내용 해시를 직접 재서 맞는 것만 담음(새 판이 올라가는 도중에 섞여 받은 것은 안 담김).
   페이지(index.html)는 늘 인터넷에서 먼저 받고, 못 받을 때만 담아 둔 것.
   files.json에 없는 것(version.json · 서버 통신 · app/)과 소리(이어 듣기 요청)는 손대지 않음.
   끄고 싶으면 이 파일을 `self.addEventListener("activate", () => self.registration.unregister())`만 남기고 올리면 됨 */
"use strict";
const BOX = "legendrpg-1",
  ROOT = new URL("./", self.location).href;
let H = null, // 지금 판의 { 길: 해시 }
  ready = null;
const box = () => caches.open(BOX);
const table = (j) => Object.assign({}, j.a, j.t);
/* 지금 판의 해시표: 새로 받아 보고, 3초 안에 못 받으면 담아 둔 것 */
async function load(fresh) {
  const c = await box();
  if (fresh) {
    try {
      const ab = new AbortController(),
        t = setTimeout(() => ab.abort(), 3000),
        r = await fetch(ROOT + "files.json?t=" + Date.now(), { cache: "no-store", signal: ab.signal });
      if (r.ok) {
        const s = await r.text();
        clearTimeout(t);
        H = table(JSON.parse(s));
        await c.put(ROOT + "files.json", new Response(s));
        return;
      }
      clearTimeout(t);
    } catch (e) {}
  }
  if (H) return;
  const r = await c.match(ROOT + "files.json");
  H = r ? table(await r.json()) : {};
}
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
/* 받은 것을 담기 (해시가 맞을 때만) */
async function keep(k, r) {
  try {
    const b = await r.arrayBuffer(),
      h = hex(await crypto.subtle.digest("SHA-256", b)).slice(0, 16);
    if (H[k] !== h) return;
    await (
      await box()
    ).put(
      ROOT + k,
      new Response(b, { headers: { "Content-Type": r.headers.get("Content-Type") || "", "X-H": h } }),
    );
  } catch (e) {} // 담을 자리가 없으면 그냥 안 담음
}
/* 없어진 파일 치우기 */
async function tidy() {
  if (!H || !H["index.html"]) return;
  const c = await box();
  for (const q of await c.keys()) {
    const k = decodeURI(q.url.slice(ROOT.length));
    if (k !== "files.json" && !H[k]) await c.delete(q);
  }
}
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const q = e.request;
  if (q.method !== "GET" || q.headers.has("range") || !q.url.startsWith(ROOT)) return;
  let k = decodeURI(q.url.slice(ROOT.length).replace(/[?#].*$/, ""));
  if (q.mode === "navigate") {
    if (k && k !== "index.html") return;
    ready = load(true);
    ready.catch(() => {});
    e.respondWith(
      fetch(q)
        .then((r) => {
          const c = r.clone();
          if (r.ok) e.waitUntil(ready.then(() => keep("index.html", c)).then(tidy, () => {}));
          return r;
        })
        .catch(async (x) => {
          const m = await (await box()).match(ROOT + "index.html");
          if (m) return m;
          throw x;
        }),
    );
    return;
  }
  if (!/^(js|css|img|fonts)\//.test(k)) return;
  e.respondWith(
    (async () => {
      let m = null;
      try {
        await (ready = ready || load(false));
        m = H[k] && (await (await box()).match(ROOT + k));
        if (m && m.headers.get("X-H") === H[k]) return m;
      } catch (x) {} // 담아 두기를 막아 둔 브라우저: 그냥 인터넷에서
      try {
        const r = await fetch(q);
        if (r.status === 200 && r.type === "basic" && H && H[k]) e.waitUntil(keep(k, r.clone()));
        return r;
      } catch (x) {
        if (m) return m; // 인터넷이 끊겼으면 예전 것이라도
        throw x;
      }
    })(),
  );
});
