/* ===== Legend RPG 서버 (Cloudflare, 유저 2026.12.23 "cloudflare로 옮길게") =====
   Worker는 전달만 하고, 모든 일은 Durable Object "World" 하나가 함: 로그인 · 기록(SQLite) · 멀티 채널(WebSocket) · 관리 페이지.
   하나로 모은 이유: 무료 한도가 하루 13,000 GB-s라 하루 종일 켜진 것은 한 개까지만 됨(하나 = 11,059).
   게임 쪽 짝은 js/cf.js. 비밀 값은 모두 대시보드에서 넣는 Secret이고 이 저장소에는 없다: ADMIN_KEY,
   이메일 로그인용 GMAIL_USER · GMAIL_PASS(둘 다 있어야 켜짐). */
import { DurableObject } from "cloudflare:workers";
import bcrypt from "./bcrypt.js";
import ADMIN from "./admin.js";
import { gmail } from "./mail.js";

const DOMAIN = "hanilgo.cnehs.kr";
/* 있을 수 있는 학번 (예전 계정. 로그인만 되고 새 가입은 안 받음) */
const ID_OK = /^202[4-7][1-3][1-5](0[1-9]|1\d|2[0-6])@hanilgo\.cnehs\.kr$/;
/* 누구나 만드는 아이디 (유저 2026.12.29 "누구나 하게 공개"): 영문으로 시작하는 4~16자. 안에서는 아이디@legend 로 적음 */
const NEW_OK = /^[a-z][a-z0-9_]{3,15}@legend$/;
/* 게임 · 관리 페이지가 보낸 아이디(또는 예전 게임이 보낸 메일) → 표의 열쇠 */
const mail = (v) => {
  const s = String(v || "")
    .trim()
    .toLowerCase();
  return !s || s.includes("@") ? s : s + "@" + (/^\d/.test(s) ? DOMAIN : "legend");
};
/* 이메일 로그인 (유저 2027.1.1 "이메일치고 확인 코드 받아서 로그인"). 보내는 것은 mail.js, 지메일 한도가 하루 500통쯤 */
const ADDR_OK =
  /^[a-z0-9][a-z0-9._%+\-]{0,63}@[a-z0-9](?:[a-z0-9\-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9\-]*[a-z0-9])?)*\.[a-z]{2,24}$/;
const CODE_MS = 6e5 /* 코드는 10분 */,
  CODE_TRY = 5,
  MAIL_DAY = 450,
  MAIL_NEW = 350; /* 처음 보는 주소에는 하루 이만큼만: 장난으로 한도를 다 써도 원래 하던 사람은 로그인되게 */
/* 화면에 보일 때: ab***@gmail.com */
const veil = (a) => {
  const [n, d] = String(a).split("@");
  return n.slice(0, n.length > 3 ? 2 : 1) + "***@" + d;
};
/* 약관 · 개인정보처리방침 · 계정 삭제 쪽 (저장소의 html 파일을 그대로 보여 줌) */
const PAGE = { "/privacy": "privacy.html", "/terms": "terms.html", "/delete": "delete.html" };
const REP_KIND = ["욕설 · 놀림", "나쁜 이름", "개인정보", "그 밖", "문의"];
const DAY = 864e5;
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "content-type",
  "access-control-allow-methods": "GET, POST, OPTIONS",
};
const json = (o, s = 200) =>
  new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "content-type": "application/json" } });

/* 게임 파일 전달 (학교에서 github이 막혔을 때 한 파일 HTML의 자동 업데이트용) */
const SRC = "https://raw.githubusercontent.com/ailen6161/Legend-RPG/main/";
const FILE_OK = /^(index\.html|version\.json|files\.json|(css|js|js\/vendor|img|audio|fonts)\/[\w.\-]+)$/;
const TYPE = {
  png: "image/png",
  webp: "image/webp",
  jpg: "image/jpeg",
  gif: "image/gif",
  mp3: "audio/mpeg",
  ogg: "audio/ogg",
  woff2: "font/woff2",
  json: "application/json",
};

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
    if (u.pathname.startsWith("/game/")) {
      const p = u.pathname.slice(6);
      if (req.method !== "GET" || !FILE_OK.test(p))
        return new Response("not found", { status: 404, headers: CORS });
      const r = await fetch(SRC + p + u.search);
      if (!r.ok) return new Response("error", { status: 502, headers: CORS });
      return new Response(r.body, {
        headers: {
          ...CORS,
          "content-type": TYPE[p.split(".").pop()] || "text/plain; charset=utf-8",
          "cache-control": u.searchParams.has("v") ? "public, max-age=86400" : "no-store",
        },
      });
    }
    if (PAGE[u.pathname] && req.method === "GET") {
      const r = await fetch(SRC + PAGE[u.pathname]);
      return new Response(r.ok ? r.body : "error", {
        status: r.ok ? 200 : 502,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "public, max-age=300",
          "x-frame-options": "DENY",
        },
      });
    }
    if (u.pathname === "/admin" && req.method === "GET")
      return new Response(ADMIN, {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
          "x-frame-options": "DENY",
          "referrer-policy": "no-referrer",
        },
      });
    if (
      u.pathname === "/ws" ||
      ((u.pathname === "/api" || u.pathname === "/admin/api") && req.method === "POST")
    ) {
      const id = env.WORLD.idFromName("main");
      return env.WORLD.get(id, { locationHint: "apac" }).fetch(req);
    }
    return new Response("Legend RPG", { headers: { "content-type": "text/plain" } });
  },
};

