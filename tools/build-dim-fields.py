"""⚠ 2026.12.26부터 산 · 바다 12곳의 지형은 tools/build-far-fields.py가 만듦. 이 파일을 그대로 돌리면 새 지형이 옛 지형으로 덮임.
산(Lv.501~750)·바다(Lv.751~1000) 사냥터 바닥 그림 + 걸을 곳 + 장식 배치 (유저 그림 2026.12.19).
유저 말: "그림 만들었어 아이템이랑 배경 몇개는 아직 못만들었으니까 간단하게 해놔 너가 만들어서 굳이 붙이지 말고"
 → 유저 시트에 있는 타일·장식만 씀(새로 그린 그림 없음). 사냥터는 네모난 땅 하나 + 둘레를 큰 장식(바위·절벽·산호·나무)으로 막음.
재료(assets-src): 바다 sea-tiles-{coast,wreck,jelly,ruins,weed,canyon,temple}-src · 산 mtn-tiles-{fall,forest,rock,ledge,snow-a,snow-b,snow-c}-src
 - ruins·canyon·temple 시트는 흐린 바탕이 깔려 있어 매끈한 곳으로 바탕 색을 추정해 색 차이로 지움(bg_remove)
 - 바닥: 시트 왼쪽 위 타일 칸을 잘라 가장자리를 흐리게 겹쳐 깔고(quilt) 잡음 모양으로 두세 가지 바닥을 섞음
 - 장식: 시트에서 이어진 덩어리를 자동으로 찾아 크기로 나눔: 큰 것(막힘, js trees로 사람과 앞뒤) · 중간(지나감, trees) · 작은 것(바닥에 그려 넣음)
출력: img/df_<구역>_bg.webp · img/df_o_<이름>.png · js/df-data.js (걸을 곳 8px 칸 비트 · 장식 자리)
python3 tools/build-dim-fields.py [구역…]  (구역을 주면 그것만 다시, 나머지는 df-data.js 값 그대로)"""
from PIL import Image
import numpy as np
from scipy import ndimage
import os, sys, re, json, base64, random

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ZW, ZH, CELL = 2080, 1664, 8
CAMP = (26, 520, 429, 1144)  # js/dim-fields.js 야영지 사각형(구역 기준)과 같게
INSET = (64, 96, 60, 70)  # 걸을 곳 안쪽 여백 왼·위·오른·아래

# 시트: 코드 → (파일, 장식 배율, 타일 칸 영역, 건너뛸 영역들(이펙트 줄), 알파 기준, 바탕 지우기)
# prettier-ignore
SHEETS = {
    "ca": ("sea-tiles-coast", 1.0, (0, 0, 465, 225), [], 60, 0),
    "wr": ("sea-tiles-wreck", 1.0, (0, 0, 680, 175), [(160, 625, 1010, 750)], 60, 0),
    "jf": ("sea-tiles-jelly", 0.85, (0, 0, 600, 175), [(200, 640, 1125, 750)], 110, 0),
    "ru": ("sea-tiles-ruins", 1.1, (0, 0, 600, 175), [(0, 635, 1125, 750), (690, 550, 1125, 632)], 60, 1),
    "we": ("sea-tiles-weed", 1.45, (0, 0, 435, 130), [(70, 478, 843, 562)], 110, 0),
    "cn": ("sea-tiles-canyon", 1.0, (0, 0, 535, 155), [(150, 628, 1125, 750)], 60, 1),
    "tp": ("sea-tiles-temple", 1.0, (0, 0, 545, 140), [(300, 648, 1125, 750)], 60, 1),
    "fa": ("mtn-tiles-fall", 1.4, (0, 0, 580, 162), [], 60, 0),
    "fo": ("mtn-tiles-forest", 1.3, (0, 0, 515, 168), [], 110, 0),
    "ro": ("mtn-tiles-rock", 1.3, (0, 0, 545, 152), [], 60, 0),
    "le": ("mtn-tiles-ledge", 0.62, (0, 0, 0, 0), [], 60, 0),
    "na": ("mtn-tiles-snow-a", 1.05, (0, 0, 0, 0), [], 60, 0),
    "nb": ("mtn-tiles-snow-b", 0.9, (1125, 100, 1515, 305), [], 60, 0),
    "nc": ("mtn-tiles-snow-c", 1.0, (730, 5, 1070, 155), [], 60, 0),
    # 폐광(유저 그림 2026.12.20, 고블린 광산을 이 그림으로 새로): 바탕은 tools/clean-mine-sheet.py가 지운 것
    "mi": ("mine-tiles-clean", 0.95, (0, 0, 800, 222), [], 60, 0),
    "gr": ("mtn-tiles-griff", 1.0, (0, 0, 360, 245), [], 60, 0),  # 천둥 그리핀 새 시트 (유저 2026.12.20)
}
# 타일 칸 (시트, x0, y0, x1, y1) — 칸 테두리를 5px 안쪽으로
def ev(x0, n, step, w):
    return [(round(x0 + k * step), round(x0 + k * step + w)) for k in range(n)]


# 바닥에 그려 넣는 납작한 것(얼음판 등)이 있는 곳 → 종류 F (막지 않음)
FLAT = {"na": [(0, 540, 560, 750), (195, 385, 355, 545)], "nc": [(310, 500, 470, 560)]}
# prettier-ignore
GRID = {
    "ca": ([(16, 113), (124, 220), (232, 337), (349, 448), (462, 559)], [(18, 114), (122, 218)]),
    "wr": ([(12, 91), (95, 172), (175, 254), (259, 339), (344, 423), (428, 506), (511, 590), (595, 676)], [(10, 90), (94, 172)]),
    "jf": ([(8, 87), (91, 172), (176, 257), (261, 342), (346, 426), (430, 511), (515, 595)], [(6, 89), (92, 172)]),
    "ru": (ev(8, 7, 84.3, 80), [(8, 88), (92, 172)]),
    "we": (ev(8, 7, 61, 59), [(6, 67), (69, 128)]),
    "cn": (ev(6, 7, 75.5, 72), [(6, 78), (81, 152)]),
    "tp": (ev(6, 8, 68.2, 65), [(6, 68), (71, 135)]),
    "fa": ([(7, 83), (89, 165), (171, 248), (253, 330), (336, 412), (418, 494), (500, 577)], [(5, 79), (85, 160)]),
    "fo": ([(5, 86), (90, 172), (175, 257), (261, 343), (346, 428), (432, 512)], [(3, 84), (85, 167)]),
    "ro": ([(7, 74), (81, 151), (160, 228), (235, 305), (313, 386), (394, 466), (475, 543)], [(5, 73), (80, 151)]),
    "nb": ([(1129, 1215), (1221, 1312), (1323, 1409), (1420, 1506)], [(104, 194)]),
    "nc": ([(737, 821), (829, 908), (915, 991), (999, 1065)], [(11, 85), (91, 151)]),
    "mi": (ev(13, 7, 112.5, 101), [(10, 110), (119, 217)]),
    "gr": ([(7, 111), (121, 231), (237, 345)], [(13, 128), (139, 240)]),
}
TS = 104  # 바닥 타일 한 칸 크기(그림에서)


