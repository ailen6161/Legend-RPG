#!/usr/bin/env python3
"""산 6 · 바다 6 · 하늘섬 6 사냥터의 지형 만들기 (유저 2026.12.26 "그 뒷 사냥터 리모델링 해줘 하늘 섬이랑 산, 바다 지형 같은거").
  예전(build-dim-fields.py · build-sky-isles.py): 산 여섯 곳의 고원 자리가 같고, 바다는 타일 무늬가 되풀이되고, 하늘섬은 다 같은 초록 섬이었음.
  지금: 유저 시트만 잘라 구역마다 다른 지형을 그림. 그림은 1칸 도트, 물 · 구름이 보이는 곳은 투명하게 남겨 js/terrain.js가 밑에 움직이는 물 · 구름을 깖.
  결과: img/df_<구역>_bg.webp · img/sky_<구역>_bg.webp · img/df_o_t*.png · img/sky_o_t*.png · js/df-data.js · js/sky-data.js
실행: python3 tools/build-far-fields.py [구역 …]   (--pv 폴더: 게임 파일은 안 건드리고 미리보기만)
  공용 도구는 tools/far_lib.py. 숲 · 도서관 차원은 tools/build-new-dims.py 그대로."""
import json, os, re, sys
import numpy as np
from multiprocessing import Pool
from PIL import Image
from scipy import ndimage

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import far_lib as L
from far_lib import quilt, A, H, W, XX, YY, Field, shift, strip

# ---------- 공용 재료 ----------
GRASS = [("fo", (92, 8, 160, 74)), ("fa", (418, 92, 488, 154)), ("ro", (84, 86, 146, 146))]
GRASS2 = [("fo", (92, 8, 160, 74))]
DIRT = [("fo", (8, 8, 78, 76)), ("ro", (8, 86, 70, 146))]
GRAVEL = [("ro", (164, 8, 224, 66)), ("ro", (164, 86, 224, 146)), ("ro", (478, 8, 540, 66))]
STONE = [("fo", (180, 8, 248, 76))]
# prettier-ignore
W_FA = [("fa", 14, 108, [(14, 284), (40, 293), (60, 297), (85, 293), (108, 287)], 36), ("fa", 229, 312, [(229, 263), (245, 270), (262, 268), (285, 272), (300, 266), (312, 259)], 84),
        ("fa", 346, 415, [(346, 303), (365, 306), (390, 304), (415, 297)], 52), ("fa", 196, 310, [(196, 402), (240, 403), (290, 404), (310, 402)], 74), ("fa", 345, 452, [(345, 405), (380, 409), (420, 409), (452, 403)], 62)]
# prettier-ignore
W_RO = [("ro", 128, 272, [(128, 257), (150, 261), (200, 259), (240, 257), (272, 252)], 60), ("ro", 436, 560, [(436, 262), (470, 268), (520, 270), (560, 262)], 88),
        ("ro", 245, 392, [(245, 461), (275, 465), (320, 466), (345, 464), (392, 456)], 78), ("ro", 16, 116, [(16, 312), (50, 318), (90, 318), (116, 314)], 100), ("ro", 290, 420, [(290, 349), (330, 351), (380, 345), (420, 336)], 44)]
GREEN = [(52, 92, 44), (84, 134, 54), (146, 188, 78), (176, 206, 104)]


def woods(s, m, tint=(0.66, 0.74, 0.7)):
    """맵 가장자리 숲: 못 들어가는 곳. 바닥을 어둡게 하고 no에 넣음"""
    e = m & (s.z == 0)
    s.can[e] *= np.array(tint, np.float32)
    s.no |= e
    return e


def edge_band(s, l=70, r=70, t=0, b=80, amp=26):
    q = s.n(110, amp) + s.n(36, amp * 0.4)
    m = np.zeros((H, W), bool)
    if l:
        m |= XX < l + q
    if r:
        m |= XX > W - r + q
    if t:
        m |= YY < t + q
    if b:
        m |= YY > H - b + q
    return m


# 겹쳐 붙어 있어 따로 자른 것
L.PIECE.update({
    "fire": ("fo", (784, 664, 870, 738), None)
})


def ground_grass(s, tone=(0.9, 0.98, 0.9), lo=0.1):
    g = s.mat(GRASS, tone=tone, lo=lo, con=0.9)
    s.can[:] = g
    return g


def camp(s, tex, edge, items, shape=((228, 832, 196, 292),), rough=(12, 8, 3), soft=()):
    """야영지 바닥 + 세간. 귀환 포탈 (143, 832) · 도착 (156, 988) · 퀘스트 NPC (384, 832) 둘레는 비움"""
    m = (s.blob(*shape) + s.rough(*rough)) < 0
    s.lay(m, tex, **edge)
    s.camp = m
    for nm, x, y in items:
        s.put(nm, x, y, nm not in soft)
    return m


def mw():
    """바위 멧돼지 숲: 폭포 못에서 내려오는 냇물 · 소나무 숲 · 흙길 · 동쪽 언덕"""
    s = Field("mw", 601)
    fx = 1190  # 폭포
    wob = s.n(170, 30) + s.n(48, 10)
    dip = np.exp(-(((XX - fx) / 150) ** 4))
    r1 = 214 + wob * (1 - dip) + 64 * np.exp(-(((XX - 560) / 240) ** 2)) + 30 * dip
    r2 = 108 + (s.n(150, 22) + s.n(40, 8)) * (1 - dip) + 14 * dip
    mesa = s.blob((1720, 640, 268, 172), (1880, 560, 200, 150), (1560, 700, 130, 96)) + s.rough(9, 6, 2)
    sw = s.blob((800, 1330, 214, 92), (940, 1300, 130, 84)) + s.rough(8, 5, 2)
    s.z[(YY < r1) | (mesa < 0) | (sw < 0)] = 1
    s.z[YY < r2] = 2
    s.tidy()
    top1 = int(np.nonzero(s.z[:300, fx] >= 1)[0].max()) + 1
    top2 = int(np.nonzero(s.z[:200, fx] >= 2)[0].max()) + 1
    F1, F2 = 80, 64
    # 물
    py = top1 + F1
    pool = s.blob((fx, py + 34, 128, 58), (fx + 66, py + 54, 84, 46)) + s.n(40, 5) + s.n(12, 2)
    st = s.dist([(fx + 20, py + 60), (1180, 540), (1270, 670), (1240, 830), (1130, 960), (1190, 1130), (1330, 1260), (1330, 1420), (1420, 1560), (1420, 1700)]) + s.n(60, 8) + s.n(17, 3)
    deep = (pool < 0) & (YY > py - 6) & (s.z <= 0)
    shal = (st < 42) & (s.z == 0) & ~deep & (YY > py + 40)
    s.z[deep] = -1
    up = np.abs(XX - fx) + s.n(30, 5) + s.n(9, 2)
    shelf = ((up < 40) & (YY >= top2 + F2 - 8) & (YY < top1 + 2)) | ((up < 33) & (YY < top2 + 2))
    # 바닥
    g = ground_grass(s)
    s.can[s.z >= 1] *= np.array([1.08, 1.07, 0.98], np.float32)
    s.blades(np.clip(s.n(64) * 0.5 + 0.2, 0, 1), GREEN, (9000, 12000, 11000, 4000))
    dirt = s.mat(DIRT, lo=0.06, con=0.9, tone=(1.0, 0.97, 0.92))
    rd = s.dist([(380, 840), (560, 820), (760, 880), (960, 830), (1130, 760), (1280, 790), (1480, 930), (1640, 990), (1710, 930)], [(760, 880), (800, 700), (960, 560), (1080, 470)], [(1480, 930), (1600, 1120), (1560, 1330), (1700, 1460)], [(760, 880), (690, 1060), (700, 1300), (760, 1500), (860, 1530)]) + s.rough(6, 5, 3)
    road = (rd < 26) & (s.z == 0) & ~shal
    s.soft |= (rd < 54) | (st < 70)
    ed = dict(edge=(104, 82, 50), rim=(150, 182, 84))
    s.lay(road, dirt, **ed)
    items = [("fo13", 190, 672), ("fire", 262, 1040), ("fo10", 404, 742), ("fa40", 336, 700), ("fo17", 80, 1078), ("fo33", 128, 1100), ("fo21", 352, 1108), ("fo14", 300, 640)]
    camp(s, dirt, ed, items)
    road |= s.camp
    s.specks(road, 2600)
    e = np.abs(ndimage.gaussian_filter(road.astype(np.float32), 4) - 0.5) < 0.42
    s.blades(e * 0.42 * (s.z == 0), GREEN[1:3], (9000, 6000), (3, 7))
    peb = s.mat(GRAVEL, lo=0.04, con=1.0, tone=(0.96, 1.0, 0.98))
    bank = ((st < 56 + s.n(14, 5)) | (pool < 16)) & (s.z == 0) & ~shal
    s.lay(bank, peb, edge=(78, 84, 66), rim=(140, 176, 86))
    s.steps(1, 1700, 118, F1)
    s.steps(1, 850, 112, F1)
    rock = strip(W_FA, s.rs, F=96, deep=[W_FA[1], W_FA[3]])
    s.cliffs(rock, {1: F1, 2: F2, 0: 12})
    s.fringe(1, GREEN[1:4])
    s.fringe(2, GREEN[1:4])
    s.draw_steps(peb * np.array([0.98, 0.95, 0.86], np.float32), rock, ["fo48", "ro38", "ro37", "ro26", "ro48", "ro24"])
    s.water((s.z == -1) | shelf, shal, bed=peb * np.array([0.8, 0.92, 0.95], np.float32))
    s.fall(fx, 62, top2, top2 + F2 - 2)
    s.fall(fx, 70, top1, top1 + F1)
    w = woods(s, edge_band(s, 70, 64, 0, 84) & ~road & ~shal & ((XX > 470) | (YY < 500) | (YY > 1170)))
    fir = ["fa29", "fa2", "fo0", "le11", "le12", "le13", "le14", "fo0f", "fa29f", "le12f"]
    small = ["fo2", "fo1", "ro11", "fa43", "fa4"]
    s.soft[:480, :430] = False
    s.soft[1190:, :430] = False
    near = ndimage.uniform_filter(w.astype(np.float32), 25)
    s.grove((near > 0.25) * 1.0, fir + fir + small, 120, -14, wild=True)
    s.grove((near > 0.05) * (near < 0.7) * 1.0, ["fa31", "fa45", "fa24", "fa13", "fa23", "fo8", "fo6"], 46, -8, soft=("fa31", "fa45", "fa24", "fa13", "fa23"), wild=True)
    s.grove((s.z >= 1) & (YY < 330), fir + small, 46, -8, wild=True)
    s.grove(np.clip(s.n(130) - 0.7, 0, 1) * (s.z >= 0) * (YY > 300), fir + fir + small, 26, -6)
    s.grove(np.clip(s.n(150) * 0.9 - 0.6, 0, 1) * (s.z >= 0), ["fa21", "fa10", "fa12", "ro12", "ro31", "ro45", "le41"], 14, 20)
    s.grove(np.clip(s.n(90) - 0.3, 0, 1) * (s.z >= 0), ["fa31", "fa45", "fa24", "fa13", "fa44", "fo23", "fa7", "fa8"], 26, 10, soft=("fa31", "fa45", "fa24", "fa13", "fa44", "fo23", "fa7", "fa8"))
    s.sow(np.clip(s.n(110) * 0.8 + 0.1, 0, 1) * ~road, ["fa15", "fa16", "fa37", "fa49", "fa26", "fa18", "fo7", "fo5", "fo37", "fa19"], 110)
    s.sow(np.clip(1 - np.abs(st - 52) / 20, 0, 1), ["fo48", "fo47", "ro38", "ro37", "ro26", "ro48"], 40, gap=30)
    return s



# prettier-ignore
W_MI = [("mi", 62, 250, [(62, 575), (85, 587), (110, 585), (130, 577), (180, 578), (215, 565), (250, 553)], 84), ("mi", 472, 618, [(472, 472), (500, 485), (540, 490), (580, 478), (618, 466)], 78),
        ("mi", 92, 232, [(92, 342), (110, 355), (150, 346), (180, 333), (232, 325)], 72), ("mi", 342, 426, [(342, 405), (370, 412), (426, 395)], 66), ("mi", 404, 620, [(404, 264), (420, 281), (470, 268), (500, 268), (530, 282), (560, 282), (600, 268), (620, 258)], 46)]
MI_PUR = [("mi", (128, 12, 218, 102)), ("mi", (384, 128, 440, 206))]
MI_ORA = [("mi", (18, 12, 108, 102)), ("mi", (244, 124, 330, 210))]
MI_GRA = [("mi", (476, 126, 556, 208)), ("mi", (470, 40, 520, 100))]


def mk():
    """산양 수인 협곡: 마른 바위 고원을 가르는 깊은 협곡, 바닥에 강. 땅 목 세 곳으로 건넘"""
    s = Field("mk", 702)
    # 협곡
    c = s.dist([(470, 1700), (610, 1480), (820, 1370), (1120, 1330), (1400, 1240), (1700, 1200), (2120, 1100)]) + s.rough(14, 7, 2.5)
    nk = s.n(70, 16) + s.n(24, 6) + s.n(9, 2)
    neck = np.minimum.reduce([np.abs(XX - 905 + (YY - 1330) * 0.25), np.abs(XX - 1385 + (YY - 1330) * -0.2), np.abs(XX - 1850 + (YY - 1200) * 0.2)]) + nk
    # 절벽
    r1 = 176 + s.n(200, 26) + s.n(50, 10) + 80 * np.exp(-(((XX - 700) / 260) ** 2)) + 50 * np.exp(-(((XX - 1960) / 160) ** 2))
    m1 = s.blob((1500, 560, 300, 150), (1720, 640, 190, 130), (1330, 640, 150, 90)) + s.rough(10, 7, 2)
    m2 = s.blob((760, 610, 140, 76), (860, 580, 90, 60)) + s.rough(7, 5, 2)
    s.z[(YY < r1) | (m1 < 0) | (m2 < 0)] = 1
    s.z[(YY < r1 - 120 + s.n(60, 12))] = 2
    s.z[(s.blob((1560, 500, 150, 62)) + s.rough(7, 5, 2) < 0)] = 2
    s.z[(c < 100) & (neck > 66) & (s.z == 0)] = -1
    s.tidy()
    F0, F1, F2 = 118, 84, 58
    base = s.mat([("ro", (8, 8, 70, 66)), ("fo", (270, 90, 340, 156))], tone=(1.0, 0.97, 0.9), lo=0.09, con=0.85)
    s.can[:] = base
    gv = s.mat(GRAVEL, lo=0.05, con=0.95, tone=(1.0, 0.98, 0.95))
    gn = s.n(130) + s.n(36, 0.5) + s.n(10, 0.2)
    s.lay((gn > 0.75) & (s.z >= 0), gv, edge=(120, 108, 96), rim=(196, 184, 150))
    gr = s.mat([("ro", (84, 86, 146, 146))], tone=(1.0, 0.86, 0.86), lo=0.08, con=0.75)
    gm = (s.n(160) + s.n(44, 0.5) + s.n(11, 0.25) > 1.15) & (s.z >= 0)
    s.can[gm] = gr[gm] * 0.7 + s.can[gm] * 0.3
    s.blades(ndimage.gaussian_filter(gm.astype(np.float32), 5) * 0.55, [(98, 100, 56), (138, 136, 74), (176, 170, 100)], (7000, 8000, 5000))
    s.can[s.z >= 1] *= np.array([1.05, 1.05, 1.03], np.float32)
    path = s.mat(DIRT, lo=0.05, con=0.8, tone=(0.9, 0.87, 0.86))
    rd = s.dist([(380, 840), (600, 860), (900, 830), (1160, 860), (1400, 900), (1700, 930), (1900, 960)], [(900, 830), (930, 1100), (905, 1330), (920, 1500)], [(1400, 900), (1420, 1100), (1390, 1260), (1400, 1450)], [(1900, 960), (1860, 1180), (1840, 1420)], [(920, 1500), (1180, 1500), (1400, 1450), (1640, 1500), (1840, 1420)], [(600, 860), (600, 620), (700, 470), (980, 430)]) + s.rough(7, 5, 3)
    road = (rd < 25) & (s.z == 0)
    s.soft |= rd < 60
    ed = dict(edge=(128, 98, 66), rim=(210, 198, 166))
    s.lay(road, path, **ed)
    camp(s, path, ed, [("fo13", 190, 672), ("fire", 262, 1040), ("ro28", 404, 742), ("le18", 330, 690), ("fo17", 80, 1078), ("fo33", 128, 1100), ("ro15", 352, 1100)])
    s.specks((s.z >= 0), 9000)
    s.steps(1, 1560, 128, F1)
    s.steps(1, 1330, 110, F1)
    s.steps(1, 780, 108, F1)
    rock = strip(W_RO, s.rs, F=130, deep=[W_RO[1], W_RO[3], W_RO[2]])
    s.cliffs(rock, {0: F0, 1: F1, 2: F2}, fade=(34, 40, 66))
    s.fringe(1, [(112, 118, 60), (150, 150, 80)], 0.5, (2, 5))
    s.abyss((26, 40, 74), 128)
    s.draw_steps(base * np.array([0.98, 0.98, 1.0], np.float32), rock, ["ro38", "ro37", "ro26", "ro48", "ro24"])
    w = woods(s, edge_band(s, 56, 40, 0, 40) & ~road & (s.z == 0) & ((XX > 470) | (YY < 500) | (YY > 1170)))
    pil = ["ro2", "ro6", "ro9", "ro12", "ro29", "ro43", "ro45", "ro44", "ro23", "ro40", "ro22"]
    s.soft[:480, :430] = s.soft[1190:, :430] = False
    near = ndimage.uniform_filter(w.astype(np.float32), 25)
    s.grove((near > 0.2) * 1.0, pil, 46, -6, wild=True)
    s.grove((s.z >= 1) & (YY < 330), pil + ["ro0", "ro11", "ro14", "ro25"], 30, 0, wild=True)
    s.put("ro5", 1130, int(np.nonzero(s.face[:480, 1130])[0].max()) + 26)
    s.grove(np.clip(s.n(120) - 0.7, 0, 1) * (s.z >= 0) * (YY > 300), pil, 16, 14)
    s.grove(np.clip(s.n(120) - 0.6, 0, 1) * (s.z >= 0), ["ro25", "fa35", "ro11", "ro14", "ro13", "ro10"], 14, 18)
    s.grove(np.clip(s.n(90) - 0.4, 0, 1) * (s.z >= 0), ["ro8", "ro49", "ro50", "ro32", "ro13", "ro8"], 22, 14, soft=("ro8", "ro49", "ro50", "ro32"))
    s.sow(np.clip(s.n(110) * 0.8 + 0.1, 0, 1) * ~road * ~s.camp, ["ro38", "ro37", "ro26", "ro48", "ro24", "ro47", "ro42", "ro30", "ro52", "ro36", "ro50", "ro32"], 130)
    return s


