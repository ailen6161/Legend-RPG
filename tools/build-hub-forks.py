"""마을 광장 갈림길 그림. 동쪽 길(슬라임)·남쪽 길(고블린)·서쪽 길(스켈레톤)을 세 갈래로: 원본 assets-src/hubbg-orig.webp → img/hubbg.webp
- 길 중간(x 1586~1694)에서 위·아래로 갈라지는 세로 흙길 (가로 흙길을 90도 돌려 이어 붙임)
- 북쪽 끝 회색 돌 원판(파랑 슬라임 포탈), 남쪽 끝 붉은 벽돌 원판(빨강 슬라임 포탈) — assets-src/slime-terrain-src.webp의 원형 바닥
- 동쪽 끝(원래 포탈)은 초록 슬라임 초원
- 서쪽 길 끝(x 146~254)에서 위(보랏빛 돌 = 스켈레톤 궁수)·아래(잿빛 돌 = 거대 스켈레톤)로 세로 흙길, 서쪽 끝(원래 포탈)은 스켈레톤
- 남쪽 길(x 850~950) 끝 쪽에서 왼쪽·오른쪽으로 가로 흙길 → 왼쪽 어두운 돌 원판(칼 고블린), 오른쪽 붉은 원판(오크), 앞(원래 포탈)은 고블린
그림 좌표 = 월드 좌표 - (0, 940). 포탈 그림 portal_g / portal_r(초록·빨강)도 여기서 만든다."""
from PIL import Image, ImageChops, ImageDraw, ImageFilter
import os, colorsys, json, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hub_ground

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, *p)
OY = 940
COL = (1586, 1694)  # 세로 길 x 범위
PATH_Y = (1106, 1214)  # 가로 길(테두리 포함) 그림 y 범위
PADS = {"n": (1734, 1968 - OY), "s": (1640, 2286 - OY)}  # 원판 가운데 (그림 좌표). 파랑(n)은 세로 길 오른쪽 풀밭(유저 2026.12.19 "슬라임 포탈을 뚫고 지나가야 차원의 문이 나오는 게 이상함")
PAD_R = 64
SOUTH_Y = 2820 - OY  # 남쪽 가로 갈림길 가운데 (그림 y)
SCOL = (850, 950)  # 남쪽 세로 길 x 범위
SPADS = {"w": (740, SOUTH_Y), "e": (1060, SOUTH_Y)}
WCOL = (146, 254)  # 서쪽 갈림길 세로 길 x 범위 (스켈레톤: 동쪽 갈림길을 좌우로 옮긴 모양)
WPADS = {"wn": (200, 1912 - OY), "ws": (200, 2286 - OY)}
NORTH_FORK = False  # 2026.12.18 유저: 골렘 포탈을 꼬불꼬불한 길 굽은 곳마다 → 좌우 갈래·원판 없앰 (True면 예전 십자 모양)
# 2026.12.18 "용암 지대는 끝이니 길에 두고, 골렘 포탈 바닥 디자인": 골렘 포탈 3개 자리에 원판 (이끼 gm · 흑요석 nw · 푸른 균열 ne)
GPADS = {"gm": (1136, 1400 - OY), "nw": (664, 1260 - OY), "ne": (664, 1120 - OY)}
NORTH_Y = 1120 - OY  # 북쪽 가로 갈림길 가운데 = 원래 길 맨 위 가로 토막 (골렘 유적: 왼쪽 흑요석 · 오른쪽 푸른 균열)
NPADS = {"nw": (600, NORTH_Y), "ne": (1200, NORTH_Y)}
# 2026.12.19 유저 "사냥터 포탈로 가는 길을 늘리고 늘려진 길에 새로운 길": 동쪽 갈림길 세로 길을 파랑 슬라임 원판 위로 더 늘리고, 그 끝에서 서쪽으로 차원의 유적 입구(원판 img/dimr_pad.png)
DR_PAD = (1380, 1580 - OY)
DR_TOP = 586  # 늘린 세로 길 맨 위 = 유적 가는 가로 길 위 테두리 (그림 y)
# 2026.12.24 유저 "파티 던전 차원의 유적 가는 길에 놔주고": 유적 가는 세로 길 왼쪽 풀밭에 던전 입구 원판 (짙은 남빛 돌 + 별빛 도서관의 별자리판)
DG_PAD = (1520, 1745 - OY)
# 원래 길 말고 더 걸을 수 있는 곳 (js/core.js ZONES h.walk, 월드 좌표) — 나무가 걸치지 않게
WALK = [(1040, 1360, 1140, 1440), (660, 1220, 760, 1300), (660, 1080, 760, 1160), (1660, 1928, 1740, 2008), (1520, 1697, 1620, 1809)]
SRC_CIRCLE = (560, 208)  # 붉은 벽돌 원판 (원본 시트 좌표). 북쪽은 색을 빼서 회색 돌로
SRC_R = 90


