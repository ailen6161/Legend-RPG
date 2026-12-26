#!/usr/bin/env python3
"""마을 광장 바닥을 1칸 도트로 새로 깔기 (유저 2026.12.26 참고 릴스 "이렇게 하려면 광장 같은 거 갈아 엎어야 할 것 같은데 · 픽셀도 통일하고").
  예전 바닥은 물 4칸 · 돌과 풀 2칸 도트라 건물 · 캐릭터(1칸)와 따로 놀았음.
  재료는 전부 유저 시트: 풀 · 흙길 · 물 = mtn-tiles-forest/fall, 돌결 = mtn-tiles-fall 자갈, 돌 배치와 색 = 원래 광장(hubbg-orig), 나무 · 꽃 · 가로등 = img/fd_o_* · df_o_*.
  길 · 다리 · 원판 · 가게 자리는 예전과 똑같음 (js/core.js ZONES h, build-hub-forks.py의 숫자).
  결과: img/hubbg.webp (물 자리는 투명: 움직이는 물이 밑에 깔림) · img/hub_w.webp (물 8장면) · js/hub-data.js (나무 · 꽃 · 등불 자리)
실행: python3 tools/build-hub.py [--fast 바닥만]"""
import importlib.util, json, math, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, *p)
_s = importlib.util.spec_from_file_location("bof", A("tools", "build-old-fields.py"))
F = importlib.util.module_from_spec(_s)
_s.loader.exec_module(F)
W, H, OY = 1800, 2100, 940
F.W, F.H = W, H
F.YY, F.XX = np.mgrid[0:H, 0:W]
YY, XX = F.YY.astype(np.float32), F.XX.astype(np.float32)
CX, CY, RP, RW = 900, 1160, 476, 570  # 광장 가운데 · 광장 반지름 · 물 바깥 반지름
F.SHEET.update(mf="mtn-tiles-forest-src")
# prettier-ignore
F.MAT.update(
    hgrass=([("mf", (100, 24, 166, 72)), ("mf", (96, 30, 160, 76)), ("mf", (26, 94, 70, 124))], 1.0),
    hmead=([("mf", (96, 92, 166, 160)), ("wf", (340, 34, 356, 72)), ("mf", (100, 24, 166, 72))], 1.0),
    hdirt=([("mf", (10, 30, 80, 72)), ("wf", (30, 8, 62, 74)), ("wf", (16, 112, 46, 156))], 1.0),
    hstone=([("wf", (506, 92, 576, 158))], 1.0),
    hrock=([("mf", (180, 8, 250, 76))], 1.0),
)
rs = np.random.RandomState(1226)
F_PATCH = F.patches


def patches(m):
    """조각마다 다른 전체 색을 하나로 맞춤 (안 하면 흙길에 네모 조각이 보임)"""
    ps = F_PATCH(m)
    if m != "hdirt":
        return ps
    ps = [p - ndimage.gaussian_filter(p, (14, 14, 0), mode="nearest") for p in ps]
    return [np.clip(p, -52, 60) + np.array([198, 166, 116]) for p in ps]


F.patches = patches


def noise(c, a=1.0):
    n = F.noise(rs, c)
    return n * a


def hp(m, k=9):
    """재료의 결만 (밝기에서 큰 얼룩을 뺀 것, -1~1쯤)"""
    t = F.quilt(m, rs).mean(2)
    t = t - ndimage.uniform_filter(t, k)
    return np.clip(t / 34, -1.2, 1.2)


