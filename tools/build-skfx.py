"""스킬 연출 시트 만들기 (js/skfx.js · js/skfx-data.js, img/sx_*.webp)

두 가지를 섞는다.
1) pixelfx(https://github.com/patch-gg/pixelfx, MIT)의 도트 이펙트 — 빛 번짐 없이(light 0)
2) 이미 있는 스킬 그림(tools/skfx/*, img/fx_*, ev_*)을 프레임으로 — 솟기 → 일렁이기 → 타서 사라지기
   (tools/skfx = 예전에 게임이 그대로 그리던 그림. 새로 받은 그림도 여기에 넣고 다시 돌리면 됨)

pixelfx 저장소: git clone https://github.com/patch-gg/pixelfx ../pixelfx  (또는 PIXELFX=경로)
실행: python3 tools/build-skfx.py [이름 …]   (이름을 주면 그것만 다시)"""
import json, math, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PFX = os.environ.get("PIXELFX") or os.path.join(ROOT, "..", "pixelfx")
SRC = os.path.join(ROOT, "tools", "skfx")
DATA = os.path.join(ROOT, "js", "skfx-data.js")
ONLY = set(sys.argv[1:])

# 불 고리: 눕힌 정도를 판정(세로 0.6)에 맞추고 빨리 퍼지게, 그을음은 뺌(바닥 자국은 skfx.js가 몬스터 밑에 그림)
RING = [["SY = 0.2", "SY = 0.6"], ["SPREAD = 0.75", "SPREAD = 0.36"], ["* (0.55 - (d / REACH) * 0.25) * end", "* 0"]]
# 돌기둥: 빨리 솟고 빨리 무너지게, 금 간 자리는 붉게
SPK = [["UP = 0.34, RISE = 0.09, CRACK = 1.18, SPLIT = 1.5, PART = 0.1, FALL = 0.42, SINK = 0.55", "UP = 0.05, RISE = 0.09, CRACK = 0.42, SPLIT = 0.6, PART = 0.1, FALL = 0.3, SINK = 0.3"], ["duration: 3.4", "duration: 1.5"], ["smooth(meta.duration - 1.1, meta.duration - 0.3, t)", "smooth(1, 1.4, t)"],
    # 여러 개가 한꺼번에 솟으므로 튀는 돌 · 흙은 적게
    # 돌을 타고 올라가는 번쩍임은 도트로 보면 흰 네모라서 끔
    ["glint = sw > 0 &&", "glint = sw > 99 &&"],
    ["Math.round(16 * k) + 3", "Math.round(4 * k) + 1"], ["Math.round(55 * k) + 10", "Math.round(14 * k) + 3"], ["i < 14; i++", "i < 2; i++"], ["Math.round(10 * k) + 3", "Math.round(4 * k) + 1"], ["i < 3; i++) ps.spawn(P.GRIT, x +", "i < 1; i++) ps.spawn(P.GRIT, x +"]]
ROCK = ["#140d10", "#241a1f", "#3b2b2f", "#584243", "#7c5e55", "#a07c67", "#c8a07c", "#ffe2b8"]
GLOW = ["#3a0c10", "#8a1a1a", "#e8432a", "#ffb070", "#fff0d8"]
# 이름: (pixelfx id, 옵션, fps, 첫 프레임, 끝 프레임(None 끝까지), 테두리 여유)
PF = {
    "fball": ("fire/fireball", {"radius": 4}, 15, 0, None, 0),  # 마법사 기본 공격 (도는 그림)
    "fhit": ("explosions/small-explosion", {"size": 0.75, "sub": [["for (const r of rings)", "for (const r of [])"]]}, 20, 1, 10, 0),  # 구슬이 맞은 자리
    "fring": ("fire/fire-ring", {"reach": 95, "sub": RING}, 20, 6, 38, 40),  # 화염 폭발 바닥 (반지름 95)
    "fring2": ("fire/fire-ring", {"reach": 115, "sub": RING}, 20, 6, 38, 60),  # 불사조 폭발 바닥 (반지름 115)
    "spk1": ("ice/ice-spikes", {"reach": 34, "height": 50, "seed": 3}, 20, 1, 44, 0),  # 땅에서 솟는 얼음
    "spk2": ("ice/ice-spikes", {"reach": 34, "height": 60, "seed": 7}, 20, 1, 44, 0),
    "spk3": ("ice/ice-spikes", {"reach": 44, "height": 44, "seed": 11}, 20, 1, 44, 0),
    "lance": ("ice/ice-lance", {"length": 104, "sub": [["T = 16, H = 3.5", "T = 30, H = 6"]]}, 15, 0, None, 30),  # 얼음 창 (도는 그림)
    "shat": ("ice/ice-shatter", {}, 20, 14, 40, 0),  # 얼음 깨짐
    "wsa": ("nature/earth-spike", {"height": 58, "seed": 5, "glow": GLOW, "palette": ROCK, "sub": SPK}, 20, 0, 30, 0),  # 대지 붕괴 돌기둥 (낮은 것)
    "wsb": ("nature/earth-spike", {"height": 80, "seed": 12, "glow": GLOW, "palette": ROCK, "sub": SPK}, 20, 0, 30, 0),  # (높은 것)
}


def noise(h, w, cell, rng):
    gh, gw = h // cell + 3, w // cell + 3
    a = rng.random((gh, gw))
    y, x = np.mgrid[0:h, 0:w] / cell
    y0, x0 = y.astype(int), x.astype(int)
    fy, fx = y - y0, x - x0
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    return (a[y0, x0] * (1 - fy) * (1 - fx) + a[y0 + 1, x0] * fy * (1 - fx) + a[y0, x0 + 1] * (1 - fy) * fx
            + a[y0 + 1, x0 + 1] * fy * fx)


def src(p):
    """게임에서는 안 쓰고 여기서만 쓰는 원래 그림은 tools/skfx, 나머지는 img"""
    f = os.path.join(SRC, p)
    return f if os.path.exists(f) else os.path.join(ROOT, "img", p)


def load(p, box=None, clean=0):
    im = Image.open(src(p)).convert("RGBA")
    if box:
        im = im.crop(box)
    a = np.array(im).astype(float)
    a[..., 3] = np.where(a[..., 3] >= 110, 255, 0) if not clean else a[..., 3]
    return a


def grow(a, sx, sy, px, py, hot, H, W, OX, OY):
    """(px, py)를 붙박이로 두고 늘림. hot = 하얗게 달아오른 정도"""
    h, w = a.shape[:2]
    o = np.zeros((H, W, 4))
    y, x = np.mgrid[0:H, 0:W]
    u, v = np.floor((x - OX) / sx + px + 0.5).astype(int), np.floor((y - OY) / sy + py + 0.5).astype(int)
    ok = (u >= 0) & (u < w) & (v >= 0) & (v < h)
    o[ok] = a[v[ok], u[ok]]
    return whiten(o, hot)


def whiten(o, k, c=(255, 246, 200)):
    if k:
        o = o.copy()
        for i in range(3):
            o[..., i] = o[..., i] * (1 - k) + c[i] * k
    return o


