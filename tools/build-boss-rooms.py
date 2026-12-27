#!/usr/bin/env python3
"""예전 보스 방을 새 1칸 도트로 (유저 2026.12.27 "지금 디자인 새로 안한 곳 리모델링 해줘").
  a 킹 슬라임 둥지 · b 고블린 족장의 전쟁터 · c 해골 왕의 왕좌 · d 골렘 유적 보스방
  걸을 곳 · 보스 활동 범위 · 막는 자리(기둥 · 모닥불 · 상자)는 예전 그대로이고 바닥 그림과 장식만 바꿈.
  재료는 모두 유저 시트 · 게임에 있는 장식 그림을 원래 도트 크기로.
  결과: img/br_<방>.webp (방 + 둘레 96px: 넓은 휴대폰에서도 옆이 까맣지 않게) · js/br-data.js (장식 [x, y, 이름, 막는 반지름], 방 왼쪽 위 기준)
실행: python3 tools/build-boss-rooms.py [방 …]   (--pv 폴더: 게임 파일은 안 건드리고 미리보기)"""
import base64, importlib.util, json, os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import far_lib as L

M = 96
# 방: (너비, 높이) = core.js ZONES
SIZE = {"a": (860, 832), "b": (928, 992), "c": (928, 992), "d": (1192, 832), "l": (1056, 1760), "mh": (1120, 1120), "oh": (1120, 1120), "sk": (1120, 1120), "fh": (1120, 1120), "wh": (1120, 1120), "mb": (1800, 1400), "ob": (1800, 1400), "fb": (1800, 1400), "wx": (1800, 1400), "sd": (2080, 1664), "du": (1536, 1024), "dw": (1088, 768)}
HUBP = [(442, 296), (678, 296), (795, 500), (678, 704), (442, 704), (325, 500), (560, 1094)]
# 포탈 자리: 이 앞에는 장식을 세우지 않음
PORT = {**{k: [(900, 1215)] for k in ("mb", "ob", "fb", "wx")}, "sd": [(910, 1210)], "a": [(32, 436)], **{k: HUBP for k in ("mh", "oh", "sk", "fh", "wh")}}
B = None  # build-far-fields.py (재료 표 · 바닥 함수)
W = H = 0
XX = YY = None


def setup(k):
    """far_lib은 2080×1664 사냥터용이라 크기만 방 크기로 바꿔 씀 (방마다 따로 도는 프로세스)"""
    global B, W, H, XX, YY
    W, H = SIZE[k][0] + M * 2, SIZE[k][1] + M * 2
    L.W, L.H = W, H
    L.YY, L.XX = np.mgrid[0:H, 0:W].astype(np.float32)
    XX, YY = L.XX, L.YY
    L.up2.__defaults__ = (W, H)
    L.quilt.__defaults__ = (W, H) + L.quilt.__defaults__[2:]
    sp = importlib.util.spec_from_file_location("bff", L.A("tools", "build-far-fields.py"))
    B = importlib.util.module_from_spec(sp)
    av, sys.argv = sys.argv, sys.argv[:1]
    sp.loader.exec_module(B)
    sys.argv = av
    B.W, B.H, B.XX, B.YY = W, H, XX, YY


def game(nm):
    nm = ALIAS.get(nm, nm)
    for e in ("png", "webp"):
        p = L.A("img", nm + "." + e)
        if os.path.exists(p):
            return Image.open(p).convert("RGBA")
    raise ValueError("그림 없음 " + nm)


ALIAS = {"brzA": "gy_brz0", "brzB": "gy_brz1"}  # 게임에서 불꽃이 움직이는 화로


def FD(k):
    """짧은 이름 → 그림 파일 이름 (= 게임 IMG 이름이 되는 것은 js/boss-room.js)"""
    if k in ALIAS:
        return k
    for p in ("fd_o_", "df_o_t", "df_o_", ""):
        if os.path.exists(L.A("img", p + k + ".png")):
            return p + k
    raise ValueError("그림 없음 " + k)


def tex(img, box):
    return np.asarray(Image.open(L.A("img", img)).convert("RGB").crop(box)).astype(np.float32)


