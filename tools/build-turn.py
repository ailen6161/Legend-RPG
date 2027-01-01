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


# 궁수 (유저 2026.12.27 "궁수 대각선 모습 개이상함"): 깃털 · 화살통이 몸통처럼 둘러 감겨 뭉개졌음
#   → 비스듬한 칸은 둘을 떼어 내고 몸만 돌린 뒤, 찌그러뜨리지 않고 제자리에 다시 붙임. 옆 그림 띠는 안 씀.
# f 깃털 찾을 상자 · q 화살통 다각형 (raw() 좌표). to = 칸 1(앞 45도) · 3(뒤 45도)마다 {f 깃털, q 화살통: (옆으로 옮길 칸, 몸 뒤면 1)}
PART = {
    "arc": dict(
        f=dict(front=(12, 5, 40, 42), front2=(6, 5, 32, 42), back=(3, 9, 40, 50), back2=(9, 6, 42, 47)),
        q=dict(
            front=[(3, 46), (18, 46), (23, 60), (24, 78), (12, 78), (3, 66)],
            front2=[(3, 46), (17, 46), (22, 60), (22, 78), (10, 78), (3, 66)],
            back=[(-1, 48), (6, 38), (17, 40), (24, 51), (42, 70), (50, 73), (73, 98), (72, 105), (64, 109), (48, 93), (38, 81), (28, 77), (12, 67), (-1, 55)],
            back2=[(-1, 42), (6, 32), (18, 33), (25, 46), (42, 66), (50, 70), (73, 97), (73, 105), (64, 108), (48, 90), (38, 78), (28, 75), (10, 64), (-1, 54)],
        ),
        cx=dict(front=57, front2=54, back=46, back2=50),
        r=43,
        turn={1: ((15, 0.93, 0.95), (10, 0.98, 0.8)), 3: ((-9, 0.93, 0.93), (-8, 0.86, 0.97))},
        to={1: dict(f=(8, 0), q=(4, 1)), 3: dict(f=(-2, 0), q=(-13, 0))},
    ),
    "arce": dict(
        f=dict(front=(74, 0, 110, 38), front2=(74, 0, 112, 38), front3=(70, 0, 106, 38), back=(8, 0, 44, 34), back2=(0, 0, 34, 34), back3=(0, 0, 36, 34)),
        q=dict(
            front=[(-1, 44), (20, 42), (27, 62), (28, 82), (12, 82), (-1, 60)],
            front2=[(-1, 44), (22, 42), (28, 62), (28, 82), (14, 82), (-1, 60)],
            front3=[(-1, 44), (18, 44), (24, 62), (26, 82), (12, 82), (-1, 60)],
            back=[(82, 70), (87, 52), (100, 36), (120, 38), (118, 56), (106, 68), (103, 82), (92, 90), (80, 80)],
            back2=[(69, 74), (74, 56), (90, 36), (108, 38), (106, 56), (96, 68), (94, 84), (82, 92), (70, 86)],
            back3=[(74, 90), (74, 76), (80, 56), (92, 36), (111, 38), (110, 56), (99, 68), (97, 82), (84, 95)],
        ),
        cx=dict(front=56, front2=56, front3=52.5, back=60, back2=54, back3=56),
        r=42,
        turn={1: ((15, 0.93, 0.9), (10, 0.96, 0.76)), 3: ((-9, 0.93, 0.95), (-8, 0.84, 0.92))},
        to={1: dict(f=(-9, 0), q=(6, 1)), 3: dict(f=(8, 0), q=(-17, 0))},
    ),
}


