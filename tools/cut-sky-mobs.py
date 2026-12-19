"""천공의 섬 몬스터 3종 시트(assets-src/sky-m-{harpy,treant,cloud}-src.webp, 투명 바탕)를 잘라 img/lv_<몬스터>_<이름>.png 로 저장.
용암 몬스터와 같은 이름 규칙이라 lava-mobs.js의 그리기·특기 코드를 그대로 씀(i0~3 대기 · m0~3 이동 · hurt · 특기 그림, 오른쪽을 봄).
상자 표 F: (x0, y0, x1, y1, 옵션, 배율). 옵션 'f' = 좌우 반전(왼쪽을 보는 그림), 'a' = 상자 안 덩어리 모두(이펙트), 없으면 시트 전체에서 이어진 가장 큰 덩어리만.
배율 = 몸 그림 배율(첫 대기 그림 높이를 H로)에 더 곱함(이펙트 크기 맞춤).
몬스터: sh 수정 하피 · st 수정 트렌트 · sc 구름 정령 · sv 바람 정령 · sy 아기 수정 용 · sn 천사 석상.
아기 수정 용 시트는 바탕이 흐린 반투명 구름이라 tools/clean-sky-sheet.py가 지운 assets-src/sky-m-wyrm-clean.png를 씀(SRC)."""
from PIL import Image
import numpy as np
from scipy import ndimage
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M = {
    "sh": ("harpy", 74, {
        "i0": (24, 21, 136, 178), "i1": (158, 16, 279, 178), "i2": (292, 19, 418, 177), "i3": (436, 23, 562, 178),
        "m0": (300, 191, 422, 309, "f"), "m1": (434, 199, 567, 313, "f"), "m2": (856, 186, 982, 308, "f"), "m3": (996, 186, 1120, 320, "f"),
        "cast": (22, 323, 172, 462, "f"), "swing": (187, 327, 336, 461, "f"), "dash": (597, 337, 844, 480, "fa"),
        "air": (727, 172, 862, 321, "f"), "land": (869, 327, 1088, 479, "a"),
        "hurt": (12, 616, 149, 729, "f"), "proj": (147, 481, 252, 604, "", 0.75), "erupt": (713, 471, 876, 616, "a", 1.5)}),
    "st": ("treant", 86, {
        "i0": (5, 3, 149, 173), "i1": (156, 3, 300, 176), "i2": (306, 2, 447, 176), "i3": (455, 4, 594, 174),
        "m0": (605, 8, 748, 177), "m1": (753, 9, 918, 178), "m2": (605, 8, 748, 177), "m3": (753, 9, 918, 178),
        "swing": (5, 182, 187, 342, "fa"), "cast": (834, 199, 971, 343), "wind": (391, 190, 597, 341, "fa"),
        "land": (195, 190, 387, 339, "fa"), "hurt": (759, 370, 910, 509),
        "spike": (228, 352, 405, 519, "a", 1.25), "burst": (566, 505, 789, 656, "a", 1.2), "proj": (949, 523, 1113, 640, "a", 0.8)}),
    "sc": ("cloud", 60, {
        "i0": (18, 12, 144, 144), "i1": (160, 10, 291, 135), "i2": (312, 13, 446, 142), "i3": (452, 14, 571, 133),
        "m0": (466, 158, 600, 264, "f"), "m1": (601, 159, 751, 262, "f"), "m2": (746, 166, 869, 262, "f"), "m3": (867, 161, 982, 267, "f"),
        "cast": (6, 283, 143, 402), "blow": (830, 311, 922, 398), "spin": (141, 276, 272, 412, "a"),
        "hurt": (19, 426, 138, 538), "proj": (1056, 314, 1119, 382, "a", 1.1), "gust": (487, 559, 686, 652, "a", 1.0),
        "torn": (989, 557, 1122, 732, "a", 1.1), "ring": (1, 553, 158, 658, "a", 1.0)}),
    "sv": ("wind", 72, {
        "i0": (17, 11, 134, 158), "i1": (163, 9, 271, 158), "i2": (302, 10, 402, 155), "i3": (427, 10, 524, 156),
        "m0": (564, 12, 661, 158), "m1": (700, 14, 808, 155), "m2": (836, 14, 963, 158), "m3": (982, 14, 1111, 157),
        "cast": (153, 163, 302, 299), "blow": (454, 168, 574, 296), "spin": (307, 304, 516, 442, "a"),
        "hurt": (890, 316, 987, 444), "proj": (242, 667, 308, 726, "a", 1.7), "torn": (161, 453, 320, 654, "a", 0.62),
        "ring": (772, 455, 900, 654, "a", 0.8), "pill": (975, 455, 1116, 654, "a", 0.8)}),
    "sy": ("wyrm", 70, {
        "i0": (18, 40, 182, 189, "f"), "i1": (182, 40, 317, 189, "f"), "i2": (18, 40, 182, 189, "f"), "i3": (182, 40, 317, 189, "f"),
        "m0": (1114, 56, 1299, 211, "f"), "m1": (1297, 49, 1473, 213, "f"), "m2": (51, 217, 202, 355, "f"), "m3": (972, 217, 1149, 365, "f"),
        "cast": (219, 211, 384, 371, "f"), "bite": (822, 385, 1068, 555, "fa"), "dash": (582, 395, 801, 569, "fa"),
        "shot": (1272, 391, 1489, 537, "f"), "hurt": (959, 589, 1136, 713, "f"),
        "proj": (1275, 430, 1340, 505, "fa", 1.6), "spike": (170, 741, 300, 912, "a", 0.8), "burst": (323, 730, 556, 921, "a", 0.75),
        "ring": (938, 761, 1104, 893, "a", 0.8), "fount": (1348, 748, 1483, 883, "a", 0.8)}),
    "sn": ("angel", 80, {
        "i0": (15, 15, 132, 134), "i1": (155, 15, 269, 135), "i2": (18, 155, 128, 267), "i3": (156, 152, 269, 267),
        "m0": (575, 16, 685, 133), "m1": (712, 12, 826, 135), "m2": (850, 9, 976, 134), "m3": (989, 11, 1105, 134),
        "cast": (16, 419, 137, 513, "", 1.22), "wing": (290, 7, 419, 135), "swing": (430, 143, 562, 263, "a"),
        "spin": (994, 149, 1120, 280, "a"), "dash": (160, 420, 270, 508, "f", 1.22), "holy": (989, 280, 1112, 410, "a"),
        "hurt": (145, 590, 262, 685, "", 1.15), "proj": (283, 418, 336, 470, "a", 1.4), "ring": (563, 428, 703, 511, "a", 1.0),
        "burst": (984, 432, 1119, 513, "a", 0.9), "seal": (432, 528, 550, 590, "a", 1.0)}),
}
TH = {"angel": 130}  # 천사 석상 시트는 둘레가 흐릿한 반투명이라 높게 잘라야 칸끼리 안 붙음
SRC = {"wyrm": "sky-m-wyrm-clean.png"}
LAB = None
TH0 = 40