class Room(L.Field):
    def __init__(s, k, seed):
        super().__init__(k, seed)
        s.soft[:] = False
        s.items = []
        s.glow = []

    def shape(s, nm):
        q = game(FD(nm))
        return q, np.asarray(q)[..., 3] > 0

    def floor(s, rects, F, big=8, out=3):
        """방 바닥: 걸을 네모(방 좌표 x0, y0, x1, y1) 안은 늘 바닥이고 바깥 선만 울퉁불퉁. 위쪽은 벽 높이 F만큼 더 팜"""
        q = s.box(*[(x0 + M, y0 + M - F, x1 + M, y1 + M) for x0, y0, x1, y1 in rects])
        wob = np.abs(s.n(80, big) + s.n(26, big * 0.5) + s.n(8, 1.5)) + out
        s.z[q > wob] = 1
        s.room = q <= wob
        s.walk = s.box(*[(x0 + M, y0 + M, x1 + M, y1 + M) for x0, y0, x1, y1 in rects]) <= 0

    def dark(s, roof, depth=30):
        """방 바깥(벽 위)은 짙은 어둠으로"""
        r = (s.z == 1) & ~s.face
        d = L.up2(ndimage.distance_transform_edt(r[::2, ::2]) * 2)
        k = np.clip(d / depth, 0, 1)
        k = np.where(k < 1, np.round(k * 5 + s.n(5, 0.35)) / 5, 1)
        k = np.clip(k, 0, 1)[..., None]
        s.can[r] = (s.can * (1 - k) + np.array(roof, np.float32) * k)[r]

    def bk(s, nm, x, y, k=1.0, flip=False, sh=True):
        """바닥 · 벽에 그려 넣음 (방 좌표)"""
        x, y = x + M, y + M
        im = game(FD(nm)) if isinstance(nm, str) else nm
        if flip:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        q = np.asarray(im).astype(np.float32)
        h, w = q.shape[:2]
        X, Y = int(x - w // 2), int(y - h)
        x0, y0, x1, y1 = max(0, X), max(0, Y), min(W, X + w), min(H, Y + h)
        if x1 <= x0 or y1 <= y0:
            return
        c = q[y0 - Y : y1 - Y, x0 - X : x1 - X]
        a = (c[..., 3:] / 255) * k
        t = s.can[y0:y1, x0:x1]
        if sh:
            m = c[..., 3] > 120
            t[L.shift(m, 2, 3) & ~m] *= 0.72
        t[:] = t * (1 - a) + c[..., :3] * a

    def stand(s, nm, x, y, r=0, glow=None):
        """앞뒤로 서는 장식 (방 좌표, r = 막는 반지름)"""
        q = game(FD(nm))
        if any(abs(x - a) < q.width / 2 + 40 and y - q.height < b + 36 and y > b - 24 for a, b in PORT.get(s.k, ())):
            return  # 포탈을 가리지 않게
        s.items.append([int(x), int(y), FD(nm), r])
        w = q.width * 0.4
        e = ((XX - x - M) / max(w, 8)) ** 2 + ((YY - y - M - 2) / max(w * 0.34, 5)) ** 2
        s.can[(e < 1) & ~s.face] *= 0.76
        if glow:
            s.glow.append((x, y - q.height * glow[3], glow[0], glow[1], glow[2]))

    def trees(s, dens, names, n, gap=-8, seed=0):
        """못 가는 숲: 빽빽하게. dens = 심을 자리(0~1)"""
        p = np.clip(dens, 0, 1)[4::8, 4::8]
        f = p.ravel().astype(np.float64)
        f /= f.sum()
        k, L_ = 0, []
        for i in s.rs.choice(len(f), size=n * 40, p=f):
            if k >= n:
                break
            y, x = i // p.shape[1] * 8 + s.rs.randint(8), i % p.shape[1] * 8 + s.rs.randint(8)
            nm = names[s.rs.randint(len(names))]
            r = game(FD(nm)).width * 0.36 + gap
            if any((x - a) ** 2 + ((y - b) * 1.5) ** 2 < (r + q) ** 2 for a, b, q in L_):
                continue
            L_.append((x, y, r))
            s.stand(nm, x - M, y - M)
            k += 1

    def light(s, x, y, R, col, a, only=None):
        d = np.sqrt((XX - x - M) ** 2 + ((YY - y - M) * 1.35) ** 2) / R
        w = np.clip(1 - d, 0, 1) ** 1.6 * a
        w = np.clip(w + (s.rs.rand(H, W) - 0.5) * 0.02 * (w > 0.01), 0, 1)
        ok = (s.z == 0) | s.face if only is None else only
        s.can += (w * ok)[..., None] * np.array(col, np.float32)

    def goo(s, *e, col=((52, 20, 88), (104, 46, 156), (146, 78, 204), (190, 132, 238), (232, 200, 255)), rough=(9, 6, 2)):
        """끈적한 웅덩이: 어두운 테두리 · 왼쪽 위 밝은 테 · 안쪽 얼룩 · 반짝이는 점"""
        q = s.blob(*[(x + M, y + M, rx, ry) for x, y, rx, ry in e]) + s.n(40, rough[0]) + s.n(17, rough[1]) + s.n(6, rough[2])
        m = (q < 0) & s.room
        c = [np.array(v, np.float32) for v in col]
        d = ndimage.distance_transform_edt(m)
        s.can[L.shift(m, 1, 2) & ~m] *= 0.7
        t = np.broadcast_to(c[1], (H, W, 3)).copy()
        b = s.n(24, 1) + s.n(9, 0.35)
        t[b > 0.35] = c[1] * 0.45 + c[2] * 0.55
        t[b > 0.95] = c[2]
        t[(d > 3) & (d < 6) & (L.shift(m, 5, 5) & m)] = c[2]
        hi = m & ~L.shift(m, 3, 4) & (d > 1)
        t[hi] = c[3]
        t[d <= 1.5] = c[0]
        s.can[m] = t[m] * 0.93 + s.can[m] * 0.07
        y, x = np.nonzero(m & (d > 7))
        if len(y):
            for i in s.rs.choice(len(y), min(len(y), max(1, len(y) // 260)), replace=False):
                r = s.rs.randint(2, 5)
                yy, xx = y[i], x[i]
                s.can[yy, xx : xx + r] = c[4]
                s.can[yy + 1, xx : xx + max(1, r - 2)] = c[3]
        return m

    def out(s):
        for g in s.glow:
            s.light(*g)
        vd = np.minimum(np.minimum(XX, W - 1 - XX), np.minimum(YY, H - 1 - YY))
        s.can *= (0.55 + 0.45 * np.clip(vd / 80, 0, 1))[..., None]
        s.items.sort(key=lambda q: q[1])


FIRE, BLUE, VIO = (255, 150, 60), (80, 160, 255), (150, 90, 255)
FIR = ["fa29", "fa2", "fo0", "le12", "le13", "le14", "fo0f", "fa29f", "le12f"]
SMALL = ["fo2", "fo1", "ro11", "fa43", "fa4"]
BUSH = ["fa31", "fa45", "fa24", "fa13", "fa23", "fo6", "fa44", "ro13"]


def a():
    """킹 슬라임 둥지: 바위 언덕에 둘러싸인 숲속 빈터. 가운데 진흙 자리는 보랏빛 점액으로 물듦"""
    s = Room("a", 911)
    F = 62
    s.floor([(222, 56, 822, 776), (-M, 384, 280, 488)], F)
    s.tidy(5, 500)
    B.ground_grass(s, (0.86, 0.96, 0.84))
    up = s.z >= 1
    s.can[up] *= np.array([0.8, 0.86, 0.8], np.float32)
    s.blades(np.clip(s.n(64) * 0.5 + 0.25, 0, 1), B.GREEN, (3600, 5200, 4600, 1500))
    dirt = s.mat(B.DIRT, lo=0.08, con=0.95, tone=(0.86, 0.8, 0.82))
    rd = s.dist([(0, 436 + M), (120 + M, 438 + M), (260 + M, 430 + M), (400 + M, 420 + M)]) + s.rough(7, 5, 2)
    nest = s.blob((522 + M, 410 + M, 206, 176), (430 + M, 470 + M, 120, 100), (640 + M, 330 + M, 110, 96)) + s.rough(18, 9, 3)
    m = ((rd < 34) | (nest < 0)) & (s.z == 0)
    s.lay(m, dirt, edge=(96, 74, 50), rim=(140, 172, 82))
    s.specks(m, 900)
    e = np.abs(ndimage.gaussian_filter(m.astype(np.float32), 4) - 0.5) < 0.42
    s.blades(e * 0.45 * (s.z == 0), B.GREEN[1:3], (3400, 2400), (3, 7))
    rock = L.strip(B.W_FA, s.rs, F=F + 14, deep=[B.W_FA[1], B.W_FA[3]], tone=(0.94, 0.96, 1.0))
    s.cliffs(rock, {1: F})
    s.fringe(1, B.GREEN[1:4])
    # 점액
    s.goo((522, 404, 86, 48), (590, 440, 50, 26))
    s.goo((398, 300, 34, 18), (424, 312, 22, 12))
    s.goo((700, 560, 44, 22), (670, 572, 26, 14))
    s.goo((330, 620, 36, 18))
    s.goo((640, 190, 30, 14))
    s.goo((742, 330, 24, 12))
    s.goo((470, 640, 26, 12))
    for x, y in ((560, 246), (452, 214), (356, 520), (610, 640), (300, 236), (770, 470), (742, 690), (420, 720), (560, 716), (250, 360)):
        s.goo((x, y, 11, 6), rough=(3, 2, 1))
    s.light(522, 410, 230, VIO, 0.16)
    # 숲
    q = s.box((222 + M, 56 + M - F, 822 + M, 776 + M), (0, 384 + M - F, 300 + M, 488 + M))
    s.trees((s.z == 1) & (YY < 56 + M - F - 6) & (q > 4), FIR + SMALL, 16)
    s.trees((s.z == 1) & (YY > 56 + M - F) & (YY < 384 + M - F - 8) & (q > 34), FIR + FIR + SMALL, 26)
    s.trees((s.z == 1) & (YY > 488 + M + 96) & (YY < 776 + M) & (q > 34), FIR + FIR + SMALL, 22)
    s.trees((s.z == 1) & (YY > 776 + M + 84), FIR + SMALL, 26)
    s.trees((s.z == 1) & (q > 10) & (q < 60) & (YY > 56 + M), BUSH, 34, -4)
    s.trees((s.z == 1) & (q > 8) & (YY < 56 + M - F), BUSH, 10, -4)
    for x, y in ((266, 372), (266, 506)):
        s.stand("tch", x, y, 0, (140, BLUE, 0.18, 0.8))
    for nm, x, y in (("fa12", 262, 92), ("ro12", 770, 96), ("fa10", 786, 744), ("ro45", 268, 748)):
        s.stand(nm, x, y)
    s.bk("gy_bones0", 600, 330)
    s.bk("gy_bones1", 452, 520)
    s.bk("gy_sk0", 640, 500)
    return s


def b():
    """고블린 족장의 전쟁터: 흙 언덕 위에 목책을 두른 진지. 가운데는 싸움으로 다져진 흙바닥"""
    s = Room("b", 921)
    F = 54
    s.floor([(64, 224, 864, 960), (608, -M, 736, 260)], F)
    s.tidy(5, 500)
    B.ground_grass(s, (0.96, 0.9, 0.72), 0.12)
    up = s.z >= 1
    s.can[up] *= np.array([0.78, 0.82, 0.8], np.float32)
    s.blades(np.clip(s.n(64) * 0.5 + 0.1, 0, 1), [(62, 78, 38), (98, 116, 48), (148, 156, 74), (178, 178, 98)], (3600, 5200, 4200, 1200))
    dirt = s.mat(B.DIRT, lo=0.09, con=1.0, tone=(0.9, 0.8, 0.72))
    pit = s.mat(B.DIRT, lo=0.06, con=1.1, tone=(0.74, 0.62, 0.56))
    cx, cy = 464, 610
    ar = s.blob((cx + M, cy + M, 330, 262), (300 + M, 480 + M, 150, 110), (640 + M, 760 + M, 150, 110)) + s.rough(18, 10, 3)
    rd = s.dist([(672 + M, 0), (672 + M, 230 + M), (650 + M, 360 + M), (560 + M, 480 + M)]) + s.rough(6, 5, 2)
    m = ((ar < 0) | (rd < 46)) & (s.z == 0)
    s.lay(m, dirt, edge=(92, 66, 44), rim=(150, 150, 80))
    ring = (s.blob((cx + M, cy + M, 210, 158)) + s.rough(9, 7, 3)) < 0
    s.lay(ring & m, pit, edge=(58, 40, 32), rim=(152, 118, 88))
    s.specks(m, 1500)
    e = np.abs(ndimage.gaussian_filter(m.astype(np.float32), 4) - 0.5) < 0.42
    s.blades(e * 0.45 * (s.z == 0), [(98, 116, 48), (138, 146, 66)], (3600, 2400), (3, 7))
    # 발톱 자국 · 바퀴 자국
    for x, y, an in ((330, 520, 0.5), (610, 700, 0.42), (560, 500, 0.62), (380, 740, 0.35)):
        for j in range(3):
            t = np.arange(0, 58)
            px, py = (x + M + t * np.cos(an) + j * 8).astype(int), (y + M + t * np.sin(an) * 0.8 - j * 9).astype(int)
            w = 1 + (np.minimum(t, 58 - t) > 14)
            for q in range(3):
                k = w >= q
                s.can[py[k] + q, px[k]] *= 0.66
            s.can[py + 3, px] = np.minimum(255, s.can[py + 3, px] * 1.12)
    rock = L.strip(B.W_MI, s.rs, L=1500, F=F + 14, tone=(1.12, 0.98, 0.84))
    s.cliffs(rock, {1: F}, sidec=(44, 32, 26))
    s.fringe(1, [(98, 116, 48), (128, 138, 60)])
    # 목책 (언덕 끝을 따라)
    top = 224 - F
    for x in list(range(74, 600, 27)) + list(range(752, 872, 27)):
        s.stand("oc_fence", x, top + 1)
    s.stand("oc_post_l", 598, 262, 16)
    s.stand("oc_post_r", 746, 262, 16)
    for x, i in ((150, 0), (300, 1), (464, 0), (824, 2)):
        s.stand("oc_banner%d" % i, x, 222)
    s.stand("tower", 108, 214)
    s.stand("hut", 214, 150)
    s.stand("hut", 420, 146)
    s.stand("tower", 880, 212)
    # 예전부터 막던 것들 (자리 · 크기 그대로)
    s.stand("oc_totem_big", 118, 324, 10)
    s.stand("oc_totem_big", 808, 324, 10)
    s.stand("oc_totem_c", 108, 904, 8)
    s.stand("oc_totem_b", 818, 904, 6)
    s.stand("oc_fire", 133, 594, 14, (150, FIRE, 0.14, 0.4))
    s.stand("oc_fire", 798, 594, 14, (150, FIRE, 0.14, 0.4))
    s.stand("oc_crates", 138, 464, 26)
    s.stand("oc_crates", 798, 744, 26)
    for x in range(120, 830, 74):
        s.stand("oc_spikes" if x // 74 % 2 else "oc_spikes2", x, 992)
    for nm, x, y in (("gy_bones0", 300, 420), ("gy_bones1", 560, 830), ("gy_bones2", 700, 500), ("gy_sk0", 250, 700), ("gy_sk1", 520, 420), ("gy_sk0", 700, 860), ("gy_bones0", 200, 860)):
        s.bk(nm, x, y)
    q = s.box((64 + M, 224 + M - F, 864 + M, 960 + M), (608 + M, 0, 736 + M, 300 + M))
    T = ["goak", "goak2", "goak3", "fa29", "le12", "fo0", "gtr"]
    s.trees((s.z == 1) & (YY < 118 + M) & (q > 30) & ~((XX > 120 + M) & (XX < 520 + M) & (YY > 60 + M)), T, 26)
    s.trees((s.z == 1) & (YY > 224 + M) & (q > 30) & (YY < 960 + M), T, 26)
    s.trees((s.z == 1) & (YY > 960 + M + 78), T, 18)
    s.trees((s.z == 1) & (q > 8) & (q < 40) & (YY > 224 + M), ["gbs", "gbs2", "fa31", "fa45", "ro13"], 26, -4)
    return s


def stones(s, tone, con=1.0, v=0.07, wet=None):
    """이어진 돌바닥: 스켈레톤 던전 바닥 그림에서 걸러 넓게"""
    st = tex("fd_nc_bg.webp", (560, 940, 900, 1060))
    q = L.quilt([st], s.rs, ps=72, ov=20)
    q = q.mean((0, 1)) + (q - q.mean((0, 1))) * con
    lv = np.round((s.n(170) * 0.5 + s.n(44, 0.4)) * 3) / 3
    s.can[:] = np.clip(q * (1 + lv[..., None] * v) * np.array(tone, np.float32), 0, 255)


def bricks(s, F, tone):
    br = tex("fd_nc_bg.webp", (240, 0, 900, 33))
    g = np.concatenate([np.roll(np.concatenate([br, br, br], 1)[:, :1500], 40 * i, 1) for i in range(5)], 0)[: F + 14]
    return g * np.array(tone, np.float32)


def line(s, m, col, a=1.0, glow=0.0):
    """바닥에 새긴 빛나는 금"""
    c = np.array(col, np.float32)
    if glow:
        d = np.clip(1 - ndimage.distance_transform_edt(~m) / 9, 0, 1) ** 2 * glow
        d = np.round(d * 8) / 8
        s.can += (d * (s.z == 0))[..., None] * c
    sh = L.shift(m, 0, 1) & ~m
    s.can[sh] *= 0.6
    s.can[m] = s.can[m] * (1 - a) + c * a


def ringm(cx, cy, r, w=2.0, k=0.62):
    d = np.hypot(XX - cx - M, (YY - cy - M) / k)
    return np.abs(d - r) < w


def star(cx, cy, r, n, step, w=1.4, k=0.62, rot=0.0):
    m = np.zeros((H, W), bool)
    p = [(cx + M + r * np.sin(rot + 2 * np.pi * i / n), cy + M - r * k * np.cos(rot + 2 * np.pi * i / n)) for i in range(n)]
    for i in range(n):
        (x0, y0), (x1, y1) = p[i], p[(i + step) % n]
        t = np.clip(((XX - x0) * (x1 - x0) + (YY - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1)
        m |= np.hypot(XX - x0 - t * (x1 - x0), YY - y0 - t * (y1 - y0)) < w
    return m


def carpet(s, x0, y0, x1, y1, col=(70, 44, 104), trim=(196, 160, 92), worn=True):
    """낡은 융단: 올 무늬 · 금 테두리 · 해진 끝"""
    x0, y0, x1, y1 = x0 + M, y0 + M, x1 + M, y1 + M
    fr = np.round(s.n(7, 2.4)) if worn else np.zeros((H, W), np.float32)
    m = (XX >= x0) & (XX < x1) & (YY >= y0 + np.abs(fr)) & (YY < y1 - np.abs(fr))
    if worn:
        m &= ~((s.n(46, 1) + s.n(12, 0.4)) > 1.9)
    c = np.array(col, np.float32) * (0.92 + 0.08 * ((YY.astype(int) % 4) < 2) + 0.05 * ((XX.astype(int) % 6) < 3))[..., None]
    e = np.minimum(XX - x0, x1 - 1 - XX)
    t = np.array(trim, np.float32)
    c = np.where(((e >= 5) & (e < 8))[..., None], t * (0.78 + 0.22 * ((YY.astype(int) % 8) < 5))[..., None], c)
    u, v = np.abs((XX - (x0 + x1) / 2)), np.abs(np.mod(YY - y0, 74) - 37)
    c = np.where((np.abs(u * 0.9 + v - 24) < 1.6)[..., None], t * 0.85, c)
    c = np.where(((u * 0.9 + v) < 9)[..., None], t * 0.7, c)
    k = s.can / max(s.can[m].mean(), 1)
    s.can[L.shift(m, 2, 3) & ~m & (s.z == 0)] *= 0.7
    s.can[m] = (c * (0.72 + 0.28 * k))[m]


def c():
    """해골 왕의 왕좌: 지하 왕실. 벽돌 벽 · 보랏빛 융단 · 바닥에 새긴 별 마법진 · 푸른 불"""
    s = Room("c", 931)
    F = 96
    s.floor([(64, 224, 864, 960), (672, -M, 800, 260)], F, big=0.6, out=1)
    stones(s, (0.82, 0.86, 1.02))
    carpet(s, 404, 226, 524, 900)
    line(s, (ringm(464, 610, 214) | ringm(464, 610, 196, 1.2) | star(464, 610, 196, 7, 3) | ringm(464, 610, 84, 1.4)) & (s.z == 0), (136, 96, 206), 0.5, 0.1)
    for i in range(14):
        an = 2 * np.pi * i / 14
        x, y = int(464 + M + 205 * np.sin(an)), int(610 + M - 205 * 0.62 * np.cos(an))
        s.can[y - 2 : y + 3, x - 2 : x + 3] = (176, 138, 238)
    s.cliffs(bricks(s, F, (0.98, 1.0, 1.2)), {1: F}, ao=24, rimc=1.0, sidec=(12, 12, 24))
    s.dark((8, 8, 15))
    # 위쪽 벽: 왕좌 노릇을 하는 묘실 문 · 깃발 · 횃불
    s.stand("maus", 464, 236)
    s.light(464, 214, 170, VIO, 0.4)
    for x in (250, 340, 588, 684):
        s.stand("tch", x, 214, 0, (140, BLUE, 0.18, 0.8))
    for x, y in ((96, 264), (276, 254), (652, 254), (832, 264), (96, 924), (832, 924)):
        s.stand("brzA" if x < 464 else "brzB", x, y, 0, (150, BLUE, 0.2, 0.6))
    for y in (372, 500, 628, 756, 884):
        for x in (52, 876):
            s.stand("rn_pil", x, y)
    for x, nm in ((172, "ssar"), (744, "ssar")):
        s.stand(nm, x, 226)
    for nm, x, y in (("gy_bones0", 210, 420), ("gy_bones1", 720, 470), ("gy_bones2", 250, 800), ("gy_sk0", 190, 640), ("gy_sk1", 690, 800), ("gy_sk2", 740, 640), ("gy_bones1", 330, 900), ("gy_bones0", 620, 380), ("gy_sk0", 350, 360)):
        s.bk(nm, x, y)
    for x, y in ((390, 228), (538, 228)):
        s.stand("rst", x, y, 0, (90, BLUE, 0.24, 0.5))
    return s


def slabs(s, tone):
    """유적 돌판: 시트의 돌판을 줄마다 어긋나게. 가끔 금 간 것 · 어두운 것"""
    im = Image.open(L.A("assets-src", "tiles-ruins-golem-src.webp")).convert("RGB")
    X, Y = (60, 98, 137, 176), (124, 162, 200, 239)
    T = [np.asarray(im.crop((X[c], Y[r], X[c] + 38, Y[r] + 38))).astype(np.float32) for r, c in ((0, 1), (0, 2), (1, 2), (1, 3), (2, 0), (2, 1), (2, 3), (3, 0), (3, 1), (0, 3))]
    g = np.mean([t.mean() for t in T[:9]])
    T = [t * (g / t.mean()) for t in T[:9]] + [T[9] * (g * 0.72 / T[9].mean())]
    o = np.zeros((H + 76, W + 114, 3), np.float32)
    for j in range(H // 38 + 1):
        x = -int(s.rs.randint(38))
        while x < W + 38:
            i = s.rs.choice(10, p=[0.13, 0.13, 0.17, 0.11, 0.09, 0.1, 0.08, 0.08, 0.07, 0.04])
            t = T[i][:, ::-1] if s.rs.rand() < 0.5 else T[i]
            o[j * 38 : j * 38 + 38, x + 38 : x + 76] = t * s.rs.uniform(0.95, 1.05)
            x += 38
    q = o[:H, 38 : 38 + W]
    lv = np.round((s.n(170) * 0.5 + s.n(50, 0.4)) * 3) / 3
    s.can[:] = np.clip(q * (1 + lv[..., None] * 0.06) * np.array(tone, np.float32), 0, 255)


def rune(s, x, y, k=1.0):
    """룬이 새겨진 둥근 돌판 (유저 유적 시트)"""
    im = Image.open(L.A("assets-src", "tiles-ruins-golem-src.webp")).convert("RGB").crop((468, 120, 654, 306))
    n = round(186 * k)
    a = np.asarray(im.resize((n, n), Image.LANCZOS)).astype(np.float32)
    yy, xx = np.mgrid[0:n, 0:n]
    m = np.hypot(xx - n / 2 + 0.5, yy - n / 2 + 0.5) < n / 2 - 1.5
    X, Y = x + M - n // 2, y + M - n // 2
    t = s.can[Y : Y + n, X : X + n]
    big = np.pad(m, 6)
    yy, xx = np.mgrid[0 : n + 12, 0 : n + 12]
    r = np.hypot(xx - n / 2 - 5.5, yy - n / 2 - 5.5) < n / 2 + 4
    q = s.can[Y - 6 : Y + n + 6, X - 6 : X + n + 6]
    q[r & ~big] *= 0.55
    t[m] = np.minimum(255, a[m] * np.array((1.12, 1.16, 1.12), np.float32))


def d():
    """골렘 유적 보스방: 이끼 낀 돌판 바닥 · 무너진 벽 · 가운데 룬 원판. 바깥은 동굴 어둠"""
    s = Room("d", 941)
    F = 74
    s.floor([(422, 40, 1162, 792), (-M, 360, 482, 472)], F, big=0.8, out=2)
    slabs(s, (1.32, 1.4, 1.34))
    # 돌판이 깨져 흙이 드러난 자리
    dirt = s.mat(B.DIRT, lo=0.07, con=0.8, tone=(0.5, 0.48, 0.46))
    m = (s.n(90, 1) + s.n(30, 0.55) + s.n(9, 0.25) > 1.75) & (np.hypot(XX - 792 - M, YY - 420 - M) > 190) & (s.z == 0)
    s.lay(m, dirt, edge=(26, 28, 28), rim=(96, 104, 98))
    # 이끼: 벽 가까이와 군데군데
    ed = ndimage.distance_transform_edt(s.z == 0)
    mo = np.clip(1 - ed / 90, 0, 1) * 0.9 + s.n(70, 0.5) + s.n(20, 0.35) + s.n(7, 0.25)
    m = (mo > 0.86) & (s.z == 0)
    g = s.can.mean(-1, keepdims=True)
    s.can[m] = (g * np.array((0.86, 1.12, 0.56), np.float32) * 0.92)[m]
    s.blades(m * 0.5, [(52, 78, 36), (84, 116, 46), (124, 150, 62)], (3600, 3000, 1500), (2, 5))
    # 가운데 원판과 둘레 홈
    cx, cy = 792, 420
    rune(s, cx, cy, 1.0)
    for r in (112, 236, 246):
        w = (np.abs(np.hypot(XX - cx - M, YY - cy - M) - r - s.n(30, 1.2)) < 1.4) & (s.z == 0) & (s.n(40) > -0.8)
        s.can[w] *= 0.5
        s.can[L.shift(w, 1, 1) & ~w] = np.minimum(255, s.can[L.shift(w, 1, 1) & ~w] * 1.14)
    s.cliffs(bricks(s, F, (1.06, 1.12, 1.02)), {1: F}, ao=22, rimc=1.0, sidec=(16, 18, 18))
    s.dark((9, 11, 12))
    # 막는 기둥 · 바위 (자리 · 크기 그대로)
    for i, (x, y) in enumerate(((1060, 523), (681, 669), (524, 317), (903, 171))):
        s.stand("rn_pil", x, y, 14)
    for x, y in ((903, 669), (524, 523), (681, 171), (1060, 317)):
        s.stand("rn_pil2", x, y, 14)
    for x, y in ((467, 86), (467, 744)):
        s.stand("rn_stal", x, y, 10)
    for x, y in ((1117, 86), (1117, 744)):
        s.stand("rn_crys", x, y, 10, (150, (70, 190, 230), 0.3, 0.4))
    for x in (407,):
        s.stand("rn_pil", x, 352)
        s.stand("rn_pil", x, 494)
    for x, y in ((452, 346), (452, 498)):
        s.stand("rn_torch", x, y, 0, (130, FIRE, 0.16, 0.8))
    for x in (600, 792, 984):
        s.stand("rn_torch", x, 42, 0, (130, FIRE, 0.16, 0.8))
    s.stand("arch", 694, 40)
    s.stand("arch2", 890, 40)
    for nm, x, y in (("garm", 1096, 420), ("ghd", 700, 748), ("rn_rock", 1110, 640), ("rn_rock2", 560, 760), ("col4", 1010, 96), ("rst", 456, 40), ("rn_rock", 560, 92)):
        s.stand(nm, x, y)
    for nm, x, y in (("grk", 640, 600), ("grk2", 980, 600), ("grk3", 620, 240), ("grk2", 860, 730), ("grk", 1090, 230), ("fd_o_gras", 480, 640) if 0 else ("grk3", 480, 640)):
        s.bk(nm, x, y)
    return s


# 용암 지대 재료: 유저가 준 배경 그림(assets-src/lava-bg-src.webp)에서
LV_CRACK = [(400, 205, 585, 385), (595, 205, 715, 385), (400, 400, 585, 585), (595, 400, 785, 585), (400, 600, 585, 700), (595, 600, 770, 700), (270, 400, 385, 585)]  # 거울처럼 접힌 줄(x 393 · 590 · 790, y 393 · 590)은 피함
LV_ASH = [(0, 0, 190, 100), (866, 0, 1056, 100), (130, 884, 440, 944), (616, 884, 926, 944), (900, 1072, 1052, 1150)]


def lv(s, boxes, sc, tone=(1, 1, 1), con=1.0, ps=52):
    im = Image.open(L.A("assets-src", "lava-bg-src.webp")).convert("RGB")
    T = []
    for b in boxes:
        q = im.crop(b)
        T.append(np.asarray(q.resize((round(q.width * sc), round(q.height * sc)), Image.LANCZOS)).astype(np.float32))
    T = [t for t in T if min(t.shape[:2]) >= ps]
    q = L.quilt(T, s.rs, ps=ps, ov=16, flip=True)
    return np.clip((q.mean((0, 1)) + (q - q.mean((0, 1))) * con) * np.array(tone, np.float32), 0, 255)


def arch_img():
    """드래곤 둥지 문: 유저 배경 그림에서 아치만 오려 냄 (예전에는 바닥에 그려져 있어 캐릭터가 위로 지나다녔음)"""
    from PIL import ImageDraw

    im = Image.open(L.A("assets-src", "lava-bg-src.webp")).convert("RGBA").crop((440, 700, 620, 900))
    # prettier-ignore
    P = [(122, 738), (122, 590), (138, 578), (138, 437), (124, 430), (124, 335), (145, 290), (165, 250), (205, 205), (250, 175), (284, 166), (420, 166), (462, 196), (500, 228), (512, 288), (550, 288), (580, 335), (580, 430), (566, 440), (566, 580), (580, 595), (580, 738),
         (454, 738), (454, 595), (468, 580), (468, 440), (450, 420), (445, 372), (420, 330), (390, 311), (310, 311), (278, 335), (250, 372), (246, 440), (246, 580), (254, 595), (254, 738)]
    m = Image.new("L", (720, 800))
    ImageDraw.Draw(m).polygon(P, fill=255)
    m = m.resize((180, 200), Image.BOX).point(lambda v: 255 if v > 127 else 0)
    im.putalpha(m)
    return im.crop(im.getbbox())


def lava_frames(n=8, S=256):
    """움직이는 용암 무늬 (이어 붙는 256px, 8장면): 식어 굳은 검붉은 껍질 사이로 가는 금이 천천히 흐름"""
    rs = np.random.RandomState(77)
    f = np.fft.fftfreq(S)
    fr = np.hypot(f[:, None] * 1.4, f[None])

    def nz(lo, hi):
        a = np.fft.fft2(rs.normal(0, 1, (S, S))) * np.exp(-(((fr - (lo + hi) / 2) / ((hi - lo) / 2)) ** 2))
        a = np.real(np.fft.ifft2(a))
        return a / a.std()

    A, A1, A2 = nz(0.004, 0.03), nz(0.004, 0.03), nz(0.004, 0.03)
    C, C1, C2 = nz(0.03, 0.08), nz(0.03, 0.08), nz(0.03, 0.08)
    G, G1, G2, N = nz(0.004, 0.012), nz(0.004, 0.012), nz(0.004, 0.012), nz(0.12, 0.3)
    P = np.array([(74, 22, 16), (98, 28, 16), (126, 36, 16), (164, 50, 18), (198, 74, 24), (224, 108, 38), (248, 158, 70)], np.float32)
    im = Image.new("RGB", (S * n, S))
    for i in range(n):
        c, d = np.cos(2 * np.pi * i / n), np.sin(2 * np.pi * i / n)
        v = np.abs(A + (A1 * c + A2 * d) * 0.16 + C * 0.16)
        w = np.abs(C + (C1 * c + C2 * d) * 0.24)
        g = G + (G1 * c + G2 * d) * 0.4
        h = 2.0 + g * 0.55 + N * 0.16 + np.clip(1 - v / 0.34, 0, 1) * (3.0 + g * 0.5) + np.clip(1 - w / 0.3, 0, 1) * 0.8
        im.paste(Image.fromarray(P[np.clip(np.floor(h), 0, 6).astype(int)].astype(np.uint8)), (S * i, 0))
    return im


def l():
    """용암 지대: 용암 바다에 뜬 검은 바위 섬 둘. 아래 = 차원문 여섯과 성화 제단, 위 = 용암 드래곤의 둥지"""
    s = Room("l", 951)
    F = 40
    s.z[:] = -1
    rg = s.n(60, 5) + s.n(22, 3.5) + s.n(8, 1.2)
    up = np.hypot(XX - 528 - M, YY - 440 - M) - 406 + np.minimum(rg, 6)
    dn = np.hypot(XX - 528 - M, YY - 1300 - M) - 302 + np.minimum(rg, 6)
    br = s.box((474 + M, 780 + M, 582 + M, 1070 + M), (474 + M, 1530 + M, 582 + M, H + 40)) - 5 + np.minimum(s.n(20, 2.5), 4)
    q = np.minimum(np.minimum(up, dn), br)
    s.z[q < 0] = 0
    pools = [(278, 270, 54), (778, 270, 54), (218, 520, 46), (838, 520, 46)]
    pd = np.min([np.hypot(XX - x - M, (YY - y - M)) - r + 2 for x, y, r in pools], 0) + s.n(30, 4) + s.n(10, 2)
    s.z[pd < 0] = -1
    s.z[(s.blob((440 + M, 1716 + M, 46, 26), (616 + M, 1716 + M, 46, 26)) + s.n(16, 4)) < 0] = 0
    # 바다에 뜬 작은 바위섬 (장식이 서는 곳)
    isl = [(-20, 90, 110, 80), (1080, 60, 120, 90), (-30, 900, 130, 84), (1090, 930, 130, 90), (40, 1330, 96, 60), (1012, 1210, 88, 56), (180, 1720, 170, 70), (900, 1730, 180, 74), (-50, 520, 70, 60), (1110, 500, 74, 60), (1060, 1500, 90, 50), (20, 1090, 60, 36)]
    iq = s.blob(*[(x + M, y + M, rx, ry) for x, y, rx, ry in isl]) + s.n(60, 14) + s.n(20, 7) + s.n(8, 2)
    s.z[(iq < 0) & (q > 30)] = 0
    s.tidy(5, 260)
    land = s.z == 0
    ash = lv(s, LV_ASH, 0.8, (1.12, 1.02, 1.02), 0.9)
    crack = lv(s, LV_CRACK, 0.72, (0.96, 0.92, 1.0), ps=64)
    slabs(s, (1.12, 0.92, 0.94))
    slab = s.can.copy()
    # 돌판 틈으로 비치는 용암 금
    v = np.abs(s.n(70, 1) + s.n(24, 0.35) + s.n(8, 0.12))
    k = np.clip(np.hypot(XX - 528 - M, YY - 1300 - M) / 262, 0, 1) ** 2
    k = np.where((YY < 1040 + M) | (YY > 1560 + M), 0.8, k) * np.clip(s.n(60, 1) + 0.6, 0, 1)
    slab[v < 0.10 * k] = (78, 26, 18)
    slab[v < 0.055 * k] = (206, 78, 26)
    slab[v < 0.02 * k] = (255, 170, 70)
    s.can[:] = ash
    # 드래곤 둥지: 가운데는 재로 덮인 바위, 바깥으로 갈수록 금이 벌어짐
    rn = s.n(110, 1) + s.n(40, 0.6) + s.n(10, 0.2)
    m = land & (up < 0) & (rn + (up + 406) / 406 * 1.5 > 1.0)
    s.lay(m, crack, edge=(20, 14, 16), rim=(74, 62, 66))
    # 아래 섬: 제단 돌판
    m = land & (dn + 302 + s.n(50, 14) + s.n(14, 7) < 262) & (dn < 0)
    s.lay(m, slab, edge=(16, 12, 14), rim=(88, 74, 78))
    # 이어지는 길: 돌판
    m = land & (br < -4) & ((YY < 1090 + M) | (YY > 1500 + M))
    s.lay(m, slab, edge=(16, 12, 14), rim=(88, 74, 78))
    s.specks(land, 1500)
    # 둥지 한가운데 그을린 자리 · 뼈
    d = np.hypot(XX - 528 - M, (YY - 330 - M) * 1.3)
    s.can[land] *= (1 - 0.3 * np.clip(1 - d / 190, 0, 1) ** 0.8)[land][:, None]
    for nm, x, y in (("gy_bones0", 420, 400), ("gy_bones1", 640, 360), ("gy_bones2", 560, 250), ("gy_sk0", 610, 440), ("gy_sk1", 440, 250), ("gy_bones0", 700, 560), ("gy_bones1", 360, 610), ("gy_sk0", 566, 1420), ("gy_bones2", 470, 1440)):
        s.bk(nm, x, y)
    # 절벽: 검은 바위 면이 용암으로 떨어짐. 밑으로 갈수록 붉게 달아오름
    rock = L.strip(B.W_MI, s.rs, L=1500, F=F + 14, tone=(0.74, 0.62, 0.66))
    s.cliffs(rock, {0: F}, foot=0.6, fade=(168, 52, 20), sidec=(20, 12, 14), rimc=1.3)
    # 용암: 그림에서는 뚫어 두고 게임에서 움직이는 무늬를 밑에 깖
    lava = (s.z == -1) & ~s.face
    sol = ~lava
    near = L.up2(ndimage.distance_transform_edt(lava[::2, ::2]) * 2)
    cr = (s.n(150, 1) + s.n(50, 0.6) + s.n(14, 0.3) + np.clip((near - 60) / 160, 0, 0.8)) > 1.45
    cr &= lava & (near > 16) & (pd > 20)
    s.al = np.where(lava, 0, 255).astype(np.float32)
    s.can[lava] = (120, 30, 14)
    c2 = lv(s, LV_CRACK, 0.72, (1.0, 0.86, 0.86), 1.15, ps=64)
    ed = ndimage.distance_transform_edt(cr)
    s.can[cr] = c2[cr] * 0.86
    s.al[cr] = 255
    s.can[cr & (ed < 2)] = (34, 14, 14)
    ho = lava & ~cr & (ndimage.distance_transform_edt(~cr) < 2.5)
    s.can[ho] = (240, 128, 44)
    s.al[ho] = 140
    f = lava & (near < 3) & (s.n(6) + s.n(3) * 0.5 > -0.9)
    s.can[f] = (255, 178, 84)
    s.al[f] = 190
    f = lava & (near >= 3) & (near < 8 + s.n(9, 2)) & ~f
    s.can[f] = (232, 104, 32)
    s.al[f] = 120
    # 용암 빛이 바위에 비침
    far = L.up2(ndimage.distance_transform_edt(~(lava & ~cr)[::2, ::2]) * 2)
    w = np.clip(1 - far / 58, 0, 1) ** 2 * (s.z == 0)
    s.can += w[..., None] * np.array((92, 34, 8), np.float32)
    # 장식: 막는 자리(예전 바위 · 수정 열 곳)에 앞뒤로 서는 그림. 막는 크기는 js/lava-zone.js가 그대로 맡음
    for i, (x, y) in enumerate(((564, 97), (377, 130), (740, 168), (235, 257), (852, 322), (183, 440), (852, 558), (235, 623), (740, 712), (377, 750))):
        nm = ("lcry", "lrk", "lcry", "lrk3", "lrk2")[i % 5]
        s.stand(nm, x, y + 12, 0, (84, FIRE, 0.22, 0.4) if nm == "lcry" else None)
    s.stand("br_larch", 528, 886)
    for x, i in ((430, 0), (626, 0)):
        s.stand("ltow", x, 1724 if x < 528 else 1724)
    sp = [("lspk", -10, 118), ("lspk2", 1080, 96), ("lvol", -30, 926), ("lspk", 1096, 960), ("ltr", 40, 1346), ("lrk", 78, 1352), ("lspk2", 1016, 1226), ("ltr2", 130, 1728), ("lrk3", 220, 1736), ("lbsh", 270, 1722), ("lvol", 930, 1744), ("ltr3", 820, 1722), ("ltr", -52, 540), ("lcry", -20, 546), ("ltr3", 1110, 520), ("lcry", 1060, 1510), ("lrk", 1100, 1516), ("lrk2", 20, 1098), ("ltr2", 60, 106), ("lcry", 1010, 88)]
    for nm, x, y in sp:
        s.stand(nm, x, y)
    s.light(528, 1300, 200, FIRE, 0.16)
    return s


# ---------- 차원 입구 방 다섯 (둥근 바닥 가운데 560, 500 · 걸을 곳 반지름 288 · 아래로 난 길 폭 88 = js/df-hub.js 그대로) ----------
HX, HY = 560, 500
SLOTS = [(-118, -204), (118, -204), (235, 0), (118, 204), (-118, 204), (-235, 0)]


def isle(s, R=303, lane=52, rough=(6, 3.5, 1.2)):
    """둥근 섬 + 아래 길. 가장자리는 울퉁불퉁하되 걸을 곳보다 안으로 들어오지 않게"""
    rg = np.minimum(s.n(70, rough[0]) + s.n(24, rough[1]) + s.n(8, rough[2]), 9)
    s.dc = np.hypot(XX - HX - M, YY - HY - M)
    s.isl = s.dc - R + rg
    ln = np.maximum(np.abs(XX - HX - M) - lane + np.minimum(s.n(26, 2.5), 5), HY + M + 200 - YY)
    s.lane = ln
    s.z[np.minimum(s.isl, ln) < 0] = 0
    return np.minimum(s.isl, ln)


def carve(s, m, dark=0.62, lite=1.18):
    """돌에 새긴 가는 홈"""
    q = L.shift(m, 0, 1) & ~m
    s.can[m] *= dark
    s.can[q] = np.minimum(255, s.can[q] * lite)


def stars(cx, cy, R, n, k, w, ry=0.8):
    """별 모양 선 (꼭짓점 n개를 k칸씩 건너 이음, 세로로 ry만큼 납작). 원래 크기에서 재서 선이 안 끊김"""
    q = np.zeros((H, W), bool)
    p = [(cx + R * np.sin(2 * np.pi * i / n), cy - R * ry * np.cos(2 * np.pi * i / n)) for i in range(n)]
    for i in range(n):
        (ax, ay), (bx, by) = p[i], p[(i + k) % n]
        vx, vy = bx - ax, by - ay
        t = np.clip(((XX - ax) * vx + (YY - ay) * vy) / (vx * vx + vy * vy), 0, 1)
        q |= np.hypot(XX - ax - t * vx, YY - ay - t * vy) < w
    return q


def pads(s, col, a=0.5):
    """차원문 자리: 네모 돌판 대신 바닥에 새긴 가는 둥근 문양"""
    c = np.array(col, np.float32)
    for sx, sy in SLOTS:
        x, y = HX + sx + M, HY + sy + M
        d = np.hypot(XX - x, YY - y)
        an = np.arctan2(YY - y, XX - x)
        carve(s, (np.abs(d - 41) < 1.1) | (np.abs(d - 33) < 0.7))
        t = (np.abs(d - 37) < 2) & (np.abs(np.mod(an + np.pi / 12, np.pi / 6) - np.pi / 12) < 0.05)
        s.can[t] = s.can[t] * (1 - a) + c * a
        w = np.clip(1 - d / 46, 0, 1) ** 1.2 * 0.16
        s.can = s.can * (1 - w[..., None]) + c * w[..., None]


def around(s, names, n, r0, r1, gap=-6, lane=110, dens=None, block=True):
    """둥근 바닥 바깥을 빙 둘러 장식 (아래 길 옆은 비움). 앞쪽(아래)은 그림 높이만큼 더 바깥 → 차원문을 안 가림"""
    out = []
    for i in range(n * 60):
        if len(out) >= n:
            break
        nm = names[s.rs.randint(len(names))]
        q = game(FD(nm))
        an = s.rs.uniform(0, 2 * np.pi)
        r = s.rs.uniform(r0, r1)
        x, y = HX + np.cos(an) * r, HY + np.sin(an) * r
        if np.sin(an) > -0.3:
            y += q.height * 0.8 * min(1, np.sin(an) + 0.3)
        X, Y = int(x + M), int(y + M)
        if not (4 < X < W - 4 and 30 < Y < H - 2) or s.z[Y, X] < 0 or s.face[Y, X]:
            continue
        if abs(x - HX) < lane + q.width * 0.3 and y > HY:
            continue
        k = q.width * 0.4 + gap
        if any((x - a) ** 2 + ((y - b) * 1.5) ** 2 < (k + c) ** 2 for a, b, c in s.used):
            continue
        s.used.append((x, y, k))
        out.append(1)
        s.stand(nm, x, y)


def mh():
    """산: 폐광 입구. 전나무 숲 속 벼랑 한가운데 우뚝 선 돌 바닥 + 돌다리"""
    s = Room("mh", 961)
    s.used = []
    F = 64
    s.z[:] = -1
    isle(s)
    ch = s.dc - 392 + s.n(90, 22) + s.n(28, 9) + s.n(9, 2)
    s.z[(ch > 0) & (s.lane > 0)] = 0
    s.tidy(5, 500)
    land = s.z == 0
    B.ground_grass(s, (0.88, 0.94, 0.88))
    s.blades(land * np.clip(s.n(64) * 0.5 + 0.3, 0, 1), B.GREEN, (3600, 5200, 4600, 1400))
    dirt = s.mat(B.DIRT, lo=0.08, con=0.95, tone=(0.82, 0.78, 0.76))
    m = land & (((s.dc > 330) & (np.abs(XX - HX - M) + s.n(30, 5) + s.n(9, 2) < 46) & (YY > HY + M)) | (s.isl < 0) & (s.dc + s.n(40, 10) + s.n(12, 5) > 262))
    s.lay(m, dirt, edge=(80, 64, 48), rim=(136, 160, 90))
    c0 = s.can.copy()
    slabs(s, (1.5, 1.46, 1.42))
    st = s.can.copy()
    s.can[:] = c0
    m = land & (s.isl < 0) & (s.dc + s.n(46, 9) + s.n(13, 5) < 272)
    s.lay(m, st, edge=(58, 54, 52), rim=(160, 156, 140))
    br = land & (s.lane < 0) & (ch < 14) & (s.dc > 250)
    s.lay(br, st, edge=(58, 54, 52), rim=(160, 156, 140))
    mo = (s.n(60, 0.6) + s.n(18, 0.35) + s.n(6, 0.25) + np.clip((s.dc - 180) / 120, 0, 1) * 0.7 > 1.05) & m
    s.can[mo] = (s.can.mean(-1, keepdims=True) * np.array((0.84, 1.1, 0.56), np.float32))[mo]
    s.blades(mo * 0.5, B.GREEN[:3], (1800, 1600, 900), (2, 5))
    carve(s, ((np.abs(s.dc - 128) < 1.3) | (np.abs(s.dc - 116) < 0.9) | (np.abs(s.dc - 46) < 1.1) | (star(HX, HY, 116, 6, 2, 0.8, 1.0))) & m)
    s.specks(land, 1200)
    pads(s, (240, 190, 110))
    rock = L.strip(B.W_RO, s.rs, F=F + 14, deep=[B.W_RO[1], B.W_RO[3]], tone=(0.92, 0.92, 0.96))
    s.cliffs(rock, {0: F}, foot=0.5, fade=(22, 24, 38), sidec=(26, 26, 36))
    pit = (s.z == -1) & ~s.face
    near = L.up2(ndimage.distance_transform_edt((s.z == -1)[::2, ::2]) * 2)
    s.can[pit] = (np.array((22, 24, 38), np.float32) + (np.round(np.clip(1 - near / 26, 0, 1) * 4 + s.n(9, 0.3)) / 4)[..., None] * np.array((16, 18, 22), np.float32))[pit]
    for x in (-46, 46):  # 돌다리 난간 기둥
        for y in (820, 868):
            s.stand("col4", HX + x, y)
    s.stand("mi27", HX - 78, 948, 0, (130, FIRE, 0.16, 0.75))
    s.stand("mi27", HX + 84, 948, 0, (130, FIRE, 0.16, 0.75))
    s.used += [(HX - 78, 948, 30), (HX + 84, 948, 30)]
    for nm, x, y in (("mi3", 744, 1010), ("mi14", 398, 1006), ("ro5", 1010, 230), ("mi20", 330, 960)):
        s.stand(nm, x, y)
        s.used.append((x, y, 40))
    around(s, ["ro12", "ro29", "ro45", "ro2", "ro22", "ro40", "ro6"], 15, 432, 600)
    around(s, FIR, 70, 440, 860, -10)
    around(s, SMALL + BUSH, 60, 420, 860, -8)
    return s


def oh():
    """바다: 산호 제단. 맑은 바다에 떠 있는 모래섬, 둘레는 얕은 물과 산호"""
    s = Room("oh", 962)
    s.used = []
    sand = s.mat(B.CA_SAND, lo=0.07, con=0.8, tone=(1.04, 1.0, 0.94))
    s.can[:] = sand
    s.z[:] = -1
    isle(s)
    sh = s.dc - 408 + s.n(110, 34) + s.n(40, 12) + s.n(12, 3)
    bars = s.blob(*[(x + M, y + M, rx, ry) for x, y, rx, ry in ((70, 150, 110, 64), (1040, 190, 130, 74), (30, 700, 120, 80), (1080, 760, 120, 84), (270, 1050, 130, 60), (900, 1070, 140, 60), (560, -20, 160, 46))]) + s.n(60, 14) + s.n(20, 7) + s.n(8, 2)
    s.z[bars < 0] = 0
    s.tidy(5, 300)
    wet = s.z < 0
    s.specks(~wet, 900)
    m = (s.dc + s.n(60, 10) + s.n(16, 5) < 150) & (s.isl < 0)
    c0 = s.can.copy()
    mb = B.paving(s, (0.94, 0.95, 1.0))
    s.can[:] = c0
    s.lay(m, mb, edge=(150, 134, 116), rim=(250, 240, 214))
    lane = (s.lane < -6 + s.n(16, 3)) & (s.isl > -30)
    s.lay(lane, mb, edge=(150, 134, 116), rim=(250, 240, 214))
    carve(s, ((np.abs(s.dc - 128) < 1.3) | (np.abs(s.dc - 118) < 0.8) | (np.abs(s.dc - 44) < 1.1) | star(HX, HY, 118, 8, 3, 0.8, 1.0)) & m, 0.74, 1.1)
    pads(s, (70, 190, 230), 0.6)
    # 젖은 모래 띠
    near = L.up2(ndimage.distance_transform_edt(~wet[::2, ::2]) * 2)
    w = ~wet & (near < 12 + s.n(16, 3))
    s.can[w] *= np.array((0.86, 0.86, 0.88), np.float32)
    deep = wet & (sh > 0) & (bars > 34)
    s.water(deep, wet & ~deep, bed=s.mat(B.CA_SAND, lo=0.05, con=0.9, tone=(0.62, 0.9, 0.96)), deepc=(14, 62, 118), litc=(120, 216, 222), far=(120, 120, 60))
    for nm, x, y in (("tca6", 1040, 214), ("tca3", 74, 176), ("tdship", 60, 740), ("tca24", 1070, 790), ("tca41", 250, 1064), ("tca31", 908, 1084)):
        s.stand(nm, x, y)
        s.used.append((x, y, 46))
    C = ["tca1", "tca11", "tca13", "tca14", "tca15", "tca16", "tca17", "tca19", "tca20", "tca9", "tca51", "tca53", "tca54", "tca2"]
    D = ["tca10", "tca18", "tca21", "tca22", "tca43", "tca44", "tca47", "tca49", "tca65", "tca72", "tca5"]
    s.z[wet & ~deep] = 0  # 얕은 물에도 산호가 섬
    around(s, C, 34, 356, 480, -8)
    around(s, D, 44, 336, 520, -10)
    s.z[wet] = -1
    return s


def sk():
    """천공의 섬: 구름 제단. 구름바다 위에 뜬 대리석 섬과 작은 섬들"""
    s = Room("sk", 963)
    s.used = []
    F = 74
    s.z[:] = -1
    isle(s)
    isl = s.blob(*[(x + M, y + M, rx, ry) for x, y, rx, ry in ((40, 110, 120, 66), (1080, 80, 130, 72), (-10, 560, 100, 70), (1120, 520, 110, 76), (130, 960, 150, 74), (980, 980, 160, 78), (560, -10, 170, 50))]) + s.n(60, 14) + s.n(20, 7) + s.n(8, 2)
    s.z[isl < 0] = 0
    s.tidy(5, 300)
    land = s.z == 0
    g = s.mat(B.S_GRASS, lo=0.08, con=0.95, tone=(0.98, 1.0, 0.96))
    s.can[:] = g
    s.blades(land * np.clip(s.n(64) * 0.5 + 0.4, 0, 1), B.S_BLADE, (2600, 3600, 2800, 1000))
    mb = B.marble(s, bw=64, bh=48)
    m = ((s.isl < 0) & (s.dc + s.n(50, 7) + s.n(14, 4) < 274)) | (land & (s.lane < -10 + s.n(16, 3)) & (s.isl > -40))
    s.lay(m, mb, edge=(120, 122, 150), rim=(206, 226, 200))
    c = m & (s.dc < 150)
    gold = np.array((214, 176, 104), np.float32)
    for w in ((np.abs(s.dc - 140) < 1.6), (np.abs(s.dc - 128) < 0.9), (np.abs(s.dc - 52) < 1.2), star(HX, HY, 128, 8, 3, 0.9, 1.0), star(HX, HY, 52, 4, 1, 0.9, 1.0)):
        q = w & c
        s.can[L.shift(q, 0, 1) & ~q] *= 0.86
        s.can[q] = s.can[q] * 0.25 + gold * 0.75
    q = (s.dc < 128) & (np.mod(np.arctan2(YY - HY - M, XX - HX - M) + np.pi / 8, np.pi / 4) > np.pi / 8) & (s.dc > 53)
    s.can[q] *= np.array((0.93, 0.95, 1.0), np.float32)
    pads(s, (110, 150, 240), 0.6)
    wal = L.strip(B.W_SB, s.rs, F=F + 14, tone=(0.94, 0.95, 1.0))
    s.cliffs(wal, {0: F}, fade={"a": 1, "c": (190, 208, 240)}, sidec=(112, 120, 156), jag=0.5)
    s.fringe(0, B.S_BLADE[1:])
    s.al[(s.z == -1) & ~s.face] = 0
    for nm, x, y in (("tsb80", 560, 24), ("tsb6", 20, 124), ("ttreep", 110, 140), ("tsb60", 1090, 104), ("ttreeg", -20, 590), ("tsb103", 1112, 560), ("ttreep", 60, 984), ("tsb110", 170, 1000), ("tsb6f", 1040, 1010), ("tsb82", 930, 1016), ("tsb79", 1000, 960)):
        s.stand("sky_o_" + nm, x, y)
        s.used.append((x, y, 36))
    for x, y in ((-66, 866), (66, 866), (-66, 1010), (66, 1010)):
        s.stand("sky_o_tsb84", HX + x * 0.86, y)
    for i in range(8):  # 둥근 바닥 끝을 두른 기둥 (차원문 사이)
        an = np.radians((-90, -30, 30, 150, 210)[i]) if i < 5 else None
        if an is not None:
            s.stand("sky_o_tsb84", HX + np.cos(an) * 292, HY + np.sin(an) * 292 + 4)
    around(s, ["sky_o_t" + q for q in B.S_FL if os.path.exists(L.A("img", "sky_o_t" + q + ".png"))], 40, 270, 860, -4, 60)
    return s


def fh():
    """거꾸로 된 숲: 뿌리 제단. 깊은 구덩이 위 이끼 바닥, 둘레는 엉킨 뿌리와 호박 등불"""
    s = Room("fh", 964)
    s.used = []
    F = 66
    s.z[:] = -1
    isle(s)
    ch = s.dc - 384 + s.n(90, 20) + s.n(28, 9) + s.n(9, 2)
    s.z[(ch > 0) & (s.lane > 0)] = 0
    s.tidy(5, 500)
    land = s.z == 0
    leaf = L.quilt([tex("df_fs_bg.webp", (1010, 860, 1160, 1030)), tex("df_fd_bg.webp", (820, 760, 1010, 960))], s.rs, ps=60, ov=18)
    dirt = L.quilt([tex("df_fs_bg.webp", (830, 760, 940, 930))], s.rs, ps=60, ov=18)
    root = L.quilt([tex("df_fa_bg.webp", (1130, 540, 1330, 760))], s.rs, ps=70, ov=20)
    red = L.quilt([tex("df_fd_bg.webp", (1100, 850, 1200, 960)), tex("df_fd_bg.webp", (700, 640, 780, 790))], s.rs, ps=60, ov=18)
    s.can[:] = leaf
    s.can[s.isl < 0] *= 1.16
    m = land & (s.isl > 0) & (s.n(110, 1) + s.n(36, 0.6) + s.n(11, 0.25) > 0.1)
    s.lay(m, dirt, edge=(24, 30, 24), rim=(70, 104, 62))
    m = land & (s.isl > 0) & (s.n(100, 1) + s.n(34, 0.5) + s.n(10, 0.2) > 0.75)
    s.lay(m, root, edge=(20, 18, 18), rim=(92, 78, 62))
    m = land & ((s.isl < 0) & (s.dc + s.n(40, 9) + s.n(12, 4) > 266) | (np.abs(XX - HX - M) + s.n(26, 5) + s.n(8, 2) < 44) & (YY > HY + 250 + M))
    s.lay(m, dirt, edge=(24, 30, 24), rim=(70, 104, 62))
    q = (s.isl < 0) & (s.dc + s.n(40, 12) + s.n(12, 5) < 150) & (s.dc + s.n(30, 9) + s.n(9, 4) > 92)
    s.lay(q, red)
    r2 = (np.abs(s.dc - 132 + s.n(40, 3)) < 5 + s.n(20, 1.5)) | (np.abs(s.dc - 58 + s.n(30, 2)) < 4 + s.n(20, 1.2))
    s.can[L.shift(r2, 0, 3) & ~r2] *= 0.6
    s.lay(r2, root * 1.25, edge=(20, 18, 18), rim=(150, 128, 96))
    s.specks(land, 900)
    pads(s, (240, 170, 80), 0.5)
    a = tex("df_fg_bg.webp", (0, 140, 2080, 290))
    wal = (a[24 : 24 + F + 14, 200:1700] * np.array([1.1, 1.02, 0.96])).astype(np.float32)
    s.cliffs(wal, {0: F}, foot=0.5, fade=(8, 14, 14), sidec=(14, 18, 16))
    pit = (s.z == -1) & ~s.face
    s.can[pit] = (8, 14, 14)
    y, x = np.nonzero(pit & (ndimage.distance_transform_edt(pit) > 10))
    for i in s.rs.choice(len(y), 60, replace=False):  # 깊은 곳 반딧불
        s.can[y[i] : y[i] + 2, x[i] : x[i] + 2] = ((226, 150, 60), (120, 190, 110))[i % 2]
    s.stand("rc12", HX - 80, 944, 0, (140, FIRE, 0.18, 0.4))
    s.stand("rc14", HX + 84, 944, 0, (140, FIRE, 0.18, 0.4))
    s.used += [(HX - 80, 944, 30), (HX + 84, 944, 30)]
    for nm, x, y in (("mu13", 210, 200), ("rc1", 560, 30), ("mu14", 930, 940), ("ra4", 90, 520), ("rb3", 1050, 470), ("mu11", 400, 1000)):
        s.stand(nm, x, y)
        s.used.append((x, y, 46))
    around(s, ["ra12", "rb13", "rc13"], 8, 420, 640, 10)
    around(s, ["ra0", "ra2", "ra3", "rb0", "rb2", "rb4", "rc0", "rc2", "rc4", "mu10", "mu12", "mu15"], 34, 436, 860, -6)
    around(s, ["mu0", "mu4", "mu6", "mu1", "mu3", "mu8", "rc15", "rc59", "rc59", "mu2", "mu5", "mu7", "mu2", "mu5"], 40, 420, 860, -10)
    for q in s.items:
        if q[2] in ("df_o_ra12", "df_o_rb13", "df_o_rc13"):
            s.glow.append((q[0], q[1] - 40, 130, FIRE, 0.18))
    return s


def wh():
    """별빛 도서관: 천문 광장. 별바다 위에 뜬 별 지도 바닥, 둘레 서고에는 책장이 빙 둘러섬"""
    s = Room("wh", 965)
    s.used = []
    F = 60
    s.z[:] = -1
    isle(s, 303, 52, (0.6, 0.4, 0.2))
    ch = s.dc - 388
    s.z[(ch > 0) & (s.lane > 0)] = 0
    land = s.z == 0
    star_ = L.quilt([tex("df_wo_bg.webp", (740, 700, 1070, 880))], s.rs, ps=84, ov=24)
    wood = L.quilt([tex("df_wl_bg.webp", (700, 560, 1100, 740))], s.rs, ps=96, ov=22)
    s.can[:] = wood * 1.05
    sb = L.masonry(L.quilt([L.src(*c) for c in B.S_MARB], s.rs, w=1240, h=F + 40, ps=40, ov=12) * np.array([0.3, 0.33, 0.52]), s.rs, L=1200, F=F + 14, ch=15, bw=(26, 52), dark=(22, 24, 48))
    q = land & (s.isl < 0)
    s.can[q] = star_[q] * 1.12
    ln = land & (s.lane < 0) & (s.dc > 296)
    s.can[ln] = star_[ln] * 1.12
    gold = np.array((190, 142, 74), np.float32)

    def inlay(m, a=0.85):
        m = m & land
        s.can[L.shift(m, 0, 1) & ~m] *= 0.66
        s.can[m] = s.can[m] * (1 - a) + gold * a

    an = np.arctan2(YY - HY - M, XX - HX - M)
    inlay(q & (np.abs(s.dc - 292) < 2.2))
    inlay(q & (np.abs(s.dc - 284) < 0.8))
    q0 = (s.dc < 150) & q
    s.can[q0] *= np.array((0.82, 0.84, 0.92), np.float32)
    for r, w in ((150, 2.6), (142, 0.8), (100, 1.0), (62, 1.0), (26, 1.0)):
        inlay(np.abs(s.dc - r) < w)
    inlay((s.dc < 142) & (s.dc > 26) & (np.abs(np.sin(an * 4)) * s.dc / 4 < 0.6), 0.7)
    inlay((s.dc > 142) & (s.dc < 150) & (np.mod(an, np.pi / 30) < 0.012), 0.7)
    inlay(np.abs(s.lane + 6) * (s.dc > 296) + (s.dc <= 296) * 9 < 1.4)
    for i, (r, t) in enumerate(((100, 0.4), (62, 2.2), (142, 3.7), (100, 5.2), (62, 4.4))):  # 별 · 행성
        x, y = HX + r * np.cos(t), HY + r * np.sin(t)
        d = np.hypot(XX - x - M, YY - y - M)
        s.can[d < 6.5] = (30, 34, 66)
        s.can[d < 5] = ((236, 190, 110), (150, 190, 255), (214, 120, 96), (190, 160, 240), (240, 226, 180))[i]
    pads(s, (130, 160, 255), 0.6)
    outm = land & (ch > 0)
    outm &= s.lane > 0
    e = outm & (np.abs(s.dc - 396) < 4)
    s.can[e] = gold * 0.62
    s.can[outm & (np.abs(s.dc - 396) < 1)] = gold
    s.cliffs(sb, {0: F}, foot=0.5, fade=(10, 11, 32), sidec=(14, 14, 34))
    pit = (s.z == -1) & ~s.face
    s.can[pit] = (10, 11, 32)
    nb = np.clip(s.n(80, 1) + s.n(30, 0.5), 0, 2)
    s.can[pit] += (np.round(nb * 3) / 3)[pit][:, None] * np.array((10, 8, 26), np.float32)
    y, x = np.nonzero(pit)
    for i in s.rs.choice(len(y), 520, replace=False):  # 별바다
        k = s.rs.rand()
        c = ((120, 130, 190), (190, 200, 250), (250, 220, 160))[s.rs.randint(3)]
        s.can[y[i], x[i]] = c
        if k > 0.86:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                Y, X = min(H - 1, max(0, y[i] + dy)), min(W - 1, max(0, x[i] + dx))
                s.can[Y, X] = np.array(c) * 0.6
    # 책장: 줄을 맞춘 서가. 줄 사이로 마루가 보이고, 별바다 둘레는 비움
    SH = ["li0", "li1", "li2", "li4"]
    for j_, y in enumerate(range(34, SIZE["wh"][1] + 90, 132)):
        for x in range(-66 + (j_ % 2) * 20, SIZE["wh"][0] + 80, 66):
            d_ = np.hypot(x - HX, y - 20 - HY)
            if d_ < 446 or (abs(x - HX) < 130 and y > HY) or s.rs.rand() < 0.1:
                continue
            s.stand(SH[s.rs.randint(4)], x, y)
            s.used.append((x, y, 34))
    for x in (-84, 84):
        s.stand("li26", HX + x, 936, 0, (140, FIRE, 0.18, 0.8))
        s.stand("li20", HX + x, 1040)
        s.used += [(HX + x, 936, 30), (HX + x, 1040, 30)]
    around(s, ["li17", "li18", "li19", "li6", "li12", "li14", "li27", "li28", "li7", "li11"], 30, 416, 760, -4, 90)
    return s


# ---------- 보스 경기장 셋 (걸을 곳 비트는 js/dfa-data.js · js/sky-data.js 그대로, 바닥 모양을 그 비트에 맞춤) ----------
def bits(s, k):
    """걸을 곳(8칸 비트) → 걸을 곳까지의 거리 (안쪽은 음수)"""
    w, h = SIZE[k]
    if k in ("fb", "wx"):
        t = re.search(r"var NDA_DATA = (\{.*\});\n", open(L.A("js", "nd-data.js")).read()).group(1)
    else:
        t = re.search(r"\{.*\}", open(L.A("js", "sky-data.js" if k == "sd" else "dfa-data.js")).read(), re.S).group(0)
    d = json.loads(t)[k]
    b = np.unpackbits(np.frombuffer(base64.b64decode(d["m"]), np.uint8), bitorder="little")[: (w // 8) * (h // 8)].reshape(h // 8, w // 8) > 0
    lb, n = ndimage.label(b)
    big = lb == 1 + np.argmax(ndimage.sum(b, lb, range(1, n + 1)))
    b = ndimage.binary_fill_holes(big)
    m = np.zeros((H, W), bool)
    m[M : M + h, M : M + w] = np.kron(b, np.ones((8, 8), bool))
    q = m[::2, ::2]
    e = L.up2((ndimage.distance_transform_edt(~q) - ndimage.distance_transform_edt(q)) * 2)
    return e


def mb():
    """서리 거인왕의 빙하: 빙하 벽에 둘러싸인 눈밭, 가운데 얼어붙은 호수"""
    s = Room("mb", 971)
    s.used = []
    cx, cy = 900 + M, 720 + M
    e = bits(s, "mb")
    F = 96
    nz = np.clip(s.n(90, 10) + s.n(28, 6) + s.n(9, 2), -8, 26)
    up = e - 14 - nz - np.where(YY < cy, F * np.clip((cy - YY) / 420, 0, 1), 0)
    s.z[up > 0] = 1
    s.tidy(5, 500)
    b = B.snow_floor(s, (0.9, 0.94, 1.0), 0.6, 1.1)
    s.can[s.z == 0] *= np.array([0.94, 0.96, 1.0], np.float32)
    el = np.sqrt(((XX - cx) / 1.34) ** 2 + (YY - cy) ** 2)
    ice = s.mat(B.ICE, lo=0.07, con=0.95, tone=(0.86, 0.94, 0.98))
    lake = el - 214 + s.n(110, 22) + s.n(34, 9) + s.n(10, 2.5)
    pud = s.blob(*[(x + M, y + M, rx, ry) for x, y, rx, ry in ((420, 420, 90, 40), (1390, 470, 100, 46), (1330, 1010, 110, 48), (500, 1010, 90, 40), (900, 290, 110, 34))]) + s.rough(10, 7, 2)
    m = ((lake < 0) | (pud < 0)) & (s.z == 0)
    s.lay(m, ice, edge=(80, 126, 184), rim=(222, 238, 254))
    rim = (lake >= 0) & (lake < 9) & (s.z == 0)
    s.can[rim] = np.minimum(255, s.can[rim] * 1.08 + 4)
    # 얼음에 간 금 (가운데서 바깥으로)
    cr = np.zeros((H, W), bool)
    for k in range(11):
        t = k * 2 * np.pi / 11 + s.rs.uniform(-0.2, 0.2)
        x, y = cx + np.cos(t) * 26, cy + np.sin(t) * 18
        for j in range(s.rs.randint(70, 150)):
            t += s.rs.uniform(-0.22, 0.22)
            x, y = x + np.cos(t) * 1.6, y + np.sin(t) * 1.2
            cr[int(y), int(x)] = True
            if j < 50:
                cr[int(y), int(x) + 1] = True
    cr &= lake < -6
    s.can[L.shift(cr, 0, 1) & ~cr & (lake < 0)] *= 1.12
    s.can[cr] = s.can[cr] * 0.3 + np.array((232, 246, 255), np.float32) * 0.7
    # 호수 둘레 거인의 고리 돌 새김
    for r, w in ((272, 1.5), (284, 0.9)):
        carve(s, (np.abs(el - r + s.n(20, 1)) < w) & (s.z == 0) & (s.n(16) > -0.9), 0.78, 1.06)
    path = B.snow_path(s, (0.84, 0.9, 1.0))
    pm = (s.dist([(cx, cy + 250), (cx - 10, 1180 + M), (cx, 1260 + M)]) + s.rough(9, 6, 2) < 44) & (s.z == 0) & (lake > 8)
    s.lay(pm, path, edge=(140, 160, 200), rim=(222, 234, 250))
    s.specks(s.z == 0, 3000)
    rock = L.strip(B.W_NA, s.rs, F=F + 14, deep=[B.W_NA[2], B.W_NA[3], B.W_NA[5]], tone=(0.9, 0.98, 1.12))
    s.cliffs(rock, {1: F}, ao=20, rimc=1.02, sidec=(40, 56, 100))
    roof = (s.z == 1) & ~s.face
    d = L.up2(ndimage.distance_transform_edt(roof[::2, ::2]) * 2)
    k = np.clip((d - 14) / 130, 0, 1)
    k = (np.round(k * 7 + s.n(6, 0.4)) / 7)[..., None]
    s.can[roof] = (s.can * (1 - 0.62 * k) + np.array([34, 60, 116], np.float32) * 0.62 * k)[roof]
    cry = ["tna6", "tna7", "tna21", "tna55", "tna56", "tna40", "tnc43", "tnc9", "tnc11", "tnb0", "tnb2", "tna62"]
    spk = ["tnc16", "tnc17", "tnc20", "tnc12", "tnc10", "tnc15", "tnc24", "tnc13", "tnc7", "tnc46", "tna61"]
    fir = ["tna4", "tna5", "tna16", "tna18", "tna19", "tna22", "tnb9", "tnb11", "tnb20", "tnb28"]
    ok = lambda q: [n for n in q if os.path.exists(L.A("img", "df_o_" + n + ".png"))]
    cry, spk, fir = [ok(q) for q in (cry, spk, fir)]
    print("mb", len(cry), len(spk), len(fir))
    s.trees(roof * (d > 10) * (d < 200) * (0.2 + 0.8 * (d < 90)), cry + spk, 90, -6)
    s.trees(roof * (d > 40) * 1.0, cry + spk + fir, 70, 0)
    # 걸을 곳 바로 바깥 (바닥 끝 얇은 띠)에만 작은 것
    s.trees((s.z == 0) * (e > 6) * 1.0, spk, 26, -6)
    return s


def ob():
    """크라켄의 심연: 깊은 바닷속에 떠 있는 듯 솟은 가라앉은 신전 바닥. 둘레는 까마득한 낭떠러지"""
    s = Room("ob", 972)
    s.used = []
    cx, cy = 900 + M, 720 + M
    e = bits(s, "ob")
    nz = np.clip(s.n(90, 10) + s.n(28, 6) + s.n(9, 2), -8, 26)
    s.z[e > 14 + nz] = -1
    far = e - 120 + s.n(150, 34) + s.n(46, 12) + s.n(13, 3)
    s.z[far > 0] = 0
    s.tidy(5, 600)
    F = 120
    near = e < 60
    sd = s.mat(B.TP_SAND, lo=0.09, con=0.45, tone=(0.74, 0.72, 0.96))
    s.can[:] = sd
    b2 = s.mat(B.CN_ROCK2, lo=0.08, con=0.45, tone=(0.6, 0.6, 0.84))
    s.can[~near] = b2[~near]
    cob = s.mat(B.TP_COB, lo=0.05, con=0.42, tone=(1.0, 1.0, 1.02))
    wob = s.n(30, 1.5)
    off = np.where(np.mod(YY + wob, 192) < 96, 0, 48)
    gx, gy = np.mod(XX + wob + off, 96), np.mod(YY + wob, 96)
    pav = cob.copy()
    tb = s.rs.uniform(0.9, 1.08, (40, 40))
    pav *= tb[np.clip(((YY + wob) / 96).astype(int), 0, 39), np.clip(((XX + wob + off) / 96).astype(int), 0, 39)][..., None]
    pav[(gx < 2.2) | (gy < 2.2)] *= np.array([0.56, 0.56, 0.7], np.float32)
    pav[((gx >= 2.2) & (gx < 3.6)) | ((gy >= 2.2) & (gy < 3.6))] *= 1.12
    el = np.sqrt((XX - cx) ** 2 + ((YY - cy) / 0.76) ** 2)
    brk = s.n(80) + s.n(26, 0.7) + s.n(9, 0.35)
    pm = near & (s.z == 0) & (((el + s.n(60, 14) + s.n(18, 6) < 470) & (brk < 1.7)) | ((el < 620) & (brk < -0.1)) | ((np.abs(XX - cx) + s.n(20, 5) < 90) & (YY > cy) & (brk < 1.4)))
    s.lay(pm, pav, edge=(44, 40, 90), rim=(150, 146, 200))
    gold = np.array([206, 178, 128], np.float32)

    def gl(m, a=0.6):
        m = m & near & (s.z == 0) & (s.n(12) > -1.1)
        s.can[L.shift(m, 0, 2) & ~m] *= 0.66
        s.can[m] = s.can[m] * (1 - a) + gold * a

    for r, w in ((400, 3.2), (386, 1.2), (250, 2.6), (120, 2.2), (110, 0.9)):
        gl(np.abs(el + s.n(8, 0.8) - r) < w)
    an = np.arctan2((YY - cy) / 0.76, XX - cx)
    gl((el > 120) & (el < 386) & (np.abs(np.sin(an * 4)) * el / 4 < 1.5), 0.5)
    # 가운데 크라켄 소용돌이: 여덟 다리가 휘감긴 새김
    sw = np.mod(an - 1.9 * np.log(np.maximum(el, 20) / 120), np.pi / 4)
    arm = (el > 128) & (el < 242) & (np.abs(sw - np.pi / 8) * el < 9 * (1 - (el - 128) / 122) + 1.6)
    s.can[L.shift(arm, 0, 2) & ~arm & near] *= 0.7
    s.can[arm] = s.can[arm] * 0.5 + np.array((96, 74, 176), np.float32) * 0.5
    c = el < 108
    s.can[c] = s.can[c] * 0.72 + np.array((60, 60, 150), np.float32) * 0.28
    d = np.hypot((XX - cx), (YY - cy) / 0.6)
    gl((np.abs(d - 60) < 2) | (np.abs(d - 22) < 1.4), 0.7)
    gl(d < 9, 0.8)
    s.specks(near & ~pm & (s.z == 0), 2600, 1.3, 0.7)
    rock = L.strip(B.W_RO, s.rs, F=F + 14, deep=[B.W_RO[1], B.W_RO[3]], tone=(0.56, 0.54, 0.98))
    s.cliffs(rock, {0: F}, fade=(8, 12, 52), sidec=(16, 14, 46), ao=20)
    pit = (s.z == -1) & ~s.face
    dd = L.up2(ndimage.distance_transform_edt((s.z == -1)[::2, ::2]) * 2)
    k = np.round(np.clip(1 - dd / 40, 0, 1) * 5 + s.n(9, 0.3)) / 5
    s.can[pit] = (np.array((8, 12, 52), np.float32) + np.clip(k, 0, 1)[..., None] * np.array((10, 16, 34), np.float32))[pit]
    y, x = np.nonzero(pit & (dd > 12))
    for i in s.rs.choice(len(y), 260, replace=False):  # 떠오르는 물방울 · 빛 알갱이
        c = ((70, 110, 200), (110, 170, 240), (150, 110, 230))[s.rs.randint(3)]
        s.can[y[i], x[i] : x[i] + 1 + s.rs.randint(2)] = c
    # 바깥 땅은 깊은 어둠으로
    r = (s.z == 0) & ~near
    d = L.up2(ndimage.distance_transform_edt(r[::2, ::2]) * 2)
    k = np.clip((d - 6) / 230, 0, 1)
    k = (np.round(k * 8 + s.n(6, 0.4)) / 8)[..., None]
    s.can[r] = (s.can * (1 - 0.72 * k) + np.array((8, 12, 52), np.float32) * 0.72 * k)[r]
    ok = lambda q: [n for n in q if os.path.exists(L.A("img", "df_o_" + n + ".png"))]
    cry = ok(["tcn3", "tcn43", "tcn134", "tcn41", "tcn116", "ttp13", "ttp3", "ttp18", "ttp90", "ttp5", "ttp7", "ttp19"])
    cor = ok(["tcn2", "tcn5", "tcn7", "tcn18", "tcn19", "tcn20", "tcn4", "tcn8", "tcn24", "tcn27", "tcn25", "tcn157", "tcn23", "tcn90", "tcn0", "twr73", "twr77", "twr71"])
    col = ok(["ttp55", "ttp63", "ttp64", "ttp67"])
    print("ob", len(cry), len(cor), len(col))
    s.trees(r * (d > 8) * (0.15 + 0.85 * (d < 110)), cry + cor + cor, 130, -4)
    # 신전 기둥: 바닥 끝을 따라 (걸을 곳 밖)
    n = 26
    for i in range(n):
        t = 2 * np.pi * i / n + 0.12
        if abs(np.cos(t)) < 0.2 and np.sin(t) > 0:
            continue
        rr = np.arange(420, 900)
        X, Y = (cx + np.cos(t) * rr).astype(int), (cy + np.sin(t) * rr * 0.76).astype(int)
        q = np.nonzero((X > 0) & (X < W) & (Y > 0) & (Y < H))[0]
        X, Y = X[q], Y[q]
        q = np.nonzero(e[Y, X] > 5)[0]
        if len(q) and s.z[Y[q[0]], X[q[0]]] == 0:
            s.stand(col[s.rs.randint(len(col))] if i % 3 else cry[s.rs.randint(len(cry))], X[q[0]] - M, Y[q[0]] - M)
    return s


def fb():
    """세계수의 심장: 거대한 뿌리 벽에 둘러싸인 이끼 바닥. 가운데로 뿌리가 소용돌이치며 모이고 붉은 잎이 쌓임"""
    s = Room("fb", 974)
    s.used = []
    cx, cy = 900 + M, 720 + M
    e = bits(s, "fb")
    F = 110
    nz = np.clip(s.n(90, 12) + s.n(28, 7) + s.n(9, 2), -8, 30)
    up = e - 14 - nz - np.where(YY < cy, F * np.clip((cy - YY) / 420, 0, 1), 0)
    s.z[up > 0] = 1
    s.tidy(5, 500)
    leaf = L.quilt([tex("df_fs_bg.webp", (1010, 860, 1160, 1030)), tex("df_fd_bg.webp", (820, 760, 1010, 960))], s.rs, ps=60, ov=18)
    dirt = L.quilt([tex("df_fs_bg.webp", (830, 760, 940, 930))], s.rs, ps=60, ov=18)
    root = L.quilt([tex("df_fa_bg.webp", (1130, 540, 1330, 760))], s.rs, ps=70, ov=20)
    red = L.quilt([tex("df_fd_bg.webp", (1100, 850, 1200, 960)), tex("df_fd_bg.webp", (700, 640, 780, 790))], s.rs, ps=60, ov=18)
    fl = s.z == 0
    s.can[:] = leaf * 1.1
    q = s.n(130, 1) + s.n(40, 0.6) + s.n(12, 0.25)
    s.lay((q > 0.25) & fl, dirt * 1.08, edge=(24, 30, 24), rim=(70, 104, 62))
    el = np.sqrt((XX - cx) ** 2 + ((YY - cy) / 0.76) ** 2)
    an = np.arctan2((YY - cy) / 0.76, XX - cx)
    m = (el + s.n(60, 16) + s.n(18, 7) < 250) & fl
    s.lay(m, leaf * 1.16, edge=(24, 30, 24), rim=(70, 104, 62))
    m = (el + s.n(60, 22) + s.n(18, 9) + s.n(7, 3) < 176) & fl
    s.lay(m, red * 1.05)
    # 가운데로 모이는 뿌리 (여덟 갈래가 휘어 들어감)
    rt = np.zeros((H, W), bool)
    for i in range(8):
        t0 = i * np.pi / 4 + s.rs.uniform(-0.12, 0.12)
        r = np.arange(66, 560 + s.rs.randint(-60, 60), 1.5)
        t = t0 + 0.75 * np.log(r / 66) * 0.6 + np.interp(r, np.arange(0, 700, 70), s.rs.uniform(-0.07, 0.07, 10))
        x, y = cx + np.cos(t) * r, cy + np.sin(t) * r * 0.76
        th = np.interp(r, (66, 300, 560), (9, 7, 2.5))
        for a, b, w in zip(x, y, th):
            X, Y, R = int(a), int(b), int(w) + 1
            yy, xx = np.ogrid[-R : R + 1, -R : R + 1]
            if R < X < W - R - 1 and R < Y < H - R - 1:
                rt[Y - R : Y + R + 1, X - R : X + R + 1] |= xx * xx + (yy * 1.25) ** 2 <= w * w
    rt |= np.abs(el - 70 + s.n(24, 5)) < 9 + s.n(16, 2)
    rt &= fl
    s.can[L.shift(rt, 0, 5) & ~rt] *= 0.55
    dr = ndimage.distance_transform_edt(rt)
    s.lay(rt, root * 1.2, edge=(20, 18, 18), rim=(150, 128, 96))
    hi = rt & (dr > 1.5) & ~L.shift(rt, 0, 4)
    s.can[hi] = np.minimum(255, s.can[hi] * 1.3 + 8)
    s.can[rt & ~L.shift(rt, 0, -3)] *= 0.62
    c = (el + s.n(16, 4) < 58) & fl
    s.lay(c, red * np.array((1.25, 1.0, 0.8), np.float32), edge=(20, 18, 18), rim=(196, 110, 56))
    s.light(900, 720, 230, FIRE, 0.16)
    s.specks(fl, 2600)
    a = tex("df_fg_bg.webp", (0, 140, 2080, 290))
    wal = (a[20 : 20 + F + 14, 200:1700] * np.array([1.22, 1.12, 1.04])).astype(np.float32)
    s.cliffs(wal, {1: F}, ao=22, sidec=(14, 18, 16))
    roof = (s.z == 1) & ~s.face
    d = L.up2(ndimage.distance_transform_edt(roof[::2, ::2]) * 2)
    k = np.clip((d - 10) / 200, 0, 1)
    k = (np.round(k * 8 + s.n(6, 0.4)) / 8)[..., None]
    s.can[roof] = (s.can * 0.8 * (1 - 0.7 * k) + np.array((8, 14, 14), np.float32) * 0.7 * k)[roof]
    big = ["ra0", "ra2", "ra3", "ra4", "rb0", "rb2", "rb3", "rb4", "rc0", "rc1", "rc2", "rc4", "mu10", "mu11", "mu12", "mu13", "mu14", "mu15"]
    lamp = ["ra12", "rb13", "rc12", "rc13", "rc14"]
    sm = ["mu0", "mu4", "mu6", "mu1", "mu3", "mu8", "rc15", "rc59", "mu2", "mu5", "mu7"]
    s.trees(roof * (d > 8) * (d < 90) * 1.0, lamp, 20, 34)
    s.trees(roof * (d > 14) * (0.2 + 0.8 * (d < 160)), big, 84, -8)
    s.trees(roof * (d > 5) * (d < 120) * 1.0, sm, 60, -8)
    s.trees(fl * (e > 5) * 1.0, sm, 26, -6)
    for q in s.items:
        if q[2] in ("df_o_ra12", "df_o_rb13", "df_o_rc12", "df_o_rc13", "df_o_rc14"):
            s.glow.append((q[0], q[1] - 30, 170, FIRE, 0.2, fl | s.face | roof))
    return s


def wx():
    """금서의 봉인고: 별 지도를 새긴 둥근 바닥 · 푸른 돌벽 · 그 위로 끝없이 늘어선 서가"""
    s = Room("wx", 975)
    s.used = []
    cx, cy = 900 + M, 720 + M
    e = bits(s, "wx")
    F = 96
    el = np.sqrt((XX - cx) ** 2 + ((YY - cy) / 0.76) ** 2)
    e2 = ndimage.gaussian_filter(e, 14)
    up = np.minimum(e2, e + 6) - 20 - np.where(YY < cy, F * np.clip((cy - YY) / 420, 0, 1), 0)
    s.z[up > 0] = 1
    s.tidy(5, 500)
    fl = s.z == 0
    star_ = L.quilt([tex("df_wo_bg.webp", (740, 700, 1070, 880))], s.rs, ps=84, ov=24)
    wood = L.quilt([tex("df_wl_bg.webp", (700, 560, 1100, 740))], s.rs, ps=96, ov=22)
    s.can[:] = wood
    s.can[fl] = star_[fl] * 1.1
    gold = np.array((190, 142, 74), np.float32)
    redc = np.array((196, 62, 72), np.float32)

    def inl(m, a=0.85, c=gold):
        m = m & fl
        s.can[L.shift(m, 0, 2) & ~m] *= 0.72
        s.can[m] = s.can[m] * (1 - a) + c * a

    q = fl & (el < 440)
    s.can[q] *= np.array((0.88, 0.9, 0.98), np.float32)
    q = fl & (el < 250)
    s.can[q] *= np.array((0.84, 0.84, 0.94), np.float32)
    an = np.arctan2((YY - cy) / 0.76, XX - cx)
    for r, w in ((440, 3.4), (428, 1.0), (340, 1.4), (250, 3.0), (240, 0.9), (150, 1.6), (64, 2.0)):
        inl(np.abs(el - r) < w)
    inl((el > 428) & (el < 440) & (np.mod(an, np.pi / 36) < 0.010), 0.7)
    inl((el > 250) & (el < 428) & (np.abs(np.sin(an * 4)) * el / 4 < 1.1), 0.6)

    inl(stars(cx, cy, 240, 8, 3, 1.3, 0.76) & (el > 150), 0.7)
    inl(stars(cx, cy, 150, 8, 2, 0.9, 0.76) & (el > 64), 0.6, redc)
    # 가운데 봉인: 눈 모양
    x, y = np.abs(XX - cx), (YY - cy) / 0.76
    eye = np.abs(np.abs(y) - 30 * np.clip(1 - (x / 54) ** 2, 0, 1)) < 1.8
    inl(eye & (x < 54), 0.9)
    inl((np.hypot(x, y) < 15) & (np.hypot(x, y) > 5), 0.85, redc)
    for i, (r, t) in enumerate(((340, 0.35), (340, 2.0), (340, 3.9), (340, 5.3), (440, 1.1), (440, 2.75), (440, 4.4), (440, 5.9))):
        a, b = cx + r * np.cos(t), cy + r * np.sin(t) * 0.76
        d = np.hypot(XX - a, YY - b)
        s.can[(d < 10) & fl] = (24, 26, 54)
        s.can[(d < 8) & fl] = ((236, 190, 110), (150, 190, 255), (214, 120, 96), (190, 160, 240))[i % 4]
        s.can[(np.hypot(XX - a + 2, YY - b + 2) < 3) & fl] = (250, 244, 226)
    edge = fl & (ndimage.distance_transform_edt(fl) < 9)
    s.can[edge & (ndimage.distance_transform_edt(fl) > 6)] = gold * 0.9
    sb = L.masonry(L.quilt([L.src(*c) for c in B.S_MARB], s.rs, w=1240, h=F + 40, ps=40, ov=12) * np.array([0.32, 0.35, 0.56]), s.rs, L=1200, F=F + 14, ch=16, bw=(28, 56), dark=(20, 22, 46))
    s.cliffs(sb, {1: F}, ao=24, sidec=(14, 14, 34))
    roof = (s.z == 1) & ~s.face
    d = L.up2(ndimage.distance_transform_edt(roof[::2, ::2]) * 2)
    q = roof & (d > 5) & (d < 9)
    s.can[q] = gold * 0.7
    k = np.clip((d - 10) / 260, 0, 1)
    k = (np.round(k * 8 + s.n(6, 0.4)) / 8)[..., None]
    s.can[roof] = (s.can * (1 - 0.6 * k) + np.array((10, 9, 20), np.float32) * 0.6 * k)[roof]
    SH = ["li0", "li1", "li2", "li4"]
    for j_, y in enumerate(range(-60, SIZE["wx"][1] + 100, 126)):
        for x in range(-70 + (j_ % 2) * 24, SIZE["wx"][0] + 90, 66):
            X, Y = int(np.clip(x + M, 0, W - 1)), int(np.clip(y + M, 0, H - 1))
            a = roof[Y, max(0, X - 34) : X + 35]
            if not a.all() or d[Y, X] < 26 or s.rs.rand() < 0.07:
                continue
            # 앞쪽(아래) 책장이 바닥을 안 가리게
            if Y > cy and (e[max(0, Y - 100) : Y, max(0, X - 30) : X + 30] < 4).any():
                continue
            s.stand(SH[s.rs.randint(4)], x, y)
    s.trees(roof * (d > 14) * (d < 60) * 1.0, ["li26", "li20", "li27", "li28", "li18", "li14", "li12", "li6"], 40, 10)
    s.trees(fl * (e > 8) * (ndimage.distance_transform_edt(fl) > 10) * 1.0, ["li26", "li20", "li28", "li14"], 14, 20)
    for q in s.items:
        if q[2] == "df_o_li26":
            s.glow.append((q[0], q[1] - 50, 150, FIRE, 0.16, fl | s.face | roof))
    return s


def sd():
    """천상의 제단: 구름바다 위에 뜬 큰 대리석 섬. 바닥에 별의 봉인"""
    s = Room("sd", 973)
    s.used = []
    cx, cy = 1040 + M, 790 + M
    e = bits(s, "sd")
    F = 104
    nz = np.clip(s.n(90, 9) + s.n(28, 5) + s.n(9, 2), -8, 22)
    s.z[:] = -1
    s.z[e < 12 + nz] = 0
    isl = s.blob(*[(x + M, y + M, rx, ry) for x, y, rx, ry in ((300, 300, 190, 96), (1800, 300, 180, 92), (240, 1390, 200, 100), (1830, 1380, 190, 96), (60, 830, 130, 70), (2030, 800, 130, 74), (1040, 40, 210, 62))]) + s.n(70, 18) + s.n(22, 8) + s.n(8, 2)
    s.z[(isl < 0) & (e > 60)] = 0
    s.tidy(5, 400)
    land = s.z == 0
    s.can[:] = s.mat(B.S_GRASS, lo=0.08, con=0.95, tone=(0.98, 1.0, 0.96))
    s.blades(land * np.clip(s.n(64) * 0.5 + 0.4, 0, 1), B.S_BLADE, (5200, 7600, 6000, 2200))
    el = np.sqrt((XX - cx) ** 2 + ((YY - cy) / 0.8) ** 2)
    mb_ = B.marble(s, bw=64, bh=48)
    brk = s.n(80) + s.n(26, 0.7) + s.n(9, 0.3) - np.clip((400 - el) / 60, 0, 1) * 9
    m = (e < 40) & land & (((el + s.n(60, 10) + s.n(16, 5) < 448) & (brk < 1.75)) | ((el < 540) & (brk < -0.5)) | ((np.abs(XX - cx) + s.n(20, 5) < 72) & (YY > cy)))
    s.lay(m, mb_, edge=(120, 122, 150), rim=(206, 226, 200))
    gold, blue = np.array((214, 176, 104), np.float32), np.array((104, 150, 232), np.float32)
    SY = 1 / 0.8

    def inl(q, c, a=0.75):
        q = q & m
        s.can[L.shift(q, 0, 1) & ~q] *= 0.84
        s.can[q] = s.can[q] * (1 - a) + c * a

    q = m & (el < 380) & (np.mod(np.arctan2((YY - cy) * SY, XX - cx) + np.pi / 16, np.pi / 8) > np.pi / 16) & (el > 270)
    s.can[q] *= np.array((0.9, 0.94, 1.02), np.float32)
    q = m & (el < 150)
    s.can[q] *= np.array((0.88, 0.93, 1.04), np.float32)

    for r, w, c in ((392, 3.2, gold), (380, 1.1, gold), (270, 2.4, gold), (262, 0.9, blue), (150, 2.4, gold), (142, 0.9, blue), (52, 1.8, gold)):
        inl(np.abs(el - r) < w, c)
    inl(stars(cx, cy, 380, 8, 3, 1.3) & (el > 150), gold, 0.6)
    inl(stars(cx, cy, 262, 8, 2, 0.9) & (el > 150), blue, 0.5)
    inl(stars(cx, cy, 142, 4, 1, 1.2), gold)
    an = np.arctan2((YY - cy) * SY, XX - cx)
    # 가운데 여덟 갈래 별
    pt = np.abs(np.mod(an + np.pi / 8, np.pi / 4) - np.pi / 8)
    r8 = np.where(np.mod(np.round(an / (np.pi / 4)), 2) == 0, 128, 84)
    star8 = el < r8 * (1 - pt / (np.pi / 8) * 0.78)
    half = np.mod(an + np.pi / 8, np.pi / 4) > np.pi / 8
    inl(star8 & half, gold * 1.06, 0.9)
    inl(star8 & ~half, gold * 0.74, 0.9)
    for i in range(8):
        t = i * np.pi / 4
        x, y = cx + np.cos(t) * 326, cy + np.sin(t) * 326 * 0.8
        d = np.hypot(XX - x, (YY - y) * SY)
        inl(np.abs(d - 26) < 1.6, gold)
        inl(np.abs(XX - x) + np.abs(YY - y) * SY < 15, blue, 0.7)
        inl(np.abs(XX - x) + np.abs(YY - y) * SY < 6, np.array((226, 240, 255), np.float32), 0.8)
    s.specks(land, 3000)
    wal = L.strip(B.W_SB, s.rs, F=F + 14, tone=(0.94, 0.95, 1.0))
    s.cliffs(wal, {0: F}, fade={"a": 1, "c": (190, 208, 240)}, sidec=(112, 120, 156), jag=0.5)
    s.fringe(0, B.S_BLADE[1:])
    s.al[(s.z == -1) & ~s.face] = 0
    for nm, x, y in (("tsb80", 1040, 66), ("ttreep", 250, 330), ("tsb6", 360, 300), ("tsb60", 1790, 310), ("ttreeg", 1880, 350), ("ttreeg", 190, 1420), ("tsb110", 320, 1430), ("tsb6f", 1880, 1400), ("tsb82", 1770, 1420), ("tsb103", 70, 850), ("ttreep", 2020, 830)):
        s.stand("sky_o_" + nm, x, y)
        s.used.append((x, y, 36))
    # 섬 끝: 기둥 · 천사상 · 수정 (걸을 곳 밖)
    n = 22
    for i in range(n):
        t = 2 * np.pi * i / n - np.pi / 2
        if np.sin(t) > 0.93:
            continue
        rr = np.arange(380, 900)
        X, Y = (cx + np.cos(t) * rr).astype(int), (cy + np.sin(t) * rr).astype(int)
        q = np.nonzero((X > 0) & (X < W) & (Y > 0) & (Y < H))[0]
        X, Y = X[q], Y[q]
        q = np.nonzero(e[Y, X] > 3)[0]
        if len(q):
            s.stand("sky_o_" + ("tsb110" if i == 0 else ("tsb84", "tsb84", "tsb103", "tsb84")[i % 4]), X[q[0]] - M, Y[q[0]] - M)
    fl = ["sky_o_t" + q for q in B.S_FL if os.path.exists(L.A("img", "sky_o_t" + q + ".png"))]
    s.trees((land & ~m & (el > 430)) * (0.05 + (e > -40)), fl, 80, -4)
    return s


def du():
    """결투장: 유저가 준 경기장 그림은 그대로 두고, 하얗게 비어 있던 바깥을 풀밭과 나무로 (그림은 assets-src/arena-bg-src.webp)"""
    s = Room("du", 981)
    im = Image.open(L.A("assets-src", "arena-bg-src.webp")).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    w = (a.min(-1) > 226) & (a.max(-1) - a.min(-1) < 14)
    lb, n = ndimage.label(w)
    ed = np.unique(np.concatenate([lb[0], lb[-1], lb[:, 0], lb[:, -1]]))
    out = np.isin(lb, ed[ed > 0])
    big = ndimage.sum(w, lb, range(n + 1))
    out |= np.isin(lb, np.nonzero(big > 900)[0][1:] if big[0] > 900 else np.nonzero(big > 900)[0]) & (YY[M:-M, M:-M] < 330 + M)
    wh = a.min(-1) > 236
    lb, n = ndimage.label(wh)
    big = ndimage.sum(wh, lb, range(n + 1))
    out |= np.isin(lb, 1 + np.nonzero(big[1:] > 26)[0]) & (YY[M:-M, M:-M] < 330 + M)
    out = ndimage.binary_dilation(out, iterations=2) & (a.min(-1) > 120) | out
    k = np.zeros((H, W), bool)
    k[M:-M, M:-M] = ~out
    s.ar = ndimage.binary_opening(k, iterations=1) | k
    B.ground_grass(s, (0.9, 0.98, 0.88))
    s.blades(np.clip(s.n(64) * 0.5 + 0.35, 0, 1), B.GREEN, (4600, 6800, 5600, 1800))
    dirt = s.mat(B.DIRT, lo=0.08, con=0.95, tone=(0.9, 0.86, 0.82))
    solid = ndimage.binary_fill_holes(k)
    dd = ndimage.distance_transform_edt(~solid)
    cx = 768 + M
    m = (dd < 16 + s.n(40, 7) + s.n(13, 4)) | ((np.abs(XX - cx) + s.n(30, 6) + s.n(9, 2) < 78) & (YY > 900 + M))
    s.lay(m, dirt, edge=(96, 78, 52), rim=(150, 180, 96))
    s.specks(m, 1500)
    sh = ndimage.gaussian_filter(solid.astype(np.float32), 9)
    s.can *= (1 - 0.42 * np.clip(np.roll(sh, 6, 0), 0, 1) * ~solid)[..., None]
    f = np.zeros((H, W, 3), np.float32)
    f[M:-M, M:-M] = a
    s.can[k] = f[k]
    ok = (dd > 34) & ~m
    hi = np.zeros((H, W), bool)
    hi[M:-M, M:-M] = True
    s.trees(ok * (dd > 44) * 1.0 * (YY < 700 + M), FIR + SMALL, 60, -8)
    s.trees(ok * (dd > 90) * 1.0 * (YY > 700 + M), FIR + SMALL, 40, -8)
    s.trees(ok * 1.0, BUSH, 40, -6)
    return s


def dw():
    """결투장 대기실: 같은 타일이 되풀이되던 바닥을 결투장과 같은 돌바닥으로 (장식 · 깃발 · 막는 자리는 build-arena-lobby.py 그대로)"""
    s = Room("dw", 982)
    sp = importlib.util.spec_from_file_location("lob", L.A("tools", "build-arena-lobby.py"))
    lob = importlib.util.module_from_spec(sp)
    sp.loader.exec_module(lob)
    im = np.asarray(Image.open(L.A("assets-src", "arena-bg-src.webp")).convert("RGB")).astype(np.float32)
    crk = L.quilt([im[292:328, 420:1120]], s.rs, ps=32, ov=9)
    fl = L.masonry(np.clip(L.quilt([im[296:326, 430:1110]], s.rs, w=W, h=H + 40, ps=26, ov=8) * 1.03, 0, 255), s.rs, L=W, F=H, ch=44, bw=(42, 66), dark=(120, 112, 126))[:H]
    s.can[:] = np.minimum(255, fl)
    x0, y0, x1, y1 = 64 + M, 160 + M, 1024 + M, 736 + M
    e = np.minimum(np.minimum(XX - x0, x1 - 1 - XX), np.minimum(YY - y0, y1 - 1 - YY))
    m = (e >= 0) & (e < 52)
    s.can[m] = crk[m] * 0.96
    gold, dk = np.array((200, 164, 104), np.float32), np.array((58, 60, 88), np.float32)
    for a, b, c in ((52, 53, dk * 0.7), (53, 58, gold), (58, 59, dk * 0.8), (59, 67, dk * 1.2), (67, 68, dk * 0.7), (68, 71, gold * 0.92)):
        q = (e >= a) & (e < b)
        s.can[q] = s.can[q] * 0.18 + c * 0.82
    s.specks((e > 0), 400)
    # 계단에서 문까지 붉은 융단 (가운데 백합 깔개 아래로 이어짐)
    carpet(s, 508, 214, 580, 768, (128, 34, 42), (212, 172, 100), False)
    s.can[(e < 26) & (e >= 0) & (YY < y0 + 26)] *= 0.72
    s.can[(e < 10) & (e >= 0)] *= 0.8
    w = L.masonry(L.quilt([L.src(*q) for q in B.S_MARB], s.rs, w=1300, h=360, ps=40, ov=12) * np.array([0.42, 0.4, 0.47]), s.rs, L=W, F=300, ch=17, bw=(30, 58), dark=(28, 24, 38))
    t = (YY < y0) | (XX < x0) | (XX >= x1) | (YY >= y1 + 32)
    g = np.zeros_like(s.can)
    g[:310, : min(W, w.shape[1])] = w[:310, :W]
    g[310:] = np.concatenate([w[:300]] * 3, 0)[: H - 310, :W]
    s.can[t] = g[t] * 0.8
    f = np.clip((y0 - 60 - YY) / 130, 0, 1)
    s.can[YY < y0] *= (1 - 0.6 * np.round(f * 8) / 8)[YY < y0][:, None]
    im = Image.fromarray(np.clip(s.can, 0, 255).astype(np.uint8)).convert("RGBA").crop((M, M, W - M, H - M))
    s.can[M : H - M, M : W - M] = np.asarray(lob.main(im).convert("RGB"))
    for x in (214, 874, 364, 724):
        s.light(x, 190, 150, FIRE, 0.12, np.ones((H, W), bool))
    return s


ROOMS = {"a": a, "b": b, "c": c, "d": d, "l": l, "mh": mh, "oh": oh, "sk": sk, "fh": fh, "wh": wh, "mb": mb, "ob": ob, "fb": fb, "wx": wx, "sd": sd, "du": du, "dw": dw}


def holes(al, n=32):
    """밑이 비치는 자리를 덮는 네모 [x, y, w, h] (방 왼쪽 위 기준, 작은 칸을 가로 · 세로로 묶음)"""
    c = np.array([[(al[y : y + n, x : x + n] < 255).any() for x in range(0, W, n)] for y in range(0, H, n)])
    R, up = [], {}
    for y in range(c.shape[0]):
        row, x = {}, 0
        while x < c.shape[1]:
            if not c[y, x]:
                x += 1
                continue
            a = x
            while x < c.shape[1] and c[y, x]:
                x += 1
            if (a, x) in up:
                r = up[a, x]
                r[3] += n
            else:
                r = [a * n - M, y * n - M, (x - a) * n, n]
                R.append(r)
            row[a, x] = r
        up = row
    return R


def one(k):
    setup(k)
    s = ROOMS[k]()
    s.out()
    al = getattr(s, "al", None)
    print(k, "장식", len(s.items), "막는 것", sum(1 for q in s.items if q[3]))
    im = Image.fromarray(np.clip(s.can, 0, 255).astype(np.uint8))
    if al is not None and (al < 255).any():
        im = im.convert("RGBA")
        im.putalpha(Image.fromarray(np.clip(al, 0, 255).astype(np.uint8)))
    return k, dict(o=s.items, **(dict(h=holes(al)) if im.mode == 'RGBA' else {})), im


def main():
    from multiprocessing import Pool

    pv = sys.argv[sys.argv.index("--pv") + 1] if "--pv" in sys.argv else None
    ks = [k for k in sys.argv[1:] if k in ROOMS] or list(ROOMS)
    js = L.A("js", "br-data.js")
    D = {}
    if not pv and os.path.exists(js):
        t = open(js).read()
        D = json.loads(t[t.index("{") : t.rindex("}") + 1])
    if "l" in ks:
        arch_img().save(L.A("img", "br_larch.png"))
        if not pv:
            lava_frames().save(L.A("img", "br_lava.webp"), quality=88, method=6)
    with Pool(3, maxtasksperchild=1) as p:
        for k, o, im in p.imap(one, ks, 1):
            if pv:
                q = im.convert("RGBA")
                if k in ("l", "oh", "sk", "sd"):
                    t = lava_frames().crop((0, 0, 256, 256)) if k == "l" else Image.new("RGB", (256, 256), "#9ac4ee") if k in ("sk", "sd") else game("ter_w1").convert("RGB").crop((0, 0, 128, 128))
                    u = Image.new("RGBA", q.size)
                    [u.paste(t, (x, y)) for x in range(0, q.width, t.width) for y in range(0, q.height, t.height)]
                    q = Image.alpha_composite(u, q)
                for x, y, nm, r in o["o"]:
                    i = game(nm)
                    X, Y = x + M - i.width // 2, y + M + 6 - i.height
                    c = i.crop((max(0, -X), max(0, -Y), i.width, i.height))
                    q.alpha_composite(c, (max(0, X), max(0, Y))) if X < q.width and Y < q.height else None
                q.save(os.path.join(pv, "br_" + k + ".png"))
            else:
                im.save(L.A("img", "br_" + k + ".webp"), quality=90, method=6, exact=False)
            D[k] = o
    if not pv:
        D = {k: D[k] for k in ROOMS if k in D}
        open(js, "w").write('"use strict";\n/* 보스 방 장식: tools/build-boss-rooms.py가 만듦 (손으로 고치지 말 것) */\n// prettier-ignore\nvar BR_DATA = ' + json.dumps(D, separators=(",", ":")) + ";\n")


if __name__ == "__main__":
    main()
