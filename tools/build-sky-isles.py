"""⚠ 2026.12.26부터 하늘섬 6곳(경기장 sd만 이 파일)의 지형은 tools/build-far-fields.py가 만듦. 이 파일을 그대로 돌리면 새 지형이 옛 지형으로 덮임.
천공의 섬 사냥터 3곳 바닥 그림 + 걸을 곳 + 장식 배치 (유저 2026.12.19 "아까 올린 몬스터로 사냥터, 이렇게 좀 복잡한 느낌" + 참고 그림 sky-concept-src
· "섬 밑 부분은 내가 올린 거 최대한 잘라서" · "조형물도 다 만들었으니까 자연스럽게 활용").
재료 = 유저 시트 assets-src/sky-tiles-a-src(1500×1000, 연하늘 반투명 바탕) · sky-tiles-b-src(1125×750, 투명 바탕).
 - 하늘: 그라데이션 + 시트 b 구름 조각
 - 섬: 타원 여러 개 + 잡음으로 울퉁불퉁한 모양. 섬 밑 절벽 = 시트 b의 풀 덮인 바위 덩어리(섬 조각) 5개를 섬 아래 가장자리를 따라 겹쳐 찍음
   (풀 부분은 섬 윗면에 덮이고 바위 부분만 아래로 늘어짐) + 덩굴 · 절벽 끝 구름
 - 섬 윗면: 시트 a 풀 칸 색으로 픽셀 잡음 풀 + 시트 b 꽃·풀 조각, 가장자리는 시트 b 구름 조각과 짙은 풀 테두리
 - 나무 다리(그림), 연못(시트 b) · 폭포(시트 b, 섬 아래 가장자리에서 떨어짐)
 - 큰 장식(나무·석상·기둥·정자·분수·수정 …)은 따로 img/sky_o_<이름>.png로 저장 → js에서 trees에 넣어 사람과 앞뒤가 맞게 그림
출력: img/sky_<구역>_bg.webp · img/sky_o_*.png · js/sky-data.js (걸을 곳 8px 칸 비트 · 장식 자리)"""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
from scipy import ndimage
import os, base64, random, math, json

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 유저 2026.12.19 "공간이 너무 좁아서 사냥하기 불편 · 오브젝트도 겁나 길막 → 현실성을 해치지 않되 길막은 적게"
#  → 구역 1.3배(SC, js/sky-mobs.js SKY_S와 같게) · 섬 반지름은 1.42배(섬끼리 더 붙고 땅이 넓게) · 다리 폭 넓게 · 장식은 밑동만 막고 작은 것은 지나감
SC, SCR = 1.3, 1.42
ZW, ZH = 2080, 1664
CELL = 8
A = Image.open(os.path.join(ROOT, "assets-src", "sky-tiles-a-src.webp")).convert("RGBA")
B = Image.open(os.path.join(ROOT, "assets-src", "sky-tiles-b-src.webp")).convert("RGBA")
AA = np.asarray(A).copy()
AA[..., 3] = np.where(AA[..., 3] >= 245, 255, 0)  # 시트 a 바탕(반투명 연하늘) 지움
A = Image.fromarray(AA)
BB = np.asarray(B).copy()
BB[..., 3] = np.where(BB[..., 3] >= 60, 255, 0)
B = Image.fromarray(BB)
SH = {"a": A, "b": B}


def cut(sh, box, keep=0.12, big=False):
    """상자 안에서 이어진 덩어리 중 가장 큰 것(+ 그 크기의 keep배 넘는 것)만 남김 → 옆 그림 조각이 안 섞임"""
    im = SH[sh].crop(box)
    q = np.asarray(im).copy()
    m = q[..., 3] > 0
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=1))
    if n > 1:
        sz = ndimage.sum(m, lab, range(1, n + 1))
        mx = sz.max()
        for i in range(1, n + 1):
            if sz[i - 1] < mx * keep:
                m &= lab != i
    q[..., 3] = np.where(m, 255, 0)
    out = Image.fromarray(q)
    return out.crop(out.getchannel("A").getbbox())


def scl(im, s):
    if s == 1:
        return im
    w, h = max(1, round(im.width * s)), max(1, round(im.height * s))
    out = im.resize((w, h), Image.NEAREST if s >= 1 else Image.BOX)
    q = np.asarray(out).copy()
    q[..., 3] = np.where(q[..., 3] >= 110, 255, 0)
    return Image.fromarray(q)


