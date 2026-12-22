#!/usr/bin/env python3
"""유저가 그린 UI 시트(2026.12.22 "UI디자인 해옴. 글씨는 빼고") 자르기 → img/u2_*.png · 로딩 화면 → tools/loading/*.webp

사용: python3 tools/cut-ui2.py
- 테두리(u2_talk · u2_panel · u2_btn · u2_in · u2_bar · u2_pg/pw/pd): 글씨 없는 모서리·변만 모아 작은 9조각 그림으로.
  css border-image로 쓴다(가운데는 한 가지 색). 크기는 원본의 절반.
- 시트 원본에는 유저 학번이 적혀 있어서 그 글씨를 지운 것만 assets-src에 둔다 (공개 저장소).
"""
from collections import deque
from pathlib import Path
from PIL import Image, ImageFilter

R = Path(__file__).resolve().parent.parent
S = Image.open(R / "assets-src/ui2-src.webp").convert("RGB")
L = Image.open(R / "assets-src/loading-src.webp").convert("RGB")


def flood(im, ok):
    """바깥에서 ok(색)인 곳을 따라가며 투명하게"""
    im = im.convert("RGBA")
    w, h = im.size
    p = im.load()
    q = deque([(x, y) for x in range(w) for y in (0, h - 1)] + [(x, y) for y in range(h) for x in (0, w - 1)])
    seen = set()
    while q:
        x, y = q.popleft()
        if (x, y) in seen or not (0 <= x < w and 0 <= y < h) or not ok(p[x, y]):
            continue
        seen.add((x, y))
        q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    for x, y in seen:
        p[x, y] = (0, 0, 0, 0)
    return im


def half(im, k=2):
    """투명한 곳 색이 번지지 않게 줄이기"""
    return im.convert("RGBa").resize((round(im.width / k), round(im.height / k)), Image.LANCZOS).convert("RGBA")


outl = lambda c: max(c[:3]) > 78  # 어두운 테두리에 닿을 때까지
grey = lambda c: max(c[:3]) - min(c[:3]) < 60 and max(c[:3]) > 120


def nine(name, box, c, xs, ys, fill, ok=outl, m=8):
    """box = 테두리 상자, c = 모서리 크기, xs/ys = 글씨 없는 변에서 떼어 올 자리(상자 기준)"""
    b = S.crop(box) if ok is None else flood(S.crop((box[0] - 6, box[1] - 6, box[2] + 6, box[3] + 6)), ok).crop(
        (6, 6, 6 + box[2] - box[0], 6 + box[3] - box[1])
    )
    b = b.convert("RGBA")
    w, h = b.size
    n = c * 2 + m
    o = Image.new("RGBA", (n, n), fill + (255,))
    for sx, dx in ((0, 0), (w - c, c + m)):
        for sy, dy in ((0, 0), (h - c, c + m)):
            o.paste(b.crop((sx, sy, sx + c, sy + c)), (dx, dy))
    for i in range(m):
        o.paste(b.crop((xs, 0, xs + 1, c)), (c + i, 0))
        o.paste(b.crop((xs, h - c, xs + 1, h)), (c + i, c + m))
        o.paste(b.crop((0, ys, c, ys + 1)), (0, c + i))
        o.paste(b.crop((w - c, ys, w, ys + 1)), (c + m, c + i))
    half(o).save(R / f"img/u2_{name}.png")


def one(name, box, ok, k=2, sq=None):
    im = flood(S.crop(box), ok) if ok else S.crop(box).convert("RGBA")
    im = im.crop(im.getbbox())
    if sq:
        k = max(im.size) / sq
        im = half(im, k)
        o = Image.new("RGBA", (sq, sq))
        o.paste(im, ((sq - im.width) // 2, (sq - im.height) // 2))
        im = o
    else:
        im = half(im, k)
    im.save(R / f"img/{name}.png")


nine("bar", (54, 57, 1483, 164), 40, 430, 52, (246, 212, 142), lambda c: max(c[:3]) - min(c[:3]) < 48 and max(c[:3]) > 78)
nine("talk", (60, 203, 897, 358), 44, 90, 75, (253, 240, 217))
nine("panel", (55, 406, 1053, 741), 58, 130, 150, (47, 31, 27))
nine("btn", (60, 799, 627, 941), 36, 60, 70, (47, 31, 27))
nine("in", (366, 614, 746, 704), 24, 50, 45, (47, 31, 27), None)
nine("pg", (513, 73, 720, 149), 16, 30, 35, (46, 140, 20), None)
nine("pw", (748, 73, 1105, 149), 16, 26, 35, (254, 249, 238), None)
nine("pd", (1131, 73, 1443, 149), 16, 26, 35, (247, 220, 164), None)
one("u2_x", (1240, 195, 1476, 401), outl)
one("u2_ok", (253, 448, 332, 521), None)
# 단추 양옆 작은 별 · 스피커: 어두운 바탕 빼기
dark = lambda c: max(c[:3]) < 82
one("u2_star", (88, 860, 118, 890), dark)
one("u2_snd", (1245, 495, 1398, 632), dark)
for p in (5, 10):
    one(f"ic_sm_scr{p}", (1232, 728, 1500, 980), grey, sq=96)

# ----- 로딩 화면: 종이(글씨·나침반 자리는 왼쪽 아래 종이를 뒤집어 덮음) + 글씨 + 점 + 나침반 -----
O = R / "tools/loading"
O.mkdir(exist_ok=True)
X0, Y0, X1, Y1 = 1222, 762, 1674, 908
W = L.width
bg = L.copy()
mask = Image.new("L", L.size, 0)
mask.paste(255, (X0 - 6, Y0 - 6, X1 + 1, Y1 - 4))
mask = mask.filter(ImageFilter.GaussianBlur(5))
bg.paste(L.transpose(Image.FLIP_LEFT_RIGHT), (0, 0), mask)
bg.save(O / "bg.webp", quality=88, method=6)


def ink(box):
    """갈색 글씨만: 어두울수록 진하게"""
    im = L.crop(box).convert("RGBA")
    p = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, _ = p[x, y]
            a = max(0, min(255, int((185 - (r + g + b) / 3) * 2.6)))
            p[x, y] = (74, 42, 20, a)
    return im


word = Image.new("RGBA", (X1 - X0, Y1 - Y0))
word.paste(ink((X0, Y0, 1489, 894)), (0, 0))
cp = flood(L.crop((1548, 764, 1670, 902)), lambda c: c[0] > 196 and c[1] > 160)
word.paste(cp, (1548 - X0, 764 - Y0), cp)
word.save(O / "word.webp", lossless=True)
d = ink((1489, 855, 1541, 885))
d.crop((1, 6, 16, 24)).save(O / "dot.webp", lossless=True)
