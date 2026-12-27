#!/usr/bin/env python3
"""예전 사냥터 18곳(슬라임 3 · 고블린 3 · 스켈레톤 3 · 골렘 3 · 용암 6)의 바닥 그림과 장식 자리 만들기.
(유저 2026.12.22 "그냥 옮겨놓기만한 슬라임 던전들과 불편한 바닥 타일들")
  예전: 32px 타일을 이어 깔아 격자 줄이 보이고, 세 곳이 색만 다른 똑같은 지도였음.
  지금: 유저 시트(slime-terrain · forest-dungeon · tiles-graveyard · tiles-ruins-golem · mtn-tiles-fall의 물)에서
        (용암 = 유저가 준 용암 지대 배경 assets-src/lava-bg-src.webp의 재 흙 · 금 간 용암 바닥 · 제단 돌판 · 나무 · 화산 · 폐허)
        타일 안쪽만 잘라 겹쳐 깔고(칸 테두리 없음), 길 · 연못 · 광장 · 장식 자리를 구역마다 다르게 놓음.
  결과: img/fd_<구역>_bg.webp · img/fd_o_*.png · js/fd-data.js  (야영지 울타리 · 모닥불 · NPC는 js/core.js 그대로)
실행: python3 tools/build-old-fields.py [구역 …]"""
import json, os, re, sys
import numpy as np
from multiprocessing import Pool
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 1216, 1088  # NZ_W × NZ_H (js/core.js)
SHEET = dict(sl="slime-terrain-src", fo="forest-dungeon-tiles-src", gr="tiles-graveyard-src", ru="tiles-ruins-golem-src", wf="mtn-tiles-fall-src")
_S = {}  # "lv" = assets-src/lava-bg-src.webp


def sheet(c):
    if c not in _S:
        f = os.path.join(ROOT, "assets-src", "lava-bg-src.webp") if c == "lv" else os.path.join(ROOT, "assets-src", SHEET[c] + ".webp")
        _S[c] = Image.open(f).convert("RGB")
    return _S[c]


# ---------- 장식 자르기 ----------
def cut(code, box, sc, mode="obj"):
    """바탕과 이어진 곳을 지우고(가장자리에서 채워 나감) 구멍 속 바탕도 지운 뒤 줄임"""
    a = np.asarray(sheet(code).crop(box)).astype(float)
    mx, mn = a.max(2), a.min(2)
    if mode == "glow":  # 흰 바탕에 번진 불빛: 흰색이 섞인 만큼 투명하게 되돌림 (예전 횃불의 흰 테두리)
        al = np.clip((255 - mn) / 150, 0, 1)
        al[(al < 0.06) | ((mx - mn < 20) & (mn > 96))] = 0  # 시트 칸 줄(회색)도 지움
        al = np.where(ndimage.median_filter(al, 5) > 0.02, al, 0)
        with np.errstate(divide="ignore", invalid="ignore"):
            rgb = np.where(al[..., None] > 0, (a - 255 * (1 - al[..., None])) / np.maximum(al[..., None], 0.06), 0)
        q = np.dstack([np.clip(rgb, 0, 255), al * 255])
    else:
        if code == "sl":
            bg = (mn > 178) & (mx - mn < 26)
            hole = bg
        elif code == "lv":  # 재 흙 바탕 + 예전에 남은 흰 테두리
            bg = ((np.abs(a - np.array((46, 39, 37))).max(2) < 17) & (mx > 27)) | ((mn > 128) & (mx - mn < 46))
            bg = ndimage.binary_dilation(bg, iterations=1) & (mx > 24) & (mx - mn < 60)
            hole = np.zeros_like(bg)
        elif code == "ru":
            bg = mx < (62 if mode == "crys" else 26)
            hole = np.zeros_like(bg)
        else:
            bg = (mn > 140) & (mx - mn < 14)
            hole = (mn > 236) & (mx - mn < 12)
        seed = np.zeros_like(bg)
        seed[0], seed[-1], seed[:, 0], seed[:, -1] = bg[0], bg[-1], bg[:, 0], bg[:, -1]
        if code == "ru":  # 칸 테두리(회색 얇은 줄)
            seed |= bg & (np.minimum(np.arange(bg.shape[0])[:, None], np.arange(bg.shape[1])[None]) < 3)
        out = ndimage.binary_propagation(seed, mask=bg)
        lab, n = ndimage.label(hole & ~out)
        if n:
            sz = ndimage.sum(hole, lab, range(1, n + 1))
            out |= np.isin(lab, 1 + np.where(np.asarray(sz) > 5)[0])
        fg = ~out
        if code == "lv":  # 자갈 테두리 같은 가는 부스러기 털기
            fg = ndimage.binary_opening(fg, iterations=1) | (fg & ndimage.binary_dilation(ndimage.binary_opening(fg, iterations=2), iterations=3))
        lab, n = ndimage.label(ndimage.binary_dilation(fg, iterations=2))
        if n > 1:  # 옆 그림 조각 · 부스러기 빼기 (제일 큰 덩어리의 6%보다 작으면서 가장자리에 닿은 것)
            sz = ndimage.sum(fg, lab, range(1, n + 1))
            big = np.argmax(sz) + 1
            for i in range(1, n + 1):
                m = lab == i
                edge = m[0].any() or m[-1].any() or m[:, 0].any() or m[:, -1].any()
                if i != big and (edge or sz[i - 1] < 12):
                    fg &= ~m
        q = np.dstack([a, fg * 255.0])
    im = Image.fromarray(q.astype(np.uint8))
    im = im.crop(im.getbbox())
    # 미리 곱한 알파로 줄여 바탕 색이 테두리에 안 섞이게
    p = np.asarray(im).astype(float)
    p[..., :3] *= p[..., 3:] / 255
    w, h = max(1, round(im.width * sc)), max(1, round(im.height * sc))
    ch = [np.asarray(Image.fromarray(p[..., i].astype(np.float32)).resize((w, h), Image.LANCZOS)) for i in range(4)]
    al = np.clip(ch[3], 0, 255)
    rgb = np.dstack(ch[:3]) / np.maximum(al[..., None] / 255, 1e-3)
    if mode != "glow":
        al = np.where(al > 118, 255, 0)
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), al]).astype(np.uint8))


def warm(im, k=1.0):
    """가을 잎: 초록 화소만 주황 · 빨강 쪽으로 (빨강 슬라임 초원)"""
    q = np.asarray(im).astype(float).copy()
    r, g_, b = q[..., 0], q[..., 1], q[..., 2]
    gr = np.clip((g_ - np.maximum(r * 0.98, b)) / 30, 0, 1)
    nr, ng, nb = g_ * 1.28 + 14, r * 0.42 + g_ * 0.32, b * 0.55 + 8
    gr = gr * k
    q[..., 0], q[..., 1], q[..., 2] = r + (nr - r) * gr, g_ + (ng - g_) * gr, b + (nb - b) * gr
    return Image.fromarray(np.clip(q, 0, 255).astype(np.uint8))