const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const enc = new TextEncoder();
const rnd = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async (s) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
function same(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function pbk(pw, salt) {
  const k = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return hex(
    await crypto.subtle.deriveBits(
      { name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 100000 },
      k,
      256,
    ),
  );
}
async function mkHash(pw) {
  const s = rnd(16);
  return "pbk$" + s + "$" + (await pbk(pw, s));
}
class Err extends Error {}
const bad = (m) => {
  throw new Err(m);
};
const iso = (v) => {
  const t = Date.parse(v);
  return isFinite(t) ? t : Date.now();
};

export class World extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      create table if not exists users(email text primary key, id text not null, hash text not null, at int, last int, ok int not null default 0) without rowid;
      create table if not exists sessions(k text primary key, email text not null, at int) without rowid;
      create table if not exists saves(email text primary key, nick text, lv int, data text not null, at text, xp real) without rowid;
      create table if not exists bans(email text primary key, at int) without rowid;
      create table if not exists devs(email text primary key) without rowid;
      create table if not exists boosts(id integer primary key, sid text not null, xp real, until int, memo text);
      create table if not exists cmds(id integer primary key, email text not null, kind text, data text, by_email text, at int);
      create table if not exists log(id integer primary key, email text, at int, lv0 int, lv int, gold real, why text);
      create table if not exists cfg(k text primary key, v int) without rowid;
      create table if not exists reports(id integer primary key, by_e text not null, to_e text not null, nick text, kind int, said text, at int, done int not null default 0);
      create table if not exists mutes(email text primary key, until int) without rowid;
      create table if not exists mails(addr text primary key, email text not null unique, at int) without rowid;
      create table if not exists codes(addr text primary key, h text not null, why text, acc text, at int, n int, w int, s int) without rowid;
    `);
    /* 맨 처음 만들 때 한 번만 닫힌 채로: 기록을 다 넣은 뒤 관리 페이지에서 연다 (다시 켜질 때마다 하면 저절로 닫힘) */
    if (!this.one("select 1 from cfg where k='min_ver'"))
      this.sql.exec("insert into cfg values('close_at', 1), ('min_ver', 0)");
    this.fails = new Map();
    this.said = new Map(); /* 기기 id → 방금 한 채팅 (신고 증거, 메모리에만) */
    this.sql.exec("delete from reports where at<?", Date.now() - 90 * DAY);
    this.sql.exec("delete from mutes where until<?", Date.now());
    this.sql.exec("delete from codes where at<?", Date.now() - DAY);
    this.lastLog = new Map();
    /* 채널 이름 → 들어온 소켓들. 잠들었다 깨면 소켓에 붙여 둔 메모(attachment)로 되살림 */
    this.ch = new Map();
    this.st = new Map();
    for (const ws of ctx.getWebSockets()) {
      const a = ws.deserializeAttachment() || { c: {} };
      this.st.set(ws, a);
      for (const c of Object.keys(a.c)) this.room(c).add(ws);
    }
    /* 오늘 받은 메시지 수 (count) */
    const n = (k) => (this.one("select v from cfg where k=?", k) || { v: 0 }).v;
    this.md = n("msg_day");
    this.mn = this.ms = n("msg_n");
    this.count(0);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }
  one(q, ...a) {
    return this.sql.exec(q, ...a).toArray()[0];
  }
  all(q, ...a) {
    return this.sql.exec(q, ...a).toArray();
  }
  room(c) {
    let r = this.ch.get(c);
    if (!r) this.ch.set(c, (r = new Set()));
    return r;
  }

  /* ---------- 오늘 통신량 ----------
     무료 한도: 하루(09:00에 새로) 요청 10만 개, 받은 WebSocket 메시지 20개 = 요청 1개 → 메시지로 200만 개.
     넘으면 그날은 서버가 멈추므로, 많이 쓰면 게임들에 알려 천천히 보내게 함 (js/net.js netEvery) */
  count(n) {
    const d = Math.floor(Date.now() / 864e5);
    if (d !== this.md) {
      this.md = d;
      this.mn = 0;
      this.ms = -1;
    }
    this.mn += n;
    /* 잠들면 잊어버리므로 가끔 적어 둠 (하루 약 1000번) */
    if (this.ms < 0 || this.mn - this.ms >= 2000) {
      this.ms = this.mn;
      this.sql.exec("insert or replace into cfg values('msg_day', ?), ('msg_n', ?)", d, this.mn);
    }
    const q = this.mn > 1.5e6 ? 2 : this.mn > 9e5 ? 1 : 0;
    if (q === this.mq) return;
    this.mq = q;
    for (const ws of this.st.keys())
      try {
        ws.send(JSON.stringify(["q", q]));
      } catch (e) {}
  }

  /* ---------- 누구인지 ---------- */
  closeLeft() {
    const r = this.one("select v from cfg where k='close_at'");
    return r ? Math.round(r.v - Date.now() / 1000) : null;
  }
  closed() {
    const l = this.closeLeft();
    return l !== null && l <= 0;
  }
  banned(em) {
    return !!this.one("select 1 from bans where email=?", em);
  }
  dev(em) {
    return !!em && !!this.one("select 1 from devs where email=?", em);
  }
  /* 새 아이디이거나, 있을 수 있는 학번이거나, 관리 페이지에서 따로 허용한 학번 (유저 2026.12.24: 규칙 전부터 키우던 계정) */
  idOk(em) {
    return NEW_OK.test(em) || ID_OK.test(em) || !!this.one("select 1 from cfg where k=?", "idok:" + em);
  }
  gate(em) {
    if (!em) return "login";
    if (this.closed() || this.banned(em) || !this.idOk(em)) return "no";
    const u = this.one("select ok from users where email=?", em);
    return u && u.ok ? "ok" : u ? "wait" : "login";
  }
  async who(token) {
    if (typeof token !== "string" || token.length !== 64) return "";
    const r = this.one("select email from sessions where k=?", await sha(token));
    return r && !this.banned(r.email) ? r.email : "";
  }
  drop(em) {
    this.sql.exec("delete from sessions where email=?", em);
    for (const [ws, a] of this.st) if (a.e === em) this.bye(ws, 4001);
  }

  async fetch(req) {
    const u = new URL(req.url);
    this.count(20);
    if (u.pathname === "/ws") {
      if (req.headers.get("upgrade") !== "websocket") return new Response("ws", { status: 426 });
      if (this.st.size >= 300) return new Response("full", { status: 503 });
      const [me, you] = Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(you);
      const a = { e: "", id: "", c: {} };
      this.st.set(you, a);
      you.serializeAttachment(a);
      return new Response(null, { status: 101, webSocket: me });
    }
    let b;
    try {
      const t = await req.text();
      if (t.length > 6e6) return json({ error: "too big" }, 413);
      b = JSON.parse(t);
    } catch (e) {
      return json({ error: "bad request" }, 400);
    }
    try {
      if (u.pathname === "/admin/api") return json({ data: await this.admin(b) });
      const ip = req.headers.get("cf-connecting-ip") || "",
        v = b.a || {};
      if (b.op === "signup" || b.op === "login")
        return json({ data: await this.login(b.op === "signup", v, ip) });
      if (b.op === "mail_on") return json({ data: this.mailOn() ? 1 : 0 });
      if (b.op === "code_in") return json({ data: await this.codeIn(v, ip) });
      const em = await this.who(b.token);
      if (b.op === "code") return json({ data: await this.codeSend(v, em, ip) });
      if (b.op === "delete_me") return json({ data: await this.erase(v, ip, em) });
      if (b.op === "code_peek" && this.env.TEST && !this.env.SMTP_TEST)
        return json({ data: this.peek || "" }); /* 시험 서버에서만 */
      return json({ data: await this.op(String(b.op), v, em, b.token) });
    } catch (e) {
      if (!(e instanceof Err)) console.error(e.stack);
      return json({ error: e instanceof Err ? e.message : "server error" });
    }
  }

  /* ---------- 멀티: 글자 그대로 전달 (JSON을 풀지 않아 빠름) ----------
     받는 것: "b|채널|이벤트|{\"f\":\"내id\"…}" 방송 · 그 밖은 JSON [번호, 할 일, 값]
     보내는 것: 방송은 그대로 · ["r",번호,답,오류] · ["p",채널,{id:메모 또는 null},처음] 접속자 · ["d"] 개발자 명령 옴 · ["q",단계] 오늘 통신량 */
  async webSocketMessage(ws, m) {
    const a = this.st.get(ws);
    if (!a || typeof m !== "string") return;
    this.count(1);
    const now = Date.now();
    if (now - (a.rt || 0) > 5000) {
      a.rt = now;
      a.rn = 0;
    }
    if (++a.rn > 400) return this.bye(ws); /* 5초에 400개 넘게 = 정상 게임이 아님 */
    if (m.charCodeAt(0) === 98 && m.charCodeAt(1) === 124) {
      if (m.length > 65536) return;
      const i = m.indexOf("|", 2),
        c = m.slice(2, i),
        j = m.indexOf("|", i + 1);
      /* 보낸 사람 id는 접속할 때 정한 것만: 남인 척 못 함 */
      if (i < 0 || j < 0 || !(c in a.c) || !m.startsWith('{"f":"' + a.id + '"', j + 1)) return;
      if (m.startsWith("chat|", i + 1) && !this.chatOk(ws, a, m.slice(j + 1), now)) return;
      for (const o of this.room(c))
        if (o !== ws)
          try {
            o.send(m);
          } catch (e) {}
      return;
    }
    if (m.length > 400000) return;
    let q;
    try {
      q = JSON.parse(m);
    } catch (e) {
      return;
    }
    if (!Array.isArray(q)) return;
    let r = null,
      er = null;
    try {
      r = await this.wsOp(ws, a, String(q[1]), q[2] || {});
    } catch (e) {
      if (!(e instanceof Err)) console.error(e.stack);
      er = e instanceof Err ? e.message : "server error";
    }
    if (q[0])
      try {
        ws.send(JSON.stringify(["r", q[0], r, er]));
      } catch (e) {}
  }
  async wsOp(ws, a, op, v) {
    if (op === "hello") {
      const e = v.token ? await this.who(v.token) : "",
        id = String(v.id || "");
      if (!/^p\w{4,30}$/.test(id)) bad("bad id");
      /* 같은 id가 이미 있으면: 같은 사람의 끊긴 옛 연결이면 치우고, 남이면 거절 */
      for (const [o, b] of this.st)
        if (o !== ws && b.id === id) {
          if (b.e !== e) bad("bad id");
          this.bye(o, 4002); /* 같은 기기의 새 창: 옛 창은 다시 붙지 않음 */
        }
      if (a.id && a.id !== id) bad("bad id");
      a.id = id;
      a.e = e;
      a.k = v.token ? await sha(v.token) : "";
      ws.serializeAttachment(this.keep(a));
      return { login: !!e, q: this.mq };
    }
    if (op === "join") {
      const c = String(v.c || "");
      if (!a.id || !/^legend-[\w-]{1,100}$/.test(c) || Object.keys(a.c).length >= 8) bad("bad channel");
      const test = c.startsWith("legend-test-");
      if (test ? this.env.TEST !== "1" : this.gate(a.e) !== "ok") bad("denied");
      a.c[c] = null;
      this.room(c).add(ws);
      ws.serializeAttachment(this.keep(a));
      if (v.p) {
        const all = {};
        for (const o of this.room(c)) {
          const b = this.st.get(o);
          if (b && b.c[c]) all[b.id] = b.c[c];
        }
        ws.send(JSON.stringify(["p", c, all, 1]));
      }
      return 1;
    }
    if (op === "leave") {
      this.leave(ws, a, String(v.c || ""));
      ws.serializeAttachment(this.keep(a));
      return 1;
    }
    if (op === "track") {
      const c = String(v.c || "");
      if (!(c in a.c) || typeof v.m !== "object" || JSON.stringify(v.m).length > 3000) bad("bad track");
      a.c[c] = v.m;
      ws.serializeAttachment(this.keep(a));
      this.tell(c, { [a.id]: v.m });
      return 1;
    }
    if (op === "report") return this.report(a, v);
    return this.op(op, v, a.e, null);
  }

  /* ---------- 채팅 지키기 (유저 2026.12.29 "누구나 하게 공개") ----------
     채팅은 저장하지 않음. 마지막 10줄만 잠깐 기억했다가, 신고가 오면 그것만 증거로 남김(신고한 사람이 지어낼 수 없음).
     하루 안에 서로 다른 5명(만든 지 하루 넘은 계정만 셈)이 채팅을 신고하면 그 사람 채팅만 하루 멈춤. 관리 페이지 6번에서 보고 풀거나 정지 */
  chatOk(ws, a, raw, now) {
    const r = a.e && this.one("select until from mutes where email=?", a.e);
    if (r && r.until > now) {
      try {
        ws.send(JSON.stringify(["m", r.until]));
      } catch (e) {}
      return false;
    }
    let p;
    try {
      p = JSON.parse(raw);
    } catch (e) {
      return false;
    }
    let s = this.said.get(a.id);
    if (!s) {
      if (this.said.size > 400) this.said.delete(this.said.keys().next().value);
      this.said.set(a.id, (s = { L: [] }));
    }
    if (s.e !== a.e) s.L = []; /* 남의 기기 id를 흉내 내 한 말이 그 사람 증거로 섞이지 않게 */
    s.e = a.e;
    s.n = String(p.n || "").slice(0, 20);
    s.L = s.L.filter((x) => now - x[0] < 36e5);
    if (s.L.filter((x) => now - x[0] < 6e4).length >= 12) return false; /* 게임은 1분에 10번까지 */
    s.L.push([now, String((p.d && p.d.m) || "").slice(0, 60)]);
    if (s.L.length > 12) s.L.shift();
    return true;
  }
  report(a, v) {
    if (!a.e) bad("login");
    const now = Date.now(),
      ask = v.kind === 4,
      text = String(v.text || "")
        .trim()
        .slice(0, 500);
    if (this.one("select count(*) n from reports where by_e=? and at>?", a.e, now - DAY).n >= 10)
      bad("too many");
    if (ask) {
      if (text.length < 2) bad("empty");
      this.sql.exec("insert into reports(by_e,to_e,nick,kind,said,at) values(?,'','',4,?,?)", a.e, text, now);
      return 1;
    }
    const s = this.said.get(String(v.id)) || {};
    let to = s.e || "";
    if (!to) for (const b of this.st.values()) if (b.id === v.id) to = b.e;
    if (!to) bad("gone");
    if (to === a.e) bad("self");
    const L = (s.L || []).slice(-10).map((x) => x[1]);
    this.sql.exec("delete from reports where by_e=? and to_e=? and done=0", a.e, to);
    this.sql.exec(
      "insert into reports(by_e,to_e,nick,kind,said,at) values(?,?,?,?,?,?)",
      a.e,
      to,
      s.n || String(v.nick || "").slice(0, 20),
      [0, 1, 2, 3].includes(v.kind) ? v.kind : 3,
      L.join("\n"),
      now,
    );
    const n = this.one(
      "select count(distinct r.by_e) n from reports r join users u on u.email=r.by_e where r.to_e=? and r.done=0 and r.at>? and u.at<?",
      to,
      now - DAY,
      now - DAY,
    ).n;
    if (n >= 5 && L.length) this.mute(to, now + DAY);
    return 1;
  }
  mute(em, until) {
    const r = this.one("select until from mutes where email=?", em);
    if (!r || r.until < until) this.sql.exec("insert or replace into mutes values(?,?)", em, until);
  }
  keep(a) {
    return { e: a.e, id: a.id, c: a.c, k: a.k };
  }
  tell(c, d, not) {
    const s = JSON.stringify(["p", c, d]);
    for (const o of this.room(c))
      if (o !== not)
        try {
          o.send(s);
        } catch (e) {}
  }
  leave(ws, a, c) {
    if (!(c in a.c)) return;
    const had = a.c[c];
    delete a.c[c];
    const r = this.room(c);
    r.delete(ws);
    if (had) this.tell(c, { [a.id]: null });
    if (!r.size) this.ch.delete(c);
  }
  bye(ws, code) {
    const a = this.st.get(ws);
    if (a) for (const c of Object.keys(a.c)) this.leave(ws, a, c);
    this.st.delete(ws);
    try {
      ws.close(code || 1000, "bye");
    } catch (e) {}
  }
  webSocketClose(ws) {
    this.bye(ws);
  }
  webSocketError(ws) {
    this.bye(ws);
  }

  /* ---------- 게임이 시키는 일 ---------- */
  async op(op, v, em, token) {
    if (op === "min_ver") return this.closed() ? 99999999 : this.one("select v from cfg where k='min_ver'").v;
    if (op === "close_left") return this.closeLeft();
    if (op === "net_gate") return this.gate(em);
    if (!em) bad("login");
    const d = this.dev(em);
    switch (op) {
      case "logout":
        if (token) this.sql.exec("delete from sessions where k=?", await sha(token));
        return 1;
      case "mail_get" /* 내 계정에 연결된 메일(가려서) · 비밀번호가 있는지 · 메일을 쓸 수 있는지 */: {
        const a = this.addrOf(em);
        return { mail: a ? veil(a) : "", pw: this.hasPw(em) ? 1 : 0, on: this.mailOn() ? 1 : 0 };
      }
      case "mail_link": {
        const a = this.addr({ to: v.to }),
          c = await this.codeOk(a, v, "link");
        if (c.acc !== em) bad("code old");
        const own = this.one("select email from mails where addr=?", a);
        this.codeUse(a, c);
        if (own && own.email !== em) bad("mail used");
        this.ctx.storage.transactionSync(() => {
          this.sql.exec("delete from mails where email=?", em);
          this.sql.exec("insert into mails values(?,?,?)", a, em, Date.now());
        });
        return { mail: veil(a) };
      }
      case "load":
      case "peek": {
        const e = v.email && d ? mail(v.email) : em,
          r = this.one("select * from saves where email=?", e);
        if (!r) return null;
        if (op === "load")
          return { email: e, nick: r.nick, lv: r.lv, updated_at: r.at, data: JSON.parse(r.data) };
        return { email: e, nick: r.nick, lv: r.lv, updated_at: r.at, dlv: r.lv, dxp: r.xp };
      }
      case "save":
        return this.save(em, v);
      case "boosts":
        return this.all(
          "select xp, until from boosts where sid in ('*', ?) and until>?",
          em.split("@")[0],
          Date.now(),
        ).map((b) => ({ xp: b.xp, until: new Date(b.until).toISOString() }));
      case "claim": {
        const L = this.all("select id, kind, data from cmds where email=? order by id", em);
        if (L.length) this.sql.exec("delete from cmds where email=? and id<=?", em, L[L.length - 1].id);
        return L.map((c) => ({ id: c.id, kind: c.kind, data: JSON.parse(c.data) }));
      }
      case "is_dev":
        return d;
    }
    if (!d) bad("not dev");
    switch (op) {
      case "dev_cmd": {
        if (!["lv", "item", "gold", "boost"].includes(v.kind) || !v.email) bad("bad cmd");
        const to = mail(v.email);
        this.sql.exec(
          "insert into cmds(email,kind,data,by_email,at) values(?,?,?,?,?)",
          to,
          v.kind,
          JSON.stringify(v.data || {}).slice(0, 2000),
          em,
          Date.now(),
        );
        if (v.kind === "lv") this.lvOk(to);
        for (const [ws, a] of this.st)
          if (a.e === to)
            try {
              ws.send('["d"]');
            } catch (e) {}
        return 1;
      }
      case "boost_add":
        return this.boostAdd(v);
      case "boost_end":
        this.sql.exec(
          "update boosts set until=? where sid=? and until>?",
          Date.now(),
          String(v.sid),
          Date.now(),
        );
        return 1;
      case "dev_pending":
        return this.all(
          "select u.id user_id, u.email, s.nick, s.lv, u.at from users u left join saves s on s.email=u.email where u.ok=0 and u.email not in (select email from bans) order by u.at limit 100",
        )
          .filter((u) => this.idOk(u.email))
          .map((u) => ({ ...u, at: new Date(u.at).toISOString() }));
      case "dev_approve":
        this.sql.exec("update users set ok=1 where id=?", String(v.uid));
        return true;
      case "dev_reject": {
        const u = this.one("select email, ok from users where id=?", String(v.uid));
        if (!u || u.ok) return false;
        this.drop(u.email);
        /* 예전 서버에서 가져온 기록(ok였던 학번)은 users에 ok=1로 남아 있으므로 여기 오는 것은 새 가입뿐 */
        if (!this.one("select 1 from cfg where k=?", "keep:" + u.email))
          this.sql.exec("delete from saves where email=?", u.email);
        this.sql.exec("delete from users where id=?", String(v.uid));
        return true;
      }
    }
    bad("bad op");
  }
  boostAdd(v) {
    const xp = +v.xp,
      t = Date.parse(v.until);
    if (
      !(v.sid === "*" || /^(202\d{5}|[a-z][a-z0-9_]{3,15})$/.test(v.sid)) ||
      !(xp >= 1 && xp <= 10) ||
      !isFinite(t)
    )
      bad("bad boost");
    this.sql.exec(
      "insert into boosts(sid,xp,until,memo) values(?,?,?,?)",
      v.sid,
      xp,
      t,
      String(v.memo || "").slice(0, 100),
    );
    return 1;
  }
  lvOk(em) {
    this.sql.exec("insert or replace into cfg values(?,?)", "lvok:" + em, Date.now());
  }
  /* 한곳(IP)에서 너무 많이 하는 것 막기. IP는 메모리에만 잠깐 둠(저장 안 함). 학교는 한 IP를 같이 써서 넉넉하게 */
  slow(k, max, ms) {
    const now = Date.now(),
      f = this.fails.get(k) || { n: 0, t: now };
    if (now - f.t > ms) {
      f.n = 0;
      f.t = now;
    }
    if (++f.n > max) bad("too many tries");
    if (this.fails.size > 5000) this.fails.clear();
    this.fails.set(k, f);
  }
  /* 비밀번호가 맞으면 그 사람 줄, 틀리면 오류 */
  async check(em, pw, ip) {
    this.slow("ip:" + ip, 120, 300000);
    const f = this.fails.get(em) || { n: 0, t: 0 };
    if (f.n >= 10 && Date.now() - f.t < 300000) bad("too many tries");
    const u = this.one("select * from users where email=?", em);
    let ok = false;
    if (u && u.hash.startsWith("pbk$")) {
      const p = u.hash.split("$");
      ok = same(await pbk(pw, p[1]), p[2]);
    } else if (u && u.hash) {
      /* 예전 서버(Supabase)에서 가져온 비밀번호: 맞으면 새 방식으로 바꿔 둠 */
      ok = bcrypt.compareSync(pw, u.hash);
      if (ok) this.sql.exec("update users set hash=? where email=?", await mkHash(pw), em);
    }
    if (!ok) {
      this.fails.set(em, { n: Date.now() - f.t < 300000 ? f.n + 1 : 1, t: Date.now() });
      bad("invalid credentials");
    }
    this.fails.delete(em);
    return u;
  }
  async login(isNew, v, ip) {
    const em = mail(v.email),
      pw = String(v.pw || "");
    if (isNew && !NEW_OK.test(em))
      bad(
        /^\d/.test(em)
          ? "학번으로는 새로 가입할 수 없어요. 새로고침한 뒤 새 아이디를 만들어 주세요"
          : "bad id",
      );
    if (!this.idOk(em)) bad("없는 학번이에요");
    if (this.closed()) bad("closed");
    if (pw.length < 6 || pw.length > 72) bad("weak password");
    let u;
    if (isNew) {
      if (v.agree !== 1) bad("agree");
      const used = () => this.one("select 1 from users where email=?", em) || this.banned(em);
      if (used()) bad("already registered");
      this.slow("new:" + ip, 30, 36e5);
      this.slow("new", 300, 36e5);
      const id = crypto.randomUUID(),
        h = await mkHash(pw);
      if (used()) bad("already registered");
      this.sql.exec(
        "insert into users(email,id,hash,at,last,ok) values(?,?,?,?,?,1)",
        em,
        id,
        h,
        Date.now(),
        Date.now(),
      );
      u = { email: em, id };
    } else {
      u = await this.check(em, pw, ip);
      if (this.banned(em)) bad("user is banned");
      this.sql.exec("update users set last=? where email=?", Date.now(), em);
    }
    return this.session(em, u.id);
  }
  async session(em, id) {
    const token = rnd(32);
    this.sql.exec("delete from sessions where email=? and at<?", em, Date.now() - 90 * DAY);
    this.sql.exec("insert into sessions values(?,?,?)", await sha(token), em, Date.now());
    return { access_token: token, user: { id, email: em } };
  }

  /* ---------- 이메일 로그인 ----------
     mails: 메일 주소 → 계정 열쇠 (한 계정에 하나). codes: 보낸 코드(되돌릴 수 없는 값), 무엇에 쓸지(why), 누가 부탁했는지(acc).
     why = in 로그인·가입 · link 쓰던 계정에 메일 연결 · del 계정 삭제. 다른 일에 받은 코드는 안 맞음 */
  mailOn() {
    if (this.env.TEST) return !this.env.NOMAIL;
    return !!(this.env.GMAIL_USER && this.env.GMAIL_PASS);
  }
  addrOf(em) {
    return (this.one("select addr from mails where email=?", em) || { addr: "" }).addr;
  }
  hasPw(em) {
    const u = this.one("select hash from users where email=?", em);
    return !!(u && u.hash);
  }
  /* to = 적은 메일 주소, 또는 acc = 이 기기 목록에서 고른 계정(주소는 서버만 앎) */
  addr(v) {
    const a = v.acc
      ? this.addrOf(mail(v.acc))
      : String(v.to || "")
          .trim()
          .toLowerCase();
    if (v.acc && !a) bad("no mail");
    if (a.length > 100 || !ADDR_OK.test(a) || a.includes("..")) bad("bad mail");
    return a;
  }
  async codeSend(v, em, ip) {
    if (!this.mailOn()) bad("mail off");
    if (this.closed()) bad("closed");
    const why = ["in", "link", "del"].includes(v.why) ? v.why : bad("bad op");
    this.slow("code:" + ip, 30, 36e5);
    if (why === "link") {
      if (!em) bad("login");
      if (!this.hasPw(em)) bad("denied"); /* 메일로만 들어오는 계정은 그 메일이 열쇠 */
      await this.check(em, String(v.pw || ""), ip);
    }
    const a = why === "del" && em && !v.to ? this.addr({ acc: em }) : this.addr(v),
      own = this.one("select email from mails where addr=?", a),
      now = Date.now();
    if (why === "in" && own && this.banned(own.email)) bad("user is banned");
    if (why === "del" && !own) return { to: veil(a), wait: 60 }; /* 없는 주소라고 알려 주지 않음 */
    const c = this.one("select * from codes where addr=?", a);
    if (c && now - c.at < 60000) bad("wait " + Math.ceil((60000 - (now - c.at)) / 1000));
    /* 한 주소에 하루 10통까지 */
    const fresh = !c || now - c.w > DAY;
    if (!fresh && c.s >= 10) bad("too many mail");
    const d = Math.floor(now / DAY),
      day = this.one("select v from cfg where k='mail_day'"),
      n = day && day.v === d ? this.one("select v from cfg where k='mail_n'").v : 0;
    if (n >= (own ? MAIL_DAY : MAIL_NEW)) bad("mail full");
    /* 000000~999999 고르게 */
    let r;
    do r = crypto.getRandomValues(new Uint32Array(1))[0];
    while (r >= 4294000000);
    const code = String(r % 1000000).padStart(6, "0"),
      salt = rnd(8);
    this.sql.exec("insert or replace into cfg values('mail_day',?),('mail_n',?)", d, n + 1);
    /* 기다리는 사이에 또 누르지 못하게 자리부터 잡음 (h가 비면 어떤 코드도 안 맞음) */
    this.sql.exec(
      "insert or replace into codes values(?,?,?,?,?,0,?,?)",
      a,
      "",
      why,
      why === "link" ? em : "",
      now,
      fresh ? now : c.w,
      fresh ? 1 : c.s + 1,
    );
    const h = salt + "$" + (await sha(salt + code + a));
    if (!(await this.mailGo(a, code, why))) {
      /* 못 보냈으면 바로 다시 눌러 볼 수 있게 */
      this.sql.exec("update codes set at=? where addr=? and at=?", now - 55000, a, now);
      bad("mail fail");
    }
    this.sql.exec("update codes set h=? where addr=? and at=?", h, a, now);
    return { to: veil(a), wait: 60 };
  }
  async mailGo(a, code, why) {
    if (this.env.TEST && !this.env.SMTP_TEST) {
      this.peek = code;
      return true;
    }
    const what = { in: "로그인", link: "이메일 연결", del: "계정 삭제" }[why],
      warn =
        why === "del"
          ? "이 코드를 적으면 계정과 기록이 모두 지워져요. 부탁한 적이 없으면 아무에게도 알려 주지 마세요."
          : "부탁한 적이 없으면 이 메일은 무시하세요. 코드는 아무에게도 알려 주지 마세요.";
    const er = await gmail(
      this.env,
      a,
      "[Legend RPG] " + what + " 코드 " + code,
      what + " 코드: " + code + "\n\n10분 안에 게임에 적어 주세요.\n" + warn,
      '<div style="font-family:sans-serif;color:#3b2314;max-width:420px;padding:20px"><p style="font-size:16px;margin:0">Legend RPG ' +
        what +
        ' 코드</p><p style="font-size:34px;letter-spacing:8px;font-weight:bold;margin:16px 0">' +
        code +
        '</p><p style="margin:0 0 8px">10분 안에 게임에 적어 주세요.</p><p style="margin:0;color:#7a5a3a;font-size:13px">' +
        warn +
        "</p></div>",
    );
    if (er) console.error("mail", er);
    return !er;
  }
  /* 코드가 맞으면 그 줄, 아니면 오류. 맞춰 본 횟수를 먼저 적어서 한꺼번에 여러 번 보내도 5번까지만 */
  async codeOk(a, v, why) {
    const code = String(v.code || "").replace(/\D/g, ""),
      c = this.one("select * from codes where addr=? and why=?", a, why);
    if (!c || !c.h || Date.now() - c.at > CODE_MS) bad("code old");
    if (c.n >= CODE_TRY) bad("code many");
    this.sql.exec("update codes set n=n+1 where addr=?", a);
    const [salt, h] = c.h.split("$");
    if (!same(await sha(salt + code + a), h)) bad(c.n + 1 >= CODE_TRY ? "code many" : "code bad");
    return c;
  }
  /* 한 번 쓴 코드는 버림. 동시에 두 번 쓰면 하나만 됨. 보낸 횟수는 남김 */
  codeUse(a, c) {
    const x = this.one("select h from codes where addr=?", a);
    if (!x || x.h !== c.h) bad("code old");
    this.sql.exec("update codes set h='' where addr=?", a);
  }
  async codeIn(v, ip) {
    if (!this.mailOn()) bad("mail off");
    if (this.closed()) bad("closed");
    this.slow("ip:" + ip, 120, 300000);
    const a = this.addr(v),
      c = await this.codeOk(a, v, "in"),
      own = this.one("select email from mails where addr=?", a);
    let em = own && own.email,
      u = em && this.one("select id from users where email=?", em);
    if (em && this.banned(em)) bad("user is banned");
    const isNew = !u;
    if (isNew) {
      if (v.agree !== 1) {
        /* 처음 온 주소: 약관 동의를 받고 같은 코드로 다시 옴 */
        this.sql.exec("update codes set n=n-1 where addr=?", a);
        bad("agree");
      }
      this.slow("new:" + ip, 30, 36e5);
      this.slow("new", 300, 36e5);
      this.codeUse(a, c);
      do em = "m" + rnd(6) + "@legend";
      while (this.one("select 1 from users where email=?", em) || this.banned(em));
      u = { id: crypto.randomUUID() };
      const now = Date.now();
      this.ctx.storage.transactionSync(() => {
        this.sql.exec("insert into users(email,id,hash,at,last,ok) values(?,?,'',?,?,1)", em, u.id, now, now);
        this.sql.exec("insert or replace into mails values(?,?,?)", a, em, now);
      });
    } else {
      this.codeUse(a, c);
      this.sql.exec("update users set last=? where email=?", Date.now(), em);
    }
    return { ...(await this.session(em, u.id)), mail: veil(a), pw: this.hasPw(em) ? 1 : 0, isNew };
  }
  /* 계정 삭제 (게임 설정 창 · delete.html): 아이디와 비밀번호를 다시 확인하고 그 사람 것을 모두 지움.
     남는 것: 정지한 아이디(다시 가입 막기), 남이 한 신고(90일) → privacy.html에 적어 둠 */
  async erase(v, ip, me) {
    let em = mail(v.email);
    if (v.code) {
      /* 이메일로 받은 코드로 (비밀번호가 없는 계정) */
      this.slow("ip:" + ip, 120, 300000);
      const a = v.to ? this.addr(v) : me ? this.addr({ acc: me }) : bad("login"),
        c = await this.codeOk(a, v, "del"),
        own = this.one("select email from mails where addr=?", a) || bad("code old");
      this.codeUse(a, c);
      em = own.email;
    } else await this.check(em, String(v.pw || ""), ip);
    this.drop(em);
    this.ctx.storage.transactionSync(() => {
      for (const t of ["users", "saves", "devs", "cmds", "log"])
        this.sql.exec("delete from " + t + " where email=?", em);
      /* 정지한 계정은 메일도 남김 (지우고 같은 메일로 다시 가입하는 것 막기) */
      if (!this.banned(em)) {
        const a = this.addrOf(em);
        this.sql.exec("delete from mails where email=?", em);
        if (a) this.sql.exec("update codes set acc='', h='' where addr=?", a);
      }
      this.sql.exec("delete from cmds where by_email=?", em);
      this.sql.exec("delete from reports where by_e=?", em);
      this.sql.exec("delete from boosts where sid=?", em.split("@")[0]);
      for (const k of ["lvok:", "keep:", "idok:", "bansave:"])
        this.sql.exec("delete from cfg where k=?", k + em);
    });
    for (const [k, s] of this.said) if (s.e === em) this.said.delete(k);
    return 1;
  }
  /* 기록 저장: 말이 안 되는 기록은 거절, 너무 빨리 오른 레벨은 적어 둠 (예전 save_check · save_log) */
  save(em, v) {
    if (this.closed()) bad("server closed");
    if (!this.idOk(em) || this.banned(em)) bad("denied");
    const d = v.data,
      lv = v.lv,
      n = (x) => (x === undefined || x === null ? 0 : typeof x === "number" ? x : NaN);
    if (!d || typeof d !== "object" || !Number.isInteger(lv) || lv < 1 || lv > 1750 || d.lv !== lv)
      bad("bad save");
    const st = d.st || {},
      used = n(st.hp) + n(st.mp) + n(st.spd) + n(st.reg);
    let used2 = 0;
    if (d.s2 && typeof d.s2 === "object")
      for (const k in d.s2) {
        if (!(n(d.s2[k]) >= 0)) bad("bad save");
        used2 += n(d.s2[k]);
      }
    const s = JSON.stringify(d);
    if (!(used <= lv - 1) || !(used2 <= lv * 2) || s.length > 200000) bad("bad save");
    const old = this.one("select lv from saves where email=?", em),
      l0 = old ? old.lv : 1,
      now = Date.now();
    this.sql.exec(
      "insert or replace into saves(email,nick,lv,data,at,xp) values(?,?,?,?,?,?)",
      em,
      String(v.nick || "").slice(0, 20),
      lv,
      s,
      String(v.updated_at || new Date().toISOString()).slice(0, 40),
      +d.xp || 0,
    );
    if (lv > l0) {
      const g = this.one("select v from cfg where k=?", "lvok:" + em),
        why = lv - l0 >= 100 && !(g && now - g.v < 3600000) ? "한 번에 +" + (lv - l0) : null;
      if (why || now - (this.lastLog.get(em) || 0) > 600000) {
        this.lastLog.set(em, now);
        this.sql.exec(
          "insert into log(email,at,lv0,lv,gold,why) values(?,?,?,?,?,?)",
          em,
          now,
          l0,
          lv,
          +d.gold || 0,
          why,
        );
      }
    }
    return 1;
  }

  /* ---------- 관리 페이지 (/admin). 비밀 값 ADMIN_KEY가 맞아야 함 ---------- */
  async admin(b) {
    const K = this.env.ADMIN_KEY || "";
    if (K.length < 8) bad("서버에 ADMIN_KEY가 없어요 (8자 이상). Cloudflare 설정에서 넣어 주세요");
    const f = this.fails.get("#admin") || { n: 0, t: 0 };
    if (f.n >= 10 && Date.now() - f.t < 300000) bad("많이 틀렸어요. 5분 뒤에 다시 해 주세요");
    if (!same(await sha(String(b.key || "")), await sha(K))) {
      this.fails.set("#admin", { n: Date.now() - f.t < 300000 ? f.n + 1 : 1, t: Date.now() });
      bad("관리 비밀번호가 틀려요");
    }
    this.fails.delete("#admin");
    const v = b.a || {},
      sid = String(v.sid || "")
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, ""),
      em = mail(sid);
    const need = () =>
      this.one("select 1 from users where email=?", em) || this.one("select 1 from saves where email=?", em)
        ? 0
        : bad("없는 계정이에요: " + sid);
    switch (b.op) {
      case "info":
        return {
          users: this.one("select count(*) n from users").n,
          saves: this.one("select count(*) n from saves").n,
          bans: this.one("select count(*) n from bans").n,
          wait: this.one("select count(*) n from users where ok=0").n,
          on: new Set([...this.st.values()].map((a) => a.e).filter(Boolean)).size,
          left: this.closeLeft(),
          min: this.one("select v from cfg where k='min_ver'").v,
          msg: this.mn / 2e6,
          rep: this.one("select count(*) n from reports where done=0").n,
        };
      case "import": {
        if (!this.closed()) bad("서버를 닫은 뒤에만 넣을 수 있어요 (연 뒤의 기록을 덮어쓰지 않게)");
        const c = {};
        this.ctx.storage.transactionSync(() => {
          for (const { t, r } of v.rows || []) {
            c[t] = (c[t] || 0) + 1;
            this.put(t, r);
          }
        });
        return c;
      }
      case "people": {
        const D = new Set(this.all("select email from devs").map((x) => x.email)),
          B = new Set(this.all("select email from bans").map((x) => x.email)),
          X = new Set(this.all("select k from cfg where k like 'idok:%'").map((x) => x.k.slice(5))),
          M = new Set(this.all("select email from mails").map((x) => x.email)),
          on = new Set([...this.st.values()].map((a) => a.e));
        const U = new Map(this.all("select email, at, last, ok from users").map((u) => [u.email, u]));
        const S = new Map(
          this.all("select email, nick, lv, at, json_extract(data,'$.mc') mc from saves").map((s) => [
            s.email,
            s,
          ]),
        );
        return [...new Set([...U.keys(), ...S.keys()])].map((e) => {
          const u = U.get(e) || {},
            s = S.get(e) || {};
          return {
            sid: e.split("@")[0],
            nick: s.nick || "",
            lv: s.lv || 0,
            at: s.at || "",
            last: u.last || 0,
            made: u.at || 0,
            ok: u.ok ? 1 : 0,
            acc: U.has(e) ? 1 : 0,
            mail: M.has(e) ? 1 : 0,
            real: ID_OK.test(e) || NEW_OK.test(e) ? 1 : 0,
            idok: X.has(e) ? 1 : 0,
            dev: D.has(e) ? 1 : 0,
            ban: B.has(e) ? 1 : 0,
            on: on.has(e) ? 1 : 0,
            mc: s.mc ? JSON.parse(s.mc) : null,
          };
        });
      }
      case "log":
        return this.all(
          "select l.at, l.email, s.nick, l.lv0, l.lv, l.gold, l.why from log l left join saves s on s.email=l.email where " +
            (sid ? "l.email=?" : "l.why is not null and ?=?") +
            " order by l.id desc limit 200",
          ...(sid ? [em] : [1, 1]),
        ).map((x) => ({ ...x, email: x.email.split("@")[0] }));
      case "close":
        this.sql.exec("delete from cfg where k='close_at'");
        if (v.at !== null)
          this.sql.exec("insert into cfg values('close_at',?)", Math.round(+v.at / 1000) || 1);
        return this.closeLeft();
      case "min":
        this.sql.exec("insert or replace into cfg values('min_ver',?)", +v.v | 0);
        return 1;
      case "ban":
        need();
        this.sql.exec("insert or ignore into bans values(?,?)", em, Date.now());
        this.drop(em);
        return 1;
      case "unban":
        this.sql.exec("delete from bans where email=?", em);
        return 1;
      case "pw": {
        need();
        if (String(v.pw || "").length < 6) bad("비밀번호는 6자 이상");
        const h = await mkHash(String(v.pw));
        if (this.one("select 1 from users where email=?", em))
          this.sql.exec("update users set hash=? where email=?", h, em);
        else
          this.sql.exec(
            "insert into users(email,id,hash,at,last,ok) values(?,?,?,?,0,1)",
            em,
            crypto.randomUUID(),
            h,
            Date.now(),
          );
        this.drop(em);
        this.fails.delete(em);
        return 1;
      }
      case "idok" /* 규칙에 없는 학번 허용: 멀티 승인까지 같이 */:
        need();
        this.sql.exec("insert or replace into cfg values(?,1)", "idok:" + em);
        this.sql.exec("update users set ok=1 where email=?", em);
        return 1;
      case "idno":
        this.sql.exec("delete from cfg where k=?", "idok:" + em);
        if (!this.idOk(em)) this.drop(em);
        return 1;
      case "ok":
        need();
        this.sql.exec("update users set ok=1 where email=?", em);
        return 1;
      case "dev":
        need();
        if (v.on) this.sql.exec("insert or ignore into devs values(?)", em);
        else this.sql.exec("delete from devs where email=?", em);
        return 1;
      case "boost":
        return this.boostAdd({
          ...v,
          sid: v.sid === "*" ? "*" : sid,
          until: new Date(Date.now() + v.h * 3600000).toISOString(),
          memo: "관리 페이지",
        });
      case "reports":
        return this.all(
          "select r.*, m.until from reports r left join mutes m on m.email=r.to_e where r.done=0 or ?=1 order by r.id desc limit 200",
          v.all ? 1 : 0,
        ).map((r) => ({
          ...r,
          by_e: r.by_e.split("@")[0],
          to_e: r.to_e.split("@")[0],
          kind: REP_KIND[r.kind] || "",
          ban: r.to_e && this.banned(r.to_e) ? 1 : 0,
        }));
      case "mailtest" /* 이메일 로그인 켜기 전 시험: 게임용 지메일이 자기 자신에게 */: {
        if (!this.env.GMAIL_USER || !this.env.GMAIL_PASS)
          bad("GMAIL_USER와 GMAIL_PASS를 먼저 넣어 주세요 (Cloudflare 설정의 Secret)");
        const er = await gmail(
          this.env,
          String(this.env.GMAIL_USER).trim(),
          "[Legend RPG] 시험 메일",
          "잘 왔어요. 이메일 로그인을 쓸 수 있어요.",
          "<p>잘 왔어요. 이메일 로그인을 쓸 수 있어요.</p>",
        );
        if (er) bad("못 보냈어요: " + er);
        return 1;
      }
      case "repdone":
        this.sql.exec("update reports set done=1 where id=?", +v.id);
        return 1;
      case "mute":
        need();
        this.mute(em, Date.now() + Math.max(1, Math.min(8760, +v.h || 24)) * 36e5);
        return 1;
      case "unmute":
        this.sql.exec("delete from mutes where email=?", em);
        this.sql.exec("update reports set done=1 where to_e=?", em); /* 풀자마자 옛 신고로 다시 멈추지 않게 */
        return 1;
      case "backup":
        return this.all("select * from saves where email>? order by email limit 40", String(v.after || ""));
    }
    bad("모르는 일이에요");
  }
  /* 예전 서버에서 뽑은 한 줄 넣기 (tools/supabase-export.sql) */
  put(t, r) {
    const e = String((r && r.email) || "").toLowerCase();
    if (t === "user") {
      this.sql.exec(
        "insert or replace into users(email,id,hash,at,last,ok) values(?,?,?,?,?,?)",
        e,
        String(r.id),
        String(r.hash || ""),
        iso(r.at),
        r.last ? iso(r.last) : 0,
        r.ok ? 1 : 0,
      );
    } else if (t === "save") {
      if (this.one("select 1 from cfg where k=?", "bansave:" + e))
        return; /* 정지된 사람: 아래 ban 줄의 원래 기록을 씀 */
      this.putSave(e, r.nick, r.lv, r.data, r.updated_at);
    } else if (t === "ban") {
      this.sql.exec("insert or ignore into bans values(?,?)", e, iso(r.at));
      if (r.data) {
        const o = this.one("select nick from saves where email=?", e);
        this.putSave(e, r.nick || (o && o.nick), r.lv, r.data, r.at);
        this.sql.exec("insert or replace into cfg values(?,1)", "bansave:" + e);
      }
    } else if (t === "dev") this.sql.exec("insert or ignore into devs values(?)", e);
    else if (t === "boost") {
      if (!this.one("select 1 from boosts where sid=? and until=?", String(r.sid), iso(r.until)))
        this.sql.exec(
          "insert into boosts(sid,xp,until,memo) values(?,?,?,?)",
          String(r.sid),
          +r.xp,
          iso(r.until),
          String(r.memo || ""),
        );
    } else if (t === "cmd") {
      if (!this.one("select 1 from cmds where id=?", r.id))
        this.sql.exec(
          "insert into cmds values(?,?,?,?,?,?)",
          r.id,
          e,
          String(r.kind),
          JSON.stringify(r.data || {}),
          String(r.by_email || ""),
          iso(r.created_at),
        );
    } else if (t === "log")
      this.sql.exec(
        "insert or ignore into log values(?,?,?,?,?,?,?)",
        r.id,
        e,
        iso(r.at),
        r.lv0,
        r.lv,
        r.gold,
        r.why,
      );
    else if (t !== "count") bad("모르는 줄: " + t);
  }
  putSave(e, nick, lv, data, at) {
    if (!data || typeof data !== "object") bad("기록이 잘렸어요: " + e.split("@")[0]);
    this.sql.exec(
      "insert or replace into saves(email,nick,lv,data,at,xp) values(?,?,?,?,?,?)",
      e,
      String(nick || ""),
      lv | 0,
      JSON.stringify(data),
      String(at || new Date().toISOString()),
      +data.xp || 0,
    );
    this.sql.exec("insert or replace into cfg values(?,1)", "keep:" + e);
  }
}