def mg():
    """고블린 폐광: 바위 속을 파낸 굴 여럿이 이어짐. 광차 길 · 수정 · 등불"""
    s = Field("mg", 703)
    fl = np.minimum.reduce([
        s.blob((220, 832, 250, 340), (700, 830, 330, 290), (1140, 820, 360, 280)),
        s.blob((820, 400, 380, 220), (1240, 350, 360, 180), (560, 500, 200, 160)),
        s.blob((1700, 450, 330, 280), (1740, 780, 300, 250)),
        s.blob((760, 1330, 400, 230), (1160, 1390, 380, 200), (520, 1290, 220, 170)),
        s.blob((1660, 1240, 370, 280), (1780, 1430, 250, 150)),
        s.dist([(420, 840), (760, 830), (1200, 820), (1540, 700), (1720, 520)], [(700, 460), (780, 640), (760, 900), (780, 1340)], [(1250, 380), (1480, 420), (1700, 460)], [(1100, 1400), (1400, 1360), (1660, 1240), (1760, 1000), (1760, 760)], [(1190, 800), (1200, 1100), (1170, 1390)]) - 120,
    ])
    fl = fl + s.rough(16, 8, 3)
    # 굴 가운데 남은 바위 기둥
    fl = np.maximum(fl, -(s.blob((980, 1080, 92, 44), (1440, 1040, 110, 56), (560, 700, 60, 40), (1000, 560, 66, 38), (1420, 620, 74, 40)) + s.rough(6, 5, 2)))
    plat = s.blob((1140, 690, 170, 74), (1260, 720, 100, 56)) + s.rough(6, 4, 2)
    plat2 = s.blob((1700, 1330, 170, 78)) + s.rough(6, 4, 2)
    roof = fl > 0
    s.z[roof] = 1
    s.z[(plat < 0) | (plat2 < 0)] = 1
    s.tidy()
    roof &= s.z == 1
    F1 = 88
    s.can[:] = s.mat(MI_PUR, tone=(1.0, 0.98, 1.0), lo=0.1, con=1.05)
    og = s.mat(MI_ORA, tone=(0.92, 0.92, 0.94), lo=0.08, con=1.0)
    gm = (s.n(150) + s.n(40, 0.5) + s.n(10, 0.22) > 0.55) | ((plat < 0) | (plat2 < 0))
    s.lay(gm, og, edge=(62, 44, 50), rim=(120, 96, 106))
    gg = s.mat(MI_GRA, lo=0.06, con=1.0)
    s.lay((s.n(110) + s.n(26, 0.5) + s.n(8, 0.3) > 1.2) & (s.z == 0), gg, edge=(58, 46, 54))
    s.can[(plat < 0) | (plat2 < 0)] *= 1.1
    rl = [[(330, 1180), (420, 980), (640, 900), (900, 900), (1090, 940), (1240, 950), (1460, 830), (1620, 640), (1760, 560), (1960, 380)], [(640, 900), (720, 1100), (840, 1240), (1100, 1330), (1360, 1420), (1560, 1500)], [(900, 900), (830, 740), (760, 560), (820, 420), (1060, 360), (1240, 300)]]
    s.rail(rl[0], on=~roof)
    s.rail(rl[1], on=~roof)
    s.rail(rl[2], on=~roof)
    rd = s.dist(*rl)
    s.soft |= rd < 44
    camp(s, og, dict(edge=(62, 44, 50), rim=(120, 96, 106)), [("mi24", 200, 640), ("fire", 256, 1040), ("mi32", 404, 748), ("mi39", 90, 700), ("mi16", 86, 1080), ("mi40", 330, 1092), ("mi42", 300, 660)], shape=((228, 832, 170, 262),))
    s.specks(~roof, 9000, 1.3, 0.6)
    s.steps(1, 1180, 112, F1, yhint=760)
    s.steps(1, 1700, 112, F1, yhint=1400)
    rock = strip(W_MI, s.rs, F=100, deep=[W_MI[0], W_MI[1]], con=1.05)
    s.cliffs(rock, {1: F1}, ao=22, rimc=1.2, sidec=(18, 14, 24))
    # 바위 속: 어둡게, 굴 가장자리 턱만 밝게
    d = L.up2(ndimage.distance_transform_edt(roof[::2, ::2]) * 2)
    k = np.clip(1 - d / 34, 0, 1) ** 1.3
    k = np.round(k * 7 + s.n(5, 0.4)) / 7
    rk = np.array([25, 21, 34], np.float32) * (1 + np.round(np.clip(s.n(60) + s.n(18, 0.5), -1.5, 1.5) * 2) / 2 * 0.14)[..., None]
    tone = rk * (1 - k[..., None]) + s.can * np.array([0.8, 0.76, 0.84], np.float32) * k[..., None]
    q = roof & ~s.stair & ~s.face
    s.can[q] = tone[q]
    s.no |= roof
    s.draw_steps(og * 1.05, rock, ["mi11", "mi5"])
    pil = ["mi4", "mi9", "mi33", "mi12", "mi36", "mi5"]
    crys = ["mc0", "mc1", "mc2", "mc3", "mc2", "mi10", "mi6", "mi29", "mi28"]
    wall = ndimage.uniform_filter(s.no.astype(np.float32), 61)
    free = (s.z == 0) & (wall > 0.12)
    s.grove(free * 1.0 * (rd > 60), crys, 24, 16)
    s.grove(free * 1.0 * (rd > 50), pil, 24, 4)
    s.grove(free * 1.0, ["mi37", "mi3", "mi38", "mi39", "mi41", "mi14", "mi34", "mi40", "mi42", "mi16"], 18, 24)
    for x, y in ((620, 790), (1000, 860), (1420, 800), (860, 330), (1560, 560), (720, 1270), (1180, 1300), (1560, 1180), (1860, 1090), (1880, 620), (1360, 330)):
        nm = ["mi32", "mi35"][s.rs.randint(2)]
        for _ in range(80):
            a, b = x + s.rs.randint(-80, 81), y + s.rs.randint(-70, 71)
            if s.fits(nm, a, b, 34) and rd[b, a] > 40:
                s.put(nm, a, b)
                break
    s.sow(np.clip(s.n(110) * 0.8 + 0.2, 0, 1) * (s.z == 0) * (rd > 26) * ~s.camp, ["mi11", "mi5", "mi36", "mi11", "mi12", "mi11", "mi31"], 70, gap=50)
    s.dark = 1
    return s


# 눈: 유저가 말한 본보기 그림(mtn-tiles-snow-b)의 절벽
# prettier-ignore
W_NB = [("nb", 445, 575, [(445, 708), (500, 708), (575, 708)], 82), ("nb", 108, 252, [(108, 346), (180, 350), (252, 338)], 60), ("nb", 245, 415, [(245, 738), (300, 746), (350, 751), (415, 742)], 78),
        ("nb", 822, 960, [(822, 250), (900, 252), (960, 250)], 40), ("nb", 440, 545, [(440, 874), (545, 874)], 86), ("nb", 110, 390, [(110, 932), (150, 943), (300, 948), (390, 943)], 44)]
SNOW = [("nb", (1131, 108, 1207, 180)), ("nb", (480, 360, 560, 440))]
SNOW2 = [("nc", (738, 12, 802, 74))]
ICE = [("nc", (1004, 12, 1058, 76))]
FROST = [("nc", (834, 94, 896, 142)), ("nb", (1240, 120, 1296, 176))]


def snow_floor(s, tone=(1, 1, 1), mix=0.5, amt=1.0):
    """눈밭: 하얀 눈 + 살짝 푸른 서리 얼룩 + 눈 언덕 그늘"""
    b = s.mat(SNOW, lo=0.03, con=1.2, tone=tone, flat=18, col=30)
    f = s.mat(FROST, lo=0.03, con=0.7, tone=(tone[0] * 0.98, tone[1] * 0.99, tone[2]), col=30) * mix + b * (1 - mix)
    q = s.n(120) + s.n(34, 0.6) + s.n(9, 0.3) + (amt - 1)
    s.can[:] = b
    m = q > 1.0
    s.can[m] = f[m]
    m = (q > 0.85) & (q <= 1.0) & (s.rs.rand(H, W) < 0.5)
    s.can[m] = f[m]
    for c, a in ((74, 0.9), (52, 0.94)):
        d = s.n(c) + s.n(c / 3.5, 0.4) > 0.7
        m = d & ~shift(d, 0, 4)
        s.can[m] *= np.array([a, a + 0.03, a + 0.08], np.float32)
        m = d & ~shift(d, 0, -3)
        s.can[m] = np.minimum(255, s.can[m] * 1.03 + 2)
    return b


def snow_path(s, tone):
    """밟아 다져진 눈길"""
    p = s.mat(SNOW, lo=0.04, con=1.5, tone=tone, flat=14, col=26)
    return p


def my():
    """설인의 설원: 유저 본보기 그림처럼 층진 눈 고원. 넓은 위층과 아래 눈밭, 언 연못"""
    s = Field("my", 704)
    e1 = 560 + s.n(210, 46) + s.n(60, 14) + s.n(20, 4) + 60 * np.sin(XX / 260) - 150 * np.exp(-(((XX - 700) / 190) ** 2)) + 120 * np.exp(-(((XX - 1640) / 260) ** 2))
    hi = (YY < e1) & (XX > 560 + s.n(100, 24) + s.n(24, 6))
    r2 = 170 + s.n(180, 34) + s.n(50, 11) + 60 * np.exp(-(((XX - 1150) / 160) ** 2))
    sw = s.blob((900, 1350, 230, 96), (1040, 1310, 130, 80)) + s.rough(9, 6, 2)
    se = s.blob((1760, 1330, 200, 100)) + s.rough(9, 6, 2)
    s.z[hi | (YY < r2 + 60) | (sw < 0) | (se < 0)] = 1
    s.z[YY < r2] = 2
    s.z[(s.blob((1870, 420, 160, 110)) + s.rough(9, 6, 2)) < 0] = 2
    s.tidy()
    F1, F2 = 80, 66
    b = snow_floor(s)
    s.can[s.z == 0] *= np.array([0.93, 0.95, 0.985], np.float32)
    # 언 연못
    pond = s.blob((1320, 1010, 190, 80), (1450, 1040, 120, 64)) + s.rough(10, 7, 2.5)
    pd2 = s.blob((1240, 380, 120, 44)) + s.rough(7, 5, 2)
    ice = s.mat(ICE, lo=0.05, con=0.85, tone=(0.98, 1.0, 1.0))
    m = ((pond < 0) & (s.z == 0)) | ((pd2 < 0) & (s.z == 1))
    s.lay(m, ice, edge=(120, 164, 214), rim=(250, 252, 255))
    s.soft |= ndimage.binary_dilation(m[::2, ::2], iterations=8).repeat(2, 0).repeat(2, 1)
    rim = ((pond < 9) & (pond >= 0) & (s.z == 0)) | ((pd2 < 7) & (pd2 >= 0) & (s.z == 1))
    s.can[rim] = np.minimum(255, s.can[rim] * 1.06 + 6)
    # 발자국 난 눈길
    path = snow_path(s, (0.84, 0.87, 0.95))
    rd = s.dist([(380, 840), (600, 800), (860, 830), (1080, 870), (1300, 860), (1600, 900), (1860, 940)], [(860, 830), (880, 700)], [(1080, 870), (1040, 1130), (780, 1180), (640, 1320), (700, 1500)], [(1600, 900), (1560, 1130), (1500, 1330), (1320, 1500)]) + s.rough(7, 5, 3)
    road = (rd < 24) & (s.z == 0) & ~m
    s.soft |= rd < 56
    ed = dict(edge=(168, 184, 220), rim=(246, 249, 255))
    s.lay(road, path, **ed)
    camp(s, path, ed, [("na49", 262, 1030), ("na34", 404, 742), ("nb27", 330, 1098), ("nb23", 92, 720), ("nb25", 62, 1080), ("nb30", 130, 1106), ("na23", 90, 660), ("nb29", 214, 668)])
    xs = [(880, None), (1380, None), (1830, 700)]
    for x, h in xs:
        s.steps(1, x, 132, F1, yhint=h or 640)
    s.steps(1, 920, 112, F1, yhint=1420)
    s.steps(1, 1760, 112, F1, yhint=1400)
    rock = strip(W_NB, s.rs, F=96, deep=[W_NB[0], W_NB[4], W_NB[2]])
    s.cliffs(rock, {1: F1, 2: F2}, rimc=1.02, sidec=(70, 74, 104))
    s.draw_steps(b * np.array([0.97, 0.98, 1.0], np.float32), rock, ["nb8", "na66", "na15", "na63"], dark=(60, 62, 88), k=0.36)
    w = woods(s, edge_band(s, 60, 54, 0, 78) & ~road & (s.z == 0) & ((XX > 470) | (YY < 500) | (YY > 1170)), (0.8, 0.85, 0.94))
    fir = ["na22", "na25", "nb11", "nb14", "nb12", "nc38", "na22f", "nb11f"]
    s.soft[:480, :430] = s.soft[1190:, :430] = False
    near = ndimage.uniform_filter(w.astype(np.float32), 25)
    s.grove((near > 0.25) * 1.0, fir, 90, -12, wild=True)
    s.grove((near > 0.05) * (near < 0.6) * 1.0, ["nb10", "nb13", "nb16", "nb24", "nb18", "nb1", "nb31"], 26, -4, soft=("nb16",), wild=True)
    s.grove((s.z >= 1) & (YY < 200), fir + ["na60", "na29", "nb4", "nb26"], 40, -4, wild=True)
    s.grove((s.z == 2) & (YY > 200), ["snpk", "nb4", "nb26", "nb11", "na5"], 6, 0, wild=True)
    s.grove(np.clip(s.n(130) - 0.75, 0, 1) * (s.z >= 0) * (YY > 260), fir, 20, -4)
    s.grove(np.clip(s.n(130) - 0.7, 0, 1) * (s.z >= 0) * (YY > 230), ["nb4", "nb1", "nb31", "nb26", "na60", "na51", "na39", "nb5"], 18, 16)
    s.grove(np.clip(s.n(100) - 0.5, 0, 1) * (s.z >= 0), ["nb13", "nb24", "nb18", "nb16", "na64", "nb9", "na19"], 22, 14, soft=("nb16", "nb24", "nb18", "na64"))
    s.soft[:] = False
    s.grove(np.clip(1 - np.abs(pond - 30) / 16, 0, 1) * (s.z == 0), ["na62", "na24", "nb2", "nb0", "na61"], 7, 26)
    s.sow(np.clip(s.n(110) * 0.8 + 0.1, 0, 1) * ~road * ~s.camp * ~m, ["nb8", "nb15", "nb7", "na14", "na15", "na63", "na66", "na16", "nb6"], 90, gap=22)
    return s


