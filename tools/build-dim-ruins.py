"""차원의 유적 바닥 그림 만들기 (유저 2026.12.19 "유적 안은 동그랗게, 시계 방향으로 차원 8개, 용암 12시 · 새 차원 1시~2시 사이,
섬 여러 개가 둥둥 떠 있고 왔다 갔다 하는 식", 참고 그림 assets-src/sky-concept-src.webp, 시트 2의 큰 유적 그림은 쓰지 않음)
재료: assets-src/sky-tiles-a-src.webp(시트 2: 타일) · sky-tiles-b-src.webp(시트 5: 투명 바탕 장식)
결과: img/dimr_bg.webp (DR_W × DR_H), 광장 북동쪽 입구 원판 img/dimr_pad.png
가운데 섬(반지름 CR) + 둘레 8개 섬(가운데에서 RR, 반지름 IR) + 가운데 섬 ↔ 각 섬 나무 다리. 좌표는 js/dim-ruins.js의 DR_* 와 같게."""
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, *p)

DR_W, DR_H = 1700, 1700
CX, CY = 850, 820  # 가운데 섬
CR = 270  # 가운데 섬 반지름 (풀 테두리 포함)
RR = 590  # 둘레 섬까지 거리
IR = 122  # 둘레 섬 반지름
BW = 22  # 다리 반폭
random.seed(7)

SA = Image.open(A("assets-src", "sky-tiles-a-src.webp")).convert("RGBA")
SB = Image.open(A("assets-src", "sky-tiles-b-src.webp")).convert("RGBA")


def isl_pos(k):
    a = math.radians(-90 + 45 * k)
    return CX + RR * math.cos(a), CY + RR * math.sin(a)


def cut(sheet, box, keep=0.12):
    """시트에서 상자 안 그림만 (옆 장식 조각은 뺌)"""
    c = sheet.crop(box)
    a = np.array(c)
    fg = a[:, :, 3] > 30
    lab, n = ndimage.label(ndimage.binary_dilation(fg, iterations=1))
    if n == 0:
        return c
    sizes = ndimage.sum(fg, lab, range(1, n + 1))
    big = sizes.max()
    h, w = fg.shape
    ok = np.zeros(n + 1, bool)
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        ys, xs = sl
        edge = ys.start == 0 or xs.start == 0 or ys.stop == h or xs.stop == w
        s = sizes[i - 1]
        ok[i] = s >= big * keep and (not edge or s >= big * 0.5)
    m = ok[lab] & fg
    a[:, :, 3] = np.where(m, a[:, :, 3], 0)
    out = Image.fromarray(a)
    bb = out.getbbox()
    return out.crop(bb) if bb else out


def sc(im, f):
    return im.resize((max(1, round(im.width * f)), max(1, round(im.height * f))), Image.NEAREST)


