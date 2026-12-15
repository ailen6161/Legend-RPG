"""사냥터 장비·재료 그림 자르기 (assets-src/items-z1~z7-*.webp → img/)
- 무기: img/wp_<id>.png, 가로로 눕힘 (손잡이 왼쪽, 끝 오른쪽 — drawWeapon/imgAxis 규칙). 활은 시위가 위로.
- 방어구·장신구·재료: img/ic_<id>.png, 40×40 안에 맞춤.
- z3(칼 고블린·오크 카드)·z4 세트 칸은 어두운 판 위라 가장자리에서 바탕색을 flood fill로 지운다.
- 젤리 송곳·젤리 조끼는 파랗게 그려져 있어 초록 세트에 맞게 색을 바꾼다 (GREEN).
"""
from PIL import Image
import numpy as np
from scipy import ndimage
import colorsys
import math
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets-src")
OUT = os.path.join(ROOT, "img")

# (시트, id, 상자(x0,y0,x1,y1), 종류) 종류: w:<손잡이 방향 bl|tr|b|bow>[:길이] , i = 아이콘, id = 어두운 판 위 아이콘
ITEMS = [
    ("z1-src", "bow_sprout", (597, 5, 969, 504), "w:bow"),
    ("z1-src", "stick_dew", (1082, 8, 1527, 492), "w:bl"),
    ("z1-src", "awl_jelly", (119, 545, 429, 975), "w:tr:36"),
    ("z1-src", "wand_sprout", (583, 501, 928, 1012), "w:bl"),
    ("z1-src", "vest_jelly", (1097, 533, 1474, 980), "i"),
    ("z1-src", "bag_goblin", (78, 43, 471, 483), "i"),
    ("z2-acc-src", "neck_frost", (51, 48, 404, 525), "i"),
    ("z2-acc-src", "neck_flame", (419, 50, 754, 533), "i"),
    ("z2-acc-src", "neck_poison", (782, 47, 1121, 558), "i"),
    ("z2-acc-src", "neck_tusk", (1149, 43, 1504, 533), "i"),
    ("z2-acc-src", "ring_frost", (46, 587, 363, 907), "i"),
    ("z2-acc-src", "ring_flame", (415, 589, 740, 903), "i"),
    ("z2-acc-src", "ring_poison", (783, 606, 1109, 928), "i"),
    ("z2-acc-src", "ring_tusk", (1164, 587, 1486, 912), "i"),
    ("z3-goblin-src", "blade_broken", (98, 230, 292, 396), "id"),
    ("z3-goblin-src", "cloth_poison", (324, 230, 518, 396), "id"),
    ("z3-goblin-src", "fang_poison", (548, 230, 742, 396), "id"),
    ("z3-goblin-src", "tusk_orc", (812, 230, 1006, 396), "id"),
    ("z3-goblin-src", "iron_chunk", (1042, 230, 1236, 396), "id"),
    ("z3-goblin-src", "drum_hide", (1274, 230, 1468, 396), "id"),
    ("z3-goblin-src", "head_knife", (96, 642, 294, 846), "id"),
    ("z3-goblin-src", "body_knife", (320, 642, 508, 846), "id"),
    ("z3-goblin-src", "feet_knife", (544, 642, 738, 846), "id"),
    ("z3-goblin-src", "head_orc", (812, 642, 1006, 846), "id"),
    ("z3-goblin-src", "body_orc", (1040, 642, 1234, 846), "id"),
    ("z3-goblin-src", "feet_orc", (1272, 642, 1468, 846), "id"),
    ("z4-slime-src", "jelly_blue", (53, 128, 258, 276), "i"),
    ("z4-slime-src", "core_blue", (315, 114, 498, 274), "i"),
    ("z4-slime-src", "crys_blue", (555, 95, 753, 272), "i"),
    ("z4-slime-src", "jelly_red", (800, 112, 999, 276), "i"),
    ("z4-slime-src", "core_red", (1057, 106, 1233, 267), "i"),
    ("z4-slime-src", "crys_red", (1299, 88, 1493, 274), "i"),
    ("z4-slime-src", "head_bsl", (40, 566, 252, 806), "id"),
    ("z4-slime-src", "body_bsl", (284, 556, 524, 806), "id"),
    ("z4-slime-src", "feet_bsl", (532, 586, 736, 806), "id"),
    ("z4-slime-src", "head_rsl", (800, 566, 1014, 806), "id"),
    ("z4-slime-src", "body_rsl", (1034, 556, 1272, 806), "id"),
    ("z4-slime-src", "feet_rsl", (1284, 580, 1494, 806), "id"),
    ("z5-slimewp-src", "sword_rsl", (6, 1, 382, 512), "w:tr"),
    ("z5-slimewp-src", "bow_rsl", (410, 11, 709, 501), "w:bow"),
    ("z5-slimewp-src", "rod_rsl", (749, 11, 971, 505), "w:bl"),
    ("z5-slimewp-src", "dagger_rsl", (1003, 74, 1264, 488), "w:tr:36"),
    ("z5-slimewp-src", "staff_rsl", (1317, 3, 1512, 504), "w:bl"),
    ("z5-slimewp-src", "sword_bsl", (5, 508, 382, 1018), "w:tr"),
    ("z5-slimewp-src", "bow_bsl", (411, 511, 708, 1009), "w:bow"),
    ("z5-slimewp-src", "rod_bsl", (746, 516, 972, 1011), "w:bl"),
    ("z5-slimewp-src", "dagger_bsl", (1000, 581, 1265, 1002), "w:tr:36"),
    ("z5-slimewp-src", "staff_bsl", (1317, 506, 1512, 1008), "w:bl"),
    ("z6-goblinwp-src", "blade_knife", (10, 21, 333, 500), "w:tr"),
    ("z6-goblinwp-src", "bow_poison", (334, 19, 652, 514), "w:bow"),
    ("z6-goblinwp-src", "staff_herb", (657, 5, 880, 514), "w:bl"),
    ("z6-goblinwp-src", "dagger_twin", (883, 103, 1243, 459), "w:tr:38"),
    ("z6-goblinwp-src", "staff_mist", (1264, 7, 1517, 512), "w:bl"),
    ("z6-goblinwp-src", "hammer_orc", (26, 510, 345, 1005), "w:bl"),
    ("z6-goblinwp-src", "bow_tusk", (334, 503, 632, 1010), "w:bow"),
    ("z6-goblinwp-src", "totem_blood", (668, 493, 935, 1012), "w:b:40"),
    ("z6-goblinwp-src", "dagger_tusk", (930, 571, 1200, 947), "w:tr:36"),
    ("z6-goblinwp-src", "totem_war", (1245, 509, 1533, 1004), "w:b:40"),
    ("z7-goblinwp2-src", "axe_goblin", (79, 87, 562, 1015), "w:bl"),
    ("z7-goblinwp2-src", "rod_shaman", (586, 12, 1024, 1018), "w:b"),
    ("z7-goblinwp2-src", "staff_goblin", (1115, 26, 1500, 1009), "w:bl"),
    # z8 스켈레톤·망령 / z9 거대 스켈레톤 (투명 바탕, 칸이 겹쳐서 가장 큰 덩어리만 남김: STRICT)
    ("z8-skel-src", "bow_rib", (60, 9, 422, 505), "w:bow"),
    ("z8-skel-src", "awl_bone", (331, 17, 672, 505), "w:tr:36"),
    ("z8-skel-src", "staff_soul", (675, 4, 985, 505), "w:bl"),
    ("z8-skel-src", "ring_skull", (965, 132, 1226, 418), "i"),
    ("z8-skel-src", "neck_bone", (1221, 10, 1532, 482), "i"),
    ("z8-skel-src", "feather_wraith", (22, 513, 395, 967), "i"),
    ("z8-skel-src", "feet_wraith", (382, 519, 759, 953), "i"),
    ("z8-skel-src", "ring_wraith", (811, 530, 1125, 908), "i"),
    ("z8-skel-src", "neck_fletch", (1185, 497, 1531, 1015), "i"),
    ("z9-giant-src", "bone_giant", (1, 4, 348, 603), "i"),
    ("z9-giant-src", "marrow_giant", (290, 74, 512, 481), "i"),
    ("z9-giant-src", "skull_giant", (518, 81, 848, 510), "i"),
    ("z9-giant-src", "axe_giant", (794, 7, 1077, 580), "w:bl"),
    ("z9-giant-src", "bow_spine", (1057, 12, 1338, 591), "w:bow"),
    ("z9-giant-src", "rod_gskull", (1291, 76, 1534, 565), "w:bow:40"),
    ("z9-giant-src", "dagger_fang", (4, 599, 243, 992), "w:tr:36"),
    ("z9-giant-src", "staff_redeye", (201, 496, 427, 1013), "w:bl"),
    ("z9-giant-src", "head_giant", (419, 532, 740, 899), "i"),
    ("z9-giant-src", "body_giant", (712, 567, 1083, 1015), "i"),
    ("z9-giant-src", "feet_giant", (1010, 646, 1267, 1004), "i"),
    ("z9-giant-src", "ring_giant", (1284, 568, 1532, 733), "i"),
    ("z9-giant-src", "neck_giant", (1284, 733, 1532, 1005), "i"),
    ("z10-archerwp-src", "sword_wknight", (31, 66, 267, 304), "w:bl"),
    ("z10-archerwp-src", "rod_lantern", (306, 25, 540, 301), "w:bl"),
    ("z10-archerwp-src", "staff_shadow", (582, 60, 827, 303), "w:bl"),
    # z11 = 이끼 골렘(윗줄) · 흑요석 골렘(가운데 줄). 아랫줄 흑요석 그림은 같은 것의 다른 모양이라 안 씀(첫 칸 초록 결정만 씀)
    ("z11-golem-src", "bow_moss", (16, 5, 273, 372), "w:bow"),
    ("z11-golem-src", "rod_mossslab", (231, 42, 412, 334), "w:b:36"),
    ("z11-golem-src", "dagger_granite", (416, 34, 560, 353), "w:bl:36"),
    ("z11-golem-src", "staff_mosscrys", (573, 6, 720, 448), "w:bl"),
    ("z11-golem-src", "helm_granite", (701, 73, 875, 327), "i"),
    ("z11-golem-src", "armor_granite", (871, 68, 1111, 372), "i"),
    ("z11-golem-src", "ring_moss", (1098, 131, 1254, 334), "i"),
    ("z11-golem-src", "neck_granite", (1241, 65, 1404, 359), "i"),
    ("z11-golem-src", "granite_heart", (1410, 68, 1530, 358), "i"),
    ("z11-golem-src", "moss_crystal", (7, 704, 206, 1001), "i"),
    ("z11-golem-src", "sword_obsidian", (4, 340, 279, 775), "w:tr"),
    ("z11-golem-src", "bow_obsidian", (270, 359, 468, 681), "w:bow"),
    ("z11-golem-src", "rod_obsidian", (460, 446, 670, 673), "w:b:36"),
    ("z11-golem-src", "helm_obsidian", (680, 406, 884, 688), "i"),
    ("z11-golem-src", "armor_obsidian", (890, 406, 1108, 688), "i"),
    ("z11-golem-src", "boots_obsidian", (1089, 442, 1240, 669), "i"),
    ("z11-golem-src", "ring_overload", (1240, 442, 1380, 669), "i"),
    ("z11-golem-src", "core_overload", (1373, 403, 1536, 659), "i"),
    # z12 = 푸른 균열 골렘. 쌍단검은 왼쪽 한 자루만, 테두리 속 보석(가운데 아래)은 안 씀
    ("z12-crack-src", "gaunt_crack", (10, 11, 343, 425), "w:tr:40"),
    ("z12-crack-src", "bow_crack", (357, 16, 707, 441), "w:r125"),
    ("z12-crack-src", "rod_crack", (633, 71, 923, 397), "w:b:36"),
    ("z12-crack-src", "dagger_crack", (906, 73, 1100, 403), "w:tr:36"),
    ("z12-crack-src", "staff_crack", (1277, 1, 1522, 491), "w:bl"),
    ("z12-crack-src", "helm_crack", (17, 444, 264, 741), "i"),
    ("z12-crack-src", "armor_crack", (270, 436, 596, 735), "i"),
    ("z12-crack-src", "boots_crack", (556, 438, 784, 726), "i"),
    ("z12-crack-src", "ring_crack", (801, 462, 1010, 701), "i"),
    ("z12-crack-src", "neck_crack", (1013, 443, 1270, 741), "i"),
    ("z12-crack-src", "shard_crack", (1296, 427, 1501, 743), "i"),
    ("z12-crack-src", "crys_crack", (57, 718, 363, 1024), "i"),
    ("z12-crack-src", "heart_golem", (812, 714, 1150, 1024), "i"),
]
STRICT = ("z8-skel-src", "z9-giant-src", "z10-archerwp-src", "z11-golem-src", "z12-crack-src")
GREEN = {"awl_jelly", "vest_jelly"}
ICON = 40
WLEN = 44
WMAXH = 30


