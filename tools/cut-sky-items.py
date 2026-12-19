"""천공의 섬 장비·재료 그림 자르기 (유저 그림 2026.12.19)
 assets-src/items-z17-sky-weapons-src.webp : 7칸(뭉게구름·수정 깃·고목·천사 석상·석룡 비늘·회오리·천공 수호자) × 대검·단검·지팡이·홀·활
 assets-src/items-z18-sky-armor-src.webp   : 같은 7칸 × 모자·갑옷·신발·반지·목걸이
 assets-src/items-z19-sky-mats-src.webp    : 재료 21개 (6칸 × 4줄)
 짙은 남색 바탕(투명 아님): 바탕을 넓게 흐린 값으로 추정해 차이로 그림을 가름(시트 전체 덩어리 → 칸 가운데에 든 것).
 재료 시트는 흐린 구름 바탕 위 흐린 남색 판: 매끈한 곳(흐림 차이·경사가 작음)을 칸 끝에서부터 바탕으로 지움.
 무기 → img/wp_<id>.png (손잡이 왼쪽 가로, cut-zone-items.py와 같은 크기) · 나머지 → img/ic_<id>.png (40px 안). 무기 아이콘도 ic_<id>.png를 같이 저장.
 미리보기: SKY_PREV=파일.png"""
from PIL import Image
import numpy as np
from scipy import ndimage
import os, sys, math

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
import importlib.util

spec = importlib.util.spec_from_file_location("czi", os.path.join(ROOT, "tools", "cut-zone-items.py"))
czi = importlib.util.module_from_spec(spec)
spec.loader.exec_module(czi)

SETS = ["sc", "sh", "st", "an", "sy", "sv", "gd"]  # 시트 칸 순서 → id 접두사 (구름·하피·트렌트·천사 석상·아기 수정 용·바람·수호룡)
WCOL = [(100, 272), (310, 503), (533, 706), (737, 913), (937, 1118), (1140, 1321), (1349, 1513)]
WROW = [("sword", 92, 290, "tr"), ("dagger", 288, 428, "tr:38"), ("staff", 430, 641, "bl"), ("rod", 641, 778, "orb"), ("bow", 782, 1000, "r135")]
ACOL = [(83, 273), (305, 480), (515, 677), (707, 888), (921, 1091), (1122, 1297), (1327, 1512)]
AROW = [("head", 95, 232), ("body", 240, 420), ("feet", 425, 608), ("ring", 612, 778), ("neck", 782, 972)]
MATS = [
    ["sc_m1", "sc_m2", "sc_m3", "sh_m1", "sh_m2", "sh_m3"],
    ["st_m1", "st_m2", "st_m3", "an_m1", "an_m2", "an_m3"],
    ["sy_m1", "sy_m2", "sy_m3", "sv_m1", "sv_m2", "sv_m3"],
    ["gd_m1", "gd_m2", "gd_m3"],
]
MCOL = [(40, 262), (282, 505), (522, 745), (762, 985), (1000, 1225), (1240, 1465)]
MROW = [(18, 226), (272, 462), (508, 698), (742, 930)]
OUT = os.path.join(ROOT, "img")


