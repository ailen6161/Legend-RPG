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

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(html, encoding="utf-8")
print("완성: %s (%.1f MB, 그림·소리 %d개, 개발자 모드 %s)" % (OUT, OUT.stat().st_size / 1e6, len(table), "있음" if DEV else "없음"))