def to_green(im):
    a = np.asarray(im).astype(float) / 255
    out = a.copy()
    for y in range(a.shape[0]):
        for x in range(a.shape[1]):
            r, g, b, al = a[y, x]
            if al == 0:
                continue
            h, s, v = colorsys.rgb_to_hsv(r, g, b)
            if 0.5 < h < 0.75 and s > 0.25:
                out[y, x, :3] = colorsys.hsv_to_rgb(h - 0.27, s, v)
    return Image.fromarray((out * 255).round().astype(np.uint8), "RGBA")


def inside_frame(sheet, box):
    """카드 칸의 주황·금색 테두리를 찾아 그 안쪽만 (테두리가 상자에 섞여 들어오지 않게)."""
    x0, y0, x1, y1 = box
    x0, y0, x1, y1 = x0 - 24, y0 - 24, x1 + 24, y1 + 24
    a = np.asarray(sheet.crop((x0, y0, x1, y1))).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    fr = (r > 160) & (g > 90) & (g < 215) & (b < 130) & (r - b > 80)
    cx, cy = (x1 - x0) // 2, (y1 - y0) // 2
    col = fr.mean(axis=0)
    row = fr.mean(axis=1)
    L = [i for i in range(cx) if col[i] > 0.45]
    R = [i for i in range(cx, len(col)) if col[i] > 0.45]
    T = [i for i in range(cy) if row[i] > 0.45]
    B = [i for i in range(cy, len(row)) if row[i] > 0.45]
    l = (max(L) + 8) if L else 24
    rr = (min(R) - 8) if R else len(col) - 24
    t = (max(T) + 8) if T else 24
    bb = (min(B) - 8) if B else len(row) - 24
    return (x0 + l, y0 + t, x0 + rr, y0 + bb)