# ---- 장식 (시트 5 좌표) ----
P = {
    "tree_g": cut(SB, (560, 0, 668, 186)),
    "tree_p": cut(SB, (668, 4, 797, 154)),
    "tree_b": cut(SB, (796, 4, 938, 156)),
    "tree_s": cut(SB, (836, 217, 896, 294)),
    "fl_blue": cut(SB, (656, 121, 708, 159)),
    "bush": cut(SB, (656, 161, 718, 199)),
    "fl_pink": cut(SB, (614, 196, 691, 254)),
    "fl_pink2": cut(SB, (690, 199, 771, 256)),
    "fl_blue2": cut(SB, (771, 161, 851, 221)),
    "fl_white": cut(SB, (850, 164, 908, 214)),
    "fl_lav": cut(SB, (942, 183, 1003, 241)),
    "fl_w2": cut(SB, (775, 228, 831, 281)),
    "plant": cut(SB, (766, 111, 826, 159)),
    "cr_blue": cut(SB, (1071, 220, 1123, 309)),
    "cr_pur": cut(SB, (994, 244, 1031, 304)),
    "cr_ice": cut(SB, (1064, 123, 1107, 181)),
    "cr_pair": cut(SB, (1056, 621, 1121, 669)),
    "pillar": cut(SB, (1031, 445, 1069, 540)),
    "pillar2": cut(SB, (994, 446, 1027, 539)),
    "lamp": cut(SB, (771, 458, 803, 604)),
    "angel": cut(SB, (60, 400, 165, 520), keep=0.3),
    "cpil": cut(SB, (6, 496, 48, 664)),
    "arch": cut(SB, (238, 415, 372, 556), keep=0.3),
    "banner": cut(SB, (224, 571, 253, 668)),
    "hexpad": cut(SB, (1024, 669, 1123, 743)),
    "cloud": cut(SB, (562, 680, 700, 750), keep=0.05),
    "cloud2": cut(SB, (690, 690, 838, 750), keep=0.05),
    "isl_a": cut(SB, (357, 0, 446, 109)),
    "isl_b": cut(SB, (441, 3, 523, 119)),
}
GRASS = SB.crop((10, 6, 90, 86)).convert("RGBA")  # 풀 타일
MARBLE = SA.crop((107, 107, 188, 188)).convert("RGBA")  # 흰 대리석
COMPASS = SA.crop((194, 20, 276, 102)).convert("RGBA")  # 금 문양 원
_cm = Image.new("L", COMPASS.size, 0)
ImageDraw.Draw(_cm).ellipse((1, 1, COMPASS.width - 2, COMPASS.height - 2), fill=255)
COMPASS.putalpha(_cm)  # 시트의 네모 바탕은 빼고 원만


def tile_fill(size, tile):
    out = Image.new("RGBA", size)
    for y in range(0, size[1], tile.height):
        for x in range(0, size[0], tile.width):
            out.paste(tile, (x, y))
    return out


def blob(cx, cy, r, seed, amp=1.0):
    """둥근 섬 모양 (가장자리가 조금 울퉁불퉁)"""
    rnd = random.Random(seed)
    a1, a2, a3 = rnd.random() * 6.3, rnd.random() * 6.3, rnd.random() * 6.3
    pts = []
    for i in range(96):
        t = i / 96 * 2 * math.pi
        rr = r * (1 + amp * (0.045 * math.sin(3 * t + a1) + 0.03 * math.sin(5 * t + a2) + 0.02 * math.sin(9 * t + a3)))
        pts.append((cx + rr * math.cos(t), cy + rr * math.sin(t) * 0.92))
    return pts