# ---------- 큰 장식 (sheet, box, 배율, 발밑 충돌 반지름 비율 rx, ry) ----------
# prettier-ignore
OBJ = {
    "tree_g": ("b", (521, 0, 668, 189), 0.85, 0.16, 12), "tree_p": ("b", (668, 0, 795, 160), 0.85, 0.16, 12),
    "tree_w": ("b", (795, 4, 938, 157), 0.85, 0.16, 12), "tree_t": ("a", (13, 390, 186, 626), 0.62, 0.14, 12),
    "tree_v": ("a", (185, 395, 320, 562), 0.7, 0.16, 12), "tree_s": ("b", (838, 218, 895, 292), 0.9, 0.2, 8),
    "tree_x": ("a", (480, 395, 586, 546), 0.75, 0.2, 10),
    "angel": ("b", (8, 400, 165, 562), 0.7, 0.3, 14), "sage": ("b", (166, 428, 236, 576), 0.72, 0.36, 10),
    "angel2": ("a", (605, 290, 746, 502), 0.62, 0.32, 14),
    "warch": ("b", (230, 410, 373, 562), 0.72, 0.0, 0), "garch": ("b", (748, 285, 905, 452), 0.68, 0.0, 0),
    "gazebo": ("b", (960, 308, 1067, 444), 0.95, 0.42, 22), "fount": ("b", (620, 545, 770, 642), 0.85, 0.44, 20),
    "fount2": ("b", (745, 610, 826, 683), 0.85, 0.4, 14), "wfall_b": ("b", (628, 435, 760, 562), 0.7, 0.42, 14),
    "cpil1": ("b", (8, 498, 56, 663), 0.72, 0.38, 9), "cpil2": ("b", (118, 498, 164, 663), 0.72, 0.38, 9),
    "cpil3": ("b", (828, 518, 881, 642), 0.75, 0.36, 9), "cpil4": ("b", (775, 458, 811, 562), 0.8, 0.36, 8),
    "pil1": ("b", (624, 257, 676, 430), 0.62, 0.36, 9), "pil2": ("b", (523, 308, 560, 423), 0.72, 0.38, 8),
    "pil3": ("b", (903, 309, 974, 453), 0.65, 0.3, 9), "pil4": ("b", (565, 232, 623, 427), 0.62, 0.34, 9),
    "pil5": ("b", (680, 308, 746, 437), 0.68, 0.4, 9), "pbrk": ("b", (518, 188, 559, 308), 0.72, 0.4, 8),
    "prub": ("b", (903, 443, 990, 536), 0.72, 0.3, 10),
    "apil": ("a", (481, 6, 550, 175), 0.6, 0.34, 9), "abox": ("a", (555, 15, 641, 191), 0.55, 0.36, 10),
    "aarch": ("a", (725, 15, 841, 146), 0.75, 0.0, 0), "obel": ("a", (750, 390, 802, 509), 0.75, 0.34, 8),
    "cstat": ("a", (628, 525, 761, 723), 0.55, 0.36, 12), "cped": ("a", (575, 524, 633, 651), 0.62, 0.34, 9),
    "obel2": ("a", (750, 525, 801, 656), 0.62, 0.34, 8),
    "cry1": ("b", (1074, 221, 1124, 307), 0.8, 0.34, 8), "cry2": ("a", (380, 500, 452, 613), 0.7, 0.34, 9),
    "cry3": ("a", (500, 640, 582, 731), 0.7, 0.34, 8), "cry4": ("b", (1065, 124, 1107, 181), 0.9, 0.3, 6),
    "cry5": ("b", (995, 244, 1030, 304), 0.9, 0.3, 6), "cplant": ("b", (903, 97, 974, 188), 0.8, 0.0, 0),
    "rock1": ("b", (1075, 333, 1123, 389), 0.8, 0.36, 8), "rock2": ("b", (1034, 259, 1069, 316), 0.8, 0.34, 6),
    "lamp": ("b", (587, 572, 621, 679), 0.7, 0.3, 5), "cped2": ("b", (530, 566, 586, 669), 0.72, 0.36, 8),
    "ban1": ("b", (167, 578, 220, 671), 0.72, 0.2, 5), "ban2": ("b", (274, 554, 308, 667), 0.72, 0.2, 5),
    "spil": ("b", (461, 565, 499, 674), 0.72, 0.34, 7), "chest": ("b", (946, 538, 1000, 588), 0.75, 0.0, 0),
    "barrel": ("b", (1007, 544, 1042, 589), 0.75, 0.0, 0), "sign": ("b", (1002, 591, 1053, 678), 0.72, 0.0, 0),
    "lant": ("b", (1068, 474, 1099, 525), 0.8, 0.0, 0),
}
# 바닥에 그려 넣는 작은 것(충돌 없음): 꽃·풀·작은 수정
# prettier-ignore
FLOR = [("b", b) for b in [(657, 123, 709, 162), (768, 112, 825, 162), (562, 192, 615, 231), (616, 197, 691, 254), (658, 162, 720, 206),
        (724, 158, 771, 202), (771, 161, 853, 226), (851, 166, 909, 214), (690, 200, 772, 260), (776, 230, 831, 281), (1022, 116, 1061, 180),
        (974, 114, 1021, 181), (955, 249, 995, 312), (274, 323, 316, 411), (367, 322, 410, 367), (412, 319, 455, 366), (316, 367, 367, 412),
        (368, 372, 417, 410), (416, 369, 452, 408)]] + [("a", b) for b in [(26, 655, 50, 690), (72, 655, 97, 694), (116, 654, 165, 700), (296, 658, 337, 692), (278, 593, 333, 644)]]
SMALLCRY = [("b", b) for b in [(1058, 620, 1120, 668), (950, 643, 987, 699), (956, 671, 1021, 742), (917, 702, 954, 742)]]
RUBBLE = [("b", b) for b in [(7, 668, 93, 746), (95, 667, 191, 746), (191, 669, 300, 746)]]
# 섬 밑 절벽 덩어리 (시트 b 섬 조각: 위쪽 풀 + 아래 바위)
CLIFF = [(357, 1, 441, 106), (443, 4, 532, 120), (185, 94, 263, 177), (267, 94, 386, 200), (388, 111, 476, 201)]
VINE = [(932, 8, 997, 121), (1000, 6, 1058, 94), (1060, 6, 1118, 123)]
POND = (98, 159, 181, 237)
WFALL = [(344, 204, 416, 312), (425, 204, 515, 312)]


def grass_h(im):
    """섬 조각 그림에서 풀이 끝나는 줄 (초록이 40% 밑으로 떨어지는 첫 줄)"""
    q = np.asarray(im).astype(int)
    r, g, b, a = q[..., 0], q[..., 1], q[..., 2], q[..., 3]
    gr = (g > r + 12) & (g > b) & (a > 0)
    for y in range(q.shape[0]):
        n = (a[y] > 0).sum()
        if n and gr[y].sum() / n < 0.35 and y > 8:
            return y
    return q.shape[0] // 3


CL = [cut("b", b) for b in CLIFF]
CLH = [max(grass_h(c), m) for c, m in zip(CL, [40, 46, 34, 44, 30])]
VI = [cut("b", b) for b in VINE]
PONDI = cut("b", POND)
WFI = [cut("b", b) for b in WFALL]
FLI = [cut(s, b) for s, b in FLOR]
SCI = [cut(s, b) for s, b in SMALLCRY]
RBI = [cut(s, b) for s, b in RUBBLE]
# 구름 조각: 시트 b 아래 구름 띠에서 덩어리마다
def clouds():
    out = []
    for box in [(555, 683, 683, 744), (679, 675, 748, 713), (749, 687, 824, 723), (692, 711, 787, 743), (789, 721, 838, 746)]:
        q = np.asarray(B.crop(box)).copy()
        r, g, b = q[..., 0].astype(int), q[..., 1].astype(int), q[..., 2].astype(int)
        m = (q[..., 3] > 0) & (b >= g) & (g - r < 40) & (np.minimum(np.minimum(r, g), b) > 120)
        m = ndimage.binary_opening(m, iterations=1)
        lab, n = ndimage.label(m)
        if n > 1:
            sz = ndimage.sum(m, lab, range(1, n + 1))
            m = lab == (sz.argmax() + 1)
        m = ndimage.binary_fill_holes(m)
        q[..., 3] = np.where(m, 255, 0)
        im = Image.fromarray(q)
        out.append(im.crop(im.getchannel("A").getbbox()))
    return out


