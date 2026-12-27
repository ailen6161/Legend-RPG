#!/usr/bin/env python3
"""UI 그림 자르기 (유저 그림 2026.12.27, 요청 글 = docs/town-ui-brief.md UI 1~6) → img/u4_*.png
  창 틀 · 말상자 · 이름판 · 단추는 9조각(border-image)으로 늘려 쓰게 모서리만 살리고 옆면은 고르게 편다(늘려도 무늬가 안 번짐).
  그림 한 점 = 화면 한 칸. 창은 화면에서 2배(모서리 32칸)로 그림.
실행: python3 tools/cut-ui3.py [--pv 폴더]"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, *p)
OUT = {}


def load(f):
    return np.asarray(Image.open(A("assets-src", f + "-src.webp")).convert("RGBA")).copy()


def cut(a, box, size, n=48, sharp=0.6):
    """상자 안의 그림만 잘라 size(너비, 높이)로 줄이고 색 수를 줄임"""
    x0, y0, x1, y1 = box
    c = a[y0:y1, x0:x1].copy()
    m = c[..., 3] > 110
    lb, k = ndimage.label(m, np.ones((3, 3)))
    if k > 1:
        sz = ndimage.sum(m, lb, range(1, k + 1))
        m &= np.isin(lb, 1 + np.nonzero(sz > max(60, sz.max() * 0.004))[0])
    ys, xs = np.nonzero(m)
    c[..., 3] = np.where(m, 255, 0)
    c = c[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    w, h = size
    if not h:
        h = round(c.shape[0] * w / c.shape[1])
    f = c.astype(np.float32)
    f[..., :3] *= f[..., 3:] / 255
    ch = [np.asarray(Image.fromarray(f[..., i]).resize((w, h), Image.HAMMING)) for i in range(4)]
    al = ch[3]
    rgb = np.dstack(ch[:3]) / np.maximum(al, 1)[..., None] * 255
    bl = np.dstack([ndimage.gaussian_filter(rgb[..., i], 0.8) for i in range(3)])
    rgb = np.clip(rgb + (rgb - bl) * sharp, 0, 255)
    on = al > 128
    e = on & ~ndimage.binary_erosion(on)
    rgb[e] = rgb[e] * 0.3 + np.array([22, 14, 12]) * 0.7
    im = Image.fromarray(rgb.astype(np.uint8)).quantize(n, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    return np.dstack([np.asarray(im), np.where(on, 255, 0).astype(np.uint8)])


def nine(a, c, cx=None, keep=4):
    """9조각: 모서리 c칸 그대로, 옆면은 가운데 값으로 고르게, 속은 한 색. cx = 옆 모서리 너비가 다를 때"""
    cx = cx or c
    h, w = a.shape[:2]
    H, W = c * 2 + keep, cx * 2 + keep
    o = np.zeros((H, W, 4), np.uint8)
    md = lambda q, ax: np.median(q.astype(float), axis=ax).astype(np.uint8)
    for ys, yd in ((slice(0, c), slice(0, c)), (slice(h - c, h), slice(H - c, H))):
        o[yd, :cx], o[yd, W - cx :] = a[ys, :cx], a[ys, w - cx :]
        o[yd, cx : W - cx] = md(a[ys, cx : w - cx], 1)[:, None]
    for xs, xd in ((slice(0, cx), slice(0, cx)), (slice(w - cx, w), slice(W - cx, W))):
        o[c : H - c, xd] = md(a[c : h - c, xs], 0)[None]
    o[c : H - c, cx : W - cx] = md(a[c : h - c, cx : w - cx].reshape(-1, 4), 0)
    return o


def main():
    pv = sys.argv[sys.argv.index("--pv") + 1] if "--pv" in sys.argv else None
    # ----- 창 틀 (UI 1) -----
    a = load("ui-window")
    win = cut(a, (0, 0, 905, 615), (150, 0), 40)
    OUT["win"] = nine(win, 16)
    # 양피지 바탕: 창 안쪽을 이어 붙는 조각으로 (좌우 · 위아래로 접어 이음새 없음)
    p = win[22:86, 22:118, :3].astype(float)
    p = p[:48, :64]
    q = np.concatenate([p, p[:, ::-1]], 1)
    q = np.concatenate([q, q[::-1]], 0)
    q = np.median(q.reshape(-1, 3), 0) + (q - np.median(q.reshape(-1, 3), 0)) * 0.7
    OUT["paper"] = np.dstack([q, np.full(q.shape[:2], 255)]).astype(np.uint8)
    OUT["title"] = nine(cut(a, (915, 60, 1536, 240), (103, 24), 32), 11, 16)
    OUT["panel"] = nine(cut(a, (940, 262, 1500, 540), (87, 0), 32), 10)
    t = a.copy()
    t[858:902, 788:850] = t[858:902, 700:762]  # 말상자 오른쪽 아래 화살표는 따로
    OUT["say"] = nine(cut(t, (15, 635, 910, 945), (152, 0), 36), 14)
    ar = a[858:902, 788:850].copy()
    ar[..., 3] = np.where((ar[..., :3].astype(int).sum(2) < 560) & (ar[..., 2] < 130), 255, 0)
    OUT["arrow"] = cut(ar, (0, 0, 62, 44), (11, 0), 12, 0.2)
    for i, x in enumerate((945, 1138, 1330)):
        OUT["x%d" % i] = cut(a, (x, 615, x + 180, 785), (20, 20), 24)
    OUT["tab1"] = nine(cut(a, (955, 830, 1230, 940), (44, 17), 24), 8, 11)
    OUT["tab0"] = nine(cut(a, (1231, 830, 1500, 940), (44, 17), 24), 8, 11)
    # ----- 단추 (UI 2) -----
    b = load("ui-btn2")
    X = (20, 400, 780, 1160)
    for r, k, y0, y1 in ((0, "bg", 120, 275), (1, "bn", 315, 465), (2, "br", 508, 655)):
        for i in range(4):
            OUT["%s%d" % (k, i)] = nine(cut(b, (X[i], y0, X[i] + 360, y1), (57, 22), 32), 8)
            OUT["%ss%d" % (k, i)] = nine(cut(b, (X[i], y0, X[i] + 360, y1), (42, 14), 20, 0.3), 5)  # 낮은 단추용
    for i, x in enumerate((20, 195, 368, 540)):
        OUT["bs%d" % i] = nine(cut(b, (x, 715, x + 160, 860), (23, 21), 24), 8)
    OUT["ck0"] = cut(b, (745, 720, 880, 855), (20, 20), 20)
    OUT["ck1"] = cut(b, (895, 720, 1040, 855), (20, 20), 24)
    s = b.copy()
    OUT["knob"] = cut(b, (1362, 725, 1446, 845), (15, 17), 16)
    # 막대: 손잡이 왼쪽 부분만으로 틀을 만듦
    bar = cut(s, (1060, 745, 1364, 830), (53, 12), 24)
    bar[:, -1] = bar[:, -2]
    o = np.zeros((12, 20, 4), np.uint8)
    o[:, :8] = bar[:, :8]
    o[:, 12:] = bar[:, 7::-1]
    o[:, 8:12] = np.median(bar[:, 14:44].astype(float), 1)[:, None]
    OUT["bar"] = o
    # ----- 메뉴 아이콘 (UI 3) -----
    m = load("ui-menu2")
    N = ["dex", "note", "party", "bag", "stat", "quest", "set", "chat", "snd", "mute", "full", "home"]
    for i, k in enumerate(N):
        x, y = (160, 472, 785, 1100)[i % 4], (55, 360, 662)[i // 4]
        OUT["m_" + k] = cut(m, (x, y, x + 275, y + 262), (48, 47), 64, 0.8)
        if k in ("set", "snd", "mute", "full"):  # 위쪽 줄 · 시작 화면의 작은 단추
            OUT["n_" + k] = cut(m, (x, y, x + 275, y + 262), (30, 29), 40, 0.8)
    # ----- 상태 아이콘 (UI 4) -----
    z = load("ui-status")
    N = "atk def hp mp spd reg crit aspd xp gold pet luck uatk uspd uas bless hide rage slow stun burn poison weak root".split()
    for i, k in enumerate(N):
        x, y, h = 55 + 239.3 * (i % 6), (58, 286, 518, 745)[i // 6], 212
        OUT["s_" + k] = cut(z, (int(x), y, int(x) + 228, y + h), (32, 31), 48, 0.8)
    # ----- 빈 칸 (UI 5) -----
    c = load("ui-slots2")
    N = "w head body feet ring neck g1 g2 g3 g4 g5 g6 lock up pot pet rnd rndoff".split()
    for i, k in enumerate(N):
        x, y = 50 + 239.6 * (i % 6), (58, 345, 620)[i // 6]
        q = cut(c, (int(x), y, int(x) + 236, y + 242), (28, 28), 36, 0.6)
        if k[0] == "g":
            q = nine(q, 7)
        OUT["k_" + k] = q
    # 자물쇠와 화살표는 칸에서 떼어 냄
    for k, bx in (("lock", (95, 722, 168, 816)), ("up", (416, 654, 492, 742))):
        q = c[bx[1] : bx[3], bx[0] : bx[2]].copy()
        v = q[..., :3].astype(int)
        wood = (abs(v[..., 0] - 105) < 34) & (abs(v[..., 1] - 63) < 26) & (abs(v[..., 2] - 34) < 24)
        lb, n = ndimage.label(wood)
        edge = np.unique(np.r_[lb[0], lb[-1], lb[:, 0], lb[:, -1]])
        q[..., 3] = np.where(np.isin(lb, edge[edge > 0]), 0, 255)
        OUT["k_" + k] = cut(q, (0, 0, q.shape[1], q.shape[0]), (13, 0), 14, 0.4)
    for k, q in OUT.items():
        Image.fromarray(q, "RGBA").save(A("img", "u4_%s.png" % k), optimize=True)
    if pv:
        W = Image.new("RGB", (1280, 860), (90, 120, 80))
        x = y = 6
        r = 0
        for k, q in OUT.items():
            im = Image.fromarray(q, "RGBA")
            im = im.resize((im.width * 2, im.height * 2), 0)
            if x + im.width > 1270:
                x, y, r = 6, y + r + 6, 0
            W.paste(im, (x, y), im)
            x += im.width + 8
            r = max(r, im.height)
        W.save(os.path.join(pv, "ui3.png"))
    print(len(OUT), "장")


def rainbow(n=12):
    """신화 칸: 유저 그림의 빨간 테두리(u4_k_g6.png)의 밝고 어두운 도트는 그대로 두고 색만 무지개로, 둘레를 따라 흐르는 n장(u4_k_m0 ~)
    (유저 2026.12.27 "신화 빨간색으로 바뀌고 너무 신화템 티가 안남. 지금 빨간색이 무지갯 빛으로 빛나게"). 안쪽 나무색은 밤하늘 보라로"""
    import colorsys, math

    a = np.array(Image.open(A("img", "u4_k_g6.png")).convert("RGBA")).astype(int)
    H, W = a.shape[:2]
    for f in range(n):
        o = a.copy()
        for y in range(H):
            for x in range(W):
                r, g, b, al = a[y, x]
                if not al:
                    continue
                h, l, s_ = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
                if r > 130 and r > g + 60:  # 빨간 테두리
                    t = math.atan2(y - (H - 1) / 2, x - (W - 1) / 2) / (2 * math.pi)
                    q = colorsys.hls_to_rgb((t + f / n) % 1, min(0.86, l * 0.92 + 0.12), 0.95)
                    o[y, x, :3] = [int(v * 255) for v in q]
                elif r > 60 and r > b + 20:  # 안쪽 나무 바닥
                    k = (r + g + b) / (102 + 59 + 32)
                    o[y, x, :3] = [int(min(255, v * k)) for v in (50, 36, 92)]
        Image.fromarray(o.astype("u1"), "RGBA").save(A("img", "u4_k_m%d.png" % f), optimize=True)


if __name__ == "__main__":
    main()
    rainbow()
