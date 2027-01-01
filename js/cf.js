"use strict";
/* ===== Cloudflare 서버 연결 (server/, 유저 2026.12.23 "cloudflare로 옮길게") =====
   게임 코드가 쓰던 Supabase 클라이언트와 같은 모양의 것을 만들어 준다(cfClient). 그래서 account.js · net.js 등은 거의 그대로.
   연결은 WebSocket 하나로 다 함(기록 저장도): 무료 한도에서 WebSocket 메시지 20개 = 요청 1개라 훨씬 아낌. 연결 전·끊겼을 때만 HTTP(/api).
   CF_URL이 비어 있으면 예전 서버(Supabase)를 씀. */
var CF_URL = "https://legend-server.cheoungwooailen.workers.dev";
if (location.hostname === "localhost")
  /* 시험: ?cf=포트. 없으면 예전 서버 */
  CF_URL =
    (/[?&]cf=(\d+)/.exec(location.search) || ["", ""])[1] &&
    "http://localhost:" + /[?&]cf=(\d+)/.exec(location.search)[1];
var CF_AUTH = "legendrpg_cf_auth";
function cfClient(url) {
  var S = { ws: null, up: false, n: 0, wait: {}, tries: 0, tm: 0, seen: 0, chs: [], cbs: [], used: false },
    sess = null;
  try {
    sess = JSON.parse(localStorage.getItem(CF_AUTH) || "null");
  } catch (e) {}
  function netErr() {
    return new TypeError("Failed to fetch");
  }
  function setSess(s) {
    sess = s;
    try {
      if (s) localStorage.setItem(CF_AUTH, JSON.stringify(s));
      else localStorage.removeItem(CF_AUTH);
    } catch (e) {}
    S.cbs.forEach(function (f) {
      f(s ? "SIGNED_IN" : "SIGNED_OUT", s);
    });
    if (S.ws) hello();
  }
  function http(op, a, tk) {
    return sbFetch(url + "/api", {
      method: "POST",
      body: JSON.stringify({ op: op, a: a, token: tk || (sess ? sess.access_token : "") }),
    }).then(function (r) {
      if (!r.ok) throw netErr();
      return r.json();
    });
  }
  /* 부르기 → {data, error}. 서버에 안 닿으면 error가 "Failed to fetch" (account.js acctNetErr가 오프라인으로 봄) */
  function call(op, a) {
    var t0 = sess && sess.access_token,
      p = S.up
        ? new Promise(function (ok, no) {
            var id = ++S.n;
            S.wait[id] = { ok: ok, no: no, t: Date.now() };
            S.ws.send(JSON.stringify([id, op, a || {}]));
          })
        : http(op, a);
    return p.then(
      function (r) {
        SBX.down = false;
        if (!r.error) return { data: r.data === undefined ? null : r.data, error: null };
        if (r.error === "login" && t0 && sess && sess.access_token === t0)
          setSess(null); /* 다른 데서 막혔거나 오래된 로그인 */
        return { data: null, error: { message: r.error, code: r.error } };
      },
      function (e) {
        return { data: null, error: { message: String((e && e.message) || e) } };
      },
    );
  }

  /* ---------- WebSocket ---------- */
  function hello() {
    var id = ++S.n;
    S.wait[id] = {
      t: Date.now(),
      ok: function (r) {
        if (r.error) return S.ws && S.ws.close();
        S.up = true;
        S.tries = 0;
        NET.q = r.data.q; /* 오늘 통신량 단계 (net.js netEvery) */
        if (sess && !r.data.login) return setSess(null);
        S.chs.forEach(function (c) {
          if (!c.on1) c._join();
        });
      },
      no: function () {},
    };
    S.ws.send(JSON.stringify([id, "hello", { token: sess ? sess.access_token : "", id: MY_ID }]));
  }
  function down(ws) {
    if (ws !== S.ws) return;
    S.ws = null;
    S.up = false;
    var w = S.wait;
    S.wait = {};
    Object.keys(w).forEach(function (k) {
      w[k].no(netErr());
    });
    S.chs.slice().forEach(function (c) {
      c.on1 = false;
      c.state = {};
      if (c.cb) c.cb("CHANNEL_ERROR");
    });
    clearTimeout(S.tm);
    S.tm = setTimeout(open, Math.min(30000, 1000 * Math.pow(2, S.tries++)) * (0.6 + Math.random() * 0.8));
  }
  function open() {
    if (S.ws || typeof WebSocket === "undefined") return;
    var ws;
    try {
      ws = S.ws = new WebSocket(url.replace(/^http/, "ws") + "/ws");
    } catch (e) {
      return;
    }
    S.seen = Date.now();
    ws.onopen = function () {
      if (ws === S.ws) hello();
    };
    ws.onclose = ws.onerror = function (e) {
      var cur = ws === S.ws;
      down(ws);
      if (cur && e.code === 4002)
        clearTimeout(S.tm); /* 같은 기기의 다른 창이 이어받음 → 서로 뺏지 않게 멈춤 */
    };
    ws.onmessage = function (e) {
      if (ws !== S.ws) return;
      S.seen = Date.now();
      var m = e.data;
      if (m === "pong") return;
      if (m.charAt(0) === "b") {
        var i = m.indexOf("|", 2),
          j = m.indexOf("|", i + 1),
          c = find(m.slice(2, i)),
          p;
        if (!c) return;
        try {
          p = JSON.parse(m.slice(j + 1));
        } catch (_) {
          return;
        }
        (c.ev[m.slice(i + 1, j)] || []).forEach(function (f) {
          f({ payload: p });
        });
        return;
      }
      var q = JSON.parse(m);
      if (q[0] === "r") {
        var w = S.wait[q[1]];
        delete S.wait[q[1]];
        if (w) w.ok({ data: q[2], error: q[3] });
      } else if (q[0] === "p") {
        var h = find(q[1]);
        if (!h) return;
        if (q[3]) h.state = {};
        for (var id in q[2])
          if (q[2][id]) h.state[id] = [q[2][id]];
          else delete h.state[id];
        if (h.sync) h.sync();
      } else if (q[0] === "q") NET.q = q[1];
      else if (q[0] === "m") chatMuted(q[1]);
      else if (q[0] === "d")
        S.chs.forEach(function (x) {
          if (x.dev) x.dev();
        });
    };
  }
  function find(n) {
    for (var i = 0; i < S.chs.length; i++) if (S.chs[i].name === n) return S.chs[i];
    return null;
  }
  setInterval(function () {
    var ws = S.ws,
      now = Date.now();
    if (!ws) return;
    if (now - S.seen > 45000) {
      /* 대답이 없음(와이파이 바뀜 등): 닫고 새로 */
      down(ws);
      try {
        ws.close();
      } catch (e) {}
      return;
    }
    if (ws.readyState === 1) ws.send("ping"); /* 자동 대답이라 서버 일이 안 늘어남 */
    Object.keys(S.wait).forEach(function (k) {
      if (now - S.wait[k].t > 15000) {
        var w = S.wait[k];
        delete S.wait[k];
        w.no(netErr());
      }
    });
  }, 15000);
  addEventListener("online", function () {
    S.tries = 0;
    if (!S.ws && S.used) {
      clearTimeout(S.tm);
      open();
    }
  });

  function Ch(name, cfg) {
    this.name = name;
    this.pres = !!(cfg && cfg.config && cfg.config.presence);
    this.ev = {};
    this.state = {};
    this.on1 = false;
  }
  Ch.prototype = {
    on: function (type, f, cb) {
      if (type === "presence") this.sync = cb;
      else if (type === "postgres_changes") this.dev = cb;
      else (this.ev[f.event] = this.ev[f.event] || []).push(cb);
      return this;
    },
    subscribe: function (cb) {
      this.cb = cb;
      S.chs.push(this);
      S.used = true;
      if (S.up) this._join();
      else open();
      return this;
    },
    _join: function () {
      var me = this;
      if (this.dev) return void (this.on1 = true); /* 개발자 명령 알림은 채널 없이 옴 */
      call("join", { c: this.name, p: this.pres ? 1 : 0 }).then(function (r) {
        if (S.chs.indexOf(me) < 0) return;
        if (r.error) {
          if (/fetch/.test(r.error.message)) return; /* 끊김: 다시 붙으면 또 함 */
          return me.cb && me.cb("CLOSED");
        }
        me.on1 = true;
        if (me.cb) me.cb("SUBSCRIBED");
      });
    },
    send: function (m) {
      if (this.on1 && S.up) S.ws.send("b|" + this.name + "|" + m.event + "|" + JSON.stringify(m.payload));
      return Promise.resolve("ok");
    },
    track: function (m) {
      return call("track", { c: this.name, m: m });
    },
    presenceState: function () {
      return this.state;
    },
  };

  /* ---------- 표 모양 → 서버 일 ---------- */
  function Q(t) {
    this.t = t;
    this.f = {};
  }
  Q.prototype = {
    select: function (c) {
      this.c = c;
      return this;
    },
    eq: function (k, v) {
      this.f[k] = v;
      return this;
    },
    in: function () {
      return this;
    },
    gt: function () {
      return this;
    },
    maybeSingle: function () {
      return this;
    },
    insert: function (r) {
      this.ins = r;
      return this;
    },
    update: function (r) {
      this.upd = r;
      return this;
    },
    upsert: function (r) {
      this.ups = r;
      return this;
    },
    then: function (a, b) {
      var p;
      if (this.t === "saves")
        p = this.ups
          ? call("save", {
              nick: this.ups.nick,
              lv: this.ups.lv,
              data: this.ups.data,
              updated_at: this.ups.updated_at,
            })
          : call(/(^|,)data(,|$)/.test(this.c) ? "load" : "peek", { email: this.f.email });
      else if (this.t === "boosts")
        p = this.ins
          ? call("boost_add", this.ins)
          : this.upd
            ? call("boost_end", { sid: this.f.sid })
            : call("boosts");
      else if (this.t === "dev_cmds") p = call("dev_cmd", this.ins);
      else p = Promise.resolve({ data: null, error: { message: "no table" } });
      return p.then(a, b);
    },
  };
  var RPC = { dev_claim: "claim" };
  function auth(op, a) {
    /* 로그인은 늘 HTTP로 (연결 전이거나 다른 계정으로 바꿀 때) */
    return http(op, a).then(
      function (r) {
        if (r.error) return { data: {}, error: { message: r.error, code: r.error } };
        /* 다른 계정으로 바꿈: 앞 계정은 서버에서도 로그아웃 (여럿이 쓰는 컴퓨터, login.js) */
        if (sess && sess.user && r.data.user.email !== sess.user.email)
          http("logout", {}, sess.access_token).catch(function () {});
        setSess(r.data);
        return {
          data: { session: r.data, user: r.data.user, mail: r.data.mail, pw: r.data.pw, isNew: r.data.isNew },
          error: null,
        };
      },
      function (e) {
        return { data: {}, error: { message: String((e && e.message) || e) } };
      },
    );
  }
  return {
    auth: {
      signUp: function (o) {
        return auth("signup", { email: o.email, pw: o.password, agree: o.agree });
      },
      signInWithPassword: function (o) {
        return auth("login", { email: o.email, pw: o.password });
      },
      /* 이메일로 받은 코드로 (login.js) */
      codeIn: function (o) {
        return auth("code_in", o);
      },
      signOut: function () {
        if (sess) http("logout", {}).catch(function () {});
        setSess(null);
        return Promise.resolve({ error: null });
      },
      getSession: function () {
        return Promise.resolve({ data: { session: sess }, error: null });
      },
      onAuthStateChange: function (f) {
        S.cbs.push(f);
      },
    },
    from: function (t) {
      return new Q(t);
    },
    rpc: function (n, a) {
      return call(RPC[n] || n, a);
    },
    /* 늘 HTTP로 부르기: 메일 코드 보내기(code) · 계정 삭제(delete_me) · 메일을 쓸 수 있는지(mail_on) */
    ask: function (op, a) {
      return http(op, a || {}).then(
        function (r) {
          return { data: r.data, error: r.error ? { message: r.error } : null };
        },
        function (e) {
          return { error: { message: String((e && e.message) || e) } };
        },
      );
    },
    channel: function (n, cfg) {
      return new Ch(n, cfg);
    },
    removeChannel: function (c) {
      var i = S.chs.indexOf(c);
      if (i < 0) return;
      S.chs.splice(i, 1);
      if (c.on1 && !c.dev) call("leave", { c: c.name });
      c.on1 = false;
    },
    realtime: {
      setAuth: function () {
        return Promise.resolve();
      },
    },
    _s: S,
  };
}