CLD = clouds()
print("cliff grass rows", CLH, "clouds", len(CLD))

# 섬 윗면 풀 색: 시트 a 풀 칸(꽃 없는 픽셀)에서
_gc = np.asarray(A.crop((285, 109, 368, 193)))[..., :3].reshape(-1, 3).astype(int)
_gc = _gc[(_gc[:, 1] > _gc[:, 0] + 20) & (_gc[:, 1] > _gc[:, 2] - 10)]
GMED = np.median(_gc, axis=0)
print("grass color", GMED)


def noise(seed, cell, w=ZW, h=ZH):
    rs = np.random.RandomState(seed)
    gw, gh = w // cell + 3, h // cell + 3
    small = Image.fromarray(((rs.rand(gh, gw)) * 255).astype(np.uint8))
    big = small.resize((gw * cell, gh * cell), Image.BICUBIC)
    return np.asarray(big).astype(float)[:h, :w] / 255.0 * 2 - 1


def isle_mask(isles, seed):
    yy, xx = np.mgrid[0:ZH, 0:ZW]
    F = np.full((ZH, ZW), -9.0)
    lab = np.zeros((ZH, ZW), int)
    for ii, isle in enumerate(isles):
        Fi = np.full((ZH, ZW), -9.0)
        for (cx, cy, rx, ry) in isle:
            d = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
            Fi = np.maximum(Fi, 1 - d)
        lab[Fi > F] = ii + 1
        F = np.maximum(F, Fi)
    N = noise(seed, 48) * 0.16 + noise(seed + 1, 16) * 0.05
    M = (F + N) > 0
    M = ndimage.binary_opening(M, iterations=3)
    M = ndimage.binary_fill_holes(M)
    lab[~M] = 0
    return M, lab


def seg_dist(xx, yy, x0, y0, x1, y1):
    dx, dy = x1 - x0, y1 - y0
    L2 = dx * dx + dy * dy
    t = np.clip(((xx - x0) * dx + (yy - y0) * dy) / L2, 0, 1)
    return np.hypot(xx - (x0 + t * dx), yy - (y0 + t * dy)), t


def paste(canvas, im, x, y, clip=None, alpha=1.0):
    """im을 (x, y) 왼쪽 위에 붙임. clip = 붙여도 되는 곳 bool 배열"""
    x, y = int(round(x)), int(round(y))
    if clip is not None or alpha < 1:
        q = np.asarray(im).copy()
        x0, y0 = max(0, x), max(0, y)
        x1, y1 = min(ZW, x + im.width), min(ZH, y + im.height)
        if x1 <= x0 or y1 <= y0:
            return
        sub = q[y0 - y:y1 - y, x0 - x:x1 - x]
        a = sub[..., 3].astype(float) * alpha
        if clip is not None:
            a = a * clip[y0:y1, x0:x1]
        sub[..., 3] = a.astype(np.uint8)
        canvas.alpha_composite(Image.fromarray(sub), (x0, y0))
    else:
        canvas.alpha_composite(im, (x, y)) if x >= 0 and y >= 0 and x + im.width <= ZW and y + im.height <= ZH else paste(
            canvas, im, x, y, np.ones((ZH, ZW), bool))


