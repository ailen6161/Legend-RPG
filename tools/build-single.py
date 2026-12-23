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
LOAD = ["data:image/webp;base64," + base64.b64encode((ROOT / "tools/loading" / (n + ".webp")).read_bytes()).decode() for n in ("bg", "word", "dot")]
# 달리는 내 캐릭터 (tools/cut-run.py): 직업마다 한 줄, launcher.js가 #r에 직업 이름을 class로 붙임
# 큰 스크립트(80MB+)를 읽는 2초쯤 동안에도 내 직업과 팁이 보이게, 그 앞에 두는 작은 스크립트 (잠금 해시와는 상관없음)
FIRST = """(function(){var r=document.getElementById("r"),t=document.getElementById("t"),L=%s;
try{var j=JSON.parse(localStorage.getItem("legendrpg_save_v1")||"{}").job;if(/^(war|arc|hea|ass|mag|nec|grd)$/.test(j))r.className=j}catch(e){}
t.innerHTML="<b>TIP</b>";t.appendChild(document.createTextNode(L[Math.floor(Math.random()*L.length)]))})()""" % js(json.loads(re.search(r"var TIPS = (\[.*\])", T["js/tips.js"], re.S).group(1)))
JOBS = ("none", "war", "arc", "hea", "ass", "mag", "nec", "grd")
RUN = "".join("#r.%s{background-image:url(data:image/png;base64,%s)}\n" % (j, base64.b64encode((ROOT / "tools/loading" / ("run_%s.png" % j)).read_bytes()).decode()) for j in JOBS)
page = """<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>레전드 RPG</title>
<style>
html,body{margin:0;height:100%%;overflow:hidden;background:#3e230f;color:#4a2a14;font-family:LD,"Malgun Gothic","Apple SD Gothic Neo",sans-serif}
/* 유저가 그린 로딩 화면 (tools/cut-ui2.py): 종이 + 오른쪽 아래 Loading · 나침반, 점 셋이 차례로 통통 */
#l{position:fixed;inset:0;background:url(%s) center/100%% 100%% no-repeat}
#w{position:absolute;right:1.4%%;bottom:2.2%%;width:clamp(210px,26.6vw,560px);aspect-ratio:452/146;background:url(%s) center/100%% 100%% no-repeat}
#w i{position:absolute;top:68.2%%;width:3.32%%;height:12.33%%;background:url(%s) center/100%% 100%% no-repeat;image-rendering:pixelated;animation:d 1.2s infinite}
#w i:nth-child(1){left:59.3%%}#w i:nth-child(2){left:63.2%%;animation-delay:.2s}#w i:nth-child(3){left:67.1%%;animation-delay:.4s}
@keyframes d{0%%,50%%,100%%{transform:none}25%%{transform:translateY(-90%%)}}
/* 가운데: 내 캐릭터가 검은 그림자로 달림 + 팁 (유저 2026.12.23) */
#c{position:absolute;left:0;right:0;top:46%%;transform:translateY(-50%%);text-align:center}
#r{width:64px;height:56px;margin:0 auto;zoom:4;image-rendering:pixelated;background-size:256px 56px;animation:r .48s steps(4) infinite}
@keyframes r{to{background-position:-256px 0}}
@media(max-height:520px){#r{zoom:2.5}}
%s#t{margin:14px auto 0;max-width:min(80vw,760px);font-size:clamp(16px,1.9vw,26px);line-height:1.5;word-break:keep-all;color:#3a1f0e}
#t b{color:#9a3b12;margin-right:.5em}
#m{position:absolute;left:3.5%%;bottom:6%%;max-width:58vw;font-size:14px}
#ls{display:none;margin-top:10px;background:#4a2a14;color:#f7e2ad;border:2px solid #2a150a;padding:8px 14px;font-size:13px;cursor:pointer}#lt{word-break:keep-all}
</style>
</head>
<body>
<div id="l"><div id="c"><div id="r" class="none"></div><div id="t"></div></div><div id="m"><div id="lt">여는 중…</div><button id="ls">기다리지 않고 지금 버전으로 시작</button></div><div id="w"><i></i><i></i><i></i></div></div>
<script>%s</script>
<script>
var __A = %s;
var __K = "%s";
%s</script>
</body>
</html>
""" % (*LOAD[:3], RUN, FIRST, js(A), lock, body[1:])
# 브라우저가 보는 글 = "\n" + __A 줄 + __K 줄 + body[1:] → 두 줄을 빼면 "\n" + body[1:] = body
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(page, encoding="utf-8")
print("완성: %s (%.1f MB, 그림·소리 %d개, 글 %d개, 개발자 모드 %s, 실시간 업데이트 %s)" % (OUT, OUT.stat().st_size / 1e6, len(A), len(T), "있음" if DEV else "없음", "켬" if DEV else "끔"))
