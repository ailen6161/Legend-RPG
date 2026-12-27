"""여행 안내인 창 새 차원 카드 그림 (유저 그림 2026.12.20 assets-src/travel-ui-dims-src.webp, 투명 바탕)
줄마다 간판 · LORE · ENTER: 산(mtn) · 바다(sea) · 천공의 섬(skyi). → img/ui_t_{s,l,e}_<키>.webp
천공의 섬은 예전 make-sky-travel-ui.py 그림(ui_t_*_sky)을 바꿈 — css url에 ?v=가 안 붙어서 이름을 skyi로 새로 함"""
from PIL import Image
import numpy as np
from scipy import ndimage
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
im = Image.open(os.path.join(ROOT, "assets-src", "travel-ui-dims-src.webp")).convert("RGBA")
# (키, 간판 상자, LORE 상자, ENTER 상자) — 덩어리 상자를 조금 넓힘
ROWS = [
    ("mtn", (30, 0, 768, 348), (781, 70, 1217, 330), (1233, 54, 1536, 324)),
    ("sea", (33, 350, 765, 630), (776, 386, 1210, 606), (1244, 391, 1536, 636)),
    ("skyi", (9, 646, 782, 995), (800, 698, 1211, 956), (1232, 677, 1536, 960)),
]
W = {"s": 480, "l": 150, "e": 110}


def cut(box):
    c = im.crop(box)
    q = np.asarray(c).copy()
    m = q[..., 3] > 40
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=6))
    if n > 1:  # 상자 안 가장 큰 덩어리(+ 붙은 작은 거품 등)만
        sz = ndimage.sum(m, lab, range(1, n + 1))
        keep = [i + 1 for i in range(n) if sz[i] > sz.max() * 0.02]
        q[..., 3] = np.where(np.isin(lab, keep), q[..., 3], 0)
    c = Image.fromarray(q)
    return c.crop(c.getchannel("A").getbbox())


# 숲 · 도서관 (유저 그림 2026.12.27 assets-src/travel-ui-frlb-src.webp)
im2 = Image.open(os.path.join(ROOT, "assets-src", "travel-ui-frlb-src.webp")).convert("RGBA")
ROWS2 = [
    ("wood", (10, 20, 1084, 500), (1124, 40, 1480, 262), (1084, 264, 1525, 500)),
    ("star", (10, 536, 1084, 970), (1112, 528, 1494, 750), (1090, 754, 1522, 1000)),
]

for k, *boxes in ROWS + ROWS2:
    if k == "wood":
        im = im2
    for kind, box in zip("sle", boxes):
        c = cut(box)
        w = W[kind]
        h = round(c.height * w / c.width)
        c = c.resize((w, h), Image.LANCZOS)
        c.save(os.path.join(ROOT, "img", "ui_t_%s_%s.webp" % (kind, k)), quality=92, method=6)
        print(k, kind, c.size)