def load_dark(name):
    im = Image.open(os.path.join(ROOT, "assets-src", name)).convert("RGBA")
    a = np.asarray(im).astype(float)
    al = a[..., 3:] / 255
    rgb = a[..., :3] * al + 40 * (1 - al)  # 알파가 조금 빠진 바탕은 어두운 색 위로
    H, W, _ = rgb.shape
    L = rgb.mean(2)
    G = np.hypot(ndimage.sobel(L, 1), ndimage.sobel(L, 0))
    sat = rgb.max(2) - rgb.min(2)
    bgm = (G < 30) & (L < 150) & (sat < 70)  # 매끈하고 어둡고 색이 옅은 곳 = 바탕 (시트 아래쪽은 바탕이 더 밝음)
    small = np.full((H // 16, W // 16, 3), np.nan)
    for y in range(H // 16):
        for x in range(W // 16):
            blk = rgb[y * 16:y * 16 + 16, x * 16:x * 16 + 16]
            m = bgm[y * 16:y * 16 + 16, x * 16:x * 16 + 16]
            if m.sum() > 120:
                small[y, x] = np.median(blk[m], axis=0)
    for c in range(3):
        ch = small[..., c]
        idx = ndimage.distance_transform_edt(np.isnan(ch), return_distances=False, return_indices=True)
        small[..., c] = ch[tuple(idx)]
    bg = np.asarray(Image.fromarray(small.clip(0, 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(float)
    bg = ndimage.uniform_filter(bg, (25, 25, 1))
    D = np.sqrt(((rgb - bg) ** 2).sum(2))
    return rgb, bg, D


def cut_dark(rgb, bg, D, box):
    x0, y0, x1, y1 = box
    d = D[y0:y1, x0:x1]
    core = ndimage.binary_opening(d > 55, iterations=1)
    lab, n = ndimage.label(ndimage.binary_dilation(core, iterations=3))
    if n == 0:
        return None
    sz = ndimage.sum(core, lab, range(1, n + 1))
    keep = [i + 1 for i in range(n) if sz[i] >= sz.max() * 0.12]
    m = np.isin(lab, keep)
    holes, hn = ndimage.label(ndimage.binary_fill_holes(m) & ~m)  # 작은 구멍만 메움 (반지·목걸이 고리 안 바탕은 그대로)
    if hn:
        hs = ndimage.sum(np.ones_like(m), holes, range(1, hn + 1))
        m |= np.isin(holes, [i + 1 for i in range(hn) if hs[i] < 260])
    al = np.clip((d - 22) / 60, 0, 1) * m
    al = np.maximum(al, ndimage.binary_erosion(m, iterations=3) * 1.0)
    b0 = bg[y0:y1, x0:x1]
    c = np.where(al[..., None] > 0.05, (rgb[y0:y1, x0:x1] - b0 * (1 - al[..., None])) / np.maximum(al[..., None], 0.05), 0)
    out = Image.fromarray(np.dstack([c.clip(0, 255), al * 255]).astype(np.uint8), "RGBA")
    return czi.tight(out)


def cut_mat(C, box):
    x0, y0, x1, y1 = box
    c = C[y0:y1, x0:x1]
    L = c @ [0.3, 0.59, 0.11]
    G = np.hypot(ndimage.sobel(L, 1), ndimage.sobel(L, 0))
    d = np.abs(c - ndimage.gaussian_filter(c, (2.5, 2.5, 0))).sum(2)
    smooth = (G < 34) & (d < 16)
    lab, n = ndimage.label(smooth)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    sz = ndimage.sum(np.ones_like(L), lab, range(1, n + 1))
    bgm = np.isin(lab, [i for i in range(1, n + 1) if i in border or sz[i - 1] > 9000])
    fg = ndimage.binary_opening(~bgm, iterations=2)
    lab, n = ndimage.label(ndimage.binary_dilation(fg, iterations=2))
    if n:
        s2 = ndimage.sum(fg, lab, range(1, n + 1))
        fg &= np.isin(lab, [i + 1 for i in range(n) if s2[i] >= s2.max() * 0.15])
    fg = ndimage.binary_fill_holes(fg)
    out = Image.fromarray(np.dstack([c.clip(0, 255), fg * 255]).astype(np.uint8), "RGBA")
    return czi.tight(out)


def outline(im):
    """하얗고 옅은 그림이라 가방(베이지 바탕)에서 안 보여서 1px 짙은 남색 테두리 (용암 장비처럼 윤곽이 보이게)"""
    a = np.asarray(im).astype(float)
    m = a[..., 3] > 90
    a = np.pad(a, ((1, 1), (1, 1), (0, 0)))
    ring = ndimage.binary_dilation(np.pad(m, 1)) & ~np.pad(m, 1)
    a[ring] = [28, 32, 66, 215]
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGBA")


def save_icon(im, name):
    q = min(czi.ICON / im.width, czi.ICON / im.height)
    out = outline(czi.shrink(im, max(1, round(im.width * q)), max(1, round(im.height * q))))
    out.save(os.path.join(OUT, name + ".png"))
    return out


def save_weapon(im, name, kind):
    if kind == "orb":
        o = im  # 홀(구슬): 둥근 그림이라 돌리지 않음
        L = 34
    elif kind.startswith("r"):
        o = czi.tight(im.rotate(int(kind[1:]), expand=True, resample=Image.BICUBIC))
        L = czi.WLEN
    else:
        p = kind.split(":")
        o = czi.tight(czi.orient(im, p[0]))
        L = int(p[1]) if len(p) > 1 else czi.WLEN
    q = min(L / o.width, czi.WMAXH / o.height) if kind != "orb" else min(L / o.width, L / o.height)
    out = outline(czi.shrink(o, max(1, round(o.width * q)), max(1, round(o.height * q))))
    out.save(os.path.join(OUT, "wp_" + name + ".png"))
    return out


def main():
    prev = []
    rgb, bg, D = load_dark("items-z17-sky-weapons-src.webp")
    for ci, (cx0, cx1) in enumerate(WCOL):
        for nm, y0, y1, kind in WROW:
            im = cut_dark(rgb, bg, D, (cx0 - 6, y0, cx1 + 6, y1))
            id_ = SETS[ci] + "_" + nm
            prev.append(save_weapon(im, id_, kind))
            save_icon(im, "ic_" + id_)
    rgb, bg, D = load_dark("items-z18-sky-armor-src.webp")
    for ci, (cx0, cx1) in enumerate(ACOL):
        for nm, y0, y1 in AROW:
            im = cut_dark(rgb, bg, D, (cx0 - 6, y0, cx1 + 6, y1))
            prev.append(save_icon(im, "ic_" + SETS[ci] + "_" + nm))
    a = np.asarray(Image.open(os.path.join(ROOT, "assets-src", "items-z19-sky-mats-src.webp")).convert("RGBA")).astype(float)
    al = a[..., 3:] / 255
    C = a[..., :3] * al + 255 * (1 - al)
    for r, row in enumerate(MATS):
        for c, id_ in enumerate(row):
            im = cut_mat(C, (MCOL[c][0], MROW[r][0], MCOL[c][1], MROW[r][1]))
            prev.append(save_icon(im, "ic_" + id_))
    if os.environ.get("SKY_PREV"):
        S = 64
        n = len(prev)
        sheet = Image.new("RGBA", (S * 12, S * ((n + 11) // 12)), (60, 70, 60, 255))
        for i, p in enumerate(prev):
            q = min(S / p.width, S / p.height, 1.5)
            pp = p.resize((max(1, int(p.width * q)), max(1, int(p.height * q))), Image.NEAREST)
            sheet.alpha_composite(pp, ((i % 12) * S + (S - pp.width) // 2, (i // 12) * S + (S - pp.height) // 2))
        sheet.save(os.environ["SKY_PREV"])
    print("ok", len(prev))


if __name__ == "__main__":
    main()
