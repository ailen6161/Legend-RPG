#!/usr/bin/env python3
"""빠칭코 UI 시트(assets-src/pachinko-ui-src.webp, 검은 배경)를 조각내 img/pc_*.webp 로 저장.
검은 배경은 연결 요소 마스크 바깥을 투명하게 만든다."""
import pathlib
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = Image.open(ROOT / "assets-src/pachinko-ui-src.webp").convert("RGB")
a = np.array(src).astype(int)
fg = a.max(2) > 28
fg = ndimage.binary_closing(fg, iterations=3)
fg = ndimage.binary_fill_holes(fg)
fg = ndimage.binary_dilation(fg, iterations=1)
# (이름, x0, y0, x1, y1)
PARTS = [
    ("machine", 18, 12, 651, 979),
    ("title", 653, 19, 1149, 199),
    ("coin", 1194, 68, 1484, 184),
    ("panel", 653, 240, 1041, 616),
    ("start", 672, 671, 939, 775),
    ("stop", 971, 670, 1222, 771),
    ("start_glow", 1233, 628, 1499, 804),
    ("chest", 698, 847, 849, 983),
    ("chest_open", 943, 811, 1188, 991),
    ("chest_gold", 1253, 808, 1490, 1006),
]
rgba = np.dstack([np.array(src), (fg * 255).astype(np.uint8)])
full = Image.fromarray(rgba, "RGBA")
for n, x0, y0, x1, y1 in PARTS:
    im = full.crop((x0 - 2, y0 - 2, x1 + 2, y1 + 2))
    # 다른 조각이 섞이지 않게: 이 조각 안의 가장 큰 연결 요소만 남김 (반짝이는 별은 주변 작은 것도 포함)
    al = np.array(im)[:, :, 3] > 0
    lab, k = ndimage.label(ndimage.binary_dilation(al, iterations=12))
    if k > 1:
        sizes = ndimage.sum(al, lab, range(1, k + 1))
        keep = lab == (1 + int(np.argmax(sizes)))
        arr = np.array(im)
        arr[:, :, 3] = np.where(keep & al, 255, 0)
        im = Image.fromarray(arr, "RGBA")
    im.save(ROOT / ("img/pc_" + n + ".webp"), lossless=True)
    print(n, im.size)
# 월드에 놓는 작은 기계 (높이 96)
m = Image.open(ROOT / "img/pc_machine.webp")
w = round(m.width * 96 / m.height)
m.resize((w, 96), Image.LANCZOS).save(ROOT / "img/pc_machine_sm.webp", lossless=True)
print("machine_sm", (w, 96))
