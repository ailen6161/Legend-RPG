"""마을 광장 동쪽 길(슬라임 쪽)을 세 갈래로: 원본 assets-src/hubbg-orig.webp → img/hubbg.webp
- 길 중간(x 1586~1694)에서 위·아래로 갈라지는 세로 흙길 (가로 흙길을 90도 돌려 이어 붙임)
- 북쪽 끝 회색 돌 원판(파랑 슬라임 포탈), 남쪽 끝 붉은 벽돌 원판(빨강 슬라임 포탈) — assets-src/slime-terrain-src.webp의 원형 바닥
- 동쪽 끝(원래 포탈)은 초록 슬라임 초원
그림 좌표 = 월드 좌표 - (0, 940). 포탈 그림 portal_g / portal_r(초록·빨강)도 여기서 만든다."""
from PIL import Image, ImageDraw, ImageFilter
import os, colorsys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, *p)
OY = 940
COL = (1586, 1694)  # 세로 길 x 범위
PATH_Y = (1106, 1214)  # 가로 길(테두리 포함) 그림 y 범위
PADS = {"n": (1640, 1912 - OY), "s": (1640, 2286 - OY)}  # 원판 가운데 (그림 좌표)
PAD_R = 64
SRC_CIRCLE = (560, 208)  # 붉은 벽돌 원판 (원본 시트 좌표). 북쪽은 색을 빼서 회색 돌로
SRC_R = 90


GRASS = (1728, 992)  # 깨끗한 풀 64x64 (바탕 격자에 맞춰 64 배수 간격으로 깐다)


def grass_fill(im, box):
    """나무·덤불을 풀로 덮기: 깨끗한 풀 한 칸을 바탕 격자에 맞춰 깔기"""
    x0, y0, x1, y1 = box
    tile = im.crop((GRASS[0], GRASS[1], GRASS[0] + 64, GRASS[1] + 64))
    layer = im.copy()
    gx = GRASS[0] - ((GRASS[0] - x0) // 64 + 1) * 64
    gy = GRASS[1] - ((GRASS[1] - y0) // 64 + 1) * 64
    for yy in range(gy, y1, 64):
        for xx in range(gx, x1, 64):
            layer.paste(tile, (xx, yy))
    im.paste(layer.crop(box), (x0, y0))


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
    im.paste(col.crop((0, 0, sw, PATH_Y[0] - ny)), (COL[0], ny))
    im.paste(col.crop((0, 0, sw, sy - PATH_Y[1])), (COL[0], PATH_Y[1]))
    # 3) 갈림길: 가로 길 안쪽을 다시 덮어 이음새 없애기
    im.paste(orig.crop((COL[0], PATH_Y[0] + 6, COL[1], PATH_Y[1] - 6)), (COL[0], PATH_Y[0] + 6))
    # 세로 길이 가로 길 테두리와 만나는 곳: 가로 테두리를 지워 길이 열려 보이게
    inner = orig.crop((COL[0] + 8, PATH_Y[0] + 20, COL[1] - 8, PATH_Y[0] + 26))
    im.paste(inner, (COL[0] + 8, PATH_Y[0]))
    im.paste(inner, (COL[0] + 8, PATH_Y[1] - 6))
    # 4) 원판
    sheet = Image.open(A("assets-src", "slime-terrain-src.webp")).convert("RGB")
    D = PAD_R * 2
    mask = Image.new("L", (D, D), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, D - 1, D - 1), fill=255)
    for k, (cx, cy) in PADS.items():
        sx, sy2 = SRC_CIRCLE
        c = sheet.crop((sx - SRC_R, sy2 - SRC_R, sx + SRC_R, sy2 + SRC_R)).resize((D, D), Image.NEAREST)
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
    im.save(A("img", "hubbg.webp"), quality=92, method=6)

    # 포탈 색 바꾸기 (원래 파랑): 초록·빨강
    p = Image.open(A("img", "portal.png")).convert("RGBA")
    for name, dh in (("portal_g", -0.28), ("portal_r", 0.42)):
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
    print("ok")


main()
