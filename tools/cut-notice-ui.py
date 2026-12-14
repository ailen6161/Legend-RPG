#!/usr/bin/env python3
"""공지사항 UI 시트(assets-src/notice-ui-src.webp, 투명 배경)를 잘라 img/nt_*.webp 로 저장.
제목 띠(머리)와 닫기 버튼, 두루마리 아이콘만 쓰고 몸통·탭·목록은 CSS로 만든다."""
import pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
im = Image.open(ROOT / "assets-src/notice-ui-src.webp").convert("RGBA")
for n, box in [("head", (457, 97, 1493, 262)), ("close", (1218, 808, 1452, 890)), ("icon", (45, 373, 409, 711))]:
    p = im.crop(box)
    if n == "icon":
        p = p.resize((96, round(96 * p.height / p.width)), Image.LANCZOS)
    p.save(ROOT / ("img/nt_" + n + ".webp"), lossless=True)
    print(n, p.size)