def shift(a, dy, dx):
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    v, u = np.clip(y + np.round(dy).astype(int), 0, h - 1), np.clip(x + np.round(dx).astype(int), 0, w - 1)
    return a[v, u]


def fire_anim(a, px, py, n_hold, n_burn, rng, pad=(24, 0, 10, 10), low=None):
    """불 그림 한 장 → 솟기 4 · 일렁이기 n_hold · 타서 연기로 n_burn 프레임.
    low = 이 줄 아래(바닥 마법진)는 흔들지 않고 점점이 사라짐"""
    h, w = a.shape[:2]
    T, B, L, R = pad
    H, W, OX, OY = h + T + B, w + L + R, L + px, T + py
    F = []
    for sx, sy, hot in ((0.55, 0.28, 0.85), (0.85, 0.72, 0.5), (1.05, 1.06, 0.2), (1, 1, 0)):
        F.append(grow(a, sx, sy, px, py, hot, H, W, OX, OY))
    base = grow(a, 1, 1, px, py, 0, H, W, OX, OY)
    n1, n2 = noise(H * 3, W, 13, rng), noise(H * 3, W, 7, rng)
    y = np.mgrid[0:H, 0:W][0]
    mv = np.ones((H, W)) if low is None else np.clip((OY - (h - low) - y) / 26 + 0.4, 0, 1) * 1.0
    if low is not None:  # 마법진 = low 아래에서 불이 닿은 둥근 자리를 뺀 곳
        xx0 = np.mgrid[0:H, 0:W][1]
        inn = ((xx0 - OX) / (w * 0.33)) ** 2 + ((y - T - low) / 30) ** 2 < 1
        mv = np.where(y > T + low, np.where(inn, 0.45, 0), np.maximum(mv, 0.3))
    def churn(i, k):
        o = i * 7
        d = n1[o:o + H] - 0.5
        e = n2[o + 9:o + 9 + H] - 0.5
        return shift(base, k * mv * (d * 9 + e * 3), k * mv * (e * 8))
    for i in range(n_hold):
        F.append(churn(i + 1, 0.8))
    lum = lambda c: c[..., :3] @ np.array([0.3, 0.59, 0.11]) / 255
    er = noise(H, W, 9, rng) * 0.65 + noise(H, W, 4, rng) * 0.35
    bay = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
    yy, xx = np.mgrid[0:H, 0:W]
    dith = bay[yy % 4, xx % 4]
    smoke = np.array([[52, 40, 50], [78, 64, 74], [108, 94, 102]], float)
    for i in range(n_burn):
        q = (i + 1) / (n_burn + 0.4)
        c = churn(n_hold + i + 1, 0.8 + q * 1.4)
        up = int(round(q * q * 22))
        c = np.vstack([c[up:], np.zeros((up, W, 4))]) if up and low is None else c
        l = lum(c)
        s = q * 1.75 - er * 0.95 - (l - 0.5) * 0.35 + (yy / H - 0.5) * 0.25
        o = c.copy()
        m1, m2, m3 = s > 0.12, s > 0.36, s > 0.62
        o[m1, 0] *= 0.93; o[m1, 1] *= 0.55; o[m1, 2] *= 0.35
        z = np.clip((l * 3).astype(int), 0, 2)
        for k in range(3):
            o[..., k] = np.where(m2, smoke[z, k], o[..., k])
        o[..., 3] = np.where(m3, 0, o[..., 3])
        if low is not None:  # 바닥 마법진은 점점이 사라짐
            fl = mv <= 0
            o[fl] = base[fl]
            o[..., 3] = np.where(fl & (dith < q * 1.15), 0, o[..., 3])
        F.append(o)
    return F, OX, OY


def loop_fire(a, n, rng):
    """바닥 불길: 위로 흘러가는 잡음으로 일렁이는 도는 그림"""
    h, w = a.shape[:2]
    T = 6
    base = np.zeros((h + T, w, 4))
    base[T:] = a
    H = h + T
    P = 24
    n1 = noise(P, w, 8, rng)
    y = np.mgrid[0:H, 0:w][0]
    k = np.clip((H - y) / 20, 0, 1.3)
    F = []
    for i in range(n):
        d = n1[(y + round(i * P / n)) % P, np.mgrid[0:H, 0:w][1]] - 0.5
        F.append(shift(base, d * 9 * k, np.sin((y * 0.5 + i / n * 2 * math.pi)) * 1.4 * k))
    return F, w // 2, H


def ring_anim(a, cx, cy, rng, n=20):
    """얼음 고리: 조각마다 따로 솟았다가 하얗게 번쩍하고 부서져 내림"""
    h, w = a.shape[:2]
    q = h / w * 1.02
    y, x = np.mgrid[0:h, 0:w]
    dx, dy = x - cx, (y - cy) / q
    an = (np.arctan2(dy, dx) + 2 * math.pi) % (2 * math.pi)
    W = 26
    edge = an + (noise(h, w, 12, rng) - 0.5) * 0.12
    wd = ((edge % (2 * math.pi)) / (2 * math.pi) * W).astype(int) % W
    de = rng.random(W) * 0.45
    fall = rng.random(W)
    er = noise(h, w, 5, rng)
    T = 14
    F = []
    for i in range(n):
        o = np.zeros((h + T, w, 4))
        t = (i + 2.4) / 20
        for j in range(W):
            u = (t - de[j] * 0.3) / 0.16
            if u <= 0:
                continue
            g = min(1, u) if u < 1 else 1
            g = 1.14 * g if u < 1 else 1.14 - min(0.14, (u - 1) * 0.3)
            A = (j + 0.5) / W * 2 * math.pi
            bx, by = cx + math.cos(A) * w * 0.27, cy + math.sin(A) * w * 0.27 * q + 8
            s = max(0, t - 0.72 - fall[j] * 0.12)
            Y, X = np.mgrid[0:h + T, 0:w]
            dr = s * 1.6
            u2 = np.floor((X - bx - math.cos(A) * 60 * dr) / g + bx + 0.5).astype(int)
            v2 = np.floor((Y - T - by - (150 * dr * dr - 26 * dr)) / g + by + 0.5).astype(int)
            ok = (u2 >= 0) & (u2 < w) & (v2 >= 0) & (v2 < h)
            ok[ok] = (wd[v2[ok], u2[ok]] == j) & (a[v2[ok], u2[ok], 3] > 0)
            if s:
                ok[ok] = er[v2[ok], u2[ok]] > s * 2.6 + 0.08
            c = a[v2[ok], u2[ok]].copy()
            k = 0.75 * (1 - u) if u < 1 else 0.8 if 0.62 < t - fall[j] * 0.12 < 0.72 else 0
            if k:
                c[:, :3] = c[:, :3] * (1 - k) + np.array([236, 250, 255]) * k
            o[ok] = c
        F.append(o)
    return F, cx, cy + T