# 이름: (시트, 칸, 배율, 충돌 반지름) — 반지름 0 = 밟고 지나감, "D" = 바닥 장식
# prettier-ignore
CUT = {
    # 슬라임 초원
    "oak": ("sl", (738, 60, 857, 203), .52, 17), "oakd": ("sl", (860, 66, 945, 201), .52, 15), "fir": ("sl", (951, 61, 1031, 200), .52, 15),
    "lime": ("sl", (1037, 62, 1120, 199), .52, 15), "pine": ("sl", (741, 204, 853, 342), .52, 17), "pine2": ("sl", (860, 203, 946, 341), .52, 15),
    "birch": ("sl", (953, 204, 1027, 342), .52, 13), "birch2": ("sl", (1036, 206, 1124, 342), .52, 15),
    "bush": ("sl", (1186, 140, 1242, 198), .5, 0), "bush2": ("sl", (1130, 150, 1182, 198), .5, 0), "bush3": ("sl", (741, 361, 854, 416), .5, 0),
    "berry": ("sl", (1307, 134, 1376, 200), .5, 0), "berry2": ("sl", (1301, 450, 1377, 511), .5, 0),
    "sap": ("sl", (863, 355, 943, 431), .5, 12), "sap2": ("sl", (954, 361, 1027, 426), .5, 12),
    "rock": ("sl", (1128, 353, 1209, 434), .5, 18), "rockm": ("sl", (1040, 355, 1118, 432), .5, 18), "rock2": ("sl", (950, 452, 1030, 512), .5, 17),
    "rockm2": ("sl", (863, 443, 942, 515), .5, 17), "rock3": ("sl", (1043, 455, 1115, 511), .5, 16), "stone": ("sl", (1221, 276, 1293, 336), .46, 0),
    "stone2": ("sl", (1138, 283, 1199, 332), .46, 0), "stone3": ("sl", (1230, 211, 1283, 258), .46, "D"), "stone4": ("sl", (1141, 215, 1197, 257), .46, "D"),
    "stone5": ("sl", (1319, 216, 1363, 253), .46, "D"),
    "reed": ("sl", (741, 433, 855, 507), .5, 0), "reed2": ("sl", (1224, 351, 1292, 434), .5, 0), "reed3": ("sl", (1304, 358, 1378, 430), .5, 0),
    "gras": ("sl", (1313, 65, 1370, 125), .46, 0), "gras2": ("sl", (1310, 273, 1374, 339), .46, 0), "herb": ("sl", (1188, 75, 1239, 126), .46, "D"),
    "herb2": ("sl", (1249, 72, 1294, 125), .46, "D"), "herb3": ("sl", (1136, 88, 1179, 124), .46, "D"),
    "fw": ("sl", (1129, 460, 1167, 501), .46, "D"), "fy": ("sl", (1168, 456, 1207, 504), .46, "D"), "fr": ("sl", (1219, 469, 1253, 503), .46, "D"), "fb": ("sl", (1254, 455, 1298, 503), .46, "D"),
    # 고블린 숲
    "goak": ("fo", (853, 8, 1053, 210), .46, 22), "goak2": ("fo", (1075, 36, 1227, 210), .46, 18), "goak3": ("fo", (751, 190, 843, 372), .46, 14),
    "gtr": ("fo", (696, 288, 749, 368), .5, 12), "tower": ("fo", (1260, 30, 1387, 288), .42, 18), "hut": ("fo", (875, 210, 1071, 374), .42, 34),
    "spit": ("fo", (1081, 214, 1197, 296), .46, 14), "log": ("fo", (730, 40, 845, 128), .46, 0), "log2": ("fo", (611, 104, 725, 184), .46, 0), "log3": ("fo", (517, 290, 633, 376), .46, 0),
    "grk": ("fo", (515, 38, 602, 90), .5, 18), "grk2": ("fo", (655, 45, 705, 90), .5, 14), "grk3": ("fo", (515, 95, 560, 138), .5, 14), "grk4": ("fo", (563, 104, 607, 138), .5, "D"),
    "grk5": ("fo", (515, 148, 562, 186), .5, "D"), "gfn": ("fo", (563, 142, 608, 186), .5, "D"), "gfn2": ("fo", (610, 188, 657, 233), .5, "D"), "gfn3": ("fo", (658, 188, 705, 234), .5, "D"),
    "gbs": ("fo", (515, 190, 608, 234), .5, 0), "gbs2": ("fo", (755, 146, 815, 186), .5, 0), "gbs3": ("fo", (661, 246, 703, 280), .5, "D"),
    "gbn": ("fo", (1085, 314, 1151, 366), .46, "D"), "gbn2": ("fo", (1201, 304, 1239, 328), .46, "D"), "gbn3": ("fo", (1251, 300, 1295, 332), .46, "D"), "gsk": ("fo", (1209, 338, 1235, 366), .5, "D"),
    "gsh": ("fo", (1331, 294, 1391, 364), .42, "D"), "gash": ("fo", (1159, 340, 1195, 366), .5, "D"),
    # 묘지
    "alt": ("fo", (661, 438, 747, 508), .56, 24), "ga": ("fo", (759, 424, 795, 474), .62, 11), "gb": ("fo", (803, 424, 843, 474), .62, 12), "gc": ("fo", (849, 422, 895, 474), .62, 12),
    "gx": ("fo", (907, 428, 947, 476), .62, 10), "gd": ("fo", (759, 478, 799, 522), .62, 11), "ge": ("fo", (801, 474, 839, 522), .62, 11), "gf": ("fo", (849, 478, 896, 554), .62, 13),
    "maus": ("fo", (973, 436, 1147, 548), .62, 44), "dtr": ("fo", (1251, 428, 1397, 626), .5, 16), "dtr2": ("fo", (811, 566, 971, 768), .5, 18),
    "bpl": ("fo", (786, 530, 845, 574), .6, "D"), "bpl2": ("fo", (1163, 524, 1232, 568), .6, "D"), "bpl3": ("fo", (1199, 580, 1241, 618), .6, "D"), "bpl4": ("fo", (1157, 580, 1187, 616), .6, "D"),
    "ssar": ("fo", (1001, 612, 1135, 712), .54, 34), "tch": ("fo", (1160, 652, 1200, 760), .56, 9, "glow"), "rst": ("fo", (1261, 670, 1315, 762), .56, 15), "rst2": ("fo", (1341, 670, 1391, 762), .56, 15),
    # 골렘 유적
    "col": ("ru", (770, 65, 823, 199), .56, 16), "col2": ("ru", (876, 65, 929, 199), .56, 16), "col3": ("ru", (964, 83, 1017, 199), .56, 16), "col4": ("ru", (1051, 126, 1104, 199), .56, 16),
    "arch": ("ru", (1136, 72, 1290, 199), .56, 0), "mush": ("ru", (1308, 137, 1373, 198), .5, "D"), "arch2": ("ru", (745, 211, 850, 333), .56, 0),
    "stal": ("ru", (868, 214, 940, 339), .54, 17), "stal2": ("ru", (954, 210, 1026, 330), .54, 17), "stal3": ("ru", (1039, 213, 1118, 338), .54, 20),
    "rrk": ("ru", (1131, 355, 1206, 432), .54, 19), "rrk2": ("ru", (865, 445, 939, 512), .54, 18), "rrk3": ("ru", (955, 453, 1027, 510), .54, 17), "rrk4": ("ru", (1047, 457, 1113, 509), .54, 16),
    "rst3": ("ru", (1223, 278, 1290, 334), .5, 0), "rst4": ("ru", (1140, 284, 1197, 328), .5, "D"), "rst5": ("ru", (1143, 217, 1195, 255), .5, "D"), "rst6": ("ru", (1232, 213, 1279, 256), .5, "D"), "rst7": ("ru", (1322, 218, 1361, 251), .5, "D"),
    "rgr": ("ru", (1312, 275, 1371, 338), .46, "D"), "crys": ("ru", (869, 351, 936, 435), .6, 16, "crys"), "crys2": ("ru", (746, 358, 792, 413), .6, 12, "crys"), "crys3": ("ru", (806, 352, 851, 413), .6, 12, "crys"),
    # 용암
    "lspk": ("lv", (8, 696, 132, 822), .8, 30), "lspk2": ("lv", (930, 736, 1052, 862), .8, 30), "ltr": ("lv", (18, 372, 92, 522), .8, 14), "ltr2": ("lv", (952, 498, 1030, 644), .8, 14), "ltr3": ("lv", (14, 868, 104, 1002), .8, 14),
    "lrk": ("lv", (70, 1172, 148, 1252), .7, 18), "lrk2": ("lv", (912, 1258, 978, 1326), .7, 17), "lrk3": ("lv", (82, 1624, 158, 1692), .7, 18), "lcry": ("lv", (82, 1346, 138, 1412), .62, 14), "lvol": ("lv", (0, 1414, 172, 1532), .85, 40),
    "lpit": ("lv", (898, 1498, 1014, 1566), .85, 28), "ltow": ("lv", (236, 1644, 306, 1754), .85, 24), "lwal": ("lv", (352, 1640, 438, 1744), .85, 0), "lwal2": ("lv", (656, 1650, 724, 1742), .85, 0), "larc": ("lv", (756, 1690, 846, 1740), .85, 0),
    "lbsh": ("lv", (12, 1194, 70, 1252), .7, 0), "lstp": ("lv", (26, 1602, 86, 1648), .7, 0),
    "garm": ("ru", (954, 352, 1027, 430), .54, 0), "ghd": ("ru", (1066, 354, 1114, 405), .6, 0), "brz": ("ru", (750, 433, 790, 512), .6, 12),
}
OBJ = {}


