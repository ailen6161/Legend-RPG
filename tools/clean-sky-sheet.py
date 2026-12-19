"""흐린 반투명 바탕이 깔린 시트(아기 수정 용 assets-src/sky-m-wyrm-src.webp)의 바탕을 지워 assets-src/sky-m-wyrm-clean.png 로 저장.
알파가 번져 있어 쓸 수 없음 → 흰 바탕에 얹은 색으로 판단: 매끈하고(경사·흐림 차이 작음) 밝은 곳 = 구름 바탕(시트 끝에 닿거나 큰 덩어리),
그 바탕에서 파르스름한 회색 테두리(halo)를 8px까지 더 지움. 나머지 = 몬스터·이펙트."""
from PIL import Image
import numpy as np
from scipy import ndimage
import os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = sys.argv[1] if len(sys.argv) > 1 else "sky-m-wyrm-src"
im = Image.open(os.path.join(ROOT, "assets-src", src + ".webp")).convert("RGBA")
a = np.asarray(im).astype(float)
al = a[..., 3:] / 255
C = a[..., :3] * al + 255 * (1 - al)
L = C @ [0.3, 0.59, 0.11]
G = np.hypot(ndimage.sobel(L, 1), ndimage.sobel(L, 0))
d = np.abs(C - ndimage.gaussian_filter(C, (3, 3, 0))).sum(2)
bgc = (G < 28) & (d < 14) & (L > 165)
lab, n = ndimage.label(bgc)
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
sz = ndimage.sum(np.ones_like(L), lab, range(1, n + 1))
BG = np.isin(lab, [i for i in range(1, n + 1) if sz[i - 1] > 6000 or i in border])
br = C[..., 2] - C[..., 0]
halo = (L > 160) & (L < 242) & (br > 3) & (br < 34)
for it in range(8):
    grow = ndimage.binary_dilation(BG) & halo & ~BG
    if not grow.any():
        break
    BG |= grow
fg = ndimage.binary_opening(~BG, iterations=1)
out = np.dstack([C.astype(np.uint8), (fg * 255).astype(np.uint8)])
Image.fromarray(out, "RGBA").save(os.path.join(ROOT, "assets-src", src.replace("-src", "-clean") + ".png"))
print("ok", fg.mean())
