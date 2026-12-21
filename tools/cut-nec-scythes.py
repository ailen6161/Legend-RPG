"""네크로맨서 낫 (유저 그림 2026.12.21 assets-src/items-z27-nec-scythes-src.webp, 12칸 × 4줄, 투명 바탕).
칸마다 덩어리(빛 조각 포함, 가운데가 그 칸에 있는 것)를 모아 → 손잡이 왼쪽 · 날 위로 눕혀 img/wp_<id>.png + img/ic_<id>.png.
어느 칸이 어느 사냥터인지는 아래 표 CELL (줄, 칸) — js/necro.js NEC_W와 같은 id."""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, os.path.dirname(__file__))
import importlib

czi = importlib.import_module("cut-zone-items")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets-src", "items-z27-nec-scythes-src.webp")
OUT = os.path.join(ROOT, "img")
# id: (줄, 칸)
CELL = {
    "slime": (0, 0), "bslime": (0, 1), "rslime": (0, 2), "goblin": (0, 3), "gknife": (0, 4), "orc": (0, 5),
    "skel": (0, 6), "archer": (0, 7), "sgiant": (0, 8), "golem1": (0, 9), "golem2": (0, 10), "golem3": (0, 11),
    "lslime": (1, 0), "lhound": (1, 1), "lbeast": (1, 2), "lgolem": (1, 3), "lgarg": (1, 4), "lreaper": (1, 5),
    "ldr": (1, 6), "mspider": (1, 7), "myeti": (1, 8), "mgriff": (1, 9), "migiant": (1, 11),
    "ocrab": (2, 0), "ojelly": (2, 1), "opirate": (2, 2), "omaid": (2, 3), "oangler": (2, 4), "otrident": (2, 5),
    "okraken": (2, 6),
    "scloud": (3, 0), "sharpy": (3, 1), "streant": (3, 2), "swind": (3, 3), "sangel": (3, 4), "swyrm": (3, 5),
    "sdr": (3, 8),
    # 그림이 없는 산 3곳: 비슷한 칸을 빌려 씀 (바위 멧돼지 = 화강암 · 산양 수인 = 바위 뿔 · 고블린 광부 = 쓰지 않은 하얀 깃 낫 대신 칼잡이 강철)
    "mboar": (0, 9), "mgoat": (1, 2), "mminer": (0, 4),
}


def main():
    sh = Image.open(SRC).convert("RGBA")
    a = np.asarray(sh).copy()
    H, W = a.shape[:2]
    cw, chh = W / 12, H / 4
    lab, n = ndimage.label(a[..., 3] > 12)
    cm = ndimage.center_of_mass(np.ones_like(lab), lab, range(1, n + 1))
    cells = {}
    for i, (y, x) in enumerate(cm):
        cells.setdefault((int(y // chh), int(x // cw)), []).append(i + 1)
    prev = []
    for k, (r, c) in CELL.items():
        m = np.isin(lab, cells.get((r, c), []))
        b = a.copy()
        b[..., 3] = np.where(m, b[..., 3], 0)
        im = czi.tight(Image.fromarray(b, "RGBA"))
        # 손잡이가 왼쪽 아래 → 시계 방향 45도로 눕히면 손잡이 왼쪽, 날은 아래 → 위아래 뒤집어 날이 위로
        o = czi.tight(im.rotate(-45, expand=True, resample=Image.BICUBIC).transpose(Image.FLIP_TOP_BOTTOM))
        q = min(czi.WLEN / o.width, czi.WMAXH / o.height)
        w = czi.shrink(o, max(1, round(o.width * q)), max(1, round(o.height * q)))
        w.save(os.path.join(OUT, "wp_nc_" + k + ".png"))
        qi = min(czi.ICON / im.width, czi.ICON / im.height)
        czi.shrink(im, max(1, round(im.width * qi)), max(1, round(im.height * qi))).save(
            os.path.join(OUT, "ic_nc_" + k + ".png"))
        prev.append(w)
    if os.environ.get("NEC_PREV"):
        s = 3
        P = Image.new("RGBA", (12 * 50 * s, ((len(prev) + 11) // 12) * 40 * s), (60, 70, 60, 255))
        for i, w in enumerate(prev):
            P.alpha_composite(w.resize((w.width * s, w.height * s), Image.NEAREST), ((i % 12) * 50 * s, (i // 12) * 40 * s))
        P.save(os.environ["NEC_PREV"])
    print(len(prev), "개")


main()