# prettier-ignore
W_NA = [("na", 372, 530, [(372, 466), (400, 478), (450, 480), (500, 476), (530, 462)], 52), ("na", 614, 700, [(614, 330), (655, 336), (700, 328)], 52), ("nc", 920, 1002, [(920, 176), (960, 186), (1002, 176)], 56),
        ("nc", 1022, 1108, [(1022, 176), (1060, 188), (1108, 172)], 56), ("na", 196, 338, [(196, 310), (240, 322), (290, 322), (338, 306)], 42), ("na", 372, 505, [(372, 128), (430, 138), (480, 136), (505, 130)], 62)]


def ms():
    """서리 거미 둥지: 빙하 틈. 높은 얼음벽 사이 얼어붙은 강, 푸른 수정 무리와 얼음굴"""
    s = Field("ms", 705)
    fl = np.minimum.reduce([
        s.blob((220, 832, 250, 340), (700, 800, 370, 320), (1160, 860, 380, 300)),
        s.blob((800, 380, 370, 220), (1230, 340, 340, 190)),
        s.blob((1620, 540, 410, 330), (1720, 940, 320, 270)),
        s.blob((640, 1330, 350, 230), (1080, 1400, 400, 200)),
        s.blob((1620, 1360, 410, 230)),
        s.dist([(420, 840), (1200, 850), (1700, 700)], [(820, 400), (780, 800), (680, 1300)], [(1200, 360), (1450, 420), (1640, 540)], [(700, 1340), (1100, 1400), (1600, 1350), (1720, 950)]) - 130,
    ]) + s.rough(18, 9, 3)
    fl = np.maximum(fl, -(s.blob((900, 1130, 130, 50), (1400, 1130, 120, 56), (1420, 660, 80, 40), (560, 600, 66, 36)) + s.rough(7, 5, 2)))
    plat = s.blob((980, 640, 190, 84), (1110, 620, 110, 62)) + s.rough(7, 5, 2)
    pl2 = s.blob((1690, 1280, 170, 82)) + s.rough(7, 5, 2)
    roof = fl > 0
    s.z[roof | (plat < 0) | (pl2 < 0)] = 1
    s.tidy()
    roof &= s.z == 1
    F1 = 96
    b = snow_floor(s, (0.86, 0.92, 1.0), 0.7, 1.2)
    s.can[s.z == 0] *= np.array([0.86, 0.91, 0.98], np.float32)
    rv = s.dist([(440, 1010), (700, 960), (960, 990), (1240, 1040), (1480, 920), (1620, 760), (1760, 560), (1960, 420)], [(1240, 1040), (1230, 1240), (1120, 1420), (820, 1440), (560, 1360)]) + s.n(70, 14) + s.n(20, 6) + s.n(7, 2)
    ice = s.mat(ICE, lo=0.07, con=0.9, tone=(0.86, 0.94, 0.98))
    m = (rv < 48) & (s.z == 0)
    s.lay(m, ice, edge=(70, 116, 176), rim=(214, 232, 252))
    q = (rv >= 48) & (rv < 57) & (s.z == 0)
    s.can[q] = np.minimum(255, s.can[q] * 1.1 + 4)
    s.soft |= rv < 40
    path = snow_path(s, (0.7, 0.77, 0.9))
    camp(s, path, dict(edge=(110, 134, 180), rim=(210, 224, 246)), [("nc45", 262, 1030), ("nc30", 404, 742), ("nc27", 330, 1094), ("nc36", 92, 730), ("nc35", 66, 1070), ("nc37", 130, 1092), ("nc28", 96, 664)], shape=((228, 832, 176, 266),))
    s.steps(1, 1020, 116, F1, yhint=700)
    s.steps(1, 1690, 112, F1, yhint=1360)
    rock = strip(W_NA, s.rs, F=110, deep=[W_NA[2], W_NA[3], W_NA[5]], tone=(0.86, 0.96, 1.12))
    s.cliffs(rock, {1: F1}, ao=22, rimc=1.02, sidec=(40, 56, 100))
    s.draw_steps(b * np.array([0.98, 1.0, 1.0], np.float32), rock, ["nc53", "nc48", "nc44"], dark=(40, 52, 90), k=0.36)
    # 벽 위 빙하: 안쪽으로 갈수록 푸르게
    d = L.up2(ndimage.distance_transform_edt(roof[::2, ::2]) * 2)
    k = np.clip((d - 16) / 80, 0, 1)
    k = np.round(k * 7 + s.n(6, 0.4)) / 7
    q = roof & ~s.face
    s.can[q] = (s.can * (1 - 0.5 * k[..., None]) + np.array([46, 78, 140], np.float32) * 0.5 * k[..., None])[q]
    s.no |= roof
    cry = ["na6", "na7", "na21", "na55", "na56", "na40", "nc43", "nc9", "nc11", "nb0", "nb2", "na62"]
    spike = ["nc16", "nc17", "nc20", "nc12", "nc10", "nc15", "nc24", "nc13", "nc7", "nc46", "na61"]
    wall = ndimage.uniform_filter(s.no.astype(np.float32), 71)
    s.grove((roof & (d > 8)) * 1.0, cry + spike, 60, 10, wild=True)
    s.grove((s.z == 0) * (wall > 0.12) * 1.0, cry, 30, 10)
    s.grove((s.z == 0) * (wall > 0.1) * 1.0, spike, 34, 0)
    s.grove(np.clip(s.n(110) - 0.8, 0, 1) * (s.z >= 0), cry + spike, 14, 20)
    for nm, x, y in (("na0", 1430, 330), ("nc34", 660, 330)):
        yy = np.nonzero(s.face[:560, x])[0]
        if len(yy):
            s.put(nm, x, int(yy.max()) + 34)
    s.sow(np.clip(s.n(110) * 0.8 + 0.2, 0, 1) * (s.z >= 0) * ~s.camp, ["nc14", "nc19", "nc18", "nc25", "nc53", "nc44", "nc48", "nc52", "nc14"], 90, gap=26)
    return s


# prettier-ignore
W_GR = [("gr", 530, 612, [(530, 130), (560, 140), (590, 137), (612, 124)], 92), ("gr", 686, 745, [(686, 114), (700, 120), (745, 107)], 46), ("gr", 660, 725, [(660, 214), (690, 222), (725, 214)], 46),
        ("gr", 382, 470, [(382, 52), (410, 64), (440, 74), (470, 87)], 40)]
GR_STONE = [("gr", (124, 146, 226, 232)), ("gr", (124, 30, 192, 110))]
GR_BOLT = [("gr", (10, 60, 104, 120))]
def one(q):
    """가장 큰 덩어리만 (옆 그림 조각이 딸려 온 것 지움)"""
    lab, n = ndimage.label(q[..., 3] > 127, np.ones((3, 3), int))
    if n > 1:
        q[lab != 1 + int(np.argmax(np.bincount(lab.ravel())[1:]))] = 0
    return q


def halo(q):
    """수정 둘레에 같이 잘린 어두운 빛무리를 지움"""
    c = q[..., :3].astype(int)
    f = (q[..., 3] < 10) | ((c.max(2) < 146) & (c.min(2) > 36) & (c[..., 1] < 84))
    seed = np.zeros_like(f)
    seed[0], seed[:, 0], seed[:, -1] = f[0], f[:, 0], f[:, -1]
    y = int(len(q) * 0.8)
    seed[y:] = False
    k = ndimage.binary_propagation(seed | (q[..., 3] < 10), mask=f, structure=np.ones((3, 3)))
    k[y:] = q[y:, :, 3] < 10
    q[k, 3] = 0
    return one(q)


L.PIECE.update({"mc0": ("mi", (808, 14, 905, 114), halo), "mc1": ("mi", (1039, 14, 1136, 115), halo), "mc2": ("mi", (923, 15, 1021, 115), halo), "mc3": ("=", "mi8", halo)})


L.PIECE.update({"peak": ("gr", (737, 4, 1118, 302), None), "gate": ("gr", (737, 300, 905, 516), None), "altar": ("gr", (905, 272, 1122, 516), None)})


def snow_bg(q):
    """눈밭에 붙은 그림에서 둘레 눈을 지움"""
    c = q[..., :3].astype(int)
    f = (c.min(2) > 196) & (np.abs(c - np.array([222, 226, 246])).max(2) < 26)
    seed = np.zeros_like(f)
    seed[-1], seed[:, 0], seed[:, -1], seed[0] = f[-1], f[:, 0], f[:, -1], f[0]
    q[ndimage.binary_propagation(seed, mask=f), 3] = 0
    return q


L.PIECE["snpk"] = ("nb", (628, 8, 884, 172), snow_bg)


def mf():
    """천둥 그리핀 절벽: 구름바다 위로 솟은 절벽 땅들. 줄다리 · 번개 금 간 돌 · 멀리 번개 산"""
    s = Field("mf", 706)
    isl = np.minimum.reduce([
        s.blob((220, 832, 320, 440), (620, 800, 370, 360), (950, 700, 290, 290)),
        s.blob((700, 1290, 420, 220), (1040, 1330, 280, 170)),
        s.blob((1690, 600, 360, 370), (1810, 930, 240, 230)),
        s.blob((1640, 1330, 400, 220)),
        s.dist([(620, 820), (640, 1240)], [(1690, 900), (1640, 1260)], [(1010, 1330), (1400, 1350)]) - 88,
    ]) + s.rough(20, 9, 3)
    land = isl < 0
    s.z[:] = np.where(land, 0, -1)
    p1 = s.blob((1700, 500, 240, 120)) + s.rough(9, 6, 2)
    p2 = s.blob((760, 520, 190, 90)) + s.rough(8, 5, 2)
    s.z[((p1 < 0) | (p2 < 0)) & land] = 1
    s.tidy(9)
    land = s.z >= 0
    F0, F1 = 150, 84
    st = s.mat(GR_STONE, lo=0.1, con=0.95, tone=(1.02, 1.02, 1.0))
    s.can[:] = st
    s.can[s.z >= 1] *= 1.08
    gr = s.mat([("ro", (84, 86, 146, 146))], tone=(0.68, 0.63, 0.78), lo=0.08, con=0.8)
    gm = (s.n(140) + s.n(40, 0.5) + s.n(10, 0.25) > 1.0) & land
    s.lay(gm, gr, edge=(54, 52, 70))
    s.blades(ndimage.gaussian_filter(gm.astype(np.float32), 4) * 0.7, [(50, 66, 56), (76, 96, 70), (112, 130, 90)], (9000, 10000, 6000))
    # 번개 금: 꺾이며 뻗는 가는 줄
    def bolt(x, y, an, n, w):
        for _ in range(n):
            an2 = an + s.rs.normal(0, 0.55)
            for _ in range(s.rs.randint(10, 26)):
                x += np.cos(an2) * 1.0
                y += np.sin(an2) * 0.7
                j, i = int(y), int(x)
                if not (6 < j < H - 6 and 6 < i < W - 6) or s.z[j, i] < 0 or gm[j, i]:
                    return
                s.can[j - 1 : j + w + 1, i - 1 : i + w + 1] = s.can[j - 1 : j + w + 1, i - 1 : i + w + 1] * 0.8 + np.array([120, 84, 44]) * 0.2
                cr.append((j, i, w))
            if w > 1 and s.rs.rand() < 0.5:
                bolt(x, y, an + s.rs.choice([-1, 1]) * s.rs.uniform(0.5, 1.1), s.rs.randint(1, 4), 1)
    cr = []
    for _ in range(13):
        bolt(s.rs.randint(520, W - 160), s.rs.randint(240, H - 200), s.rs.rand() * 6.28, s.rs.randint(5, 10), 2)
    for j, i, w in cr:
        s.can[j : j + w, i : i + w] = (232, 180, 72)
    for j, i, w in cr:
        if w > 1:
            s.can[j, i] = (255, 236, 160)
    path = s.can.copy()  # 야영지도 같은 돌바닥 (이음새 없이)
    rd = s.dist([(380, 840), (620, 820), (900, 760), (1180, 740)], [(620, 820), (640, 1240), (1010, 1340), (1400, 1350), (1640, 1300), (1690, 900), (1560, 760), (1400, 740)]) + s.rough(6, 5, 3)
    road = (rd < 22) & (s.z == 0)
    s.soft |= rd < 56
    ed = dict(edge=(70, 66, 88), rim=(150, 146, 160))
    s.lay(road, path, **ed)
    camp(s, path, ed, [("gr47", 190, 690), ("fire", 262, 1040), ("gr42", 62, 1080), ("gr55", 128, 1100), ("gr62", 340, 1098), ("gr37", 404, 742)])
    s.steps(1, 1660, 124, F1, yhint=600)
    s.steps(1, 760, 112, F1, yhint=600)
    rock = strip(W_GR, s.rs, F=160, deep=[W_GR[0]])
    s.cliffs(rock, {0: F0, 1: F1}, fade={"c": (150, 146, 190)}, sidec=(30, 26, 44))
    s.fringe(0, [(48, 70, 52), (74, 100, 64)], 0.35, (2, 6))
    s.fringe(1, [(48, 70, 52), (74, 100, 64)], 0.5, (2, 6))
    s.abyss((60, 56, 96), 0, 22, 0)
    s.draw_steps(st * 1.06, rock, ["gr40", "gr33", "gr29", "gr35"])
    s.plankway("gr38", 1300, 742, 17, dy=-8)
    pil = ["gr10", "gr12", "gr21", "gr24", "gr25", "gr15", "gr14", "gr11", "gr26"]
    pine = ["gr13", "gr18", "gr36", "gr31", "gr18f", "gr13f"]
    s.soft[:480, :430] = s.soft[1190:, :430] = False
    e = np.clip(1 - np.abs(L.up2(ndimage.distance_transform_edt(s.z[::2, ::2] >= 0) * 2) - 40) / 30, 0, 1)
    s.grove(e * (rd > 60), pine, 26, 8)
    s.grove(e * (rd > 60), pil, 26, 8)
    s.grove(np.clip(s.n(120) - 0.8, 0, 1) * (s.z >= 0), pil + pine, 14, 20)
    s.grove(np.clip(s.n(120) - 0.5, 0, 1) * (s.z >= 0), ["gr20", "gr23", "gr22"], 9, 40)
    s.put("gr17", 1560, 1330)
    s.sow(np.clip(s.n(110) * 0.8 + 0.1, 0, 1) * (s.z >= 0) * ~road * ~s.camp, ["gr40", "gr33", "gr29", "gr35", "gr5", "gr7", "gr34", "gr67", "gr19", "gr9"], 100, gap=24)
    s.under = (150, 156, 206)
    # 구름 속 번개 산
    q = np.asarray(L.sprite("peak")).astype(np.float32)
    for x, y in ((1290, 330),):
        X, Y = x - q.shape[1] // 2, y - q.shape[0]
        a = q[max(0, -Y) :, :, 3] > 0
        t = np.s_[max(0, Y) : Y + q.shape[0], X : X + q.shape[1]]
        a &= s.z[t] == -1
        a &= s.al[t] < 255
        s.can[t][a] = q[max(0, -Y) :][a][:, :3]
        s.al[t][a] = 255
        s.no[t][a] = True
        cl = np.asarray(L.sprite("gr64")).astype(np.float32)
        for cx, cy in ((x - 70, y + 6), (x + 60, y + 8), (x + 10, y - 2)):
            X, Y = cx - cl.shape[1] // 2, cy - cl.shape[0]
            t = np.s_[Y : Y + cl.shape[0], X : X + cl.shape[1]]
            a = (cl[..., 3] > 0) & (s.z[t] == -1)
            s.can[t][a] = cl[a][:, :3]
            s.al[t][a] = 255
            s.no[t][a] = True
    return s



