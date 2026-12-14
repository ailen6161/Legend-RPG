"""파랑·빨강 슬라임 시트(assets-src/color-slimes-src.webp, 왼쪽 빨강 · 오른쪽 파랑, 8줄 × 7칸)를 잘라
img/slb_<줄>_<칸>.png, img/slr_<줄>_<칸>.png 로 저장. 바탕(회색 체크무늬)은 가장자리부터 채우기로 투명하게.
게임에서 쓰는 줄: 0 = 가만히/이동(통통), 2 = 공격(앞으로 덮침), 4 = 맞음.
크기: 파랑 너비 SIZE['b'], 빨강 SIZE['r'] (원본 약 100px → 작게)."""
from PIL import Image
from collections import deque
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets-src", "color-slimes-src.webp")
ROWS = [(22, 128), (160, 265), (288, 385), (404, 517), (532, 646), (652, 760), (774, 887), (898, 1002)]
USE = [0, 2, 4]
SIZE = {"b": 40, "r": 46}


def is_bg(p):
    r, g, b = p[:3]
    return max(r, g, b) - min(r, g, b) <= 22 and 18 <= max(r, g, b) <= 96


def sat(p):
    r, g, b = p[:3]
    return max(r, g, b) - min(r, g, b) > 40


def frames(im, x0, x1, y0, y1):
    """한 줄에서 칸 나누기: 세로로 색이 있는 열이 이어진 덩어리 (작은 물방울은 가까운 덩어리에 붙임)"""
    px = im.load()
    cols = [sum(1 for y in range(y0, y1) if sat(px[x, y])) for x in range(x0, x1)]
    runs, s = [], None
    for i, v in enumerate(cols + [0]):
        if v > 0 and s is None:
            s = i
        if v == 0 and s is not None:
            runs.append([s + x0, i + x0])
            s = None
    # 틈이 좁으면 합치기, 아주 좁은 덩어리(물방울)는 옆에 붙이기
    out = []
    for r in runs:
        if out and r[0] - out[-1][1] < 6:
            out[-1][1] = r[1]
        else:
            out.append(r)
    big = [r for r in out if r[1] - r[0] >= 40]
    for r in out:
        if r[1] - r[0] < 40:
            near = min(big, key=lambda b: min(abs(b[0] - r[1]), abs(r[0] - b[1])))
            near[0] = min(near[0], r[0])
            near[1] = max(near[1], r[1])
    return big


def cut(im, box):
    c = im.crop(box).convert("RGBA")
    w, h = c.size
    px = c.load()
    seen = [[False] * h for _ in range(w)]
    q = deque()
    for x in range(w):
        q.extend([(x, 0), (x, h - 1)])
    for y in range(h):
        q.extend([(0, y), (w - 1, y)])
    while q:
        x, y = q.popleft()
        if x < 0 or y < 0 or x >= w or y >= h or seen[x][y]:
            continue
        seen[x][y] = True
        if not is_bg(px[x, y]):
            continue
        px[x, y] = (0, 0, 0, 0)
        q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    # 남은 회색 바탕 섬(체크무늬 조각) 지우기: 색 있는 픽셀과 안 닿는 회색
    for y in range(h):
        for x in range(w):
            p = px[x, y]
            if p[3] and is_bg(p):
                nb = [px[i, j] for i, j in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)) if 0 <= i < w and 0 <= j < h]
                if sum(1 for n in nb if n[3] == 0) >= 2:
                    px[x, y] = (0, 0, 0, 0)
    bb = c.getbbox()
    return c.crop(bb) if bb else c


def shrink(c, W):
    w, h = c.size
    H = max(1, round(h * W / w))
    s = c.resize((W, H), Image.BOX)
    px = s.load()
    for y in range(H):
        for x in range(W):
            r, g, b, a = px[x, y]
            px[x, y] = (r, g, b, 255) if a >= 110 else (0, 0, 0, 0)
    return s


def main():
    im = Image.open(SRC).convert("RGB")
    W = im.size[0]
    scale = None
    for col, (x0, x1) in (("r", (0, W // 2)), ("b", (W // 2, W))):
        for ri in USE:
            y0, y1 = ROWS[ri]
            fr = frames(im, x0, x1, y0, y1)
            for i, (a, b) in enumerate(fr):
                c = cut(im, (max(x0, a - 3), y0, min(x1, b + 3), y1))
                # 같은 줄은 같은 배율 (0줄 첫 칸 너비 기준)
                if ri == 0 and i == 0:
                    scale = SIZE[col] / c.size[0]
                ww = max(4, round(c.size[0] * scale))
                s = shrink(c, ww)
                s.save(os.path.join(ROOT, "img", "sl%s_%d_%d.png" % (col, ri, i)))
            print(col, ri, len(fr), "frames")


main()