def part(j, im, k):
    """그림에서 깃털 · 화살통을 떼어 냄 → (몸만 남은 그림, {f, q: 조각 그림})"""
    c = PART[j]
    H, W = im.shape[:2]
    al = im[..., 3] > 90
    rgb = im[..., :3].astype(int)
    q = np.zeros((H, W), "u1")
    cv2.fillPoly(q, [np.array(c["q"][k], np.int32)], 1)
    q = (q > 0) & al
    x0, y0, x1, y1 = c["f"][k]
    box = np.zeros((H, W), bool)
    box[y0:y1, x0:x1] = True
    f = box & al & ~q & (rgb.mean(-1) > 105) & (np.ptp(rgb, -1) < 48)
    n, l, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(f.astype("u1"), cv2.MORPH_CLOSE, np.ones((5, 5), "u1")), 8)
    f = np.isin(l, [i for i in range(1, n) if st[i][4] > 40])
    f = (cv2.dilate(f.astype("u1"), np.ones((5, 5), "u1")) > 0) & al & ~q & (f | (rgb.mean(-1) < 62) | (np.ptp(rgb, -1) < 40))
    if k.startswith("front"):  # 앞모습 화살통은 머리 · 망토 뒤에 있음: 초록 머리 · 두건 · 망토는 몸에 남김
        g_ = (rgb[..., 1] > rgb[..., 0] + 8) & (rgb[..., 1] > rgb[..., 2] + 8)
        g_ = cv2.morphologyEx(g_.astype("u1"), cv2.MORPH_OPEN, np.ones((2, 2), "u1")) > 0
        q &= ~g_
    q &= ~f
    out = {}
    for n_, m in (("f", f), ("q", q)):
        o = im.copy()
        o[~m] = 0
        out[n_] = o
    m = f | q
    body = im.copy()
    # 몸 = 남은 것 중 큰 덩어리 (조각 둘레에 남은 테두리 부스러기는 버림)
    op = cv2.morphologyEx((al & ~m).astype("u1"), cv2.MORPH_OPEN, np.ones((5, 5), "u1"))
    n, l, st, _ = cv2.connectedComponentsWithStats(op, 8)
    big = l == 1 + np.argmax(st[1:, 4])
    keep = al & ~m & (cv2.dilate(big.astype("u1"), np.ones((7, 7), "u1")) > 0)
    near = cv2.dilate(m.astype("u1"), np.ones((9, 9), "u1")) > 0
    keep &= big | ~near | (cv2.dilate(big.astype("u1"), np.ones((3, 3), "u1")) > 0)
    # 조각이 덮고 있던 자리: 몸 안쪽이거나, 머리를 좌우로 뒤집었을 때 머리인 곳이면 둘레 색으로 메움
    ys, xs = np.mgrid[:H, :W]
    fl = np.round(2 * c["cx"][k] - xs).astype(int)
    mir = keep[ys, np.clip(fl, 0, W - 1)] & (fl >= 0) & (fl < W) & (ys < CFG[j]["neck"] * Q)
    cl = cv2.morphologyEx(np.pad(keep, 30).astype("u1"), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))[30:-30, 30:-30] > 0
    hole = near & ~keep & (mir | (cl & m & (ys >= CFG[j]["neck"] * Q)))
    hole = cv2.morphologyEx((keep | hole).astype("u1"), cv2.MORPH_CLOSE, np.ones((5, 5), "u1")) > 0
    hole = (cv2.morphologyEx(hole.astype("u1"), cv2.MORPH_OPEN, np.ones((5, 5), "u1")) > 0) & ~keep & near
    src = np.where(keep[..., None], rgb, 0).astype("u1")
    src = np.where((keep | hole)[..., None], src, fill(im, cv2.erode(keep.astype("u1"), np.ones((5, 5), "u1")) > 0)).astype("u1")
    ip = cv2.inpaint(src, cv2.dilate(hole.astype("u1"), np.ones((5, 5), "u1")), 4, cv2.INPAINT_TELEA)
    body[..., :3] = np.where(cv2.dilate(hole.astype("u1"), np.ones((3, 3), "u1"))[..., None] > 0, ip, rgb)
    body[..., 3] = np.where(keep | hole, 255, 0)
    return body, out