# ===== 바다 =====
CA_SAND = [("ca", (128, 22, 216, 66)), ("wr", (14, 52, 88, 88))]
JF_SAND = [("jf", (12, 12, 82, 82))]
JF_WET = [("jf", (350, 10, 422, 82))]
WR_DARK = [("wr", (346, 12, 420, 86))]
OM_SAND = [("ru", (10, 10, 86, 50)), ("we", (10, 10, 64, 42))]
OM_WET = [("ru", (346, 40, 420, 82)), ("we", (314, 74, 340, 128))]
CN_ROCK = [("cn", (10, 10, 72, 72))]
CN_ROCK2 = [("cn", (10, 84, 72, 146))]
TP_COB = [("tp", (8, 8, 68, 66))]
TP_SAND = [("tp", (412, 10, 470, 60)), ("cn", (10, 10, 72, 72))]


def arch_cut(q):
    q[:44, :118] = 0
    q[:44, 232:] = 0
    return q


L.PIECE.update({"jfarch": ("jf", (4, 288, 335, 531), arch_cut), "jfrk": ("jf", (4, 531, 112, 636), None)})


def tinted(nm, base, r, g, b):
    def fn(q):
        q = q.astype(np.float32)
        q[..., :3] *= np.array([r, g, b], np.float32)
        return np.clip(q, 0, 255).astype(np.uint8)

    L.PIECE[nm] = ("=", base, fn)


tinted("dship", "ca24", 0.66, 0.76, 0.86)
tinted("dshipb", "ca24f", 0.62, 0.72, 0.84)
tinted("dbone", "ca30", 0.74, 0.82, 0.9)
tinted("danch", "ca33", 0.6, 0.68, 0.78)


def reef(s, m, tint=(0.5, 0.6, 0.78)):
    """가장자리 산호밭 · 해초밭: 못 들어가는 곳"""
    return woods(s, m, tint)


def sea_ring(s, rd, l=60, r=54, t=0, b=70, keepout=60):
    """야영지 옆과 길은 비운 가장자리 띠"""
    return edge_band(s, l, r, t, b) & (rd > keepout) & (s.z == 0) & ((XX > 470) | (YY < 500) | (YY > 1170))


SEA_CAMP = [("ca31", 336, 700), ("wr83", 404, 752), ("ca36", 78, 1080), ("ca37", 128, 1100), ("ca35", 336, 1106), ("ca34", 60, 700)]


def oc():
    """산호초 해안: 모래섬과 무릎까지 오는 얕은 물 · 먼바다로 갈수록 깊어짐"""
    s = Field("oc", 711)
    ld = s.blob((210, 832, 330, 460), (720, 720, 400, 270), (640, 1230, 380, 250), (1290, 640, 330, 220), (1290, 1130, 330, 210), (1760, 800, 250, 330), (1010, 380, 190, 120), (1700, 1330, 220, 130)) + s.rough(26, 10, 3)
    lag = s.blob((1130, 890, 170, 74), (1010, 930, 100, 60)) + s.rough(12, 7, 2.5)
    ld = np.maximum(ld, -lag)
    wet = ld >= 0
    deep = ld > 118 + s.n(120, 26) + s.n(34, 8)
    s.z[deep] = -1
    sd = s.mat(CA_SAND, lo=0.05, con=0.95, tone=(1.0, 0.985, 0.95))
    s.can[:] = sd
    q = (ld < 0) & (ld > -13 - s.n(12, 3))
    s.can[q] *= np.array([0.86, 0.83, 0.82], np.float32)
    q = (ld < 0) & (s.n(110) + s.n(30, 0.5) + s.n(9, 0.25) > 0.9)
    s.can[q] *= np.array([1.04, 1.03, 0.99], np.float32)
    rd = s.dist([(380, 840), (700, 760), (1000, 700), (1290, 660), (1500, 760), (1740, 800)], [(700, 760), (640, 1000), (700, 1240), (1000, 1200), (1290, 1130), (1560, 1240)])
    s.soft |= rd < 40
    camp(s, s.mat(CA_SAND, lo=0.03, con=0.7, tone=(0.95, 0.91, 0.84)), dict(edge=(186, 150, 104), rim=(250, 232, 190)), SEA_CAMP + [("fire", 262, 1040), ("fo13", 190, 664), ("ca41", 70, 660)])
    s.specks(ld < -8, 5000, 1.12, 0.8)
    rip = np.sin((YY + s.n(60, 14) + XX * 0.18) / 4.6) + s.n(24, 0.7)
    q = (ld < -16) & (rip > 1.25)
    s.can[q] *= 0.955
    s.water(deep, wet & ~deep, bed=sd * np.array([0.93, 0.95, 0.95], np.float32), deepc=(16, 74, 150), foam=(250, 253, 250), far=(90, 96, 150))
    n = s.n(26) + s.n(9, 0.4)
    lw = ndimage.gaussian_filter(ld, 9)
    for a, w, al in ((22, 1.8, 170), (52, 1.5, 120), (88, 1.3, 90)):
        q = wet & (np.abs(lw - a - s.n(70, 7)) < w) & (n > 0.1)
        s.can[q] = (250, 253, 250)
        s.al[q] = np.maximum(s.al[q], al)
    cor = ["ca9", "ca13", "ca14", "ca15", "ca16", "ca17", "ca18", "ca20", "ca11", "ca5", "ca19", "ca21", "ca22", "ca54", "ca53", "ca51"]
    rock = ["ca1", "ca2", "ca4", "ca23", "wr73", "wr77", "wr43", "wr69"]
    s.put("ca24", 1440, 560)
    s.put("ca0", 1010, 400)
    s.put("ca30", 640, 1290)
    s.put("ca6", 1800, 700)
    s.put("ca3", 1290, 1050)
    out = np.clip(1 - np.abs(ld - 128) / 34, 0, 1)
    s.grove(out, rock + cor, 70, 0, wild=2)
    s.grove(np.clip(1 - np.abs(ld - 50) / 40, 0, 1) * (rd > 60) * ~s.camp, cor, 30, 26, wild=2)
    s.grove(np.clip(s.n(130) - 0.6, 0, 1) * (ld < 0), rock + ["ca12", "ca8", "ca10", "ca44", "ca47"], 14, 30)
    s.grove(np.clip(s.n(110) - 0.3, 0, 1) * (ld < -10), ["ca44", "ca43", "ca49", "ca47", "ca65", "ca72"], 18, 12, soft=("ca44", "ca43", "ca65", "ca72"))
    s.sow((ld < -14) * np.clip(s.n(110) * 0.8 + 0.3, 0, 1) * ~s.camp, ["ca26", "ca25", "ca28", "ca27", "ca32", "ca73", "ca74", "ca66", "wr39", "wr15", "wr25", "wr14", "ru24", "ca40"], 70, gap=34)
    s.sow((ld < -2) * (ld > -40) * 1.0, ["ca75", "ca76", "ca77", "ca66", "ca70", "ca79"], 34, gap=40)
    return s


def oj():
    """해파리 숲: 보랏빛 모래와 빛나는 깊은 못 · 산호 숲 · 떠 있는 해파리"""
    s = Field("oj", 712)
    r1 = 150 + s.n(190, 34) + s.n(50, 11) + 70 * np.exp(-(((XX - 760) / 200) ** 2)) + 50 * np.exp(-(((XX - 1840) / 160) ** 2))
    s.z[YY < r1] = 1
    s.tidy()
    pool = s.blob((1190, 560, 190, 86), (1320, 610, 120, 60), (700, 1180, 190, 84), (820, 1230, 110, 56), (1650, 1090, 180, 92), (1740, 1160, 110, 60)) + s.rough(13, 8, 3)
    st = s.dist([(1330, 620), (1480, 800), (1520, 980), (1620, 1080)], [(1170, 600), (980, 760), (900, 980), (780, 1180)]) + s.n(60, 9) + s.n(18, 3)
    deep = (pool < 0) & (s.z == 0)
    shal = (st < 34) & (s.z == 0) & ~deep
    s.z[deep] = -1
    sd = s.mat(JF_SAND, lo=0.08, con=1.0, tone=(0.86, 0.8, 1.0))
    s.can[:] = sd
    wt = s.mat(JF_WET, lo=0.07, con=0.6, tone=(0.96, 0.92, 1.02)) * 0.55 + sd * 0.45
    q = s.n(150) + s.n(40, 0.5) + s.n(10, 0.22)
    s.lay((q > 0.55) & (s.z == 0), wt, edge=(104, 88, 160), rim=(198, 180, 232))
    s.can[s.z == 1] *= np.array([1.04, 1.02, 1.06], np.float32)
    rd = s.dist([(380, 840), (640, 860), (960, 860), (1240, 860), (1500, 860), (1840, 820)], [(960, 860), (1100, 1120), (1220, 1380), (1560, 1400)], [(640, 860), (620, 560), (860, 420)])
    s.soft |= (rd < 42) | (st < 56)
    camp(s, s.mat(CA_SAND, lo=0.03, con=0.7, tone=(0.74, 0.68, 0.86)), dict(edge=(96, 78, 140), rim=(206, 190, 230)), SEA_CAMP + [("jf69", 262, 1040), ("jf70", 90, 664)])
    s.specks(s.z >= 0, 7000, 1.2, 0.75)
    rock = strip(W_RO, s.rs, F=100, deep=[W_RO[1], W_RO[3]], tone=(0.78, 0.7, 1.18))
    s.cliffs(rock, {1: 84, 0: 12}, sidec=(40, 28, 80))
    s.water(deep, shal, bed=wt * 0.8, deepc=(26, 26, 120), foam=(196, 240, 255), litc=(70, 200, 255))
    w = reef(s, sea_ring(s, rd), (0.66, 0.62, 0.9))
    cor = ["jf67", "jf68", "jf13", "jf15", "jf0", "jf1", "jf2", "jf3", "jf4", "jf5", "jf24", "jf64", "jf65", "jf11", "jf82", "jf36", "jf6"]
    rk = ["jfrk", "jf62", "jf27", "jf22", "jf63", "jf92"]
    jel = ["jf14", "jf8", "jf9", "jf12", "jf23", "jf37", "jf78", "jf75", "jf35"]
    near = ndimage.uniform_filter(w.astype(np.float32), 25)
    s.soft[:480, :430] = s.soft[1190:, :430] = False
    s.grove((near > 0.2) * 1.0, cor + cor + rk, 110, -10, wild=True)
    s.grove((s.z >= 1) * 1.0, cor + rk + jel[:4], 60, 0, wild=True)
    s.put("jfarch", 1040, 420)
    s.put("jf19", 1500, 560)
    s.put("jf33", 1380, 1260)
    s.put("jf41", 520, 1330)
    s.grove(np.clip(1 - np.abs(pool - 34) / 22, 0, 1) * (s.z == 0) * (st > 60), cor + ["jf71", "jf72", "jf61"], 20, 24)
    s.grove(np.clip(s.n(130) - 0.6, 0, 1) * (s.z == 0), cor + rk, 24, 16)
    s.grove(np.clip(s.n(140) * 0.6 + 0.2, 0, 1) * (s.z == 0) * (rd > 60), jel, 12, 70)
    s.sow(np.clip(s.n(110) * 0.8 + 0.2, 0, 1) * (s.z >= 0) * (rd > 26) * ~s.camp, ["jf56", "jf53", "jf58", "jf57", "jf42", "jf25", "jf17", "jf31", "jf49", "jf44", "jf55"], 80, gap=26)
    return s


def op():
    """난파선 무덤: 어두운 바다 밑, 부서진 배들과 깊은 해구"""
    s = Field("op", 713)
    r1 = 146 + s.n(190, 30) + s.n(50, 11) + 60 * np.exp(-(((XX - 1240) / 220) ** 2))
    c = s.dist([(1080, 1700), (1060, 1420), (1180, 1200), (1440, 1090), (1760, 1060), (2120, 1000)]) + s.rough(14, 8, 3)
    nk = s.n(70, 14) + s.n(24, 6) + s.n(9, 2)
    neck = np.minimum(np.abs(YY - 1330 + (XX - 1080) * 0.1), np.abs(XX - 1620 + (YY - 1080) * 0.2)) + nk
    shelf = s.blob((1880, 600, 150, 110), (660, 1300, 150, 80)) + s.rough(10, 7, 2)
    s.z[(YY < r1) | (shelf < 0)] = 1
    s.z[(c < 84) & (neck > 70) & (s.z == 0)] = -1
    s.tidy()
    sd = s.mat(CA_SAND, lo=0.1, con=1.1, tone=(0.52, 0.66, 0.84))
    s.can[:] = sd
    wt = s.mat(WR_DARK, lo=0.08, con=0.6, tone=(0.86, 0.96, 1.02)) * 0.55 + sd * 0.45
    q = s.n(150) + s.n(42, 0.5) + s.n(10, 0.22)
    s.lay((q > 0.45) & (s.z >= 0), wt, edge=(48, 62, 96), rim=(150, 172, 196))
    s.can[s.z == 1] *= np.array([1.05, 1.05, 1.03], np.float32)
    rd = s.dist([(380, 840), (640, 820), (940, 800), (1240, 840), (1560, 860), (1800, 840)], [(640, 820), (760, 1060), (880, 1330), (1080, 1340), (1360, 1400), (1720, 1380)], [(1560, 860), (1620, 1080), (1640, 1380)])
    s.soft |= rd < 44
    camp(s, s.mat(CA_SAND, lo=0.03, con=0.7, tone=(0.72, 0.74, 0.8)), dict(edge=(70, 74, 96), rim=(180, 186, 200)), SEA_CAMP + [("wr86", 262, 1050), ("wr79", 90, 664)])
    s.specks(s.z >= 0, 7000, 1.2, 0.7)
    rock = strip(W_RO, s.rs, F=130, deep=[W_RO[1], W_RO[3]], tone=(0.62, 0.74, 0.96))
    s.cliffs(rock, {0: 118, 1: 84}, fade=(12, 22, 56), sidec=(22, 28, 50))
    s.abyss((10, 22, 60), 150)
    w = reef(s, sea_ring(s, rd), (0.6, 0.68, 0.84))
    rk = ["wr43", "wr69", "wr71", "wr73", "wr77", "wr34", "ca4", "ca2", "ca1"]
    cor = ["wr0", "wr1", "wr4", "wr5", "wr6", "wr2", "wr80", "wr75", "wr37", "wr16", "wr33", "wr36", "wr72", "wr91"]
    wood = ["wr46", "wr76", "wr63", "wr54", "cn78", "wr82", "wr48", "danch", "wr53", "wr66"]
    near = ndimage.uniform_filter(w.astype(np.float32), 25)
    s.soft[:480, :430] = s.soft[1190:, :430] = False
    s.put("dship", 820, 600)
    s.put("cn37", 1480, 620)
    s.put("dshipb", 1580, 1500)
    s.put("wr50", 1220, 300)
    s.put("wr64", 1890, 560)
    s.put("dbone", 660, 1290)
    s.grove((near > 0.2) * 1.0, rk + cor + cor, 80, -8, wild=True)
    s.grove((s.z >= 1) * 1.0, rk + cor + wood[:4], 50, 0, wild=True)
    s.grove(np.clip(s.n(120) - 0.5, 0, 1) * (s.z == 0) * (rd > 60), wood, 14, 40)
    s.grove(np.clip(s.n(130) - 0.6, 0, 1) * (s.z == 0), rk + cor, 24, 16)
    s.sow(np.clip(s.n(110) * 0.8 + 0.3, 0, 1) * (s.z >= 0) * (rd > 24) * ~s.camp, ["wr62", "wr61", "wr60", "wr65", "wr67", "wr68", "wr35", "wr58", "wr40", "wr44", "wr45", "wr30", "wr70", "wr15", "wr39", "wr11"], 90, gap=26)
    return s