# ---------- 그림 한 장 → 장면 (칸마다 "나타나는 때 B"와 "사라지는 때 D"를 정해 둠) ----------
def art(p, w=None, cut=110, keep=None):
    """그림을 폭 w로 맞추고(1칸 도트) 투명은 켜고 끄기만. keep(rgb, x, y) = 남길 곳"""
    im = Image.open(src(p)).convert("RGBA")
    if w and w != im.width:
        im = im.convert("RGBa").resize((w, round(im.height * w / im.width)), Image.LANCZOS).convert("RGBA")
    a = np.array(im).astype(float)
    a[..., 3] = np.where(a[..., 3] >= cut, 255, 0)
    if keep is not None:
        y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]
        a[..., 3] = np.where(keep(x / a.shape[1], y / a.shape[0]), a[..., 3], 0)
    return a


class Fld:
    """그림 칸마다의 값 0~1: 도는 각도 · 가운데에서 먼 정도 · 높이 · 한쪽 방향 · 잡음"""
    def __init__(s, a, px, py, q, seed):
        s.a, s.px, s.py, s.q = a, px, py, q
        s.h, s.w = a.shape[:2]
        s.y, s.x = np.mgrid[0:s.h, 0:s.w].astype(float)
        s.rng = np.random.default_rng(seed)
        r = np.hypot(s.x - px, (s.y - py) / q)
        s.rad = np.clip(r / (r[a[..., 3] > 0].max() + 1), 0, 1)
        s.up = np.clip((s.h - 1 - s.y) / s.h, 0, 1)
        s.wide = np.clip(np.abs(s.x - px) / max(px, s.w - px), 0, 1)

    def padded(s, k):
        a = np.zeros((s.h + k * 2, s.w + k * 2, 4))
        a[k:-k, k:-k] = s.a
        return Fld(a, s.px + k, s.py + k, s.q, 77)

    def ang(s, a0=0.0, dr=1):
        t = np.arctan2((s.y - s.py) / s.q, s.x - s.px)
        return ((dr * (t - a0)) % (2 * math.pi)) / (2 * math.pi)

    def along(s, dx=1.0, dy=0.0):
        v = s.x * dx + s.y * dy
        m = s.a[..., 3] > 0
        return np.clip((v - v[m].min()) / (np.ptp(v[m]) + 1), 0, 1)

    def taper(s):
        """고리 굵기의 가운데 0 → 안쪽 · 바깥쪽 끝 1 (앞날이 뾰족해지게)"""
        m = s.a[..., 3] > 0
        lo, hi = np.percentile(s.rad[m], 6), np.percentile(s.rad[m], 94)
        return np.clip(np.abs(s.rad - (lo + (hi - lo) * 0.6)) / ((hi - lo) * 0.55), 0, 1.3) ** 1.5

    def nz(s, c=5):
        return noise(s.h, s.w, c, s.rng) * 0.7 + s.rng.random((s.h, s.w)) * 0.3


def anim(f, n, B, D, pad=10, sc=None, rot=None, off=None, ch=0, hot=(255, 255, 255), hk=0.1, end=None, ek=0.14):
    """t = 0~1. sc(t) 크기 (가로, 세로) · rot(t) 돌린 각도(눕힌 채) · off(t) 옮긴 칸 · ch 흔들림 · hot 막 나타난 곳 색 · end 사라지기 전 색"""
    H, W = f.h + pad * 2, f.w + pad * 2
    OX, OY = pad + f.px, pad + f.py
    n1, n2 = noise(H * 2, W, 12, f.rng) - 0.5, noise(H * 2, W, 6, f.rng) - 0.5
    gy, gx = np.mgrid[0:H, 0:W].astype(float)
    F = []
    for i in range(n):
        t = (i + 0.5) / n
        X, Y = gx - OX, gy - OY
        if off:
            o = off(t)
            X, Y = X - o[0], Y - o[1]
        if ch:
            k = int(i * H * 0.7 / n)
            X, Y = X + n2[k:k + H] * ch, Y + (n1[k:k + H] * 1.4) * ch
        if rot:
            r = rot(t)
            c, s, Yq = math.cos(r), math.sin(r), Y / f.q
            X, Y = X * c + Yq * s, (-X * s + Yq * c) * f.q
        if sc:
            z = sc(t)
            X, Y = X / z[0], Y / z[1]
        u, v = np.floor(X + f.px + 0.5).astype(int), np.floor(Y + f.py + 0.5).astype(int)
        ok = (u >= 0) & (u < f.w) & (v >= 0) & (v < f.h)
        u, v = np.clip(u, 0, f.w - 1), np.clip(v, 0, f.h - 1)
        b, d = B[v, u], D[v, u]
        c = f.a[v, u].copy()
        c[..., 3] = np.where(ok & (c[..., 3] > 0) & (b <= t) & (t < d), 255, 0)
        k = np.round(np.clip(1 - (t - b) / hk, 0, 1) * 3) / 3 * 0.88
        for j in range(3):
            c[..., j] = c[..., j] * (1 - k) + hot[j] * k
        if end is not None:
            k = np.round(np.clip(1 - (d - t) / ek, 0, 1) * 3) / 3 * 0.8
            for j in range(3):
                c[..., j] = c[..., j] * (1 - k) + end[j] * k
        F.append(c)
    return F, OX, OY


def ease(t, k=3):
    return 1 - (1 - min(1, max(0, t))) ** k


def spin(f, n=14, a0=2.6, dr=1, hot=(255, 255, 255), end=None, turn=1.1, tail=0.34):
    """한 바퀴 휘두르기: 앞날이 돌아가며 나타나고 꼬리는 흩어짐"""
    v = f.taper()
    B = f.ang(a0, dr) * 0.5 + v * 0.13
    D = B - v * 0.16 + tail * (0.55 + f.nz() * 0.9)
    return anim(f, n, B, D, 14, sc=lambda t: (0.86 + 0.2 * ease(t),) * 2, rot=lambda t: dr * turn * (t - 0.5), hot=hot, end=end, hk=0.12)


def burst(f, n=14, hot=(255, 255, 255), end=None, s0=0.45, pad=16):
    """가운데에서 터져 퍼지고 안쪽부터 흩어짐"""
    N = f.nz()
    D = 0.32 + f.rad * 0.42 + N * 0.42
    return anim(f, n, np.zeros_like(D), D, pad, sc=lambda t: (s0 + (1.08 - s0) * ease(t * 1.5, 4),) * 2, hot=hot, end=end, hk=0.16)


def rise(f, n=16, hot=(255, 255, 255), end=None, top=True, keep=0.45, ch=0, pad=16, s0=0.3):
    """땅에서 솟았다가 위에서부터(top) 또는 밑에서부터 흩어짐"""
    N = f.nz()
    D = keep + (1 - f.up if top else f.up) * 0.25 + N * (1 - keep) * 0.7
    def sc(t):
        e = ease(t / 0.22, 2)
        k = s0 + (1.08 - s0) * e if t < 0.22 else 1.08 - 0.08 * min(1, (t - 0.22) / 0.12)
        return 0.7 + 0.3 * e, k
    return anim(f, n, np.zeros_like(D), D, pad, sc=sc, ch=ch, hot=hot, end=end, hk=0.16)