def clear_dark(im):
    """어두운 판 바탕: 가장자리와 이어진, 가장자리 색에 가까운 칸을 투명하게."""
    a = np.asarray(im.convert("RGBA")).astype(int)
    rgb = a[..., :3]
    edge = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    ref = np.median(edge, axis=0)
    d = np.abs(rgb - ref).sum(axis=2)
    near = d < 70
    lab, _ = ndimage.label(near)
    ids = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(ids))
    bg = ndimage.binary_dilation(bg, iterations=1) & (d < 110)
    a[..., 3] = np.where(bg, 0, a[..., 3])
    return Image.fromarray(a.astype(np.uint8), "RGBA")


def keep_main(im, strict=False):
    """떨어진 작은 조각(옆 칸 글자·틀 부스러기) 지우기: 가장 큰 덩어리와 그 근처만 남긴다."""
    a = np.asarray(im).copy()
    m = a[..., 3] > 30
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=4))
    if n > 1:
        sizes = ndimage.sum(m, lab, range(1, n + 1))
        big = 1 + int(np.argmax(sizes))
        keep = np.zeros_like(m)
        for i in range(1, n + 1):
            if i == big or (not strict and sizes[i - 1] > sizes.max() * 0.04):
                keep |= lab == i
        a[..., 3] = np.where(keep, a[..., 3], 0)
    return Image.fromarray(a, "RGBA")