def om():
    """해초 숲 유적: 우거진 해초 사이로 이어진 돌길과 무너진 유적"""
    s = Field("om", 714)
    r1 = 158 + s.n(190, 30) + s.n(50, 10) + 50 * np.exp(-(((XX - 1500) / 190) ** 2))
    s.z[YY < r1] = 1
    s.tidy()
    sd = s.mat(OM_SAND, lo=0.07, con=0.95, tone=(0.74, 0.86, 0.88))
    s.can[:] = sd
    gr = s.mat(OM_WET, lo=0.08, con=0.65, tone=(0.92, 0.98, 0.92)) * 0.75 + sd * 0.25
    q = s.n(150) + s.n(42, 0.5) + s.n(10, 0.25)
    gm = (q > 0.35) & (s.z >= 0)
    s.lay(gm, gr, edge=(58, 104, 104), rim=(196, 220, 170))
    s.blades(ndimage.gaussian_filter(gm.astype(np.float32), 5) * 0.6, [(34, 104, 86), (52, 140, 100), (110, 180, 110)], (10000, 12000, 7000), (3, 8))
    cob = s.mat(TP_COB, lo=0.06, con=0.9, tone=(0.98, 1.12, 0.88))
    L_ = [[(380, 840), (640, 850), (900, 830), (1180, 820), (1480, 800), (1860, 840)], [(1180, 820), (1200, 560), (1200, 320)], [(1180, 820), (1180, 1100), (1160, 1400), (1440, 1420), (1700, 1300), (1720, 1000), (1700, 830)], [(640, 850), (620, 1120), (760, 1360), (1160, 1400)], [(640, 850), (660, 560), (900, 440), (1200, 420)]]
    rd = np.minimum(s.dist(*L_), np.maximum(0, s.blob((1180, 820, 170, 110), (1700, 1300, 110, 72), (690, 470, 90, 60)))) + s.rough(4, 4, 3)
    road = (rd < 27) & (s.z == 0) & (s.n(26) + s.n(9, 0.5) > -1.25)
    s.soft |= rd < 46
    s.lay(road, cob, edge=(50, 70, 92), rim=(190, 214, 176))
    camp(s, s.mat(OM_SAND, lo=0.03, con=0.7, tone=(0.9, 0.95, 0.92)), dict(edge=(110, 130, 118), rim=(230, 236, 216)), SEA_CAMP + [("ru18", 262, 1040), ("we60", 90, 664)])
    s.specks(s.z >= 0, 6000, 1.15, 0.78)
    rock = strip(W_RO, s.rs, F=100, deep=[W_RO[1], W_RO[3]], tone=(0.72, 0.95, 0.92))
    s.cliffs(rock, {1: 86}, sidec=(20, 48, 60))
    s.fringe(1, [(34, 104, 86), (52, 140, 100), (110, 180, 110)], 0.8, (4, 14))
    w = reef(s, sea_ring(s, rd, 76, 70, 0, 84), (0.6, 0.76, 0.74))
    weed = ["we0", "we1", "we2", "we4", "we30", "we33", "we51", "we52", "we53", "we54", "we7", "we91", "ru72", "ru77", "ru81", "ru94", "ru53", "we11", "we21", "we12"]
    cor = ["we5", "we3", "we6", "we28", "we10", "we9", "we75", "we76", "we64", "ru6", "ru14", "ru78", "ru82", "ru95"]
    ruin = ["we45", "we50", "we59", "we66", "we73", "we29", "we62", "we31", "ru62"]
    s.soft[:480, :430] = s.soft[1190:, :430] = False
    near = ndimage.uniform_filter(w.astype(np.float32), 25)
    s.grove((near > 0.2) * 1.0, weed * 3 + cor, 150, -16, wild=True)
    s.grove((s.z >= 1) * 1.0, weed + cor + ruin[:4], 70, -6, wild=True)
    s.put("ru59", 1200, int(np.nonzero(s.face[:480, 1200])[0].max()) + 30)
    s.put("ru60", 1700, 1190)
    s.put("we47", 1060, 660)
    s.put("ru58", 1330, 640)
    s.put("we27", 690, 420)
    s.put("we45", 1000, 1010)
    s.put("ru62", 1380, 1000)
    s.grove(np.clip(s.n(120) - 0.3, 0, 1) * (s.z == 0) * (rd > 56), weed, 46, -4)
    s.grove(np.clip(s.n(120) - 0.6, 0, 1) * (s.z == 0) * (rd > 56), ruin, 10, 40)
    s.grove(np.clip(s.n(120) - 0.6, 0, 1) * (s.z == 0) * (rd > 50), cor, 16, 16)
    s.sow(np.clip(s.n(110) * 0.8 + 0.3, 0, 1) * (s.z >= 0) * ~road * ~s.camp, ["we16", "we37", "we38", "we20", "we24", "we42", "we43", "we19", "we14", "we48", "we46", "we82", "ru37", "ru54", "ru71", "ru41", "ru61", "ru24"], 120, gap=20)
    return s


def oa():
    """심해 협곡: 까마득한 골짜기가 굽이치고 수정이 어둠을 밝힘"""
    s = Field("oa", 715)
    r1 = 140 + s.n(190, 28) + s.n(50, 11) + 60 * np.exp(-(((XX - 860) / 200) ** 2))
    c = s.dist([(560, 1700), (600, 1420), (760, 1220), (1020, 1120), (1240, 980), (1290, 760), (1420, 560), (1680, 440), (2120, 420)]) + s.rough(18, 9, 3)
    nk = s.n(70, 16) + s.n(24, 6) + s.n(9, 2)
    neck = np.minimum.reduce([np.abs(XX - 900 + (YY - 1160) * 0.2), np.abs(YY - 850 + (XX - 1270) * 0.1), np.abs(XX - 1760 + (YY - 440) * 0.15), np.abs(YY - 1500 + (XX - 600) * 0.2)]) + nk
    pit = s.blob((1620, 1230, 190, 120)) + s.rough(12, 7, 2.5)
    s.z[YY < r1] = 1
    s.z[(((c < 92) & (neck > 74)) | (pit < 0)) & (s.z == 0)] = -1
    s.tidy()
    b = s.mat(CN_ROCK, lo=0.12, con=0.5, tone=(0.72, 0.72, 0.9))
    s.can[:] = b
    b2 = s.mat(CN_ROCK2, lo=0.08, con=0.45, tone=(0.86, 0.84, 1.0))
    q = s.n(150) + s.n(42, 0.5) + s.n(10, 0.22)
    s.lay((q > 0.3) & (s.z >= 0), b2, edge=(28, 26, 62), rim=(110, 104, 160))
    # 바닥에 스민 빛
    for _ in range(9):
        x, y = s.rs.randint(520, W - 120), s.rs.randint(260, H - 120)
        g_ = np.exp(-(((XX - x) / 120) ** 2 + ((YY - y) / 74) ** 2))
        g_ = np.round(g_ * 5 + s.n(7, 0.25)) / 5
        s.can += np.clip(g_, 0, 1)[..., None] * np.array([4, 22, 46], np.float32)
    rd = s.dist([(380, 840), (640, 820), (900, 760), (1080, 620), (1080, 420)], [(900, 760), (1270, 850), (1560, 800), (1760, 640), (1760, 440), (1740, 280)], [(1560, 800), (1420, 1060), (1300, 1300), (900, 1160)], [(1300, 1300), (1560, 1440), (1860, 1300), (1880, 960), (1560, 800)], [(640, 820), (440, 1300), (460, 1500), (620, 1500), (1000, 1480), (1300, 1300)])
    s.soft |= rd < 42
    camp(s, s.mat(CA_SAND, lo=0.03, con=0.7, tone=(0.5, 0.5, 0.7)), dict(edge=(44, 40, 84), rim=(140, 136, 180)), SEA_CAMP + [("cn116", 262, 1046), ("cn43", 90, 664)])
    s.specks(s.z >= 0, 9000, 1.35, 0.6)
    rock = strip(W_RO, s.rs, F=160, deep=[W_RO[1], W_RO[3]], tone=(0.56, 0.54, 0.98))
    s.cliffs(rock, {0: 150, 1: 88}, fade=(8, 12, 52), sidec=(16, 14, 46), ao=20)
    s.abyss((6, 10, 48), 96, 30, 140)
    w = reef(s, sea_ring(s, rd), (0.56, 0.56, 0.78))
    cry = ["cn3", "cn43", "cn134", "cn41", "cn116", "tp13", "tp3", "tp18", "tp90", "tp5", "tp7", "tp19"]
    cor = ["cn2", "cn5", "cn7", "cn18", "cn19", "cn20", "cn4", "cn8", "cn24", "cn27", "cn25", "cn157", "cn23", "cn90", "cn0"]
    rk = ["wr73", "wr77", "wr71", "wr69", "ca4"]
    near = ndimage.uniform_filter(w.astype(np.float32), 25)
    s.soft[:480, :430] = s.soft[1190:, :430] = False
    s.grove((near > 0.2) * 1.0, cor * 2 + cry, 100, -8, wild=True)
    s.grove((s.z >= 1) * 1.0, cor + cry, 50, 0, wild=True)
    s.put("cn51", 1080, 400)
    s.put("cn37", 1640, 1000)
    s.put("cn78", 700, 560)
    e = np.clip(1 - np.abs(L.up2(ndimage.distance_transform_edt(s.z[::2, ::2] >= 0) * 2) - 34) / 26, 0, 1)
    s.grove(e * (s.z == 0) * (rd > 60), cry, 26, 26)
    s.grove(np.clip(s.n(130) - 0.5, 0, 1) * (s.z == 0) * (rd > 56), cor + cry, 34, 14)
    s.sow(np.clip(s.n(110) * 0.8 + 0.3, 0, 1) * (s.z >= 0) * (rd > 24) * ~s.camp, ["cn22", "cn101", "cn73", "cn76", "cn53", "cn65", "cn121", "cn124", "cn126", "cn15", "cn32", "cn61", "cn30", "tp23", "tp82", "tp31"], 90, gap=26)
    return s


def ot():
    """가라앉은 신전: 넓은 돌판 광장 · 계단 위 제단 · 기둥 줄 · 빛나는 물길"""
    s = Field("ot", 716)
    ter = s.box((600, -20, 1980, 560)) + s.rough(4, 4, 2)
    ter = np.minimum(ter, s.box((930, 500, 1470, 640)) + s.rough(3, 3, 2))
    dais = s.box((1560, 1110, 1900, 1290)) + s.rough(4, 4, 2)
    court = np.minimum.reduce([s.box((560, 600, 1960, 1040)), s.box((980, 1000, 1420, 1600)), s.box((1420, 1060, 2000, 1500)), s.box((560, 1040, 900, 1480))]) + s.rough(9, 7, 4)
    back = (YY < 150 + s.n(200, 10)) & (ter < 0)
    s.z[(ter < 0) | (dais < 0)] = 1
    s.z[back] = 2
    s.tidy(5)
    ch = np.minimum.reduce([s.box((690, 760, 1010, 812)), s.box((1390, 760, 1830, 812)), s.box((690, 1140, 770, 1400)), s.box((1090, 1190, 1310, 1290))]) + s.n(30, 1.6) + s.n(9, 0.8)
    deep = (ch < 0) & (s.z == 0)
    s.z[deep] = -1
    sd = s.mat(TP_SAND, lo=0.09, con=0.45, tone=(0.74, 0.72, 0.94))
    s.can[:] = sd
    cob = s.mat(TP_COB, lo=0.05, con=0.42, tone=(1.0, 1.0, 1.0))
    # 돌판: 큰 격자 줄 + 군데군데 깨져 모래가 드러남
    pav = cob.copy()
    wob = s.n(30, 1.5)
    gx, gy = np.mod(XX + wob + np.where(np.mod(YY + wob, 192) < 96, 0, 48), 96), np.mod(YY + wob, 96)
    row = np.floor((YY + wob) / 96).astype(int)
    colm = np.floor((XX + wob + np.where(np.mod(YY + wob, 192) < 96, 0, 48)) / 96).astype(int)
    tb = s.rs.uniform(0.9, 1.08, (40, 40))
    pav *= tb[np.clip(row, 0, 39), np.clip(colm, 0, 39)][..., None]
    pav[(gx < 2.2) | (gy < 2.2)] *= np.array([0.56, 0.56, 0.7], np.float32)
    pav[((gx >= 2.2) & (gx < 3.6)) | ((gy >= 2.2) & (gy < 3.6))] *= 1.12
    brk = s.n(80) + s.n(26, 0.7) + s.n(9, 0.35)
    pm = ((court < 0) & (brk < 1.5)) | (s.z >= 1)
    s.lay(pm, pav, edge=(44, 40, 90), rim=(150, 146, 200))
    for a, b, k in ((9, 14, 1.16), (0, 9, 1.08), (14, 16.5, 0.6)):  # 물길 둘레 돌 테
        q = (ch >= a) & (ch < b) & (s.z == 0)
        s.can[q] = cob[q] * k
    s.can[s.z >= 1] *= np.array([1.07, 1.07, 1.05], np.float32)
    gold = np.array([206, 178, 128], np.float32)

    def ring(cx, cy, r, th=3):
        d = np.sqrt(((XX - cx)) ** 2 + ((YY - cy) / 0.72) ** 2) + s.n(8, 0.8)
        m = (np.abs(d - r) < th) & (s.n(12) > -1.1)
        s.can[m] = s.can[m] * 0.45 + gold * 0.55
        m = (np.abs(d - r - th - 1) < 1) & (s.z >= 0)
        s.can[m] *= 0.6

    for cx, cy, rr in ((1200, 910, (150, 116, 60)), (1200, 390, (130, 96)), (1730, 1200, (72, 50))):
        for i, r in enumerate(rr):
            ring(cx, cy, r, 3.4 - i * 0.6)
        for a in range(8):
            t_ = a * np.pi / 4
            for k in np.linspace(rr[-1], rr[0], 260):
                x, y = int(cx + np.cos(t_) * k), int(cy + np.sin(t_) * k * 0.72)
                s.can[y : y + 2, x : x + 2] = s.can[y : y + 2, x : x + 2] * 0.5 + gold * 0.5
    rd = s.dist([(380, 840), (560, 850), (1200, 910), (1900, 910)], [(1200, 910), (1200, 660), (1200, 300)], [(1040, 1000), (1030, 1500), (1380, 1500), (1380, 1000)], [(620, 660), (620, 1460), (900, 1460)], [(1460, 1400), (1900, 1420)])
    s.soft |= rd < 44
    camp(s, s.mat(CA_SAND, lo=0.03, con=0.7, tone=(0.66, 0.64, 0.86)), dict(edge=(66, 58, 110), rim=(180, 174, 216)), SEA_CAMP + [("tp121", 262, 1046), ("tp48", 90, 672)])
    s.specks((s.z >= 0) & ~pm, 5000, 1.25, 0.7)
    s.steps(1, 1200, 230, 54, yhint=640, st=14)
    s.steps(1, 730, 130, 54, yhint=560, st=14)
    s.steps(1, 1720, 130, 54, yhint=560, st=14)
    s.steps(1, 1730, 150, 54, yhint=1290, st=14)
    q = quilt([L.src(*TP_COB[0])], s.rs, 1500, 110, ps=40, ov=12)
    wall = L.masonry(q * np.array([0.66, 0.64, 0.86], np.float32), s.rs, F=90, ch=14)
    s.cliffs(wall, {1: 54, 2: 78, 0: 12}, foot=0.66, sidec=(34, 28, 74))
    s.water(deep, None, deepc=(20, 40, 130), foam=(190, 236, 255), litc=(80, 200, 255))
    s.draw_steps(cob * 1.12, wall, (), dark=(38, 32, 78), k=0.42)
    w = reef(s, sea_ring(s, rd) & (court > 10), (0.6, 0.6, 0.86))
    col = ["tp55", "tp64", "tp63", "tp67"]
    for y in (700,):
        for x in (640, 820, 1000, 1400, 1580, 1840):
            s.put(["tp55", "tp64"][s.rs.randint(2)], x, y)
    for x in (680, 860, 1000, 1400, 1540, 1900):
        s.put(["tp55", "tp63", "tp64"][s.rs.randint(3)], x, 470)
    for y in (1110, 1330, 1520):
        s.put("tp64", 1000, y)
        s.put("tp55", 1408, y)
    s.put("tp47", 1200, 262)
    s.put("tp83", 1730, 1196)
    s.put("we47", 1000, 330)
    s.put("we47f", 1400, 330)
    s.put("tp45", 1110, 256)
    s.put("tp45", 1290, 256)
    cor = ["tp0", "tp1", "tp2", "tp14", "tp16", "tp46", "tp6", "tp66", "tp134", "tp97", "tp136", "tp143", "cn2", "cn18"]
    cry = ["tp13", "tp3", "tp18", "tp90", "tp5", "tp7", "tp19", "tp87"]
    ruin = ["tp91", "tp65", "tp99", "tp85", "tp44", "wr53", "wr66"]
    near = ndimage.uniform_filter(w.astype(np.float32), 25)
    s.soft[:480, :430] = s.soft[1190:, :430] = False
    s.grove((near > 0.2) * 1.0, cor * 2 + cry + ruin, 100, -8, wild=True)
    s.grove((s.z == 2) * 1.0, cry + ["tp45", "tp55", "tp64"], 16, 40, wild=True)
    s.grove(np.clip(court / 40, 0, 1) * (s.z == 0) * (rd > 60), cor + cry + ruin, 40, 14)
    s.grove((s.z >= 0) * (rd > 60) * np.clip(s.n(120) - 0.7, 0, 1), cor + cry + ruin + ["tp92", "tp93", "tp79"], 16, 26)
    s.sow(np.clip(s.n(110) * 0.8 + 0.2, 0, 1) * (s.z >= 0) * (rd > 24) * ~s.camp, ["tp82", "tp23", "tp31", "tp71", "tp74", "tp43", "tp26", "tp77", "tp104", "tp102", "tp24", "tp42", "tp29", "tp32"], 80, gap=28)
    return s