def wipe(f, n=9, dx=1.0, dy=0.0, hot=(255, 255, 255), end=None, tail=0.3, rad=False):
    """한쪽으로 긋고 지나감 (rad = 붙박이 점에서 둥글게 퍼짐)"""
    B = (f.rad if rad else f.along(dx, dy)) * 0.4 + f.nz(3) * 0.05
    D = B + tail * (0.7 + f.nz() * 1.1)
    return anim(f, n, B, D, 6, hot=hot, end=end, hk=0.16)


def smoke(f, n=18, end=None, pad=22, hot=(190, 170, 220)):
    """연기: 부풀며 뭉글거리다가 구멍이 뚫리며 흩어짐"""
    N = f.nz(11) * 0.75 + f.nz(5) * 0.25
    D = 0.3 + N * 0.85 - f.up * 0.12
    return anim(f, n, np.zeros_like(D), D, pad, sc=lambda t: (0.4 + 0.72 * ease(t * 1.4),) * 2, off=lambda t: (0, -10 * t), ch=9, hot=hot, end=end, hk=0.12)


def flow(f, n=6, st=0.55, ch=2.2, head=0.35, dr=1):
    """날아가는 것(도는 그림): 꼬리가 뒤로 흘러가며 끊어짐. head = 앞에서 이만큼은 안 끊어짐"""
    P = 30
    al = f.along() if dr > 0 else 1 - f.along()
    n1 = noise(12, P, 5, f.rng)
    n1 = np.hstack([n1[:, :P]] * 2)
    n2 = noise(f.h, P, 7, f.rng) - 0.5
    x, y = f.x.astype(int), f.y.astype(int)
    F = []
    for i in range(n):
        s = round(i * P / n) * dr
        cut = np.clip((1 - head - al) / (1 - head), 0, 1) * st * 1.7
        m = n1[(y // 2) % 12, (x // 2 + s) % P] * 0.8 + 0.15
        w = np.round(n2[y, (x + s) % P] * ch * 2 * np.clip(1.15 - al, 0, 1))
        o = f.a[np.clip(y + w.astype(int), 0, f.h - 1), x].copy()
        o[..., 3] = np.where(m > cut, o[..., 3], 0)
        F.append(o)
    return F, f.px, f.py


def orbit(f, n=12, dr=1, arc=0.62, arms=1, end=None):
    """몸 둘레를 도는 그림(도는 그림): 꼬리로 갈수록 끊어짐"""
    f = f.padded(12)
    N, V = f.nz(4), f.taper()
    F = []
    for i in range(n):
        r = i / n * 2 * math.pi / arms
        c, s = math.cos(-dr * r), math.sin(-dr * r)
        X, Y = f.x - f.px, (f.y - f.py) / f.q
        u, v = np.floor(X * c - Y * s + f.px + 0.5).astype(int), np.floor((X * s + Y * c) * f.q + f.py + 0.5).astype(int)
        ok = (u >= 0) & (u < f.w) & (v >= 0) & (v < f.h)
        o = f.a[np.clip(v, 0, f.h - 1), np.clip(u, 0, f.w - 1)].copy()
        t = (-(dr * np.arctan2(Y, X) / (2 * math.pi) - i / n / arms) * arms) % 1  # 0 = 앞날
        o[..., 3] = np.where(ok & (t > V * 0.12) & (t < arc * (0.5 + N * 0.9) - V * 0.12), o[..., 3], 0)
        k = np.where(t < 0.05 + V * 0.12, 0.6, 0)[..., None]
        o[..., :3] = o[..., :3] * (1 - k) + 255 * k
        F.append(o)
    return F, f.px, f.py


def chunks(files, w, n, small=30):
    """그림에서 떨어진 조각들(깃털 · 유리 · 뼈)을 하나씩 → 한 칸에 하나"""
    from scipy import ndimage as nd
    L = []
    for p, k in files:
        a = art(p, round(Image.open(src(p)).width * k))
        l, m = nd.label(a[..., 3] > 0, np.ones((3, 3)))
        for j, s in enumerate(nd.find_objects(l)):
            c = a[s].copy()
            c[..., 3] = np.where(l[s] == j + 1, 255, 0)
            z = int((c[..., 3] > 0).sum())
            if z >= small and max(c.shape[:2]) <= w:
                L.append((z, c))
    L.sort(key=lambda v: -v[0])
    F = []
    for z, c in L[:n]:
        o = np.zeros((w, w, 4))
        y, x = (w - c.shape[0]) // 2, (w - c.shape[1]) // 2
        o[y:y + c.shape[0], x:x + c.shape[1]] = c
        F.append(o)
    return F, w // 2, w // 2


def pack(name, F, px, py, fps, src, data):
    F = [Image.fromarray(np.clip(f, 0, 255).astype("uint8"), "RGBA") if isinstance(f, np.ndarray) else f for f in F]
    box = None
    for f in F:
        b = f.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
        if b:
            box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    w, h, n = box[2] - box[0], box[3] - box[1], len(F)
    cols = max(1, min(n, int((n * h / w) ** 0.5 + 0.999)))
    out = Image.new("RGBA", (cols * w, -(-n // cols) * h), (0, 0, 0, 0))
    for i, f in enumerate(F):
        out.paste(f.crop(box), ((i % cols) * w, (i // cols) * h))
    # 색을 줄여 가볍게 (투명은 켜고 끄기만 하는 그림만)
    A = np.array(out)
    if A.shape[0] * A.shape[1] > 300000 and set(np.unique(A[..., 3])) <= {0, 255}:
        q = np.array(out.convert("RGB").quantize(96, method=Image.MEDIANCUT, dither=Image.NONE).convert("RGB"))
        out = Image.fromarray(np.dstack([np.where(A[..., 3:] > 0, q, 0), A[..., 3]]).astype("uint8"), "RGBA")
    p = f"img/sx_{name}.webp"
    out.save(os.path.join(ROOT, p), lossless=True, method=6)
    data["sx_" + name] = {"src": p, "w": w, "h": h, "n": n, "cols": cols, "fps": fps, "px": int(px - box[0]), "py": int(py - box[1])}
    print(f"{name:7s} {src:30s} {n:3d}프레임 {w}x{h} {os.path.getsize(os.path.join(ROOT, p)) // 1024}KB")


def want(n):
    return not ONLY or n in ONLY


data = {}
if os.path.exists(DATA):
    data = json.loads(open(DATA).read().split("var SKFX_DATA = ")[1].split(";\n")[0])

jobs = [dict(name=k, id=v[0], opts={a: b for a, b in v[1].items() if a not in ("seed", "sub")}, seed=v[1].get("seed"), sub=v[1].get("sub"), fps=v[2], margin=v[5])
        for k, v in PF.items() if want(k)]
if jobs:
    if not os.path.exists(os.path.join(PFX, "tools", "lib", "fxlib.mjs")):
        sys.exit("pixelfx 저장소를 찾을 수 없어요. PIXELFX=경로 로 알려 주세요.")
    with tempfile.TemporaryDirectory() as tmp:
        json.dump(jobs, open(os.path.join(tmp, "list.json"), "w"))
        subprocess.run(["node", os.path.join(ROOT, "tools", "skfx-render.mjs"), os.path.abspath(PFX), tmp, os.path.join(tmp, "list.json")], check=True)
        for j in jobs:
            m = json.load(open(os.path.join(tmp, j["name"] + ".json")))
            s = Image.open(os.path.join(tmp, j["name"] + ".png")).convert("RGBA")
            v = PF[j["name"]]
            hi = m["n"] if v[4] is None else min(m["n"], v[4])
            F = [s.crop(((i % m["cols"]) * m["w"], i // m["cols"] * m["h"], (i % m["cols"] + 1) * m["w"], (i // m["cols"] + 1) * m["h"]))
                 for i in range(v[3], hi)]
            pack(j["name"], F, m["px"], m["py"], v[2], v[0], data)

# 있는 그림을 프레임으로
if want("mush"):
    a = load("fx_mag_b.png")
    F, x, y = fire_anim(a, 100, 279, 3, 9, np.random.default_rng(5), pad=(24, 2, 12, 12), low=236)
    pack("mush", F, x, y, 20, "img/fx_mag_b.png", data)
if want("boom"):
    a = load("ev_mag_boom.webp")
    F, x, y = fire_anim(a, 145, 176, 3, 9, np.random.default_rng(8), pad=(26, 8, 14, 14))
    pack("boom", F, x, y, 20, "img/ev_mag_boom.webp", data)
if want("fire"):
    im = Image.open(src("ev_mag_fire.webp")).convert("RGBA").resize((95, 29), Image.BOX)
    a = np.array(im).astype(float)
    a[..., 3] = np.where(a[..., 3] >= 120, 255, 0)
    F, x, y = loop_fire(a, 8, np.random.default_rng(3))
    pack("fire", F, x, y - 4, 12, "img/ev_mag_fire.webp", data)
if want("ring"):
    a = load("ev_mag_ring.webp")
    F, x, y = ring_anim(a, 196, 122, np.random.default_rng(4))
    pack("ring", F, x, y, 20, "img/ev_mag_ring.webp", data)

def wave(R, n, pal, seed, W=34, blades=1.0, hi=13):
    """땅을 따라 번지는 빛 물결(세로 0.55 = 판정과 같게): 줄이 아니라 도트 무리 + 솟는 빛 풀잎"""
    rng = np.random.default_rng(seed)
    pal = np.array(pal, float)
    H, Wd, T = int(R * 0.55 * 2) + 30, R * 2 + 8, 24
    cx, cy = Wd // 2, int(R * 0.55) + T
    y, x = np.mgrid[0:H, 0:Wd]
    d = np.hypot(x - cx, (y - cy) / 0.55)
    d0 = d + (noise(H, Wd, 22, rng) - 0.3) * R * 0.34 + (noise(H, Wd, 7, rng) - 0.5) * 9  # 울퉁불퉁한 앞줄
    N = noise(H, Wd, 7, rng) * 0.6 + rng.random((H, Wd)) * 0.4
    m = int(R * 0.62 * blades)
    A, L, P = rng.random(m) * 2 * math.pi, 0.35 + rng.random(m) * 0.65, rng.random(m) * 0.16
    F = []
    for i in range(n):
        t = (i + 0.6) / n
        fr = R * ease(t * 1.35, 2.4)
        fade = 1 if t < 0.45 else 1 - (t - 0.45) / 0.55
        u = np.clip((fr - d0) / (W * (1 - 0.35 * t)), 0, 1)
        o = np.zeros((H, Wd, 4))
        v = (u > 0) & (u < 1) & (d < R) & (N < np.sin(math.pi * np.clip(u * 0.8 + 0.2, 0, 1)) * 0.52 * fade)
        k = np.clip((u * len(pal)).astype(int), 0, len(pal) - 1)
        o[v, :3], o[v, 3] = pal[k[v]], 255
        # 물결이 지나간 자리에서 솟는 빛 풀잎
        for j in range(m):
            e = t - P[j]
            r = R * ease(max(0, e) * 1.35, 2.4)
            h = int(hi * L[j] * min(1, r / (R * 0.4)) * max(0, 1 - max(0, t - 0.4) / 0.5))
            X, Y = int(cx + math.cos(A[j]) * r), int(cy + math.sin(A[j]) * r * 0.55)
            for q in range(h):
                if 0 <= Y - q < H and 0 <= X < Wd:
                    c = pal[min(len(pal) - 1, int((1 - q / max(1, h)) * len(pal)))]
                    o[Y - q, X, :3], o[Y - q, X, 3] = c, 255
                    if q < h * 0.35 and X + 1 < Wd:
                        o[Y - q, X + 1, :3], o[Y - q, X + 1, 3] = pal[-1], 255
        F.append(o)
    return F, cx, cy


# ---------- 나머지 직업: 있는 스킬 그림 → 장면 ----------
RED, GOLD, VIO, GRN, ICE, TEAL, BLUE = (255, 214, 190), (255, 250, 214), (236, 214, 255), (236, 255, 206), (232, 252, 255), (214, 255, 240), (224, 240, 255)
DR, DG, DV, DGR, DT, DB = (60, 10, 16), (150, 92, 24), (30, 14, 52), (20, 70, 40), (10, 60, 60), (30, 60, 130)


def F_(p, w=None, px=0.5, py=0.5, q=1.0, seed=1, cut=110, keep=None):
    a = art(p, w, cut, keep)
    return Fld(a, a.shape[1] * px, a.shape[0] * py, q, seed)


def hole(rx, ry, cx=0.5, cy=0.5):  # 가운데(캐릭터)를 비움
    return lambda x, y: ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1


def brown(f):  # 붉은 땅 갈라짐 → 흙빛 (모든 직업이 쓰는 금 간 땅)
    a = f.a
    l = a[..., :3] @ np.array([0.3, 0.59, 0.11])
    red = (a[..., 0] > a[..., 1] * 1.7) & (l > 34)
    a[..., 3] = np.where((red & (l > 60)) | (l > 105), 0, a[..., 3])
    for i, c in enumerate((1.0, 0.82, 0.66)):
        a[..., i] = l * c * 1.15 + 14
    return f


def red(f):  # 노란 빛 → 붉은 빛 (힐러가 적을 칠 때)
    a = f.a
    l = a[..., :3] @ np.array([0.3, 0.59, 0.11]) / 255
    for i, (lo, hi) in enumerate(((150, 255), (10, 226), (26, 206))):
        a[..., i] = lo + (hi - lo) * np.clip((l - 0.45) / 0.5, 0, 1) ** (1 if i else 0.6)
    return f


def flap(p, w, n=8, amp=0.16, cut=110):
    """날개짓(도는 그림): 가운데를 붙박이로 두고 좌우 폭이 늘었다 줄었다"""
    a = art(p, w, cut)
    h, w = a.shape[:2]
    F = []
    y, x = np.mgrid[0:h, 0:w]
    for i in range(n):
        s = math.sin(i / n * 2 * math.pi)
        k = 1 - amp * (0.5 + 0.5 * s)
        d = np.abs(x - w / 2) / (w / 2)
        u = np.floor((x - w / 2) / k + w / 2).astype(int)
        v = np.floor(y + s * d * d * h * 0.07).astype(int)
        ok = (u >= 0) & (u < w) & (v >= 0) & (v < h)
        o = np.zeros_like(a)
        o[ok] = a[v[ok], u[ok]]
        F.append(o)
    return F, w // 2, h // 2


def shine(f, n=10, amp=0.75, col=(255, 255, 255)):
    """빛 띠가 비스듬히 훑고 지나감(도는 그림)"""
    v = f.along(0.8, 0.6)
    F = []
    for i in range(n):
        k = np.clip(1 - np.abs(v - (i / n * 1.7 - 0.3)) / 0.09, 0, 1)
        k = (np.round(k * 2) / 2 * amp)[..., None]
        o = f.a.copy()
        o[..., :3] = o[..., :3] * (1 - k) + np.array(col) * k
        F.append(o)
    return F, f.px, f.py


def unfold(f, n=18, hot=GOLD, end=DG):
    """날개 펴기: 가운데에서 양옆으로"""
    B = f.wide * 0.2 + f.nz(3) * 0.03
    D = 0.5 + (1 - f.up) * 0.2 + f.nz() * 0.4
    return anim(f, n, B, D, 14, sc=lambda t: (0.35 + 0.7 * ease(t * 3, 3), 0.8 + 0.22 * ease(t * 3, 3)), hot=hot, end=end)


def drop(f, n=16, hot=(255, 255, 255), end=None):
    """하늘에서 내려꽂히는 기둥 → 가운데로 가늘어지며 사라짐"""
    B = f.up * -0.08 + 0.08 + f.nz(3) * 0.02
    D = 0.5 + (1 - f.wide) * 0.4 + f.nz() * 0.16
    return anim(f, n, B, D, 8, sc=lambda t: (0.5 + 0.5 * ease(t * 4), 1), ch=3, hot=hot, end=end, hk=0.18)


def close_in(f, n=12, hot=(255, 255, 255), end=None):
    """바깥에서 안으로 조여듦"""
    B = (1 - f.rad) * 0.25
    D = 0.45 + f.rad * -0.1 + 0.1 + f.nz() * 0.5
    return anim(f, n, B, D, 10, sc=lambda t: (1.06 - 0.5 * ease(t, 2),) * 2, hot=hot, end=end, hk=0.05)


def crackle(f, n=8):
    """번쩍거림(도는 그림): 가장자리 번개가 떨림"""
    F = []
    for i in range(n):
        N = f.nz(4)
        o = f.a.copy()
        edge = np.hypot((f.x - f.px) / (f.w * 0.36), (f.y - f.h * 0.45) / (f.h * 0.42)) > 1
        o[..., 3] = np.where(edge & (N > 0.62), 0, o[..., 3])
        F.append(o)
    return F, f.px, f.py


def seaf(p, w, n, seed, cut=110):
    f = F_(p, w, cut=cut)
    F, x, y = loop_fire(f.a, n, np.random.default_rng(seed))
    return F, x, y


def fissure(R, arms, seed, n=14, q=0.6):
    """땅이 갈라짐: 가운데에서 뻗는 금 여러 갈래가 하얗게 달아올랐다가 붉게 식고 검은 자국으로 남음"""
    rng = np.random.default_rng(seed)
    H, W = int(R * q) * 2 + 16, R * 2 + 16
    cx, cy = W // 2, H // 2
    B = np.full((H, W), 9.0)  # 나타나는 때 (0~1), 9 = 금이 아님
    def line(x, y, a, L, w, d0):
        d = 0.0
        while d < L:
            st = rng.uniform(7, 13)
            a2 = a + rng.uniform(-0.55, 0.55)
            for k in range(int(st * 2)):
                x += math.cos(a2) / 2
                y += math.sin(a2) / 2
                d += 0.5
                z = w * max(0, 1 - d / L) ** 0.7 + 0.5
                X, Y = cx + x, cy + y * q
                r = max(0, int(round(z)) - 1)
                for yy in range(int(Y - r * 0.6), int(Y + r * 0.6) + 1):
                    for xx in range(int(X - r), int(X + r) + 1):
                        if 0 <= yy < H and 0 <= xx < W:
                            B[yy, xx] = min(B[yy, xx], (d0 + d) / R)
            if d > 24 and L - d > 26 and rng.random() < 0.3:
                line(x, y, a2 + rng.choice([-1, 1]) * rng.uniform(0.5, 0.95), (L - d) * rng.uniform(0.35, 0.7), w * max(0, 1 - d / L) * 0.75, d0 + d)
            a = a + rng.uniform(-0.12, 0.12)
    for i in range(arms):
        a = (i + rng.uniform(-0.28, 0.28)) / arms * 2 * math.pi
        line(math.cos(a) * 5, math.sin(a) * 5, a, R * rng.uniform(0.72, 0.99), 3.4, 0)
    on = B < 9
    # 갈라진 틈의 위쪽 = 어두운 턱, 아래쪽 = 밝은 턱
    lip = np.zeros_like(on); lip[1:] = on[:-1]; lip &= ~on
    top = np.zeros_like(on); top[:-1] = on[1:]; top &= ~on
    B2 = np.minimum(np.where(lip, np.vstack([np.full((1, W), 9.0), B[:-1]]), 9), np.where(top, np.vstack([B[1:], np.full((1, W), 9.0)]), 9))
    HOT = np.array([(255, 246, 222), (255, 206, 128), (255, 138, 62), (226, 58, 34), (138, 24, 24), (64, 16, 18), (26, 12, 14)], float)
    bay = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
    yy, xx = np.mgrid[0:H, 0:W]
    dith = bay[yy % 4, xx % 4]
    F = []
    for i in range(n):
        t = i / n
        go = ease((i + 1) / 3.2, 2)
        o = np.zeros((H, W, 4))
        a1, a2 = on & (B <= go), (lip | top) & (B2 <= go)
        k = np.clip(t * 9 - 0.6 + B * 1.8 - (dith - 0.5) * 0.5, 0, 6).astype(int)
        o[a1, :3] = HOT[k[a1]]
        o[a1, 3] = 255
        o[a2 & top, :3] = (30, 20, 18)
        o[a2 & lip, :3] = (122, 98, 70) if t > 0.3 else (255, 150, 90)
        o[a2, 3] = 255
        if t > 0.72:
            o[..., 3] = np.where(dith < (t - 0.72) / 0.28 * 1.1, 0, o[..., 3])
        F.append(o)
    return F, cx, cy


def shock(R, n=11, q=0.6, seed=95):
    """바닥을 따라 퍼지는 충격 고리: 앞날은 밝고 얇게, 뒤는 흙먼지 점으로 흩어짐"""
    H, W = int(R * q) * 2 + 30, R * 2 + 30
    cx, cy = W // 2, H // 2
    y, x = np.mgrid[0:H, 0:W].astype(float)
    r = np.hypot(x - cx, (y - cy) / q)
    N = noise(H, W, 7, np.random.default_rng(seed))
    bay = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
    dith = bay[y.astype(int) % 4, x.astype(int) % 4]
    F = []
    for i in range(n):
        t = i / (n - 1)
        fr = 26 + (R - 26) * ease((i + 1) / n, 2.4)
        w = 26 * (1 - t) ** 0.8 + 5
        u = (fr + (N - 0.5) * 7 * (0.3 + t) - r) / w  # 0 앞날 → 1 꼬리
        o = np.zeros((H, W, 4))
        on = (u >= 0) & (u < 1) & (dith < (1.15 - u) * (1.25 - t * 0.95))
        k = np.clip(u * 3.2 + t * 2.6, 0, 4).astype(int)
        o[..., :3] = np.array([(255, 255, 255), (255, 232, 196), (226, 178, 128), (164, 128, 92), (112, 88, 66)], float)[k]
        o[..., 3] = np.where(on, 255, 0)
        F.append(o)
    return F, cx, cy


def blade(f, n=14):
    """땅에서 칼날이 치솟았다가 붉게 식으며 끝부터 부서짐"""
    N = f.nz()
    D = 0.5 + (1 - f.up) * 0.22 + N * 0.3
    B = (1 - f.up) * 0.02
    return anim(f, n, B, D, 4, sc=lambda t: (1, (0.35, 1.16, 1.06)[int(t * n)] if t * n < 3 else 1), hot=(255, 240, 230), end=DR, hk=0.17)


def tips(p, w):
    """거꾸로 세운 칼의 날만"""
    im = Image.open(src(p)).convert("RGBA").rotate(180)
    im = im.crop((0, 0, im.width, round(im.height * 0.6)))
    im = im.convert("RGBa").resize((w, round(im.height * w / im.width)), Image.LANCZOS).convert("RGBA")
    a = np.array(im).astype(float)
    a[..., 3] = np.where(a[..., 3] >= 120, 255, 0)
    return Fld(a, w / 2, a.shape[0] - 3, 1, 90)


# 이름: (원본, fps, 만드는 법)
ART = {
    "wbld": ("ev_war_sword.webp", 20, lambda p: blade(tips(p, 58))),
    # 검사
    "wspin": ("fx_spin.png", 26, lambda p: spin(F_(p, 206, q=0.747, seed=2, keep=hole(0.24, 0.24)), 14, hot=ICE, end=(20, 70, 90))),
    "wrage": ("j2_fx_war.webp", 14, lambda p: orbit(F_(p, 104, q=0.62, seed=3, cut=150, keep=hole(0.2, 0.2)), 12, dr=-1, arc=0.5)),
    "wgo": ("j2_fx_war.webp", 24, lambda p: spin(F_(p, 176, q=0.66, seed=4, cut=150, keep=hole(0.18, 0.18)), 13, a0=0.4, dr=-1, hot=RED, end=DR)),
    "wring": ("ev_war_ring.webp", 26, lambda p: spin(F_(p, 260, q=0.563, seed=8, cut=140), 13, a0=2.2, hot=(255, 236, 224), end=DR)),
    "wwave": ("ev_war_wave.webp", 16, lambda p: flow(F_(p, 88, seed=9), 6, st=0.62)),
    "wwave2": ("ev_war_wave2.webp", 16, lambda p: flow(F_(p, 62, seed=10), 6, st=0.62)),
    "waura": ("ev_war_aura.webp", 12, lambda p: seaf(p, 84, 8, 11)),
    "wspark": ("ev_war_spark.webp", 24, lambda p: burst(F_(p, 230, seed=12), 13, hot=(255, 240, 230), end=DR)),
    "wstuck": ("ev_war_stuck.webp", 16, lambda p: rise(F_(p, 140, py=0.86, seed=13), 14, hot=RED, end=DR, keep=0.55, s0=0.9)),
    # 모두: 금 간 땅
    "crack": ("ev_war_crack.webp", 20, lambda p: (lambda f: anim(f, 14, f.rad * 0.22 + f.nz(4) * 0.06, 0.66 + f.nz(4) * 0.4 - f.rad * 0.1, 4, hk=0.01))(brown(F_(p, 240, seed=14, cut=60)))),
    "crack2": ("ev_war_crack.webp", 18, lambda p: (lambda f: anim(f, 11, f.rad * 0.24 + f.nz(5) * 0.06, 0.66 + f.nz(4) * 0.4 - f.rad * 0.1, 4, hk=0.01))(brown(F_(p, 410, seed=15, cut=60)))),
    # 수호기사
    "gbash": ("grd_bash.webp", 26, lambda p: wipe(F_(p, 104, seed=20, cut=140), 9, 0.3, 0.95, hot=GOLD, end=DB)),
    "gbar": ("grd_bar.webp", 12, lambda p: shine(F_(p, 92, py=1, seed=21, cut=120), 12)),
    "gbar2": ("grd_bar2.webp", 14, lambda p: crackle(F_(p, 106, py=1, seed=22, cut=120), 6)),
    "gup": ("grd_bar.webp", 22, lambda p: rise(F_(p, 132, py=0.96, seed=23, cut=120), 12, hot=(255, 255, 255), end=DB, keep=0.35)),
    "gboom": ("grd_boom.webp", 22, lambda p: burst(F_(p, 330, py=0.56, seed=24, cut=120), 14, hot=GOLD, end=DG)),
    "gring": ("grd_ring.webp", 22, lambda p: close_in(F_(p, 380, py=0.55, seed=25, cut=130), 13, hot=(196, 220, 255), end=DB)),
    "gpil": ("grd_pillar.webp", 20, lambda p: drop(F_(p, 190, py=0.86, seed=26, cut=130), 16, hot=(255, 255, 255), end=DG)),
    # 궁수
    "afan": ("fx_fan.png", 26, lambda p: wipe(F_(p, 124, px=0.0, seed=30), 9, hot=GRN, end=DGR, tail=0.24, rad=True)),
    "arw": ("j3_arc_arrow.webp", 14, lambda p: flow(F_(p, 40, seed=31), 4, st=0.5, ch=0, head=0.6)),
    "abig": ("j2_fx_arrow.webp", 18, lambda p: flow(F_(p, 150, px=0.62, seed=32, cut=130), 8, st=0.75, ch=2.4, head=0.34)),
    "aring": ("j3_arc_ring.webp", 20, lambda p: rise(F_(p, 210, py=0.72, seed=33, cut=120), 16, hot=GRN, end=DGR, top=False, keep=0.5)),
    "aseek": ("ev_arc_seek.webp", 16, lambda p: flow(F_(p, 56, seed=34, cut=130), 6, st=0.6, ch=1.6, head=0.4)),
    "asun": ("ev_arc_sun.webp", 18, lambda p: flow(F_(p, 134, seed=35, cut=130), 8, st=0.7, ch=3, head=0.36)),
    "aburst": ("ev_arc_burst.webp", 22, lambda p: burst(F_(p, 256, seed=36, cut=130), 15, hot=(255, 255, 255), end=DG)),
    "awind": ("ev_arc_wind.webp", 16, lambda p: orbit(F_(p, 96, q=0.6, seed=37, cut=130), 12, arc=0.8)),
    "astick": ("ev_arc_stick.webp", 24, lambda p: rise(F_(p, 66, py=0.86, seed=38, cut=130), 9, hot=(255, 255, 255), end=DG, keep=0.3)),
    # 힐러
    "hdome": ("fx_heal.png", 20, lambda p: rise(F_(p, 108, py=0.86, seed=40), 13, hot=(240, 255, 226), end=(60, 140, 80), top=False, keep=0.4)),
    "himp": ("j2_fx_impact.webp", 22, lambda p: rise(F_(p, 206, py=0.7, seed=41, cut=130), 13, hot=(255, 255, 255), end=DG, keep=0.32)),
    "hspear": ("j2_fx_spear.webp", 14, lambda p: shine(F_(p, 42, py=0.97, seed=42, cut=140), 6, amp=0.6)),
    "hwing": ("j3_hea_wing.webp", 10, lambda p: flap(p, 68, 8, cut=120)),
    "hsp2": ("ev_hea_spear.webp", 14, lambda p: shine(F_(p, 76, py=0.95, seed=43, cut=140), 6, amp=0.6)),
    "hred": ("j2_fx_impact.webp", 24, lambda p: rise(red(F_(p, 84, py=0.7, seed=48, cut=130)), 11, hot=(255, 236, 226), end=DR, keep=0.3)),
    "hwgo": ("j3_hea_wing.webp", 20, lambda p: unfold(F_(p, 170, py=0.6, seed=49, cut=120), 24, end=(110, 150, 210))),
    "hhit": ("ev_hea_hit.webp", 22, lambda p: rise(F_(p, 160, py=0.92, seed=44, cut=130), 12, hot=(255, 255, 255), end=DG, keep=0.32)),
    "hpil": ("ev_hea_pillar.webp", 20, lambda p: drop(F_(p, 134, py=0.92, seed=45, cut=140), 15, hot=(255, 255, 255), end=DG)),
    "hwings": ("ev_hea_wings.webp", 20, lambda p: unfold(F_(p, 214, py=0.6, seed=46, cut=130), 26)),
    "hangel": ("ev_hea_angel.webp", 18, lambda p: rise(F_(p, 98, py=0.98, seed=47, cut=130), 22, hot=(255, 255, 255), end=DG, top=False, keep=0.5, ch=1.5)),
    # 암살자
    "scloud": ("j3_ass_cloud.webp", 22, lambda p: smoke(F_(p, 116, py=0.62, seed=50, cut=130), 14, end=DV)),
    "ssmk": ("j3_ass_smoke.webp", 18, lambda p: smoke(F_(p, 176, py=0.74, seed=51, cut=130), 20, end=DV)),
    "sesmk": ("ev_ass_smoke.webp", 18, lambda p: smoke(F_(p, 190, py=0.7, seed=52, cut=130), 20, end=DV)),
    "scut": ("ev_ass_cut.webp", 26, lambda p: wipe(F_(p, 126, seed=53), 9, 0.9, -0.44, hot=(255, 255, 255), end=DV)),
    "scross": ("ev_ass_cross.webp", 26, lambda p: burst(F_(p, 140, seed=54), 10, hot=(255, 255, 255), end=DV, s0=0.7, pad=8)),
    "sburst": ("ev_ass_burst.webp", 22, lambda p: burst(F_(p, 216, seed=55), 14, hot=(240, 226, 255), end=DV)),
    "sdash": ("j2_fx_dash.webp", 24, lambda p: wipe(F_(p, 214, seed=56, cut=130, keep=lambda x, y: y > 0.09), 11, hot=VIO, end=DV, tail=0.36)),
    "sknife": ("ev_ass_knife.webp", 16, lambda p: flow(F_(p, 60, seed=57, cut=130), 6, st=0.6, ch=1.6, head=0.45)),
    # 네크로맨서
    "npil": ("nec_pillar.webp", 20, lambda p: rise(F_(p, 76, py=0.86, seed=60, cut=120), 13, hot=VIO, end=DV, top=False, keep=0.35)),
    "nslam": ("nec_slam.webp", 22, lambda p: rise(F_(p, 300, py=0.8, seed=61, cut=120), 13, hot=VIO, end=DV, keep=0.32)),
    "ngiant": ("nec_giant.webp", 18, lambda p: rise(F_(p, 184, py=0.9, seed=62, cut=120), 17, hot=VIO, end=DV, top=False, keep=0.45)),
    "nbone": ("ev_nec_bone.webp", 22, lambda p: rise(F_(p, 196, py=0.86, seed=63), 14, hot=VIO, end=DV, keep=0.35)),
    "nblood": ("ev_nec_blood.webp", 18, lambda p: rise(F_(p, 144, py=0.9, seed=64), 15, hot=(255, 210, 220), end=DR, top=False, keep=0.4, ch=2)),
    "nflame": ("ev_nec_flame.webp", 22, lambda p: (lambda f: anim(f, 12, f.along() * 0.24, 0.42 + f.along() * 0.25 + f.nz() * 0.36, 8, ch=7, hot=(240, 255, 250), end=DT, hk=0.14))(F_(p, 256, px=0.02, seed=65))),
    "nsea": ("ev_nec_sea.webp", 12, lambda p: seaf(p, 146, 8, 66)),
}
for k, (p, fps, fn) in ART.items():
    if want(k):
        F, x, y = fn(p)
        pack(k, F, x, y, fps, os.path.relpath(src(p), ROOT), data)
WAVE = {
    "hwav": (84, 13, [(232, 255, 190), (170, 236, 122), (108, 200, 96), (62, 150, 80)], 80, 40, 1.1, 12, 24),
    "hwav2": (200, 20, [(232, 255, 190), (170, 236, 122), (108, 200, 96), (62, 150, 80)], 81, 84, 1.0, 20, 24),
}
for k, v in WAVE.items():
    if want(k):
        F, x, y = wave(*v[:7])
        pack(k, F, x, y, v[7], "tools/build-skfx.py wave", data)
for k, (R, arms, seed) in {"wfis": (212, 11, 91)}.items():
    if want(k):
        F, x, y = fissure(R, arms, seed)
        pack(k, F, x, y, 16, "tools/build-skfx.py fissure", data)
if want("wshk"):
    F, x, y = shock(212)
    pack("wshk", F, x, y, 24, "tools/build-skfx.py shock", data)
# 날리는 조각 (한 프레임 = 조각 하나)
CHK = {
    "cfea": ([("ev_hea_feather.webp", 0.5)], 24, 8),
    "cgfe": ([("ev_arc_feather.webp", 0.5)], 24, 6),
    "cshd": ([("grd_shard.webp", 0.36)], 28, 10),
    "cstn": ([("ev_nec_bone.webp", 0.8)], 20, 7),
    "crck": ([("j3_war_rock.webp", 0.6)], 20, 5),
}
for k, (fs, w, n) in CHK.items():
    if want(k):
        F, x, y = chunks(fs, w, n)
        pack(k, F, x, y, 1, os.path.relpath(src(fs[0][0]), ROOT), data)

with open(DATA, "w") as fp:
    fp.write('"use strict";\n/* tools/build-skfx.py가 만든 파일 — 직접 고치지 말 것. 스킬 연출 시트 정보 (js/skfx.js가 씀)\n'
             "   w/h=프레임 크기, n=프레임 수, cols=열 수, px/py=기준점 */\n")
    fp.write("// prettier-ignore\nvar SKFX_DATA = " + json.dumps(data, ensure_ascii=False) + ";\n")
