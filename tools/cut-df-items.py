"""산 · 바다 장비·재료 그림 자르기 (유저 그림 2026.12.20, 바탕은 유저가 지워서 투명)
 assets-src/items-z23-df-weapons-src.webp : 위 줄 광산 강철 · 설인 모피 · 산호 껍질 · 해적 선장 / 아래 줄 해파리 비단 · 인어 비늘 · 심해 아귀 · 신전 기사
                                            칸마다 대검 · 활 · 지팡이 · 단검 (아래 줄 셋은 위에 둥근 홀 그림이 하나 더)
 assets-src/items-z20-df-rods-src.png     : 해적 선장 홀 · 신전 기사 홀 (시트에 빠져서 따로 그림)
 assets-src/items-z21-df-armor-src.webp   : 14칸 × 8줄 (머리 · 머리 · 몸 · 머리/몸 · 머리/몸 · 발 · 반지 · 목걸이), 몬스터마다 1~2칸
 assets-src/items-z22-df-mats-src.webp    : 9칸 × 5줄, 세 개씩 묶음
 천둥 그리핀(mf)은 재료만 있음 → 장비는 그림 없이 등급 색 칸.
 무기 → img/wp_<id>.png (cut-zone-items.py와 같은 크기, 손잡이 왼쪽 가로, 활은 시위 위) · 나머지 → img/ic_<id>.png (40px 안)
 미리보기: DF_PREV=파일.png"""
from PIL import Image
import numpy as np
from scipy import ndimage
import os, sys, importlib.util

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("czi", os.path.join(ROOT, "tools", "cut-zone-items.py"))
czi = importlib.util.module_from_spec(spec)
spec.loader.exec_module(czi)
SRC = os.path.join(ROOT, "assets-src")
OUT = os.path.join(ROOT, "img")


def load(name):
    return Image.open(os.path.join(SRC, name)).convert("RGBA")


def blobs(im, grow):
    """시트의 그림 덩어리 상자들 (조금 불려서 떨어진 조각·물방울을 같이 묶음)"""
    a = np.asarray(im)
    m = a[..., 3] > 40
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=grow))
    out = []
    for i, s in enumerate(ndimage.find_objects(lab)):
        if ((lab[s] == i + 1) & m[s]).sum() >= 60:
            out.append((s[1].start, s[0].start, s[1].stop, s[0].stop, i + 1))
    return out, lab


def piece(im, lab, b):
    """상자 안에서 그 덩어리(라벨)만 남김 → 옆 그림이 상자에 걸려도 안 섞임"""
    x0, y0, x1, y1, li = b
    a = np.asarray(im)[y0:y1, x0:x1].copy()
    a[..., 3] = np.where(lab[y0:y1, x0:x1] == li, a[..., 3], 0)
    return czi.tight(Image.fromarray(a, "RGBA"))


def grid(bs, nr, nc):
    """덩어리 가운데로 줄·칸 번호 매기기"""
    cy = np.array([(b[1] + b[3]) / 2 for b in bs])
    cx = np.array([(b[0] + b[2]) / 2 for b in bs])
    ry = np.sort(cy)
    rows = [ry[int((i + 0.5) * len(ry) / nr)] for i in range(nr)]
    cxs = np.sort(cx)
    cols = [cxs[int((i + 0.5) * len(cxs) / nc)] for i in range(nc)]
    G = {}
    for b, y, x in zip(bs, cy, cx):
        r = int(np.argmin([abs(y - v) for v in rows]))
        c = int(np.argmin([abs(x - v) for v in cols]))
        assert (r, c) not in G, ("칸 겹침", r, c)
        G[(r, c)] = b
    assert len(G) == nr * nc, len(G)
    return G


def unchecker(im, cell=6):
    """바탕 체크무늬가 빛 속에 구워진 곳(심해 아귀 미끼의 빛): 밝고 색이 옅은 픽셀만 골라
    체크 칸 두 개 크기 창으로 평균 → 무늬가 사라지고 고른 빛으로"""
    a = np.asarray(im).astype(float)
    rgb = a[..., :3]
    lum = rgb.mean(2)
    chroma = rgb.max(2) - rgb.min(2)
    m = (a[..., 3] > 0) & (lum > 140) & (chroma < 70)
    w = cell * 2 + 1
    mf = m.astype(float)
    den = ndimage.uniform_filter(mf, w)
    out = a.copy()
    for c in range(3):
        num = ndimage.uniform_filter(rgb[..., c] * mf, w)
        out[..., c] = np.where(m & (den > 0), num / np.maximum(den, 1e-6), rgb[..., c])
    return Image.fromarray(out.round().clip(0, 255).astype(np.uint8), "RGBA")