def tight(im):
    bb = Image.fromarray((np.asarray(im)[..., 3] > 30).astype(np.uint8) * 255).getbbox()
    return im.crop(bb) if bb else im


def shrink(im, w, h):
    """미리 곱한 알파로 줄여서 가장자리 흰 테두리가 안 생기게."""
    a = np.asarray(im).astype(float)
    al = a[..., 3:4] / 255
    pm = np.concatenate([a[..., :3] * al, a[..., 3:4]], axis=2)
    ch = [Image.fromarray(pm[..., i].astype(np.float32), "F").resize((w, h), Image.LANCZOS) for i in range(4)]
    o = np.stack([np.asarray(c) for c in ch], axis=2)
    alpha = np.clip(o[..., 3], 0, 255)
    rgb = np.where(alpha[..., None] > 0, o[..., :3] / np.maximum(alpha[..., None] / 255, 1e-6), 0)
    alpha = np.where(alpha < 50, 0, np.clip(alpha * 1.15, 0, 255))
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), alpha]).round().astype(np.uint8), "RGBA")


def orient(im, h):
    if h == "bow":
        return im.rotate(90, expand=True, resample=Image.BICUBIC)
    if h == "b":
        return im.rotate(-90, expand=True, resample=Image.BICUBIC)
    if h[0] == "r":  # r<각도>: 정해진 각도로 돌림 (대각선 활)
        return im.rotate(int(h[1:]), expand=True, resample=Image.BICUBIC)
    a = np.asarray(im)[..., 3] > 60
    ys, xs = np.nonzero(a)
    mx, my = xs.mean(), ys.mean()
    ex, ey = xs - mx, ys - my
    ang = 0.5 * math.atan2(2 * (ex * ey).sum(), (ex * ex).sum() - (ey * ey).sum())
    ux, uy = math.cos(ang), math.sin(ang)
    t = ex * ux + ey * uy
    lo, hi = t.argmin(), t.argmax()
    ends = [(xs[lo], ys[lo]), (xs[hi], ys[hi])]
    want = {"bl": (-1, 1), "tr": (1, -1)}[h]
    score = [(p[0] - mx) * want[0] + (p[1] - my) * want[1] for p in ends]
    hd, tp = (ends[0], ends[1]) if score[0] > score[1] else (ends[1], ends[0])
    deg = math.degrees(math.atan2(tp[1] - hd[1], tp[0] - hd[0]))
    return im.rotate(deg, expand=True, resample=Image.BICUBIC)