def build(Z):
    k, seed = Z["k"], Z["seed"]
    rnd = random.Random(seed)
    M, LAB = isle_mask(Z["isles"], seed)
    yy, xx = np.mgrid[0:ZH, 0:ZW]
    # ---- 하늘 ----
    t = np.linspace(0, 1, ZH)[:, None]
    c0, c1 = np.array(Z.get("sky0", (150, 190, 236))), np.array(Z.get("sky1", (205, 225, 247)))
    sky = (c0 * (1 - t) + c1 * t)[:, :, None].repeat(ZW, axis=2).transpose(0, 2, 1)
    can = Image.fromarray(np.dstack([sky.astype(np.uint8), np.full((ZH, ZW), 255, np.uint8)]), "RGBA")
    soft = Image.new("L", (ZW, ZH), 0)
    sd = ImageDraw.Draw(soft)
    for i in range(70):
        x, y = rnd.uniform(-100, ZW + 100), rnd.uniform(-60, ZH + 60)
        w, h = rnd.uniform(90, 260), rnd.uniform(30, 70)
        sd.ellipse((x - w, y - h, x + w, y + h), fill=rnd.randint(40, 90))
    soft = soft.filter(ImageFilter.GaussianBlur(28))
    can.alpha_composite(Image.merge("RGBA", (Image.new("L", (ZW, ZH), 255),) * 3 + (soft,)))
    for i in range(46):
        c = rnd.choice(CLD)
        s = rnd.choice([1.5, 2, 2.5, 3])
        paste(can, scl(c, s), rnd.uniform(-80, ZW), rnd.uniform(-40, ZH), alpha=rnd.uniform(0.35, 0.7))
    # ---- 다리 영역 ----
    BR = np.zeros((ZH, ZW), bool)
    BRW = np.zeros((ZH, ZW), bool)  # 걸을 곳 (칸이 8px라 그림보다 조금 넓게)
    for (x0, y0, x1, y1) in Z["bridges"]:
        d, _ = seg_dist(xx, yy, x0, y0, x1, y1)
        BR |= d < 17
        BRW |= d < 31
    # ---- 섬 밑 절벽 (섬 아래 가장자리를 따라 바위 덩어리) ----
    up = M.copy()  # 위쪽 150px 안에 섬이 있는 칸 = 절벽이 늘어질 수 있는 곳
    acc = M.copy()
    for s in range(1, 160):
        acc = np.zeros_like(M)
        acc[s:] = M[:-s]
        up |= acc
    hang = up & ~M
    edges = []
    for x in range(4, ZW - 4, 26):
        col = M[:, x]
        ys = np.where(col[:-1] & ~col[1:])[0]
        for y in ys:
            edges.append((x + rnd.randint(-8, 8), int(y)))
    rnd.shuffle(edges)
    clip = up.astype(float)
    cliffs = Image.new("RGBA", (ZW, ZH), (0, 0, 0, 0))
    for (x, y) in edges:
        i = rnd.randrange(len(CL))
        s = rnd.uniform(0.85, 1.25)
        im = scl(CL[i], s)
        if rnd.random() < 0.5:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        paste(cliffs, im, x - im.width / 2, y - CLH[i] * s + 8, clip=up)
    # 절벽 아래쪽으로 갈수록 하늘색에 묻힘 + 위쪽(섬 바로 밑) 그늘
    q = np.asarray(cliffs).astype(float)
    distM = ndimage.distance_transform_edt(~M)
    dark = np.clip(1 - np.exp(-distM / 10), 0.55, 1)[..., None]
    q[..., :3] *= dark * 0.92 + 0.08
    fog = np.clip((distM - 40) / 110, 0, 0.55)[..., None]
    q[..., :3] = q[..., :3] * (1 - fog) + sky.astype(float) * fog
    cliffs = Image.fromarray(q.clip(0, 255).astype(np.uint8))
    can.alpha_composite(cliffs)
    # 덩굴 · 절벽 끝 구름
    for (x, y) in edges[: len(edges) // 4]:
        v = scl(rnd.choice(VI), rnd.uniform(0.6, 0.85))
        paste(can, v, x - v.width / 2, y - 6, clip=up)
    for (x, y) in edges[len(edges) // 4: len(edges) // 4 + len(edges) // 5]:
        c = scl(rnd.choice(CLD), rnd.uniform(0.6, 1.0))
        paste(can, c, x - c.width / 2, y + rnd.uniform(40, 90), alpha=0.9)
    # ---- 폭포 (섬 아래 가장자리에서) ----
    for (fx, isl) in Z.get("falls", []):
        col = M[:, fx] & (LAB[:, fx] == isl)
        ys = np.where(col)[0]
        if not len(ys):
            continue
        y = ys.max()
        w = WFI[rnd.randrange(2)]
        w = scl(w, 0.8)
        paste(can, w, fx - w.width / 2, y - 8)
        w2 = scl(w, 1.0).transpose(Image.FLIP_LEFT_RIGHT)
        paste(can, w2, fx - w2.width / 2, y + w.height - 30, alpha=0.75)
        c = scl(rnd.choice(CLD), 1.0)
        paste(can, c, fx - c.width / 2, y + w.height + w2.height - 70, alpha=0.9)
    # ---- 섬 윗면 ----
    N1 = noise(seed + 5, 22)
    N2 = noise(seed + 6, 7)
    rs = np.random.RandomState(seed)
    tone = N1 * 0.3 + N2 * 0.35 + (rs.rand(ZH, ZW) - 0.5) * 0.5
    lv = np.digitize(tone, [-0.42, -0.16, 0.16, 0.42])  # 0..4
    pal = np.array([GMED * 0.84, GMED * 0.93, GMED, GMED * 1.05 + 3, GMED * 1.1 + 6]).clip(0, 255)
    top = pal[lv]
    # 풀잎 무늬 (짧은 세로 두 칸)
    for i in range(9000):
        x, y = rs.randint(0, ZW), rs.randint(1, ZH - 2)
        c = GMED * (0.72 if i % 2 else 1.22)
        top[y:y + 2, x] = c.clip(0, 255)
    distIn = ndimage.distance_transform_edt(M)
    # 가장자리: 짙은 테두리 2px + 안쪽으로 약간 밝게
    edge = (distIn > 0) & (distIn <= 2.5)
    top[edge] = (GMED * 0.55).clip(0, 255)
    rim2 = (distIn > 2.5) & (distIn <= 5)
    top[rim2] = (top[rim2] * 1.1 + 8).clip(0, 255)
    topim = Image.fromarray(np.dstack([top.astype(np.uint8), np.where(M, 255, 0).astype(np.uint8)]), "RGBA")
    can.alpha_composite(topim)
    if Z.get("decal"):  # 바닥 무늬 (보스 경기장: 별의 봉인)
        nm, dx, dy, ds, da = Z["decal"]
        di = Image.open(os.path.join(ROOT, "img", nm + ".png")).convert("RGBA")
        di = di.resize((round(di.width * ds), round(di.height * ds)), Image.BICUBIC)
        paste(can, di, dx - di.width / 2, dy - di.height / 2, clip=M, alpha=da)
    # 바닥 장식: 포장 길(시트 b 바닥 돌) 없이 꽃·풀만 흩뿌림
    walk0 = ndimage.binary_erosion(M, iterations=12)
    pts = np.argwhere(walk0)
    nflor = int(len(pts) / 1400 * Z.get("flor", 1))
    for i in range(nflor):
        y, x = pts[rs.randint(len(pts))]
        f = scl(FLI[rs.randint(len(FLI))], rnd.uniform(0.55, 0.8))
        paste(can, f, x - f.width / 2, y - f.height + 4, clip=M)
    # 연못
    solids = []  # (x, y, rx, ry) 막힘 타원
    for (px, py) in Z.get("ponds", []):
        p = scl(PONDI, 1.0)
        paste(can, p, px - p.width / 2, py - p.height / 2)
        solids.append((px, py + 2, p.width / 2 - 6, p.height / 2 - 8))
    # 바닥 폐허 조각 · 작은 수정
    for (nm, x, y) in Z.get("floor", []):
        im = {"rub": RBI, "scry": SCI}[nm[:-1]][int(nm[-1])]
        im = scl(im, 0.75)
        paste(can, im, x - im.width / 2, y - im.height)
    # 가장자리 구름 (섬 테두리 아래·옆쪽 군데군데)
    bedge = np.argwhere(edge & ~np.roll(M, -6, axis=0))
    for i in range(int(len(bedge) / 90)):
        y, x = bedge[rs.randint(len(bedge))]
        c = scl(rnd.choice(CLD), rnd.uniform(0.45, 0.7))
        paste(can, c, x - c.width / 2, y - c.height * 0.55)
    # ---- 다리 (섬 밖 + 섬 가장자리 14px 안까지) ----
    br_draw = Image.new("RGBA", (ZW, ZH), (0, 0, 0, 0))
    bd = ImageDraw.Draw(br_draw)
    for (x0, y0, x1, y1) in Z["bridges"]:
        L = math.hypot(x1 - x0, y1 - y0)
        ux, uy = (x1 - x0) / L, (y1 - y0) / L
        nx, ny = -uy, ux
        hw = 22
        # 그림자
        sh = [(x0 + nx * hw + 0, y0 + ny * hw + 10), (x1 + nx * hw, y1 + ny * hw + 10), (x1 - nx * hw, y1 - ny * hw + 10), (x0 - nx * hw, y0 - ny * hw + 10)]
        bd.polygon(sh, fill=(40, 60, 90, 70))
        n = int(L / 7)
        for j in range(n):
            a, b = j / n, (j + 0.78) / n
            cx0, cy0 = x0 + (x1 - x0) * a, y0 + (y1 - y0) * a
            cx1, cy1 = x0 + (x1 - x0) * b, y0 + (y1 - y0) * b
            jit = rnd.uniform(-1.5, 1.5)
            col = rnd.choice([(150, 104, 62), (138, 94, 55), (160, 114, 70), (128, 86, 50)])
            bd.polygon([(cx0 + nx * (hw + jit), cy0 + ny * (hw + jit)), (cx1 + nx * (hw + jit), cy1 + ny * (hw + jit)),
                        (cx1 - nx * hw, cy1 - ny * hw), (cx0 - nx * hw, cy0 - ny * hw)], fill=col + (255,))
            bd.line([(cx0 + nx * hw, cy0 + ny * hw), (cx0 - nx * hw, cy0 - ny * hw)], fill=(186, 140, 90, 255))
        for sgn in (1, -1):
            ox, oy = nx * (hw + 1) * sgn, ny * (hw + 1) * sgn
            bd.line([(x0 + ox, y0 + oy - 6), (x1 + ox, y1 + oy - 6)], fill=(214, 186, 130, 255), width=2)
            bd.line([(x0 + ox, y0 + oy - 5), (x1 + ox, y1 + oy - 5)], fill=(120, 90, 54, 255), width=1)
            for j in range(0, int(L) + 1, 40):
                px, py = x0 + ux * j + ox, y0 + uy * j + oy
                bd.rectangle((px - 2, py - 9, px + 1, py + 1), fill=(96, 66, 38, 255))
                bd.rectangle((px - 2, py - 10, px + 1, py - 8), fill=(150, 160, 190, 255))
    bclip = (distIn < 16).astype(float)
    q = np.asarray(br_draw).copy()
    q[..., 3] = (q[..., 3] * bclip).astype(np.uint8)
    can.alpha_composite(Image.fromarray(q))
    # ---- 큰 장식 배치 ----
    objs = []
    taken = []

    def free(x, y, r):
        for (tx, ty, tr) in taken:
            if (tx - x) ** 2 + ((ty - y) * 1.4) ** 2 < (tr + r) ** 2:
                return False
        return True

    def put(nm, x, y, force=False):
        S = OBJ[nm]
        im = SPR[nm]
        rx = im.width * S[3]
        r = max(28, rx + 12)  # 장식끼리 띄워 사이로 지나갈 길이 남게
        if not force and not free(x, y, r):
            return False
        objs.append((int(x), int(y), nm))
        taken.append((x, y, r))
        if S[3] > 0 and nm not in PASS:
            solids.append((x, y - 2, max(5, rx * FOOT), max(4, S[4] * 0.6)))  # 밑동(줄기·받침)만
        return True

    for c in Z.get("keep", []):  # 비워 둘 곳 (포탈·NPC·다리 끝)
        taken.append(c)
    for (px, py) in Z.get("ponds", []):
        taken.append((px, py, 50))
    for (x0, y0, x1, y1) in Z["bridges"]:  # 다리 끝
        taken.append((x0, y0, 30))
        taken.append((x1, y1, 30))
    for (nm, x, y) in Z["objs"]:
        put(nm, x, y, True)
    # 섬마다 테마 장식 흩뿌리기
    er = ndimage.binary_erosion(M & ~BR, iterations=26)
    for (isl, names, n) in Z.get("scatter", []):
        P = np.argwhere(er & (LAB == isl))
        if not len(P):
            continue
        tries = 0
        while n > 0 and tries < 400:
            tries += 1
            y, x = P[rnd.randrange(len(P))]
            if put(rnd.choice(names), x, y):
                n -= 1
    # 바닥 그림자(장식 발밑)
    shad = Image.new("RGBA", (ZW, ZH), (0, 0, 0, 0))
    sdd = ImageDraw.Draw(shad)
    for (x, y, nm) in objs:
        w = SPR[nm].width * 0.42
        sdd.ellipse((x - w, y - 6, x + w, y + 6), fill=(20, 50, 40, 70))
    can.alpha_composite(shad)
    # ---- 걸을 곳 ----
    walk = (ndimage.binary_erosion(M, iterations=6) | BRW)
    for (x, y, rx, ry) in solids:
        walk &= ((xx - x) / max(1, rx)) ** 2 + ((yy - y) / max(1, ry)) ** 2 > 1
    gw, gh = ZW // CELL, ZH // CELL
    cells = walk.reshape(gh, CELL, gw, CELL).mean(axis=(1, 3)) > 0.6
    bits = np.packbits(cells.reshape(-1), bitorder="little")
    can.convert("RGB").save(os.path.join(ROOT, "img", "sky_%s_bg.webp" % k), quality=90, method=6)
    prev = can.copy()
    for (x, y, nm) in sorted(objs, key=lambda o: o[1]):
        im = SPR[nm]
        prev.alpha_composite(im, (int(x - im.width / 2), int(y + 6 - im.height))) if x - im.width / 2 >= 0 and y + 6 - im.height >= 0 else None
    pv = np.asarray(prev).copy()
    pv[~np.repeat(np.repeat(cells, CELL, 0), CELL, 1)] = (pv[~np.repeat(np.repeat(cells, CELL, 0), CELL, 1)] * 0.75).astype(np.uint8)
    PREV = os.environ.get("SKY_PREV")  # 미리보기 폴더 (있을 때만 저장)
    if PREV:
        Image.fromarray(pv).convert("RGB").save(os.path.join(PREV, "prev_%s.png" % k))
        prev.convert("RGB").save(os.path.join(PREV, "prevc_%s.png" % k))
    return {"m": base64.b64encode(bits.tobytes()).decode(), "o": objs}


SPR = {}
for nm, S in OBJ.items():
    im = scl(cut(S[0], S[1]), S[2])
    SPR[nm] = im
    im.save(os.path.join(ROOT, "img", "sky_o_%s.png" % nm))

CAMP_KEEP = [(110, 640, 60), (200, 470, 60), (200, 810, 60), (240, 640, 50)]
# 섬 5곳(2026.12.19 바람 정령·아기 수정 용 섬 추가): 새 섬 야영지는 차원문이 4개(다른 섬마다) → 비워 둘 곳
CAMP_KEEP5 = [(110, 640, 60), (205, 440, 55), (205, 580, 55), (205, 720, 55), (205, 860, 55), (250, 640, 45), (120, 760, 40)]
# 섬 6곳(2026.12.19 천사 석상 섬 추가): 야영지 차원문 5개(skS(205), skS(430+112i)) · 퀘스트 NPC는 오른쪽(295)
CAMP_KEEP6 = [(110, 640, 60), (250, 640, 45), (120, 760, 40)] + [(205, 430 + 112 * _i, 48) for _i in range(5)] + [(295, 640, 42)]
CAMP_OBJ = [("cpil1", 70, 560), ("cpil2", 70, 730), ("lamp", 280, 560), ("lamp", 280, 730), ("ban1", 140, 470), ("ban2", 140, 820)]
ARENA_OBJ = [("angel", 800, 330), ("angel2", 560, 380), ("angel2", 1040, 380)]
for _i in range(12):
    _a = -math.pi / 2 + (_i + 0.5) * 2 * math.pi / 12
    if math.sin(_a) > 0.75:
        continue  # 아래(들어오는 곳)는 비움
    ARENA_OBJ.append((["cpil1", "cpil2", "cpil3", "pil4"][_i % 4], int(800 + 395 * math.cos(_a)), int(650 + 300 * math.sin(_a))))
# prettier-ignore
ZS = [
    dict(k="sh", seed=11,
         isles=[[(165, 640, 150, 250), (240, 560, 90, 110)],
                [(470, 330, 160, 115), (565, 255, 95, 80), (400, 400, 80, 70)],
                [(480, 930, 165, 120), (395, 1005, 95, 75), (560, 870, 90, 70)],
                [(810, 620, 175, 145), (890, 530, 105, 90), (720, 690, 90, 70)],
                [(1130, 290, 180, 125), (1230, 225, 95, 75)],
                [(1110, 975, 185, 125), (1010, 1040, 90, 60)],
                [(1430, 620, 150, 220), (1470, 470, 90, 90)],
                [(790, 1150, 120, 80)], [(830, 150, 115, 80)]],
         bridges=[(280, 520, 380, 410), (280, 770, 370, 870), (580, 390, 690, 520), (600, 850, 700, 720),
                  (940, 500, 1010, 380), (900, 730, 1030, 880), (1260, 360, 1380, 450), (1250, 910, 1380, 780),
                  (600, 240, 730, 170), (610, 990, 690, 1120)],
         falls=[(470, 2), (1110, 5), (1450, 6)], ponds=[(470, 300), (1450, 560)],
         objs=CAMP_OBJ + [("angel", 810, 600), ("cstat", 1130, 260), ("abox", 760, 520), ("abox", 860, 520),
                          ("aarch", 1430, 700), ("angel2", 480, 950), ("cry2", 830, 130), ("cry3", 790, 1140)],
         keep=CAMP_KEEP6,
         scatter=[(2, ["cry1", "cry2", "cry3", "tree_w", "rock1", "obel"], 5), (3, ["cry1", "cry2", "tree_w", "apil", "cry3", "rock2"], 6),
                  (4, ["cry1", "cry3", "tree_w", "obel2", "apil", "rock1"], 6), (5, ["cry2", "tree_s", "cped", "cry1", "rock2"], 6),
                  (6, ["cry1", "cry2", "tree_w", "apil", "rock1"], 6), (7, ["cry1", "cry3", "tree_w", "obel", "cry2"], 5),
                  (8, ["cry4", "cry5", "rock2"], 2), (9, ["cry4", "cry5", "rock2"], 2)]),
    dict(k="st", seed=23, sky0=(156, 200, 232), sky1=(210, 232, 244),
         isles=[[(165, 640, 150, 250), (240, 720, 90, 110)],
                [(500, 360, 170, 140), (420, 280, 90, 80)],
                [(470, 950, 160, 120), (560, 1030, 90, 70)],
                [(820, 640, 160, 160), (900, 760, 100, 80)],
                [(1110, 260, 200, 140), (1000, 190, 90, 70)],
                [(1140, 1000, 170, 130), (1250, 930, 90, 80)],
                [(1440, 600, 140, 210)], [(790, 160, 120, 90)], [(800, 1150, 110, 75)]],
         bridges=[(280, 520, 390, 420), (280, 790, 360, 880), (630, 430, 720, 540), (600, 900, 720, 760),
                  (900, 520, 990, 370), (920, 760, 1030, 900), (1270, 330, 1370, 440), (1270, 960, 1390, 770),
                  (640, 300, 700, 190), (590, 1050, 700, 1130)],
         falls=[(500, 2), (1140, 6), (820, 4)], ponds=[(820, 610), (1110, 230), (470, 930)],
         objs=CAMP_OBJ + [("tree_x", 500, 330), ("gazebo", 1440, 600), ("tree_v", 1150, 990), ("sage", 790, 150)],
         keep=CAMP_KEEP6,
         scatter=[(2, ["tree_g", "tree_p", "tree_t", "tree_s", "pbrk", "rock1"], 7), (3, ["tree_g", "tree_t", "tree_p", "tree_s", "prub"], 6),
                  (4, ["tree_g", "tree_p", "tree_t", "pil4", "tree_s"], 6), (5, ["tree_g", "tree_t", "tree_v", "tree_s", "pil5"], 7),
                  (6, ["tree_g", "tree_p", "tree_t", "tree_s", "pbrk"], 7), (7, ["tree_g", "tree_p", "tree_s", "rock1"], 5),
                  (8, ["tree_s", "rock2"], 2), (9, ["tree_s", "rock2"], 2)]),
    dict(k="sc", seed=37, sky0=(170, 196, 238), sky1=(226, 232, 250),
         isles=[[(165, 640, 150, 250), (230, 520, 90, 100)],
                [(520, 260, 180, 120)], [(430, 640, 120, 110)],
                [(520, 1000, 170, 120), (420, 930, 90, 70)],
                [(880, 420, 170, 150), (960, 520, 100, 70)],
                [(880, 920, 150, 120)],
                [(1250, 230, 170, 120)], [(1240, 700, 160, 150), (1340, 790, 90, 70)],
                [(1300, 1110, 170, 100)], [(1480, 460, 90, 120)]],
         bridges=[(280, 520, 400, 330), (300, 640, 340, 640), (290, 780, 400, 920), (680, 300, 760, 380),
                  (530, 620, 740, 500), (660, 990, 760, 950), (1030, 380, 1110, 280), (1010, 520, 1120, 640),
                  (1000, 900, 1110, 790), (1260, 830, 1280, 1040), (1380, 260, 1450, 380), (1400, 680, 1460, 550)],
         falls=[(520, 2), (880, 6), (1240, 8)], ponds=[(1250, 210)],
         objs=CAMP_OBJ + [("fount", 880, 420), ("warch", 520, 250), ("garch", 1240, 690), ("sage", 880, 900),
                          ("fount2", 430, 630), ("angel", 520, 1000), ("wfall_b", 1300, 1100)],
         keep=CAMP_KEEP6,
         scatter=[(2, ["pil1", "pil2", "spil", "cpil3", "lamp", "cped2"], 5), (4, ["pil1", "pil3", "cpil4", "tree_w", "ban2"], 5),
                  (5, ["pil1", "pil2", "pil3", "cpil3", "lamp", "tree_w"], 7), (6, ["pil2", "spil", "cpil4", "lamp"], 4),
                  (7, ["pil1", "pil3", "cpil3", "tree_w", "cped2"], 5), (8, ["pil1", "pil2", "spil", "lamp", "cpil4"], 6),
                  (9, ["pil3", "cpil3", "tree_w", "pil1"], 5), (10, ["cpil4", "spil"], 2)]),
    dict(k="sv", seed=51, sky0=(176, 204, 226), sky1=(222, 234, 244),
         isles=[[(165, 640, 150, 250), (240, 560, 90, 110)],
                [(500, 300, 170, 120), (420, 370, 90, 70)],
                [(470, 960, 170, 120), (560, 1030, 90, 70)],
                [(820, 620, 165, 150), (740, 540, 90, 80)],
                [(1120, 300, 175, 120), (1220, 370, 90, 70)],
                [(1130, 980, 175, 120), (1030, 1040, 90, 60)],
                [(1440, 640, 140, 220), (1400, 480, 80, 80)],
                [(820, 170, 110, 70)], [(820, 1130, 120, 75)]],
         bridges=[(280, 520, 390, 400), (280, 780, 380, 880), (610, 380, 720, 520), (610, 900, 730, 750),
                  (930, 520, 1010, 390), (920, 740, 1040, 900), (1270, 370, 1380, 480), (1260, 920, 1390, 790),
                  (630, 250, 730, 190), (620, 1010, 720, 1110)],
         falls=[(500, 2), (1130, 6), (1440, 7)], ponds=[(1120, 280)],
         objs=CAMP_OBJ + [("garch", 820, 600), ("warch", 500, 290), ("sage", 1150, 330), ("aarch", 1440, 700),
                          ("angel2", 470, 970), ("wfall_b", 1130, 990), ("pil4", 820, 160)],
         keep=CAMP_KEEP6,
         scatter=[(2, ["pil1", "pil2", "spil", "cpil3", "tree_w", "lamp"], 5), (3, ["pil1", "pil3", "cpil4", "tree_w", "ban2"], 5),
                  (4, ["pil1", "pil2", "pil3", "cpil3", "tree_w", "lamp"], 6), (5, ["pil2", "spil", "cpil4", "tree_w", "lamp"], 5),
                  (6, ["pil1", "pil3", "cpil3", "tree_w", "cped2"], 5), (7, ["pil1", "pil2", "spil", "lamp", "cpil4", "tree_w"], 6),
                  (8, ["spil", "cpil4"], 2), (9, ["spil", "lamp"], 2)]),
    # 천사 석상 섬: 무너진 신전 · 천사상 · 기둥 회랑 · 분수 (2026.12.19 유저 "새 섬 하나 따로")
    dict(k="sn", seed=97, sky0=(178, 192, 230), sky1=(236, 232, 246),
         isles=[[(165, 640, 150, 250), (240, 540, 90, 100)],
                [(520, 300, 175, 125), (430, 360, 90, 70)],
                [(500, 980, 170, 120), (590, 1040, 90, 70)],
                [(850, 640, 200, 165), (940, 540, 100, 80), (760, 730, 95, 70)],
                [(1170, 270, 175, 120), (1080, 210, 90, 70)],
                [(1160, 1010, 175, 120), (1260, 950, 90, 70)],
                [(1450, 640, 140, 215), (1480, 480, 85, 80)],
                [(840, 160, 115, 75)], [(840, 1150, 115, 75)]],
         bridges=[(280, 520, 400, 390), (280, 790, 380, 900), (650, 380, 740, 520), (620, 920, 750, 770),
                  (1000, 500, 1070, 360), (990, 770, 1080, 930), (1290, 330, 1390, 470), (1280, 950, 1400, 790),
                  (640, 250, 750, 180), (640, 1040, 760, 1130)],
         falls=[(520, 2), (1160, 6), (850, 4)], ponds=[(1170, 250)],
         objs=CAMP_OBJ + [("fount", 850, 610), ("angel", 520, 280), ("angel2", 1170, 250), ("aarch", 1450, 700),
                          ("sage", 500, 970), ("garch", 1160, 990), ("angel", 840, 150), ("angel2", 840, 1140),
                          ("cpil1", 760, 500), ("cpil2", 940, 500), ("cpil3", 760, 790), ("cpil4", 940, 790)],
         keep=CAMP_KEEP6,
         scatter=[(2, ["cpil1", "cpil2", "pil1", "cped", "lamp", "tree_w"], 5), (3, ["pil1", "pil3", "cpil3", "pbrk", "spil"], 5),
                  (4, ["cpil4", "pil2", "prub", "cped2", "lamp"], 4), (5, ["cpil1", "pil5", "pbrk", "tree_w", "cped"], 5),
                  (6, ["pil1", "pil3", "cpil2", "prub", "lamp"], 5), (7, ["cpil3", "pil4", "apil", "spil", "tree_w"], 5),
                  (8, ["spil", "lamp"], 2), (9, ["spil", "cped2"], 2)]),
    dict(k="sy", seed=67, sky0=(150, 176, 230), sky1=(200, 214, 246),
         isles=[[(165, 640, 150, 250), (230, 740, 90, 100)],
                [(510, 330, 175, 130), (600, 260, 90, 70)],
                [(500, 960, 170, 120), (410, 1020, 90, 70)],
                [(860, 640, 190, 170), (950, 530, 100, 80), (780, 740, 90, 70)],
                [(1180, 280, 170, 120)],
                [(1180, 1000, 170, 120), (1280, 930, 90, 70)],
                [(1450, 620, 130, 200)],
                [(840, 170, 110, 75)], [(860, 1150, 110, 70)]],
         bridges=[(280, 520, 400, 400), (280, 790, 390, 900), (640, 400, 740, 520), (620, 900, 740, 770),
                  (990, 500, 1070, 360), (970, 760, 1080, 920), (1300, 340, 1400, 470), (1290, 950, 1410, 780),
                  (620, 250, 740, 190), (640, 1020, 760, 1130)],
         falls=[(510, 2), (1180, 6), (860, 4)], ponds=[(1180, 260)],
         objs=CAMP_OBJ + [("cstat", 860, 610), ("cry2", 510, 310), ("cry1", 1150, 300), ("angel", 500, 950),
                          ("obel", 1450, 600), ("abox", 800, 560), ("abox", 920, 560), ("cry3", 840, 160)],
         keep=CAMP_KEEP6 + [(1450, 700, 70)],
         scatter=[(2, ["cry1", "cry2", "cry3", "rock1", "obel", "tree_w"], 6), (3, ["cry1", "cry2", "cry3", "rock2", "cped"], 5),
                  (4, ["cry1", "cry2", "obel2", "apil", "rock1"], 6), (5, ["cry1", "cry2", "cry3", "rock1", "tree_w"], 5),
                  (6, ["cry1", "cry2", "cped", "rock2"], 5), (7, ["cry1", "cry3", "cry2"], 3),
                  (8, ["cry4", "cry5"], 2), (9, ["cry4", "cry5"], 2)]),
    # 천상의 용 보스 경기장: 큰 둥근 섬 하나 + 둘레 기둥 + 바닥에 별의 봉인 무늬 (가운데 비움)
    dict(k="sd", seed=83, sky0=(112, 140, 206), sky1=(182, 198, 238),
         isles=[[(800, 650, 430, 330), (800, 360, 210, 110)],
                [(250, 280, 90, 60)], [(1350, 300, 100, 65)], [(300, 1060, 100, 60)], [(1330, 1040, 90, 60)]],
         bridges=[], falls=[(800, 1), (560, 1), (1040, 1)], ponds=[],
         objs=ARENA_OBJ, keep=[(800, 650, 300), (800, 930, 80)],
         decal=("sd_seal", 800, 660, 2.3, 0.6), flor=0.2,
         scatter=[(2, ["cry4", "cry5"], 1), (3, ["cry4"], 1), (4, ["cry5"], 1), (5, ["cry4"], 1)]),
]

FOOT = 0.55  # 막힘 타원 = 그림 발밑 너비 비율 × 0.55
PASS = {"cry4", "cry5", "rock2", "lamp", "ban1", "ban2", "spil", "cped2", "cry3", "rock1", "obel2"}  # 작은 것은 지나감(사람 뒤/앞에 그려짐)


def scale_zone(Z):
    """처음 1600×1280 기준으로 적은 좌표를 1.3배로 (장식 그림 크기는 그대로 → 사이가 넓어짐)"""
    f = lambda v: int(round(v * SC))
    Z["isles"] = [[(f(cx), f(cy), int(rx * SCR), int(ry * SCR)) for (cx, cy, rx, ry) in isle] for isle in Z["isles"]]
    Z["bridges"] = [tuple(f(v) for v in b) for b in Z["bridges"]]
    Z["falls"] = [(f(x), i) for (x, i) in Z.get("falls", [])]
    Z["ponds"] = [(f(x), f(y)) for (x, y) in Z.get("ponds", [])]
    Z["objs"] = [(n, f(x), f(y)) for (n, x, y) in Z["objs"]]
    Z["keep"] = [(f(x), f(y), r) for (x, y, r) in Z.get("keep", [])]
    Z["floor"] = [(n, f(x), f(y)) for (n, x, y) in Z.get("floor", [])]
    if Z.get("decal"):
        nm, dx, dy, ds, da = Z["decal"]
        Z["decal"] = (nm, f(dx), f(dy), ds * SC, da)
    Z["scatter"] = [(i, nm, max(1, round(n * 0.85))) for (i, nm, n) in Z.get("scatter", [])]


import sys, re
ONLY = sys.argv[1:]  # 예: python3 tools/build-sky-isles.py sv sy sd → 그 구역만 다시 만들고 나머지는 sky-data.js 값 그대로
data = {}
if ONLY:
    _old = open(os.path.join(ROOT, "js", "sky-data.js")).read()
    data = json.loads(re.search(r"var SKY_DATA = (\{.*\});", _old).group(1))
for Z in ZS:
    if ONLY and Z["k"] not in ONLY:
        continue
    scale_zone(Z)
    data[Z["k"]] = build(Z)
    print(Z["k"], len(data[Z["k"]]["o"]), "objs")
data = {k: data[k] for k in [z["k"] for z in ZS] if k in data}
with open(os.path.join(ROOT, "js", "sky-data.js"), "w") as f:
    f.write('"use strict";\n/* 천공의 섬 사냥터 데이터 (tools/build-sky-isles.py가 만듦, 직접 고치지 않음).\n'
            '   m = 걸을 곳(8px 칸, 260×208, 비트 little-endian, base64) · o = 큰 장식 [x, y, 그림 이름] (구역 왼쪽 위 기준, 발밑) */\n')
    f.write("// prettier-ignore\nvar SKY_DATA = " + json.dumps(data, separators=(",", ":"), ensure_ascii=False) + ";\n")
print("ok")