def obj(nm):
    """nm: CUT 이름 (끝에 _w = 가을색)"""
    if nm not in OBJ:
        if nm.startswith("lv_"):
            OBJ[nm] = Image.open(os.path.join(ROOT, "img", nm + ".png")).convert("RGBA")
        elif nm.endswith("_w"):
            OBJ[nm] = warm(obj(nm[:-2]))
        else:
            c = CUT[nm]
            OBJ[nm] = cut(c[0], c[1], c[2], c[4] if len(c) > 4 else "obj")
    return OBJ[nm]


def rad(nm):
    if nm.startswith("lv_"):  # 게임에 이미 있는 용암 웅덩이 그림 (몬스터 시트에서 자른 것)
        return 0
    return CUT[nm[:-2] if nm.endswith("_w") else nm][3]


# ---------- 바닥 재료 (타일 안쪽만) ----------
def cell(code, r, c, ins=9):
    x, y = 27 + 94 * c, (460, 555, 649)[r]
    return (code, (x + ins, y + ins, x + 90 - ins, y + 90 - ins))


# prettier-ignore
MAT = {
    "grass": ([cell("sl", 0, i, 15) for i in range(4)] + [cell("sl", 1, 0, 15)], .55),
    "meadow": ([cell("sl", 0, 5, 14), cell("sl", 0, 6, 14), cell("sl", 1, 2, 14), cell("sl", 1, 3, 14), cell("sl", 0, 4, 14), cell("sl", 1, 1, 14)], .55),
    "dirt": ([("sl", (144, 652, 190, 737)), ("sl", (406, 655, 466, 735)), ("sl", (217, 674, 303, 712)), ("sl", (311, 674, 397, 712))], .55),
    "water": ([("wf", (174, 90, 246, 156))], .8),
    "fgrass": ([("fo", (4, 40, 162, 192))], .5), "fdark": ([("fo", (34, 258, 84, 366)), ("fo", (90, 262, 158, 318)), ("fo", (90, 322, 158, 368))], .5),
    "fdirt": ([("fo", (309, 143, 352, 184)), ("fo", (309, 191, 352, 231)), ("fo", (262, 191, 305, 231)), ("fo", (356, 191, 399, 231)), ("fo", (356, 143, 399, 184)), ("fo", (262, 143, 305, 184))], .62),
    "slate": ([cell("ru", 1, 0, 3)], .62), "slate2": ([cell("ru", 1, 0, 3), cell("ru", 1, 1, 3)], .62), "rune": ([cell("ru", 1, 2, 3)], .62),
    "rdirt": ([("ru", (144, 652, 190, 737)), ("ru", (406, 655, 466, 735)), ("ru", (217, 676, 303, 710)), ("ru", (311, 676, 397, 710))], .55),
    "rwild": ([cell("ru", 1, 3, 4), cell("ru", 1, 4, 4), cell("ru", 1, 6, 4)], .55), "rock": ([cell("ru", 0, 0, 4), cell("ru", 0, 1, 4)], .6), "rubble": ([cell("ru", 0, 2, 4)], .6),
    "mossr": ([cell("ru", 0, 3, 4)], .58), "moss": ([cell("ru", 0, 4, 4)], .58),
    "ash": ([("lv", (0, 0, 190, 100)), ("lv", (0, 100, 100, 230)), ("lv", (866, 0, 1056, 100)), ("lv", (956, 100, 1056, 230)), ("lv", (130, 884, 440, 944)), ("lv", (616, 884, 926, 944)), ("lv", (4, 1020, 160, 1160)), ("lv", (900, 1072, 1052, 1150))], .8),
    "crack": ([("lv", (320, 90, 480, 210)), ("lv", (560, 90, 700, 210)), ("lv", (340, 330, 480, 460)), ("lv", (570, 330, 710, 460)), ("lv", (330, 480, 490, 620)), ("lv", (560, 480, 720, 620)), ("lv", (400, 600, 640, 710))], .72),
    "slab": ([("lv", (330, 1150, 470, 1280)), ("lv", (450, 1050, 590, 1230)), ("lv", (330, 1345, 470, 1480)), ("lv", (466, 1370, 530, 1540)), ("lv", (620, 1150, 730, 1280))], .72),
    "lbrick": ([("lv", (484, 1600, 572, 1740)), ("lv", (484, 896, 572, 1030))], .7), "lava": ([("lv", (242, 234, 314, 306)), ("lv", (742, 234, 814, 306)), ("lv", (188, 494, 246, 550))], .9),
    "brick": ([("fo", (4, 426, 164, 584)), ("fo", (4, 602, 164, 764))], .5),
}


def patches(m):
    boxes, sc = MAT[m]
    out = []
    for code, b in boxes:
        im = sheet(code).crop(b)
        out.append(np.asarray(im.resize((max(8, round(im.width * sc)), max(8, round(im.height * sc))), Image.LANCZOS)).astype(float))
    return out


def quilt(m, rs, f=8, flip=True):
    """조각을 어긋나게 겹쳐 깔기: 겹치는 띠에서 두 그림이 가장 비슷한 화소를 골라 이어 흐려지지 않게"""
    ps = patches(m)
    out = np.zeros((H, W, 3))
    done = np.zeros((H, W), bool)
    y = -8
    while y < H:
        x = -int(rs.randint(4, 24))
        rowh = 999
        while x < W:
            p = ps[rs.randint(len(ps))]
            if flip and rs.rand() < 0.5:
                p = p[:, ::-1]
            ph, pw = p.shape[:2]
            x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + pw), min(H, y + ph)
            if x1 > x0 and y1 > y0:
                s = p[y0 - y:y1 - y, x0 - x:x1 - x]
                old = out[y0:y1, x0:x1]
                dn = done[y0:y1, x0:x1]
                yy, xx = np.mgrid[y0 - y:y1 - y, x0 - x:x1 - x]
                d = np.minimum(np.minimum(xx, pw - 1 - xx), np.minimum(yy, ph - 1 - yy)) / f
                diff = np.abs(s - old).sum(2) / 90
                take = ~dn | (d + rs.rand(*d.shape) * 0.15 > np.clip(0.35 + diff * 0.5, 0, 0.95))
                old[take] = s[take]
                dn |= True
            rowh = min(rowh, ph)
            x += max(6, pw - f)
        y += max(6, rowh - f)
    return out


def noise(rs, c):
    gw, gh = W // c + 3, H // c + 3
    s = Image.fromarray((rs.rand(gh, gw) * 255).astype(np.uint8))
    return np.asarray(s.resize((gw * c, gh * c), Image.BICUBIC)).astype(float)[:H, :W] / 127.5 - 1


YY, XX = np.mgrid[0:H, 0:W]


def seg_dist(pts):
    D = np.full((H, W), 1e9)
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        vx, vy = bx - ax, by - ay
        t = np.clip(((XX - ax) * vx + (YY - ay) * vy) / max(1, vx * vx + vy * vy), 0, 1)
        D = np.minimum(D, np.hypot(XX - ax - t * vx, YY - ay - t * vy))
    return D


def curve(pts):
    """꺾은 점들을 부드러운 길로 (캣멀롬)"""
    P = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = [np.array(q, float) for q in P[i - 1:i + 3]]
        for t in np.linspace(0, 1, 10, endpoint=False):
            out.append(tuple(0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3)))
    return out + [tuple(map(float, pts[-1]))]


