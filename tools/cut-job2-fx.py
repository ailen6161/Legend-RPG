#!/usr/bin/env python3
"""2차 전직 스킬 그림(유저 시트 3장, 투명 바탕)을 잘라 img/j2_*.webp 로 저장.
assets-src/job2-icons-src.webp : 아래 아이콘 5개 + 동결(얼음 결정) · 둔화(유령) · 실명(눈) 상태 표시만 씀(유저 지정)
assets-src/job2-fx-src.webp    : 얼음 휩쓸기(마법사) · 큰 화살(궁수) · 보라 돌진(암살자) · 붉은 소용돌이(검사 광분)
assets-src/job2-spear-src.webp : 빛의 창 · 착지 충격(힐러)
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
S = {k: Image.open(ROOT / "assets-src" / f"job2-{k}-src.webp").convert("RGBA") for k in ("icons", "fx", "spear")}
# 이름: (시트, 상자, 줄일 배율, 좌우 뒤집기)
B = {
    "ic_war": ("icons", (64, 700, 300, 945), 0.35, 0),
    "ic_mag": ("icons", (362, 700, 592, 945), 0.35, 0),
    "ic_hea": ("icons", (647, 700, 875, 945), 0.35, 0),
    "ic_arc": ("icons", (932, 700, 1166, 945), 0.35, 0),
    "ic_ass": ("icons", (1228, 700, 1462, 945), 0.35, 0),
    "st_frz": ("icons", (925, 445, 1180, 690), 0.4, 0),
    "st_slow": ("icons", (1180, 465, 1355, 690), 0.3, 0),
    "st_blind": ("icons", (1360, 470, 1530, 640), 0.3, 0),
    "fx_ice": ("fx", (405, 10, 835, 275), 0.5, 1),  # 왼쪽을 보고 있어 뒤집어 오른쪽으로
    "fx_arrow": ("fx", (505, 280, 980, 475), 0.5, 0),
    "fx_dash": ("fx", (15, 490, 560, 632), 0.5, 0),
    "fx_war": ("fx", (0, 0, 400, 265), 0.5, 0),
    "fx_spear": ("spear", (191, 0, 523, 1024), 0.35, 0),
    "fx_impact": ("spear", (560, 648, 1518, 1010), 0.35, 0),
}
for k, (s, box, sc, fl) in B.items():
    im = S[s].crop(box)
    if fl:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    im = im.resize((round(im.width * sc), round(im.height * sc)), Image.LANCZOS)
    im.save(ROOT / "img" / f"j2_{k}.webp", quality=90, method=6)
    print(k, im.size)