# ===== 하늘섬 =====
L.PIECE.update({
    "treeg": ("sb", (523, 2, 676, 187), None),
    "treep": ("sb", (675, 2, 796, 152), None),
    "pila": ("sb", (627, 258, 672, 428), None),
    "pilb": ("sb", (680, 314, 737, 434), None),
    "pilc": ("sb", (904, 312, 971, 451), None),
    "garch": ("sb", (747, 285, 894, 453), None),
    "farch": ("sb", (627, 434, 762, 558), None),
    "cpila": ("sb", (764, 458, 825, 607), None),
    "cpilb": ("sb", (825, 518, 883, 664), None),
})


def treep_cut(q):
    q[112:, :32] = 0
    q[112:, 92:] = 0
    return q


L.PIECE["treep"] = ("sb", (675, 2, 796, 152), treep_cut)


def treeg_cut(q):
    q[100:, :22] = 0  # 옆에 있던 바위 조각
    return q


L.PIECE["treeg"] = ("sb", (523, 2, 676, 187), treeg_cut)
S_GRASS = [("sb", (272, 12, 346, 56)), ("sb", (40, 14, 84, 44))]
S_MARB = [("sb", (192, 262, 250, 310)), ("sb", (106, 330, 172, 390))]
S_COB = [("sb", (324, 327, 360, 361)), ("sb", (12, 344, 86, 392))]
S_WAT = [("sb", (192, 192, 276, 234)), ("sb", (106, 182, 174, 230))]
# prettier-ignore
W_SB = [("sb", 275, 378, [(275, 130), (300, 128), (340, 134), (378, 130)], 58), ("sb", 464, 519, [(464, 48), (490, 52), (519, 42)], 54), ("sb", 364, 435, [(364, 48), (400, 54), (435, 44)], 44),
        ("sb", 190, 257, [(190, 132), (230, 126), (257, 136)], 36), ("sb", 392, 465, [(392, 160), (430, 163), (465, 158)], 30)]
S_FL = ["sb41", "sb29", "sb34", "sb47", "sb39", "sb72", "sb64", "sb24", "sb75", "sb76", "sb55", "sb70"]
S_GR = ["sb23", "sb31", "sb27", "sb30", "sb11", "sb37", "sb73", "sb67", "sb113", "sb112", "sb92"]
S_BLADE = [(52, 116, 84), (76, 146, 98), (128, 190, 128), (190, 226, 170)]


def sky_base(s, isl, under, tone=(1, 1, 1), blade=1.0):
    """떠 있는 섬의 땅 · 풀바닥"""
    s.under = under
    s.z[:] = np.where(isl < 0, 0, -1)
    s.z[1560:] = -1  # 섬 밑 바위가 보일 자리
    s.tidy(34, 9000)
    g = s.mat(S_GRASS, lo=0.08, con=0.75, tone=tone)
    s.can[:] = g
    q = s.n(120) + s.n(30, 0.5) + s.n(9, 0.25)
    s.can[q > 0.9] *= np.array([1.09, 1.07, 0.98], np.float32)
    s.can[q < -0.9] *= np.array([0.92, 0.95, 0.98], np.float32)
    c = [tuple(np.array(x) * np.array(tone)) for x in S_BLADE]
    s.blades(np.clip(s.n(60) * 0.5 + 0.3, 0, 1) * blade, c, (9000, 12000, 10000, 4000))
    s.pool = np.zeros((H, W), bool)
    return g


def edge_y(s, x, y=None, lv=0):
    """x 줄에서 섬 아래 끝 y (y에 가까운 것)"""
    e = np.nonzero((s.z[:-1, x] >= lv) & (s.z[1:, x] < lv))[0]
    return int(e[np.argmin(np.abs(e - y))]) if y else int(e.max())


def spring(s, xs, F, w=58):
    """못에서 섬 끝으로 떨어지는 폭포. xs = [(x, 끝에 가까운 y)]. 돌려주는 값: 못 자리"""
    m = np.zeros((H, W), bool)
    P = []
    for x, y in xs:
        e = edge_y(s, x, y)
        a, b = int(x - w / 2), int(x + w / 2)
        for q in range(a - 8, b + 9):  # 폭포 자리는 끝을 곧게
            c = s.z[e - 40 : e + 60, q]
            i = np.arange(len(c)) + e - 40
            c[(i <= e) & (c < 0)] = 0
            c[(i > e) & (c >= 0)] = -1
        m |= s.blob((x, e - 58, w * 0.95, 34), (x + 24, e - 72, w * 0.7, 26)) + s.n(30, 3) + s.n(9, 1.2) < 0
        m |= (np.abs(XX - x) + s.n(20, 2) < w / 2 - 1) & (YY > e - 60) & (YY <= e)
        P.append((x, e))
    m &= s.z >= 0
    s.soft |= ndimage.binary_dilation(m[::2, ::2], iterations=10).repeat(2, 0).repeat(2, 1)
    s.sp = (m, P, F, w)
    return m


def spring_draw(s):
    m, P, F, w = s.sp
    s.pool |= m
    s.water(m, None, deepc=(30, 110, 190), litc=(120, 220, 240), foam=(236, 250, 255), edge=7)
    for x, e in P:
        for q in ((m & (YY > e - 10) & (np.abs(XX - x) < w / 2 + 3)),):
            s.al[q] = np.minimum(s.al[q], 70)
        s.fall(x, w, e, e + F - 8)


def sky_under(s, F=104, tone=(1.0, 1.0, 1.02), walls=None, cloud=26, fade=(206, 222, 244), sidec=(58, 66, 78), rock=None):
    rk = strip(W_SB, s.rs, F=max(F, 110) + 10, deep=[W_SB[1], W_SB[2]], tone=tone) if rock is None else rock
    w = {0: rk}
    w.update(walls or {})
    FF = {0: F}
    FF.update({1: 56} if walls else {})
    s.cliffs(w, FF, fade={"c": fade}, sidec=sidec, jag=0.5, foot=0.8, rimc=1.1)
    s.abyss(fade, 0, 20, 0)
    return rk


def sky_vines(s, tone=(1, 1, 1), cnt=0.7, l=0):
    s.fringe(l, [tuple(np.array(x) * np.array(tone)) for x in S_BLADE[:3]], cnt, (3, 11))