def lay(can, mask, tex, rim=None, sh=None):
    """mask 자리에 tex를 깖. sh = 윗선 그늘 색(풀이 살짝 덮은 느낌), rim = 바깥 1~2px 밝은 풀 테"""
    same = ndimage.uniform_filter(np.abs(can - tex).sum(2), 9) < 17  # 같은 흙끼리는 경계선을 안 그음
    can[mask] = tex[mask]
    if sh is not None:
        up = mask & ~np.roll(mask, 1, 0) & ~same
        up2 = mask & ~np.roll(mask, 3, 0) & ~same
        can[up2] = can[up2] * 0.45 + np.array(sh) * 0.55
        can[up] = np.array(sh)
        dn = mask & ~(np.roll(mask, -1, 0) & np.roll(mask, 1, 1) & np.roll(mask, -1, 1)) & ~same
        can[dn] = can[dn] * 0.6 + np.array(sh) * 0.4
    if rim is not None:
        o = ndimage.binary_dilation(mask, iterations=2) & ~mask
        can[o] = can[o] * 0.45 + np.array(rim) * 0.55


# prettier-ignore
KEEP = {  # 비워 둘 자리: 보스문 (x, y, 반지름) — 야영지·귀환 포탈·문 앞은 모두 같음
    "na": [(1146, 436, 95)], "sb": [], "sr": [], "nb": [(960, 968, 95)], "gk": [], "go": [],
    "nc": [(1024, 968, 95)], "sa": [], "sg": [], "nd": [(1146, 416, 95)], "ga": [], "gn": [],
}
# prettier-ignore
Z = [
    # 초록 = 밝은 들꽃 초원: 구불구불한 흙길이 킹 슬라임 문까지, 참나무·자작나무 숲, 작은 연못 하나
    dict(k="na", s=101, kind="slime", base="grass", patch=[("meadow", 60, .30)], path=[[(130, 420), (300, 408), (460, 470), (640, 410), (820, 470), (980, 440), (1146, 440)], [(300, 408), (330, 560), (290, 660), (130, 660)], [(640, 410), (700, 600), (640, 780), (760, 930)]],
         pw=25, pond=[(930, 760, 92, 58)], edge=["oak", "oakd", "lime", "birch", "birch2", "oak"], big=["oak", "birch", "birch2", "lime", "sap"], med=["bush", "bush2", "berry", "rockm2", "stone", "gras"],
         sm=["fw", "fy", "fr", "fw", "fy", "herb", "herb3", "stone4", "stone5"], nsm=120, n=11),
    # 파랑 = 연못 습지: 연못 여럿, 갈대, 침엽수
    dict(k="sb", s=202, kind="slime", base="grass", tone=(.80, .96, 1.14), patch=[("grass", 90, .2)], path=[[(130, 420), (300, 410), (430, 520), (620, 560), (800, 500), (960, 600), (1100, 560)], [(300, 410), (320, 560), (290, 660), (130, 660)], [(620, 560), (560, 720), (640, 880), (560, 1000)], [(620, 560), (640, 380), (560, 200)]],
         pw=22, pond=[(480, 330, 96, 60), (850, 300, 130, 78), (400, 860, 88, 62), (850, 820, 128, 84), (1080, 380, 66, 44), (1090, 950, 70, 48)], edge=["pine", "fir", "pine2", "pine", "fir"], big=["pine", "fir", "pine2", "sap2"],
         med=["rock2", "rockm", "stone2", "bush2", "gras2", "stone"], sm=["fb", "fb", "herb", "herb2", "fw", "stone3", "stone5"], shore=["reed", "reed2", "reed3", "gras2", "stone4"], nsm=90, n=8),
    # 빨강 = 단풍 든 옛 벽돌 유적: 붉은 원형 광장, 벽돌 길, 열매 덤불
    dict(k="sr", s=303, kind="slime", base="grass", tone=(1.22, .92, .74), patch=[("grass", 90, .2)], path=[[(130, 420), (300, 410), (480, 430), (700, 540)], [(300, 410), (320, 560), (290, 660), (130, 660)], [(700, 540), (930, 420), (1080, 300)], [(700, 540), (820, 760), (1040, 860)], [(700, 540), (560, 760), (440, 900)]],
         pw=21, pave="red", pond=[], plaza=[("red", 700, 540, 1.0), ("red", 1050, 280, .62), ("red", 430, 900, .62), ("red", 1050, 870, .62)], edge=["oak_w", "lime_w", "oakd_w", "birch_w", "birch2_w", "oak_w"], big=["oak_w", "lime_w", "birch_w", "sap_w"],
         med=["berry_w", "berry2_w", "rock", "rock3", "bush_w", "stone"], sm=["fr", "fr", "fy", "herb3_w", "stone3", "stone4", "stone5"], nsm=100, n=12),
    # 고블린 숲 = 움막 마을: 흙 마당 세 곳과 그 사이 길
    dict(k="nb", s=411, kind="forest", base="fgrass", patch=[("fdark", 110, .1)], path=[[(130, 420), (300, 410), (470, 330), (640, 420), (840, 300)], [(300, 410), (320, 560), (290, 660), (130, 660)], [(640, 420), (720, 620), (900, 760), (960, 960)], [(720, 620), (520, 800)]],
         pw=25, yard=[(840, 280, 150, 100), (520, 810, 150, 95), (960, 640, 110, 80)], edge=["goak", "goak2", "goak3", "goak2"], big=["goak2", "goak3", "gtr", "goak"], med=["gbs", "gbs2", "grk", "grk2", "log", "log2"],
         sm=["gfn", "gfn2", "gfn3", "gbs3", "grk4", "grk5", "gbn2"], nsm=80, n=10,
         fix=[("hut", 760, 230), ("hut", 910, 235), ("spit", 838, 300), ("hut", 440, 770), ("hut", 600, 765), ("spit", 520, 830), ("hut", 1010, 600), ("gsk", 720, 320), ("gsh", 960, 320), ("gbn", 580, 860), ("gash", 900, 670)]),
    # 칼 고블린 숲 = 우거진 숲: 어두운 풀, 쓰러진 통나무, 바위
    dict(k="gk", s=522, kind="forest", base="fdark", tone=(.94, 1.0, 1.02), patch=[("fgrass", 120, .25)], path=[[(130, 420), (300, 410), (420, 560), (600, 600), (760, 480), (960, 520), (1090, 400)], [(300, 410), (320, 560), (290, 660), (130, 660)], [(600, 600), (660, 780), (860, 880), (1060, 820)], [(760, 480), (720, 300), (560, 180)]],
         pw=19, yard=[(760, 480, 90, 62)], edge=["goak", "goak2", "goak", "goak3"], big=["goak", "goak2", "goak3", "goak", "gtr"], med=["log", "log2", "log3", "grk", "grk3", "gbs", "gbs2"],
         sm=["gfn", "gfn2", "gfn3", "gfn", "gbs3", "grk4", "grk5", "gbn3"], nsm=130, n=17, fix=[("tower", 860, 380), ("gsh", 800, 500), ("gash", 745, 470), ("tower", 520, 860)]),
    # 오크 숲 = 전쟁 진지: 넓은 흙바닥, 망루, 뼈
    dict(k="go", s=633, kind="forest", base="fgrass", tone=(1.07, .97, .86), patch=[("fdark", 120, .4)], path=[[(130, 420), (300, 410), (480, 400), (700, 540)], [(300, 410), (320, 560), (290, 660), (130, 660)], [(700, 540), (960, 430), (1050, 250)], [(700, 540), (900, 800), (1060, 900)], [(700, 540), (560, 780), (430, 920)]],
         pw=32, yard=[(700, 540, 210, 140), (1010, 270, 120, 85), (460, 900, 120, 80)], edge=["goak2", "goak3", "goak2", "grk"], big=["goak3", "goak2", "gtr"], med=["grk", "grk2", "grk3", "log3", "gbs2"],
         sm=["gbn", "gbn2", "gbn3", "gsk", "grk4", "grk5", "gfn"], nsm=90, n=7,
         fix=[("tower", 560, 420), ("tower", 860, 420), ("spit", 700, 560), ("hut", 600, 660), ("hut", 820, 670), ("gsh", 650, 600), ("gsh", 760, 610), ("hut", 1000, 230), ("tower", 1100, 300), ("hut", 440, 870), ("gash", 520, 910), ("gbn", 700, 480)]),
    # 스켈레톤 던전 = 돌판 묘실: 가운데 원형 단, 줄 맞춘 무덤
    dict(k="nc", s=711, kind="crypt", base="flag", patch=[], path=[], soil=.30, plaza=[("dark", 700, 480, .84)], edge=["dtr2", "gf", "dtr", "gb"], big=["dtr", "alt"], med=["ga", "gb", "gd", "gf"], sm=["bpl4", "bpl3", "gsk", "gbn2", "bpl"], nsm=44, n=4,
         fix=[(t, x, y) for y, row in ((230, 440), (760, 440)) for x, t in zip(range(row, row + 640, 80), ["ga", "gb", "gf", "ga", "gd", "gb", "gf", "ge"])] + [("ssar", 520, 350), ("ssar", 880, 350), ("ssar", 520, 620), ("ssar", 880, 620), ("tch", 590, 400), ("tch", 810, 400), ("tch", 590, 590), ("tch", 810, 590), ("maus", 700, 170), ("tch", 1080, 480), ("alt", 700, 900)]),
    # 궁수 던전 = 바깥 묘지: 흙바닥, 마른나무, 흩어진 비석
    dict(k="sa", s=822, kind="crypt", base="soil", tone=(.94, .96, 1.04), patch=[], path=[[(130, 420), (300, 410), (500, 480), (700, 380), (900, 460), (1090, 360)], [(300, 410), (320, 560), (290, 660), (130, 660)], [(500, 480), (600, 700), (820, 800), (1040, 760)], [(600, 700), (480, 900)]],
         pw=30, pave="flag", edge=["dtr", "dtr2", "gf", "dtr"], big=["dtr", "dtr2", "dtr"], med=["ga", "gb", "gc", "gx", "gd", "ge", "gf"], sm=["bpl4", "bpl3", "gbn2", "gbn3", "gsk"], nsm=50, n=15,
         fix=[("maus", 760, 240), ("tch", 670, 300), ("tch", 850, 300), ("maus", 960, 700), ("tch", 1050, 740), ("ssar", 420, 800), ("tch", 560, 640)]),
    # 거대 스켈레톤 던전 = 무너진 제단: 부서진 돌판, 뼈 무더기, 룬 비석
    dict(k="sg", s=933, kind="crypt", base="flag", tone=(1.05, .97, .95), patch=[], path=[], soil=.62, plaza=[("dark", 760, 560, 1.0)], edge=["dtr2", "dtr", "rst", "gf"], big=["dtr2", "rst", "rst2", "alt"], med=["gf", "gc", "ge", "ssar"], sm=["bpl", "bpl2", "bpl3", "bpl2", "bpl4", "gsk"], nsm=86, n=8,
         fix=[("rst", 620, 470), ("rst2", 900, 470), ("rst2", 620, 700), ("rst", 900, 700), ("ssar", 760, 420), ("tch", 700, 420), ("tch", 820, 420), ("maus", 460, 250), ("maus", 1010, 240), ("tch", 1040, 860), ("tch", 420, 860)]),
    # 골렘 유적 = 이끼 낀 신전 터: 흙 + 돌 바닥 조각, 부러진 기둥
    dict(k="nd", s=141, kind="ruin", base="rdirt", patch=[("slate", 210, .16), ("rwild", 90, .72)], path=[[(130, 420), (300, 410), (560, 420), (820, 440), (1146, 420)], [(300, 410), (320, 560), (290, 660), (130, 660)], [(560, 420), (600, 700), (860, 860)]],
         pw=34, pave="slate", plaza=[("moss", 700, 430, .66)], edge=["rrk", "rrk2", "stal3", "rrk3", "col4"], big=["col3", "col4", "rrk", "stal3"], med=["rrk2", "rrk3", "rrk4", "rst3", "garm"], sm=["rst4", "rst5", "rst6", "rst7", "rgr", "mush"], nsm=64, n=11,
         fix=[("col", 600, 340), ("col2", 800, 340), ("col3", 600, 540), ("col4", 800, 545), ("arch", 700, 230), ("ghd", 860, 800), ("garm", 930, 870), ("arch2", 940, 660), ("brz", 640, 250), ("brz", 762, 250)]),
    # 흑요석 골렘 유적 = 검은 바위 동굴: 종유석, 돌무더기
    dict(k="ga", s=252, kind="ruin", base="slate", pits=9, tone=(.80, .74, .92), patch=[("rdirt", 170, .1), ("rubble", 80, .82)], path=[[(130, 420), (300, 410), (460, 520), (680, 480), (880, 600), (1090, 520)], [(300, 410), (320, 560), (290, 660), (130, 660)], [(680, 480), (720, 260), (900, 180)], [(880, 600), (780, 820), (560, 900)]],
         pw=30, edge=["stal", "stal2", "stal3", "stal"], big=["stal", "stal2", "stal3"], med=["rrk", "rrk4", "rrk3", "stal2"], sm=["rst5", "rst7", "rst4"], nsm=50, n=15,
         fix=[("crys2", 460, 300), ("crys3", 980, 330), ("crys2", 700, 960), ("ghd", 1000, 800), ("garm", 480, 740), ("brz", 640, 420), ("brz", 930, 540), ("brz", 700, 860)]),
    # 푸른 균열 유적 = 룬이 빛나는 돌 바닥: 수정 무리
    dict(k="gn", s=363, kind="ruin", base="slate", tone=(.94, 1.02, 1.16), patch=[("rdirt", 170, .36), ("mossr", 100, .84)], path=[], runes=16, plaza=[("rune", 720, 540, .9)], edge=["stal3", "rrk", "col4", "stal2", "rrk2"], big=["crys", "col3", "col4", "stal3", "crys"], med=["crys2", "crys3", "rrk3", "rrk4", "crys2"], sm=["rst4", "rst5", "rst6", "mush", "rgr"], nsm=60, n=12,
         fix=[("crys", 720, 430), ("crys2", 610, 480), ("crys3", 830, 480), ("crys3", 620, 640), ("crys2", 820, 640), ("arch", 720, 250), ("col", 520, 330), ("col2", 930, 330), ("col3", 520, 780), ("col", 930, 780), ("garm", 1040, 560)]),
]
# prettier-ignore
Z += [
    # 용암 슬라임 = 용암 웅덩이 들판
    dict(k="ls", s=1241, kind="lava", base="ash", patch=[], path=[], crk=.55, pond=[(470, 300, 86, 56), (800, 250, 110, 66), (930, 560, 84, 60), (560, 640, 100, 64), (850, 880, 112, 68), (420, 930, 76, 48)], edge=["lrk", "lrk2", "lrk3", "lspk"], big=["lrk", "lrk2", "lspk", "lcry"], med=["lrk3", "lbsh", "lv_ls_d0", "lv_ls_d1", "lstp"], sm=["lv_ls_d1"], nsm=0, n=9),
    # 불꽃 늑대 = 불탄 숲
    dict(k="lh", s=1261, kind="lava", base="ash", tone=(1.08, .98, .94), patch=[], path=[[(130, 420), (300, 410), (480, 520), (700, 460), (900, 560), (1090, 480)], [(300, 410), (320, 560), (290, 660), (130, 660)], [(700, 460), (640, 700), (760, 920)], [(700, 460), (760, 260), (940, 180)]], pw=20, pave="crack",
         edge=["ltr", "ltr2", "ltr3", "ltr", "lrk"], big=["ltr", "ltr2", "ltr3", "ltr2"], med=["lstp", "lbsh", "lstp", "lrk3", "lv_lh_d0"], sm=["gbn2"], nsm=6, n=16),
    # 용암 바위 짐승 = 금 간 바위 협곡: 흑요석 가시
    dict(k="lr", s=1281, kind="lava", base="crack", tone=(.92, .88, .9), patch=[("ash", 170, .05)], path=[], pond=[(1040, 300, 70, 46)], edge=["lspk", "lspk2", "lrk", "lspk"], big=["lspk", "lspk2", "lrk", "lspk"], med=["lrk", "lrk2", "lrk3", "lv_lr_d0"], sm=["lv_lr_d0"], nsm=0, n=12),
    # 용암 골렘 = 화산 지대
    dict(k="lm", s=1301, kind="lava", base="ash", tone=(1.0, .92, .9), patch=[("crack", 150, .30)], path=[], pond=[(700, 520, 120, 76), (420, 900, 80, 50)], edge=["lspk", "lrk", "lrk2", "lspk2"], big=["lvol", "lspk", "lrk", "lpit"], med=["lrk2", "lrk3", "lcry", "lv_lm_d1"], sm=["lv_lm_d1"], nsm=0, n=8,
         fix=[("lvol", 480, 260), ("lvol", 960, 300), ("lvol", 900, 820), ("lpit", 620, 800), ("lpit", 1080, 560)]),
    # 불꽃 가고일 = 무너진 성터
    dict(k="lw", s=1321, kind="lava", base="ash", patch=[("slab", 170, .0)], path=[[(130, 420), (300, 410), (560, 430), (740, 540), (960, 540)], [(300, 410), (320, 560), (290, 660), (130, 660)], [(740, 540), (740, 860)], [(740, 540), (760, 220)]], pw=30, pave="lbrick", wall="lbrick", edge=["lwal", "ltow", "lrk", "lwal2", "ltr3"], big=["ltow", "lwal", "lwal2", "lrk"], med=["lwal2", "larc", "lrk3", "lcry", "lrk2"], sm=["gbn2"], nsm=4, n=10,
         yard=[], fix=[("ltow", 650, 330), ("ltow", 850, 330), ("ltow", 650, 740), ("ltow", 850, 740), ("lwal", 500, 640), ("larc", 960, 660), ("lwal", 1010, 400), ("lcry", 740, 900), ("lcry", 760, 190)]),
    # 용암 사신 = 핏빛 제단: 돌판 바닥, 수정, 뼈
    dict(k="lp", s=1341, kind="lava", base="slab", tone=(1.1, .86, .92), patch=[("crack", 140, .42)], path=[], pond=[(520, 260, 84, 52), (980, 860, 90, 56), (480, 860, 70, 46)], wall="lbrick", edge=["ltr", "lspk", "ltr2", "lcry", "ltow"], big=["ltr", "ltr3", "lspk2", "ltr2"], med=["lcry", "larc", "lrk", "lv_lp_d0"], sm=["bpl", "bpl2", "bpl4", "gsk"], nsm=26, n=10,
         fix=[("lcry", 640, 460), ("lcry", 860, 460), ("lcry", 640, 640), ("lcry", 860, 640), ("ltow", 750, 420), ("larc", 750, 680)]),
]
KEEP.update({k: [] for k in ("ls", "lh", "lr", "lm", "lw", "lp")})
WALLK = {"lava": "rock", "forest": None, "crypt": "brick", "ruin": "rock"}
SHC = dict(lava=(14, 10, 11), slime=(120, 82, 44), forest=(38, 34, 20), crypt=(22, 24, 30), ruin=(20, 19, 23))
RIMC = dict(lava=None, slime=(140, 190, 92), forest=(74, 92, 42), crypt=None, ruin=None)


