"""새 골렘(3단계 골렘 유적, golem3) 시트 assets-src/golem-new-src.webp(투명 바탕, 줄마다 칸 수가 다름)를 잘라 img/g3_*.png 로 저장.
칸 범위는 알파 세로·가로 투영으로 잰 값(BOX). 같은 줄은 같은 높이 기준으로 줄여서 몸이 흔들리지 않게 한다.
쓰는 칸: 0줄 가만히 0~6 (7번째는 뒷모습) · 1줄 걷기 0~7 (왼쪽을 봄) · 2줄 포효(내려찍기 준비)·땅 내려찍기 · 3줄 맞음 1칸.
크기: 0줄 0칸 몸 높이를 H px로."""
from PIL import Image
import numpy as np
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
H = 84
ROW0 = (12, 134)
COLS0 = [(14, 144), (159, 280), (297, 421), (436, 551), (571, 694), (717, 828), (851, 971)]
ROW1 = (143, 256)
COLS1 = [(7, 142), (164, 272), (309, 421), (451, 564), (593, 702), (716, 838), (853, 967), (993, 1117)]
OTHER = {"g3_wind": (787, 270, 960, 440), "g3_slam": (880, 270, 1116, 440), "g3_hit": (155, 459, 280, 580)}
# 포효·내려찍기 칸은 붙어 있어서 덩어리로 나눔: 포효 = 가장 큰 덩어리만, 내려찍기 = 포효 주먹 덩어리(왼쪽 위)를 뺀 나머지
KEEP = {"g3_wind": "big", "g3_slam": "nofist"}


def save(im, box, scale, name):
    c = im.crop(box)
    if name in KEEP:
        from scipy import ndimage
        a = np.asarray(c).copy()
        lab, n = ndimage.label(a[..., 3] > 40)
        sz = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
        big = 1 + int(np.argmax(sz))
        if KEEP[name] == "big":
            keep = lab == big
        else:
            # 원본 x 960 왼쪽에서 y 330 위에 있는 덩어리 = 포효 주먹 → 뺌
            keep = lab > 0
            for i in range(1, n + 1):
                ys, xs = np.where(lab == i)
                if (xs.max() + box[0] < 975 and ys.min() + box[1] < 300) or len(xs) < 60:
                    keep &= lab != i
        a[..., 3] = np.where(keep, a[..., 3], 0)
        c = Image.fromarray(a, "RGBA")
    bb = c.getchannel("A").point(lambda v: 255 if v > 100 else 0).getbbox()
    c = c.crop(bb)
    s = c.resize((max(4, round(c.size[0] * scale)), max(4, round(c.size[1] * scale))), Image.BOX)
    a = np.asarray(s).copy()
    a[..., 3] = np.where(a[..., 3] >= 120, 255, 0)
    Image.fromarray(a, "RGBA").save(os.path.join(ROOT, "img", name + ".png"))
    return s.size


def main():
    im = Image.open(os.path.join(ROOT, "assets-src", "golem-new-src.webp")).convert("RGBA")
    al = np.asarray(im)[..., 3] > 100
    ys = np.where(al[ROW0[0]:ROW0[1], COLS0[0][0]:COLS0[0][1]].any(1))[0]
    scale = H / (ys[-1] - ys[0] + 1)
    for i, (x0, x1) in enumerate(COLS0):
        print(save(im, (x0, ROW0[0], x1, ROW0[1]), scale, "g3_0_%d" % i))
    for i, (x0, x1) in enumerate(COLS1):
        print(save(im, (x0, ROW1[0], x1, ROW1[1]), scale, "g3_1_%d" % i))
    for k, b in OTHER.items():
        print(k, save(im, b, scale, k))


main()