def marble(s, tone=(1, 1, 1), bw=80, bh=64, src=S_MARB, con=0.6, v=0.05):
    """대리석 돌판: 큰 판마다 밝기가 조금씩 다름"""
    c = s.mat(src, lo=0.03, con=con, tone=tone)
    wob = s.n(30, 0.8)
    row = np.floor((YY + wob) / bh).astype(int)
    off = np.where(row % 2, 0, bw // 2)
    cm_ = np.floor((XX + wob + off) / bw).astype(int)
    c *= s.rs.uniform(1 - v, 1 + v * 0.6, (90, 90))[np.clip(row, 0, 89), np.clip(cm_, 0, 89)][..., None]
    gx, gy = np.mod(XX + wob + off, bw), np.mod(YY + wob, bh)
    c[(gx < 2) | (gy < 2)] *= np.array([0.74, 0.74, 0.82], np.float32)
    q = ((gx >= 2) & (gx < 3.4)) | ((gy >= 2) & (gy < 3.4))
    c[q] = np.minimum(255, c[q] * 1.05)
    return c


def paving(s, tone=(0.9, 0.91, 0.94)):
    """섬 길 · 야영지: 자잘한 돌판"""
    return marble(s, tone, 46, 30, S_MARB, 0.5, 0.07)


SKY_CAMP = [("sb108", 70, 700), ("sb95", 404, 752), ("sb96", 78, 1080), ("sb94", 336, 1100), ("sb98", 330, 690), ("treep", 90, 640), ("sb110", 262, 1050)]
CL = ["sb126", "sb129", "sb126f", "sb129f"]


def sh():
    """하피 수정 섬: 풀밭 섬 셋이 넓은 목으로 이어지고, 곳곳에 하늘빛 수정이 솟음"""
    s = Field("sh", 721)
    isl = np.minimum.reduce([
        s.blob((216, 830, 208, 480), (760, 560, 380, 300), (720, 1230, 400, 260), (1330, 900, 350, 260), (1790, 540, 260, 330), (1770, 1240, 280, 270), (1280, 400, 240, 160)),
        s.dist([(300, 832), (760, 560)], [(300, 900), (720, 1230)], [(760, 560), (1330, 900)], [(720, 1230), (1330, 900), (1770, 1240)], [(1330, 900), (1790, 540)], [(1280, 400), (1790, 480)], [(1790, 540), (1800, 1240)]) - 66,
    ]) + s.rough(22, 10, 3)
    g = sky_base(s, isl, (150, 196, 236), (0.98, 1.04, 1.02))
    spring(s, [(800, 850), (1330, 1170)], 100)
    path = paving(s, (0.88, 0.9, 0.94))
    rd = s.dist([(380, 840), (560, 700), (760, 580), (1000, 720), (1290, 860), (1560, 720), (1780, 560)], [(1290, 860), (1540, 1080), (1760, 1240)], [(300, 900), (520, 1140), (740, 1240), (1040, 1080), (1290, 860)]) + s.rough(6, 5, 3)
    road = (rd < 22) & (s.z >= 0) & ~s.sp[0] & (s.n(24) > -1.3)
    s.soft |= rd < 44
    ed = dict(edge=(84, 110, 104), rim=(180, 214, 170))
    s.lay(road, path, **ed)
    camp(s, path, ed, SKY_CAMP)
    sky_under(s)
    sky_vines(s)
    spring_draw(s)
    s.puffs(CL, 26)
    cry = ["sb103", "sb114", "sb45", "sb111", "sb25", "sb54", "sb51", "sb102"]
    tr = ["treeg", "treep", "sb6", "sb44"]
    s.grove(np.clip(s.n(120) - 0.2, 0, 1) * (s.z >= 0) * (rd > 54), cry, 34, 26)
    s.grove(np.clip(s.n(130) - 0.5, 0, 1) * (s.z >= 0) * (rd > 60), tr, 15, 30)
    s.grove(np.clip(s.n(130) - 0.4, 0, 1) * (s.z >= 0), ["sb20", "sb56", "sb71", "sb33"], 12, 24)
    s.grove(np.clip(s.n(90) - 0.2, 0, 1) * (s.z >= 0), S_FL, 44, 8, soft=S_FL)
    s.sow(np.clip(s.n(110) * 0.8 + 0.2, 0, 1) * (s.z >= 0) * ~road * ~s.camp, S_GR + ["sb58", "sb59", "sb40"], 120, gap=20)
    return s


def st():
    """트렌트의 숲섬: 하나로 이어진 큰 섬에 우거진 나무. 가운데 뚫린 하늘 구멍 둘"""
    s = Field("st", 722)
    isl = np.minimum.reduce([s.blob((216, 830, 208, 500), (760, 820, 500, 610), (1330, 820, 520, 640), (1790, 830, 260, 560))]) + s.rough(26, 11, 3)
    hole = s.blob((900, 700, 150, 96), (980, 760, 90, 60), (1500, 1060, 170, 96)) + s.rough(12, 7, 2.5)
    isl = np.maximum(isl, -hole)
    g = sky_base(s, isl, (150, 206, 210), (0.78, 0.9, 0.72))
    spring(s, [(1240, 1440)], 100, 64)
    path = s.mat(DIRT, lo=0.06, con=0.8, tone=(0.88, 0.84, 0.76))
    rd = s.dist([(380, 840), (600, 900), (780, 1000), (1100, 940), (1400, 820), (1700, 800), (1840, 900)], [(600, 900), (620, 560), (900, 460), (1240, 420), (1500, 560), (1700, 800)], [(780, 1000), (820, 1240), (1040, 1300), (1300, 1180), (1500, 1300), (1780, 1160), (1700, 800)]) + s.rough(7, 5, 3)
    road = (rd < 24) & (s.z >= 0) & ~s.sp[0]
    s.soft |= rd < 48
    ed = dict(edge=(74, 84, 56), rim=(150, 184, 104))
    s.lay(road, path, **ed)
    camp(s, path, ed, [x for x in SKY_CAMP if x[0] != "treep"] + [("treeg", 96, 646)])
    s.specks(road, 2400)
    sky_under(s, tone=(0.92, 0.98, 0.94))
    sky_vines(s, (0.8, 0.94, 0.76), 1.0)
    spring_draw(s)
    s.puffs(CL, 24)
    tr = ["treeg", "treeg", "treeg", "treegf", "treegf", "sb44", "sb44", "treep"]
    e = np.clip(1 - np.abs(L.up2(ndimage.distance_transform_edt(s.z[::2, ::2] >= 0) * 2) - 50) / 44, 0, 1)
    s.grove(e * (rd > 70) * ~s.camp * (XX > 440), tr, 40, 4)
    s.grove(np.clip(s.n(140) - 0.5, 0, 1) * (s.z >= 0) * (rd > 66), tr, 12, 24)
    s.grove(np.clip(s.n(130) - 0.6, 0, 1) * (s.z >= 0), ["sb20", "sb71", "fa21", "fa12", "sb128"], 12, 20)
    s.grove(np.clip(s.n(90) - 0.1, 0, 1) * (s.z >= 0), S_FL + ["fa31", "fa45", "fa24", "sb18"], 60, 6, soft=S_FL + ["fa31", "fa45", "fa24", "sb18"])
    s.sow(np.clip(s.n(110) * 0.8 + 0.3, 0, 1) * (s.z >= 0) * ~road * ~s.camp, S_GR + ["fa15", "fa49", "fo37"], 170, gap=16)
    return s


def cloud_tex(s):
    """구름 바닥: 올려 준 구름 그림의 흰색 · 하늘색으로 뭉게뭉게"""
    c = np.zeros((H, W, 3), np.float32)
    c[:] = (232, 240, 252)
    q = s.n(46) + s.n(20, 0.6)
    for a, col in ((0.2, (240, 246, 255)), (0.8, (248, 251, 255)), (1.4, (255, 255, 255))):
        c[q > a] = col
    c[q < -0.6] = (222, 233, 250)
    c[q < -1.3] = (210, 224, 247)
    # 뭉게구름 볼록한 테: 위는 밝게 아래는 하늘빛
    for _ in range(620):
        x, y, r = s.rs.randint(0, W), s.rs.randint(0, H), s.rs.randint(16, 46)
        y0, y1, x0, x1 = max(0, y - r), min(H, y + r), max(0, x - r), min(W, x + r)
        yy, xx = np.mgrid[y0:y1, x0:x1]
        d = np.sqrt((xx - x) ** 2 + ((yy - y) * 1.35) ** 2)
        m = (np.abs(d - r) < 1.6) & (yy > y + r * 0.2)
        c[y0:y1, x0:x1][m] = c[y0:y1, x0:x1][m] * 0.4 + np.array((188, 208, 240)) * 0.6
        m = (d < r - 1.5) & (d > r - 5) & (yy < y - r * 0.3)
        c[y0:y1, x0:x1][m] = 255
    return c


def sc():
    """구름 정령의 구름밭: 폭신한 구름 섬 위에 풀밭과 하얀 나무 · 대리석 길"""
    s = Field("sc", 723)
    isl = np.minimum.reduce([
        s.blob((216, 830, 208, 470), (720, 460, 340, 240), (760, 1180, 360, 280), (1220, 780, 340, 250), (1690, 440, 320, 240), (1720, 1130, 320, 290), (1250, 1330, 260, 160)),
        s.dist([(300, 832), (720, 460)], [(300, 900), (760, 1180)], [(720, 460), (1220, 780)], [(760, 1180), (1220, 780), (1720, 1130)], [(1220, 780), (1690, 440), (1720, 1130)], [(760, 1220), (1250, 1330), (1720, 1200)], [(720, 420), (1690, 400)]) - 64,
    ]) + s.rough(20, 9, 2)
    g = sky_base(s, isl, (166, 202, 244), (1.0, 1.05, 1.06))
    cl = cloud_tex(s)
    d = L.up2(ndimage.distance_transform_edt(s.z[::2, ::2] >= 0) * 2)
    m = (d < 46 + s.n(60, 16) + s.n(18, 5)) | (s.n(150) + s.n(40, 0.4) > 0.75)
    m &= s.z >= 0
    s.lay(m, cl, edge=(170, 200, 214), rim=(214, 236, 220))
    path = s.mat(S_MARB, lo=0.03, con=0.8, tone=(0.98, 0.98, 1.0))
    rd = s.dist([(380, 840), (560, 640), (720, 480), (980, 620), (1220, 780), (1480, 600), (1690, 440)], [(1220, 780), (1480, 960), (1720, 1130)], [(300, 900), (560, 1080), (760, 1190), (1000, 960), (1220, 780)]) + s.rough(4, 4, 2)
    road = (rd < 24) & (s.z >= 0) & (s.n(22) + s.n(8, 0.4) > -1.2)
    s.soft |= rd < 44
    ed = dict(edge=(150, 164, 200), rim=(240, 246, 255))
    s.lay(road, path, **ed)
    camp(s, path, ed, [x for x in SKY_CAMP if x[0] != "treep"] + [("sb6", 96, 646)])
    # 섬 밑도 구름
    cw = np.zeros((130, 1500, 3), np.float32)
    k = np.linspace(0, 1, 130)[:, None, None]
    cw[:] = np.array((236, 243, 255)) * (1 - k) + np.array((176, 200, 240)) * k
    sky_under(s, F=74, rock=cw, sidec=(150, 178, 220), fade=(196, 216, 246))
    s.puffs(CL, 150, (-34, 14), 0.55)
    # 구름 섬 가장자리에 뭉게구름
    tr = ["sb6", "sb6", "sb6f", "treep"]
    s.grove(np.clip(s.n(130) - 0.3, 0, 1) * (s.z >= 0) * (rd > 60), tr, 20, 26)
    s.grove(np.clip(s.n(130) - 0.5, 0, 1) * (s.z >= 0) * (rd > 54), ["sb61", "sb69", "sb84", "sb85", "sb102", "sb103", "sb25", "sb45", "sb87x"][:8], 16, 30)
    fl = ["sb29", "sb34", "sb70", "sb75", "sb24", "sb64"]
    s.grove(np.clip(s.n(90) - 0.2, 0, 1) * (s.z >= 0) * ~m, fl, 36, 8, soft=fl)
    s.sow(np.clip(s.n(110) * 0.8 + 0.2, 0, 1) * (s.z >= 0) * ~m * ~road * ~s.camp, S_GR, 90, gap=20)
    s.sow(m * (d > 20) * (rd > 34) * 1.0, ["sb126"], 16, gap=90)
    return s


def sv():
    """바람 정령의 폭포 섬: 층진 바위 언덕에서 물이 흘러 섬 끝으로 떨어짐"""
    s = Field("sv", 724)
    isl = np.minimum.reduce([
        s.blob((216, 830, 208, 480), (780, 500, 420, 300), (830, 1250, 430, 250), (1500, 560, 420, 330), (1640, 1200, 380, 290)),
        s.dist([(300, 832), (780, 500)], [(300, 900), (830, 1250)], [(780, 500), (1500, 560)], [(830, 1250), (1640, 1200)], [(1500, 560), (1640, 1200)], [(780, 600), (830, 1250)]) - 84,
    ]) + s.rough(22, 10, 3)
    g = sky_base(s, isl, (160, 206, 230), (0.94, 1.02, 0.94))
    hi = np.minimum(s.blob((1500, 400, 330, 130), (1660, 440, 180, 110)), s.blob((780, 330, 300, 110))) + s.rough(9, 6, 2)
    lo2 = s.blob((1700, 1210, 170, 84)) + s.rough(8, 5, 2)
    s.z[((hi < 0) | (lo2 < 0)) & (s.z >= 0)] = 1
    s.tidy(8, 3000)
    spring(s, [(1200, 700), (700, 1480), (1420, 870), (1640, 1480)], 100, 60)
    # 언덕 폭포
    m, P, F, w = s.sp
    F1 = 56
    P2 = []
    for x, y in ((1440, 530), (760, 440)):
        e = edge_y(s, x, y, 1)
        for q in range(x - 34, x + 35):
            c = s.z[e - 40 : e + 40, q]
            i = np.arange(80) + e - 40
            c[(i <= e) & (c < 1)] = 1
            c[(i > e) & (c >= 1)] = 0
        up = (s.blob((x, e - 46, 62, 28)) + s.n(24, 3) + s.n(8, 1.2) < 0) | ((np.abs(XX - x) + s.n(20, 2) < 24) & (YY > e - 50) & (YY <= e))
        dn = s.blob((x, e + F1 + 20, 84, 34)) + s.n(26, 3) + s.n(8, 1.2) < 0
        m |= up & (s.z == 1)
        m |= dn & (s.z == 0) & (YY > e + F1 - 6)
        P2.append((x, e))
    shal = np.zeros((H, W), bool)
    for ln in ([(1440, 640), (1430, 760), (1420, 830)], [(760, 540), (900, 600), (1080, 610), (1200, 640)]):
        shal |= (s.dist(ln) + s.n(40, 5) + s.n(12, 2) < 26) & (s.z == 0) & ~m
    s.soft |= ndimage.binary_dilation((m | shal)[::2, ::2], iterations=9).repeat(2, 0).repeat(2, 1)
    path = paving(s, (0.88, 0.91, 0.92))
    rd = s.dist([(380, 840), (560, 700), (840, 680), (1000, 760), (1080, 840)], [(300, 900), (560, 1140), (900, 1240), (1260, 1230), (1500, 1280), (1700, 1340)], [(840, 680), (850, 1000), (880, 1240)], [(1560, 640), (1700, 860), (1600, 1080), (1500, 1280)], [(1560, 640), (1760, 600)]) + s.rough(6, 5, 3)
    road = (rd < 22) & (s.z == 0) & ~m & ~shal
    s.soft |= rd < 44
    ed = dict(edge=(84, 110, 100), rim=(180, 214, 170))
    s.lay(road, path, **ed)
    camp(s, path, ed, SKY_CAMP)
    s.steps(1, 1650, 110, F1)
    s.steps(1, 930, 100, F1, yhint=430)
    s.steps(1, 1700, 104, F1, yhint=1290)
    rk = strip(W_SB, s.rs, F=120, deep=[W_SB[1], W_SB[2]])
    sky_under(s, walls={1: rk}, rock=rk)
    sky_vines(s)
    sky_vines(s, l=1)
    s.draw_steps(path, rk, ["sb134", "sb81", "sb12", "sb33"], dark=(70, 74, 92))
    s.pool |= m | shal
    s.water(m, shal, bed=path * 0.86, deepc=(30, 110, 190), litc=(120, 220, 240), foam=(236, 250, 255), edge=7)
    for x, e in P:
        q = m & (YY > e - 10) & (np.abs(XX - x) < w / 2 + 3)
        s.al[q] = np.minimum(s.al[q], 70)
        s.fall(x, w, e, e + F - 8)
    for x, e in P2:
        s.fall(x, 44, e, e + F1)
    s.puffs(CL, 30)
    tr = ["treep", "treep", "treeg", "sb44", "sb6"]
    s.grove(np.clip(s.n(130) - 0.4, 0, 1) * (s.z >= 0) * (rd > 60), tr, 20, 24)
    s.grove(np.clip(s.n(130) - 0.4, 0, 1) * (s.z >= 0), ["sb20", "sb56", "sb71", "sb128", "sb33"], 18, 20)
    s.grove(np.clip(s.n(90) - 0.1, 0, 1) * (s.z >= 0), S_FL + ["sb18", "sb35"], 50, 8, soft=S_FL + ["sb18", "sb35"])
    s.sow(np.clip(s.n(110) * 0.8 + 0.2, 0, 1) * (s.z >= 0) * ~road * ~(m | shal) * ~s.camp, S_GR, 130, gap=20)
    return s


def sn():
    """천사 석상의 신전: 대리석 뜰과 계단, 기둥 줄 · 분수 · 정원"""
    s = Field("sn", 725)
    isl = np.minimum.reduce([
        s.blob((216, 830, 208, 480)), s.box((520, 170, 1960, 700)), s.box((560, 640, 980, 1500)), s.box((1420, 640, 1960, 1500)), s.box((900, 1080, 1500, 1500)), s.box((300, 760, 640, 940)),
    ]) + s.rough(9, 6, 2.5)
    g = sky_base(s, isl, (188, 190, 236), (0.98, 1.02, 1.0))
    ter = np.minimum(s.box((840, 120, 1640, 430)), s.box((1090, 380, 1390, 500))) + s.rough(3, 3, 1.5)
    s.z[(ter < 0) & (s.z >= 0)] = 1
    s.tidy(5)
    mb = marble(s)
    gdn = np.minimum.reduce([s.box((600, 260, 780, 600)), s.box((1700, 260, 1900, 600)), s.box((640, 1000, 880, 1400)), s.box((1520, 1000, 1860, 1400)), s.box((1060, 1220, 1340, 1420))]) + s.rough(6, 5, 2)
    pm = ((gdn > 0) & (XX > 466 + s.n(60, 10) + s.n(16, 5)) & (s.z >= 0) & (s.n(60) + s.n(20, 0.6) + s.n(8, 0.3) < 1.7)) | (s.z == 1)
    s.lay(pm, mb, edge=(120, 122, 150), rim=(206, 226, 200))
    for a, b, k in ((0, 3, 0.62), (3, 9, 1.06), (9, 11, 0.8)):
        q = (gdn >= a) & (gdn < b) & pm
        s.can[q] = np.minimum(255, mb[q] * k)
    s.can[s.z == 1] = np.minimum(255, s.can[s.z == 1] * 1.03)
    gold = np.array([222, 176, 104], np.float32)
    d_ = np.sqrt((XX - 1240) ** 2 + ((YY - 600) / 0.72) ** 2)
    for r, w in ((86, 2.4), (74, 1.4), (40, 1.6)):
        q = (np.abs(d_ - r) < w) & pm
        s.can[q] = s.can[q] * 0.3 + gold * 0.7
    for a in range(16):
        for k in np.linspace(40 if a % 2 else 14, 74, 120):
            x, y = int(1240 + np.cos(a * np.pi / 8) * k), int(600 + np.sin(a * np.pi / 8) * k * 0.72)
            s.can[y : y + 2, x : x + 2] = s.can[y : y + 2, x : x + 2] * 0.35 + gold * 0.65
    for x, y, nm in ((700, 760, "sb48"), (1690, 760, "sb48"), (900, 1160, "sb65"), (1450, 1160, "sb65"), (700, 1460, "sb48"), (1690, 1460, "sb48")):
        s.bake(nm, x, y, sh=False)
    rd = s.dist([(380, 840), (700, 840), (720, 700), (1240, 640), (1680, 700), (1690, 900), (1450, 1180), (1200, 1150), (930, 1180), (700, 840)])
    s.soft |= rd < 44
    camp(s, mb, dict(edge=(120, 122, 150), rim=(206, 226, 200)), [x for x in SKY_CAMP if x[0] != "treep"] + [("sb93", 90, 660)])
    s.steps(1, 1240, 190, 56, yhint=500, st=14)
    s.steps(1, 940, 110, 56, yhint=430, st=14)
    s.steps(1, 1540, 110, 56, yhint=430, st=14)
    q = quilt([L.src(*S_MARB[0])], s.rs, 1500, 140, ps=40, ov=12)
    wall = L.masonry(q * np.array([0.86, 0.86, 0.94], np.float32), s.rs, F=110, ch=15, bw=(24, 48), dark=(110, 108, 138))
    sky_under(s, walls={1: wall})
    s.draw_steps(mb * 1.02, wall, (), dark=(112, 110, 140), k=0.42, lite=1.02)
    s.puffs(CL, 26)
    for x in (880, 1010, 1470, 1600):
        s.put("sb61", x, 412)
    for x, y in ((560, 720), (820, 720), (1100, 720), (1380, 720), (1640, 640), (1940, 720)):
        s.put(["pila", "pilc", "sb69"][s.rs.randint(3)], x, y - 24)
    for y in (880, 1040, 1200, 1360):
        for x in (590, 950, 1450, 1930):
            if s.fits("sb69", x, y, 10):
                s.put(["sb69", "sb84", "sb85", "pilb"][s.rs.randint(4)], x, y)
    s.put("sb79", 1240, 330)
    s.put("sb82", 1090, 330)
    s.put("sb82f", 1390, 330)
    s.put("sb80", 1240, 220)
    s.put("sb97", 1200, 1330)
    s.put("sb60", 1800, 440)
    s.put("sb79", 690, 460)
    s.put("sb97", 760, 1230)
    s.put("sb79", 1690, 1240)
    for x, y in ((1120, 480), (1360, 480), (1120, 1180), (1290, 1180)):
        s.put("sb105", x, y)
    gm = (gdn < -8) * (s.z == 0)
    s.grove(gm * 1.0, ["treep", "sb6", "sb44", "sb44"], 22, 4)
    s.grove(gm * 1.0, S_FL, 60, 0, soft=S_FL)
    s.grove(np.clip(s.n(120) - 0.9, 0, 1) * pm * (rd > 60), ["sb102", "sb103", "sb93", "sb106", "pilb", "sb110"], 12, 40)
    s.sow(gm * 1.0 + (s.z >= 0) * ~pm * ~s.camp * 0.5, S_GR, 90, gap=16)
    s.sow(np.clip(s.n(90) - 0.8, 0, 1) * pm * ~s.camp, ["sb112", "sb92", "sb113", "sb12", "sb134", "sb78"], 40, gap=30)
    return s


def sy():
    """용의 둥지: 보랏빛 저녁 하늘에 뜬 큰 둥지. 바위 턱과 수정 가시"""
    s = Field("sy", 726)
    isl = np.minimum.reduce([
        s.blob((216, 830, 208, 480), (1180, 820, 560, 520), (1790, 900, 280, 330), (1640, 380, 260, 180), (660, 380, 260, 180), (600, 1330, 260, 180), (1640, 1390, 280, 150)),
        s.dist([(300, 832), (1180, 820), (1800, 910)], [(300, 760), (660, 380), (1000, 520)], [(300, 900), (600, 1330), (980, 1200)], [(1640, 380), (1400, 560)], [(1640, 380), (1800, 800)], [(1640, 1390), (1400, 1120)], [(1640, 1390), (1800, 1000)]) - 72,
    ]) + s.rough(24, 11, 3)
    g = sky_base(s, isl, (150, 150, 214), (0.8, 0.84, 0.92), 0.7)
    rkf = s.mat(GR_STONE, lo=0.08, con=0.7, tone=(1.14, 1.08, 1.2))
    dn = np.sqrt((XX - 1180) ** 2 + ((YY - 820) / 0.8) ** 2)
    q = s.n(120) + s.n(34, 0.5) + s.n(9, 0.25)
    m = ((dn < 400 + s.n(60, 30) + s.n(18, 8)) | (q > 0.9)) & (s.z >= 0)
    s.lay(m, rkf, edge=(70, 72, 110), rim=(160, 180, 178))
    # 둥지 고리: 바위 턱 (남쪽 셋 · 옆으로 드나드는 길)
    ring = np.abs(dn - 380 + s.n(70, 12) + s.n(22, 5)) - 30
    ang = np.degrees(np.arctan2((YY - 820) / 0.8, XX - 1180))
    gap = np.zeros((H, W), bool)
    for a in (0, 180, 62, 118, -60, -120):
        gap |= np.abs((ang - a + 180) % 360 - 180) < 19 + s.n(40, 2)
    s.z[(ring < 0) & ~gap & (s.z >= 0)] = 1
    s.tidy(7, 1200)
    nest = paving(s, (0.84, 0.82, 0.98))
    s.lay((dn < 210 + s.n(40, 10) + s.n(12, 4)), nest, edge=(84, 82, 120), rim=(190, 190, 220))
    rd = s.dist([(380, 840), (800, 830), (1180, 820), (1560, 830), (1885, 930)], [(300, 760), (660, 400), (980, 560)], [(300, 900), (600, 1320), (1000, 1160)], [(1400, 1140), (1640, 1380), (1840, 1040)], [(1400, 540), (1640, 390), (1860, 800)])
    s.soft |= (rd < 44) | ((np.abs(XX - 1885) < 130) & (np.abs(YY - 960) < 130)) | (dn < 200)
    path = paving(s, (0.82, 0.81, 0.96))
    ed = dict(edge=(84, 82, 120), rim=(190, 200, 210))
    s.lay((rd + s.rough(6, 5, 3) < 22) & (s.z == 0) & (dn > 250) & (s.n(24) > -1.2), path, **ed)
    camp(s, path, ed, [x for x in SKY_CAMP if x[0] != "treep"] + [("sb103", 90, 650)])
    rk = strip(W_SB, s.rs, F=130, deep=[W_SB[1], W_SB[2]], tone=(0.86, 0.84, 1.02))
    s.can[s.z == 1] = (rkf * np.array([0.98, 0.96, 1.02], np.float32))[s.z == 1]
    s.no |= s.z == 1
    sky_under(s, F=112, rock=rk, walls={1: rk}, fade=(170, 166, 222), sidec=(50, 46, 84))
    sky_vines(s, (0.78, 0.82, 0.9), 0.6)
    s.puffs(CL, 26)
    cry = ["sb114", "sb45", "sb111", "sb25", "sb54", "sb51", "sb103", "cn3", "tp18", "tp90", "tp19"]
    s.grove((s.z == 1) * 1.0, cry + ["sb20", "sb71", "gr10", "gr12", "gr24"], 46, 0, wild=True)
    s.grove(np.clip(s.n(120) - 0.2, 0, 1) * (s.z == 0) * (rd > 56) * (dn > 440), cry, 32, 22)
    s.grove(np.clip(s.n(130) - 0.4, 0, 1) * (s.z == 0) * (rd > 60) * (dn > 440), ["sb6", "treep", "sb20", "sb56", "sb71", "gr10", "gr24"], 24, 22)
    fl = ["sb29", "sb34", "sb24", "sb64", "sb22"]
    s.grove(np.clip(s.n(90) - 0.2, 0, 1) * (s.z == 0) * ~m, fl, 40, 8, soft=fl)
    s.sow(np.clip(s.n(110) * 0.8 + 0.2, 0, 1) * (s.z == 0) * (dn > 230) * ~s.camp, S_GR[:6] + ["sb58", "sb59", "sb134", "sb77", "sb78", "sb12"], 110, gap=22)
    return s


SEA = "oc oj op om oa ot".split()
ZONES = dict(mw=mw, mk=mk, mg=mg, ms=ms, my=my, mf=mf, oc=oc, oj=oj, op=op, om=om, oa=oa, ot=ot, sh=sh, st=st, sc=sc, sv=sv, sn=sn, sy=sy)
SKY = "sh st sc sv sn sy".split()


def run(k):
    s = ZONES[k]()
    d = s.finish(hgt=k[0] == "m", dark=1.0 if k in SKY else 0.6)
    if k[0] == "m":
        d["n"] = 1  # 높이가 그림에 그려져 있음 (elite.js가 덧칠 안 함)
    im = s.image()
    if PV:
        bg = Image.new("RGBA", (W, H), getattr(s, "under", (44, 104, 150)) + (255,))
        for x, y, w, h in d.get("f", []):
            bg.paste((120, 176, 220, 255), (x, y, x + w, y + h))
        im2 = im.convert("RGBA")
        bg.alpha_composite(im2)
        for x, y, nm in d["o"]:
            q = L.sprite(nm[1:])
            bg.paste(q, (x - q.width // 2, y + 6 - q.height), q)
        bg.convert("RGB").save(os.path.join(PV, k + ".png"))
        kp = np.repeat(np.repeat(s.keep, 8, 0), 8, 1)
        v = np.asarray(bg.convert("RGB")).copy()
        v[~kp] = v[~kp] * 0.45 + np.array([200, 30, 30]) * 0.55
        Image.fromarray(v[::2, ::2]).save(os.path.join(PV, k + "_w.png"))
    else:
        f = "sky" if k in SKY else "df"
        im.save(A("img", "%s_%s_bg.webp" % (f, k)), quality=88, method=6, exact=False)
    return k, d


def load(f, v):
    return json.loads(re.search(r"var %s = (\{.*\});" % v, open(A("js", f)).read()).group(1))


def main():
    ks = [a for a in sys.argv[1:] if a in ZONES] or list(ZONES)
    if "--art" in sys.argv:
        return art()
    with Pool(min(4, len(ks))) as p:
        out = dict(p.imap_unordered(run, ks))
    if PV:
        return
    for f, v, pre, head in (("df-data.js", "DF_DATA", "df", "산 · 바다"), ("sky-data.js", "SKY_DATA", "sky", "하늘섬")):
        D = load(f, v)
        new = {k: d for k, d in out.items() if (k in SKY) == (pre == "sky")}
        if not new:
            continue
        D.update(new)
        old = set(os.listdir(A("img")))
        use = {o[2] for d in D.values() for o in d["o"]}
        for nm in sorted(use):
            if nm[0] == "t" and re.match(r"t(%s|[a-z]{2,}\d*f?$)" % "|".join(L.SH), nm):
                L.sprite(nm[1:]).quantize(colors=256, method=Image.Quantize.FASTOCTREE).save(A("img", "%s_o_%s.png" % (pre, nm)), optimize=True)
        for x in old:  # 이제 안 쓰는 새 장식 그림 지움 (예전 이름은 다른 차원이 같이 써서 안 건드림)
            m = re.match(r"%s_o_(t[a-z]{2,}\d*f?)\.png$" % pre, x)
            if m and m.group(1) not in use and (m.group(1)[1:] in L.PIECE or m.group(1)[1:3] in L.SH):
                os.remove(A("img", x))
        with open(A("js", f), "w") as h:
            h.write("/* tools/build-far-fields.py가 만듦 — 직접 고치지 않음. %s 사냥터: m 걸을 곳(8px 칸 비트) · h 높이(2비트) · o 장식 [x, y, 이름] · u 밑이 비치는 64px 칸 · f 폭포 */\n" % head)
            h.write("// prettier-ignore\nvar %s = " % v + json.dumps(D, separators=(",", ":")) + ";\n")
        print(f, "장식 종류", len(use))


def loop8(t, amp=(2.6, 1.3, 2.0, 1.1)):
    """이어 붙는 128px 무늬 → 물결치는 8장면"""
    N = 128
    y, x = np.mgrid[0:N, 0:N]
    w = 2 * np.pi / N
    out = np.zeros((N, N * 8, 3), np.uint8)
    for f in range(8):
        a = f / 8 * 2 * np.pi
        dx = amp[0] * np.sin(w * 2 * y + a) + amp[1] * np.sin(w * (x * 2 + y * 3) - a)
        dy = amp[2] * np.sin(w * 2 * x - a) + amp[3] * np.sin(w * (y * 3 - x) + a)
        out[:, f * N : f * N + N] = t[np.round(y + dy).astype(int) % N, np.round(x + dx).astype(int) % N]
    return Image.fromarray(out)


def wrap(t, w, h, B, rs):
    """끝과 처음이 이어지게 (넘친 B칸을 앞과 이음새로 붙임)"""
    for ax, n in ((0, h), (1, w)):
        t = np.moveaxis(t, ax, 0)
        a, b = t[n : n + B], t[:B]
        c = L.seam(((a - b) ** 2).sum(2).T)
        m = np.arange(B)[:, None] >= c[None]
        q = t[:n].copy()
        q[:B] = np.where(m[..., None], b, a)
        t = np.moveaxis(q, 0, ax)
    return t


def art():
    """움직이는 물 · 폭포 · 구름 그림"""
    rs = np.random.RandomState(5)
    # 폭포 0 = 산 폭포 (mtn-tiles-fall 큰 그림의 물줄기 두 곳)
    ps = [L.src("fa", b) for b in ((319, 418, 339, 470), (382, 528, 400, 578), (317, 304, 331, 342))]
    t = np.zeros((128 + 16, 64 + 8, 3), np.float32)
    x = 0
    while x < 72:
        p = ps[rs.randint(3)]
        j = rs.randint(0, p.shape[1] - 6)
        w = min(rs.randint(4, 9), p.shape[1] - j, 72 - x)
        y = -rs.randint(0, 30)
        while y < 144:
            for i in range(p.shape[0]):
                if 0 <= y + i < 144:
                    k = min(1, (i + 1) / 10) if y > 0 else 1
                    t[y + i, x : x + w] = t[y + i, x : x + w] * (1 - k) + p[i, j : j + w] * k
            y += p.shape[0] - 10
        x += w
    t = wrap(t, 64, 128, 8, rs)
    m = t.mean((0, 1))
    t = np.array([104, 160, 212]) + (t - m) * 1.25
    Image.fromarray(np.clip(L.crisp(t, 18), 0, 255).astype(np.uint8)).save(A("img", "ter_fall0.webp"), lossless=True)

    # 바다 물 1~4 (유저 타일에서 이어 붙게)
    pat = {}
    for n, code, bs, tone in (
        (1, "wr", ((182, 14, 250, 84), (182, 98, 250, 166)), (0.96, 1.0, 1.0)),
        (2, "jf", ((264, 8, 338, 84), (264, 94, 338, 164)), (1, 1, 1)),
        (4, "cn", ((230, 8, 296, 74), (230, 85, 296, 148)), (1, 1, 1)),
        (5, "tp", ((208, 8, 268, 64), (208, 74, 268, 130)), (1, 1, 1)),
        (6, "sb", ((192, 192, 276, 234), (106, 182, 174, 230)), (1, 1, 1)),
    ):
        q = L.quilt([L.src(code, b) for b in bs], rs, 148, 148, ps=36, ov=12)
        q = L.flat(q, 0.12) if hasattr(L, "flat") else q
        q = wrap(np.asarray(q, np.float32), 128, 128, 16, rs)
        m = q.mean((0, 1))
        lo = np.stack([ndimage.gaussian_filter(q[..., i], 14, mode="wrap") for i in range(3)], -1)
        q = np.clip((m + (q - lo)) * np.array(tone), 0, 255)
        pat[n] = q
        loop8(q.astype(np.uint8)).save(A("img", "ter_w%d.webp" % n), lossless=True)
    # 바다 밑에 어른거리는 물결 빛 (물 타일의 밝은 줄만)
    q = L.quilt([L.src("wr", b) for b in ((182, 14, 250, 84), (182, 98, 250, 166))], rs, 148, 148, ps=44, ov=12)
    q = wrap(np.asarray(q, np.float32), 128, 128, 16, rs).mean(2)
    v = q - ndimage.gaussian_filter(q, 8, mode="wrap")
    v = np.clip((v - np.percentile(v, 78)) / (np.percentile(v, 98) - np.percentile(v, 78)), 0, 1)
    v = np.round(ndimage.zoom(v, 2, order=1, mode="grid-wrap", grid_mode=True) * 3) / 3
    N = 256
    y, x = np.mgrid[0:N, 0:N]
    w = 2 * np.pi / N
    o = np.zeros((N, N * 8, 4), np.uint8)
    o[..., :3] = (214, 244, 255)
    for f in range(8):
        a = f / 8 * 2 * np.pi
        dx = 5 * np.sin(w * 2 * y + a) + 3 * np.sin(w * (x * 2 + y * 3) - a)
        dy = 4 * np.sin(w * 2 * x - a) + 3 * np.sin(w * (y * 3 - x) + a)
        o[:, f * N : f * N + N, 3] = v[np.round(y + dy).astype(int) % N, np.round(x + dx).astype(int) % N] * 255
    Image.fromarray(o).save(A("img", "ter_caus.webp"), lossless=True)
    # 구름: 위 = 가까운 구름, 아래 = 먼 구름 (320×160 칸 넷)
    parts = ["sb126", "sb126f", "sb129", "sb129f"]
    seed = rs.randint(9999)
    for nm, tone, far in (("ter_cloud", (1, 1, 1), (214, 229, 250)), ("ter_cloud1", (0.74, 0.71, 0.9), (150, 150, 204))):
        rs = np.random.RandomState(seed)
        out = Image.new("RGBA", (1280, 320))
        for r in range(2):
            for i in range(4):
                c = Image.new("RGBA", (320, 160))
                ps = []
                for _ in range(rs.randint(8, 13) if r == 0 else rs.randint(3, 6)):
                    im = L.sprite(parts[rs.randint(4)])
                    a = rs.uniform(0, 6.28)
                    d = rs.uniform(0, 1) ** 0.6
                    ps.append((80 + np.sin(a) * d * (30 if r == 0 else 22), 160 + np.cos(a) * d * (90 if r == 0 else 60), im))
                for yy, xx, im in sorted(ps, key=lambda p: p[0]):
                    c.alpha_composite(im, (int(np.clip(xx - im.width // 2, 0, 319 - im.width)), int(np.clip(yy - im.height // 2, 0, 159 - im.height))))
                q = np.asarray(c).astype(np.float32)
                s = ndimage.binary_erosion(q[..., 3] > 0, iterations=2)  # 안쪽 겹친 테두리는 옅은 하늘빛으로
                q[s, :3] = np.maximum(q[s, :3], np.array([212, 226, 249]))
                q[..., :3] *= np.array(tone)
                if r:
                    q[..., :3] = q[..., :3] * 0.4 + np.array(far, np.float32) * 0.6
                out.paste(Image.fromarray(q.astype(np.uint8)), (i * 320, r * 160))
        out.save(A("img", nm + ".webp"), lossless=True)


PV = sys.argv[sys.argv.index("--pv") + 1] if "--pv" in sys.argv else None
if __name__ == "__main__":
    main()