def bg_remove(im, thr=34):
    a = np.asarray(im).astype(float)
    C = a[..., :3]
    L = C @ [0.3, 0.59, 0.11]
    G = np.hypot(ndimage.sobel(L, 1), ndimage.sobel(L, 0))
    d = np.abs(C - ndimage.gaussian_filter(C, (2.5, 2.5, 0))).sum(2)
    sm = ndimage.uniform_filter(((G < 40) & (d < 16)).astype(float), 5) > 0.85
    lab, n = ndimage.label(sm)
    sz = ndimage.sum(sm, lab, range(1, n + 1))
    bg = np.isin(lab, [i + 1 for i in range(n) if sz[i] > 4000])
    for it in range(2):
        w = ndimage.gaussian_filter(bg.astype(float), 18) + 1e-6
        est = np.dstack([ndimage.gaussian_filter(C[..., c] * bg, 18) / w for c in range(3)])
        bg = np.sqrt(((C - est) ** 2).sum(2)) < thr
    fg = ndimage.binary_opening(~bg, iterations=1)
    lab, n = ndimage.label(fg)
    sz = ndimage.sum(fg, lab, range(1, n + 1))
    fg = ndimage.binary_fill_holes(np.isin(lab, [i + 1 for i in range(n) if sz[i] > 60]))
    q = np.asarray(im).copy()
    q[..., 3] = np.where(fg, 255, 0)
    return Image.fromarray(q)


SRC, OBJ = {}, {}  # 시트 원본 · 장식 {이름: (그림, 종류 B/M/S, 발 너비)}


def inside(b, r):
    return b[0] < r[2] and b[2] > r[0] and b[1] < r[3] and b[3] > r[1]