def main():
    import sys
    only = sys.argv[1:]
    sheets = {}
    for sh, id_, box, kind in ITEMS:
        if only and sh not in only:
            continue
        if sh not in sheets:
            sheets[sh] = Image.open(os.path.join(SRC, "items-" + sh + ".webp")).convert("RGBA")
        if kind == "id":
            box = inside_frame(sheets[sh], box)
        im = sheets[sh].crop(box)
        if kind == "id":
            im = clear_dark(im)
        im = keep_main(im, sh in STRICT)
        if id_ in GREEN:
            im = to_green(im)
        im = tight(im)
        if kind.startswith("w"):
            p = kind.split(":")
            L = int(p[2]) if len(p) > 2 else WLEN
            im = tight(orient(im, p[1]))
            q = min(L / im.width, WMAXH / im.height)
            out = shrink(im, max(1, round(im.width * q)), max(1, round(im.height * q)))
            out.save(os.path.join(OUT, "wp_" + id_ + ".png"))
        else:
            q = min(ICON / im.width, ICON / im.height)
            out = shrink(im, max(1, round(im.width * q)), max(1, round(im.height * q)))
            out.save(os.path.join(OUT, "ic_" + id_ + ".png"))
        print(id_, out.size)


if __name__ == "__main__":
    main()