def plaza_img(kind, sc):
    code, cx, cy, r = dict(red=("sl", 560, 212, 92), beige=("sl", 335, 212, 94), dark=("fo", 350, 587, 122), rune=("ru", 338, 216, 95), moss=("ru", 560, 216, 93))[kind]
    im = sheet(code).crop((cx - r, cy - r, cx + r, cy + r))
    n = round(2 * r * sc)
    a = np.asarray(im.resize((n, n), Image.LANCZOS)).astype(float)
    yy, xx = np.mgrid[0:n, 0:n]
    d = np.hypot(xx - n / 2 + 0.5, yy - n / 2 + 0.5)
    return a, d, n / 2


def flags(rs, tone=1.0):
    """돌판 바닥: 시트의 네모 돌판 9장을 줄마다 어긋나게 (돌판마다 제 테두리가 있어 격자로 안 보임)"""
    xs, ys = [(517, 562), (564, 608), (611, 655)], [(424, 470), (474, 520), (524, 570)]
    T = [np.asarray(sheet("fo").crop((x0 + 1, y0 + 1, x1 - 1, y1 - 1)).resize((36, 36), Image.LANCZOS)).astype(float)
         for r, (y0, y1) in enumerate(ys) for c, (x0, x1) in enumerate(xs) if (r, c) != (2, 1)]
    avg = [t.mean() for t in T]
    T = [t * (np.mean(avg) / a) for t, a in zip(T, avg)]
    out = np.zeros((H + 40, W + 80, 3))
    gone = np.zeros((H + 40, W + 80), bool)
    for j in range(0, H // 36 + 1):
        off = (j % 2) * 18
        for i in range(-1, W // 36 + 2):
            t = T[rs.randint(len(T))]
            t = np.rot90(t, rs.randint(4)) if rs.rand() < 0.5 else t[:, ::-1]
            y, x = j * 36, 40 + i * 36 + off - 18
            if x < 0 or x + 36 > W + 80:
                continue
            out[y:y + 36, x:x + 36] = t * (0.94 + rs.rand() * 0.12)
    return out[:H, 40:40 + W], gone[:H, 40:40 + W]


def build(z):
    rs = np.random.RandomState(z["s"])
    k, kind = z["k"], z["kind"]
    tone = np.array(z.get("tone", (1, 1, 1)))
    dirt = {"slime": "dirt", "forest": "fdirt", "crypt": "rdirt", "ruin": "rdirt", "lava": "ash"}[kind]
    soil = quilt("rdirt", rs) * np.array([1.0, 1.02, 1.12]) * 1.05 if kind == "crypt" else None
    if z["base"] == "flag":
        can, _ = flags(rs)
    elif z["base"] == "soil":
        can = soil.copy()
        wild = quilt("rwild", rs) * np.array([1.0, 1.0, 1.08])
        m = noise(rs, 90) + noise(rs, 26) * 0.4 > 0.25
        can[m] = wild[m]
    else:
        can = quilt(z["base"], rs)
    if kind == "ruin":
        can *= 1.22
    for m, c, th in z["patch"]:
        n = noise(rs, c) + noise(rs, 20) * 0.35
        M = n > th
        if kind in ("slime", "forest"):  # 2px 알갱이로 흩어 섞기
            g2 = np.kron(rs.rand(H // 2, W // 2), np.ones((2, 2)))
            M = n > th - 0.16 + g2 * 0.32
        t = quilt(m, rs) * (1.22 if kind == "ruin" else 1)
        if kind == "ruin" and m in ("slate", "rubble", "rdirt"):
            lay(can, M, t, None, SHC[kind])
        else:
            can[M] = t[M]
    if z.get("runes"):  # 빛나는 룬 돌판 (시트 룬 타일)
        R = patches("rune")[0] * 1.2
        for i in range(z["runes"]):
            x, y = rs.randint(290, W - 110), rs.randint(80, H - 130)
            h_, w_ = R.shape[:2]
            dd = np.minimum(np.minimum(*np.mgrid[0:h_, 0:w_]), np.minimum(h_ - 1 - np.mgrid[0:h_, 0:w_][0], w_ - 1 - np.mgrid[0:h_, 0:w_][1])) + rs.rand(h_, w_) * 6
            m = dd > 5
            can[y:y + h_, x:x + w_][m] = R[m]
    for i in range(z.get("pits", 0)):  # 꺼진 돌판 (시트 그림)
        R = np.asarray(sheet("ru").crop((124, 558, 208, 642)).resize((52, 52), Image.LANCZOS)).astype(float) * 1.22
        x, y = rs.randint(290, W - 110), rs.randint(80, H - 130)
        g1, g2 = np.mgrid[0:52, 0:52]
        m = np.hypot(g1 - 26, g2 - 26) + rs.rand(52, 52) * 3 < 23
        can[y:y + 52, x:x + 52][m] = R[m]
    # 묘실: 돌판이 빠진 흙 자리
    if z.get("soil"):
        n = noise(rs, 110) + noise(rs, 30) * 0.5
        M = n > z["soil"] if z["soil"] < .5 else n > 1 - z["soil"] - .2
        lay(can, M, soil, None, SHC[kind])
    if z.get("crk"):
        lay(can, noise(rs, 120) + noise(rs, 26) * .4 > z["crk"], quilt("crack", rs), None, SHC[kind])
    # 큰 얼룩으로 단조로움 덜기
    can *= (1 + noise(rs, 210) * 0.05 + noise(rs, 70) * 0.03)[..., None]
    can *= tone
    nz = noise(rs, 46) * 9 + noise(rs, 13) * 3.4
    # 흙 마당 · 야영지 바닥 (가장자리 들쭉날쭉)
    dt = quilt(dirt, rs) * (1.18 if kind == "ruin" else 1.0)
    dt *= tone ** (0.5 if kind == "slime" else 1.0)
    if kind == "crypt":
        dt = dt * np.array([1.0, 1.02, 1.1]) * 1.02
    M = np.zeros((H, W), bool)
    ox = 0 if kind == "slime" else 32
    for cx, cy, rx, ry in [(118, 400, 100, 96), (118, 545, 92, 84), (120, 690, 98, 90), (112, 850, 90, 92)]:
        M |= (np.hypot((XX - cx - ox) / rx, (YY - cy) / ry) - 1) * min(rx, ry) + nz * 1.3 < 0
    for cx, cy, rx, ry in z.get("yard", []):
        M |= (np.hypot((XX - cx) / rx, (YY - cy) / ry) - 1) * min(rx, ry) + nz * 1.3 < 0
    pave = z.get("pave")
    PM = np.zeros((H, W), bool)
    PD = np.full((H, W), 1e9)
    for pts in z["path"]:
        C = curve(pts)
        ex, ey = pts[-1]
        hub = [(a, b) for a, b, *_ in KEEP[k] + z.get("yard", []) + [q[1:3] for q in z.get("plaza", [])]]
        if ex < 200 or any(np.hypot(ex - a, ey - b) < 60 for a, b in hub):
            D = seg_dist(C)
        else:  # 끝이 아무 데도 안 닿는 길은 점점 가늘어져 풀숲으로 사라짐
            m = len(C) - 9
            D = seg_dist(C[:m + 1])
            for i in range(m, len(C) - 1):
                D = np.minimum(D, seg_dist(C[i:i + 2]) + z["pw"] * 0.95 * (i - m + 1) / 9)
        PD = np.minimum(PD, D)
    if z["path"]:
        PM = PD + nz * (0.7 if not pave else 0.45) < z["pw"]
    if pave == "red":  # 붉은 벽돌 길: 흙길 위에 시트 벽돌을 군데군데
        lay(can, M | PM, dt, RIMC[kind] and np.array(RIMC[kind]) * tone, SHC[kind])
        b = np.asarray(sheet("sl").crop((514, 60, 610, 92)).resize((62, 21), Image.LANCZOS)).astype(float)
        bt = np.tile(b, (H // 21 + 1, W // 62 + 1, 1))[:H, :W]
        BM = ~M & (PD + nz * 0.5 < z["pw"] - 7) & (noise(rs, 40) + noise(rs, 12) * .5 > -0.35)
        lay(can, BM, bt, None, (96, 44, 34))
    elif pave:
        t2 = (flags(rs)[0] if pave == "flag" else quilt(pave, rs) * (1.0 if kind == "lava" else 1.25)) * tone
        lay(can, M, dt, None, SHC[kind])
        PM &= (noise(rs, 34) + noise(rs, 11) * .5 > -0.62) & ~M
        lay(can, PM, t2, None, SHC[kind])
    else:
        lay(can, M | PM, dt, RIMC[kind] and np.array(RIMC[kind]) * tone, SHC[kind])
    for pk, cx, cy, sc in z.get("plaza", []):
        a, d, r = plaza_img(pk, sc)
        n = a.shape[0]
        X, Y = round(cx - n / 2), round(cy - n / 2)
        nn = noise(rs, 26)[:n, :n] * 7 + noise(rs, 9)[:n, :n] * 3
        ring = np.zeros((H, W), bool)
        m = d + np.maximum(0, nn) < r - 1.5
        ring[Y:Y + n, X:X + n] = m
        sh = ndimage.binary_dilation(ring, iterations=3) & ~ring
        can[sh] = can[sh] * 0.45 + np.array(SHC[kind]) * 0.55
        full = np.zeros((H, W, 3))
        full[Y:Y + n, X:X + n] = a * (1.2 if pk in ("rune", "moss") else 1.0) * (tone ** 0.6)
        can[ring] = full[ring]
    # 연못: 흙 테 → 짙은 물가 → 물
    ponds = []
    WM = np.zeros((H, W), bool)
    if z.get("pond"):
        lava = kind == "lava"
        wt = quilt("lava" if lava else "water", rs, 14, False)
        wt = wt if lava else wt * np.array([.92, 1.02, 1.02]) if k == "sb" else wt * np.array([.95, 1.05, .98])
        if lava:  # 웅덩이 둘레: 금 간 용암 바닥이 번져 있고 주황 빛이 비침
            ck = quilt("crack", rs)
            E = np.full((H, W), 1e9)
            for cx, cy, rx, ry in z["pond"]:
                E = np.minimum(E, (np.hypot((XX - cx) / rx, (YY - cy) / ry) - 1) * min(rx, ry))
            lay(can, E + nz * 2.2 < 26, ck, None, SHC[kind])
            can += (np.clip(1 - E / 60, 0, 1) ** 2)[..., None] * np.array((92, 34, 6))
        for cx, cy, rx, ry in z["pond"]:
            e = (np.hypot((XX - cx) / rx, (YY - cy) / ry) - 1) * min(rx, ry) + nz * 0.8
            WM |= e < 0
            if lava:
                can[e < 6] = np.array((20, 14, 15))
            else:
                lay(can, e < 9, dt, np.array(RIMC[kind]) * tone, SHC[kind])
            ponds.append([cx, cy, rx - 5, ry - 5])
        up = WM & ~np.roll(WM, 9, 0)
        can[WM] = wt[WM]
        can[up] = can[up] * 0.55 + np.array((110, 24, 8) if kind == "lava" else (20, 44, 74)) * 0.45  # 윗기슭 그늘
        ln = WM & ~ndimage.binary_erosion(WM, iterations=2)
        can[ln] = can[ln] * 0.4 + np.array((255, 196, 84) if kind == "lava" else (170, 216, 232)) * 0.6
    # 둘레: 벽(묘지 · 유적) 또는 짙은 숲 그늘
    if kind in ("crypt", "ruin", "lava"):
        w = quilt(z.get("wall") or WALLK[kind], rs, 6, False) * (tone if kind == "ruin" else 1.0) * (0.92 if kind == "ruin" else 1.0)
        if kind == "lava" and not z.get("wall"):
            w = w * np.array((1.0, .82, .80))
        dd = np.minimum(np.minimum(XX, W - 1 - XX), np.minimum(YY, H - 1 - YY))
        wn = nz * 0.7 if kind == "ruin" or (kind == "lava" and not z.get("wall")) else 0
        WL = dd + wn < 31
        can[WL] = w[WL]
        lit = WL & ~np.roll(WL, -2, 0)
        can[lit] = can[lit] * 0.5 + 6
        s1 = ~WL & (ndimage.uniform_filter(np.roll(WL, 5, 0).astype(float), 9) > 0.02)
        can[s1] *= 0.66
    else:
        dd = np.minimum(np.minimum(XX, W - 1 - XX), np.minimum(YY, H - 1 - YY)).astype(float)
        can *= (0.72 + 0.28 * np.clip((dd + nz) / 60, 0, 1))[..., None]

    # ---------- 장식 ----------
    trees, dec, used = [], [], []
    keep = [(76, 400, 80), (300, 400, 85), (300, 660, 85), (400, 410, 40)] + [(x, y, r) for x, y, r in KEEP[k]]
    solidM = WM.copy()

    def ok(x, y, r, path=1.0, pond=6):
        if x < 285 or not (34 < y < H - 14) or x > W - 26:
            return False
        if any((x - a) ** 2 + (y - b) ** 2 < (r + c) ** 2 for a, b, c in keep):
            return False
        if any((x - a) ** 2 + (y - b) ** 2 < (r + c) ** 2 for a, b, c in used):
            return False
        if path and PD[int(y), int(x)] < z.get("pw", 0) + r * 0.45 * path:
            return False
        for cx, cy, rx, ry in ponds:
            if np.hypot((x - cx) / (rx + pond + r * 0.5), (y - cy) / (ry + pond + r * 0.5)) < 1:
                return False
        return True

    def put(nm, x, y):
        im, r = obj(nm), rad(nm)
        (dec if r == "D" else trees).append([int(x), int(y), nm] if r == "D" else [int(x), int(y), nm, r])

    for nm, x, y in z.get("fix", []):
        put(nm, x, y)
        used.append((x, y, 26 if rad(nm) == "D" else max(34, obj(nm).width * .55)))
    pz = [(cx, cy, 100 * sc * (1.25 if pk == "dark" else 1)) for pk, cx, cy, sc in z.get("plaza", [])]
    keep += pz
    # 둘레 나무/바위
    slot = []
    for x in range(300, W - 20, 66):
        slot += [(x, 52), (x, H - 14)]
    for y in range(110, H - 60, 70):
        slot.append((W - 34, y))
    if kind != "slime":
        slot += [(x, 52) for x in range(60, 290, 74)] + [(x, H - 14) for x in range(60, 290, 74)]
    else:
        slot += [(x, 44) for x in range(20, 200, 60)] + [(x, H - 12) for x in range(20, 200, 60)] + [(18, y) for y in (120, 200, 1000)]
    for x, y in slot:
        if rs.rand() < (0.1 if kind in ("slime", "forest") else 0.45):
            continue
        x, y = x + rs.randint(-13, 14), y + rs.randint(-7, 9)
        if any((x - a) ** 2 + (y - b) ** 2 < (c + 10) ** 2 for a, b, c in keep):
            continue
        nm = z["edge"][rs.randint(len(z["edge"]))]
        put(nm, x, y)
        used.append((x, y, 26))
    # 안쪽 무리: 큰 것 1~3 + 중간 1~3 (골고루 흩뿌리지 않고 모아서 → 사이가 넓어 싸우기 편함)
    c = t = 0
    while c < z["n"] and t < 5000:
        t += 1
        x, y = rs.randint(330, W - 90), rs.randint(110, H - 80)
        if not ok(x, y, 78):
            continue
        for j in range(rs.randint(1, 4)):
            a, r = rs.rand() * 6.28, (0 if j == 0 else rs.randint(54, 80))
            X, Y = x + np.cos(a) * r, y + np.sin(a) * r * 0.7
            if j == 0 or ok(X, Y, 20):
                put(z["big"][rs.randint(len(z["big"]))], X, Y)
        for j in range(rs.randint(1, 4)):
            a, r = rs.rand() * 6.28, rs.randint(34, 72)
            X, Y = x + np.cos(a) * r, y + np.sin(a) * r * 0.75
            if ok(X, Y, 14):
                put(z["med"][rs.randint(len(z["med"]))], X, Y)
        used.append((x, y, 78))
        c += 1
    # 물가 갈대
    for cx, cy, rx, ry in ponds if kind != "lava" else []:
        for a in np.arange(0, 6.28, 0.42 if z.get("shore") else 0.8):
            if rs.rand() < 0.35:
                continue
            a += rs.rand() * 0.2
            X, Y = cx + np.cos(a) * (rx + 13), cy + np.sin(a) * (ry + 15)
            if PD[int(np.clip(Y, 0, H - 1)), int(np.clip(X, 0, W - 1))] < z["pw"] + 14:
                continue
            put((z.get("shore") or ["gras", "stone4", "bush2"])[rs.randint(len(z.get("shore") or [1, 1, 1]))], X, Y)
    # 바닥 작은 장식: 꽃·풀은 무리 지어
    n = t = 0
    while n < z["nsm"] and t < 6000:
        t += 1
        x, y = rs.randint(270, W - 50), rs.randint(60, H - 40)
        nm = z["sm"][rs.randint(len(z["sm"]))]
        for j in range(rs.randint(1, 5) if kind == "slime" else rs.randint(1, 3)):
            X, Y = x + rs.randint(-30, 31), y + rs.randint(-20, 21)
            if not (36 < X < W - 36 and 40 < Y < H - 36) or WM[Y, X] or PD[Y, X] < z.get("pw", 0) + 3:
                continue
            if any((X - a) ** 2 + ((Y - 4 - b) * 1.3) ** 2 < 16 ** 2 for a, b, *_ in trees + dec):
                continue
            if any((X - a) ** 2 + (Y - b) ** 2 < (c * .9) ** 2 for a, b, c in pz + keep[:1] + [(q[0], q[1], q[2] * .6) for q in KEEP[k]]):
                continue
            put(nm, X, Y)
            n += 1
    # 바닥 장식은 바닥 그림에 바로 찍음 (그림 수 줄이기)
    for x, y, nm in sorted(dec, key=lambda q: q[1]):
        im = obj(nm)
        q = np.asarray(im).astype(float)
        X, Y = x - im.width // 2, y - im.height
        a, b, c2, d2 = max(0, X), max(0, Y), min(W, X + im.width), min(H, Y + im.height)
        if c2 <= a or d2 <= b:
            continue
        s = q[b - Y:d2 - Y, a - X:c2 - X]
        al = s[..., 3:] / 255
        can[b:d2, a:c2] = can[b:d2, a:c2] * (1 - al) + s[..., :3] * al
    # 장식 발밑 그늘
    for x, y, nm, r in trees:
        w = obj(nm).width * (0.30 if r else 0.36)
        X0, X1, Y0, Y1 = int(max(0, x - w - 2)), int(min(W, x + w + 2)), int(max(0, y - 8)), int(min(H, y + 10))
        if X1 <= X0 or Y1 <= Y0:
            continue
        yy, xx = np.mgrid[Y0:Y1, X0:X1]
        e = np.hypot((xx - x) / w, (yy - y - 1) / 6.5) < 1
        can[Y0:Y1, X0:X1][e] *= 0.74
    Image.fromarray(np.clip(can, 0, 255).astype(np.uint8)).save(os.path.join(ROOT, "img", "fd_%s_bg.webp" % k), quality=90, method=6)
    print(k, "장식", len(trees), "바닥", len(dec))
    return dict(o=sorted(trees, key=lambda q: q[1]), p=ponds)


def main():
    only = sys.argv[1:]
    f = os.path.join(ROOT, "js", "fd-data.js")
    data = json.loads(re.search(r"var FD_DATA = (\{.*\});", open(f).read()).group(1)) if only and os.path.exists(f) else {}
    todo = [z for z in Z if not only or z["k"] in only]
    with Pool(min(4, len(todo))) as p:
        for z, d in zip(todo, p.map(build, todo, 1)):
            data[z["k"]] = d
    names = sorted({o[2] for d in data.values() for o in d["o"]})
    for nm in [q for q in names if not q.startswith("lv_")]:
        obj(nm).quantize(colors=256, method=Image.FASTOCTREE).save(os.path.join(ROOT, "img", "fd_o_%s.png" % nm), optimize=True)
    with open(f, "w") as fp:
        fp.write("/* tools/build-old-fields.py가 만듦 — 직접 고치지 않음. 예전 사냥터 12곳: o = 장식 [x, y, 이름, 충돌 반지름] · p = 연못 [x, y, 가로, 세로 반지름] */\n")
        fp.write("// prettier-ignore\nvar FD_DATA = " + json.dumps(data, separators=(",", ":")) + ";\n")
    print("그림", len(names))


if __name__ == "__main__":
    main()
