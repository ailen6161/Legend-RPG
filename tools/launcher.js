/* ===== 한 파일 HTML 시작 프로그램 (tools/build-single.py가 dist/legend-rpg.html 안에 넣음) =====
   유저 2026.12.22 "굳이 새로 만들지 않고 실시간으로 업뎃을 한 거를 반영하고 싶은데"
   파일을 열 때마다 게임이 올라간 곳의 files.json(파일마다 해시)을 보고, 이 파일에 든 것보다 새것이면
   바뀐 파일만 받아(IndexedDB에 보관) 그 판으로 시작한다. 못 받으면 받아 둔 판 → 파일에 든 판으로 시작.
   __A 그림·소리(base64) · __T 글 파일 · __H 이 파일에 든 판의 files.json · __K 잠근 서버 열쇠 */
var __U = {} /* 경로 → blob 주소 */,
  __B = {} /* 경로 → 새로 받은 그림·소리 Blob */,
  __LV = { base: "", n: __H.n, live: 0, fail: "" };
var __TY = {
  png: "image/png",
  webp: "image/webp",
  jpg: "image/jpeg",
  gif: "image/gif",
  svg: "image/svg+xml",
  mp3: "audio/mpeg",
  ogg: "audio/ogg",
  wav: "audio/wav",
  woff2: "font/woff2",
};
function __R(u) {
  if (typeof u !== "string") return u;
  var k = u.replace(/^\.\.\//, "").replace(/\?v=\w*$/, "");
  if (__U[k]) return __U[k];
  if (__B[k]) return (__U[k] = URL.createObjectURL(__B[k]));
  if (!Object.prototype.hasOwnProperty.call(__A, k)) return u;
  var b = atob(__A[k]),
    n = b.length,
    arr = new Uint8Array(n);
  for (var i = 0; i < n; i++) arr[i] = b.charCodeAt(i);
  return (__U[k] = URL.createObjectURL(
    new Blob([arr], { type: __TY[k.split(".").pop()] || "application/octet-stream" }),
  ));
}
/* --- SHA-256 (바꾼 파일 막기 · 받은 파일 확인) --- */
function __SH(b) {
  var K = [],
    H = [],
    p = 2,
    c = 0,
    i,
    j;
  function fr(x) {
    return ((x - Math.floor(x)) * 4294967296) | 0;
  }
  while (c < 64) {
    for (j = 2; j * j <= p; j++) if (p % j === 0) break;
    if (j * j > p) {
      if (c < 8) H[c] = fr(Math.pow(p, 1 / 2));
      K[c++] = fr(Math.pow(p, 1 / 3));
    }
    p++;
  }
  var l = b.length,
    n = ((l + 72) >> 6) << 6,
    m = new Uint8Array(n),
    W = new Int32Array(64);
  m.set(b);
  m[l] = 0x80;
  var bl = l * 8,
    dv = new DataView(m.buffer);
  dv.setUint32(n - 4, bl >>> 0);
  dv.setUint32(n - 8, Math.floor(bl / 4294967296));
  for (var o = 0; o < n; o += 64) {
    for (i = 0; i < 16; i++) W[i] = dv.getInt32(o + i * 4);
    for (i = 16; i < 64; i++) {
      var a = W[i - 15],
        d = W[i - 2];
      W[i] =
        ((((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3)) +
          W[i - 16] +
          (((d >>> 17) | (d << 15)) ^ ((d >>> 19) | (d << 13)) ^ (d >>> 10)) +
          W[i - 7]) |
        0;
    }
    var A = H[0],
      B = H[1],
      C = H[2],
      D = H[3],
      E = H[4],
      F = H[5],
      G = H[6],
      Hh = H[7];
    for (i = 0; i < 64; i++) {
      var t1 =
          (Hh +
            (((E >>> 6) | (E << 26)) ^ ((E >>> 11) | (E << 21)) ^ ((E >>> 25) | (E << 7))) +
            ((E & F) ^ (~E & G)) +
            K[i] +
            W[i]) |
          0,
        t2 =
          ((((A >>> 2) | (A << 30)) ^ ((A >>> 13) | (A << 19)) ^ ((A >>> 22) | (A << 10))) +
            ((A & B) ^ (A & C) ^ (B & C))) |
          0;
      Hh = G;
      G = F;
      F = E;
      E = (D + t1) | 0;
      D = C;
      C = B;
      B = A;
      A = (t1 + t2) | 0;
    }
    H[0] = (H[0] + A) | 0;
    H[1] = (H[1] + B) | 0;
    H[2] = (H[2] + C) | 0;
    H[3] = (H[3] + D) | 0;
    H[4] = (H[4] + E) | 0;
    H[5] = (H[5] + F) | 0;
    H[6] = (H[6] + G) | 0;
    H[7] = (H[7] + Hh) | 0;
  }
  var out = new Uint8Array(32),
    ov = new DataView(out.buffer);
  for (i = 0; i < 8; i++) ov.setInt32(i * 4, H[i]);
  return out;
}
/* --- 바꾼 파일 막기 (유저 "코드를 바꾸면 실행 불가능하게") ---
   이 스크립트 글(그림 표 __A 줄 · __K 줄 빼고, 게임 코드 __T 포함)의 해시로 서버 열쇠를 풀어서 쓴다. 글자 하나라도 바꾸면 안 풀려 시작 안 됨 */
var __KV = null,
  __ME = document.currentScript.textContent;
function __SBK() {
  if (__KV !== null) return __KV;
  var t = __ME.replace(/^var __A = .*\n/m, "").replace(/^var __K = .*\n/m, "");
  __ME = "";
  var h = __SH(new TextEncoder().encode(t)),
    ks = new Uint8Array(64),
    s = "",
    h1 = new Uint8Array(33),
    h2 = new Uint8Array(33);
  h1.set(h);
  h1[32] = 1;
  h2.set(h);
  h2[32] = 2;
  ks.set(__SH(h1));
  ks.set(__SH(h2), 32);
  for (var i = 0; i < __K.length / 2; i++)
    s += String.fromCharCode(parseInt(__K.substr(i * 2, 2), 16) ^ ks[i]);
  __KV = /^sb_publishable_[\w-]+$/.test(s) ? s : "";
  return __KV;
}
function __TAMP() {
  return !__SBK();
}
/* 예전 html 파일로 하던 기록(계정 표시 없음)은 따로 치워 둔다 → 로그인하면 서버 기록으로 시작 (지우지 않고 legendrpg_old_*로) */
try {
  if (!localStorage.getItem("legendrpg_owner_v1") && !localStorage.getItem("legendrpg_oldmoved_v1")) {
    ["legendrpg_save_v1", "legendrpg_nick_v1"].forEach(function (k) {
      var v = localStorage.getItem(k);
      if (v !== null) {
        localStorage.setItem(k.replace("legendrpg_", "legendrpg_old_"), v);
        localStorage.removeItem(k);
      }
    });
  }
  localStorage.setItem("legendrpg_oldmoved_v1", "1");
} catch (e) {}
/* 게임이 쓰는 그림·소리 주소를 그 자리에서 blob 주소로 */
(function () {
  var RE = /(?:\.\.\/)?(?:img|audio)\/[\w.\-]+\.(?:png|webp|jpe?g|gif|svg|mp3|ogg|wav)(?:\?v=\w*)?/g;
  function fix(s) {
    return typeof s === "string" ? s.replace(RE, __R) : s;
  }
  function wrap(proto, prop, f) {
    var d = Object.getOwnPropertyDescriptor(proto, prop);
    Object.defineProperty(proto, prop, {
      configurable: true,
      enumerable: d.enumerable,
      get: d.get,
      set: function (v) {
        d.set.call(this, f(v));
      },
    });
  }
  wrap(HTMLImageElement.prototype, "src", __R);
  wrap(HTMLMediaElement.prototype, "src", __R);
  wrap(Element.prototype, "innerHTML", fix);
  var IA = Element.prototype.insertAdjacentHTML;
  Element.prototype.insertAdjacentHTML = function (p, h) {
    return IA.call(this, p, fix(h));
  };
  var A0 = window.Audio;
  window.Audio = function (u) {
    var a = new A0();
    if (u !== undefined) a.src = u;
    return a;
  };
  window.Audio.prototype = A0.prototype;
})();
/* --- 새 판 확인 → 받기 → 시작 --- */
(function () {
  var LIVE = 1;
  var T0 = Date.now(),
    SHOW = 2000; /* 팁을 읽을 수 있게 적어도 2초는 보여 줌 */
  /* 게임이 올라간 곳. 앞의 둘이 막힌 곳(학교 계정 등)은 셋째(Supabase 함수, tools/supabase-game-mirror.ts)로 */
  var MIRROR = [
    ["https://ailen6161.github.io/Legend-RPG/", 0],
    ["https://raw.githubusercontent.com/ailen6161/Legend-RPG/main/", 0],
    ["https://skhkywvonaewrwyksjej.supabase.co/functions/v1/game/", 1200],
  ];
  var $ = function (i) {
      return document.getElementById(i);
    },
    LT = {} /* 경로 → 새로 받은 글 */,
    skip = 0;
  function say(t) {
    $("lt").textContent = t;
  }
  /* 로딩 화면 가운데: 직업 그림자와 첫 팁은 build-single.py의 작은 스크립트가 넣고, 여기서 4초마다 팁을 바꿈 (팁 글 = js/tips.js) */
  var tips = [],
    tipI = 0;
  function tipShow() {
    var e = $("t");
    if (!e || !tips.length) return;
    e.innerHTML = "<b>TIP</b>";
    e.appendChild(document.createTextNode(tips[tipI++ % tips.length]));
  }
  function tipLoad(s) {
    try {
      var i = s.indexOf("var TIPS = ["),
        L = JSON.parse(s.slice(s.indexOf("[", i), s.lastIndexOf("]") + 1));
      if (i < 0 || !L.length) return;
      tips = L;
      tipI = Math.floor(Math.random() * L.length);
    } catch (e) {}
  }
  (function () {
    try {
      new FontFace("LD", "url(" + __R("fonts/DungGeunMo.woff2") + ")").load().then(
        function (f) {
          document.fonts.add(f);
        },
        function () {},
      );
    } catch (e) {}
    tipLoad(__T["js/tips.js"] || "");
  })();
  var tipIv = setInterval(tipShow, 4000);
  function hex(b) {
    for (var s = "", i = 0; i < 8; i++) s += (b[i] < 16 ? "0" : "") + b[i].toString(16);
    return s;
  }
  async function hash(buf) {
    var b = new Uint8Array(buf);
    try {
      if (window.crypto && crypto.subtle)
        return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", b)));
    } catch (e) {}
    return hex(__SH(b));
  }
  async function get(u, ms) {
    var c = new AbortController(),
      t = setTimeout(function () {
        c.abort();
      }, ms);
    try {
      var r = await fetch(u, {
        signal: c.signal,
        cache: "no-store",
        credentials: "omit",
        referrerPolicy: "no-referrer",
      });
      if (!r.ok) throw new Error(r.status);
      return await r.arrayBuffer();
    } finally {
      clearTimeout(t);
    }
  }
  /* IndexedDB: f = 받은 파일 {h, d}, "m" = 다 받은 판의 files.json */
  var db = null;
  function openDb() {
    return new Promise(function (ok) {
      try {
        var r = indexedDB.open("legendrpg_live", 1);
        r.onupgradeneeded = function () {
          r.result.createObjectStore("f");
        };
        r.onsuccess = function () {
          db = r.result;
          ok();
        };
        r.onerror = r.onblocked = function () {
          ok();
        };
        setTimeout(ok, 2000);
      } catch (e) {
        ok();
      }
    });
  }
  function tx(mode, fn) {
    return new Promise(function (ok) {
      if (!db) return ok(undefined);
      try {
        var t = db.transaction("f", mode),
          q = fn(t.objectStore("f"));
        t.oncomplete = function () {
          ok(q && q.result);
        };
        t.onerror = t.onabort = function () {
          ok(undefined);
        };
      } catch (e) {
        ok(undefined);
      }
    });
  }
  function good(m) {
    return m && m.n > 0 && m.t && m.a && m.t["index.html"] && m.t["js/core.js"];
  }
  /* 이 파일에 든 것과 다른 파일들 */
  function delta(m) {
    var L = [];
    for (var k in m.t) if (__H.t[k] !== m.t[k]) L.push([k, m.t[k], 1]);
    for (k in m.a) if (__H.a[k] !== m.a[k]) L.push([k, m.a[k], 0]);
    return L;
  }
  /* S = {t: 글, b: 그림}: 한 판이 다 모일 때까지 따로 담아 둠 (옛 판과 섞이지 않게) */
  async function use(q, buf, S) {
    if ((await hash(buf)) !== q[1]) return false;
    if (q[2]) S.t[q[0]] = new TextDecoder().decode(buf);
    else S.b[q[0]] = new Blob([buf], { type: __TY[q[0].split(".").pop()] || "application/octet-stream" });
    return true;
  }
  /* 받아 둔 것에서 꺼내기 → 아직 없는 것 목록 */
  async function fromDb(L, S) {
    var miss = [];
    for (var i = 0; i < L.length; i++) {
      var v = await tx("readonly", function (s) {
        return s.get(L[i][0]);
      });
      if (!(v && v.h === L[i][1] && (await use(L[i], v.d, S)))) miss.push(L[i]);
    }
    return miss;
  }
  function take(S) {
    LT = S.t;
    __B = S.b;
  }
  /* 여러 곳에 물어보고 가장 새 판 고르기 */
  function find() {
    return new Promise(function (ok) {
      var best = null,
        left = MIRROR.length,
        end = 0;
      function fin() {
        if (!end) {
          end = 1;
          ok(best);
        }
      }
      MIRROR.forEach(function (M) {
        setTimeout(function () {
          if (end || (best && M[1])) {
            if (!--left) fin();
            return;
          }
          get(M[0] + "files.json?t=" + Date.now(), 6000)
            .then(function (b) {
              var m = JSON.parse(new TextDecoder().decode(b));
              if (good(m) && (!best || m.n > best.m.n)) best = { m: m, base: M[0] };
              if (best) setTimeout(fin, 500);
            })
            .catch(function () {})
            .then(function () {
              if (!--left) fin();
            });
        }, M[1]);
      });
      setTimeout(fin, 8000);
    });
  }
  async function pull(r, L, S) {
    var n = 0,
      i = 0,
      bad = null,
      all = L.length;
    say("새 버전 받는 중… 0 / " + all);
    async function one() {
      while (i < all && !bad && !skip) {
        var q = L[i++],
          done = false;
        for (var a = 0; a < 4 && !done && !bad && !skip; a++) {
          var base =
            a % 2 && a < 3
              ? r.base === MIRROR[0][0]
                ? MIRROR[1][0]
                : MIRROR[0][0]
              : a === 3
                ? MIRROR[2][0]
                : r.base;
          try {
            var b = await get(base + q[0] + "?v=" + q[1] + (a ? "&r=" + a : ""), 30000);
            if (await use(q, b, S)) {
              done = true;
              await tx("readwrite", function (s) {
                s.put({ h: q[1], d: b }, q[0]);
              });
            }
          } catch (e) {}
        }
        if (!done) bad = q[0];
        n++;
        if (!skip) say("새 버전 받는 중… " + n + " / " + all);
      }
    }
    var W = [];
    for (var k = 0; k < Math.min(6, all); k++) W.push(one());
    await Promise.all(W);
    if (bad) throw new Error(bad);
  }
  function page() {
    function txt(p) {
      return LT[p] !== undefined ? LT[p] : __T[p];
    }
    var RE =
        /(?:\.\.\/)?((?:img|audio|fonts)\/[\w.\-]+\.(?:png|webp|jpe?g|gif|svg|mp3|ogg|wav|woff2))(?:\?v=\w*)?/g,
      fix = function (s) {
        return s.replace(RE, __R);
      },
      h = txt("index.html"),
      i = h.indexOf("<script");
    h = fix(h.slice(0, i)) + h.slice(i);
    h = h.replace(/<link rel="stylesheet" href="([^"?]+)(?:\?v=[^"]*)?"\s*\/?>/g, function (m, p) {
      return "<style>\n" + fix(txt(p)) + "\n</style>";
    });
    return h.replace(/<script src="([^"?]+)(?:\?v=[^"]*)?"><\/script>/g, function (m, p) {
      return (
        "<script>\n" + txt(p).replace(/<\/script/g, "<\\/script") + "\n//# sourceURL=" + p + "\n<\/script>"
      );
    });
  }
  function boot() {
    clearInterval(tipIv);
    var h = page();
    document.open();
    document.write(h);
    document.close();
  }
  async function run() {
    if (__TAMP()) {
      say("게임 파일이 바뀌어서 실행할 수 없어요. 원래 받은 파일을 다시 받아서 열어 주세요.");
      return;
    }
    await openDb();
    /* 전에 받아 둔 판 */
    var cur = __H,
      S = { t: {}, b: {} },
      cm = await tx("readonly", function (s) {
        return s.get("m");
      });
    if (good(cm) && cm.n > __H.n) {
      if (!(await fromDb(delta(cm), S)).length) {
        cur = cm;
        take(S);
        if (S.t["js/tips.js"]) tipLoad(S.t["js/tips.js"]);
      }
    }
    if (LIVE && navigator.onLine !== false) {
      say("새 버전이 있는지 보는 중…");
      var r = await find();
      if (!r) __LV.fail = "업데이트 서버에 닿지 않음";
      else {
        __LV.base = r.base;
        __LV.live = 1;
        if (r.m.n > cur.n) {
          S = { t: {}, b: {} };
          var L = await fromDb(delta(r.m), S),
            sk = new Promise(function (ok) {
              $("ls").onclick = function () {
                skip = 1;
                ok("skip");
              };
            });
          setTimeout(function () {
            if ($("ls")) $("ls").style.display = "inline-block"; /* 이미 시작했으면 없음 */
          }, 6000);
          try {
            var w = await Promise.race([
              pull(r, L, S).then(function () {
                return "ok";
              }),
              sk,
            ]);
            if (w !== "ok") throw new Error("skip");
            cur = r.m;
            take(S);
            await tx("readwrite", function (s) {
              s.put(r.m, "m");
            });
            /* 이제 안 쓰는 옛 파일 지우기 */
            var keep = { m: 1 };
            delta(r.m).forEach(function (q) {
              keep[q[0]] = 1;
            });
            var ks =
              (await tx("readonly", function (s) {
                return s.getAllKeys();
              })) || [];
            await tx("readwrite", function (s) {
              ks.forEach(function (k) {
                if (!keep[k]) s.delete(k);
              });
            });
          } catch (e) {
            __LV.fail = skip ? "건너뜀" : "새 버전을 다 받지 못함";
          }
        }
      }
    } else if (LIVE) __LV.fail = "인터넷 연결 없음";
    __LV.n = cur.n;
    say("시작하는 중…");
    setTimeout(boot, Math.max(30, SHOW - (Date.now() - T0)));
  }
  run().catch(function (e) {
    __LV.fail = String((e && e.message) || e);
    take({ t: {}, b: {} });
    boot();
  });
})();
