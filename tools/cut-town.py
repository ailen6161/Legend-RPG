#!/usr/bin/env python3
"""광장 새 건물 10채 · 분수 · 소품 자르기 (유저 그림 2026.12.27, 요청 글 = docs/town-ui-brief.md)
  assets-src/town-*-src.webp → img/tw_<이름>.png (1칸 도트, 발끝 = 그림 맨 아래)
  체크무늬가 그대로 그려진 그림 두 장(tower-travel · potion-armor)은 바깥에서부터 바탕을 지움.
실행: python3 tools/cut-town.py [--pv 폴더]"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, *p)
# 그림: [(이름, 왼쪽 위 x, y, 오른쪽 아래 x, y, 게임에서의 너비)]
# prettier-ignore
SH = {
    "shop-inn": [("shop", 0, 0, 780, 1024, 172), ("inn", 780, 0, 1536, 1024, 166)],
    "potion-armor": [("potion", 0, 0, 780, 1024, 164), ("armor", 780, 0, 1536, 1024, 166)],
    "smithy-food": [("smithy", 0, 0, 780, 1024, 170), ("food", 780, 0, 1536, 1024, 166)],
    "arena": [("arena", 0, 0, 1536, 1024, 244)],
    "tent-pet": [("tent", 0, 0, 780, 1024, 176), ("pet", 780, 0, 1536, 1024, 160)],
    "tower-travel": [("tower", 0, 0, 745, 1024, 126), ("travel", 745, 0, 1536, 1024, 152)],
    "props": [
        ("ft0", 120, 0, 520, 350, 138), ("ft1", 570, 0, 965, 350, 138), ("ft2", 1020, 0, 1420, 350, 138),
        ("board", 40, 370, 368, 660, 72), ("stall1", 368, 370, 700, 665, 78), ("stall2", 740, 370, 1090, 665, 80),
        ("cart", 1110, 390, 1500, 665, 82), ("lamp", 20, 670, 128, 970, 28), ("benchs", 128, 800, 402, 970, 60),
        ("bench", 404, 800, 634, 970, 52), ("pot", 634, 780, 790, 970, 32), ("barrel", 795, 750, 985, 970, 42),
        ("crate", 995, 750, 1195, 970, 44), ("flag", 1215, 670, 1345, 970, 30), ("bush", 1365, 790, 1520, 970, 34),
    ],
}


def load(f):
    a = np.asarray(Image.open(A("assets-src", "town-%s-src.webp" % f)).convert("RGBA")).copy()
    if (a[..., 3] < 20).mean() > 0.05:
        return a
    c = a[..., :3].astype(int)
    bg = (c.min(2) > 205) & (c.max(2) - c.min(2) < 14)
    lb, n = ndimage.label(bg)
    edge = np.unique(np.r_[lb[0], lb[-1], lb[:, 0], lb[:, -1]])
    m = np.isin(lb, edge[edge > 0])
    # 간판 고리처럼 갇힌 바탕: 흰 칸과 회색 칸이 섞여 있음
    for i, s in enumerate(ndimage.find_objects(lb), 1):
        q = lb[s] == i
        if q.sum() > 25 and i not in edge:
            v = c[s][q].mean(1)
            if v.std() > 7 and v.max() > 246 and v.min() < 236:
                m[s] |= q
    m = ndimage.binary_dilation(m) & (c.min(2) > 120) | m  # 옅은 테두리 한 줄
    a[..., 3] = np.where(m, 0, 255)
    return a


def cut(a, box, w):
    x0, y0, x1, y1 = box
    c = a[y0:y1, x0:x1].copy()
    m = c[..., 3] > 110
    lb, n = ndimage.label(m, np.ones((3, 3)))
    if n > 1:  # 티끌 지우기
        sz = ndimage.sum(m, lb, range(1, n + 1))
        m &= np.isin(lb, 1 + np.nonzero(sz > max(40, sz.max() * 0.0015))[0])
    ys, xs = np.nonzero(m)
    c[..., 3] = np.where(m, 255, 0)
    c = c[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    h = round(c.shape[0] * w / c.shape[1])
    f = c.astype(np.float32)
    f[..., :3] *= f[..., 3:] / 255
    ch = [np.asarray(Image.fromarray(f[..., i]).resize((w, h), Image.HAMMING)) for i in range(4)]
    al = ch[3]
    rgb = np.dstack(ch[:3]) / np.maximum(al, 1)[..., None] * 255
    # 줄이면서 흐려진 만큼만 또렷하게
    bl = np.dstack([ndimage.gaussian_filter(rgb[..., i], 0.8) for i in range(3)])
    rgb = np.clip(rgb + (rgb - bl) * 0.55, 0, 255)
    on = al > 128
    # 바깥 테두리 한 줄은 검은 갈색으로 이어지게
    e = on & ~ndimage.binary_erosion(on)
    rgb[e] = rgb[e] * 0.35 + np.array([26, 18, 16]) * 0.65
    im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).quantize(88, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    return Image.fromarray(np.dstack([np.asarray(im), np.where(on, 255, 0).astype(np.uint8)]), "RGBA")


def main():
    pv = sys.argv[sys.argv.index("--pv") + 1] if "--pv" in sys.argv else None
    ims = {}
    for f, ls in SH.items():
        a = load(f)
        for k, x0, y0, x1, y1, w in ls:
            ims[k] = cut(a, (x0, y0, x1, y1), w)
    # 분수 세 장면은 돌이 흔들리지 않게 같은 크기 · 바닥 맞춤
    h = max(ims["ft%d" % i].height for i in range(3))
    for i in range(3):
        o = Image.new("RGBA", (138, h))
        o.alpha_composite(ims["ft%d" % i], (0, h - ims["ft%d" % i].height))
        ims["ft%d" % i] = o
    st = Image.new("RGBA", (138 * 3, h))
    f0 = np.asarray(ims["ft0"]).astype(int)
    wet = lambda a: (a[..., 3] > 0) & (a[..., 2] > a[..., 0] + 26)
    for i in range(3):
        a = np.asarray(ims.pop("ft%d" % i)).astype(int)
        m = ndimage.binary_opening(wet(a) | wet(f0), np.ones((2, 2)))
        m[-46:] &= wet(f0)[-46:]
        o = np.where(m[..., None], a, f0)
        st.paste(Image.fromarray(o.astype(np.uint8), "RGBA"), (138 * i, 0))
    ims["ft0"] = st.crop((0, 0, 138, h))
    ims["ft"] = st
    for k, im in ims.items():
        im.save(A("img", "tw_%s.png" % k), optimize=True)
        print(k, im.size, end=" ")
    m = Image.open(A("img", "pc_machine.webp")).convert("RGBA")
    m.resize((46, round(m.height * 46 / m.width)), Image.LANCZOS).save(A("img", "pc_machine_sm.webp"), lossless=True)
    if pv:
        W = Image.new("RGB", (1280, 900), (168, 156, 130))
        x = y = 8
        r = 0
        for k, im in ims.items():
            if x + im.width > 1270:
                x, y, r = 8, y + r + 8, 0
            W.paste(im, (x, y), im)
            x += im.width + 10
            r = max(r, im.height)
        W.save(os.path.join(pv, "town.png"))


if __name__ == "__main__":
    main()
