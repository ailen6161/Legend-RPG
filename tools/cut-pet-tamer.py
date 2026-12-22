#!/usr/bin/env python3
"""펫 조련사 그림 자르기 (유저 그림 2026.12.22 assets-src/npc-pet-tamer-src.webp, 회색 체크무늬 바탕 + 검은 칸 줄 + 글자).
바탕 = 채도 없는 중간 회색. 칸 안에서 가장 큰 덩어리만 남긴다. → img/ptm_{idle,wave0,wave1,pet0..3}.png (키 약 44px) · img/ptm_big.png (창에 쓰는 큰 상체)"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = np.asarray(Image.open(f"{R}/assets-src/npc-pet-tamer-src.webp").convert("RGB")).astype(int)
K = 0.3  # 원본 145px → 약 44px
# 이름: (x0, y0, x1, y1) 칸 안쪽 (줄·글자 뺌)
CELL = {
    "idle": (3, 28, 127, 190),
    "wave0": (3, 418, 174, 573),
    "wave1": (178, 414, 349, 573),
    "pet0": (3, 606, 174, 766),
    "pet1": (178, 606, 349, 766),
    "pet2": (353, 606, 526, 766),
    "pet3": (530, 606, 720, 766),
}


def cut(box):
    x0, y0, x1, y1 = box
    a = A[y0:y1, x0:x1]
    sat = a.max(2) - a.min(2)
    lum = a.mean(2)
    grey = (sat < 14) & (lum > 62) & (lum < 160)
    lab, n = nd.label(grey)
    size = nd.sum(grey, lab, range(1, n + 1))
    edge = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
    bg = np.isin(lab, [i + 1 for i in range(n) if size[i] > 45 or i + 1 in edge])
    # 윤곽 바깥에 남은 옅은 회색 한 겹
    for _ in range(2):
        near = nd.binary_dilation(bg) & ~bg & (sat < 22) & (lum > 50)
        bg |= near
    fg = ~bg
    lab, n = nd.label(fg)
    size = nd.sum(fg, lab, range(1, n + 1))
    fg = lab == 1 + int(np.argmax(size))
    ys, xs = np.where(fg)
    s = np.s_[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    return np.dstack([a[s], fg[s] * 255]).astype(np.uint8)


def shrink(im, k):
    p = im.astype(float)
    p[..., :3] *= p[..., 3:] / 255
    w, h = max(1, round(im.shape[1] * k)), max(1, round(im.shape[0] * k))
    ch = [np.asarray(Image.fromarray(p[..., i].astype(np.float32)).resize((w, h), Image.BOX)) for i in range(4)]
    al = ch[3]
    out = np.zeros((h, w, 4), np.uint8)
    m = al > 120
    for i in range(3):
        out[..., i][m] = np.clip(ch[i][m] * 255 / al[m], 0, 255)
    out[..., 3] = m * 255
    return out


if __name__ == "__main__":
    big = {k: cut(b) for k, b in CELL.items()}
    for k, im in big.items():
        o = shrink(im, K)
        Image.fromarray(o).save(f"{R}/img/ptm_{k}.png", optimize=True)
        print(k, im.shape[1::-1], "→", o.shape[1::-1])
    w = big["wave0"]
    Image.fromarray(w[: int(w.shape[0] * 0.66)]).save(f"{R}/img/ptm_big.png", optimize=True)
