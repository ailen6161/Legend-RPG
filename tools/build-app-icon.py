#!/usr/bin/env python3
"""앱 아이콘 (크롬북 · 휴대폰에 설치할 때) → app/icon-*.png

유저 2026.12.24: 시작 화면의 "Legend RPG" 로고(img/ui_tbox.jpg) + 배경은 로딩 화면 도화지(tools/loading/bg.webp).
로고는 검은 테두리 바깥만 지워서 자름.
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


LOGO = logo()
rounded(icon(512, 0.88)).save("app/icon-512.png", optimize=True)
rounded(icon(192, 0.9)).save("app/icon-192.png", optimize=True)
icon(512, 0.68).convert("RGB").save("app/icon-mask.png", optimize=True)  # 휴대폰이 동그랗게 자르는 것
