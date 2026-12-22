#!/usr/bin/env python3
"""HTML 파일 하나로 게임을 묶는다 (유저 요청: 학교 선생님 허락을 받고 파일로 나눠 줌).

2026.12.22부터 "스스로 업데이트하는 파일": 파일을 열면 tools/launcher.js가 게임이 올라간 곳(github.io → raw.github → Supabase 함수)의
files.json을 보고, 새 판이면 바뀐 파일만 받아 그 판으로 시작한다. 못 받으면 파일에 든 판으로 시작. → 게임을 고쳐 push하면 파일을 다시 안 나눠 줘도 됨.

- __A 그림·소리·글꼴(base64) · __T 글 파일(index.html·css·js) · __H 이 판의 files.json · __K 잠근 서버 열쇠
- 파일로 열면(file://) core.js siteOK가 허용한다. 로그인·저장·멀티는 인터넷으로 Supabase에 붙는다.
- 바꾼 파일 막기: 시작 프로그램 + 게임 코드 글의 SHA-256으로 서버 열쇠를 잠금 → 글자 하나라도 바꾸면 시작 안 됨

사용: python3 tools/stamp-version.py 를 먼저, 그다음 python3 tools/build-single.py  → dist/legend-rpg.html
      python3 tools/build-single.py 출력경로.html
      --nodev: 개발자 모드를 아예 못 엶 (실시간 업데이트도 끔)
"""
import base64
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEV = "--nodev" not in sys.argv
ARGS = [a for a in sys.argv[1:] if a != "--nodev"]
OUT = Path(ARGS[0]) if ARGS else ROOT / "dist" / "legend-rpg.html"
H = json.loads((ROOT / "files.json").read_text(encoding="utf-8"))


def sha(b):
    return hashlib.sha256(b).hexdigest()[:16]


A, T = {}, {}
for k, h in H["a"].items():
    b = (ROOT / k).read_bytes()
    assert sha(b) == h, "files.json이 옛것 — 먼저 python3 tools/stamp-version.py: " + k
    A[k] = base64.b64encode(b).decode()
for k, h in H["t"].items():
    b = (ROOT / k).read_bytes()
    assert sha(b) == h, "files.json이 옛것 — 먼저 python3 tools/stamp-version.py: " + k
    T[k] = b.decode("utf-8")
SBKEY = re.search(r'SB_KEY = "(sb_publishable_[\w-]+)"', T["js/net.js"]).group(1)
T["js/net.js"] = T["js/net.js"].replace('SB_KEY = "%s"' % SBKEY, 'SB_KEY = ""', 1)
launch = (ROOT / "tools" / "launcher.js").read_text(encoding="utf-8")
if not DEV:
    js2 = re.sub(r'DEV_HASH = "[0-9a-f]{64}"', 'DEV_HASH = ""', T["js/core.js"], count=1)
    assert js2 != T["js/core.js"], "DEV_HASH를 못 찾음"
    T["js/core.js"] = js2
    assert "var LIVE = 1;" in launch
    launch = launch.replace("var LIVE = 1;", "var LIVE = 0;", 1)


def js(o):
    return json.dumps(o, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")


assert "</script" not in launch and "\r" not in launch
body = "\nvar __T = %s;\nvar __H = %s;\n%s\n" % (js(T), js(H), launch)
# 바꾼 파일 막기: launcher.js __SBK()와 같은 글(__A · __K 줄 뺀 스크립트 글)의 해시로 서버 열쇠를 잠금
h = hashlib.sha256(body.encode("utf-8")).digest()
ks = hashlib.sha256(h + b"\x01").digest() + hashlib.sha256(h + b"\x02").digest()
kb = SBKEY.encode()
assert len(kb) <= 64
lock = bytes(c ^ ks[i] for i, c in enumerate(kb)).hex()
page = """<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>레전드 RPG</title>
<style>
html,body{margin:0;height:100%%;background:#14110f;color:#f3e6c8;font-family:"Malgun Gothic","Apple SD Gothic Neo",sans-serif}
#l{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px}
#l b{font-size:26px;letter-spacing:2px}#lt{font-size:14px;max-width:86vw;text-align:center}
#lp{width:min(340px,76vw);height:12px;border:2px solid #8a6a3a;background:#2a211a}#lb{height:100%%;width:0;background:#e0a63c}
#ls{display:none;background:#3a2c1e;color:#f3e6c8;border:2px solid #8a6a3a;padding:8px 14px;font-size:13px;cursor:pointer}
</style>
</head>
<body>
<div id="l"><b>레전드 RPG</b><div id="lp"><div id="lb"></div></div><div id="lt">여는 중…</div><button id="ls">기다리지 않고 지금 버전으로 시작</button></div>
<script>
var __A = %s;
var __K = "%s";
%s</script>
</body>
</html>
""" % (js(A), lock, body[1:])
# 브라우저가 보는 글 = "\n" + __A 줄 + __K 줄 + body[1:] → 두 줄을 빼면 "\n" + body[1:] = body
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(page, encoding="utf-8")
print("완성: %s (%.1f MB, 그림·소리 %d개, 글 %d개, 개발자 모드 %s, 실시간 업데이트 %s)" % (OUT, OUT.stat().st_size / 1e6, len(A), len(T), "있음" if DEV else "없음", "켬" if DEV else "끔"))