CLEAN = {"ic_oa_m2"}


def decheck(im):
    """바탕 체크무늬(색이 옅은 회색 칸)가 그림 안에 구워진 곳: 바깥 투명과 이어진 옅은 회색만 지움 → 번개(아주 밝음)·깃털(색 진함)은 남음"""
    a = np.asarray(im).astype(int).copy()
    rgb = a[..., :3]
    lum = rgb.mean(2)
    chroma = rgb.max(2) - rgb.min(2)
    C = (a[..., 3] > 0) & (chroma < 60) & (lum > 80) & (lum < 230)
    out = a[..., 3] < 40
    lab, n = ndimage.label(C | out)
    keep = list(set(np.unique(lab[out])) - {0})
    a[..., 3] = np.where(np.isin(lab, keep) & C, 0, a[..., 3])
    return czi.tight(Image.fromarray(a.astype(np.uint8), "RGBA"))


def save_icon(im, name):
    if name in CLEAN:
        im = unchecker(im)
    q = min(czi.ICON / im.width, czi.ICON / im.height)
    out = czi.shrink(im, max(1, round(im.width * q)), max(1, round(im.height * q)))
    out.save(os.path.join(OUT, name + ".png"))
    return out


def save_weapon(im, name, kind):
    if kind == "orb":  # 둥근 홀 그림(해파리·조개·아귀 머리): 돌리지 않음
        o, L = im, 34
        q = min(L / o.width, L / o.height)
    else:
        o = czi.tight(czi.orient(im, kind))
        q = min(czi.WLEN / o.width, czi.WMAXH / o.height)
    out = czi.shrink(o, max(1, round(o.width * q)), max(1, round(o.height * q)))
    if kind == "orb" and out.width < out.height:  # 가방은 무기 그림 폭을 고정해서 세로로 긴 그림은 칸을 넘음 → 정사각 판 가운데
        sq = Image.new("RGBA", (out.height, out.height))
        sq.alpha_composite(out, ((out.height - out.width) // 2, 0))
        out = sq
    out.save(os.path.join(OUT, "wp_" + name + ".png"))
    return out


# 무기 시트: 위·아래 줄, 왼쪽부터 덩어리 순서 (x 순서) → [접두사, 대검, 활, 지팡이, 단검, (둥근 홀)]
WTOP = ["mg", "my", "oc", "op"]
WBOT = ["oj", "om", "oa", "ot"]
# 방어구: 몬스터 → 쓸 칸 (0부터) · 부위별 [줄, 칸] 바꾸기
ACOL = {"mg": 0, "my": 2, "oc": 4, "op": 6, "oj": 7, "om": 9, "oa": 10, "ot": 12}
AROW = {"head": 0, "body": 2, "feet": 5, "ring": 6, "neck": 7}
AFIX = {("oj", "body"): (2, 8)}  # 해파리 칸 몸 그림은 해파리 모양이라 옆 칸 옷 그림
# 재료: 접두사 → (줄, 첫 칸)
MATS = {"mg": (0, 0), "my": (1, 0), "mf": (2, 0), "oc": (3, 0), "op": (2, 3), "om": (3, 3), "ot": (4, 3), "oj": (2, 6), "oa": (3, 6)}

# 보스 장비 상자 (원본 1125×750 좌표) · 무기 돌리기 (대검 손잡이 오른쪽 위 → tr, 단검 손잡이 왼쪽 아래 → bl, 홀·지팡이 세로 → b, 활 시위 오른쪽 → bow)
_W = [("sword", (0, 395, 185, 580), "tr"), ("bow", (155, 395, 285, 580), "bow"), ("dagger", (285, 395, 380, 580), "bl"),
      ("rod", (380, 390, 468, 580), "b"), ("staff", (468, 390, 563, 580), "b")]
_A = [("head", (0, 556, 138, 672)), ("body", (138, 556, 272, 672)), ("feet", (272, 556, 384, 672)), ("ring", (384, 556, 462, 672)), ("neck", (462, 556, 563, 672))]
BOSS_BOX = {
    "fz": _W + [(n, b, None) for n, b in _A] + [("m1", (150, 672, 240, 750), None), ("m2", (0, 672, 150, 750), None), ("m3", (360, 672, 500, 750), None)],
    "ab": [(n, (b[0] + 563, b[1], min(1125, b[2] + 563), b[3]), k) for n, b, k in _W] + [(n, (b[0] + 563, b[1], min(1125, b[2] + 563), b[3]), None) for n, b in _A]
    + [("m1", (563, 672, 700, 750), None), ("m2", (700, 672, 840, 750), None), ("m3", (840, 672, 1125, 750), None)],
}


def main():
    prev = []
    im = load("items-z23-df-weapons-src.webp")
    bs, lab = blobs(im, 3)
    H = im.height
    for row, keys in ((0, WTOP), (1, WBOT)):
        rb = [b for b in bs if ((b[1] + b[3]) / 2 > H / 2) == bool(row)]
        tall = sorted([b for b in rb if b[3] - b[1] > 120], key=lambda b: b[0])  # 무기 (긴 그림)
        orbs = sorted([b for b in rb if b[3] - b[1] <= 120], key=lambda b: b[0])  # 둥근 홀 (짧은 그림)
        # 해적 칸은 삼지창과 단검이 사슬로 붙어 있어 한 덩어리 → 따로 나눔
        groups = []
        i = 0
        for k in keys:
            n = 4 if not (row == 0 and k == "op") else 3
            groups.append((k, tall[i:i + n]))
            i += n
        assert i == len(tall), (row, i, len(tall))
        for k, g in groups:
            if k == "op":
                sw, bw, both = g
                ims = [piece(im, lab, sw), piece(im, lab, bw)]
                st, dg = split_op(im, lab, both)
                ims += [st, dg]
            else:
                ims = [piece(im, lab, b) for b in g]
            for nm, p, kind in zip(["sword", "bow", "staff", "dagger"], ims, ["b", "b", "b", "b"]):
                prev.append(save_weapon(p, k + "_" + nm, kind))
            if k in ("mg", "my", "oc"):  # 홀 그림이 없어 지팡이를 같이 씀 (용암 슬라임처럼)
                prev.append(save_weapon(ims[2], k + "_rod", "b"))
        for k, b in zip(["oj", "om", "oa"], orbs):
            prev.append(save_weapon(piece(im, lab, b), k + "_rod", "orb"))
    im = load("items-z20-df-rods-src.png")
    bs, lab = blobs(im, 3)
    bs.sort(key=lambda b: b[0])
    for k, b in zip(["op", "ot"], bs):
        prev.append(save_weapon(piece(im, lab, b), k + "_rod", "bl"))
    im = load("items-z21-df-armor-src.webp")
    bs, lab = blobs(im, 2)
    G = grid(bs, 8, 14)
    for k, c in ACOL.items():
        for nm, r in AROW.items():
            rr, cc = AFIX.get((k, nm), (r, c))
            prev.append(save_icon(piece(im, lab, G[(rr, cc)]), "ic_" + k + "_" + nm))
    im = load("items-z22-df-mats-src.webp")
    bs, lab = blobs(im, 3)
    G = grid(bs, 5, 9)
    for k, (r, c0) in MATS.items():
        for j in range(3):
            prev.append(save_icon(piece(im, lab, G[(r, c0 + j)]), "ic_" + k + "_m" + str(j + 1)))
    # 천둥 그리핀(따로 그림): 윗줄 대검 · 단검 · 활 · 홀(힐러, 그리핀 구슬) · 지팡이(마법사) / 아랫줄 투구 · 갑옷 · 장화 · 반지 · 목걸이
    # 지팡이 머리 · 목걸이 펜던트 뒤에 바탕 체크무늬가 남아 있어 `decheck`로 바깥과 이어진 회색 칸을 지움
    im = load("items-z24-df-griff-src.webp")
    bs, lab = blobs(im, 3)
    top = sorted([b for b in bs if b[1] < 380], key=lambda b: b[0])
    bot = sorted([b for b in bs if b[1] >= 380 and (b[2] - b[0]) * (b[3] - b[1]) > 3000], key=lambda b: b[0])
    assert len(top) == 5 and len(bot) == 5, (len(top), len(bot))
    for nm, b, kind in zip(["sword", "dagger", "bow", "rod", "staff"], top, ["bl", "bl", "r-45", "bl", "bl"]):
        p = piece(im, lab, b)
        if nm == "staff":
            p = decheck(p)
        prev.append(save_weapon(p, "mf_" + nm, kind))
    for nm, b in zip(["head", "body", "feet", "ring", "neck"], bot):
        x0, y0, x1, y1, li = b
        p = czi.tight(im.crop((x0, y0, x1, y1)))  # 반지 둘레 번개 조각까지 같이
        if nm == "neck":
            p = decheck(p)
        prev.append(save_icon(p, "ic_mf_" + nm))
    # 보스 신화 장비(items-z25-df-boss-src): 왼쪽 = 서리 거인왕(fz 빙하 군주), 오른쪽 = 크라켄(ab 심연 지배자), 위·아래 두 벌 중 아래 벌을 씀
    # 크라켄 아래 벌은 방어구와 재료가 붙어 있어 덩어리를 작게(grow 1) 잡고 상자 안에 가운데가 든 덩어리를 모음
    im = load("items-z25-df-boss-src.webp")
    for k, grow in (("fz", 1), ("ab", 0)):
        if grow:
            bs, lab = blobs(im, grow)
        else:  # 크라켄 몸통 · 먹물 주머니는 1px만 불려도 붙음 → 불리지 않고 작은 반짝이 조각까지 모두
            lab, n = ndimage.label(np.asarray(im)[..., 3] > 40)
            bs = [(s[1].start, s[0].start, s[1].stop, s[0].stop, i + 1) for i, s in enumerate(ndimage.find_objects(lab))]
        for nm, box, kind in BOSS_BOX[k]:
            x0, y0, x1, y1 = box
            sel = [b[4] for b in bs if x0 <= (b[0] + b[2]) / 2 < x1 and y0 <= (b[1] + b[3]) / 2 < y1]
            assert sel, (k, nm)
            a = np.asarray(im).copy()
            a[..., 3] = np.where(np.isin(lab, sel), a[..., 3], 0)
            p = czi.tight(Image.fromarray(a, "RGBA"))
            if kind:
                prev.append(save_weapon(p, k + "_" + nm, kind))
            else:
                prev.append(save_icon(p, "ic_" + k + "_" + nm))
    if os.environ.get("DF_PREV"):
        S = 72
        n = len(prev)
        sheet = Image.new("RGBA", (S * 13, S * ((n + 12) // 13)), (205, 180, 140, 255))
        for i, p in enumerate(prev):
            q = min(S / p.width, S / p.height, 1.6)
            pp = p.resize((max(1, int(p.width * q)), max(1, int(p.height * q))), Image.NEAREST)
            sheet.alpha_composite(pp, ((i % 13) * S + (S - pp.width) // 2, (i // 13) * S + (S - pp.height) // 2))
        sheet.save(os.environ["DF_PREV"])
    print("ok", len(prev))


def split_op(im, lab, b):
    """해적 칸 삼지창(왼쪽, 사슬 포함) + 휜 단검(오른쪽)이 삼지창 빛에서 붙은 덩어리를 나눔:
    진한 곳(알파 > 120)만 보면 두 덩어리 → 나머지 옅은 빛·사슬 픽셀은 더 가까운 쪽에 붙임"""
    x0, y0, x1, y1, li = b
    a = np.asarray(im)[y0:y1, x0:x1].copy()
    m = (lab[y0:y1, x0:x1] == li) & (a[..., 3] > 0)
    core, n = ndimage.label(m & (a[..., 3] > 120))
    sz = ndimage.sum(np.ones_like(core), core, range(1, n + 1))
    big = np.argsort(sz)[::-1][:2] + 1
    xs = [np.nonzero(core == k)[1].mean() for k in big]
    st_k, dg_k = (big[0], big[1]) if xs[0] < xs[1] else (big[1], big[0])
    d_st = ndimage.distance_transform_edt(core != st_k)
    d_dg = ndimage.distance_transform_edt(core != dg_k)
    st = a.copy()
    dg = a.copy()
    st[..., 3] = np.where(m & (d_st <= d_dg), a[..., 3], 0)
    dg[..., 3] = np.where(m & (d_st > d_dg), a[..., 3], 0)
    return czi.tight(Image.fromarray(st, "RGBA")), czi.tight(Image.fromarray(dg, "RGBA"))


if __name__ == "__main__":
    main()