def main():
    W, H = DR_W, DR_H
    # 1) 하늘
    sky = np.zeros((H, W, 3), np.float32)
    top, bot = np.array([146, 186, 232]), np.array([206, 224, 246])
    for y in range(H):
        sky[y] = top + (bot - top) * (y / H)
    im = Image.fromarray(sky.astype(np.uint8)).convert("RGBA")
    # 2) 구름 (반 해상도 → 두 배, 도트 느낌)
    cl = Image.new("RGBA", (W // 2, H // 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(cl)
    rnd = random.Random(3)
    for i in range(46):
        x, y = rnd.randint(-40, W // 2), rnd.randint(-20, H // 2)
        n = rnd.randint(3, 6)
        for j in range(n):
            ex, ey = x + rnd.randint(-36, 36), y + rnd.randint(-8, 8)
            rx, ry = rnd.randint(16, 34), rnd.randint(9, 16)
            d.ellipse((ex - rx, ey - ry + 3, ex + rx, ey + ry + 3), fill=(214, 226, 244, 200))
            d.ellipse((ex - rx, ey - ry, ex + rx, ey + ry), fill=(246, 249, 255, 215))
    im.alpha_composite(cl.resize((W, H), Image.NEAREST))
    # 먼 작은 섬 · 구름 그림
    for (k, x, y, f) in [("isl_a", 120, 120, 0.7), ("isl_b", 1540, 180, 0.6), ("isl_a", 1560, 1500, 0.6), ("isl_b", 90, 1480, 0.7), ("isl_b", 1180, 60, 0.45), ("isl_a", 560, 1560, 0.5)]:
        p = sc(P[k], f)
        a = np.array(p)
        a[:, :, 3] = (a[:, :, 3] * 0.75).astype(np.uint8)
        im.alpha_composite(Image.fromarray(a), (x - p.width // 2, y - p.height // 2))
    for (k, x, y) in [("cloud", 300, 60), ("cloud2", 1300, 1640), ("cloud", 1600, 820), ("cloud2", 40, 760), ("cloud", 860, 1650), ("cloud2", 700, 40)]:
        p = P[k]
        im.alpha_composite(p, (x - p.width // 2, y - p.height // 2))

    # 3) 섬 모양
    isl = [(CX, CY, CR, 0, 1.0)] + [(*isl_pos(k), IR, k + 1, 1.0) for k in range(8)]
    # 3-1) 다리 (섬보다 먼저: 끝이 섬 아래로 들어감)
    br = ImageDraw.Draw(im)
    for k in range(8):
        x1, y1 = isl_pos(k)
        ux, uy = (x1 - CX) / RR, (y1 - CY) / RR
        nx, ny = -uy, ux
        s0, s1 = CR - 30, RR - IR + 26
        # 다리 그림자
        sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(sh).polygon(
            [(CX + ux * s0 + nx * (BW + 2), CY + uy * s0 + ny * (BW + 2) + 14), (CX + ux * s1 + nx * (BW + 2), CY + uy * s1 + ny * (BW + 2) + 14),
             (CX + ux * s1 - nx * (BW + 2), CY + uy * s1 - ny * (BW + 2) + 14), (CX + ux * s0 - nx * (BW + 2), CY + uy * s0 - ny * (BW + 2) + 14)],
            fill=(60, 80, 120, 70))
        im.alpha_composite(sh)
        s = s0
        i = 0
        while s < s1:
            c = [(150, 102, 62), (138, 92, 56), (160, 112, 70)][i % 3]
            q = [(CX + ux * s + nx * BW, CY + uy * s + ny * BW), (CX + ux * (s + 7) + nx * BW, CY + uy * (s + 7) + ny * BW),
                 (CX + ux * (s + 7) - nx * BW, CY + uy * (s + 7) - ny * BW), (CX + ux * s - nx * BW, CY + uy * s - ny * BW)]
            br.polygon(q, fill=c, outline=(84, 54, 34))
            s += 9
            i += 1
        # 밧줄 + 기둥
        for sd in (1, -1):
            ax, ay = CX + ux * s0 + nx * (BW + 3) * sd, CY + uy * s0 + ny * (BW + 3) * sd
            bx, by = CX + ux * s1 + nx * (BW + 3) * sd, CY + uy * s1 + ny * (BW + 3) * sd
            br.line((ax, ay - 6, bx, by - 6), fill=(214, 180, 120), width=2)
            br.line((ax, ay - 5, bx, by - 5), fill=(120, 86, 50), width=1)
            for (px, py) in ((ax, ay), (bx, by), ((ax + bx) / 2, (ay + by) / 2)):
                br.rectangle((px - 2, py - 12, px + 2, py), fill=(96, 64, 40), outline=(60, 40, 26))
                br.rectangle((px - 2, py - 14, px + 2, py - 12), fill=(110, 150, 220))
    # 3-2) 섬 아래 바위 (아래로 갈수록 좁고 어둡게)
    for (x, y, r, sd, amp) in isl:
        D = 170 if r == CR else 105
        top = Image.new("L", (W, H), 0)
        ImageDraw.Draw(top).polygon(blob(x, y, r, sd, amp), fill=255)
        tm = np.array(top) > 0
        under = np.zeros_like(tm)
        ys, xs = np.where(tm)
        for k in range(2, D, 3):
            f = 1 - (k / D) ** 1.6 * 0.8  # 아래로 갈수록 가로만 좁아짐 (뾰족한 바위 덩어리)
            mm = Image.new("L", (W, H), 0)
            ImageDraw.Draw(mm).polygon([(x + (px - x) * f, py + k) for (px, py) in blob(x, y, r, sd, amp)], fill=255)
            under |= np.array(mm) > 0
        under &= ~tm
        # 바위 색: 깊이 따라 + 블록 무늬
        dep = ndimage.distance_transform_edt(~tm)  # 윗면에서 떨어진 거리
        col = np.zeros((H, W, 4), np.uint8)
        rng = np.random.RandomState(sd)
        blocks = rng.randint(0, 3, size=(H // 6 + 1, W // 8 + 1))
        by_, bx_ = np.indices((H, W))
        bk = blocks[by_ // 6, ((bx_ + (by_ // 6) * 4) // 8) % blocks.shape[1]]
        dd = np.clip(dep / D, 0, 1)
        base = np.stack([178 - 70 * dd, 170 - 72 * dd, 186 - 58 * dd], -1)
        base += (bk[..., None] - 1) * 9
        crack = ((by_ % 6) == 0) | (((bx_ + (by_ // 6) * 4) % 8) == 0)
        base[crack] *= 0.78
        col[..., :3] = np.clip(base, 0, 255).astype(np.uint8)
        col[..., 3] = np.where(under, 255, 0)
        im.alpha_composite(Image.fromarray(col))
        # 덩굴 (윗면 가장자리에서 아래로)
        dv = ImageDraw.Draw(im)
        pts = blob(x, y, r, sd, amp)
        for i in range(0, len(pts), 3):
            px, py = pts[i]
            if py < y + r * 0.2 or rng.rand() < 0.45:
                continue
            L = rng.randint(8, int(D * 0.55))
            dv.line((px, py, px + rng.randint(-2, 2), py + L), fill=(70, 130, 70), width=2)
            dv.point((px + 1, py + L), fill=(150, 200, 120))
        # 3-3) 윗면: 풀 + 테두리
        g = tile_fill((W, H), GRASS)
        ga = np.array(g)
        ga[..., 3] = np.where(tm, 255, 0)
        im.alpha_composite(Image.fromarray(ga))
        edge = tm & ~ndimage.binary_erosion(tm, iterations=3)
        e = np.zeros((H, W, 4), np.uint8)
        e[edge] = (72, 124, 74, 255)
        lo = tm & ~ndimage.binary_erosion(tm, iterations=1)
        e[lo & (by_ > y)] = (46, 90, 54, 255)
        im.alpha_composite(Image.fromarray(e))
        # 대리석 바닥 (가운데)
        fr = (r - 40) if r == CR else 70
        fl = Image.new("L", (W, H), 0)
        ImageDraw.Draw(fl).ellipse((x - fr, y - fr * 0.92, x + fr, y + fr * 0.92), fill=255)
        mt = tile_fill((W, H), MARBLE)
        ma = np.array(mt)
        fm = np.array(fl) > 0
        ma[..., 3] = np.where(fm, 255, 0)
        im.alpha_composite(Image.fromarray(ma))
        ImageDraw.Draw(im).ellipse((x - fr, y - fr * 0.92, x + fr, y + fr * 0.92), outline=(196, 160, 82), width=3)
        ImageDraw.Draw(im).ellipse((x - fr + 5, y - fr * 0.92 + 5, x + fr - 5, y + fr * 0.92 - 5), outline=(226, 214, 190), width=1)

    # 4) 가운데 섬 장식: 금 문양 원 · 천사상 · 수정 기둥 · 등불 · 나무 · 꽃
    cp = sc(COMPASS, 2)
    im.alpha_composite(cp, (CX - cp.width // 2, CY - cp.height // 2 + 10))
    solids = []

    def put(k, x, y, f=1.0, solid=None):
        p = sc(P[k], f) if f != 1 else P[k]
        im.alpha_composite(p, (int(x - p.width / 2), int(y - p.height)))
        if solid:
            w, h = solid
            solids.append([int(x - w / 2), int(y - h), w, h])

    # 뒤쪽(위)부터
    # 나무는 다리 입구(45도마다)를 막지 않게 12시·10시 반 / 12시·1시 반 다리 사이
    put("tree_b", CX - 92, CY - 168, 0.85, (34, 22))
    put("tree_p", CX + 92, CY - 168, 0.85, (34, 22))
    put("angel", CX, CY - 92, 1.0, (60, 24))
    for (dx, dy) in [(-215, -40), (215, -40), (-200, 70), (200, 70)]:
        put("lamp", CX + dx, CY + dy, 0.6, (14, 10))
    for (k, dx, dy) in [("fl_pink", -238, 120), ("fl_blue2", 236, 118), ("fl_white", -110, 222), ("fl_lav", 112, 222),
                        ("bush", -188, -128), ("fl_pink2", 188, -126), ("plant", -60, -232), ("fl_blue", 60, -232)]:
        put(k, CX + dx, CY + dy, 0.8)
    # 5) 둘레 섬: 육각 원판 + 돌 아치(뒤) + 차원별 장식
    THEME = {0: "lava", 1: "sky"}
    for k in range(8):
        x, y = isl_pos(k)
        hp = sc(P["hexpad"], 0.9)
        im.alpha_composite(hp, (int(x - hp.width / 2), int(y - hp.height / 2 + 6)))
        th = THEME.get(k, "seal")
        arch = P["arch"]
        if th == "seal":  # 봉인: 빛을 빼고 회색
            a = np.array(arch).astype(np.float32)
            gr = a[..., :3].mean(-1, keepdims=True)
            a[..., :3] = gr * 0.85 + 10
            arch = Image.fromarray(a.astype(np.uint8))
        elif th == "lava":  # 붉은 빛 (수정을 붉게)
            a = np.array(arch).astype(np.float32)
            blue = (a[..., 2] > a[..., 0] + 30)
            a[blue, 0], a[blue, 1], a[blue, 2] = a[blue, 2], a[blue, 1] * 0.55, a[blue, 0] * 0.5
            arch = Image.fromarray(a.astype(np.uint8))
        arch = sc(arch, 0.8)
        im.alpha_composite(arch, (int(x - arch.width / 2), int(y - 26 - arch.height)))
        solids.append([int(x - arch.width / 2), int(y - 40), 22, 18])
        solids.append([int(x + arch.width / 2 - 22), int(y - 40), 22, 18])
        rnd2 = random.Random(k)
        if th == "lava":
            for (dx, dy) in [(-80, 30), (78, 34)]:
                cr = np.array(P["cr_blue"]).astype(np.float32)
                cr[..., 0], cr[..., 1], cr[..., 2] = cr[..., 2], cr[..., 1] * 0.5, cr[..., 0] * 0.4
                p = sc(Image.fromarray(cr.astype(np.uint8)), 0.55)
                im.alpha_composite(p, (int(x + dx - p.width / 2), int(y + dy - p.height)))
        elif th == "sky":
            put("cr_ice", x - 82, y + 34, 0.8)
            put("cr_blue", x + 82, y + 38, 0.55)
            put("cloud", x, y + 96, 0.5)
        else:
            put(rnd2.choice(["fl_white", "fl_lav", "bush", "fl_blue"]), x - 80, y + 36, 0.7)
            put(rnd2.choice(["fl_pink", "plant", "fl_w2"]), x + 80, y + 38, 0.7)
    im = im.convert("RGB")
    im.save(A("img", "dimr_bg.webp"), quality=90, method=6)
    print("DR_SOLID", solids)

    # 6) 광장 입구 원판 (대리석 + 금 문양)
    D = 128
    pad = tile_fill((D, D), MARBLE)
    cc = sc(COMPASS, 1.5)
    pad.alpha_composite(cc, ((D - cc.width) // 2, (D - cc.height) // 2))
    mk = Image.new("L", (D, D), 0)
    ImageDraw.Draw(mk).ellipse((0, 0, D - 1, D - 1), fill=255)
    out = Image.new("RGBA", (D, D), (0, 0, 0, 0))
    out.paste(pad, (0, 0), mk)
    ImageDraw.Draw(out).ellipse((0, 0, D - 1, D - 1), outline=(196, 160, 82), width=3)
    out.save(A("img", "dimr_pad.png"))
    print("ok")


main()
