#!/usr/bin/env python3
"""새 칭호 알림(js/dex.js dxToast) 그림: 유저 두루마리(assets-src/quest-scroll-src.png)를 원래 도트로 줄여 옆으로 눕히고,
공지 그림(assets-src/notice-ui-src.webp)의 붉은 도장을 떼어 급마다 색만 바꿈. 모두 1칸 = 1도트 (화면에서는 2배).
  img/dx_sc_rod.png  양쪽 막대        img/dx_sc_l.png  종이 왼쪽 + 가운데 (길게)
  img/dx_sc_r.png    종이 오른쪽 끝    img/dx_seal.png  도장 4개 (급 1 붉은색 · 2 파랑 · 3 보라 · 4 금색)"""
import colorsys
import pathlib
import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
TALL = 8  # 두루마리를 세로로 더 늘리는 칸


def grid(im, ox, oy, px, py, w, h):
    """확대된 도트 그림을 칸 가운데 색으로 되돌림"""
    a = np.array(im.convert("RGBA"))
    out = np.zeros((h, w, 4), np.uint8)
    for y in range(h):
        for x in range(w):
            cx, cy = int(ox + (x + 0.5) * px), int(oy + (y + 0.5) * py)
            c = np.median(a[cy - 1 : cy + 2, cx - 1 : cx + 2].reshape(-1, 4), axis=0)
            if c[3] > 127:
                out[y, x] = (*c[:3].astype(int), 255)
    return out


# ---- 두루마리
S = grid(Image.open(ROOT / "assets-src/quest-scroll-src.png"), 2, 2, 8.3, 8.3, 66, 66)
ys, xs = np.where(S[..., 3] > 0)
S = np.rot90(S[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1])  # 60×56, 막대가 왼쪽 · 오른쪽
H0 = S.shape[0]
rng = np.random.default_rng(7)
E = 13  # 위아래 가장자리로 쓰는 줄 수
H = H0 + TALL
mid = H0 // 2


def tall(q):
    """가운데 줄을 이어 세로로 늘림"""
    return np.concatenate([q[:mid], q[mid - TALL : mid][::-1], q[mid:]], 0)


rod = tall(S[:, :12]).copy()
rod[8 : H - 8, 10:] = 0  # 막대 옆에 남은 종이
Image.fromarray(rod).save(ROOT / "img/dx_sc_rod.png")


def strip(top, n):
    """찢어진 가장자리를 n칸 길이로 이어 붙임: 원래 가장자리 조각(뒤집은 것 포함)을 높이가 맞는 곳에서만 이음"""
    q = S[4 : 4 + E, 15:38] if top else S[-4 - E : -4, 15:38][::-1]
    src = [q, q[:, ::-1]]
    lv = [np.argmax(s[..., 3] > 0, axis=0) for s in src]
    out, last = [q[:, :9]], lv[0][8]
    while sum(o.shape[1] for o in out) < n:
        k, x = rng.integers(2), rng.integers(0, 14)
        if lv[k][x] != last:
            continue
        w = min(int(rng.integers(6, 15)), 23 - x)
        out.append(src[k][:, x : x + w])
        last = lv[k][x + w - 1]
    r = np.concatenate(out, 1)[:, :n]
    return r if top else r[::-1]


W = 190
base = np.median(S[E + 6 : mid, 18:34].reshape(-1, 4), axis=0).astype(np.uint8)
paper = np.zeros((H, W, 4), np.uint8)
paper[4 + E : H - 4 - E] = base
paper[4 : 4 + E] = strip(True, W)
paper[H - 4 - E : H - 4] = strip(False, W)
spot = [c for c in S[E + 4 : -E - 4, 16:36].reshape(-1, 4) if abs(c.astype(int) - base).sum() > 12]
for _ in range(34):  # 종이 얼룩
    x, y = rng.integers(4, W - 4), rng.integers(E + 5, H - E - 5)
    paper[y : y + rng.integers(1, 3), x : x + rng.integers(1, 3)] = spot[rng.integers(len(spot))]
paper = np.concatenate([tall(S[:, 11:15]), paper], 1)
paper[:8, :1] = paper[-8:, :1] = 0
Image.fromarray(paper).save(ROOT / "img/dx_sc_l.png")
R = tall(S[:, 34:49]).copy()
R[:8, -1:] = R[-8:, -1:] = 0
Image.fromarray(R).save(ROOT / "img/dx_sc_r.png")
print("두루마리", rod.shape, paper.shape, R.shape)

# ---- 도장
N = Image.open(ROOT / "assets-src/notice-ui-src.webp").crop((158, 575, 254, 700))
G = grid(N, 4.3, 2.5, 5.32, 5.4, 17, 17)
rgb = G[..., :3].astype(int)
yy, xx = np.mgrid[0:17, 0:17]
red = (rgb[..., 0] > 70) & (rgb[..., 0] > rgb[..., 2] * 1.5) & ((yy - 8) ** 2 + (xx - 8) ** 2 < 66)
row = []
for hue, sat, val in [(None, 1, 1), (0.59, 0.8, 0.95), (0.77, 0.62, 0.95), (0.115, 0.95, 1.08)]:
    o = np.zeros((19, 19, 4), np.uint8)
    for y in range(17):
        for x in range(17):
            if red[y, x]:
                r, g, b = rgb[y, x] / 255
                if hue is not None:
                    h, s, v = colorsys.rgb_to_hsv(r, g, b)
                    r, g, b = colorsys.hsv_to_rgb(hue, s * sat, min(1, v * val))
                o[y + 1, x + 1] = (round(r * 255), round(g * 255), round(b * 255), 255)
    f = o[..., 3] > 0
    e = np.zeros_like(f)
    e[1:] |= f[:-1]
    e[:-1] |= f[1:]
    e[:, 1:] |= f[:, :-1]
    e[:, :-1] |= f[:, 1:]
    o[e & ~f] = (46, 24, 24, 255)
    row.append(o)
Image.fromarray(np.concatenate(row, 1)).save(ROOT / "img/dx_seal.png")
