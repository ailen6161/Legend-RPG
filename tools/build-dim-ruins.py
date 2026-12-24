"""차원의 유적 바닥 그림: 지하 유적 (유저 2026.12.19 "차원 이동 유적은 떠 있는 게 아님. 그냥 말 그대로 유적, 지상인데 지하에 있는 느낌")
원본 = 유저 시트 assets-src/tiles-ruins-golem-src.webp (고대 유적 바닥 · 룬 원판 · 지하 지물: 기둥·아치·석순·수정·화로·바위)
- 동그란 지하 홀(반지름 HR) + 굽은 벽돌 테두리 + 바깥은 어두운 바위 + 석순
- 가운데 룬 원판(들어오고 나가는 곳) · 둘레 8곳(12시부터 시계 방향 45도마다) 금 간 원판 + 무너진 아치 = 차원문
  0 용암(화로 둘) · 1 천공의 섬(수정 둘) · 2~7 봉인(돌무더기)
- 어둡게 + 화로·수정·룬 둘레만 빛
출력: img/dimr_bg.webp, img/dimr_pad.png(광장 입구 원판), DR_SOLID(js/dim-ruins.js에 옮겨 적기)"""
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, *p)

DR_W, DR_H = 1500, 1500
CX, CY = 750, 770  # 홀 가운데
HR = 650  # 홀 반지름 (테두리 안쪽)
GR = 505  # 차원문 원판까지 거리
G = Image.open(A("assets-src", "tiles-ruins-golem-src.webp")).convert("RGB")


def cutg(box, thr=34):
    """검은 바탕 시트에서 상자 안 그림만 (가장자리에서 이어진 검은 바탕을 투명으로)"""
    c = np.array(G.crop(box)).astype(int)
    dark = c.max(-1) < thr
    lab, n = ndimage.label(dark)
    edge = set(lab[0]) | set(lab[-1]) | set(lab[:, 0]) | set(lab[:, -1])
    edge.discard(0)
    fg = ~np.isin(lab, list(edge))
    lab2, n2 = ndimage.label(fg)
    if n2:
        sz = ndimage.sum(fg, lab2, range(1, n2 + 1))
        keep = np.zeros(n2 + 1, bool)
        keep[1:] = sz >= sz.max() * 0.08
        fg = keep[lab2]
    im = Image.fromarray(np.dstack([c, np.where(fg, 255, 0)]).astype(np.uint8), "RGBA")
    bb = im.getbbox()
    return im.crop(bb) if bb else im