def cut(im, al, box):
    x0, y0, x1, y1 = box[:4]
    opt = box[4] if len(box) > 4 else ""
    a = np.asarray(im.crop((x0, y0, x1, y1)))
    m = al[y0:y1, x0:x1] > TH0
    if "a" not in opt:
        lb = LAB[y0:y1, x0:x1]
        ids, cnt = np.unique(lb[m], return_counts=True)
        m &= lb == ids[cnt.argmax()]
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=2))
    if n > 1:
        sz = ndimage.sum(m, lab, range(1, n + 1))
        big = sz.max()
        for i in range(1, n + 1):
            ys, xs = np.where(lab == i)
            edge = xs.min() == 0 or xs.max() == m.shape[1] - 1 or ys.min() == 0 or ys.max() == m.shape[0] - 1
            if (edge and sz[i - 1] < big * 0.2) or sz[i - 1] < 10:
                m &= lab != i
    q = a.copy()
    q[..., 3] = np.where(m, a[..., 3], 0)
    out = Image.fromarray(q, "RGBA")
    out = out.crop(out.getchannel("A").getbbox())
    if "f" in opt:
        out = out.transpose(Image.FLIP_LEFT_RIGHT)
    return out


def main():
    global LAB, TH0
    import sys
    only = sys.argv[1:]
    for k, (sh, H, F) in M.items():
        if only and k not in only:
            continue
        im = Image.open(os.path.join(ROOT, "assets-src", SRC.get(sh, "sky-m-%s-src.webp" % sh))).convert("RGBA")
        al = np.asarray(im)[..., 3]
        TH0 = TH.get(sh, 40)
        LAB = ndimage.label(ndimage.binary_dilation(al > TH0, iterations=3))[0]
        sc = H / cut(im, al, F["i0"]).size[1]
        for name, box in F.items():
            c = cut(im, al, box)
            s2 = sc * (box[5] if len(box) > 5 else 1)
            w, h = max(2, round(c.size[0] * s2)), max(2, round(c.size[1] * s2))
            s = c.resize((w, h), Image.BOX)
            q = np.asarray(s).copy()
            q[..., 3] = np.where(q[..., 3] >= 110, 255, 0)
            Image.fromarray(q, "RGBA").save(os.path.join(ROOT, "img", "lv_%s_%s.png" % (k, name)))
        print(k, round(sc, 3), len(F))


main()