def load_sheet(code):
    fn, sc, tile, skip, th, rm = SHEETS[code]
    im = Image.open(os.path.join(ROOT, "assets-src", fn + "-src.webp")).convert("RGBA")
    SRC[code] = im
    cut = bg_remove(im) if rm else im
    q = np.asarray(cut).copy()
    m = q[..., 3] > th
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=2))
    for i, s in enumerate(ndimage.find_objects(lab)):
        b = (s[1].start, s[0].start, s[1].stop, s[0].stop)
        mm = m[s] & (lab[s] == i + 1)
        cnt = mm.sum()
        if cnt < 120 or inside(b, tile) or any(inside(b, r) and (b[2] - b[0]) * (b[3] - b[1]) < 40000 for r in skip):
            continue
        w, h = (b[2] - b[0]) * sc, (b[3] - b[1]) * sc
        if w > 360 or h > 300 or cnt / ((b[2] - b[0]) * (b[3] - b[1])) < 0.18:
            continue  # 큰 풍경 그림·흩어진 이펙트는 안 씀
        sub = q[s].copy()
        sub[..., 3] = np.where(mm, 255, 0)
        o = Image.fromarray(sub)
        o = o.resize((max(1, round(o.width * sc)), max(1, round(o.height * sc))), Image.NEAREST if sc >= 1 else Image.BOX)
        oa = np.asarray(o).copy()
        oa[..., 3] = np.where(oa[..., 3] >= 110, 255, 0)
        o = Image.fromarray(oa)
        bb = o.getchannel("A").getbbox()
        if not bb:
            continue
        o = o.crop(bb)
        A = np.asarray(o)[..., 3] > 0
        rows = A[int(A.shape[0] * 0.82):]
        cols = np.where(rows.any(0))[0]
        fw = (cols.max() - cols.min() + 1) if len(cols) else o.width
        kind = "B" if (o.height >= 92 or o.width >= 120) else ("M" if o.height >= 44 else "S")
        if any(inside(b, r) and b[0] >= r[0] - 4 and b[2] <= r[2] + 4 for r in FLAT.get(code, [])):
            kind = "F"
        nm = "%s%d" % (code, len([k for k in OBJ if k.startswith(code)]))
        OBJ[nm] = (o, kind, fw, (b[0] + b[2]) // 2, (b[1] + b[3]) // 2)


def tiles(spec):
    """spec: [(시트, 줄, 칸)] → 타일 그림 목록 (TS×TS)"""
    out = []
    for code, r, c in spec:
        if code not in SRC:
            load_sheet(code)
        xs, ys = GRID[code]
        x0, x1 = xs[c]
        y0, y1 = ys[r]
        t = SRC[code].crop((x0 + 5, y0 + 5, x1 - 5, y1 - 5)).convert("RGBA")
        q = np.asarray(t).copy()
        q[..., 3] = 255
        out.append(Image.fromarray(q).resize((TS, TS), Image.NEAREST))
    return out


def quilt(tl, rs, w=ZW, h=ZH):
    """타일을 가장자리 흐리게 겹쳐 깔기 (칸 무늬가 덜 보이게)"""
    out = np.zeros((h, w, 3))
    wt = np.zeros((h, w))
    f = 22
    ramp = np.minimum(1, np.minimum(np.arange(TS) + 1, TS - np.arange(TS)) / f)
    M = np.outer(ramp, ramp) + 1e-3
    step = TS - f
    for y in range(-f, h, step):
        for x in range(-f, w, step):
            t = tl[rs.randint(len(tl))]
            if rs.rand() < 0.5:
                t = t.transpose(Image.FLIP_LEFT_RIGHT)
            a = np.asarray(t)[..., :3].astype(float)
            xx, yy = x + rs.randint(-6, 7), y + rs.randint(-6, 7)
            x0, y0, x1, y1 = max(0, xx), max(0, yy), min(w, xx + TS), min(h, yy + TS)
            if x1 <= x0 or y1 <= y0:
                continue
            mm = M[y0 - yy:y1 - yy, x0 - xx:x1 - xx]
            out[y0:y1, x0:x1] += a[y0 - yy:y1 - yy, x0 - xx:x1 - xx] * mm[..., None]
            wt[y0:y1, x0:x1] += mm
    return out / wt[..., None]


def noise(rs, cell, w=ZW, h=ZH):
    gw, gh = w // cell + 3, h // cell + 3
    small = Image.fromarray((rs.rand(gh, gw) * 255).astype(np.uint8))
    return np.asarray(small.resize((gw * cell, gh * cell), Image.BICUBIC)).astype(float)[:h, :w] / 255.0 * 2 - 1


def paste(canvas, im, x, y):
    """canvas(np HxWx3 float)에 im을 왼쪽 위 (x, y)로"""
    x, y = int(round(x)), int(round(y))
    q = np.asarray(im).astype(float)
    x0, y0, x1, y1 = max(0, x), max(0, y), min(ZW, x + im.width), min(ZH, y + im.height)
    if x1 <= x0 or y1 <= y0:
        return
    s = q[y0 - y:y1 - y, x0 - x:x1 - x]
    a = s[..., 3:] / 255
    canvas[y0:y1, x0:x1] = canvas[y0:y1, x0:x1] * (1 - a) + s[..., :3] * a


def by_pt(code, x, y):
    """시트 좌표 (x, y)에 가장 가까운 장식 이름"""
    if code not in SRC:
        load_sheet(code)
    best = min((k for k in OBJ if re.match(code + r"\d+$", k)), key=lambda k: (OBJ[k][3] - x) ** 2 + (OBJ[k][4] - y) ** 2)
    return best


# 구역: 바닥(기본 · 무늬1 · 무늬2) · 장식 시트 · 야영지 바닥 · 야영지 장식(시트, x, y) · 바닥 색 보정
# prettier-ignore
ZONES = [
    # 고블린 광산 = 폐광 시트만(유저 2026.12.20 "폐광은 내가 올린 거로 지형 새롭게"): 보라 돌 바닥 + 흙길·자갈 무늬, 흙 윗면 고원 + 매달린 바위 절벽
    dict(k="mg", seed=11, base=[("mi", 0, 1), ("mi", 1, 3), ("mi", 1, 0)], p1=[("mi", 0, 0), ("mi", 1, 2), ("mi", 0, 5)], p2=[("mi", 1, 4), ("mi", 0, 4)],
         objs=["mi"], nopool={"mi": [(0, 225, 650, 720), (560, 230, 1040, 650)]},
         terr=dict(cliff=("mi", (474, 462, 568, 580), 1.15), drop=150, fog=(34, 28, 40), lip=18,
                   lv=[[(x, 30, 230, 150) for x in range(-100, 2300, 260)] + [(980, 480, 280, 215), (1180, 450, 190, 130), (1700, 1180, 280, 150),
                        (1820, 560, 170, 220), (850, 1220, 220, 120)], [(1020, 400, 175, 115)]],
                   top=[[("mi", 0, 0), ("mi", 1, 2)], [("mi", 0, 5)]],
                   st=[(0, 960), (0, 1240), (0, 1650), (0, 1820, 1000), (1, 1020)]), camp=[("mi", 1, 2)], cobj=[("mi", 900, 820), ("mi", 180, 915), ("mi", 1300, 600), ("mi", 300, 905)]),
    dict(k="my", seed=12, base=[("nb", 0, 0), ("nc", 0, 0), ("nc", 1, 0)], p1=[("nc", 0, 1), ("nb", 0, 1), ("nc", 1, 1)], p2=[("nb", 0, 2)],
         objs=["na", "nb", "nc"], nopool={"na": [(0, 0, 800, 560), (800, 0, 1000, 130), (980, 40, 1125, 135)], "nc": [(730, 150, 1125, 260)]},
         terr=dict(cliff=("na", (110, 146, 320, 222), 1.25), stair=("na", (476, 234, 542, 302), 1.4), drop=150, fog=(70, 92, 130),
                   lv=[[(x, 30, 230, 150) for x in range(-100, 2300, 260)] + [(1000, 515, 300, 220), (1200, 470, 200, 140), (1640, 1150, 250, 160),
                        (1480, 1215, 170, 110), (1800, 560, 190, 230), (880, 1230, 210, 120)],
                       [(1060, 425, 190, 115)]],
                   top=[[("nb", 0, 0), ("nc", 0, 0)], [("nb", 0, 0)]],
                   st=[(0, 960), (0, 1250), (0, 1600), (0, 1780), (0, 1810, 1000), (1, 1060)]), camp=[("nb", 0, 0)], cobj=[("na", 745, 390), ("na", 1080, 525), ("nc", 1085, 520), ("na", 860, 590)]),
    # 천둥 그리핀 절벽 = 새 그리핀 시트(유저 2026.12.20 "천둥 그리핀 지형 만들어 왔음"): 번개 금 간 돌 바닥 · 풀 돌 · 매달린 바위 기둥 절벽 (룬 원 칸은 반복돼서 안 씀)
    dict(k="mf", seed=17, base=[("gr", 0, 0), ("gr", 1, 1), ("gr", 0, 1)], p1=[("gr", 1, 0), ("gr", 1, 1)], p2=[("gr", 0, 1), ("gr", 0, 0)],
         objs=["gr"], nopool={"gr": [(370, 0, 1125, 300), (560, 500, 1125, 750), (900, 510, 1125, 750), (5, 425, 315, 540)]},
         terr=dict(cliff=("gr", (668, 98, 750, 172), 1.3), drop=150, fog=(38, 36, 60), lip=18,
                   lv=[[(x, 30, 230, 150) for x in range(-100, 2300, 260)] + [(1000, 515, 300, 215), (1650, 1160, 260, 150), (1820, 520, 170, 220),
                        (860, 1230, 220, 120), (1330, 860, 150, 100)], [(1040, 425, 185, 115)]],
                   top=[[("gr", 1, 1), ("gr", 0, 1)], [("gr", 1, 1)]],
                   st=[(0, 960), (0, 1600), (0, 1820, 1000), (0, 1150, 900), (0, 1330), (1, 1040)]), camp=[("gr", 1, 1)], cobj=[("gr", 335, 655), ("gr", 515, 610), ("gr", 70, 600), ("gr", 410, 480)]),
    # 바위 멧돼지 숲 = 예전 천둥 그리핀 절벽 지형 그대로(유저 2026.12.20 "기존의 천둥 그리핀 둥지는 멧돼지 지형으로")
    dict(k="mw", seed=13, base=[("fo", 0, 1), ("fo", 1, 0), ("fa", 0, 4)], p1=[("fo", 0, 0), ("fo", 1, 1), ("fa", 0, 0)], p2=[("fo", 0, 2), ("ro", 0, 2)],
         objs=["fo", "le", "fa"], nopool={"le": [(0, 0, 1125, 270)], "fa": [(0, 160, 700, 620)], "fo": [(0, 170, 720, 600)]},
         terr=dict(cliff=("le", (15, 15, 528, 75), 1.45), drop=150, fog=(40, 64, 60), lip=22,
                   lv=[[(x, 30, 230, 150) for x in range(-100, 2300, 260)] + [(1000, 515, 300, 215), (1650, 1160, 260, 150), (1820, 520, 170, 220),
                        (860, 1230, 220, 120), (1330, 860, 150, 100)], [(1040, 425, 185, 115)]],
                   top=[[("fo", 0, 1), ("fa", 0, 4)], [("fo", 0, 1)]],
                   st=[(0, 960), (0, 1600), (0, 1820, 1000), (0, 1150, 900), (0, 1330), (1, 1040)]), camp=[("ro", 0, 6)], cobj=[("fo", 1025, 545), ("fo", 825, 695), ("fo", 795, 630), ("fo", 1070, 465)]),
    # 산양 수인 협곡 = 바위 협곡 시트(유저 2026.12.20 "수인은 바위 협곡"), 고블린 광산이 폐광으로 바뀌기 전 모양
    dict(k="mk", seed=15, base=[("ro", 0, 2), ("ro", 1, 2), ("ro", 0, 6)], p1=[("ro", 0, 0), ("ro", 1, 0)], p2=[("ro", 0, 1), ("ro", 1, 1), ("fa", 0, 6)],
         objs=["ro", "fa"], nopool={"ro": [(0, 150, 700, 560)]},
         terr=dict(cliff=("ro", (285, 330, 425, 420), 1.15), drop=150, fog=(44, 46, 60), lip=18,
                   lv=[[(x, 30, 230, 150) for x in range(-100, 2300, 260)] + [(980, 480, 280, 215), (1180, 450, 190, 130), (1700, 1180, 280, 150),
                        (1820, 560, 170, 220), (850, 1220, 220, 120)], [(1020, 400, 175, 115)]],
                   top=[[("ro", 0, 1), ("ro", 1, 1)], [("ro", 0, 1)]],
                   st=[(0, 960), (0, 1240), (0, 1650), (0, 1820, 1000), (1, 1020)]), camp=[("fo", 0, 0)], cobj=[("ro", 1030, 560), ("ro", 790, 470), ("fa", 600, 570), ("ro", 880, 590)]),
    # 서리 거미 둥지 = 설원 시트 (지형은 정해 주지 않아서 서리 = 눈·얼음으로 골랐음)
    dict(k="ms", seed=16, base=[("nb", 0, 0), ("nc", 0, 0), ("nc", 1, 0)], p1=[("nc", 0, 1), ("nb", 0, 1), ("nc", 1, 1)], p2=[("nb", 0, 2)],
         objs=["na", "nb", "nc"], nopool={"na": [(0, 0, 800, 560), (800, 0, 1000, 130), (980, 40, 1125, 135)], "nc": [(730, 150, 1125, 260)]},
         terr=dict(cliff=("na", (110, 146, 320, 222), 1.25), stair=("na", (476, 234, 542, 302), 1.4), drop=150, fog=(60, 84, 128),
                   lv=[[(x, 30, 230, 150) for x in range(-100, 2300, 260)] + [(1000, 515, 300, 220), (1200, 470, 200, 140), (1640, 1150, 250, 160),
                        (1480, 1215, 170, 110), (1800, 560, 190, 230), (880, 1230, 210, 120)],
                       [(1060, 425, 190, 115)]],
                   top=[[("nb", 0, 0), ("nc", 0, 0)], [("nb", 0, 0)]],
                   st=[(0, 960), (0, 1250), (0, 1600), (0, 1780), (0, 1810, 1000), (1, 1060)]), camp=[("nb", 0, 0)], cobj=[("na", 745, 390), ("na", 1080, 525), ("nc", 1085, 520), ("na", 860, 590)]),
    dict(k="oc", seed=21, base=[("wr", 0, 0), ("wr", 1, 0), ("we", 0, 0)], p1=[("wr", 0, 1), ("wr", 1, 1), ("wr", 1, 7)], p2=[("wr", 0, 5), ("wr", 1, 5)],
         objs=["ca"], camp=[("jf", 0, 0)], cobj=[("ca", 985, 545), ("ca", 38, 570), ("ca", 245, 565), ("ca", 1070, 545)]),
    dict(k="op", seed=22, base=[("wr", 0, 4), ("wr", 1, 4)], p1=[("wr", 0, 6), ("wr", 1, 6)], p2=[("wr", 0, 0), ("wr", 1, 0)],
         objs=["wr", "ca"], camp=[("jf", 0, 0)], cobj=[("wr", 1040, 400), ("wr", 985, 580), ("wr", 780, 495), ("wr", 935, 605)]),
    dict(k="oj", seed=23, base=[("jf", 0, 4), ("jf", 1, 4)], p1=[("jf", 0, 5), ("jf", 1, 5), ("jf", 1, 6)], p2=[("jf", 0, 2), ("jf", 1, 2)],
         objs=["jf"], camp=[("jf", 0, 0)], cobj=[("jf", 690, 480), ("jf", 720, 490), ("jf", 960, 520), ("jf", 1010, 580)]),
    dict(k="om", seed=24, base=[("we", 0, 4), ("ru", 0, 4)], p1=[("ru", 0, 6), ("ru", 1, 6), ("we", 1, 4)], p2=[("ru", 0, 0), ("we", 1, 0)],
         objs=["we", "ru"], camp=[("jf", 0, 0)], cobj=[("ru", 860, 450), ("ru", 935, 485), ("we", 270, 400), ("ru", 1000, 515)]),
    dict(k="oa", seed=25, base=[("cn", 0, 0), ("cn", 1, 0)], p1=[("cn", 0, 6), ("cn", 1, 6)], p2=[("cn", 0, 4), ("cn", 1, 4)],
         objs=["cn"], camp=[("jf", 0, 0)], cobj=[("cn", 760, 515), ("cn", 1040, 530), ("cn", 880, 510), ("cn", 1010, 285)]),
    dict(k="ot", seed=26, base=[("tp", 0, 0), ("tp", 0, 6), ("tp", 1, 6)], p1=[("tp", 0, 4), ("tp", 0, 5)], p2=[("tp", 0, 7), ("tp", 1, 7)],
         objs=["tp", "cn"], camp=[("tp", 1, 6)], cobj=[("tp", 930, 245), ("tp", 1040, 425), ("tp", 745, 590), ("tp", 1100, 280)]),
]

# ---------- 층진 땅 (유저 2026.12.19 "설원 올린 거대로 좀 입체감 있게"): 시트 b 그림처럼 솟은 언덕 + 절벽 면 + 계단 ----------
def ell_mask(ells, rs, amp=0.1):
    yy, xx = np.mgrid[0:ZH, 0:ZW]
    F = np.full((ZH, ZW), -9.0)
    for cx, cy, rx, ry in ells:
        F = np.maximum(F, 1 - np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2))
    M = (F + noise(rs, 70) * amp + noise(rs, 22) * amp * 0.3) > 0
    return ndimage.binary_fill_holes(ndimage.binary_opening(M, iterations=4))


