"""천상의 용 보스 시트(assets-src/sky-boss-dragon-src.webp, 1536×1024, 짙은 남색 바탕)를 잘라 img/sd_<이름>.png로 저장.
바탕은 투명이 아니라서: 어두운 칸들로 바탕 색을 추정(16px 칸 중앙값 → 부드럽게)하고 그 색과의 차이로 그림을 가름.
 - 몸 그림('b'): 차이 > TH 인 곳 중 상자 안 가장 큰 덩어리(+ 가까운 조각) → 불투명. 시트는 왼쪽을 봐서 좌우 반전(오른쪽을 봄).
 - 이펙트('e'): 그림 - 바탕(빛만 남김)을 알파로 → 게임에서 'lighter'(더하기)로 그리면 빛나는 그대로.
표 F: 이름 → (x0, y0, x1, y1, 종류, 배율). 배율은 몸 기준 배율(SC)에 곱함."""
from PIL import Image
import numpy as np
from scipy import ndimage
import os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TH = 70
SC = 1.25  # 서 있는 그림(높이 약 165) → 약 206px
# prettier-ignore
F = {
    "i0": (425, 18, 622, 188, "b"), "i1": (628, 22, 812, 188, "b"), "i2": (815, 18, 1006, 192, "b"),
    "fly0": (1003, 22, 1362, 192, "b"), "fly1": (835, 192, 1082, 348, "b"), "fly2": (1262, 200, 1518, 348, "b"),
    "m0": (443, 192, 632, 348, "b"), "m1": (633, 192, 832, 348, "b"), "m2": (1078, 196, 1266, 352, "b"), "m3": (13, 575, 205, 708, "b"),
    "roar": (1352, 12, 1532, 194, "b"), "low": (183, 435, 380, 540, "b"), "crouch": (8, 428, 172, 558, "b"),
    "cast": (563, 378, 812, 540, "b"), "hurt": (222, 556, 402, 708, "b"), "guard": (1145, 556, 1335, 708, "b"),
    "beamb": (1330, 368, 1532, 545, "b"),
    "dead0": (8, 885, 262, 1008, "b"), "dead1": (262, 882, 528, 1012, "b"), "dead2": (528, 892, 802, 1012, "b"),
    "slash": (396, 375, 566, 548, "e", 1.0), "spin": (845, 365, 1088, 548, "e", 1.0), "beam": (1190, 405, 1345, 485, "e", 1.0),
    "orb": (400, 562, 582, 712, "e", 0.9), "dive": (583, 560, 768, 708, "e", 1.0), "seal1": (765, 558, 948, 708, "e", 1.0),
    "cres": (958, 562, 1142, 712, "e", 1.0), "pill1": (1338, 535, 1532, 708, "e", 1.0),
    "seal": (28, 715, 392, 885, "e", 1.0), "pill2": (402, 695, 642, 885, "e", 1.0), "ring": (655, 715, 865, 885, "e", 1.0),
    "spike": (878, 700, 1012, 885, "e", 0.8), "dome": (1012, 700, 1242, 885, "e", 1.0), "pill3": (1240, 750, 1312, 880, "e", 1.0),
    "crown": (1316, 700, 1534, 888, "e", 1.0), "rubble": (800, 890, 1072, 1004, "e", 1.0),
}

