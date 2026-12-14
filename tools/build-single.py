#!/usr/bin/env python3
"""친구에게 보낼 수 있는 HTML 파일 하나로 게임을 묶는다.

CSS·JS를 index.html 안에 넣고, img/ · audio/ 파일을 data URI로 바꿔 넣는다.
결과 파일 하나만 있으면 더블클릭으로 실행된다 (인터넷·로컬 서버 필요 없음).

사용: python3 tools/build-single.py            → dist/legend-rpg.html
      python3 tools/build-single.py 출력경로.html
"""
import base64
import mimetypes
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist" / "legend-rpg.html"
MIME = {".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".gif": "image/gif",
        ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav", ".woff2": "font/woff2", ".ttf": "font/ttf"}
ASSET = re.compile(r"(?:\.\./)?((?:img|audio|fonts)/[\w.\-]+\.(?:png|webp|jpe?g|gif|svg|mp3|ogg|wav|woff2|ttf))")
cache, missing = {}, set()


def data_uri(rel):
    if rel not in cache:
        p = ROOT / rel
        if not p.is_file():
            missing.add(rel)
            return None
        mt = MIME.get(p.suffix.lower()) or mimetypes.guess_type(p.name)[0] or "application/octet-stream"
        cache[rel] = "data:%s;base64,%s" % (mt, base64.b64encode(p.read_bytes()).decode())
    return cache[rel]


def inline_assets(text):
    def sub(m):
        u = data_uri(m.group(1))
        return u if u else m.group(0)
    return ASSET.sub(sub, text)


html = (ROOT / "index.html").read_text(encoding="utf-8")

# <link rel="stylesheet" href="..."> → <style>
def css_tag(m):
    css = (ROOT / m.group(1)).read_text(encoding="utf-8")
    return "<style>\n" + inline_assets(css) + "\n</style>"
html = re.sub(r'<link rel="stylesheet" href="([^"?]+)(?:\?v=[^"]*)?"\s*/?>', css_tag, html)

# <script src="..."></script> → 인라인 (순서 유지)
def js_tag(m):
    js = (ROOT / m.group(1)).read_text(encoding="utf-8")
    js = js.replace("</script", "<\\/script")
    return "<script>\n/* --- " + m.group(1) + " --- */\n" + inline_assets(js) + "\n</script>"
html = re.sub(r'<script src="([^"?]+)(?:\?v=[^"]*)?"></script>', js_tag, html)

# 나머지 HTML 안의 이미지 경로
html = inline_assets(html)

if missing:
    print("경고: 없는 파일", sorted(missing))
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(html, encoding="utf-8")
left = ASSET.findall(re.sub(r"data:[^\"')]+", "", html))
print("완성: %s (%.1f MB, 파일 %d개 포함)" % (OUT, OUT.stat().st_size / 1e6, len(cache)))
if left:
    print("주의: 바뀌지 않은 경로", sorted(set(left))[:20])