MASK = None  # 길·물·광장(풀이 아닌 곳) 그림. 풀밭과 나무는 hub_ground.py가 새로 깐다 (2026.12.24)


class Road:
    """붙인 자리를 '길'로 적어 두는 그림"""

    def __init__(self, im):
        self.im = im

    def paste(self, c, at):
        self.im.paste(c, at)
        MASK.paste(255, (at[0], at[1], at[0] + c.size[0], at[1] + c.size[1]))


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
    global MASK
    im = Image.open(A("assets-src", "hubbg-orig.webp")).convert("RGB")
    orig = im.copy()
    MASK = Image.open(A("assets-src", "hub-parts", "struct.png")).convert("L")
    im = Road(im)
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
    im.paste(col.crop((0, 0, sw, PATH_Y[0] - DR_TOP)), (COL[0], DR_TOP))  # 유적 가는 세로 길은 끊기지 않게 한 번에
    hseg0 = orig.crop((1560, PATH_Y[0], 1660, PATH_Y[1]))
    w_ = COL[1] - DR_PAD[0]
    hr = Image.new("RGB", (w_ + 100, 108))
    for xx in range(0, w_ + 100, 100):
        hr.paste(hseg0, (xx, 0))
    im.paste(hr.crop((0, 0, w_, 108)), (DR_PAD[0], DR_TOP))
    im.paste(col.crop((sw - 12, 4, sw, 108)), (COL[1] - 12, DR_TOP + 4))  # 꺾인 곳 오른쪽 테두리
    im.paste(col.crop((12, 120, sw - 12, 140)), (COL[0] + 12, DR_TOP + 88))  # 가로 길 아래 테두리가 세로 길을 가로지르지 않게
    # 3-2) 남쪽 갈림길 (고블린): 가로 흙길이 세로 길(x 850~950)을 가로지름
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
    PADS.update(SPADS)
    PADS.update(WPADS)
    if NORTH_FORK:
        PADS.update(NPADS)
    else:
        PADS.update(GPADS)
    for x0, y0 in hub_ground.POSTS:  # 말뚝은 나중에 다시 세움: 풀밭 위면 지우고, 길 위면 길로 메움
        MASK.paste(0, (x0 - 15, y0 - 4, x0 + 16, y0 + 84))
    for x0, y0, dx in ((88, PATH_Y[0], 60), (1708, PATH_Y[0], -160), (830, 130, -60)):
        w, h = 32, 108 if y0 == PATH_Y[0] else 40
        im.paste(orig.crop((x0 - 16 + dx, y0, x0 + 16 + dx, y0 + h)), (x0 - 16, y0))
    # 3-9) 새 풀밭 위에 길·물·광장을 얹음
    roads = im.im
    # 물가 테두리를 고르게 (나무에 가렸던 곳까지 한 줄로)
    a = np.asarray(roads).copy()
    yy, xx = np.mgrid[: a.shape[0], : a.shape[1]]
    r = np.hypot(xx - 900, yy - 1160)
    ring = (r > 569.5) & (r <= 574) & ~(a[..., 0].astype(int) > a[..., 1])
    a[ring] = (24, 66, 50)
    roads = Image.fromarray(a)
    im = Image.fromarray(hub_ground.ground(*orig.size).round().clip(0, 255).astype(np.uint8))
    im.paste(roads, (0, 0), MASK)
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
    # 5) 나무·덤불: 걸어 다니는 곳·길·원판에 걸치지 않게 통째로 심기
    ko = Image.new("L", orig.size, 0)
    d = ImageDraw.Draw(ko)
    old = Image.open(A("assets-src", "hub-parts", "struct.png")).convert("L")
    new = ImageChops.subtract(MASK, old).filter(ImageFilter.MaxFilter(9))  # 새로 낸 길 (원래 길·물에 걸친 나무는 원래 그림대로 둠)
    ko.paste(new, (0, 0))
    for x0, y0 in hub_ground.POSTS:
        d.rectangle((x0 - 14, y0 - 4, x0 + 14, y0 + 78), fill=255)  # 말뚝을 가리지 않게
    for cx, cy in list(PADS.values()) + [DR_PAD, DG_PAD]:
        d.ellipse((cx - PAD_R - 7, cy - PAD_R - 7, cx + PAD_R + 7, cy + PAD_R + 7), fill=255)
        d.rectangle((cx - 74, cy - PAD_R - 4, cx + 74, cy - PAD_R + 40), fill=255)  # 포탈 이름 자리
    for x0, y0, x1, y1 in WALK:
        d.rectangle((x0, y0 - OY, x1, y1 - OY), fill=255)
    yy, xx = np.mgrid[: orig.size[1], : orig.size[0]]
    water = (xx - 900) ** 2 + (yy - 1160) ** 2 <= 574**2
    hub_ground.posts(im, orig)
    im = hub_ground.plant(im, np.asarray(ko) > 0, water, np.asarray(MASK) > 0)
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
