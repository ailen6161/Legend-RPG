#!/usr/bin/env python3
"""전방향 캐릭터 (유저 2026.12.24 "sprite stacking 방법으로 전방향" · "위에서 안 보고 지금 각도" · "사람 그림 참고하면서")
유저가 그린 앞·옆·뒤 그림(assets-src/char-* · evo-*-char-*)을 줄마다 둥근 층으로 보고 돌려서
img/turn_<직업>.webp (9칸 × 3줄, 칸 CW×CH) 한 장으로 만든다. 새로 그린 그림은 없음.
게임에서는 js/turn.js가 씀 (칸 크기를 바꾸면 거기 TN_W · TN_H도).
칸 = 0 앞 → 22.5°씩 → 4 오른쪽 옆 → 8 뒤 (왼쪽을 볼 때는 게임이 뒤집어 그림) · 줄 = 서기 · 걷기1 · 걷기2
0·4·8번 칸은 원래 그림(img/ch_*)을 그대로 넣는다.
각도마다 주인공 그림 하나(앞 0~45 · 옆 67~112 · 뒤 135~180)를 돌리고 옆 그림은 가장자리 띠만 채운다
(두 그림을 반씩 붙이면 귀 두 개·눈 세 개가 됨). 자리는 사람 모델을 같은 각도로 돌려 보고 맞춤.
쓰는 법: python3 tools/build-turn.py [직업…]  (진화는 끝에 e: ware)"""
import importlib.util, os, re, sys
import numpy as np, cv2
from PIL import Image, ImageFilter
from scipy.interpolate import PchipInterpolator

sys.dont_write_bytecode = True
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sp = importlib.util.spec_from_file_location("cc", ROOT + "/tools/cut-chars.py")
cc = importlib.util.module_from_spec(sp)
sp.loader.exec_module(cc)
EV = {"__file__": ROOT + "/tools/cut-evo.py"}  # 진화 자르기 도구에서 함수만 (끝의 만들기 줄은 빼고)
src = open(ROOT + "/tools/cut-evo.py").read()
exec(compile(src[: src.index("\nfor j in sys.argv")], "cut-evo", "exec"), EV)

Q = 3  # 게임 크기의 몇 배로 계산하나
CW, CH = 60, 56  # 한 칸 (머리 가운데가 칸 가운데, 발끝이 칸 아래)
# neck 턱 줄 · leg 다리 시작 줄(게임 px) · ear/ear2 앞쪽·뒤쪽 비스듬할 때 가장자리에 쓸 옆 그림의 앞쪽 끝(-1 뒤 ~ 1 앞)
# ue=1 먼 쪽 끝 장식(깃털)이 안 잘리게 · bs=0 / bh=0 뒤쪽 비스듬할 때 몸 / 머리에는 띠를 안 붙임 · mb 뒤 그림을 뒤집어 씀(깃털이 앞 그림과 같은 쪽에 오게) · mf 앞 그림을 뒤집어 씀 · nb 뒤 그림이 없는 직업
CFG = {
    "war": dict(neck=22, leg=36, ear=-0.35, ear2=-0.05),
    "arc": dict(neck=21, leg=34, ear=-0.92, ear2=-0.1, mb=1, bh=0),
    "hea": dict(neck=21, leg=32, ear=-0.6, ear2=-0.2, bs=0, bh=0),
    "mag": dict(neck=25, leg=37, ear=-0.3, ear2=-0.3, nb=1),
    "ass": dict(neck=20, leg=33, ear=-0.4, ear2=-0.2, nb=1),
    "nec": dict(neck=24, leg=38, ear=-0.7, ear2=-0.4, mf=1),
    "grd": dict(neck=23, leg=41, ear=-0.3, ear2=-0.35, bs=0, bh=0),
    "ware": dict(neck=22, leg=37, ear=-0.35, ear2=-0.05),
    "arce": dict(neck=22, leg=36, ear=-0.75, ear2=-0.7, ue=1, bh=0),
    "heae": dict(neck=24, leg=38, ear=-0.5, ear2=-0.2),
    "mage": dict(neck=25, leg=40, ear=-0.5, ear2=-0.3),
    "asse": dict(neck=21, leg=35, ear=-0.5, ear2=-0.2),
    "nece": dict(neck=27, leg=42, ear=-0.5, ear2=-0.3),
    "grde": dict(neck=24, leg=41, ear=-0.4, ear2=-0.3, mb=1, bs=0, bh=0),
}
# 비스듬한 정도(0 · 22.5 · 45)마다: 띠가 시작하는 자리 · 얼굴 가운데가 옮겨 간 자리 · 먼 쪽 끝에 보이는 그림 자리
KA, K1, K0, UE = [0, 22.5, 45], [1, 0.93, 0.76], [0, 0.22, 0.42], [1, 0.96, 0.86]
SIDE = {67.5: 80, 90: 90, 112.5: 103}  # 옆 그림이 주인공일 때 돌려 보일 각도


