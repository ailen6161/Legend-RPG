#!/usr/bin/env python3
"""배포 전 버전 찍기 (GitHub Pages 캐시 문제 방지).
index.html의 js/css 주소 뒤에 파일 내용 해시(?v=xxxxxxxx)를 붙이고,
전체 버전을 <meta name="game-ver">와 version.json에 쓴다.
게임은 몇 분마다 version.json을 확인해서 새 버전이 올라오면 "새로고침" 알림을 띄운다 (js/version.js).
커밋하기 전에 실행: python3 tools/stamp-version.py"""
import hashlib, json, re, pathlib, time

ROOT = pathlib.Path(__file__).resolve().parent.parent
idx = ROOT / "index.html"
html = idx.read_text(encoding="utf-8")
hs = []


def h(path):
    d = hashlib.md5((ROOT / path).read_bytes()).hexdigest()[:8]
    hs.append(path + d)
    return d


# 그림 파일을 같은 이름으로 바꿨을 때: js 안의 "img/파일?v=..." 처럼 ?v= 를 붙여 둔 주소는 그 그림 내용 해시로 바꾼다
# (브라우저가 예전 그림을 계속 쓰는 문제. 새 그림을 덮어쓰면 그 주소에 ?v= 를 붙여 두면 됨)
for jsf in sorted((ROOT / "js").glob("*.js")):
    src = jsf.read_text(encoding="utf-8")
    out = re.sub(r'"(img/[^"?]+)\?v=[0-9a-f]*"', lambda m: '"' + m.group(1) + "?v=" + hashlib.md5((ROOT / m.group(1)).read_bytes()).hexdigest()[:8] + '"', src)
    if out != src:
        jsf.write_text(out, encoding="utf-8")
html = re.sub(r'(<script src=")([^"?]+)(?:\?v=[^"]*)?(">)', lambda m: m.group(1) + m.group(2) + "?v=" + h(m.group(2)) + m.group(3), html)
html = re.sub(r'(<link rel="stylesheet" href=")([^"?]+)(?:\?v=[^"]*)?(")', lambda m: m.group(1) + m.group(2) + "?v=" + h(m.group(2)) + m.group(3), html)
# 전체 버전 = 모든 파일 해시 + index.html 본문(버전 표시 제외)
body = re.sub(r'<meta name="game-ver" content="[^"]*" />\n?\s*', "", html)
ver = hashlib.md5(("".join(hs) + body).encode()).hexdigest()[:10]
if '<meta name="game-ver"' in html:
    html = re.sub(r'<meta name="game-ver" content="[^"]*" />', '<meta name="game-ver" content="' + ver + '" />', html)
else:
    html = html.replace('<meta charset="utf-8" />', '<meta charset="utf-8" />\n    <meta name="game-ver" content="' + ver + '" />', 1)
idx.write_text(html, encoding="utf-8")
# files.json: 파일마다 해시 (한 파일 HTML이 새 판인지 보고 바뀐 것만 받음 — tools/launcher.js). n = 찍은 시각(초), 내용이 바뀔 때만 올림
EXT = {".png", ".webp", ".jpg", ".jpeg", ".gif", ".svg", ".mp3", ".ogg", ".wav", ".woff2"}
sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()[:16]
used = re.findall(r'<(?:script src|link rel="stylesheet" href)="([^"?]+)', html)
t = {p: sha(ROOT / p) for p in ["index.html"] + used}
a = {d + "/" + p.name: sha(p) for d in ("img", "audio", "fonts") for p in sorted((ROOT / d).iterdir()) if p.is_file() and p.suffix.lower() in EXT}
fj = ROOT / "files.json"
old = json.loads(fj.read_text(encoding="utf-8")) if fj.exists() else {}
n = old.get("n", 0) if (old.get("t"), old.get("a")) == (t, a) else max(int(time.time()), old.get("n", 0) + 1)
fj.write_text(json.dumps({"v": ver, "n": n, "t": t, "a": a}, separators=(",", ":")) + "\n", encoding="utf-8")
(ROOT / "version.json").write_text(json.dumps({"v": ver, "n": n}) + "\n", encoding="utf-8")
print("버전", ver, n, "글", len(t), "그림·소리", len(a))
