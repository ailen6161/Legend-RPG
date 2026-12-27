#!/usr/bin/env python3
"""무기 합성(js/fuse.js) 그림. 새로 그리지 않고 있는 그림을 색만 바꾸거나 잘라 씀.
  python3 -B tools/build-fuse.py [견본.png]
- img/wp_hx_<보스>_<무기>.png : 신화 무기 30개를 어두운 쇠 + 보스별 빛깔로 색만 바꾼 히든 무기
- img/ic_sm_prot.png          : 강화 축복 주문서의 리본 · 테두리를 푸르게 (터짐 방지권)
- img/fu_ok.webp · fu_no.webp : 강화 성공 · 실패 글자에서 "성공" · "실패"만 잘라 냄
유저가 히든 무기 그림을 새로 주면(docs/hidden-weapon-brief.md) wp_hx_* 를 그것으로 바꾸면 됨."""
import colorsys
import os
import sys

import numpy as np
from PIL import Image

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
KIND = ("sword", "dagger", "bow", "staff", "scythe")
# 보스 앞글자: (네크로 낫의 몬스터, 어두운 곳 → 밝은 곳 색, 보석 · 불빛 색)
RAMP = {
    "dr": ("ldr", ["#0b0d1c", "#1a2350", "#2a52a8", "#3fa4ea", "#c8f6ff"], "#7df0ff"),
    "fz": ("migiant", ["#16070d", "#451222", "#8c1f38", "#dc4a5a", "#ffd9d2"], "#ff7a6a"),
    "ab": ("okraken", ["#06130f", "#0f3a31", "#18735a", "#3cc48a", "#dcffd8"], "#b6ff7a"),
    "gd": ("sdr", ["#0e0a16", "#2a2040", "#54407c", "#caa24a", "#fff0b8"], "#ffd45a"),
    "yt": ("ftree", ["#120818", "#3a1450", "#7a2a94", "#d65cc8", "#ffe0fa"], "#ff9af0"),
    "kb": ("wbook", ["#0c0c10", "#26262e", "#4c505c", "#a4aebc", "#ffffff"], "#8ff0e0"),
}


def rgb(h):
    return np.array([int(h[i : i + 2], 16) for i in (1, 3, 5)], float)


def recolor(im, ramp, gem):
    a = np.array(im.convert("RGBA")).astype(float)
    m = a[..., 3] > 40
    L = a[..., :3] @ [0.3, 0.59, 0.11]
    lo, hi = np.percentile(L[m], 3), np.percentile(L[m], 98)
    t = np.clip((L - lo) / max(1, hi - lo), 0, 1)
    # 도트답게 색 수를 줄임 (9단계)
    t = np.round(t * 8) / 8
    R = np.array([rgb(c) for c in ramp])
    k = t * (len(ramp) - 1)
    i = np.clip(k.astype(int), 0, len(ramp) - 2)
    f = (k - i)[..., None]
    out = R[i] * (1 - f) + R[i + 1] * f
    # 원래 그림에서 가장 튀는 빛깔(보석 · 불씨)은 보석 색으로 남김
    s = np.zeros(L.shape)
    hue = np.zeros(L.shape)
    for y, x in zip(*np.nonzero(m)):
        h, ss, v = colorsys.rgb_to_hsv(*(a[y, x, :3] / 255))
        s[y, x], hue[y, x] = ss * v, h
    med = np.median(hue[m & (s > 0.2)]) if (m & (s > 0.2)).any() else 0
    d = np.abs(hue - med)
    d = np.minimum(d, 1 - d)
    g = m & (s > 0.5) & (d > 0.09)
    if 0 < g.sum() < m.sum() * 0.25:
        out[g] = rgb(gem) * (0.55 + 0.45 * t[g][:, None])
    a[..., :3] = np.where(m[..., None], out, a[..., :3])
    return Image.fromarray(np.clip(a, 0, 255).astype("uint8"), "RGBA")


def crumbs(a):
    """글자 둘레에 떨어진 부스러기 · 가는 흰 선을 지움: 가는 선을 끊은 뒤 작은 덩어리를 뺌"""
    from scipy import ndimage as nd

    on = a[..., 3] > 30
    core = nd.binary_opening(on, np.ones((5, 5)))
    lab, n = nd.label(core)
    big = np.isin(lab, [i for i in range(1, n + 1) if (lab == i).sum() > 700])
    a[~nd.binary_dilation(big, np.ones((5, 5)))] = 0
    return a


def main():
    sheet = Image.new("RGB", (5 * 200, 6 * 135), (92, 80, 70))
    for r, (p, (mob, ramp, gem)) in enumerate(RAMP.items()):
        for c, w in enumerate(KIND):
            src = "img/wp_nc_%s.png" % mob if w == "scythe" else "img/wp_%s_%s.png" % (p, w)
            im = recolor(Image.open(src), ramp, gem)
            im.save("img/wp_hx_%s_%s.png" % (p, w), optimize=True)
            b = im.resize((im.width * 4, im.height * 4), 0)
            sheet.paste(b, (c * 200 + 8, r * 135 + 8), b)
    # 터짐 방지권
    a = np.array(Image.open("img/ic_sm_scr10.png").convert("RGBA")).astype(float)
    for y, x in zip(*np.nonzero(a[..., 3] > 8)):
        h, s, v = colorsys.rgb_to_hsv(*(a[y, x, :3] / 255))
        if (h < 0.035 or h > 0.93) and s > 0.5 and v > 0.2:  # 붉은 리본 → 푸른 리본
            h = 0.58
        elif 0.07 < h < 0.17 and s > 0.62 and v > 0.62:  # 금빛 → 하늘빛
            h, s = 0.52, s * 0.75
        else:
            continue
        a[y, x, :3] = np.array(colorsys.hsv_to_rgb(h, s, v)) * 255
    im = Image.fromarray(a.astype("uint8"), "RGBA")
    im.save("img/ic_sm_prot.png", optimize=True)
    # 성공 · 실패 글자
    for s, d, x0 in (("sm_ok", "fu_ok", 272), ("sm_fail", "fu_no", 262)):
        t = Image.open("img/%s.webp" % s).convert("RGBA")
        t = t.crop((x0, 0, t.width, t.height))
        t = Image.fromarray(crumbs(np.array(t)), "RGBA")
        t = t.crop(t.getchannel("A").point(lambda v: 255 if v > 30 else 0).getbbox())
        t.save("img/%s.webp" % d, "WEBP", quality=90, method=6)
        print(d, t.size)
    if len(sys.argv) > 1:
        S = Image.new("RGB", (1300, 810), (92, 80, 70))
        S.paste(sheet, (0, 0))
        S.paste(im.resize((192, 192), 0), (1050, 20), im.resize((192, 192), 0))
        for i, d in enumerate(("fu_ok", "fu_no")):
            t = Image.open("img/%s.webp" % d).convert("RGBA").resize((240, 140))
            S.paste(t, (1030, 260 + i * 180), t)
        S.save(sys.argv[1])


main()
