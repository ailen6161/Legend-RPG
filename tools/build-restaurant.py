"""음식점 배경을 플레이어 크기에 맞게 만든다.
원본 assets-src/restbg-orig.webp(1152x832, 가구가 그림에 포함)를 0.55배(634x458)로 줄이고,
바 뒤에 그려져 있던 주인 머리는 지운다(주인은 img/rest_owner.png로 따로 그려 바 위로 보이게 함).
2026.12.27: 거울처럼 접힌 마름모 무늬가 되풀이되던 마루를 널빤지 마루로 바꿈 (가구만 골라 내서 새 마루 위에 다시 얹음)
실행: python3 tools/build-restaurant.py"""
from PIL import Image
import numpy as np
from scipy import ndimage
import importlib.util, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = Image.open(os.path.join(ROOT, "assets-src/restbg-orig.webp")).convert("RGB")
# 주인 머리(548~600, 219~248)를 바로 위 바닥 무늬로 덮음
patch = src.crop((546, 189, 602, 219))
src.paste(patch, (546, 219))
small = src.resize((634, 458), Image.LANCZOS)  # 원본의 0.55배 (0.5배는 너무 작다는 피드백)


def planks(src, small):
    """원본 마루는 190칸마다 똑같음 → 되풀이 무늬와 다른 곳 = 가구"""
    X0, Y0, X1, Y1, N = 48, 140, 1104, 784, 190
    f = np.asarray(src).astype(np.float32)[Y0:Y1, X0:X1]
    h, w = f.shape[:2]
    t = np.median(np.stack([f[y : y + N, x : x + N] for y in range(0, h - N + 1, N) for x in range(0, w - N + 1, N)]), 0)
    d = np.abs(f - t[np.arange(h) % N][:, np.arange(w) % N]).mean(-1)
    m = ndimage.binary_closing(np.pad(d > 13, 8), iterations=4)[8:-8, 8:-8]
    bar = np.zeros_like(m)
    bar[:108, 390:666] = True  # 바 안쪽은 마루
    m[bar] = False
    m[: 220, 332:726] |= ~bar[: 220, 332:726]
    m[560:, 416:641] = True  # 문 앞 돌바닥
    m = ndimage.binary_fill_holes(m) & ~bar
    m = ndimage.binary_opening(m, iterations=2)
    lb, n = ndimage.label(m)
    m = np.isin(lb, 1 + np.nonzero(ndimage.sum(m, lb, range(1, n + 1)) > 240)[0])
    k = np.zeros((832, 1152), np.uint8)
    k[Y0:Y1, X0:X1] = m * 255
    k = np.asarray(Image.fromarray(k).resize((634, 458), Image.BOX)) > 128
    fl = np.zeros((458, 634), bool)
    fl[round(Y0 * 0.5505) : round(Y1 * 0.5505), round(X0 * 0.5503) : round(X1 * 0.5503)] = True
    sp = importlib.util.spec_from_file_location("br", os.path.join(ROOT, "tools", "build-boss-rooms.py"))
    br = importlib.util.module_from_spec(sp)
    sp.loader.exec_module(br)
    br.SIZE["r"], br.M = (634, 458), 0
    br.setup("r")
    s = br.Room("r", 983)
    wd = br.L.quilt([br.tex("df_wl_bg.webp", (700, 560, 1100, 740))], s.rs, ps=96, ov=22)
    s.can[:] = np.clip(wd * np.array((1.56, 1.36, 1.1)) + 6, 0, 255)
    s.can *= (1 + np.round((s.n(150) * 0.5 + s.n(40, 0.3)) * 3)[..., None] / 3 * 0.06)
    br.carpet(s, 238, 262, 396, 346, (112, 34, 38), (196, 156, 90), False)
    for x in range(240, 395, 3):  # 깔개 술
        for y in (258, 259, 260, 261, 346, 347, 348, 349):
            s.can[y, x] = np.array((196, 156, 90)) * (0.9 if y < 300 else 0.75)
    ob = k & fl
    for i in range(1, 6):
        q = br.L.shift(ob, 1, i) & ~ob
        s.can[q] *= 0.9
    e = ndimage.distance_transform_edt(fl)
    s.can[(e < 8) & fl] *= 0.8
    s.can[(np.arange(458)[:, None] < 92) & fl] *= 0.72
    d = np.hypot(br.XX - 317, (br.YY - 86) * 1.2)
    s.can += (np.clip(1 - d / 150, 0, 1) ** 1.4 * 0.24)[..., None] * np.array((255, 150, 60), np.float32)
    o = np.asarray(small).astype(np.float32).copy()
    q = fl & ~k
    o[q] = s.can[q]
    return Image.fromarray(np.clip(o, 0, 255).astype(np.uint8))


small = planks(src, small)
small.save(os.path.join(ROOT, "img/restbg.webp"), quality=92)

# 주인: brak_front에서 지팡이 윗부분을 지우고 사용 (아래쪽은 바에 가려짐)
o = Image.open(os.path.join(ROOT, "img/brak_front.png")).convert("RGBA")
px = o.load()
for y in range(0, 16):
    for x in range(0, 10):
        px[x, y] = (0, 0, 0, 0)
o.save(os.path.join(ROOT, "img/rest_owner.png"))
print("restbg.webp 634x458, rest_owner.png 저장")
