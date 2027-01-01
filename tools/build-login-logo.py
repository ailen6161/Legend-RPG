#!/usr/bin/env python3
"""로그인 창 왼쪽 위의 작은 로고 (js/login.js) → img/lg_logo.webp
시작 화면 그림(img/ui_tbox.jpg)의 "Legend RPG" 로고를 오려서 줄임. 오리는 방법은 build-app-icon.py와 같음.
실행: python3 tools/build-login-logo.py (게임 폴더에서)"""
import re
from PIL import Image

src = open("tools/build-app-icon.py", encoding="utf-8").read()
ns = {}
exec(src[: re.search(r"^def red", src, re.M).start()], ns)  # 불러오기 · logo()만 (아이콘은 다시 만들지 않음)
im = ns["logo"]()
w = 360
im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save("img/lg_logo.webp", quality=90, method=6)