def raw(j):
    """큰 그림(게임 크기 × Q)으로 자른 프레임. 옆은 모두 오른쪽을 봄"""
    o = {}
    if j in cc.F:
        im, a, lab, bs = cc.blobs(j)
        for k, i in cc.F[j].items():
            o[k] = np.array(cc.cut(im, a, lab, bs[i], cc.HT[j] * Q)).astype(np.int32)
        for k in [k for k in o if k.startswith("left")]:
            o["right" + k[4:]] = o.pop(k)[:, ::-1].copy()
        return o
    b = j[:-1]
    im = Image.open("%s/assets-src/evo-%s-char-src.webp" % (ROOT, b)).convert("RGBA")
    a = np.array(im)
    n, lab, st, _ = cv2.connectedComponentsWithStats((a[..., 3] > 140).astype("u1"), 8)
    bs = [(i, tuple(st[i][:4])) for i in range(1, n) if st[i][4] > 3000]
    bs.sort(key=lambda q: ((q[1][1] + q[1][3] // 2) // (im.size[1] // 3), q[1][0]))
    for f, (i, (x, y, w, h)) in zip(EV["FR"], bs):
        if f:
            sub = a[y : y + h, x : x + w].copy()
            sub[cv2.dilate((lab[y : y + h, x : x + w] == i).astype("u1"), np.ones((5, 5), "u1")) == 0] = 0
            o[f] = np.array(EV["small"](EV["chibi"](Image.fromarray(sub), EV["CHIN"][b]), EV["HT"][b] * Q)).astype(np.int32)
    return o


def fill(im, mask):
    """mask 밖을 가장 가까운 mask 안 색으로"""
    _, l = cv2.distanceTransformWithLabels((~mask).astype("u1"), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.where(mask)
    m = np.zeros(l.max() + 1, int)
    m[l[ys, xs]] = np.arange(len(ys))
    k = m[l]
    return im[ys[k], xs[k]][..., :3]


class Pic:
    """그림 한 장: 줄마다 가운데 c · 반폭 r (머리는 그 줄 그대로, 몸은 위아래로 넉넉히 = 다리·망토 모양이 안 찌그러지게)"""

    def __init__(s, im, neck, leg):
        H, s.W = im.shape[:2]
        s.H, s.m = H, im[..., 3] > 90
        lo, hi = np.full(H, np.nan), np.full(H, np.nan)
        for y in range(H):
            x = np.where(s.m[y])[0]
            if len(x):
                lo[y], hi[y] = x[0], x[-1]
        ok = ~np.isnan(lo)
        lo, hi = [np.interp(np.arange(H), np.where(ok)[0], v[ok]) for v in (lo, hi)]
        a, b = int(H * 0.1), int(H * 0.42)
        s.cx = float(np.median((lo[a:b] + hi[a:b]) / 2))
        L, R = lo.copy(), hi.copy()
        for y in range(H):
            w = 0 if y < neck else (2 * Q if y < leg - 3 * Q else 5 * Q)
            if y < neck:
                q = slice(max(0, y - w), min(neck, y + w + 1))
            else:
                q = slice(max(neck, y - w), min(H, y + w + 1))
            L[y], R[y] = lo[q].min(), hi[q].max()
        k = lambda v: cv2.GaussianBlur(np.pad(v, 9, "edge").reshape(-1, 1).astype(np.float32), (1, 9), 0, sigmaY=2.2)[9:-9, 0]
        n = max(1, neck - 2)
        md = lambda v: np.array([np.median(np.pad(v, 3, "edge")[i : i + 7]) for i in range(len(v))])
        L, R = np.r_[md(L[:n]), k(L)[n:]], np.r_[md(R[:n]), k(R)[n:]]
        s.c, s.r = (L + R) / 2 - s.cx, (R - L) / 2 + 0.5
        e = cv2.erode(s.m.astype("u1"), np.ones((3, 3), "u1"), iterations=2, borderValue=0) > 0
        s.t = fill(im, e)  # 바깥 어두운 테두리는 빼고 (돌린 뒤 새로 그림)

    def look(s, y, u):
        i = np.clip(np.round(u + s.cx).astype(int), 0, s.W - 1)
        return s.t[y, i], s.m[y, i]


def hires(m, a):
    F, S, B, cfg = m
    H, W = F.H, CW * Q
    neck = cfg["neck"] * Q
    ca, sa = np.cos(np.radians(a)), np.sin(np.radians(a))
    t = (1 - ca) / 2
    hw = np.sqrt(((F.r * (1 - t) + B.r * t) * ca) ** 2 + (S.r * sa) ** 2)
    ct = (F.c * (1 - t) + B.c * t) * ca + S.c * sa
    prim = "F" if a <= 50 else "S" if a < 120 else "B"
    out = np.zeros((H, W, 4), "u1")
    sx = np.arange(W) - W / 2 + 0.5
    q_ = a if prim == "F" else 180 - a
    k1, k0, ue = [np.interp(q_, KA, v) for v in (K1, K0, UE)]
    ue = max(ue, cfg.get("ue", 0))
    band = lambda hd: k1 < 1 and (prim == "F" or cfg.get("bh" if hd else "bs", 1))  # 가장자리에 옆 그림 띠를 붙이나
    fs = [PchipInterpolator([-k, k0, 1], [-1, 0, ue]) for k in (k1, 1)]
    for y in range(H):
        u = (sx - ct[y]) / hw[y]
        ok = np.abs(u) <= 1
        q = u[ok]
        hd = y < neck
        if prim == "S":
            c, al = S.look(y, S.c[y] + S.r[y] * np.cos(np.arcsin(q) - np.radians(SIDE[a])))
        else:
            P, z = (F, q) if prim == "F" else (B, -q)
            on = band(hd)
            cP, mP = P.look(y, P.c[y] + P.r[y] * (fs[0](np.clip(z, -k1, 1)) if on else fs[1](z)))
            c, al = cP.astype(float), mP & ((z >= -k1) | (not on))
            if on and al.any():
                z0 = z[al].min()  # 주인공 그림이 실제로 끝나는 자리 → 띠를 바로 옆에 붙임
                if y < cfg["leg"] * Q or z0 < -k1 + 0.2:
                    e = (z0 - z) / (1 - k1)  # 띠 안쪽 0 → 바깥 1
                    st = (e > -0.25) & (e <= 1)
                    e = np.clip(e, 0, 1)
                    if prim == "F":
                        d = np.interp(e, [0, 1], [cfg["ear"] if hd else -0.25, -1])
                    else:
                        d = np.interp(e, [0, 1], [-0.75, cfg["ear2"]] if hd else [-0.2, 0.55])
                    cS, mS = S.look(y, S.c[y] + S.r[y] * d)
                    w = np.clip((z - z0) / (0.25 * (1 - k1)), 0, 1)[:, None]  # 이음매는 섞음
                    c = np.where((st & (mS | al))[:, None], c * w + cS * (1 - w), c)
                    al = al | (st & mS)
        out[y, ok] = np.clip(np.concatenate([c, np.where(al, 255, 0)[:, None]], 1), 0, 255)
    return out


def small(R, ev=False):
    """게임 크기로 줄이고(cut-chars.py와 같은 방법) 부스러기를 지우고 바깥 한 줄을 어둡게"""
    H, W = R.shape[:2]
    f = R.astype(np.float32)
    pre = np.dstack([f[..., :3] * f[..., 3:] / 255, f[..., 3]]).astype("u1")
    s = np.array(Image.fromarray(pre, "RGBA").resize((W // Q, H // Q), Image.BOX)).astype(np.float32)
    al = s[..., 3]
    rgb = np.where(al[..., None] > 0, s[..., :3] * 255 / np.maximum(al[..., None], 1), 0)
    o = np.dstack([np.clip(rgb, 0, 255), np.where(al > 110, 255, 0)]).astype("u1")
    n, l, st, _ = cv2.connectedComponentsWithStats((o[..., 3] > 0).astype("u1"), 4)
    for i in range(1, n):
        if st[i][4] < 9:
            o[l == i] = 0
    M = o[..., 3] > 0
    p = np.pad(M, 1)
    ed = M & ~(p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:])
    if ev:  # 진화 그림은 cut-evo.py처럼 또렷하게 + 진한 테두리
        im = Image.fromarray(np.dstack([fill(o.astype(int), M).astype("u1"), np.full(M.shape, 255, "u1")]), "RGBA")
        sh = np.array(im.convert("RGB").filter(ImageFilter.UnsharpMask(1.0, 90, 2)))
        o[M, :3] = sh[M]
    o[ed, :3] = (o[ed, :3] * (0.24 if ev else 0.42) + np.array([16, 10, 16]) * 0.45).astype("u1")
    return o


def tint(im, k, to, amt):
    """k인 칸의 색을 to 쪽으로 (밝기는 그대로)"""
    c = im[..., :3].astype(np.float32)
    l = c.mean(-1, keepdims=True)
    t = np.array(to, np.float32)
    im[..., :3] = np.where(k[..., None], np.clip(c * (1 - amt) + t * (l / t.mean()) * amt, 0, 255), c).astype(im.dtype)


def make_back(j, f, cfg):
    """뒤 그림이 없는 마법사·암살자: 유저가 그린 진화 뒷모습을 자기 색·크기에 맞춰서 (마법사 모자는 자기 앞 그림)"""
    ev = raw(j + "e")
    for k, fr in (("back", "front"), ("back2", "front2")):
        F = f[fr][:, ::-1].copy()
        H, e = F.shape[0], ev[k]
        if j == "ass":  # 은색 관·끈을 지우고 옷 색을 조금 보라로, 폭은 자기 두건만큼
            e = e.copy()
            c = e[..., :3]
            y = np.arange(e.shape[0])[:, None] < e.shape[0] * 0.5
            silver = (c.mean(-1) > 88) & (np.ptp(c, -1) < 46) & y & (e[..., 3] > 90)
            m = cv2.dilate(silver.astype("u1"), np.ones((5, 5), "u1")) & (e[..., 3] > 90)
            out = e[..., 3] <= 90  # 바깥 배경색이 번져 들어오지 않게 두건 색으로 채워 두고 지움
            base = c.copy()
            base[out] = np.median(c[(~out) & ~(m > 0) & y], 0)
            c[:] = cv2.inpaint(base.astype("u1"), m, 5, cv2.INPAINT_TELEA)
            tint(e, y & ~out, (74, 58, 100), 0.35)
            w = int(e.shape[1] * H / e.shape[0] * 0.86)
            r = np.array(Image.fromarray(e.astype("u1"), "RGBA").resize((w, H), Image.LANCZOS)).astype(np.int32)
            r[..., 3] = np.where(r[..., 3] > 110, 255, 0)
            f[k] = r
            continue
        cut = 17 * Q
        lo = e[int(e.shape[0] * 0.4) :]  # 진화 그림에서 머리카락 아래
        h = H - cut
        w = int(lo.shape[1] * h / lo.shape[0] * 0.86)
        r = np.array(Image.fromarray(lo.astype("u1"), "RGBA").resize((w, h), Image.BOX)).astype(np.int32)
        r[..., 3] = np.where(r[..., 3] > 110, 255, 0)
        c = r[..., :3]
        tint(r, (c[..., 0] > c[..., 2] + 25) & (c[..., 0] > 90), (120, 96, 90), 0.45)
        hx = F.shape[1] - 1 - Pic(f[fr], cfg["neck"] * Q, cfg["leg"] * Q).cx
        ax = Pic(e, 24 * Q, 38 * Q).cx * w / lo.shape[1]
        W = max(F.shape[1], w) + 30 * Q
        o = np.zeros((H, W, 4), np.int32)
        x0, x1 = int(W / 2 - ax), int(W / 2 - hx)
        o[cut:, x0 : x0 + w] = r
        top = F[: cfg["neck"] * Q + 2 * Q].copy()  # 모자만: 챙 아래 머리카락·얼굴은 빼고, 띠의 보석은 옆 띠로 덮음
        c = top[..., :3]
        hair = (c.mean(-1) > 118) & (c[..., 2] > c[..., 0]) | (c[..., 0] > 190) & (c[..., 1] > 130)
        hair &= np.arange(top.shape[0])[:, None] > 17 * Q
        hair = cv2.dilate(hair.astype("u1"), np.ones((3, 3), "u1")) > 0
        for x in range(top.shape[1]):
            ys = np.where(hair[:, x])[0]
            if len(ys):
                top[ys[0] :, x] = 0
        gx0, gx1 = top.shape[1] - GEM[2] * Q, top.shape[1] - GEM[0] * Q
        for i, x in enumerate(range(gx0, gx1)):
            top[GEM[1] * Q : GEM[3] * Q, x] = top[GEM[1] * Q : GEM[3] * Q, gx0 - 1 - i % (3 * Q)]
        k_ = top[..., 3] > 90
        o[: top.shape[0], x1 : x1 + top.shape[1]][k_] = top[k_]
        xs = np.where(o[..., 3].any(0))[0]
        f[k] = o[:, xs[0] : xs[-1] + 1]


GEM = (10, 9, 19, 17)  # 마법사 모자 보석 자리 (앞 그림 게임 px: x0, y0, x1, y1)


def poses(j):
    f, cfg = raw(j), CFG[j]
    if cfg.get("nb"):
        make_back(j, f, cfg)
    if cfg.get("mf"):
        for k in [k for k in f if k.startswith("front")]:
            f[k] = f[k][:, ::-1].copy()
    g = lambda *k: next(f[q] for q in k if q in f)
    P = lambda im: Pic(im, cfg["neck"] * Q, cfg["leg"] * Q)
    B = lambda im: P(im if cfg.get("mb") else im[:, ::-1].copy())  # x가 앞 그림과 같은 쪽을 가리키게
    return [
        (P(f["front"]), P(f["right"]), B(f["back"]), cfg),
        (P(f["front2"]), P(f["right_w1"]), B(f["back2"]), cfg),
        (P(g("front3", "front2")), P(f["right_w2"]), B(g("back3", "back2")), cfg),
    ], f


def sheet(j):
    ps, f = poses(j)
    out = Image.new("RGBA", (CW * 9, CH * 3))
    for r, p in enumerate(ps):
        for i in range(9):
            o = None
            if i in (0, 4, 8) and not (i == 8 and CFG[j].get("nb")):
                n = [("front", "front2", "front3"), ("right", "right_w1", "right_w2"), ("back", "back2", "back3")][i // 4][r]
                q = ROOT + "/img/ch_%s_%s.png" % (j, n)
                if not os.path.exists(q):
                    q = ROOT + "/img/ch_%s_%s2.png" % (j, n[:-1])
                o = np.array(Image.open(q).convert("RGBA"))
                if CFG[j].get("mf" if i == 0 else "mb" if i == 8 else ""):
                    o = o[:, ::-1]
                xs = [np.where(v)[0] for v in o[int(o.shape[0] * 0.1) : int(o.shape[0] * 0.42), :, 3] > 0]
                cx = np.median([(x[0] + x[-1] + 1) / 2 for x in xs if len(x)])
            else:
                o = small(hires(p, i * 22.5), j not in cc.F)
                cx = CW / 2
            im = Image.fromarray(o)
            out.paste(im, (i * CW + int(round(CW / 2 - cx)), r * CH + CH - im.size[1]))
    return out


if __name__ == "__main__":
    for j in sys.argv[1:] or list(CFG):
        s = sheet(j)
        q = ROOT + "/img/turn_%s.webp" % j
        s.save(q, lossless=True, quality=100, method=6)
        print(j, s.size, os.path.getsize(q) // 1024, "KB")