def strip_img(T):
    """절벽 면 띠 그림(가로로 이어 붙일 수 있게 좌우 뒤집어 이어 씀)"""
    code, box, sc = T["cliff"]
    if code not in SRC:
        load_sheet(code)
    im = SRC[code].crop(box)
    im = im.resize((round(im.width * sc), round(im.height * sc)), Image.NEAREST)
    q = np.asarray(im).astype(float)
    return np.concatenate([q, q[:, ::-1]], 1)


def cliff_faces(can, M, S, lip, walkF):
    """M(솟은 곳)의 아래쪽 끝마다 절벽 면 띠를 세로로 붙임. 면이 덮은 곳은 walkF에 표시"""
    CH, SW = S.shape[0], S.shape[1]
    bot = M & ~np.vstack([M[1:], np.zeros((1, ZW), bool)])
    ys, xs = np.where(bot)
    for y, x in zip(ys, xs):
        col = S[:, x % SW]
        y0 = y - lip
        for k in range(CH):
            yy = y0 + k
            if 0 <= yy < ZH and col[k, 3] > 100 and not (k > lip and M[yy, x]):
                can[yy, x] = col[k, :3]
                if k >= lip:
                    walkF[yy, x] = True
    return bot


def stair_img(T):
    code, box, sc = T["stair"]
    im = SRC[code].crop(box)
    im = im.resize((round(im.width * sc), round(im.height * sc)), Image.NEAREST)
    q = np.asarray(im).copy()
    q[..., 3] = np.where(q[..., 3] > 100, 255, 0)
    return Image.fromarray(q)


