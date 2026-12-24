"""마을 광장 갈림길 그림. 동쪽 길(슬라임)·남쪽 길(고블린)·서쪽 길(스켈레톤)을 세 갈래로: 원본 assets-src/hubbg-orig.webp → img/hubbg.webp
- 길 중간(x 1586~1694)에서 위·아래로 갈라지는 세로 흙길 (가로 흙길을 90도 돌려 이어 붙임)
- 북쪽 끝 회색 돌 원판(파랑 슬라임 포탈), 남쪽 끝 붉은 벽돌 원판(빨강 슬라임 포탈) — assets-src/slime-terrain-src.webp의 원형 바닥
- 동쪽 끝(원래 포탈)은 초록 슬라임 초원
- 서쪽 길 끝(x 146~254)에서 위(보랏빛 돌 = 스켈레톤 궁수)·아래(잿빛 돌 = 거대 스켈레톤)로 세로 흙길, 서쪽 끝(원래 포탈)은 스켈레톤
- 남쪽 길(x 850~950) 끝 쪽에서 왼쪽·오른쪽으로 가로 흙길 → 왼쪽 어두운 돌 원판(칼 고블린), 오른쪽 붉은 원판(오크), 앞(원래 포탈)은 고블린
그림 좌표 = 월드 좌표 - (0, 940). 포탈 그림 portal_g / portal_r(초록·빨강)도 여기서 만든다."""
from PIL import Image, ImageDraw, ImageFilter
import os, colorsys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, *p)
OY = 940
COL = (1586, 1694)  # 세로 길 x 범위
PATH_Y = (1106, 1214)  # 가로 길(테두리 포함) 그림 y 범위
PADS = {"n": (1734, 1968 - OY), "s": (1640, 2286 - OY)}  # 원판 가운데 (그림 좌표). 파랑(n)은 세로 길 오른쪽 풀밭(유저 2026.12.19 "슬라임 포탈을 뚫고 지나가야 차원의 문이 나오는 게 이상함")
N_FILL = (1698, 850, 1800, 1100)  # 파랑 원판 자리 나무를 풀로
PAD_R = 64
SOUTH_Y = 2820 - OY  # 남쪽 가로 갈림길 가운데 (그림 y)
SCOL = (850, 950)  # 남쪽 세로 길 x 범위
SPADS = {"w": (740, SOUTH_Y), "e": (1060, SOUTH_Y)}
SOUTH_FILL = [(668, 1740, 850, 1992), (950, 1742, 1240, 1968)]  # 갈림길 자리의 나무·덤불을 풀로
WCOL = (146, 254)  # 서쪽 갈림길 세로 길 x 범위 (스켈레톤: 동쪽 갈림길을 좌우로 옮긴 모양)
WPADS = {"wn": (200, 1912 - OY), "ws": (200, 2286 - OY)}
WEST_FILL = [(76, 876, 292, 1106), (0, 1214, 306, 1460)]  # 서쪽 갈래 자리의 덤불·나무를 풀로
NORTH_FORK = False  # 2026.12.18 유저: 골렘 포탈을 꼬불꼬불한 길 굽은 곳마다 → 좌우 갈래·원판 없앰 (True면 예전 십자 모양)
# 2026.12.18 유저 "길 위 말고 길에서 약간 옆으로": 골렘·용암 포탈 자리(풀밭)의 나무·덤불을 풀로 덮기 (월드 좌표 - OY)
# 2026.12.18 "용암 지대는 끝이니 길에 두고, 골렘 포탈 바닥 디자인": 골렘 포탈 3개 자리에 원판 (이끼 gm · 흑요석 nw · 푸른 균열 ne)
GPADS = {"gm": (1136, 1400 - OY), "nw": (664, 1260 - OY), "ne": (664, 1120 - OY)}
NORTH_PORTAL_FILL = [(1070, 1330 - OY, 1206, 1472 - OY), (594, 1190 - OY, 730, 1332 - OY), (594, 1050 - OY, 730, 1190 - OY)]
NORTH_Y = 1120 - OY  # 북쪽 가로 갈림길 가운데 = 원래 길 맨 위 가로 토막 (골렘 유적: 왼쪽 흑요석 · 오른쪽 푸른 균열)
NPADS = {"nw": (600, NORTH_Y), "ne": (1200, NORTH_Y)}
NORTH_FILL = [(500, 0, 736, 270), (800, 60, 852, 130), (950, 0, 1290, 275)]  # 북쪽 갈래 자리의 나무·덤불·기둥을 풀로
# 2026.12.19 유저 "사냥터 포탈로 가는 길을 늘리고 늘려진 길에 새로운 길": 동쪽 갈림길 세로 길을 파랑 슬라임 원판 위로 더 늘리고, 그 끝에서 서쪽으로 차원의 유적 입구(원판 img/dimr_pad.png)
DR_PAD = (1380, 1580 - OY)
DR_TOP = 586  # 늘린 세로 길 맨 위 = 유적 가는 가로 길 위 테두리 (그림 y)
DR_FILL = [(1290, 486, 1800, 700), (1480, 700, 1800, 908)]  # 길 자리 나무·덤불을 풀로
# 2026.12.24 유저 "파티 던전 차원의 유적 가는 길에 놔주고": 유적 가는 세로 길 왼쪽 풀밭에 던전 입구 원판 (짙은 남빛 돌 + 별빛 도서관의 별자리판)
DG_PAD = (1520, 1745 - OY)
DG_FILL = [(1440, 736, 1584, 880), (1472, 880, 1584, 992)]  # 그 자리의 반쪽 덤불과 윗부분이 잘린 나무를 풀로
SRC_CIRCLE = (560, 208)  # 붉은 벽돌 원판 (원본 시트 좌표). 북쪽은 색을 빼서 회색 돌로
SRC_R = 90


