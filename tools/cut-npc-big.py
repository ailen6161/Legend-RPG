"""옛 32칸 사람 그림(여행 안내인 tn · 야영지 퀘스트 노인 brak · ethan · gorman)을 주인공 키에 맞춰 키움
(유저 2026.12.27 "여행 안내인이 너무 작음"). 새 그림이 아니라 있는 그림을 윤곽선을 살려 4배로 늘린 뒤(scale2x 두 번) 1.42배 크기로 줄임.
지팡이와 몸 사이에 남아 있던 흰 바탕도 지움. 결과: img/<이름>_<방향>_b.png (46×46, 발끝이 맨 아래 줄)
유저가 새 그림을 그려 주면 그 그림으로 바꿀 것. 실행: python3 tools/cut-npc-big.py"""
import os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = 46  # 32 → 46


def x2(a):
    p = np.pad(a, ((1, 1), (1, 1), (0, 0)), "edge")
    u, d, l, r, c = p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:], a
    eq = lambda m, n: (m == n).all(-1)
    ok = ~eq(u, d) & ~eq(l, r)
    o = np.repeat(np.repeat(a, 2, 0), 2, 1)
    for yy, xx, m, n in ((0, 0, u, l), (0, 1, u, r), (1, 0, d, l), (1, 1, d, r)):
        k = ok & eq(m, n)
        o[yy::2, xx::2][k] = (l if xx == 0 else r)[k]
    return o


for n in ("tn", "brak", "ethan", "gorman"):
    for d in ("front", "back", "left", "right"):
        q = "%s/img/%s_%s.png" % (ROOT, n, d)
        if not os.path.exists(q):
            continue
        a = np.array(Image.open(q).convert("RGBA")).astype(int)
        a[a[..., 3] < 128] = 0
        a[a[..., 3] > 0, 3] = 255
        # 흰 바탕 조각: 아주 밝고 색이 없는 칸 덩어리(수염은 회색이라 안 걸림)
        w = (a[..., :3].min(-1) > 148) & (np.ptp(a[..., :3], -1) < 30) & (a[..., 3] > 0)
        l, c = ndimage.label(w)
        for i in range(1, c + 1):
            if a[l == i][:, :3].min(-1).max() > 200 and (l == i).sum() < 24:
                a[l == i] = 0
        b = x2(x2(a)).astype("float32")
        pre = np.dstack([b[..., :3] * b[..., 3:] / 255, b[..., 3]]).astype("u1")
        s = np.array(Image.fromarray(pre, "RGBA").resize((S, S), Image.BOX)).astype("float32")
        al = s[..., 3]
        rgb = np.where(al[..., None] > 0, s[..., :3] * 255 / np.maximum(al[..., None], 1), 0)
        M = al > 120
        # 바깥은 가까운 색으로 채워 두고 또렷하게
        ix = ndimage.distance_transform_edt(~M, return_distances=False, return_indices=True)
        im = Image.fromarray(np.clip(rgb[ix[0], ix[1]], 0, 255).astype("u1")).filter(ImageFilter.UnsharpMask(1.0, 70, 2))
        o = np.dstack([np.array(im), np.where(M, 255, 0).astype("u1")])
        o[~M] = 0
        ys = np.where(M.any(1))[0]
        o = np.roll(o, S - 1 - ys[-1], 0)
        if n == "tn":  # 여행 안내인은 바깥 테두리가 없어 바닥에 묻힘 → 다른 사람 그림처럼 한 줄 진하게
            M = o[..., 3] > 0
            e = M & ~ndimage.binary_erosion(M, border_value=0)
            o[e, :3] = (o[e, :3] * 0.45).astype("u1")
        Image.fromarray(o, "RGBA").save("%s/img/%s_%s_b.png" % (ROOT, n, d), optimize=True)