# prettier-ignore
O = {k: cutg(b) for k, b in {
    "pillar1": (760, 62, 840, 197), "pillar2": (870, 62, 945, 197), "pillar_b": (960, 78, 1025, 197), "stump": (1046, 122, 1112, 197),
    "mush": (1312, 133, 1384, 197), "arch": (740, 210, 854, 342),
    "stal1": (863, 210, 947, 342), "stal2": (948, 210, 1032, 342), "stal3": (1033, 210, 1122, 342),
    "rock1": (1133, 213, 1207, 262), "rockm1": (1218, 208, 1292, 262), "rockt": (1313, 208, 1382, 262), "rockm2": (1133, 273, 1207, 337),
    "rockm3": (1216, 270, 1297, 342), "grass": (1308, 270, 1382, 342), "cry2": (740, 348, 857, 417), "crybig": (863, 343, 947, 427),
    "garm": (954, 350, 1028, 424), "ghead": (1040, 350, 1120, 428), "boulder": (1128, 343, 1210, 432), "braz": (740, 428, 857, 512),
    "mossbig": (863, 438, 947, 512), "rflat": (948, 443, 1032, 512), "rflat2": (1033, 443, 1124, 512), "fl1": (1126, 453, 1210, 507),
    "fl2": (1213, 453, 1302, 507), "circ_c": (240, 118, 442, 334), "circ_r": (458, 118, 662, 334),
}.items()}
_b = O["braz"].crop((0, 0, O["braz"].width // 2, O["braz"].height))  # 화로 두 개짜리 칸 → 하나
O["braz1"] = _b.crop(_b.getbbox())


def disc_only(im):
    """룬 원판: 아래 받침을 빼고 원만"""
    w = im.width
    d = Image.new("L", im.size, 0)
    ImageDraw.Draw(d).ellipse((1, 1, w - 2, w - 2), fill=255)
    out = im.copy()
    out.putalpha(Image.fromarray(np.minimum(np.array(im)[..., 3], np.array(d))))
    return out.crop((0, 0, w, w))


O["circ_c"] = disc_only(O["circ_c"])
O["circ_r"] = disc_only(O["circ_r"])

T_ROCK = G.crop((28, 462, 115, 547)).convert("RGBA")  # 어두운 바위 (홀 바깥)
SLAB = G.crop((62, 124, 213, 310)).convert("RGBA")  # 금 간 돌 판 바닥
T_BRICK = G.crop((28, 555, 115, 640)).convert("RGBA")
T_RUNE = G.crop((213, 555, 300, 640)).convert("RGBA")
T_MOSS = G.crop((308, 462, 395, 547)).convert("RGBA")
T_MOSSR = G.crop((498, 462, 585, 547)).convert("RGBA")
STRIP = G.crop((102, 64, 208, 110)).convert("RGBA")  # 가로 벽돌 테두리


def sc(im, f):
    return im.resize((max(1, round(im.width * f)), max(1, round(im.height * f))), Image.NEAREST)


def tile_fill(size, tile, flip=False):
    out = Image.new("RGBA", size)
    for j, y in enumerate(range(0, size[1], tile.height)):
        for i, x in enumerate(range(0, size[0], tile.width)):
            t = tile.transpose(Image.FLIP_LEFT_RIGHT) if flip and (i + j) % 2 else tile
            out.paste(t, (x, y))
    return out


def patch(im, tile, cx, cy, r, seed):
    """바닥 무늬 조각(이끼·룬 타일)을 울퉁불퉁하고 흐릿한 가장자리로 얹기"""
    rnd = random.Random(seed)
    s = int(r * 2)
    t = tile.rotate(rnd.choice((0, 90, 180, 270))).resize((s, s), Image.NEAREST)
    m = Image.new("L", (s, s), 0)
    pts = []
    for i in range(18):
        a = i / 18 * 6.283
        q = r * rnd.uniform(0.7, 1.0)
        pts.append((r + q * math.cos(a), r + q * math.sin(a)))
    ImageDraw.Draw(m).polygon(pts, fill=255)
    t.putalpha(m.filter(ImageFilter.GaussianBlur(2)))
    im.alpha_composite(t, (int(cx - r), int(cy - r)))


def gate_pos(k):
    a = math.radians(-90 + 45 * k)
    return CX + GR * math.cos(a), CY + GR * math.sin(a)


def main():
    W, H = DR_W, DR_H
    yy, xx = np.indices((H, W))
    rr = np.hypot(xx - CX, yy - CY)
    # 1) 바깥 바위 + 홀 바닥
    im = tile_fill((W, H), T_ROCK, flip=True)
    rk = np.array(im).astype(np.float32)
    rk[..., :3] *= 0.62
    im = Image.fromarray(rk.astype(np.uint8))
    fa = np.array(tile_fill((W, H), SLAB, flip=True))
    fa[..., 3] = np.where(rr <= HR, 255, 0)
    im.alpha_composite(Image.fromarray(fa))
    rnd = random.Random(11)
    for i in range(26):  # 바닥 무늬: 이끼 · 룬 · 벽돌 조각
        a = rnd.uniform(0, 6.283)
        d = rnd.uniform(160, HR - 70)
        patch(im, rnd.choice([T_MOSS, T_MOSS, T_MOSSR, T_BRICK, T_RUNE]), CX + d * math.cos(a), CY + d * math.sin(a), rnd.uniform(26, 44), i)
    # 2) 굽은 벽돌 테두리 (가로 벽돌 띠를 원 둘레로 휘어 붙임) + 바깥 그림자
    st = np.array(STRIP)
    sh_, sw_ = st.shape[:2]
    band = (rr >= HR - 6) & (rr < HR - 6 + sh_)
    ang = np.arctan2(yy - CY, xx - CX)
    u = ((ang + math.pi) * HR).astype(int) % sw_
    v = np.clip((rr - (HR - 6)).astype(int), 0, sh_ - 1)
    ring = np.zeros((H, W, 4), np.uint8)
    ring[band] = st[v[band], u[band]]
    ring[band, 3] = 255
    im.alpha_composite(Image.fromarray(ring))
    shd = np.clip((rr - (HR - 6 + sh_)) / 40, 0, 1)
    sa = np.zeros((H, W, 4), np.uint8)
    sa[..., 3] = (np.where(rr > HR - 6 + sh_, 1 - shd * 0.6, 0) * 150).astype(np.uint8)
    im.alpha_composite(Image.fromarray(sa))

    solids = []
    lights = []  # (x, y, 반지름, 색, 세기)

    def put(k, x, y, f=1.0, solid=None, flip=False):
        p = sc(O[k], f) if f != 1 else O[k]
        if flip:
            p = p.transpose(Image.FLIP_LEFT_RIGHT)
        im.alpha_composite(p, (int(x - p.width / 2), int(y - p.height)))
        if solid:
            w, h = solid
            solids.append([int(x - w / 2), int(y - h), w, h])

    # 3) 홀 바깥 석순·바위 (테두리에 기대어 + 바깥에 흩어서, 위쪽부터)
    deco = []
    for i in range(54):
        a = i / 54 * 6.283 + rnd.uniform(-0.04, 0.04)
        d = HR + rnd.uniform(52, 120)
        deco.append((CY + d * math.sin(a), CX + d * math.cos(a), rnd.choice(["stal1", "stal2", "stal3", "boulder", "rockm3", "stal1"]), rnd.uniform(0.7, 1.0), rnd.random() < 0.5))
    for i in range(80):
        x, y = rnd.uniform(0, W), rnd.uniform(0, H)
        if math.hypot(x - CX, y - CY) > HR + 160:
            deco.append((y, x, rnd.choice(["stal1", "stal2", "stal3", "boulder", "rock1", "rockm2"]), rnd.uniform(0.6, 1.0), rnd.random() < 0.5))
    for (y, x, k, f, fp) in sorted(deco):
        put(k, x, y, f, flip=fp)

    # 4) 가운데 룬 원판 (들어오고 나가는 곳)
    cr = sc(O["circ_r"], 1.45)
    im.alpha_composite(cr, (CX - cr.width // 2, CY - cr.height // 2))
    lights.append((CX, CY, 190, (90, 230, 220), 0.55))
    # 5) 차원문 8곳: 금 간 원판 + 무너진 아치(원판 뒤쪽). 아래에 있는 것부터 나중에 그려 앞에 보이게
    items = []
    for k in range(8):
        x, y = gate_pos(k)
        cc = sc(O["circ_c"], 0.66)
        im.alpha_composite(cc, (int(x - cc.width / 2), int(y - cc.height / 2)))
        th = ["lava", "mtn", "sea", "sky", "wood", "star", "seal", "seal"][k]
        a = np.array(O["arch"]).astype(np.float32)
        if th == "seal":
            a[..., :3] *= 0.7
        elif th == "sea":  # 바다 (2026.12.19): 물빛으로
            a[..., 0] *= 0.72
            a[..., 1] *= 0.95
            a[..., 2] = np.minimum(255, a[..., 2] * 1.18)
        elif th == "wood":  # 거꾸로 된 숲 (2026.12.24): 이끼 낀 초록
            a[..., 0] *= 0.86
            a[..., 1] = np.minimum(255, a[..., 1] * 1.12)
            a[..., 2] *= 0.78
        elif th == "star":  # 별빛 도서관: 남빛 돌
            a[..., 0] *= 0.82
            a[..., 1] *= 0.88
            a[..., 2] = np.minimum(255, a[..., 2] * 1.25)
        elif th == "lava":
            g_ = a[..., 1] > a[..., 0] + 8  # 이끼 → 그을음
            a[g_, 0], a[g_, 1], a[g_, 2] = a[g_, 1] * 0.75, a[g_, 1] * 0.5, a[g_, 2] * 0.5
        arch = sc(Image.fromarray(a.astype(np.uint8)), 1.05)
        ab = y - 34
        items.append((ab, "img", arch, x, ab))
        solids.append([int(x - arch.width / 2), int(ab - 16), 26, 16])
        solids.append([int(x + arch.width / 2 - 26), int(ab - 16), 26, 16])
        if th == "lava":
            for sd in (-1, 1):
                items.append((y + 30, "put", "braz1", x + sd * 82, y + 30, 0.85, (22, 14)))
                lights.append((x + sd * 82, y - 10, 90, (255, 140, 50), 0.7))
            lights.append((x, y, 120, (255, 90, 40), 0.45))
        elif th == "sky":
            items.append((y + 36, "put", "crybig", x - 84, y + 36, 0.7, (24, 14)))
            items.append((y + 38, "put", "cry2", x + 86, y + 38, 0.62, (30, 14)))
            lights += [(x - 84, y + 10, 85, (110, 220, 255), 0.65), (x + 86, y + 14, 85, (110, 220, 255), 0.6), (x, y, 120, (150, 210, 255), 0.35)]
        elif th == "mtn":  # 산 (2026.12.19): 바위 둘 + 흐린 초록빛
            items.append((y + 36, "put", "boulder", x - 84, y + 36, 0.62, (24, 14)))
            items.append((y + 38, "put", "rockm1", x + 86, y + 38, 0.62, (30, 14)))
            lights += [(x, y, 110, (170, 220, 150), 0.35)]
        elif th == "wood":
            items.append((y + 36, "put", "mush", x - 84, y + 36, 1.0, (24, 14)))
            items.append((y + 38, "put", "mossbig", x + 88, y + 38, 0.6, (30, 14)))
            lights += [(x - 84, y + 16, 80, (255, 130, 100), 0.5), (x, y, 115, (150, 220, 110), 0.4)]
        elif th == "star":
            items.append((y + 36, "put", "stump", x - 86, y + 36, 0.55, (24, 14)))
            items.append((y + 38, "put", "cry2", x + 86, y + 38, 0.55, (30, 14)))
            lights += [(x - 84, y + 10, 80, (255, 220, 140), 0.55), (x + 86, y + 14, 80, (160, 170, 255), 0.55), (x, y, 120, (150, 150, 255), 0.45)]
        elif th == "sea":
            items.append((y + 38, "put", "cry2", x + 86, y + 38, 0.55, (30, 14)))
            lights += [(x - 84, y + 10, 85, (80, 200, 255), 0.55), (x + 86, y + 14, 85, (80, 200, 255), 0.55), (x, y, 120, (90, 180, 255), 0.45)]
        else:
            r2 = random.Random(k)
            items.append((y + 40, "put", r2.choice(["rflat", "rflat2", "rockm1"]), x + r2.choice((-1, 1)) * 80, y + 40, 0.7, None))
            lights.append((x, y, 80, (120, 150, 170), 0.18))
    # 6) 기둥 8개 (차원문 사이) · 화로 4개 (가운데 둘레) · 흩어진 장식
    for k in range(8):
        a = math.radians(-90 + 22.5 + 45 * k)
        x, y = CX + 330 * math.cos(a), CY + 330 * math.sin(a)
        items.append((y, "put", ["pillar1", "pillar2", "pillar_b", "pillar1", "stump", "pillar2", "pillar1", "pillar_b"][k], x, y, 0.78, (40, 18)))
    for k in range(4):
        a = math.radians(-90 + 22.5 + 90 * k + 45)
        x, y = CX + 205 * math.cos(a), CY + 205 * math.sin(a)
        items.append((y, "put", "braz1", x, y, 0.8, (22, 14)))
        lights.append((x, y - 40, 110, (255, 150, 60), 0.75))
    for (k, d, adeg, f) in [("ghead", 430, -60, 0.7), ("garm", 440, 160, 0.7), ("mush", 600, -20, 0.8), ("mush", 590, 205, 0.8), ("grass", 560, 110, 0.7),
                            ("grass", 575, -150, 0.7), ("fl1", 450, 70, 0.8), ("fl2", 420, -115, 0.8), ("rockt", 260, 120, 0.8), ("rock1", 270, -165, 0.8),
                            ("mossbig", 600, 60, 0.75), ("rockm1", 610, -100, 0.7), ("crybig", 610, 160, 0.55), ("cry2", 600, 20, 0.5)]:
        a = math.radians(adeg)
        x, y = CX + d * math.cos(a), CY + d * math.sin(a)
        so = (int(O[k].width * f * 0.5), 12) if k in ("ghead", "garm", "mossbig", "rockm1") else None
        items.append((y, "put", k, x, y, f, so))
        if k in ("crybig", "cry2"):
            lights.append((x, y - 14, 70, (110, 220, 255), 0.55))
    for it in sorted(items, key=lambda t: t[0]):
        if it[1] == "img":
            _, _, p, x, ab = it
            im.alpha_composite(p, (int(x - p.width / 2), int(ab - p.height)))
        else:
            put(*it[2:])

    # 7) 어둡게 + 빛
    arr = np.array(im).astype(np.float32)
    dark = 0.6 + 0.22 * np.clip(1 - rr / HR, 0, 1) - 0.18 * (rr > HR + 30)
    lit = np.zeros((H, W, 3), np.float32)
    for (x, y, r, c, s) in lights:
        f = np.clip(1 - np.hypot(xx - x, yy - y) / r, 0, 1) ** 1.6 * s
        dark = np.maximum(dark, 0.6 + f * 0.5)
        lit += f[..., None] * np.array(c, np.float32)[None, None, :] * 0.35
    arr[..., :3] = np.clip(arr[..., :3] * dark[..., None] + lit, 0, 255)
    Image.fromarray(arr.astype(np.uint8)).convert("RGB").save(A("img", "dimr_bg.webp"), quality=90, method=6)
    print("DR_SOLID", solids)

    # 8) 광장 입구 원판 (금 간 룬 원판)
    O["circ_c"].resize((128, 128), Image.NEAREST).save(A("img", "dimr_pad.png"))
    print("ok")


main()