GRASS = (1728, 992)  # 깨끗한 풀 64x64 (바탕 격자에 맞춰 64 배수 간격으로 깐다)


GRASS_S = [(1056, 1984), (1440, 1760), (512, 2016), (1056, 2016)]  # 남쪽용: 무늬가 적은 풀 칸 여러 개 (번갈아 깔기)


def grass_fill(im, box, tiles=None):
    """나무·덤불을 풀로 덮기: 깨끗한 풀 칸을 바탕 격자(32px)에 맞춰 깔기. tiles가 여러 개면 칸마다 섞어서"""
    x0, y0, x1, y1 = box
    src = tiles or [GRASS]
    tl = [im.crop((x, y, x + 64, y + 64)) for x, y in src]
    layer = im.copy()
    gx = x0 // 64 * 64
    gy = y0 // 64 * 64
    for yy in range(gy, y1, 64):
        for xx in range(gx, x1, 64):
            layer.paste(tl[(xx * 7 + yy * 13) // 64 % len(tl)], (xx, yy))
    im.paste(layer.crop(box), (x0, y0))


_CLEAN = None


def _clean_cells(orig):
    """무늬 없는 풀 32px 칸 목록 (밝은 풀 · 어두운 풀): 덤불·꽃·나무·테두리가 없는 칸"""
    global _CLEAN
    if _CLEAN:
        return _CLEAN
    import numpy as np
    o = np.asarray(orig).astype(int)
    lt, dk = [], []
    for y in range(0, o.shape[0] - 32, 32):
        for x in range(0, o.shape[1] - 32, 32):
            t = o[y : y + 32, x : x + 32]
            r, g, b = t[..., 0], t[..., 1], t[..., 2]
            lum = 0.3 * r + 0.6 * g + 0.1 * b
            if ((g > r + 10) & (g > b + 10)).mean() < 0.995 or lum.min() < 48 or not 9 < lum.std() < 20:
                continue
            if ((r > 150) & (g < 130)).any() or ((r > 170) & (g > 170) & (b < 130)).any():
                continue  # 꽃
            (lt if g.mean() > 158 else dk).append((x, y))
    _CLEAN = (lt, dk)
    return _CLEAN


def grass_fill2(im, orig, box):
    """grass_fill과 같지만 칸마다 원래 자리의 풀 색(밝은/어두운 칸)에 맞는 깨끗한 풀을 깐다 → 덮은 자리가 네모로 티 나지 않게"""
    import numpy as np
    lt, dk = _clean_cells(orig)
    o = np.asarray(orig).astype(int)
    x0, y0, x1, y1 = box
    layer = im.copy()
    def tone(xx, yy):  # 1 밝은 풀 · 0 어두운 풀 · None 모름(나무·길)
        cell = o[max(0, yy) : yy + 32, max(0, xx) : xx + 32, 1]
        a = ((cell >= 160) & (cell <= 172)).sum()
        b = ((cell >= 142) & (cell <= 154)).sum()
        return 1 if a > b * 1.3 and a > 150 else (0 if b > a * 1.3 and b > 150 else None)

    for yy in range(y0 // 32 * 32, y1, 32):
        for xx in range(x0 // 32 * 32, x1, 32):
            t = tone(xx, yy)
            r = 1
            while t is None and r < 5:  # 모르는 칸은 둘레 칸들의 많은 쪽
                v = [tone(xx + dx * 32, yy + dy * 32) for dx in range(-r, r + 1) for dy in range(-r, r + 1) if max(abs(dx), abs(dy)) == r]
                v = [q for q in v if q is not None]
                if v:
                    t = 1 if sum(v) * 2 >= len(v) else 0
                r += 1
            src = lt if t else dk
            sx, sy = src[(xx * 7 + yy * 13) // 32 % len(src)]
            layer.paste(orig.crop((sx, sy, sx + 32, sy + 32)), (xx, yy))
    im.paste(layer.crop(box), (x0, y0))


def gpad_deco(im, k, cx, cy):
    """골렘 포탈 원판 장식: 이끼 = 가장자리 이끼 얼룩 · 흑요석 = 보랏빛 결정 조각 · 푸른 균열 = 빛나는 금"""
    import math, random
    rnd = random.Random(k)
    d = ImageDraw.Draw(im)
    R = PAD_R - 4
    if k == "gm":
        for i in range(26):
            a = rnd.uniform(0, 6.283)
            r = rnd.uniform(R - 16, R - 3)
            x, y = cx + math.cos(a) * r, cy + math.sin(a) * r
            s = rnd.choice((3, 4, 5))
            d.rectangle((x, y, x + s, y + s), fill=rnd.choice(((74, 120, 48), (92, 140, 56), (58, 98, 40))))
    elif k == "nw":
        for i in range(7):
            a = i / 7 * 6.283 + 0.3
            r = R - 12
            x, y = cx + math.cos(a) * r, cy + math.sin(a) * r
            d.polygon([(x, y - 7), (x + 4, y), (x, y + 5), (x - 4, y)], fill=(120, 70, 170), outline=(40, 20, 60))
            d.point((x - 1, y - 3), fill=(210, 170, 255))
    elif k == "ne":
        for i in range(5):
            a = i / 5 * 6.283 + rnd.uniform(-0.3, 0.3)
            pts = [(cx + math.cos(a) * 22, cy + math.sin(a) * 22)]
            r = 22
            while r < R - 4:
                r += rnd.uniform(8, 13)
                a += rnd.uniform(-0.35, 0.35)
                pts.append((cx + math.cos(a) * min(r, R - 4), cy + math.sin(a) * min(r, R - 4)))
            d.line(pts, fill=(30, 60, 110), width=4)
            d.line(pts, fill=(120, 210, 255), width=2)


def main():
    im = Image.open(A("assets-src", "hubbg-orig.webp")).convert("RGB")
    orig = im.copy()
    # 1) 남쪽 갈래 자리의 작은 나무·덤불을 풀로 (북쪽 갈래 자리 풀 무늬를 그대로 내려 복사)
    grass_fill(im, (1548, 1226, 1698, 1480))
    # 2) 세로 길: 가로 길 한 토막(기둥 없는 곳)을 90도 돌려 위아래로 이어 붙임
    seg = orig.crop((1560, PATH_Y[0], 1660, PATH_Y[1])).rotate(90, expand=True)  # 108 x 100
    sw, sh = seg.size
    ny, sy = PADS["n"][1], PADS["s"][1]
    col = Image.new("RGB", (sw, 2000))
    for yy in range(0, 2000, sh):
        col.paste(seg, (0, yy))
    # 원판 가운데까지만 (원판 아래로 길이 삐져나오지 않게)
    im.paste(col.crop((0, 0, sw, sy - PATH_Y[1])), (COL[0], PATH_Y[1]))
    # 3) 갈림길: 가로 길 안쪽을 다시 덮어 이음새 없애기
    im.paste(orig.crop((COL[0], PATH_Y[0] + 6, COL[1], PATH_Y[1] - 6)), (COL[0], PATH_Y[0] + 6))
    # 세로 길이 가로 길 테두리와 만나는 곳: 가로 테두리를 지워 길이 열려 보이게
    inner = orig.crop((COL[0] + 8, PATH_Y[0] + 20, COL[1] - 8, PATH_Y[0] + 26))
    im.paste(inner, (COL[0] + 8, PATH_Y[0]))
    im.paste(inner, (COL[0] + 8, PATH_Y[1] - 6))
    # 3-1) 차원의 유적 가는 길: 세로 길을 위로 늘리고 맨 위에서 서쪽으로 꺾음
    for box in DR_FILL:
        grass_fill2(im, orig, box)
    grass_fill2(im, orig, N_FILL)
    for box in DG_FILL:
        grass_fill2(im, orig, box)
    im.paste(col.crop((0, 0, sw, PATH_Y[0] - DR_TOP)), (COL[0], DR_TOP))  # 유적 가는 세로 길은 끊기지 않게 한 번에
    hseg0 = orig.crop((1560, PATH_Y[0], 1660, PATH_Y[1]))
    w_ = COL[1] - DR_PAD[0]
    hr = Image.new("RGB", (w_ + 100, 108))
    for xx in range(0, w_ + 100, 100):
        hr.paste(hseg0, (xx, 0))
    im.paste(hr.crop((0, 0, w_, 108)), (DR_PAD[0], DR_TOP))
    im.paste(col.crop((sw - 12, 0, sw, 108)), (COL[1] - 12, DR_TOP))  # 꺾인 곳 오른쪽 테두리
    im.paste(col.crop((12, 120, sw - 12, 140)), (COL[0] + 12, DR_TOP + 88))  # 가로 길 아래 테두리가 세로 길을 가로지르지 않게
    # 3-2) 남쪽 갈림길 (고블린): 가로 흙길이 세로 길(x 850~950)을 가로지름
    for box in SOUTH_FILL:
        grass_fill(im, box, GRASS_S)
    hseg = orig.crop((1560, PATH_Y[0], 1660, PATH_Y[1]))  # 100 x 108
    sy0 = SOUTH_Y - 54
    row = Image.new("RGB", (800, 108))
    for xx in range(0, 800, 100):
        row.paste(hseg, (xx, 0))
    x0, x1 = SPADS["w"][0], SPADS["e"][0]
    im.paste(row.crop((0, 0, x1 - x0, 108)), (x0, sy0))
    # 세로 길 안쪽을 다시 덮어 이음새 정리 (가로 길이 세로 길 테두리를 지우고, 세로 길 무늬는 그대로)
    im.paste(orig.crop((SCOL[0] + 4, sy0 + 6, SCOL[1] - 4, sy0 + 102)), (SCOL[0] + 4, sy0 + 6))
    # 가로 길 테두리가 세로 길 안을 지나가지 않게
    vin = orig.crop((SCOL[0] + 20, sy0 - 40, SCOL[1] - 20, sy0 - 34))
    im.paste(vin, (SCOL[0] + 20, sy0))
    im.paste(vin, (SCOL[0] + 20, sy0 + 102))
    # 3-3) 서쪽 갈림길 (스켈레톤): 동쪽과 같은 세로 흙길
    for box in WEST_FILL:
        grass_fill(im, box)
    wny, wsy = WPADS["wn"][1], WPADS["ws"][1]
    im.paste(col.crop((0, 0, sw, PATH_Y[0] - wny)), (WCOL[0], wny))
    im.paste(col.crop((0, 0, sw, wsy - PATH_Y[1])), (WCOL[0], PATH_Y[1]))
    im.paste(orig.crop((WCOL[0], PATH_Y[0] + 6, WCOL[1], PATH_Y[1] - 6)), (WCOL[0], PATH_Y[0] + 6))
    winner = orig.crop((WCOL[0] + 8, PATH_Y[0] + 20, WCOL[1] - 8, PATH_Y[0] + 26))
    im.paste(winner, (WCOL[0] + 8, PATH_Y[0]))
    im.paste(winner, (WCOL[0] + 8, PATH_Y[1] - 6))
    # 서쪽 길 아래 테두리에 걸쳐 있던 나무 윗부분: 같은 길의 깨끗한 아래 테두리(x 154~300)로 덮기
    im.paste(orig.crop((154, PATH_Y[1] - 28, 300, PATH_Y[1])), (0, PATH_Y[1] - 28))
    # 3-4) 북쪽 갈림길 (골렘 유적): 남쪽처럼 "십자" 모양 (유저 "골렘 차원문 부분이 조금 이상함").
    #   원래 길 맨 위 가로 토막(y 130~230)을 좌우로 늘려 끝에 원판(NPADS), 가운데 세로 길 위 원래 포탈(이끼 골렘)은 그대로.
    #   예전 안은 그림 맨 위 가장자리에 가로 길을 붙여서 길이 잘린 것처럼 보이고 덮은 풀 색이 네모로 티 났다.
    if NORTH_FORK:
        for box in NORTH_FILL:
            grass_fill2(im, orig, box)
    if NORTH_FORK:
      piece = orig.crop((840, 266, 940, 374))  # 지그재그 가운데 가로 토막 (위·아래 테두리, 100 x 108)
      ay = NORTH_Y - 54  # 테두리가 원래 가로 토막(y 130 · 230)과 맞게
      for xx in range(NPADS["nw"][0], 736, 100):  # 왼쪽으로 늘림
          im.paste(piece.crop((0, 0, min(100, 736 - xx), 108)), (xx, ay))
      for xx in range(736, 850, 100):  # 원래 토막 윗부분(기둥 자리)을 깨끗하게
          im.paste(piece.crop((0, 0, min(100, 850 - xx), 50)), (xx, ay))
      for xx in range(948, NPADS["ne"][0], 100):  # 오른쪽으로 늘림
          im.paste(piece.crop((0, 0, min(100, NPADS["ne"][0] - xx), 108)), (xx, ay))
      # 가운데 세로 길 오른쪽 테두리가 가로 길 안을 지나가지 않게 (흙으로)
      im.paste(piece.crop((30, 8, 50, 100)), (936, ay + 8))
    if not NORTH_FORK:
        for box in NORTH_PORTAL_FILL:
            grass_fill2(im, orig, box)
    PADS.update(SPADS)
    PADS.update(WPADS)
    if NORTH_FORK:
        PADS.update(NPADS)
    else:
        PADS.update(GPADS)
    # 4) 원판
    sheet = Image.open(A("assets-src", "slime-terrain-src.webp")).convert("RGB")
    D = PAD_R * 2
    mask = Image.new("L", (D, D), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, D - 1, D - 1), fill=255)
    for k, (cx, cy) in PADS.items():
        sx, sy2 = SRC_CIRCLE
        c = sheet.crop((sx - SRC_R, sy2 - SRC_R, sx + SRC_R, sy2 + SRC_R)).resize((D, D), Image.NEAREST)
        if k == "w":  # 어두운 이끼 돌 (칼 고블린)
            g_ = c.convert("L")
            c = Image.merge("RGB", [g_.point(lambda v: int(v * 0.62 + 6)), g_.point(lambda v: int(v * 0.68 + 12)), g_.point(lambda v: int(v * 0.6 + 6))])
        if k == "e":  # 진한 붉은 갈색 (오크)
            c = c.point(lambda v: int(v * 0.82))
        if k == "wn":  # 어두운 보랏빛 돌 (스켈레톤 궁수)
            g_ = c.convert("L")
            c = Image.merge("RGB", [g_.point(lambda v: int(v * 0.66 + 14)), g_.point(lambda v: int(v * 0.6 + 10)), g_.point(lambda v: int(v * 0.78 + 22))])
        if k == "ws":  # 잿빛 뼈색 돌 (거대 스켈레톤)
            g_ = c.convert("L")
            c = Image.merge("RGB", [g_.point(lambda v: int(v * 0.8 + 22)), g_.point(lambda v: int(v * 0.76 + 20)), g_.point(lambda v: int(v * 0.66 + 16))])
        if k == "nw":  # 검은 흑요석 (보랏빛)
            g_ = c.convert("L")
            c = Image.merge("RGB", [g_.point(lambda v: int(v * 0.5 + 10)), g_.point(lambda v: int(v * 0.42 + 6)), g_.point(lambda v: int(v * 0.62 + 18))])
        if k == "ne":  # 푸른 돌
            g_ = c.convert("L")
            c = Image.merge("RGB", [g_.point(lambda v: int(v * 0.6 + 10)), g_.point(lambda v: int(v * 0.72 + 16)), g_.point(lambda v: min(255, int(v * 0.98 + 34)))])
        if k == "gm":  # 이끼 낀 회녹색 돌 (이끼 골렘)
            g_ = c.convert("L")
            c = Image.merge("RGB", [g_.point(lambda v: int(v * 0.62 + 18)), g_.point(lambda v: int(v * 0.78 + 26)), g_.point(lambda v: int(v * 0.56 + 14))])
        if k == "n":  # 회색(살짝 푸른) 돌
            g_ = c.convert("L")
            c = Image.merge("RGB", [g_.point(lambda v: int(v * 0.92 + 8)), g_.point(lambda v: int(v * 0.96 + 10)), g_.point(lambda v: min(255, int(v * 1.02 + 16)))])
        # 그림자
        sh_ = Image.new("L", (D + 16, D + 16), 0)
        ImageDraw.Draw(sh_).ellipse((8, 12, D + 8, D + 14), fill=110)
        sh_ = sh_.filter(ImageFilter.GaussianBlur(4))
        im.paste((20, 40, 20), (cx - PAD_R - 8, cy - PAD_R - 8), sh_)
        im.paste(c, (cx - PAD_R, cy - PAD_R), mask)
        ImageDraw.Draw(im).ellipse((cx - PAD_R, cy - PAD_R, cx + PAD_R - 1, cy + PAD_R - 1), outline=(58, 44, 36), width=2)
        if k in GPADS and not NORTH_FORK:
            gpad_deco(im, k, cx, cy)
    # 차원의 유적 입구 원판 (build-dim-ruins.py가 만든 대리석 + 나침반)
    cx, cy = DR_PAD
    D = PAD_R * 2
    sh_ = Image.new("L", (D + 16, D + 16), 0)
    ImageDraw.Draw(sh_).ellipse((8, 12, D + 8, D + 14), fill=110)
    sh_ = sh_.filter(ImageFilter.GaussianBlur(4))
    im.paste((20, 40, 20), (cx - PAD_R - 8, cy - PAD_R - 8), sh_)
    dp = Image.open(A("img", "dimr_pad.png")).convert("RGBA").resize((D, D), Image.NEAREST)
    im.paste(dp, (cx - PAD_R, cy - PAD_R), dp)
    # 파티 던전 입구 원판
    cx, cy = DG_PAD
    im.paste((20, 40, 20), (cx - PAD_R - 8, cy - PAD_R - 8), sh_)
    sx, sy2 = SRC_CIRCLE
    g_ = sheet.crop((sx - SRC_R, sy2 - SRC_R, sx + SRC_R, sy2 + SRC_R)).resize((D, D), Image.NEAREST).convert("L")
    c = Image.merge("RGB", [g_.point(lambda v: int(v * 0.4 + 14)), g_.point(lambda v: int(v * 0.42 + 18)), g_.point(lambda v: int(v * 0.66 + 38))])
    im.paste(c, (cx - PAD_R, cy - PAD_R), mask)
    star = Image.open(A("img", "dfh_wh_bg.webp")).convert("RGB").crop((432, 370, 696, 634)).resize((96, 96), Image.LANCZOS)
    m2 = Image.new("L", (96, 96), 0)
    ImageDraw.Draw(m2).ellipse((2, 2, 93, 93), fill=255)
    im.paste(star, (cx - 48, cy - 48), m2)
    ImageDraw.Draw(im).ellipse((cx - PAD_R, cy - PAD_R, cx + PAD_R - 1, cy + PAD_R - 1), outline=(36, 28, 48), width=2)
    # 원판 옆 촛대 (dungeon.js가 trees로 세움)
    Image.open(A("img", "df_o_li26.png")).convert("RGBA").resize((34, 62), Image.LANCZOS).save(A("img", "dg_candle.png"))
    im.save(A("img", "hubbg.webp"), quality=92, method=6)

    # 포탈 색 바꾸기 (원래 파랑): 초록·빨강
    p = Image.open(A("img", "portal.png")).convert("RGBA")
    for name, dh in (("portal_g", -0.28), ("portal_r", 0.42), ("portal_p", 0.15)):
        q = p.copy()
        px = q.load()
        for yy in range(q.size[1]):
            for xx in range(q.size[0]):
                r, g, b, a = px[xx, yy]
                if not a:
                    continue
                h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
                r2, g2, b2 = colorsys.hsv_to_rgb((h + dh) % 1, s, v)
                px[xx, yy] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
        q.save(A("img", name + ".png"))
    # 여행 안내인 간판·LORE·ENTER (초록 슬라임 그림 → 파랑·빨강)
    for z, dh in (("slb", 0.36), ("slr", -0.25)):
        for part in ("s", "l", "e"):
            q = Image.open(A("img", "ui_t_%s_sl.webp" % part)).convert("RGBA")
            px = q.load()
            for yy in range(q.size[1]):
                for xx in range(q.size[0]):
                    r, g, b, a = px[xx, yy]
                    if not a:
                        continue
                    h, s_, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
                    if s_ < 0.25 or not (0.12 < h < 0.45):  # 초록 계열만
                        continue
                    r2, g2, b2 = colorsys.hsv_to_rgb((h + dh) % 1, s_, v)
                    px[xx, yy] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
            q.save(A("img", "ui_t_%s_%s.webp" % (part, z)), lossless=True)
    # 고블린 간판 (붉은 천 → 칼 고블린 보라 · 오크 짙은 초록)
    for z, dh in (("gk", 0.78), ("go", 0.27)):
        for part in ("s", "l", "e"):
            q = Image.open(A("img", "ui_t_%s_gob.webp" % part)).convert("RGBA")
            px = q.load()
            for yy in range(q.size[1]):
                for xx in range(q.size[0]):
                    r, g, b, a = px[xx, yy]
                    if not a:
                        continue
                    h, s_, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
                    if s_ < 0.55 or not (h < 0.05 or h > 0.93):  # 붉은 천만 (나무 틀은 그대로)
                        continue
                    r2, g2, b2 = colorsys.hsv_to_rgb((h + dh) % 1, s_ * (0.8 if z == "go" else 1), v * (0.72 if z == "go" else 1))
                    px[xx, yy] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
            q.save(A("img", "ui_t_%s_%s.webp" % (part, z)), lossless=True)
    # 스켈레톤 간판 (푸른 불꽃 → 궁수 던전 보라 · 거대 스켈레톤 던전 붉은 불꽃)
    for z, th in (("ska", 0.78), ("skg", 0.02)):
        for part in ("s", "l", "e"):
            q = Image.open(A("img", "ui_t_%s_skel.webp" % part)).convert("RGBA")
            px = q.load()
            for yy in range(q.size[1]):
                for xx in range(q.size[0]):
                    r, g, b, a = px[xx, yy]
                    if not a:
                        continue
                    h, s_, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
                    if s_ < 0.3 or not (0.45 < h < 0.75):  # 푸른 불꽃·글자 테두리만
                        continue
                    r2, g2, b2 = colorsys.hsv_to_rgb(th, s_, v)
                    px[xx, yy] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
            q.save(A("img", "ui_t_%s_%s.webp" % (part, z)), lossless=True)
    # 골렘 간판 (붉은 눈·청록 수정 → 흑요석 보라 · 푸른 균열 파랑)
    for z, th in (("gola", 0.78), ("goln", 0.62)):
        for part in ("s", "l", "e"):
            q = Image.open(A("img", "ui_t_%s_gol.webp" % part)).convert("RGBA")
            px = q.load()
            for yy in range(q.size[1]):
                for xx in range(q.size[0]):
                    r, g, b, a = px[xx, yy]
                    if not a:
                        continue
                    h, s_, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
                    if s_ < 0.35 or not (h < 0.12 or h > 0.93 or 0.42 < h < 0.56):  # 눈(빨강·주황)과 수정(청록)만
                        continue
                    r2, g2, b2 = colorsys.hsv_to_rgb(th, s_, v)
                    px[xx, yy] = (round(r2 * 255), round(g2 * 255), round(b2 * 255), a)
            q.save(A("img", "ui_t_%s_%s.webp" % (part, z)), lossless=True)
    print("ok")


main()