def archer(j, f, r, i):
    """궁수의 비스듬한 칸 (r 줄 0~2, i 칸 1 · 3): 몸은 세로줄째로 옮겨서(가까운 쪽은 넓게, 먼 쪽은 좁게) 머리카락 · 망토 모양이 안 깨짐"""
    c = PART[j]
    k = [("front", "back"), ("front2", "back2"), ("front3", "back3")][r][i // 2]
    k = k if k in f else k[:-1] + "2"
    im, pc = part(j, f[k], k)
    cx = c["cx"][k]
    if i == 3 and CFG[j].get("mb"):  # 뒤 그림을 뒤집어 쓰는 직업 (깃털이 앞 그림과 같은 쪽)
        im, cx = im[:, ::-1], im.shape[1] - 1 - cx
        pc = {n: v[:, ::-1] for n, v in pc.items()}
    H, w0 = im.shape[:2]
    W = CW * Q
    neck = CFG[j]["neck"] * Q
    R_ = c["r"]
    sx = np.arange(W) - W / 2 + 0.5
    (hs, hn, hf), (bs, bn, bf) = c["turn"][i]  # 가운데가 옮겨 가는 칸 · 가까운 쪽 / 먼 쪽 폭 (머리, 몸)
    g = lambda sh, a, b: np.where(sx < sh, (sx - sh) * R_ / (R_ * a + sh), (sx - sh) * R_ / (R_ * b - sh))
    mh, mb_ = g(hs, hn, hf), g(bs, bn, bf)
    o = np.zeros((H, W, 4), "u1")
    for y in range(H):
        t = np.clip((y - neck + 4) / 8, 0, 1)
        x = np.round(cx + mh * (1 - t) + mb_ * t).astype(int)
        ok = (x >= 0) & (x < w0)
        o[y, ok] = np.clip(im[y, x[ok]], 0, 255)
    for n_, (dx, under) in sorted(c["to"][i].items(), key=lambda v: v[0] == "f"):
        p = pc[n_]
        x = int(round(W / 2 - cx)) + dx
        t = np.zeros_like(o)
        a0, a1 = max(0, -x), min(w0, W - x)
        t[:, x + a0 : x + a1] = np.clip(p[:, a0:a1], 0, 255)
        q = (t[..., 3] > 90) & ((o[..., 3] <= 90) | (not under))
        o[q] = t[q]
    return o


def tone(im, ref, neck):
    """im의 색을 ref(같은 캐릭터의 걷는 그림) 색으로 맞춤: 머리 · 몸 따로, 밝기 순서는 그대로. 얼굴(밝은 살색)은 안 건드림.
    암살자는 서 있는 앞모습만 갈색 얼룩이 져서 걷거나 공격할 때 옷이 바뀌는 것처럼 보였음"""
    o = im.copy()
    for im_y, rf_y in ((slice(0, neck), slice(0, neck)), (slice(neck, None), slice(neck, None))):
        a, b = o[im_y], ref[rf_y]
        la, lb = a[..., :3].mean(-1), b[..., :3].mean(-1)
        top = 96 if im_y.start == 0 else 400
        ma, mb = (a[..., 3] > 90) & (la < top), (b[..., 3] > 90) & (lb < top)
        src = b[mb][np.argsort(lb[mb], kind="stable")][:, :3].astype(np.float32)
        src = cv2.blur(src.reshape(-1, 1, 3), (1, max(3, len(src) // 40) | 1)).reshape(-1, 3)
        rk = np.argsort(np.argsort(la[ma], kind="stable"), kind="stable") / max(1, ma.sum() - 1)
        a[ma, :3] = np.clip(src[(rk * (len(src) - 1)).astype(int)], 0, 255).astype(o.dtype)
    return o


# 나머지 직업의 비스듬한 칸 (유저 2027.1.1 "도트상으로 봤을 때 부자연스럽거나 형태 안나온 거"): 둥글게 감아 돌리고 옆 그림을 띠로 붙이면
#   모자에 검은 빗금 · 방패 두 겹 · 더듬이 뭉개짐이 생겼음 → 궁수처럼 세로줄째로 옮김. 꼭대기(모자 끝 · 더듬이 · 왕관)는 제자리, 얼굴만 돌아감.
# 칸: (가운데가 옮겨 가는 만큼(반폭의 배), 가까운 쪽 폭, 먼 쪽 폭) — 머리, 몸
FLAT = {1: ((0.27, 0.95, 0.95), (0.22, 0.98, 0.82)), 3: ((-0.26, 0.94, 0.93), (-0.22, 0.86, 0.97))}
ROUND = {("war", 1)}  # 옛 방법이 더 좋은 칸


def flat(j, f, r, i):
    k = [("front", "back"), ("front2", "back2"), ("front3", "back3")][r][i // 2]
    im = f[k if k in f else k[:-1] + "2"]
    if i == 3 and CFG[j].get("mb"):
        im = im[:, ::-1]
    neck = CFG[j]["neck"] * Q
    p = Pic(im, neck, CFG[j]["leg"] * Q)
    R_ = min(44, float(np.median(p.r[int(p.H * 0.12) : int(p.H * 0.42)])))
    s = min(R_, 34)
    H, w0 = im.shape[:2]
    W = CW * Q
    sx = np.arange(W) - W / 2 + 0.5
    (hs, hn, hf), (bs, bn, bf) = FLAT[i]
    g = lambda sh, a, b: np.where(sx < sh, (sx - sh) * R_ / (R_ * a + sh), (sx - sh) * R_ / (R_ * b - sh))
    mb_ = g(bs * s, bn, bf)
    o = np.zeros((H, W, 4), "u1")
    for y in range(H):
        u = np.clip((y - H * 0.06) / (neck * 0.62 - H * 0.06), 0, 1)
        mh = g(hs * s * (0.15 + 0.85 * u * u * (3 - 2 * u)), hn, hf)
        t = np.clip((y - neck + 4) / 8, 0, 1)
        x = np.round(p.cx + mh * (1 - t) + mb_ * t).astype(int)
        ok = (x >= 0) & (x < w0)
        o[y, ok] = np.clip(im[y, x[ok]], 0, 255)
    return o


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
        row = np.arange(top.shape[0])[:, None]
        if k == "back2":  # 걷는 앞모습은 챙 바로 밑 머리카락이 모자에 딸려 와 흰 줄로 보였음 → 챙 색으로 덮음
            lit = cv2.dilate((hair & (row > 13 * Q) & (row <= 17 * Q)).astype("u1"), np.ones((3, 3), "u1")) > 0
            lit &= (row > 13 * Q) & (top[..., 3] > 90)
            for y in np.where(lit.any(1))[0]:  # 줄마다 양옆 챙의 색을 이어서 (가운데로 갈수록 조금 어둡게)
                xs = np.where(lit[y])[0]
                ok = np.where(~lit[y] & (top[y, :, 3] > 90))[0]
                l, r_ = ok[ok < xs[0]], ok[ok > xs[-1]]
                if not len(l) or not len(r_):
                    continue
                l, r_ = np.median(c[y, l[-3 * Q :]], 0), np.median(c[y, r_[: 3 * Q]], 0)
                t = ((xs - xs[0]) / max(1, xs[-1] - xs[0]))[:, None]
                c[y, xs] = np.minimum(l * (1 - t) + r_ * t, (62, 48, 112)) * (1 - 0.35 * np.sin(np.pi * t))
        hair &= row > 17 * Q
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
    if j == "ass":
        f["front"] = tone(f["front"], f["front2"], cfg["neck"] * Q)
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
    out = Image.new("RGBA", (CW * 5, CH * 3))
    for r, p in enumerate(ps):
        for i in range(5):
            o = None
            if i in (0, 2, 4) and not (i == 4 and CFG[j].get("nb")):
                n = [("front", "front2", "front3"), ("right", "right_w1", "right_w2"), ("back", "back2", "back3")][i // 2][r]
                q = ROOT + "/img/ch_%s_%s.png" % (j, n)
                if not os.path.exists(q):
                    q = ROOT + "/img/ch_%s_%s2.png" % (j, n[:-1])
                o = np.array(Image.open(q).convert("RGBA"))
                if (j, i, r) == ("ass", 0, 0):
                    o = tone(o, np.array(Image.open(ROOT + "/img/ch_ass_front2.png").convert("RGBA")), CFG[j]["neck"])
                if CFG[j].get("mf" if i == 0 else "mb" if i == 4 else ""):
                    o = o[:, ::-1]
                xs = [np.where(v)[0] for v in o[int(o.shape[0] * 0.1) : int(o.shape[0] * 0.42), :, 3] > 0]
                cx = np.median([(x[0] + x[-1] + 1) / 2 for x in xs if len(x)])
            else:
                o = small(archer(j, f, r, i) if j in PART else hires(p, i * 45) if i == 4 or (j, i) in ROUND else flat(j, f, r, i), j not in cc.F)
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
