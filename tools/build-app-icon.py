#!/usr/bin/env python3
"""앱 아이콘 (크롬북 · 휴대폰에 설치할 때) → app/icon-*.png

유저 2026.12.24: 시작 화면의 "Legend RPG" 로고(img/ui_tbox.jpg) + 배경은 로딩 화면 도화지(tools/loading/bg.webp).
로고는 검은 테두리 바깥만 지워서 자름. 로고 뒤 주황 띠는 빨강으로(유저 "빨간색으로", 아이콘만 · 시작 화면은 그대로).
"""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

LUM = [0.3, 0.59, 0.11]


def logo():
    a = np.asarray(Image.open("img/ui_tbox.jpg").convert("RGB").crop((490, 130, 1190, 580))).astype(int)
    wall = a @ LUM < 40
    wall[130:132, 84:192] = True  # 반짝임이 테두리를 끊은 곳
    lab, _ = nd.label(~wall)
    edge = np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])
    m = nd.binary_opening(~np.isin(lab, edge[edge > 0]), np.ones((3, 3)))
    lab, n = nd.label(m)
    m = lab == 1 + np.argmax(nd.sum(m, lab, range(1, n + 1)))
    sky = m & (a[..., 2] > a[..., 0] + 25) & (a @ LUM < 120)  # 글자 사이로 비친 하늘
    sky[:285] = False
    sky[375:, 322:374] = False  # 칼끝
    sky = nd.binary_dilation(nd.binary_opening(sky, np.ones((3, 3))), iterations=2)
    im = Image.fromarray(np.dstack([a, (m & ~sky) * 255]).astype("uint8"))
    return im.crop(im.getbbox())


def red(im):
    """글자(RPG) · 칼의 금색은 두고 뒤쪽 띠만 빨강으로: 주황 덩어리 가운데 띠 자리 다섯 개"""
    a = np.asarray(im).astype(float)
    r, g, b, lum = a[..., 0], a[..., 1], a[..., 2], a[..., :3] @ LUM
    lab, _ = nd.label((a[..., 3] > 0) & (r > g + 18) & (g > b + 8) & (lum > 28))
    m = np.zeros(lab.shape, bool)
    for y, x in ((290, 60), (290, 600), (200, 160), (227, 76), (226, 590)):
        near = lab[y - 9 : y + 10, x - 9 : x + 10]
        k = np.bincount(near[near > 0])
        if len(k):
            m |= lab == k.argmax()
    m = nd.binary_dilation(m, iterations=3) & (r > b + 4)
    ramp = ((0, 34, 4, 8), (50, 92, 10, 18), (100, 176, 24, 32), (150, 222, 52, 48), (220, 255, 140, 110))
    for i in range(3):
        a[..., i] = np.where(m, np.interp(lum, [c[0] for c in ramp], [c[i + 1] for c in ramp]), a[..., i])
    return Image.fromarray(a.astype("uint8"))


def paper(n):
    """양쪽 끝(찢긴 테두리)을 살려 정사각형으로: 왼쪽 절반과 오른쪽 절반을 가운데에서 부드럽게 이음"""
    b = np.asarray(Image.open("tools/loading/bg.webp").convert("RGB")).astype(float)
    h = b.shape[0]
    t = np.clip((np.arange(h) - h * 0.3) / (h * 0.4), 0, 1)[None, :, None]
    s = b[:, :h] * (1 - t) + b[:, -h:] * t
    return Image.fromarray(s.astype("uint8")).resize((n, n), Image.LANCZOS).convert("RGBA")


def icon(n, wide):
    c = paper(n)
    g = LOGO.resize((round(n * wide), round(n * wide * LOGO.height / LOGO.width)), Image.LANCZOS)
    c.alpha_composite(g, ((n - g.width) // 2, (n - g.height) // 2))
    return c


def rounded(c):
    n = c.width
    m = Image.new("L", (n * 4, n * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, n * 4 - 1, n * 4 - 1), n * 0.7, fill=255)
    c.putalpha(m.resize((n, n), Image.LANCZOS))
    return c


WI, WM = 1.12, 0.92  # 로고 폭 ÷ 아이콘 폭
LOGO = red(logo())
rounded(icon(512, WI)).save("app/icon-512.png", optimize=True)
rounded(icon(192, WI)).save("app/icon-192.png", optimize=True)
icon(512, WM).convert("RGB").save("app/icon-mask.png", optimize=True)  # 휴대폰이 동그랗게 자르는 것
