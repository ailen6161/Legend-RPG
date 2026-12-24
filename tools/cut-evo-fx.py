#!/usr/bin/env python3
"""직업 진화 스킬 그림 (유저 그림 2026.12.24 assets-src/evo-<직업>-fx-src.webp, 바탕 투명)
→ img/ev_<직업>_<이름>.webp. 표 = 이름: (x, y, 폭, 높이, 저장할 폭). 저장 폭 = 게임에서 그리는 폭의 약 1.4배.
군주(grd)는 스킬 그림이 아직 없음 → 오면 여기에 한 벌 추가. 미리보기: EV_PREV=파일.png python3 tools/cut-evo-fx.py"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IC = 104
B = {
    "war": {
        "ic_q": (159, 10, 215, 214, IC), "ic_e": (671, 10, 215, 214, IC), "ic_r": (1182, 10, 215, 214, IC),
        "ring": (71, 261, 386, 221, 300), "wave": (598, 266, 367, 198, 120), "wave2": (1161, 283, 279, 173, 100),
        "aura": (93, 497, 343, 255, 130), "sword": (710, 487, 141, 268, 100), "stuck": (1140, 490, 302, 263, 190),
        "crack": (77, 774, 377, 229, 320), "spin": (601, 763, 354, 244, 260), "spark": (1117, 771, 349, 239, 200),
    },
    "arc": {
        "ic_q": (174, 8, 269, 258, IC), "ic_e": (634, 8, 269, 258, IC), "ic_r": (1096, 8, 267, 257, IC),
        "seek": (139, 298, 334, 160, 76), "sun": (564, 292, 430, 176, 160), "burst": (1075, 276, 318, 217, 250),
        "mark": (175, 483, 257, 228, 84), "fall": (690, 487, 146, 225, 62), "stick": (1125, 507, 231, 203, 90),
        "circle": (90, 715, 423, 287, 300), "wind": (580, 715, 382, 279, 130), "feather": (1032, 725, 408, 262, 150),
    },
    "mag": {
        "ic_q": (150, 5, 257, 245, IC), "ic_e": (653, 5, 254, 247, IC), "ic_r": (1155, 5, 254, 246, IC),
        "bird": (128, 259, 280, 206, 180), "bird2": (610, 301, 291, 158, 187), "fire": (1066, 305, 428, 134, 190),
        "boom": (94, 484, 353, 268, 290), "ring": (575, 512, 392, 224, 392), "pillar": (1147, 493, 255, 252, 120),
        "shard": (90, 743, 338, 264, 220), "meteor": (603, 729, 357, 283, 260), "impact": (1057, 756, 442, 262, 442),
    },
    "hea": {
        "ic_q": (174, 7, 242, 235, IC), "ic_e": (653, 8, 237, 234, IC), "ic_r": (1123, 7, 241, 235, IC),
        "circle": (149, 270, 294, 176, 294), "halo": (622, 285, 292, 153, 110), "star": (1143, 271, 202, 172, 56),
        "spear": (199, 461, 199, 223, 100), "hit": (662, 477, 219, 205, 170), "wings": (1053, 473, 390, 209, 170),
        "pillar": (157, 697, 281, 315, 150), "angel": (671, 718, 203, 293, 110), "feather": (1085, 715, 331, 290, 140),
    },
    "ass": {
        "ic_q": (145, 4, 255, 250, IC), "ic_e": (651, 3, 256, 250, IC), "ic_r": (1143, 4, 262, 249, IC),
        "knife": (109, 300, 366, 144, 84), "cut": (600, 291, 354, 172, 170), "cross": (1108, 285, 333, 183, 200),
        "run": (98, 517, 307, 199, 100), "slash": (603, 519, 352, 195, 116), "mark": (1121, 508, 307, 219, 100),
        "veil": (45, 747, 442, 260, 400), "burst": (576, 745, 406, 263, 270), "smoke": (1069, 754, 393, 257, 200),
    },
    "nec": {
        "ic_q": (151, 1, 263, 261, IC), "ic_e": (637, 1, 263, 260, IC), "ic_r": (1123, 1, 263, 260, IC),
        "seal": (114, 285, 335, 200, 200), "bow": (636, 296, 254, 188, 84), "shield": (1132, 284, 205, 201, 70),
        "blood": (140, 509, 279, 230, 160), "bone": (605, 514, 321, 229, 210), "drake": (1106, 515, 343, 227, 270),
        "drake2": (57, 765, 407, 239, 320), "flame": (549, 790, 457, 200, 230), "sea": (1077, 766, 387, 238, 200),
    },
}
prev = []
for job, t in B.items():
    im = Image.open(f"{ROOT}/assets-src/evo-{job}-fx-src.webp").convert("RGBA")
    a = np.array(im)
    lab, n = nd.label(a[..., 3] > 8)
    # 덩어리마다 가장 많이 겹치는 상자 하나의 것 → 옆 그림 조각이 안 섞이게
    best = np.zeros(n + 1, int)
    top = np.zeros(n + 1)
    for i, (x, y, w, h, _) in enumerate(t.values()):
        c = np.bincount(lab[y : y + h, x : x + w].ravel(), minlength=n + 1)
        best[c > top] = i
        top = np.maximum(top, c)
    for i, (k, (x, y, w, h, out)) in enumerate(t.items()):
        p = 6
        x0, y0, x1, y1 = max(0, x - p), max(0, y - p), min(a.shape[1], x + w + p), min(a.shape[0], y + h + p)
        c = a[y0:y1, x0:x1].copy()
        l = lab[y0:y1, x0:x1]
        c[(l > 0) & (best[l] != i)] = 0
        ys, xs = np.where(c[..., 3] > 12)
        c = Image.fromarray(c[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1])
        o = c.convert("RGBa").resize((out, max(1, round(c.height * out / c.width))), Image.LANCZOS if out < c.width else Image.BICUBIC).convert("RGBA")
        o.save(f"{ROOT}/img/ev_{job}_{k}.webp", quality=88, method=4)
        prev.append((f"{job}_{k}", o))
if os.environ.get("EV_PREV"):
    W, x, y, rh = 1900, 0, 0, 0
    P = Image.new("RGBA", (W, 2600), (70, 90, 78, 255))
    for k, o in prev:
        if x + o.width > W:
            x, y, rh = 0, y + rh + 6, 0
        P.alpha_composite(o, (x, y))
        x += o.width + 8
        rh = max(rh, o.height)
    P.crop((0, 0, W, y + rh)).convert("RGB").save(os.environ["EV_PREV"])
print(len(prev), "장")
