#!/usr/bin/env python3
"""HTML 파일 하나로 게임을 묶는다 (유저 요청: 학교 선생님 허락을 받고 파일로 나눠 줌).

- CSS·JS를 index.html 안에 넣는다.
- img/ · audio/ · fonts/ 파일은 맨 앞 스크립트의 표(__A, base64)에 넣고,
  게임이 그림·소리 주소를 쓸 때 그 자리에서 blob 주소로 바꿔 준다 (__R):
  Image·Audio의 src, new Audio(주소), innerHTML 문자열 안의 주소.
  JS에서 주소를 이어 붙여 만드는 그림(sl_0_1.png 등)도 그대로 된다.
- CSS·처음 HTML 안의 주소는 만들 때 data URI로 바로 바꾼다.
- 파일로 열면(file://) core.js siteOK가 허용한다. 로그인·저장·멀티는 인터넷으로 Supabase에 붙는다.

사용: python3 tools/build-single.py            → dist/legend-rpg.html
      python3 tools/build-single.py 출력경로.html
"""
import base64
import json
import mimetypes
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# 기본 = 배포용: 개발자 모드는 닉네임 '개발자' + 비밀번호로만 열림(다른 사람은 못 씀, 유저 요청).
# --nodev: DEV_HASH를 비워 개발자 모드를 아예 못 엶
DEV = "--nodev" not in sys.argv
SBKEY = ""
ARGS = [a for a in sys.argv[1:] if a != "--nodev"]
OUT = Path(ARGS[0]) if ARGS else ROOT / "dist" / "legend-rpg.html"
MIME = {".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".gif": "image/gif",
        ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav", ".woff2": "font/woff2", ".ttf": "font/ttf"}
ASSET = re.compile(r"(?:\.\./)?((?:img|audio|fonts)/[\w.\-]+\.(?:png|webp|jpe?g|gif|svg|mp3|ogg|wav|woff2|ttf))(?:\?v=[\w]*)?")


def mime(p):
    return MIME.get(p.suffix.lower()) or mimetypes.guess_type(p.name)[0] or "application/octet-stream"


def data_uri(rel):
    p = ROOT / rel
    if not p.is_file():
        return None
    return "data:%s;base64,%s" % (mime(p), base64.b64encode(p.read_bytes()).decode())


def inline_static(text):
    def sub(m):
        u = data_uri(m.group(1))
        return u if u else m.group(0)
    return ASSET.sub(sub, text)


# 모든 그림·소리 → 표
table = {}
for d in ("img", "audio"):
    for p in sorted((ROOT / d).iterdir()):
        if p.is_file() and p.suffix.lower() in MIME:
            table[d + "/" + p.name] = [mime(p), base64.b64encode(p.read_bytes()).decode()]

LOADER = r"""<script>
/* --- 한 파일 버전: 그림·소리 표 (tools/build-single.py) --- */
/* 예전 html 파일로 하던 기록(file:// 저장 칸, 학번 계정 표시 없음)은 따로 치워 둔다 → 로그인하면 서버 기록으로 시작.
   지우지 않고 legendrpg_old_*로 옮김(필요하면 개발자 도구로 되살릴 수 있게). 계정으로 하던 기록(owner 있음)은 그대로. */
try {
  if (!localStorage.getItem("legendrpg_owner_v1") && !localStorage.getItem("legendrpg_oldmoved_v1")) {
    ["legendrpg_save_v1", "legendrpg_nick_v1"].forEach(function (k) {
      var v = localStorage.getItem(k);
      if (v !== null) { localStorage.setItem(k.replace("legendrpg_", "legendrpg_old_"), v); localStorage.removeItem(k); }
    });
  }
  localStorage.setItem("legendrpg_oldmoved_v1", "1");
} catch (e) {}
var __A = %s;
var __U = {};
function __R(u) {
  if (typeof u !== "string") return u;
  var k = u.replace(/^\.\.\//, "").replace(/\?v=\w*$/, "");
  if (__U[k]) return __U[k];
  var a = __A[k];
  if (!a) return u;
  var b = atob(a[1]), n = b.length, arr = new Uint8Array(n);
  for (var i = 0; i < n; i++) arr[i] = b.charCodeAt(i);
  return (__U[k] = URL.createObjectURL(new Blob([arr], { type: a[0] })));
}
var __K = "";
/* --- 바꾼 파일 막기 (유저 요청 "코드를 바꾸면 실행 불가능하게") ---
   스크립트 글 전체(이 표 줄·__K 줄 빼고)의 SHA-256으로 서버 열쇠(__K)를 풀어서 쓴다.
   글자 하나라도 바꾸면 열쇠가 안 풀려 로그인·서버 저장·멀티가 안 되고, 시작 화면에서 막는다. */
function __SH(b) {
  var K = [], H = [], p = 2, c = 0, i, j;
  function fr(x) { return ((x - Math.floor(x)) * 4294967296) | 0; }
  while (c < 64) {
    for (j = 2; j * j <= p; j++) if (p %% j === 0) break;
    if (j * j > p) { if (c < 8) H[c] = fr(Math.pow(p, 1 / 2)); K[c++] = fr(Math.pow(p, 1 / 3)); }
    p++;
  }
  var l = b.length, n = ((l + 72) >> 6) << 6, m = new Uint8Array(n), W = new Int32Array(64);
  m.set(b); m[l] = 0x80;
  var bl = l * 8, dv = new DataView(m.buffer);
  dv.setUint32(n - 4, bl >>> 0); dv.setUint32(n - 8, Math.floor(bl / 4294967296));
  for (var o = 0; o < n; o += 64) {
    for (i = 0; i < 16; i++) W[i] = dv.getInt32(o + i * 4);
    for (i = 16; i < 64; i++) {
      var a = W[i - 15], d = W[i - 2];
      W[i] = (((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3)) + W[i - 16] +
        (((d >>> 17) | (d << 15)) ^ ((d >>> 19) | (d << 13)) ^ (d >>> 10)) + W[i - 7] | 0;
    }
    var A = H[0], B = H[1], C = H[2], D = H[3], E = H[4], F = H[5], G = H[6], Hh = H[7];
    for (i = 0; i < 64; i++) {
      var t1 = Hh + (((E >>> 6) | (E << 26)) ^ ((E >>> 11) | (E << 21)) ^ ((E >>> 25) | (E << 7))) + ((E & F) ^ (~E & G)) + K[i] + W[i] | 0,
        t2 = (((A >>> 2) | (A << 30)) ^ ((A >>> 13) | (A << 19)) ^ ((A >>> 22) | (A << 10))) + ((A & B) ^ (A & C) ^ (B & C)) | 0;
      Hh = G; G = F; F = E; E = D + t1 | 0; D = C; C = B; B = A; A = t1 + t2 | 0;
    }
    H[0] = H[0] + A | 0; H[1] = H[1] + B | 0; H[2] = H[2] + C | 0; H[3] = H[3] + D | 0;
    H[4] = H[4] + E | 0; H[5] = H[5] + F | 0; H[6] = H[6] + G | 0; H[7] = H[7] + Hh | 0;
  }
  var out = new Uint8Array(32), ov = new DataView(out.buffer);
  for (i = 0; i < 8; i++) ov.setInt32(i * 4, H[i]);
  return out;
}
function __ICT() {
  /* src 있는 스크립트(브라우저 확장 프로그램이 넣는 것 등)는 빼고, 파일 안에 적힌 스크립트 글만 */
  var ss = document.scripts, parts = [];
  for (var i = 0; i < ss.length; i++) {
    if (ss[i].src) continue;
    var t = ss[i].textContent;
    if (!parts.length) t = t.replace(/^var __A = .*\n/m, "").replace(/^var __K = .*\n/m, "");
    parts.push(t);
  }
  return parts.join("\u0000") + "\u0000" + parts.length;
}
var __KV = null;
function __SBK() {
  if (__KV !== null) return __KV;
  var h = __SH(new TextEncoder().encode(__ICT())), ks = new Uint8Array(64), s = "";
  var h1 = new Uint8Array(33), h2 = new Uint8Array(33);
  h1.set(h); h1[32] = 1; h2.set(h); h2[32] = 2;
  ks.set(__SH(h1)); ks.set(__SH(h2), 32);
  for (var i = 0; i < __K.length / 2; i++) s += String.fromCharCode(parseInt(__K.substr(i * 2, 2), 16) ^ ks[i]);
  __KV = /^sb_publishable_[\w-]+$/.test(s) ? s : "";
  return __KV;
}
function __TAMP() { return !__SBK(); }
(function () {
  var RE = /(?:\.\.\/)?(?:img|audio)\/[\w.\-]+\.(?:png|webp|jpe?g|gif|svg|mp3|ogg|wav)(?:\?v=\w*)?/g;
  function fix(s) { return typeof s === "string" ? s.replace(RE, __R) : s; }
  function wrap(proto, prop, f) {
    var d = Object.getOwnPropertyDescriptor(proto, prop);
    Object.defineProperty(proto, prop, { configurable: true, enumerable: d.enumerable, get: d.get,
      set: function (v) { d.set.call(this, f(v)); } });
  }
  wrap(HTMLImageElement.prototype, "src", __R);
  wrap(HTMLMediaElement.prototype, "src", __R);
  wrap(Element.prototype, "innerHTML", fix);
  var IA = Element.prototype.insertAdjacentHTML;
  Element.prototype.insertAdjacentHTML = function (p, h) { return IA.call(this, p, fix(h)); };
  var A0 = window.Audio;
  window.Audio = function (u) { var a = new A0(); if (u !== undefined) a.src = u; return a; };
  window.Audio.prototype = A0.prototype;
})();
</script>
""" % json.dumps(table, separators=(",", ":"))

html = (ROOT / "index.html").read_text(encoding="utf-8")


def css_tag(m):
    css = (ROOT / m.group(1)).read_text(encoding="utf-8")
    return "<style>\n" + inline_static(css) + "\n</style>"


html = re.sub(r'<link rel="stylesheet" href="([^"?]+)(?:\?v=[^"]*)?"\s*/?>', css_tag, html)


def js_tag(m):
    js = (ROOT / m.group(1)).read_text(encoding="utf-8")
    js = js.replace("</script", "<\\/script")
    if m.group(1) == "js/net.js":
        global SBKEY
        mk = re.search(r'SB_KEY = "(sb_publishable_[\w-]+)"', js)
        assert mk, "SB_KEY를 못 찾음"
        SBKEY = mk.group(1)
        js = js.replace(mk.group(0), 'SB_KEY = ""', 1)
    if m.group(1) == "js/core.js" and not DEV:
        js2 = re.sub(r'DEV_HASH = "[0-9a-f]{64}"', 'DEV_HASH = ""', js, count=1)
        assert js2 != js, "DEV_HASH를 못 찾음"
        js = js2
    return "<script>\n/* --- " + m.group(1) + " --- */\n" + js + "\n</script>"


html = re.sub(r'<script src="([^"?]+)(?:\?v=[^"]*)?"></script>', js_tag, html)
# 처음 HTML의 <img src> 등은 바로 data URI로 (스크립트 앞부분 HTML만: 스크립트 안 문자열은 __R이 처리)
head, sep, rest = html.partition("<script>")
html = inline_static(head) + sep + rest
# 표 스크립트는 맨 앞(<head> 바로 뒤)
html = html.replace("<head>", "<head>\n" + LOADER, 1)

# 바꾼 파일 막기: 브라우저의 __ICT()와 같은 글을 만들어 해시 → 서버 열쇠를 그 해시로 잠가 __K에 넣음
import hashlib
scripts = re.findall(r"<script>(.*?)</script>", html, re.S)
s0 = re.sub(r"^var __A = .*\n", "", scripts[0], count=1, flags=re.M)
s0 = re.sub(r"^var __K = .*\n", "", s0, count=1, flags=re.M)
ict = "\u0000".join([s0] + scripts[1:]) + "\u0000" + str(len(scripts))
assert "\r" not in ict
h = hashlib.sha256(ict.encode("utf-8")).digest()
ks = hashlib.sha256(h + b"\x01").digest() + hashlib.sha256(h + b"\x02").digest()
kb = SBKEY.encode()
assert len(kb) <= 64
html = html.replace('var __K = "";\n', 'var __K = "%s";\n' % bytes(c ^ ks[i] for i, c in enumerate(kb)).hex(), 1)

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(html, encoding="utf-8")
print("완성: %s (%.1f MB, 그림·소리 %d개, 개발자 모드 %s)" % (OUT, OUT.stat().st_size / 1e6, len(table), "있음" if DEV else "없음"))