def terrace(Z, rs, can, walk):
    """Z["terr"]: lv = [[타원…] 층마다], top = 층마다 윗면 타일, st = [(층, x)] 계단, drop = 아래 끝 낭떠러지 높이"""
    T = Z["terr"]
    S = strip_img(T)
    CH = S.shape[0]
    lip = T.get("lip", 14)
    yy, xx = np.mgrid[0:ZH, 0:ZW]
    face = np.zeros((ZH, ZW), bool)
    # 아래 끝 낭떠러지: 바닥(0층) 아래로 절벽 + 짙은 안개
    base = yy < ZH - T["drop"] + (noise(rs, 90) * 26).astype(int)
    fog = np.array(T.get("fog", (40, 56, 90)), float)
    g = np.clip((yy - (ZH - T["drop"])) / T["drop"], 0, 1)[..., None]
    can[~base] = (fog[None, None, :] * (1 - 0.35 * g))[~base]
    cliff_faces(can, base, S, lip, face)
    walk &= base
    masks = []
    tops = []
    for li, ells in enumerate(T["lv"]):
        M = ell_mask(ells, rs)
        if li >= 1:
            # 위층은 아래층 끝에서 옆으로 60px 안쪽, 아래로는 절벽 면 + 지나갈 길 120px 위까지만
            # (유저 2026.12.19 "계단 2개 있는 곳 1층을 돌기가 너무 어려움, 지나갈 수 있는 데가 좁음")
            lo = ndimage.binary_erosion(masks[li - 1], iterations=60)
            gap = CH + 120
            M &= lo & np.vstack([masks[li - 1][gap:], np.zeros((gap, ZW), bool)])
        Fm = np.zeros((ZH, ZW), bool)
        bot = cliff_faces(can, M, S, lip, Fm)
        # 면 아래 그림자
        sh = ndimage.binary_dilation(Fm, structure=np.array([[0], [1], [1]], bool), iterations=10) & ~Fm & ~M
        can[sh] *= 0.82
        tl = quilt(tiles(T["top"][li]), rs)
        tops.append(tl)
        keep = M & np.vstack([M[lip:], np.zeros((lip, ZW), bool)])
        can[keep] = tl[keep]
        # 윗면 둘레 밝은 테두리 · 위쪽 끝 어두운 선
        rim = M & ~ndimage.binary_erosion(M, iterations=3) & keep
        can[rim] = np.minimum(255, can[rim] * 1.12)
        face |= Fm
        walk &= ~Fm
        R = ndimage.binary_dilation(M, iterations=6) & ~ndimage.binary_erosion(M, iterations=8)
        walk &= ~R  # 장식 놓을 자리 계산은 예전 띠 그대로(그림·장식 자리가 안 바뀌게)
        # 걸을 곳으로 내보낼 때는 얇은 띠만 (유저 2026.12.20 "벽 판정 에바": 고원 둘레 14px 띠 + 칸 계산으로 30px 가까이 보이지 않는 벽)
        Rn = ndimage.binary_dilation(M, iterations=4) & ~ndimage.binary_erosion(M, iterations=5)
        Z["_ringfix"] |= R & ~Rn
        Z["_ringn"] |= Rn
        masks.append(M)
    # 계단: 층 아래 끝(x에서)에 계단 그림 + 걸을 길
    # 계단: 절벽 면을 파내고 그 층 윗면(디딤판) + 절벽 바위(챌판)로 한 칸씩 새김 → 절벽과 같은 그림으로 이어짐
    stamps = []
    for st in T["st"]:
        li, sx = st[:2]
        M = masks[li]
        cols = np.where(M[:, sx])[0]
        if len(st) > 2:  # (층, x, y 위쪽 한계): 그 위 고원의 아래 끝을 고름
            cols = cols[cols < st[2]]
        if not len(cols):
            continue
        yb = cols.max()
        TL = tops[li]
        y0, y1 = yb - lip + 2, min(ZH - 2, yb + CH - lip + 12)
        if T.get("stimg"):  # 시트의 계단 그림을 그대로 얹음 (뿌리 절벽)
            o = OBJ[T["stimg"]][0]
            o = o.resize((round(o.width * T.get("stw", 0.8)), int(y1 - y0) + 14), Image.LANCZOS)
            q = np.asarray(o).copy()
            q[..., 3] = np.where(q[..., 3] > 120, 255, 0)
            stamps.append((Image.fromarray(q), sx - o.width // 2, int(y0) - 6))
        n = max(3, round((y1 - y0) / 19))
        h = (y1 - y0) / n
        rock = S[lip + (S.shape[0] - lip) // 3, :, :3]  # 바위 한 줄 색
        rk2 = S[lip + (S.shape[0] - lip) * 2 // 3, :, :3]
        for i in range(n):
            ya, yc = int(y0 + i * h), int(y0 + (i + 1) * h)
            ym = ya + int(h * 0.58)
            hw = 34 + i * 3
            for y in range(ya, yc):
                for x in range(sx - hw - 5, sx + hw + 5):
                    if not 0 <= x < ZW:
                        continue
                    d = abs(x - sx)
                    if d > hw + 1:
                        can[y, x] = can[y, x] * 0.6  # 옆 벽 그림자
                    elif y < ym:
                        c = TL[y, x] * (1.0 if y > ya + 1 else 1.12)
                        can[y, x] = c * (0.9 if d > hw - 4 else 1.0)
                    else:
                        src = rock if (y - ym) < (yc - ym) / 2 else rk2
                        can[y, x] = src[x % S.shape[1]] * (0.72 if d > hw - 4 else 0.86)
            # 계단 양옆 절벽 끝 세로 테두리
        sh = slice(int(y1), min(ZH, int(y1) + 10))
        can[sh, sx - 40:sx + 41] *= 0.85
        walk[max(0, y0 - 34):min(ZH, y1 + 16), sx - 24:sx + 25] = True
        Z["_ringn"][max(0, y0 - 34):min(ZH, y1 + 16), sx - 24:sx + 25] = False
        face[max(0, y0 - 34):min(ZH, y1 + 16), sx - 24:sx + 25] = False
        # 보이는 계단 폭 그대로 걸을 수 있게 (유저 2026.12.21 "계단으로 보이는 곳도 못 올라감"): 예전엔 가운데 ±24만.
        # 장식 자리가 안 바뀌게 걸을 곳에는 내보낼 때(build 끝) 더함
        wd = [(max(0, y0 - 34), int(y0), 30)]
        wd += [(int(y0 + i * h), int(y0 + (i + 1) * h) + 1, 30 + i * 3) for i in range(n)]
        wd.append((int(y1), min(ZH, int(y1) + 16), 30 + (n - 1) * 3))
        Z["_stwide"] += [(a, b, sx - w - 12, sx + w + 13) for a, b, w in wd]  # 몸 반폭만큼 더(발 가운데가 끝까지 가게)
        hwm = 34 + (n - 1) * 3 + 14
        Z["_strect"].append((max(0, y0 - 40), min(ZH, y1 + 24), sx - max(40, hwm), sx + max(41, hwm + 1)))
        Z["_st"].append((sx, (y0 + y1) // 2))
        Z["_stend"].append((sx, int(y0), int(y1)))
    for im, x, y in stamps:
        paste(can, im, x, y)
    return masks, face


FOOT = 0.42
PORTS = [(143, 832), (267, 559), (267, 705), (267, 850), (267, 996), (267, 1141), (384, 832)]  # 야영지 포탈·NPC 자리


def build(Z):
    rs = np.random.RandomState(Z["seed"])
    random.seed(Z["seed"])
    for c in Z["objs"]:
        if c not in SRC:
            load_sheet(c)
    # 바닥
    # 새 차원(build-new-dims.py)이 쓰는 고리: floor(바닥 통째로) · big/med/sm(장식 이름 목록) · edge/fix(자리 직접) · nbig/nmed/nsm(수) · light(불빛) · clear(장식을 안 놓을 네모). 없으면 예전 그대로
    can = Z["floor"](Z, rs) if Z.get("floor") else quilt(tiles(Z["base"]), rs)
    n1 = noise(rs, 220) * 0.8 + noise(rs, 60) * 0.25 + noise(rs, 8) * 0.06
    l1 = quilt(tiles(Z["p1"]), rs) if Z.get("p1") else can
    m1 = (n1 > (0.45 if Z.get("terr") else 0.28))[..., None]
    can = np.where(m1, l1, can)
    Z["_ramp"] = l1
    n2 = noise(rs, 160) * 0.8 + noise(rs, 40) * 0.25 + noise(rs, 8) * 0.06
    l2 = quilt(tiles(Z["p2"]), rs) if Z.get("p2") else can
    m2 = ((n2 > 0.42) & ~m1[..., 0])[..., None]
    can = np.where(m2, l2, can)
    if Z.get("calm"):  # 바닥 무늬를 잔잔하게 (막는 물건이 잘 보이게)
        lo = np.dstack([ndimage.gaussian_filter(can[..., c], 26) for c in range(3)])
        can = (lo + (can - lo) * Z["calm"][0]) * Z["calm"][1]
    # 야영지 바닥
    cx0, cy0, cx1, cy1 = CAMP
    lc = quilt(tiles(Z["camp"]), rs) if Z.get("camp") else can  # camp이 비었으면 사냥터 바닥 그대로 (색이 다른 네모가 안 생기게)
    yy, xx = np.mgrid[0:ZH, 0:ZW]
    dx = np.maximum(0, np.maximum(cx0 + 40 - xx, xx - (cx1 - 40)))
    dy = np.maximum(0, np.maximum(cy0 + 40 - yy, yy - (cy1 - 40)))
    # 경계를 곧은 선 대신 흐릿하고 들쭉날쭉하게 섞음
    d = np.hypot(dx, dy) + noise(rs, 8) * 12 + noise(rs, 48) * 34
    ca = np.clip((78 - d) / 46, 0, 1)[..., None]
    can = (can.astype(np.float32) * (1 - ca) + lc.astype(np.float32) * ca).astype(can.dtype)
    walk = np.ones((ZH, ZW), bool)
    l, t, r, b = INSET
    walk[:t] = walk[ZH - b:] = False
    walk[:, :l] = walk[:, ZW - r:] = False
    Z["_st"] = []
    Z["_strect"] = []
    Z["_stend"] = []
    Z["_stwide"] = []
    Z["_ringfix"] = np.zeros((ZH, ZW), bool)
    Z["_ringn"] = np.zeros((ZH, ZW), bool)
    objm = np.zeros((ZH, ZW), bool)
    objc = np.zeros((ZH, ZW), np.int16)  # 장식 발밑이 몇 개 겹쳤는지
    foot = {}  # placed 번호 → (ys, xs, 막기 전 walk)
    masks, face = (terrace(Z, rs, can, walk) if Z.get("terr") else ([], None))
    placed = []  # (x, y, 이름)
    used = []  # (x, y, 반지름)

    def free(x, y, rad):
        if cx0 - 30 < x < cx1 + 50 and cy0 - 40 < y < cy1 + 90:
            return False
        if face is not None and not walk[max(0, y - 30):y + 12, max(0, x - 40):x + 40].all():
            return False
        if any(a0 - rad * 0.4 < x < a1 + rad * 0.4 and b0 < y < b1 + rad * 0.9 for a0, b0, a1, b1 in Z.get("clear", [])):  # 양탄자 · 시계판 위는 비움
            return False
        if any(abs(x - sx) < 90 + rad and sy - 130 < y < sy + 210 for sx, sy in Z["_st"]):  # 계단 앞뒤는 비움
            return False
        return all((x - ux) ** 2 + (y - uy) ** 2 > (rad + ur) ** 2 for ux, uy, ur in used)

    def block(nm, x, y):
        """그림 모양대로: 열마다 맨 아래 불투명 칸에서 위로 fh만큼(발밑 띠)을 막음.
        예전 타원(폭 × 0.42)은 그림과 안 맞아 '충돌 판정이 구림'(유저 2026.12.19)"""
        o = OBJ[nm][0]
        A = np.asarray(o)[..., 3] > 0
        h, w = A.shape
        fh = int(np.clip(h * 0.2, 8, 30))
        F = np.zeros_like(A)
        cols = np.where(A.any(0))[0]
        for c in cols:
            bc = np.where(A[:, c])[0].max()
            F[max(0, bc - fh):bc + 1, c] = A[max(0, bc - fh):bc + 1, c]
        F = ndimage.binary_erosion(F, iterations=2) | (F & ndimage.binary_erosion(F, structure=np.ones((1, 5)), iterations=1))
        F = ndimage.binary_opening(F, iterations=1)
        if F.sum() < 20:
            return
        ox, oy = int(x - w // 2), int(y + 6 - h)
        ys, xs = np.nonzero(F)
        ys, xs = ys + oy, xs + ox
        ok = (ys >= 0) & (ys < ZH) & (xs >= 0) & (xs < ZW)
        ys, xs = ys[ok], xs[ok]
        foot[len(placed) - 1] = (ys, xs, walk[ys, xs].copy())
        walk[ys, xs] = False
        objm[ys, xs] = True
        objc[ys, xs] += 1

    pool = [k for k in OBJ if re.match("(%s)\\d+$" % "|".join(Z["objs"]), k)]
    nop = Z.get("nopool", {})
    pool = [k for k in pool if not any(k.startswith(c) and r[0] <= OBJ[k][3] <= r[2] and r[1] <= OBJ[k][4] <= r[3] for c, rr in nop.items() for r in rr)]
    BIG = [k for k in pool if OBJ[k][1] == "B"]
    MED = [k for k in pool if OBJ[k][1] == "M"]
    SM = [k for k in pool if OBJ[k][1] == "S"]
    BIG, MED, SM = Z.get("big", BIG), Z.get("med", MED), Z.get("sm", SM)
    for x, y, nm in Z.get("fix", []):  # 자리를 직접 정한 장식 (책장 줄 · 가로등 길)
        placed.append((x, y, nm))
        used.append((x, y, max(60, OBJ[nm][0].width // 2 + 30)))
        block(nm, x, y)
    # 둘레: 큰 장식을 가장자리를 따라 (야영지 왼쪽 가장자리도)
    edge = []
    for x in range(40, ZW, 95):
        edge.append((x + rs.randint(-20, 20), (112 if face is not None else 92) + rs.randint(-12, 10)))
        if face is None:
            edge.append((x + rs.randint(-20, 20), ZH - 18 + rs.randint(-6, 6)))
    for y in range(160, ZH - (220 if face is not None else 60), 105):
        edge.append((ZW - 30 + rs.randint(-14, 10), y + rs.randint(-20, 20)))
        if not (cy0 - 20 < y < cy1 + 60):
            edge.append((34 + rs.randint(-10, 10), y + rs.randint(-20, 20)))
    if "edge" in Z:
        edge = []
        for x, y, nm in Z["edge"](Z, rs):
            placed.append((x, y, nm))
            used.append((x, y, 70))
            block(nm, x, y)
    rs.shuffle(edge)
    edge.sort(key=lambda p: p[1])
    for x, y in edge:
        nm = BIG[rs.randint(len(BIG))] if rs.rand() < 0.75 or not MED else MED[rs.randint(len(MED))]
        placed.append((x, y, nm))
        block(nm, x, y)
    # 안쪽: 큰 장식(막힘) · 중간(지나감) · 작은 것(바닥)
    tries = 0
    nb = 0
    while nb < Z.get("nbig", 16) and tries < 4000:
        tries += 1
        x, y = rs.randint(560, ZW - 140), rs.randint(220, ZH - 110)
        if free(x, y, 150):
            nm = BIG[rs.randint(len(BIG))]
            placed.append((x, y, nm))
            used.append((x, y, 150))
            block(nm, x, y)
            nb += 1
    nm_ = 0
    tries = 0
    while nm_ < Z.get("nmed", 28) and tries < 4000 and MED:
        tries += 1
        x, y = rs.randint(500, ZW - 110), rs.randint(160, ZH - 80)
        if free(x, y, 60):
            nm = MED[rs.randint(len(MED))]
            placed.append((x, y, nm))
            used.append((x, y, 60))
            block(nm, x, y)
            nm_ += 1
    # 야영지 장식 (위·아래 가장자리, 포탈 자리 피함)
    cps = [(cx0 + 70, cy0 + 40), (cx1 - 60, cy0 + 40), (cx0 + 60, cy1 - 10), (cx1 - 70, cy1 - 10)]
    for co, (x, y) in zip(Z["cobj"], cps):
        nm = co if isinstance(co, str) else by_pt(*co)
        placed.append((x, y, nm))
        block(nm, x, y)
    # 바닥 작은 장식 (납작한 것 F 먼저)
    flo = np.zeros((ZH, ZW, 3)) + can
    FL = [k for k in pool if OBJ[k][1] == "F"]
    for i in range(9 if FL else 0):
        x, y = rs.randint(520, ZW - 160), rs.randint(200, ZH - 120)
        if not walk[max(0, y - 50):y + 50, max(0, x - 90):x + 90].all():
            continue
        if any(abs(x - sx) < 140 and abs(y - sy) < 150 for sx, sy in Z["_st"]):
            continue
        o = OBJ[FL[rs.randint(len(FL))]][0]
        paste(flo, o, x - o.width // 2, y - o.height // 2)
    for i in range(Z.get("nsm", 110) if SM else 0):
        x, y = rs.randint(80, ZW - 80), rs.randint(110, ZH - 70)
        if cx0 - 10 < x < cx1 + 10 and cy0 - 20 < y < cy1 + 20:
            continue
        if face is not None and not walk[max(0, y - 8):y + 3, max(0, x - 14):x + 14].all():
            continue
        if any(abs(x - sx) < 70 and sy - 90 < y < sy + 110 for sx, sy in Z["_st"]):  # 계단 위엔 안 놓음
            continue
        o = OBJ[SM[rs.randint(len(SM))]][0]
        paste(flo, o, x - o.width // 2, y - o.height)
    can = flo
    if Z.get("light"):  # 등불·고치 둘레 바닥 불빛
        can = Z["light"](Z, can, placed)
    # 가장자리 어둡게
    vd = np.minimum(np.minimum(xx, ZW - 1 - xx), np.minimum(yy, ZH - 1 - yy)).astype(float)
    can *= (0.62 + 0.38 * np.clip(vd / 110, 0, 1))[..., None]
    img = Image.fromarray(np.clip(can, 0, 255).astype(np.uint8))
    img.save(os.path.join(ROOT, "img", "df_%s_bg.webp" % Z["k"]), quality=88, method=6)
    # 야영지에서 사냥터 끝까지 이어졌는지
    # 걸을 칸: 예전엔 8px 칸이 99% 비어야 걸을 수 있어 벽이 최대 8px 더 두꺼웠음 → 60%로.
    # 장식 발밑·고원 둘레 얇은 띠가 20% 넘게 걸친 칸은 그대로 막음(틈으로 빠지지 않게)
    F0 = face if face is not None else np.zeros_like(walk)
    for a, b, x0, x1 in Z["_stwide"]:
        x0 = max(0, x0)
        walk[a:b, x0:x1] = True
        Z["_ringn"][a:b, x0:x1] = False
        F0[a:b, x0:x1] = False
        objm[a:b, x0:x1] = False
    cm = lambda A: A.reshape(ZH // CELL, CELL, ZW // CELL, CELL).mean((1, 3))

    def reach():
        wx = walk | (Z["_ringfix"] & ~objm & ~F0)
        wc = (cm(wx) > 0.6) & (cm(objm) < 0.2) & (cm(Z["_ringn"]) < 0.2) & (cm(F0) < 0.3)
        lab, n = ndimage.label(wc)
        return wc, lab == lab[832 // CELL, 143 // CELL]

    def unfoot(i):
        ys, xs, prev = foot[i]
        objc[ys, xs] -= 1
        free_ = objc[ys, xs] == 0
        objm[ys[free_], xs[free_]] = False
        walk[ys[free_], xs[free_]] = prev[free_]

    # 길목 막는 장식 빼기 (유저 2026.12.20 설인의 설원 "저기가 안 지나가진대": 고원 옆 끝과 앞 절벽 사이 좁은 길을 나무 한 그루가 막음)
    # 장식 하나를 치웠을 때 야영지에서 이어지는 칸이 150칸(약 100×100px) 넘게 늘면 그 장식을 뺌
    wc, keep = reach()
    gone = set()
    for i in sorted(foot):
        ys, xs, prev = foot[i]
        sv = (objc.copy(), objm.copy(), walk.copy())
        unfoot(i)
        wc2, keep2 = reach()
        if keep2.sum() - keep.sum() > 150:
            print(Z["k"], "길목 장식 뺌", placed[i], keep2.sum() - keep.sum())
            gone.add(i)
            wc, keep = wc2, keep2
        else:
            objc[:], objm[:], walk[:] = sv
    # 둘러 갈 길은 있어도 좁은 길을 장식이 딱 막은 곳 (설인의 설원 나무: 오른쪽 고원 옆 끝과 앞 절벽 사이):
    # 장식 둘레 48px 창 안에서 장식이 있으면 걸을 칸이 둘 이상으로 갈리고, 없으면 하나로 이어지면 뺌
    def parts(w, y0, y1, x0, x1):
        lab, n = ndimage.label(w[y0:y1, x0:x1])
        return sum(1 for c in np.bincount(lab.ravel())[1:] if c >= 6)

    for i in sorted(foot):
        if i in gone:
            continue
        ys, xs, prev = foot[i]
        y0, y1 = max(0, ys.min() // CELL - 6), min(ZH // CELL, ys.max() // CELL + 7)
        x0, x1 = max(0, xs.min() // CELL - 6), min(ZW // CELL, xs.max() // CELL + 7)
        n1 = parts(wc, y0, y1, x0, x1)
        sv = (objc.copy(), objm.copy(), walk.copy())
        unfoot(i)
        wc2, keep2 = reach()
        n2 = parts(wc2, y0, y1, x0, x1)
        if n1 > n2 and keep2.sum() >= keep.sum():
            print(Z["k"], "좁은 길 막는 장식 뺌", placed[i], n1, "→", n2)
            gone.add(i)
            wc, keep = wc2, keep2
        else:
            objc[:], objm[:], walk[:] = sv

    # 칸으로는 이어져 있어도 사람 몸이 못 지나가거나 겨우 끼어 지나가는 목 (2026.12.24 설인의 설원 오른쪽 아래: 수레 옆 8px 틈뿐이었음)
    # 몸이 넉넉히 지나가는 자리(가로 4칸 × 세로 2칸이 빈 곳)로 다시 재서, 빼면 그런 자리가 60칸 넘게 이어지는 장식을 뺌
    def roomy(k):
        e = ndimage.binary_erosion(k, np.ones((2, 4), bool))
        lab, n = ndimage.label(e)
        return int((lab == lab[832 // CELL, 143 // CELL]).sum()), int(e.sum())

    r0, all0 = roomy(keep)
    while all0 - r0 > 60:
        best = None
        for i in sorted(foot):
            if i in gone:
                continue
            sv = (objc.copy(), objm.copy(), walk.copy())
            unfoot(i)
            wc2, keep2 = reach()
            r2 = roomy(keep2)
            if r2[0] - r0 > 60 and (best is None or r2[0] > best[1][0]):
                best = (i, r2, wc2, keep2)
            objc[:], objm[:], walk[:] = sv
        if best is None:
            print(Z["k"], "아직 좁은 목이 남음", all0 - r0)
            break
        i, (r2, all2), wc, keep = best
        unfoot(i)
        gone.add(i)
        print(Z["k"], "좁은 목 장식 뺌", placed[i], r0, "→", r2)
        r0, all0 = r2, all2
    # 계단 앞뒤를 넓게 비움 (유저 2026.12.24 "천둥 그리폰 오른쪽 위 거기 들어가기 개빡셈": 계단 바로 앞을 천막과 바위가 막아 옆으로 돌아 들어가야 했음)
    # 발밑이 계단 아래 앞마당(가로 ±150, 세로 140)이나 위쪽 입구(가로 ±70, 세로 70)에 걸치거나, 그림이 계단 바로 앞을 가리면 뺌
    n0 = len(gone)
    for i in sorted(foot):
        if i in gone:
            continue
        ys, xs, prev = foot[i]
        x, y, nm = placed[i]
        if x > ZW - 80:  # 맵 끝을 두른 장식은 그대로
            continue
        w, h = OBJ[nm][0].size
        for sx, sy0, sy1 in Z["_stend"]:
            dn = ((abs(xs - sx) < 150) & (ys > sy1 - 40) & (ys < sy1 + 140)).any()
            up = ((abs(xs - sx) < 70) & (ys > sy0 - 70) & (ys < sy0)).any()
            hide = abs(x - sx) < 66 + w / 2 and y - h < sy1 + 80 and y > sy1 - 20
            if dn or up or hide:
                print(Z["k"], "계단 앞 장식 뺌", placed[i], "계단", (sx, sy1))
                unfoot(i)
                gone.add(i)
                break
    if len(gone) > n0:
        wc, keep = reach()
    keep = close_pockets(Z["k"], keep)
    placed = [p for i, p in enumerate(placed) if i not in gone]
    print(Z["k"], "objs", len(placed), "walk cells", wc.sum(), "reach", keep.sum())
    bits = np.packbits(keep.flatten(), bitorder="little")
    extra = {}
    if masks:
        Hm = np.zeros((ZH, ZW), np.uint8)
        for li, M in enumerate(masks):
            Hm[M] = li + 1
        Hm[:200][masks[0][:200]] = 0  # 맨 위 띠(절벽 너머)는 바닥 취급
        for y0, y1, x0, x1 in Z["_strect"]:
            Hm[y0:y1, max(0, x0):x1] = 3
        hc = Hm[CELL // 2::CELL, CELL // 2::CELL].flatten()
        hc = np.concatenate([hc, np.zeros((-len(hc)) % 4, np.uint8)]).reshape(-1, 4)
        hb = (hc[:, 0] | (hc[:, 1] << 2) | (hc[:, 2] << 4) | (hc[:, 3] << 6)).astype(np.uint8)
        extra["h"] = base64.b64encode(hb.tobytes()).decode()
    return {**extra, "m": base64.b64encode(bits.tobytes()).decode(), "o": [[int(x), int(y), nm] for x, y, nm in sorted(placed, key=lambda p: p[1])]}


def close_pockets(k, keep, start=(143, 832)):
    """사람이 걸어 들어갈 수 없는 갇힌 틈(칸은 비었지만 몸으로는 못 가는 곳)을 막음 → 그 안에 몬스터가 생기지 않게.
    게임의 blocked()와 같은 식(몸 반지름 14 → 가로 ±9.8, 세로 ±5.6)을 2px마다 잼"""
    S = 2
    H, W = keep.shape
    ys, xs = np.arange(0, H * CELL, S), np.arange(0, W * CELL, S)

    def at(dx, dy):
        cx, cy = np.floor((xs + dx) / CELL).astype(int), np.floor((ys + dy) / CELL).astype(int)
        ok = keep[np.clip(cy, 0, H - 1)][:, np.clip(cx, 0, W - 1)]
        return ok & ((cy >= 0) & (cy < H))[:, None] & ((cx >= 0) & (cx < W))[None]

    fit = at(0, 0) & at(-9.8, 0) & at(9.8, 0) & at(0, -5.6) & at(0, 5.6)
    lab, n = ndimage.label(fit)
    me = lab[start[1] // S, start[0] // S]
    assert me, (k, "야영지 자리가 막힘")

    def body(m):
        """그 자리에 선 몸이 닿는 칸"""
        out = np.zeros_like(keep)
        yy, xx = np.nonzero(m)
        for dx, dy in [(0, 0), (-9.8, 0), (9.8, 0), (0, -5.6), (0, 5.6)]:
            out[np.floor((yy * S + dy) / CELL).astype(int), np.floor((xx * S + dx) / CELL).astype(int)] = True
        return out

    shut = body(fit & (lab != me)) & ~body(lab == me)
    if shut.any():
        print(k, "갇힌 틈 막음", int(shut.sum()), "칸")
    return keep & ~shut


def main():
    ONLY = sys.argv[1:]
    data = {}
    if ONLY and os.path.exists(os.path.join(ROOT, "js", "df-data.js")):
        data = json.loads(re.search(r"var DF_DATA = (\{.*\});", open(os.path.join(ROOT, "js", "df-data.js")).read()).group(1))
    for Z in ZONES:
        # 시트를 읽는 순서가 바뀌면 장식 고르기가 달라짐 → 한 곳만 다시 만들 때도 앞 구역 시트를 같은 순서로 읽음
        for c in Z["objs"]:
            if c not in SRC:
                load_sheet(c)
        if ONLY and Z["k"] not in ONLY:
            continue
        data[Z["k"]] = build(Z)
    used_names = sorted({o[2] for d in data.values() for o in d["o"]})
    for nm in used_names:
        if nm in OBJ:
            # 256색 팔레트 PNG (픽셀 그림이라 거의 같고 크기는 약 1/4)
            OBJ[nm][0].quantize(colors=256, method=Image.FASTOCTREE).save(os.path.join(ROOT, "img", "df_o_%s.png" % nm), optimize=True)
    with open(os.path.join(ROOT, "js", "df-data.js"), "w") as f:
        f.write("/* tools/build-dim-fields.py가 만듦 — 직접 고치지 않음. 산·바다 사냥터 걸을 곳(8px 칸 비트) · 장식 자리 [x, y, 이름] */\n")
        f.write("// prettier-ignore\nvar DF_DATA = " + json.dumps(data, separators=(",", ":")) + ";\n")
    print("objects", len(used_names))


if __name__ == "__main__":
    main()