im = np.asarray(Image.open(os.path.join(ROOT, "assets-src", "sky-boss-dragon-src.webp")).convert("RGB")).astype(float)
H, W, _ = im.shape
L = im.mean(2)
bgm = L < 75
small = np.full((H // 16, W // 16, 3), np.nan)
for y in range(H // 16):
    for x in range(W // 16):
        m = bgm[y * 16:y * 16 + 16, x * 16:x * 16 + 16]
        if m.sum() > 20:
            small[y, x] = np.median(im[y * 16:y * 16 + 16, x * 16:x * 16 + 16][m], axis=0)
for c in range(3):
    a = small[..., c]
    idx = ndimage.distance_transform_edt(np.isnan(a), return_distances=False, return_indices=True)
    small[..., c] = a[tuple(idx)]
bg = np.asarray(Image.fromarray(small.clip(0, 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)).astype(float)
bg = ndimage.uniform_filter(bg, (9, 9, 1))
D = np.sqrt(((im - bg) ** 2).sum(2))


def body(x0, y0, x1, y1):
    d = D[y0:y1, x0:x1]
    m = d > TH
    m = ndimage.binary_opening(m, iterations=1)
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=3))
    if n > 1:
        sz = ndimage.sum(m, lab, range(1, n + 1))
        keep = [i + 1 for i in range(n) if sz[i] >= sz.max() * 0.06]
        m &= np.isin(lab, keep)
    m = ndimage.binary_closing(m, iterations=1)
    holes, hn = ndimage.label(ndimage.binary_fill_holes(m) & ~m)  # 작은 구멍(몸 안 어두운 선)만 메움, 날개·몸 사이 큰 바탕은 그대로
    if hn:
        hs = ndimage.sum(np.ones_like(m), holes, range(1, hn + 1))
        m |= np.isin(holes, [i + 1 for i in range(hn) if hs[i] < 220])
    rgb = im[y0:y1, x0:x1]
    a = np.where(m, 255, 0)
    out = Image.fromarray(np.dstack([rgb, a]).clip(0, 255).astype(np.uint8), "RGBA")
    return out.crop(out.getchannel("A").getbbox()).transpose(Image.FLIP_LEFT_RIGHT)


def effect(x0, y0, x1, y1):
    """빛 이펙트: 차이로 알파(0~1)를 정하고, 바탕 위에 섞인 색을 되돌려(un-blend) 원래 색을 얻음"""
    al = np.clip((D[y0:y1, x0:x1] - 20) / 100, 0, 1)
    b0 = bg[y0:y1, x0:x1]
    rgb = np.where(al[..., None] > 0.02, (im[y0:y1, x0:x1] - b0 * (1 - al[..., None])) / np.maximum(al[..., None], 0.02), 0)
    a = al * 255
    out = Image.fromarray(np.dstack([rgb.clip(0, 255), a]).astype(np.uint8), "RGBA")
    bb = Image.fromarray((a > 30).astype(np.uint8) * 255).getbbox()
    return out.crop(bb).transpose(Image.FLIP_LEFT_RIGHT)


only = sys.argv[1:]
for name, b in F.items():
    if only and name not in only:
        continue
    o = body(*b[:4]) if b[4] == "b" else effect(*b[:4])
    s = SC * (b[5] if len(b) > 5 else 1)
    o = o.resize((max(2, round(o.width * s)), max(2, round(o.height * s))), Image.BOX if s < 1 else Image.NEAREST)
    if b[4] == "b":
        q = np.asarray(o).copy()
        q[..., 3] = np.where(q[..., 3] >= 128, 255, 0)
        o = Image.fromarray(q)
    o.save(os.path.join(ROOT, "img", "sd_%s.png" % name))
    print(name, o.size)

# ---- 아이콘 (입장 재료 5종 + 보스 전리품): img/ic_skk_<섬>.png · img/ic_sd_gem.png (40px 안) ----
def icon_fit(o, n=40):
    s = min(n / o.width, n / o.height)
    return o.resize((max(1, round(o.width * s)), max(1, round(o.height * s))), Image.LANCZOS)


if not only or "icons" in only:
    I = os.path.join(ROOT, "img")
    for k in ["sh", "st", "sc"]:  # 하피 깃털 · 트렌트 나뭇잎 · 구름 정령 공기 구슬 = 몬스터 투사체 그림
        icon_fit(Image.open(os.path.join(I, "lv_%s_proj.png" % k)).convert("RGBA")).save(os.path.join(I, "ic_skk_%s.png" % k))
    wind = Image.open(os.path.join(ROOT, "assets-src", "sky-m-wind-src.webp")).convert("RGBA")
    icon_fit(wind.crop((821, 670, 875, 728))).save(os.path.join(I, "ic_skk_sv.png"))  # 바람 정령 시트 아이콘 줄 첫 칸
    wy = Image.open(os.path.join(ROOT, "assets-src", "sky-m-wyrm-clean.png")).convert("RGBA")
    icon_fit(wy.crop((1119, 905, 1187, 972))).save(os.path.join(I, "ic_skk_sy.png"))  # 아기 수정 용 시트 아이콘 줄 첫 칸(수정)
    bs = Image.open(os.path.join(ROOT, "assets-src", "sky-boss-dragon-src.webp")).convert("RGBA")
    icon_fit(bs.crop((1078, 916, 1155, 996))).save(os.path.join(I, "ic_sd_gem.png"))  # 보스 시트 아이콘 줄 첫 칸(별)
    print("icons")
