"""드래곤 알 · 새끼 드래곤 시트 자르기 (유저 그림 2026.12.19)
assets-src/dragon-egg-src.webp → img/ld_egg_0..3 · ld_bi_0..3(대기) · ld_bw_0..5(걷기) · ld_bh_0..4(부화) · ld_bf_0..3(불뿜기)
분홍 바탕·칸 테두리는 투명으로, 칸 왼쪽 위 흰 번호는 지움. 한 줄의 칸은 같은 크기로 잘라 발 위치가 맞게(줄 전체 덩어리 범위로 자름).
그림은 모두 오른쪽을 봄."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets-src", "dragon-egg-src.webp")
OUT = os.path.join(ROOT, "img")

ROWS = [
    ("ld_egg", 51, 209, [(4, 169), (174, 340), (344, 510), (514, 679)]),
    ("ld_bi", 251, 408, [(4, 169), (174, 340), (344, 510), (514, 679)]),
    ("ld_bw", 451, 614, [(4, 169), (174, 340), (344, 510), (514, 680), (684, 850), (855, 1020)]),
    ("ld_bh", 655, 817, [(4, 201), (206, 404), (408, 605), (609, 799), (803, 993)]),
    ("ld_bf", 858, 1021, [(4, 210), (214, 420), (424, 630), (634, 838)]),
]
SCALE = 0.5  # 시트는 크게 그려져 있어 절반으로 (게임 안에서 다시 배율)

a = np.array(Image.open(SRC).convert("RGB")).astype(int)


def cell_rgba(y0, y1, x0, x1):
    c = a[y0 + 2 : y1 - 1, x0 + 2 : x1 - 1]
    r, g, b = c[:, :, 0], c[:, :, 1], c[:, :, 2]
    bg = (r > 110) & (b > 100) & (g < np.minimum(r, b) - 55) & (np.abs(r - b) < 70)
    fg = ~bg
    lab, n = ndimage.label(fg, structure=np.ones((3, 3)))
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        if sl is None:
            continue
        ys, xs = sl
        # 왼쪽 위 번호(흰 글자 + 검은 테두리)
        if ys.stop <= 34 and xs.stop <= 44:
            fg[lab == i] = False
        # 아주 작은 티끌
        elif (lab[sl] == i).sum() < 4:
            fg[lab == i] = False
    alpha = np.where(fg, 255, 0).astype(np.uint8)
    rgba = np.dstack([c.astype(np.uint8), alpha])
    return rgba


for name, y0, y1, cells in ROWS:
    imgs = [cell_rgba(y0, y1, x0, x1) for x0, x1 in cells]
    h = min(i.shape[0] for i in imgs)
    w = min(i.shape[1] for i in imgs)
    # 줄 전체 덩어리 범위 (칸마다 왼쪽 정렬 그대로)
    ys0, ys1, xs0, xs1 = h, 0, w, 0
    for im in imgs:
        m = im[:h, :w, 3] > 0
        yy, xx = np.where(m)
        ys0, ys1 = min(ys0, yy.min()), max(ys1, yy.max() + 1)
        xs0, xs1 = min(xs0, xx.min()), max(xs1, xx.max() + 1)
    for k, im in enumerate(imgs):
        crop = Image.fromarray(im[ys0:ys1, xs0:xs1])
        crop = crop.resize((max(1, round(crop.width * SCALE)), max(1, round(crop.height * SCALE))), Image.NEAREST)
        p = os.path.join(OUT, "%s_%d.png" % (name, k))
        crop.save(p)
        print(p, crop.size)
