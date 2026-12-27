"""새 차원(거꾸로 된 숲 · 별빛 도서관) 장비 그림 자르기 (유저 그림 2026.12.24, 투명 바탕, 한 세트 = 두 줄).
윗줄: 대검 · 활 · 지팡이 · 단검 · 낫 · 투구 · 갑옷 / 아랫줄: 신발 · 반지 · 목걸이 · 재료 1·2·3
python3 tools/cut-nd-items.py [세트…] [미리보기.png] → img/wp_<id>.png · img/ic_<id>.png · img/wp_nc_<몬스터>.png · img/ic_nc_<몬스터>.png"""
import importlib, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
czi = importlib.import_module("cut-zone-items")
cdi = importlib.import_module("cut-df-items")
OUT = cdi.OUT
G = "items-z%s-src.webp"
# 칸 가운데 x (일곱 칸)
CX = [125, 345, 570, 775, 995, 1205, 1420]
# 접두사: 시트, 윗줄 y, 아랫줄 y, 몬스터, {무기: 손잡이 방향}, 낫 기울기(시계 방향으로 돌릴 각도)
#   b 끝이 위 · r90 끝이 아래 · tr 손잡이 오른쪽 위 · bl 손잡이 왼쪽 아래 · 활은 시위가 위로 가게 r<각도>
SETS = {
    "fs": ("28-fr-gear1", 105, 280, "fspore", dict(sword="b", bow="r107", staff="b", dagger="tr"), 92),
    "fv": ("28-fr-gear1", 450, 610, "fvine", dict(sword="r90", bow="r108", staff="b", dagger="tr"), 92),
    "fm": ("28-fr-gear1", 775, 940, "fmoth", dict(sword="b", bow="r103", staff="b", dagger="tr"), 92),
    "fg": ("30-fr-gear2b", 140, 365, "froot", dict(sword="b", bow="r96", staff="b", dagger="bl"), 96),
    # 세계수는 z29 아랫벌(하얀 가지 + 심장) → 뿌리 거인(z30 윗벌, 짙은 갈색)과 색이 달라 구별이 쉬움
    "yt": ("29-fr-gear2a", 610, 860, "ftree", dict(sword="b", bow="r90", staff="b", dagger="bl"), 94),
    # 2026.12.27 다섯 종 (사슴 · 전갈 · 마도서 · 표범 · 기사)
    "fd": ("33-nd3-gear1", 155, 405, "fstag", dict(sword="b", bow="r-82", staff="b", dagger="b"), 108),
    "fa": ("33-nd3-gear1", 640, 870, "fscorp", dict(sword="b", bow="r-88", staff="b", dagger="b"), 108),
    "wb": ("31-lb-gear1", 120, 315, "wgrim", dict(sword="r90", bow="r93", staff="b", dagger="b"), 109),
    "wi": ("34-nd3-gear2", 150, 400, "wpanther", dict(sword="b", bow="r-86", staff="b", dagger="b"), 108),
    "wk": ("34-nd3-gear2", 640, 865, "wknight", dict(sword="b", bow="r-88", staff="b", dagger="b"), 108),
    "wg": ("31-lb-gear1", 490, 665, "wghost", dict(sword="b", bow="r93", staff="b", dagger="b"), 109),
    "wo": ("31-lb-gear1", 820, 960, "wgolem", dict(sword="b", bow="r94", staff="b", dagger="b"), 109),
    "wl": ("32-lb-gear2", 145, 385, "wlibr", dict(sword="r90", bow="r90", staff="b", dagger="b"), 101),
    "kb": ("32-lb-gear2", 615, 825, "wbook", dict(sword="b", bow="r90", staff="b", dagger="b"), 97),
}
ROWS = {"30-fr-gear2b": [140, 365, 630, 880], "29-fr-gear2a": [145, 380, 610, 860], "31-lb-gear1": [120, 315, 490, 665, 820, 960]}
CUT = {"31-lb-gear1": 130}  # 지팡이와 목걸이가 옅은 번짐으로 붙어 있어 진한 곳만으로 나눔
R1 = ["sword", "bow", "staff", "dagger", "nc", "head", "body"]
R2 = ["feet", "ring", "neck", "m1", "m2", "m3"]
_C = {}


def sheet(n):
    """시트의 덩어리마다 가장 가까운 칸을 정해 둠 → 옆 칸 조각이 안 섞임 (떨어진 불꽃·별 조각은 가까운 칸에 붙음)"""
    if n not in _C:
        im = Image.open(os.path.join(cdi.SRC, G % n)).convert("RGBA")
        a = np.asarray(im)
        lab, k = ndimage.label(a[..., 3] > CUT.get(n, 40))
        ob = ndimage.find_objects(lab)
        _C[n] = (im, lab, ob, ndimage.sum(np.ones_like(lab), lab, range(1, k + 1)))
    return _C[n]


def cell(n, rows, r, c):
    im, lab, ob, sz = sheet(n)
    keep = []
    for i, s in enumerate(ob):
        if sz[i] < 12:
            continue
        y, x = (s[0].start + s[0].stop) / 2, (s[1].start + s[1].stop) / 2
        if int(np.argmin([abs(y - v) for v in rows])) == r and int(np.argmin([abs(x - v) for v in CX])) == c:
            keep.append(i + 1)
    a = np.asarray(im).copy()
    m = ndimage.binary_dilation(np.isin(lab, keep), iterations=2 if n in CUT else 1)
    a[..., 3] = np.where(m, a[..., 3], 0)
    return czi.tight(Image.fromarray(a, "RGBA"))


def main():
    prev = []
    only = [a for a in sys.argv[1:] if a in SETS]  # 세트 이름을 주면 그것만
    for k, (n, y1, y2, mob, kind, dg) in SETS.items():
        if only and k not in only:
            continue
        rows = ROWS.get(n) or sorted({v for s in SETS.values() if s[0] == n for v in s[1:3]})
        row = []
        for c, p in enumerate(R1):
            im = cell(n, rows, rows.index(y1), c)
            if p == "nc":  # 낫: 손잡이 왼쪽으로 눕히고 날이 위로
                o = czi.tight(im.rotate(-dg, expand=True, resample=Image.BICUBIC).transpose(Image.FLIP_TOP_BOTTOM))
                q = min(czi.WLEN / o.width, czi.WMAXH / o.height)
                w = czi.shrink(o, max(1, round(o.width * q)), max(1, round(o.height * q)))
                w.save(os.path.join(OUT, "wp_nc_" + mob + ".png"))
                row += [w, cdi.save_icon(im, "ic_nc_" + mob)]
            elif c < 5:
                row.append(cdi.save_weapon(im, k + "_" + p, kind[p]))
                row.append(cdi.save_icon(im, "ic_" + k + "_" + p))
            else:
                row.append(cdi.save_icon(im, "ic_" + k + "_" + p))
        for c, p in enumerate(R2):
            row.append(cdi.save_icon(cell(n, rows, rows.index(y2), c), "ic_" + k + "_" + p))
        prev.append(row)
        print(k, mob, len(row))
    if sys.argv[-1].endswith(".png"):
        s = 2
        P = Image.new("RGBA", (18 * 48 * s, len(prev) * 46 * s), (70, 78, 70, 255))
        for j, row in enumerate(prev):
            for i, w in enumerate(row):
                P.alpha_composite(w.resize((w.width * s, w.height * s), Image.NEAREST), (i * 48 * s + 4, j * 46 * s + 4))
        P.save(sys.argv[-1])


main()