def crisp(a, n):
    """색 수를 줄여 도트 느낌으로"""
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    return np.asarray(im.quantize(n, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")).astype(np.float32)


# ---------- 돌 깔기 ----------
def shade(can, m, d, base, tex, joint, bevel=.17, rough=.5):
    """d = 돌 가장자리까지 거리. 위쪽 모서리 밝게 · 아래쪽 어둡게 · 결은 유저 자갈 그림"""
    gy, gx = np.gradient(np.clip(d, 0, 4))
    k = 1 + tex * rough * .3
    e = np.clip((3.2 - d) / 2.2, 0, 1)
    k += e * (gy * .9 + gx * .35) * bevel * 1.5
    c = base * k[..., None]
    can[m] = c[m]
    j = m & (d < 1.0)
    can[j] = joint[j]


def polar(cx, cy, r0, r1, step, wid, wob=1.0):
    """둥글게 깐 돌: 각 화소의 (돌 번호, 가장자리 거리, 고리 번호)"""
    x, y = XX - cx, YY - cy
    r = np.hypot(x, y) + WB1 * wob
    th = np.arctan2(y, x) + WB2 * wob / np.maximum(r, 30)
    n = max(1, round((r1 - r0) / step))
    st = (r1 - r0) / n
    ri = np.clip(np.floor((r - r0) / st), 0, n - 1).astype(int)
    q = r - r0 - ri * st
    dr = np.minimum(q, st - q)
    idd = np.zeros((H, W), np.int32)
    dt = np.zeros((H, W), np.float32)
    k = 1
    for i in range(n):
        m = ri == i
        rm = r0 + (i + .5) * st
        c = max(6, round(2 * math.pi * rm / wid))
        cut = np.sort((np.arange(c) + rs.uniform(-.2, .2, c)) / c * 2 * math.pi - math.pi + rs.uniform(0, 2 * math.pi / c))
        t = th[m]
        j = np.searchsorted(cut, t)
        lo = cut[(j - 1) % c] - np.where(j == 0, 2 * math.pi, 0)
        hi = cut[j % c] + np.where(j == c, 2 * math.pi, 0)
        dt[m] = np.minimum(t - lo, hi - t) * r[m]
        idd[m] = k + j % c
        k += c
    R = 5.0  # 둥근 모서리
    d = np.where((dr < R) & (dt < R), R - np.hypot(R - dr, R - dt), np.minimum(dr, dt))
    return idd, d, ri, n


def slabs(x0, y0, x1, y1, bw, bh, vert):
    """네모 돌판을 어긋나게"""
    u, v = (YY - y0, XX - x0) if vert else (XX - x0, YY - y0)
    u, v = u + WB1 * .7, v + WB2 * .7
    n = max(1, round(((x1 - x0) if vert else (y1 - y0)) / bh))
    st = ((x1 - x0) if vert else (y1 - y0)) / n
    ri = np.clip(np.floor(v / st), 0, n - 1).astype(int)
    q = v - ri * st
    dr = np.minimum(q, st - q)
    off = rs.uniform(0, bw, n)[ri]
    ww = bw * np.array([1, .72, 1.2, .9])[ri % 4]
    c = np.floor((u + off) / ww)
    p = (u + off) - c * ww
    dt = np.minimum(p, ww - p)
    R = 4.0
    d = np.where((dr < R) & (dt < R), R - np.hypot(R - dr, R - dt), np.minimum(dr, dt))
    return (c.astype(int) * 57 + ri * 131 + 9000) % 4093 + 1, d


def tone(idd, cols, spread=.09):
    """돌마다 조금씩 다른 색"""
    n = int(idd.max()) + 1
    cols = np.array(cols, np.float32)
    b = cols[rs.randint(len(cols), size=n)] * (1 + rs.normal(0, spread, (n, 1)))
    return b[idd].astype(np.float32)


WB1 = WB2 = None


def main():
    global WB1, WB2
    WB1 = noise(23, 1.6) + noise(7, .7)
    WB2 = noise(21, 1.6) + noise(7, .7)
    R0 = np.hypot(XX - CX, YY - CY)
    orig = np.asarray(Image.open(A("assets-src", "hubbg-orig.webp")).convert("RGB")).astype(np.float32)
    old = np.asarray(Image.open(A("img", "hubbg.webp") if not os.path.exists(A("assets-src", "hub-parts", "hub-v1.webp")) else A("assets-src", "hub-parts", "hub-v1.webp")).convert("RGB")).astype(np.float32)
    def fine_at(x, y, r):
        """2칸 도트 그림을 1칸 도트로: 반으로 줄인 뒤 모서리를 이어 주며 2배(scale2x) · old를 바꿈"""
        x0, y0, n = (x - r - 3) // 2 * 2, (y - r - 3) // 2 * 2, (r + 5) // 2 * 4
        c = old[y0 : y0 + n, x0 : x0 + n]
        e = [abs(np.diff(c, axis=a)).mean(2) for a in (0, 1)]
        py = int(e[0][0::2].mean() > e[0][1::2].mean())  # 도트 줄이 짝수 · 홀수 어디서 바뀌나
        px = int(e[1][:, 0::2].mean() > e[1][:, 1::2].mean())
        y0, x0 = y0 + py, x0 + px
        c = old[y0 : y0 + n, x0 : x0 + n]
        h = c.reshape(n // 2, 2, n // 2, 2, 3).mean((1, 3))
        im = Image.fromarray(np.clip(h, 0, 255).astype(np.uint8)).quantize(24, dither=Image.Dither.NONE)
        i, pal = np.asarray(im).astype(int), np.array(im.getpalette()[:72]).reshape(-1, 3)
        q = np.pad(i, 1, mode="edge")
        A_, B_, C_, D_ = q[:-2, 1:-1], q[1:-1, 2:], q[1:-1, :-2], q[2:, 1:-1]
        o = np.repeat(np.repeat(i, 2, 0), 2, 1)
        o[0::2, 0::2] = np.where((C_ == A_) & (C_ != D_) & (A_ != B_), A_, i)
        o[0::2, 1::2] = np.where((A_ == B_) & (A_ != C_) & (B_ != D_), B_, i)
        o[1::2, 0::2] = np.where((D_ == C_) & (D_ != B_) & (C_ != A_), C_, i)
        o[1::2, 1::2] = np.where((B_ == D_) & (B_ != A_) & (D_ != C_), D_, i)
        old[y0 : y0 + n, x0 : x0 + n] = pal[o]

    # 1) 풀밭: 밝은 풀 + 들꽃 풀 얼룩 + 크게 번지는 밝고 어두움
    can = F.quilt("hgrass", rs).astype(np.float32)
    md = F.quilt("hmead", rs).astype(np.float32)
    n1 = noise(150) + noise(46, .5) + noise(9, .2)
    m = (n1 > .55) & (R0 > RW + 30)
    can[m] = md[m]
    n2 = noise(210) + noise(60, .6) + noise(11, .16)
    lv = np.round(np.clip(n2, -1, 1) * 3) / 3
    can *= (1 + lv * .1)[..., None]
    can = can * np.array([.80, .90, .84], np.float32)
    can = crisp(can, 40)
    # 풀잎: 도트 한 줄짜리 잎을 무리 지어 (밝은 끝 · 어두운 뿌리)
    dens = np.clip(noise(64) + noise(22, .7) + .25, 0, 1.3)
    for col, cnt in ((np.array([52, 92, 44]), 26000), (np.array([84, 134, 54]), 30000), (np.array([146, 188, 78]), 22000), (np.array([176, 206, 104]), 6000)):
        y, x = rs.randint(6, H - 2, cnt * 3), rs.randint(2, W - 3, cnt * 3)
        ok = rs.rand(cnt * 3) < dens[y, x] / 1.3
        y, x = y[ok], x[ok]
        ln, le = rs.randint(2, 6, len(y)), rs.choice([-1, 0, 0, 1], len(y))
        for k in range(5):
            q = ln > k
            yy, xx = y[q] - k, x[q] + np.where(k >= 2, le[q], 0)
            can[yy, xx] = can[yy, xx] * .35 + col * (.72 + .11 * k) * .65
    # 작은 들꽃
    fl = noise(80) + noise(20, .5)
    for col, cnt in (((244, 240, 226), 900), ((246, 214, 96), 700), ((222, 120, 138), 420), ((150, 140, 220), 420)):
        y, x = rs.randint(6, H - 4, cnt * 4), rs.randint(3, W - 4, cnt * 4)
        for yy, xx in zip(y[fl[y, x] > .5][:cnt], x[fl[y, x] > .5][:cnt]):
            for a, b in ((0, 1), (1, 0), (0, -1), (-1, 0)):
                can[yy + a, xx + b] = np.array(col) * (1 if a <= 0 else .82)
            can[yy, xx] = (232, 178, 60) if col[0] > 200 and col[2] > 130 else (250, 236, 150)
            can[yy + 2, xx] = (62, 104, 46)
    # 2) 흙길
    data = json.load(open(A("assets-src", "hub-parts", "walk.json")))
    p = np.full((H, W), 1e9, np.float32)
    for x, y, w, h in data["road"]:  # 길 네모까지의 거리 (안쪽이면 음수)
        dx = np.maximum(x - XX, XX - x - w)
        dy = np.maximum(y - OY - YY, YY - y + OY - h)
        q = np.where((dx > 0) & (dy > 0), np.hypot(dx, dy), np.maximum(dx, dy))
        p = np.minimum(p, q)
    pn = p + noise(46, 5) + noise(17, 4) + noise(6, 2)
    road = (pn < 4) & (R0 > RW - 2)
    dirt = F.quilt("hdirt", rs).astype(np.float32)
    dirt = dirt * (1 + np.round(np.clip(noise(70) + noise(16, .4), -1, 1) * 2) / 2 * .05)[..., None]
    F.lay(can, road, dirt, rim=(150, 178, 84), sh=(112, 84, 48))
    # 길 가장자리로 넘어온 풀잎
    y, x = np.nonzero((pn > 2) & (pn < 8) & (R0 > RW + 4))
    q = rs.rand(len(y)) < .34
    for yy, xx in zip(y[q], x[q]):
        c = np.array([[58, 100, 46], [92, 142, 58], [140, 182, 76]][rs.randint(3)], np.float32)
        le = rs.choice([-1, 0, 1])
        for k in range(rs.randint(3, 7)):
            a, b = yy - k, xx + (le if k > 2 else 0)
            if a > 0 and 0 <= b < W:
                can[a, b] = c * (.75 + .07 * k)
    # 3) 물 자리와 둑
    out = R0 + noise(26, 3.2) + noise(8, 1.4)
    water = (R0 > RP) & (out < RW)
    land = ~water
    rock = F.quilt("hrock", rs).astype(np.float32)
    # 4) 광장 돌바닥: 원래처럼 둥근 고리 + 붉은 벽돌 두 줄
    tex = hp("hstone", 11)
    grain = hp("hdirt", 7)
    disc = R0 < RP + 1
    idd, d, ri, n = polar(CX, CY, 108, RP + 2, 25.5, 31)
    moss = noise(90) + noise(17, .5)
    mort = np.where((moss > .6)[..., None], np.array([104, 112, 70]), np.array([116, 103, 80])).astype(np.float32) * (1 + grain * .16)[..., None]
    base = tone(idd, [(172, 160, 134), (164, 152, 128), (180, 167, 140), (160, 149, 128), (170, 155, 129)], .028)
    red = (ri == 3) | (ri == 9)
    base = np.where(red[..., None], tone(idd, [(172, 122, 92), (160, 110, 84), (182, 134, 102)], .05), base)
    curb = ri >= n - 1
    base = np.where(curb[..., None], tone(idd, [(196, 186, 162), (186, 176, 152)], .03), base)
    shade(can, disc, d, base, tex + grain * .7, mort, rough=.27)
    # 십자 돌길
    for x0, y0, x1, y1, v in ((852, 1160 - RP, 948, 1160 + RP, 1), (900 - RP, 1112, 900 + RP, 1208, 0)):
        m = (XX >= x0) & (XX < x1) & (YY >= y0) & (YY < y1) & disc
        a, w = (XX - x0, 96) if v else (YY - y0, 96)
        i1, d1 = slabs(x0 + 14, y0, x1 - 14, y1, 34, 22.6, v) if v else slabs(x0, y0 + 14, x1, y1 - 14, 34, 22.6, v)
        i2, d2 = slabs(x0, y0, x0 + 14, y1, 24, 14, v) if v else slabs(x0, y0, x1, y0 + 14, 24, 14, v)
        i3, d3 = slabs(x1 - 14, y0, x1, y1, 24, 14, v) if v else slabs(x0, y1 - 14, x1, y1, 24, 14, v)
        rim = (a < 14) | (a >= w - 14)
        dd = np.where(a < 14, d2, np.where(a >= w - 14, d3, d1))
        b = np.where(rim[..., None], tone(np.where(a < 14, i2, i3 + 2000), [(206, 168, 116), (196, 156, 106)], .04), tone(i1, [(228, 196, 146), (218, 184, 134), (234, 204, 158), (210, 174, 124)], .035))
        shade(can, m, dd, b, tex + grain * .8, np.full((H, W, 3), (160, 122, 80), np.float32) * (1 + grain * .15)[..., None], rough=.28)
    # 나침반과 별 무늬 넷은 원래 그림을 1칸 도트로 바꿔서 + 돌결
    for x, y, r in ((CX, CY, 111), (730, 989, 33), (1069, 989, 33), (730, 1330, 33), (1069, 1330, 33)):
        m = np.hypot(XX - x, YY - y) < r
        fine_at(x, y, r)
        can[m] = (old * (1 + (tex * .13 + grain * .12))[..., None])[m]
    # 5) 높이: 남쪽을 보는 벽 (땅을 아래로 밀어 물과 겹치는 곳)
    def wall(l, h):
        w = np.zeros((H, W), bool)
        dep = np.zeros((H, W), np.float32)
        for i in range(1, h + 1):
            q = np.zeros((H, W), bool)
            q[i:] = l[:-i]
            q &= ~land & ~w
            w |= q
            dep[q] = i
        return w, dep
    wp, dp = wall(disc, 24)
    ang = np.arctan2(YY - CY, XX - CX)
    uu = (XX - CX)
    row = np.floor((dp - 1) / 8)
    cc = np.floor((uu + row * 11) / 21)
    e1 = np.minimum((uu + row * 11) - cc * 21, (cc + 1) * 21 - (uu + row * 11))
    e2 = np.minimum((dp - 1) - row * 8, (row + 1) * 8 - (dp - 1))
    wd = np.minimum(e1, e2 + .4)
    wi = ((cc.astype(int) * 37 + row.astype(int) * 101) % 997 + 1) * wp
    wb = tone(np.abs(wi), [(128, 118, 102), (116, 107, 94), (138, 126, 106)], .05)
    shade(can, wp, wd + .2, wb * (1 - dp * .016)[..., None], tex, np.full((H, W, 3), (62, 56, 50), np.float32), .2)
    wo, do = wall(~disc & ~water, 15)
    earth = np.where((do < 4)[..., None], can.mean((0, 1)) * 0 + np.array([84, 104, 46]), rock * np.array([1.0, .92, .8]))
    can[wo] = (earth * (1.02 - do * .035)[..., None] * (1 + tex * .12)[..., None])[wo]
    solid = land | wp | wo
    can[land & np.roll(~land, -1, 0) & disc] *= 1.1
    # 물가 풀 가장자리 1줄 어둡게
    e = land & ~disc & ndimage.binary_dilation(~land, iterations=1)
    can[e] = can[e] * .55 + np.array([30, 58, 34]) * .45
    # 6) 다리
    br = np.zeros((H, W), bool)

    def bridge(c, core, x0, y0):
        """원래 다리 그림에서 나무만. core = 색을 안 가리고 다 쓰는 곳"""
        r, g, b = c[..., 0], c[..., 1], c[..., 2]
        lum = c.mean(2)
        bad = (b > r + 24) | (g > r + 4) | ((lum > 158) & (r - b > 40)) | ((abs(r - b) < 34) & (lum > 92))
        bad = ndimage.binary_opening(bad, iterations=1) | (bad & ndimage.binary_dilation(ndimage.binary_opening(bad, iterations=1), iterations=2))
        m = core[0] & (core[1] | ~bad)
        q = slice(y0, y0 + c.shape[0]), slice(x0, x0 + c.shape[1])
        can[q][m] = c[m]
        br[q] |= m

    def reg(h, w, L):
        m = np.zeros((h, w), bool)
        for x0, y0, x1, y1 in L:
            m[y0:y1, x0:x1] = True
        return m

    c = old[1095:1220, 300:455].copy()  # 서쪽 다리(온전함) → 동쪽은 뒤집어서
    may = reg(125, 155, [(8, 4, 27, 47), (114, 4, 132, 47), (22, 14, 118, 26), (40, 24, 50, 47), (67, 24, 77, 47), (92, 24, 102, 47), (3, 39, 150, 122), (8, 78, 27, 125), (112, 78, 131, 125)])
    sure = reg(125, 155, [(4, 46, 148, 110), (10, 80, 24, 122), (114, 80, 128, 122), (24, 16, 116, 24)])
    bridge(c, (may, sure), 300, 1095)
    bridge(c[:, ::-1], (may[:, ::-1], sure[:, ::-1]), 1345, 1095)
    for y0, y1, gap in ((550, 723, (633, 639)), (1598, 1772, (1681, 1687))):
        c = old[y0:y1, 850:952].copy()
        a, b = gap[0] - y0, gap[1] - y0
        c[a:b] = c[a - 70 : b - 70]
        h = y1 - y0
        bridge(c, (np.ones((h, 102), bool), reg(h, 102, [(5, 0, 96, h)])), 850, y0)
    solid |= br
    np.save("/tmp/hub_solid.npy", solid)
    # 7) 원판 (포탈 자리)
    pads = data["pads"]
    for k, (px, py, cols, jc) in pads.items():
        r = np.hypot(XX - px, YY - py)
        sh = (np.hypot(XX - px, (YY - py - 5)) < 69) & (r >= 63)
        can[sh] = can[sh] * .62
        i, d, q, n = polar(px, py, 11, 64, 13.2, 17, .5)
        b = tone(i, cols, .05)
        b[q == n - 1] *= 1.12
        m = r < 64
        cen = r < 11
        d = np.where(cen, 11 - r, d)
        b[cen] = np.array(cols[0], np.float32) * 1.1
        shade(can, m, d, b, tex * .7 + grain * .4, np.full((H, W, 3), jc, np.float32))
        can[(r >= 62.6) & (r < 64)] = np.array(jc) * .6
    # 골렘 원판 장식 · 유적과 던전 원판은 원래 그림에 돌결만
    for k in ("dr", "dg"):
        px, py = pads[k][:2]
        m = np.hypot(XX - px, YY - py) < 63
        can[m] = (old * (1 + (tex * .10 + grain * .08))[..., None])[m]
    # 물에 지는 그늘 · 얕은 물 · 물거품 (물 위에 덮는 반투명)
    al = np.where(solid, 255, 0).astype(np.float32)
    void = ~solid
    dn = np.zeros((H, W), np.float32)
    for i in range(1, 15):  # 벽 · 다리 아래로 지는 그늘
        q = np.zeros((H, W), bool)
        q[i:] = solid[:-i]
        dn = np.maximum(dn, q * void * (1 - i / 16))
    near = ndimage.distance_transform_edt(void)
    can[void] = np.array([10, 34, 66], np.float32)
    al[void] = (np.round(dn * 4) / 4 * 128)[void]
    sh = void & (near < 9 + WB1 * 2) & (dn < .2)  # 얕은 곳
    can[sh] = np.array([96, 196, 206], np.float32)
    al[sh] = 58
    fo = void & (near < 2.2) & (noise(6) + noise(3, .5) > -.35)
    can[fo] = np.array([224, 244, 246], np.float32)
    al[fo] = 210
    fo = void & (near > 4.5 + WB2) & (near < 5.7 + WB2) & (noise(9) > .1)
    can[fo] = np.array([190, 232, 240], np.float32)
    al[fo] = 120
    al = al.astype(np.uint8)
    rgb = np.clip(can, 0, 255)
    im = Image.fromarray(np.dstack([rgb.astype(np.uint8), al]), "RGBA")
    return im, dict(road=road, water=water, solid=solid, pn=pn, disc=disc)


# ---------- 움직이는 물: 이어 붙는 128px 무늬 8장면 ----------
def water():
    N, B = 128, 40
    F.W, F.H = N + B, N + B
    t = F.quilt("water", rs, f=14).astype(np.float32)
    F.W, F.H = W, H
    for ax in (0, 1):  # 끝과 처음이 이어지게 점으로 흩뜨려 겹침
        t = np.moveaxis(t, ax, 0)
        k = np.linspace(0, 1, B)[:, None] + rs.uniform(-.3, .3, (B, t.shape[1]))
        t[:B] = np.where((k > .5)[..., None], t[:B], t[N : N + B])
        t = np.moveaxis(t[:N], 0, ax)
    lum = t.mean(2)
    t = np.array([32, 92, 138]) + (t - t.mean((0, 1))) * np.array([.95, .9, .75])
    t = crisp(t, 20)
    y, x = np.mgrid[0:N, 0:N]
    out = np.zeros((N, N * 8, 3), np.uint8)
    w = 2 * math.pi / N
    for f in range(8):
        a = f / 8 * 2 * math.pi
        dx = 2.6 * np.sin(w * 2 * y + a) + 1.3 * np.sin(w * (x * 2 + y * 3) - a)
        dy = 2.0 * np.sin(w * 2 * x - a) + 1.1 * np.sin(w * (y * 3 - x) + a)
        out[:, f * N : f * N + N] = t[(np.round(y + dy).astype(int)) % N, (np.round(x + dx).astype(int)) % N]
    return Image.fromarray(out)


# ---------- 세우는 것: 나무 · 꽃 · 가로등 ----------
# 이름: (원본 그림, 줄이는 배율). 새 이름은 img/ho_*.png
# prettier-ignore
OB = dict(
    fir=("df_o_fo0", .92), pin=("df_o_fa0", .9), fir2=("df_o_fo2", 1.0), fir3=("df_o_fo16", 1.0), oak=("fd_o_oak", 1.3), oak3=("fd_o_oak", 1.12), bir=("fd_o_birch2", 1.25), bir2=("fd_o_birch", 1.2),
    bsh=("df_o_fa17", .6), bsh2=("df_o_fa23", .55), bsh3=("df_o_fa7", .62), gr=("df_o_fa36", .56), gr2=("df_o_fa36", .42),
    fw=("df_o_fo40", .62), fv=("df_o_fo41", .62), fp=("df_o_fa9", .6), fb=("df_o_fa4", .56), fc=("df_o_fa3", .56), fy=("df_o_fo36", .6), fs=("df_o_fo5", .85), fl=("df_o_fa21", .5),
    rk=("df_o_fa6", .5), rk2=("df_o_fa15", .5), rd=("fd_o_reed", 1.0), rd2=("fd_o_reed2", 1.0), rd3=("fd_o_reed3", 1.0), lamp=("df_o_fo32", .95), fen=("df_o_fo6", .55), stp=("df_o_fo21", .7),
)


def plant(M):
    """길가 · 물가에는 꽃과 덤불, 멀리는 숲. 걷는 자리 · 원판 · 포탈 이름 자리는 비움"""
    data = json.load(open(A("assets-src", "hub-parts", "walk.json")))
    sz = {}
    for k, (f, q) in OB.items():
        im = Image.open(A("img", f + ".png")).convert("RGBA")
        im = im.crop(im.getbbox())
        im = im.resize((max(4, round(im.width * q)), max(4, round(im.height * q))), Image.LANCZOS if q < 1 else Image.NEAREST)
        a = np.asarray(im).copy()
        a[..., 3] = np.where(a[..., 3] > 120, 255, 0)
        im = Image.fromarray(a)
        im.quantize(colors=128, method=Image.FASTOCTREE).save(A("img", "ho_%s.png" % k), optimize=True)
        sz[k] = im.size
    R0 = np.hypot(XX - CX, YY - CY)
    pd = np.full((H, W), 1e9, np.float32)
    nm = np.zeros((H, W), bool)  # 포탈 · 이름 자리
    for px, py, *_ in data["pads"].values():
        pd = np.minimum(pd, np.hypot(XX - px, YY - py) - 64)
        nm |= (abs(XX - px) < 80) & (YY > py - 130) & (YY < py + 92)
    far = np.minimum(np.minimum(M["pn"], pd), R0 - RW)  # 길 · 원판 · 물까지의 거리
    out, cells = [], {}

    def put(k, x, y, gap):
        w, h = sz[k]
        x, y = int(x), int(y)
        if not (4 < x < W - 4 and 10 < y < H - 2):
            return False
        for a in range(x // 60 - 2, x // 60 + 3):
            for b in range(y // 60 - 2, y // 60 + 3):
                for X, Y, G in cells.get((a, b), ()):
                    if math.hypot(X - x, (Y - y) * 1.5) < (G + gap) / 2:
                        return False
        cells.setdefault((x // 60, y // 60), []).append((x, y, gap))
        out.append([x, y, k])
        return True

    def clear(k, x, y, over=0):
        """그림이 걷는 자리를 가리지 않나 (over = 살짝 걸쳐도 되는 높이)"""
        w, h = sz[k]
        q = slice(max(0, int(y - h + over)), int(y)), slice(max(0, int(x - w / 2)), int(x + w / 2))
        return not (M["pn"][q] < -2).any() and not (pd[q] < 4).any() and not nm[q].any()

    # 가로등: 광장 둘레와 다리 앞, 길가
    for a in (12, 78, 102, 168, 192, 258, 282, 348, 45, 135, 225, 315):
        put("lamp", CX + math.cos(math.radians(a)) * 446, CY + math.sin(math.radians(a)) * 446 + 6, 30)
    for x, y in ((1570, 1100), (1570, 1236), (130, 1100), (130, 1236), (836, 1900 - 80), (964, 1900 - 80), (836, 1980), (964, 1980), (836, 520), (964, 548), (1082, 330), (836, 100), (964, 100), (1576, 700), (1500, 580)):
        put("lamp", x, y, 30)
    # 물가: 갈대 · 바위 · 꽃
    for i in range(420):
        a, r = rs.uniform(0, 2 * math.pi), RW + rs.uniform(5, 30)
        x, y = CX + math.cos(a) * r, CY + math.sin(a) * r
        k = rs.choice(["rd", "rd2", "rd3", "rk", "fw", "fv", "gr2", "fs", "fp", "bsh3", "gr", "fl"])
        if far[int(y), int(x)] > 1 and clear(k, x, y):
            put(k, x, y, 24)
    # 길가 꽃밭
    ys, xs = np.nonzero((far > 7) & (far < 46) & (R0 > RW + 12))
    pick = rs.permutation(len(ys))[:5200]
    kind = noise(120) + noise(40, .4)
    for y, x in zip(ys[pick], xs[pick]):
        v = kind[y, x]
        g = ["fw", "fs", "fc", "gr2"] if v < -.45 else ["fv", "fb", "gr", "bsh3"] if v < 0 else ["fy", "fl", "gr2", "bsh"] if v < .45 else ["fp", "fs", "gr", "bsh2"]
        k = g[rs.randint(4)] if rs.rand() < .8 else ["rk", "gr", "gr2", "stp"][rs.randint(4)]
        if clear(k, x, y):
            put(k, x, y, sz[k][0] * .95)
    # 숲: 길에서 먼 곳. 숲마다 나무 종류가 다름
    ys, xs = np.nonzero((far > 40) & (R0 > RW + 40))
    pick = rs.permutation(len(ys))[:9000]
    wood = noise(260) + noise(90, .4)
    for y, x in zip(ys[pick], xs[pick]):
        v = wood[y, x]
        g = ["fir", "fir2", "pin", "fir3"] if v < -.2 else ["oak", "oak3", "fir2", "oak"] if v < .35 else ["bir", "bir2", "oak", "bir"]
        k = g[rs.randint(4)]
        if clear(k, x, y, 14):
            put(k, x, y, rs.uniform(54, 86))
    ys, xs = np.nonzero((far > 34) & (R0 > RW + 30))
    pick = rs.permutation(len(ys))[:2600]
    for y, x in zip(ys[pick], xs[pick]):
        k = ["bsh", "bsh2", "gr", "gr2", "rk2", "fs", "stp", "fw", "fb"][rs.randint(9)]
        if clear(k, x, y):
            put(k, x, y, 46)
    out.sort(key=lambda o: o[1])
    return out


if __name__ == "__main__":
    im, M = main()
    im.save(A("img", "hubbg.webp"), quality=88, method=4, exact=False)
    water().save(A("img", "hub_w.webp"), quality=92, method=6)
    o = plant(M)
    with open(A("js", "hub-data.js"), "w") as fp:
        fp.write("/* tools/build-hub.py가 만듦 — 직접 고치지 않음. 광장 바깥 나무 · 꽃 · 가로등 [x, y, 이름(img/ho_*)] (그림 좌표 = 월드 - (0, 940)) */\n// prettier-ignore\nvar HUB_OBJ = ")
        fp.write(json.dumps(o, separators=(",", ":")) + ";\n")
    from collections import Counter
    print(len(o), Counter(q[2] for q in o).most_common(40))
