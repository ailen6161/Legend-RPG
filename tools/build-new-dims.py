"""새 차원 사냥터 바닥 (유저 그림 2026.12.24): 거꾸로 된 숲 fs·fv·fm·fg·fd·fa · 별빛 도서관 wg·wo·wl·wb·wi·wk (뒤 다섯 곳은 2026.12.27).
build-dim-fields.py의 시트 읽기·타일 깔기·장식 놓기·걸을 곳 계산을 그대로 가져다 씀(그 파일의 ZONES는 안 건드림).
출력: img/df_<구역>_bg.webp · img/df_o_<이름>.png · js/nd-data.js (DF_DATA에 더함)
python3 tools/build-new-dims.py [구역…]   (구역을 주면 그것만 다시, hubs = 입구 방, arenas = 보스 경기장)"""
import importlib.util, os, sys, re, json
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("bdf", os.path.join(ROOT, "tools", "build-dim-fields.py"))
bdf = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bdf)

# 시트: (파일, 장식 배율, 타일 칸 영역, 건너뛸 영역, 알파 기준, 바탕 지우기)
# prettier-ignore
bdf.SHEETS.update({
    "mu": ("fr-tiles-mush", 0.72, (0, 0, 1536, 182), [], 128, 0),
    "ra": ("fr-tiles-root-a", 0.72, (0, 0, 1500, 176), [], 128, 0),
    "rb": ("fr-tiles-root-b", 0.72, (0, 0, 1536, 180), [], 128, 0),
    "rc": ("fr-tiles-root-c", 0.72, (0, 0, 1500, 176), [], 128, 0),
    "sr": ("lb-tiles-street", 0.8, (0, 0, 1536, 322), [], 128, 0),
    "li": ("lb-tiles-library", 0.8, (0, 0, 1536, 318), [], 128, 0),
})


def g(xs, ys, p=4):
    """타일 칸 (검은 테두리를 p만큼 더 안쪽으로)"""
    return [(a + p, b - p) for a, b in xs], [(a + p, b - p) for a, b in ys]


# prettier-ignore
bdf.GRID.update({
    "mu": g([(26, 148), (161, 289), (302, 441), (455, 593), (606, 740), (753, 883), (897, 1031), (1045, 1185), (1203, 1332), (1345, 1495)], [(45, 176)]),
    "ra": g([(26, 150), (166, 293), (308, 434), (450, 577), (593, 724), (740, 864), (876, 1002), (1018, 1147), (1163, 1310), (1327, 1460)], [(45, 171)]),
    "rb": g([(30, 154), (168, 292), (307, 442), (457, 593), (607, 740), (754, 880), (894, 1024), (1039, 1168), (1184, 1304), (1320, 1400), (1415, 1505)], [(46, 175)]),
    "rc": g([(25, 149), (166, 292), (308, 434), (450, 578), (594, 724), (740, 862), (877, 1002), (1019, 1147), (1163, 1308), (1325, 1464)], [(45, 171)]),
    "sr": g([(18, 184), (202, 369), (386, 559), (576, 748), (767, 938), (956, 1130), (1150, 1321), (1340, 1509)], [(11, 173), (190, 315)]),
    "li": g([(17, 171), (190, 344), (362, 517), (536, 686), (705, 852), (871, 1025), (1044, 1199), (1218, 1355), (1374, 1518)], [(15, 171), (187, 311)]),
})

if os.environ.get("ND_LIST"):
    from PIL import ImageDraw
    out = []
    for c in ["mu", "ra", "rb", "rc", "sr", "li"]:
        bdf.load_sheet(c)
        L = [k for k in bdf.OBJ if re.match(c + r"\d+$", k)]
        x = y = rh = 0
        P = Image.new("RGB", (1500, 900), (60, 70, 66))
        d = ImageDraw.Draw(P)
        for k in L:
            o = bdf.OBJ[k][0]
            if x + max(o.width, 44) > 1500:
                x, y, rh = 0, y + rh + 14, 0
            P.paste(o, (x, y + 12), o)
            d.text((x, y), k[2:] + bdf.OBJ[k][1], fill=(255, 255, 120))
            x += max(o.width, 30) + 6
            rh = max(rh, o.height)
        out.append((c, P.crop((0, 0, 1500, y + rh + 14))))
    for c, P in out:
        P.save(os.path.join(os.environ["ND_LIST"], "obj_%s.png" % c))
        print(c, P.size)
    sys.exit()
from scipy import ndimage

ZW, ZH, OBJ, quilt, tiles, noise = bdf.ZW, bdf.ZH, bdf.OBJ, bdf.quilt, bdf.tiles, bdf.noise
for c in ["mu", "ra", "rb", "rc", "sr", "li"]:
    bdf.load_sheet(c)


def N(code, *ids):
    return ["%s%d" % (code, i) for i in ids]


def kind(code, ks):
    return [k for k in OBJ if re.match(code + r"\d+$", k) and OBJ[k][1] in ks]


# 막지 않는 작은 풀·낙엽·버섯은 종류가 M(중간)이어도 전부 바닥에 납작하게 그림 (유저 "계속 오브젝트에 부딪힘")
SM_MU = kind("mu", "S") + N("mu", 20, 60)
SM_RA = [k for k in kind("ra", "S")] + N("ra", 19, 20, 22, 23, 28, 40, 41, 48)
SM_RB = kind("rb", "S") + N("rb", 20, 21, 22, 23, 25, 28, 30, 31, 32, 39, 40, 41, 42, 43, 44, 52)
SM_RC = kind("rc", "S") + N("rc", 17, 18, 22, 24, 25, 26, 28, 29, 30, 39, 40, 41, 43, 45)


def edge_ring(names, top=None, step=100, topstep=None, ty=92):
    """둘레: names를 가장자리 따라, top이 있으면 위쪽만 그 목록(매달린 뿌리·집·책장)"""

    def f(Z, rs):
        cx0, cy0, cx1, cy1 = bdf.CAMP
        out = []
        T = top or names
        for x in range(50, ZW, topstep or step):
            nm = T[rs.randint(len(T))]
            out.append((x + rs.randint(-14, 15), ty + rs.randint(-8, 9), nm))
        for x in range(40, ZW, step):
            out.append((x + rs.randint(-20, 21), ZH - 16 + rs.randint(-6, 7), names[rs.randint(len(names))]))
        for y in range(190, ZH - 60, step + 12):
            out.append((ZW - 34 + rs.randint(-12, 11), y + rs.randint(-20, 21), names[rs.randint(len(names))]))
            if not (cy0 - 20 < y < cy1 + 60):
                out.append((36 + rs.randint(-10, 11), y + rs.randint(-20, 21), names[rs.randint(len(names))]))
        return sorted(out, key=lambda p: p[1])

    return f


def light(tab, two=0):
    """tab: {이름: (r, g, b, 반지름, 세기, 위로)} 바닥에 불빛을 더함 (two = 입구 방·경기장: f(can, placed))"""

    def f(*A):
        can, placed = A[-2:]
        ZH, ZW = can.shape[:2]
        for x, y, nm in placed:
            if nm not in tab:
                continue
            r, g_, b, R, a, up = tab[nm]
            x0, x1, y0, y1 = max(0, x - R), min(ZW, x + R), max(0, y - up - R), min(ZH, y - up + R)
            yy, xx = np.mgrid[y0:y1, x0:x1]
            d = np.sqrt((xx - x) ** 2 + ((yy - y + up) * 1.5) ** 2) / R
            w = np.clip(1 - d, 0, 1) ** 1.6 * a
            can[y0:y1, x0:x1] += w[..., None] * np.array([r, g_, b], float)
        return can

    return f


COCOON = {k: (255, 150, 50, 150, 0.32, 20) for c in ("ra", "rb", "rc") for k in N(c, 12, 13, 14)}
LAMP = {k: (255, 185, 90, 190, 0.3, 10) for k in N("sr", 3, 5, 7, 20)}
LAMP.update({k: (255, 180, 80, 170, 0.2, -10) for k in N("sr", 0, 1, 2, 4, 6, 8)})
BOOKL = {"li7": (255, 190, 90, 170, 0.3, 20), "li26": (255, 190, 90, 110, 0.25, 0), "li25": (255, 190, 90, 90, 0.22, 0), "li22": (255, 190, 90, 110, 0.25, 0),
         "li28": (130, 150, 255, 120, 0.3, 0), "li6": (255, 200, 110, 120, 0.12, 0), "li15": (255, 190, 90, 220, 0.16, 20), "li17": (0, 0, 0, 10, 0, 0)}


# ----- 도서관 바닥: 칸을 반듯하게 이어 깖 -----
def cell(code, r, c, w, h, inset=0):
    xs, ys = bdf.GRID[code]
    x0, x1 = xs[c]
    y0, y1 = ys[r]
    x0, x1, y0, y1 = x0 + inset, x1 - inset, y0 + inset, y1 - inset
    t = bdf.SRC[code].crop((x0, y0, x1, y1)).convert("RGB")
    return np.asarray(t.resize((w, h), Image.LANCZOS)).astype(float)


def pave(main, rare, S=128, p=0.12, flat=0.7, mul=1.0, inset=0):
    """main 타일을 반듯하게 깔고 rare를 가끔 섞음. flat = 무늬 세기"""

    def f(Z, rs):
        A = [cell(*t, S, S, inset) for t in main]
        B = [cell(*t, S, S, inset) for t in rare]
        can = np.zeros((ZH, ZW, 3))
        for y in range(0, ZH, S):
            for x in range(0, ZW, S):
                t = B[rs.randint(len(B))] if B and rs.rand() < p else A[rs.randint(len(A))]
                if rs.rand() < 0.5:
                    t = t[:, ::-1]
                h, w = min(S, ZH - y), min(S, ZW - x)
                can[y:y + h, x:x + w] = t[:h, :w]
        lo = np.dstack([ndimage.gaussian_filter(can[..., c], 40) for c in range(3)])
        can = (lo + (can - lo) * flat) * mul
        for fn in Z.get("deco", []):
            can = fn(Z, rs, can)
        return can

    return f


def medal(code, r, c, spots, S, a=0.85, ell=True, hard=0):
    """둥근 별 지도·광장 무늬를 크게 찍음 (바닥, 지나다님). hard = 색 수: 키우면서 번진 가장자리를 또렷한 도트로"""

    def f(Z, rs, can):
        t = cell(code, r, c, S, S)
        if hard:
            im = Image.fromarray(np.uint8(np.clip(t, 0, 255))).filter(ImageFilter.UnsharpMask(2, 160, 0))
            t = np.asarray(im.quantize(colors=hard, method=Image.MAXCOVERAGE, kmeans=3, dither=Image.NONE).convert("RGB")).astype(float)
        yy, xx = np.mgrid[0:S, 0:S]
        d = np.hypot(xx - S / 2 + 0.5, yy - S / 2 + 0.5) / (S / 2)
        m = (np.clip((0.97 - d) / 0.05, 0, 1) if ell else np.ones((S, S)))[..., None] * a
        for x, y in spots:
            x0, y0 = x - S // 2, y - S // 2
            X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(ZW, x0 + S), min(ZH, y0 + S)
            sl = (slice(Y0 - y0, Y1 - y0), slice(X0 - x0, X1 - x0))
            can[Y0:Y1, X0:X1] = can[Y0:Y1, X0:X1] * (1 - m[sl]) + t[sl] * m[sl]
        return can

    return f


def rug(rects):
    """양탄자: 도서관 시트 붉은 양탄자 칸을 아홉 조각으로 나눠 길게 늘림 (모서리는 그대로, 변·가운데는 이어 붙임)"""

    def f(Z, rs, can):
        im = bdf.SRC["li"].crop((722, 32, 836, 155)).convert("RGB")
        T = np.asarray(im).astype(float)
        h, w = T.shape[:2]
        e = 26
        for x0, y0, x1, y1 in rects:
            H, W = y1 - y0, x1 - x0
            ys = np.array([y if y < e else (h - (H - y) if H - y <= e else e + (y - e) % 12) for y in range(H)])
            xs = np.array([x if x < e else (w - (W - x) if W - x <= e else e + (x - e) % 12) for x in range(W)])
            R = T[ys][:, xs] * 0.8
            can[y0:y1, x0:x1] = R
            for k in range(6):  # 가장자리 그림자
                can[min(ZH - 1, y1 + k), x0:x1] *= 0.6 + 0.06 * k
        return can

    return f


def rnd_row(names, seed):
    r = np.random.RandomState(seed)
    return lambda: names[r.randint(len(names))]


def shelf_rows(rows, gap=112, seed=5, names=None):
    """책장 줄: rows = [(y, [(x 시작, 개수), …])]"""
    pick = rnd_row(names or N("li", 0, 1, 2, 4), seed)
    return [(x0 + i * gap, y, pick()) for y, L in rows for x0, n in L for i in range(n)]


SHELF = N("li", 0, 1, 2, 4)


# ----- 몬스터 · 장비 시트 그림을 바닥에 얹기 (잉크 웅덩이 · 톱니바퀴 · 시곗바늘 · 모래 더미) -----
def part(sheet, box, sc, dim=1.0):
    im = Image.open(os.path.join(ROOT, "assets-src", sheet + "-src.webp")).convert("RGBA").crop(box)
    a = np.asarray(im).astype(float)
    al = a[..., 3:] / 255
    pm = Image.fromarray(np.uint8(np.concatenate([a[..., :3] * al, a[..., 3:]], 2)))
    o = np.asarray(pm.resize((round(im.width * sc), round(im.height * sc)), Image.BOX)).astype(float)
    oa = np.maximum(o[..., 3:] / 255, 1e-3)
    o[..., :3] = np.clip(o[..., :3] / oa * dim, 0, 255)
    o[..., 3] = np.where(o[..., 3] > 110, 255, 0)
    return Image.fromarray(np.uint8(o))


_INK = []


def inks():
    if not _INK:
        for b in ((22, 888, 252, 988), (282, 868, 500, 998), (798, 862, 1008, 1000)):
            _INK.append(part("lb-m-panther", b, 0.8, 0.85))
            _INK.append(part("lb-m-panther", b, 1.0, 0.85))
    return _INK


def lay(can, im, x, y, a=1.0):
    """가운데가 (x, y)가 되게 바닥에 얹음"""
    q = np.asarray(im).astype(float)
    h, w = q.shape[:2]
    x0, y0 = int(x - w / 2), int(y - h / 2)
    X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(ZW, x0 + w), min(ZH, y0 + h)
    if X1 <= X0 or Y1 <= Y0:
        return
    p = q[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]
    m = p[..., 3:] / 255 * a
    can[Y0:Y1, X0:X1] = can[Y0:Y1, X0:X1] * (1 - m) + p[..., :3] * m


def spill(n, sep=210, a=0.94):
    """바닥에 쏟아진 잉크 웅덩이 (지나다님)"""

    def f(Z, rs, can):
        L = inks()
        at = []
        for _ in range(4000):
            if len(at) >= n:
                break
            x, y = rs.randint(520, ZW - 130), rs.randint(200, ZH - 120)
            if any(np.hypot(x - u, (y - v) * 1.4) < sep for u, v in at):
                continue
            at.append((x, y))
            im = L[rs.randint(len(L))]
            lay(can, im.transpose(Image.FLIP_LEFT_RIGHT) if rs.rand() < 0.5 else im, x, y, a)
            for _k in range(rs.randint(1, 4)):  # 둘레에 튄 작은 방울
                sm = im.resize((max(6, im.width // 5), max(5, im.height // 5)), Image.BOX)
                q = np.asarray(sm).copy()
                q[..., 3] = np.where(q[..., 3] > 110, 255, 0)
                t = rs.rand() * 6.28
                lay(can, Image.fromarray(q), x + np.cos(t) * im.width * 0.66, y + np.sin(t) * im.height * 0.75, a)
        return can

    return f


def clock(cx, cy, R):
    """멈춘 큰 시계판 (1칸 도트로 그림): 푸른 돌 원판 + 금테 두 줄 + 분 눈금 + 열두 자리에 시곗바늘 조각 + 가운데 긴 바늘 둘"""

    def f(Z, rs, can):
        y, x = np.mgrid[0:ZH, 0:ZW]
        d, t = np.hypot(x - cx, y - cy), np.arctan2(x - cx, cy - y) % (2 * np.pi)
        lum = can.mean(2, keepdims=True) / 60  # 밑의 돌바닥 무늬는 비치게
        gold, dark, rim, sea = (np.array(c, float) for c in ((196, 150, 78), (24, 20, 26), (86, 66, 44), (34, 42, 70)))

        def put(m, col, a):
            can[m] = can[m] * (1 - a) + (col * lum[m].clip(0.6, 1.5) if col is not gold else col) * a

        put(d < R, sea, 0.86)
        put((d >= R - 24) & (d < R), rim, 0.9)
        worn = rs.rand(ZH // 6 + 1, ZW // 6 + 1).repeat(6, 0).repeat(6, 1)[:ZH, :ZW]  # 군데군데 닳은 자리
        line = np.zeros(d.shape, bool)
        for r in (R, R - 24, R * 0.62, R * 0.6 - 4, R * 0.2):
            put(np.abs(d - r) < 2.6, dark, 0.8)
            line |= np.abs(d - r) < 1.2
        for i in range(60):  # 분 눈금
            a = np.pi / 30 * i
            u, v = (x - cx) * np.sin(a) - (y - cy) * np.cos(a), (x - cx) * np.cos(a) + (y - cy) * np.sin(a)
            line |= (np.abs(v) < (2.2 if i % 5 == 0 else 0.8)) & (u > R - 19) & (u < R - 5)
            if i % 5 == 0:
                line |= (np.abs(v) < 0.8) & (u > R * 0.2) & (u < R * 0.6 - 4) & ((u.astype(int) // 7) % 2 == 0)  # 가운데에서 뻗는 점선
        put(line & (worn > 0.16), gold, 0.82)
        nd = part("items-z34-nd3-gear2", (926, 818, 1080, 942), 0.36)  # 끝이 ↗
        for i in range(12):
            a = np.pi / 6 * i
            lay(can, nd.rotate(-30 * i + 45, expand=True, resample=Image.NEAREST), cx + np.sin(a) * R * 0.78, cy - np.cos(a) * R * 0.78, 0.92)
        hand = part("lb-m-knight", (398, 640, 558, 714), 1.0)  # 끝이 ↖
        for ang, r, k in ((-8, 0.33, 1.0), (-62, 0.24, 0.72)):  # 자정 오 분 전
            h = hand.resize((round(hand.width * k), round(hand.height * k)), Image.NEAREST).rotate(-65 - ang, expand=True, resample=Image.NEAREST)
            lay(can, h, cx + np.sin(np.radians(ang)) * R * r, cy - np.cos(np.radians(ang)) * R * r, 1)
        lay(can, GEAR(0.42)(), cx, cy, 1)
        return can

    return f


def strew(parts, spots):
    """그림 조각을 정한 자리에 (parts: 함수 목록, spots: [(번호, x, y, 돌릴 각도)])"""

    def f(Z, rs, can):
        P = [p() for p in parts]
        for i, x, y, r in spots:
            lay(can, P[i].rotate(r, expand=True, resample=Image.NEAREST) if r else P[i], x, y, 0.95)
        return can

    return f


def tone(rgb):
    def f(Z, rs, can):
        return can * np.array(rgb, float)

    return f


GEAR = lambda sc: lambda: part("items-z34-nd3-gear2", (1136, 804, 1280, 942), sc, 0.8)
SAND = lambda sc: lambda: part("items-z34-nd3-gear2", (706, 818, 880, 944), sc, 0.92)
# prettier-ignore
ZONES = [
    # 포자 버섯 숲: 나무만 한 붉은 버섯 · 거꾸로 선 나무
    dict(k="fs", seed=51, base=[("mu", 0, 0), ("mu", 0, 8), ("mu", 0, 0)], p1=[("mu", 0, 4), ("mu", 0, 8)], p2=[("mu", 0, 2)], calm=(0.72, 0.9), objs=["mu"],
         big=N("mu", 1, 3, 8, 1, 3, 8, 0, 4, 6, 10, 12, 13, 14), med=N("mu", 15), sm=SM_MU, nbig=22, nmed=5, nsm=150,
         edge=edge_ring(N("mu", 1, 3, 8, 0, 4, 6, 2, 5, 7, 10, 12), topstep=92), camp=[("mu", 0, 6), ("mu", 0, 8)], cobj=["mu11", "mu8", "mu12", "mu14"]),
    # 덩굴 그늘: 하늘에서 내려온 뿌리 커튼 · 주황 고치
    dict(k="fv", seed=52, base=[("rb", 0, 4), ("mu", 0, 0), ("mu", 0, 4)], p1=[("rb", 0, 0), ("ra", 0, 0)], p2=[("rb", 0, 2)], calm=(0.66, 0.82), objs=["mu", "ra", "rb"],
         big=N("rb", 12, 13, 14) + N("mu", 2, 5, 7, 2, 5, 7) + N("rb", 0, 2, 4), med=N("ra", 17, 18, 21) + N("rb", 17, 18, 26), sm=SM_RB + SM_RA, nbig=20, nmed=16, nsm=150,
         edge=edge_ring(N("mu", 2, 5, 7) + N("rb", 0, 2, 3, 4), top=N("rb", 8, 9, 10, 11), topstep=84, ty=150), light=light(COCOON), camp=[("mu", 0, 6), ("mu", 0, 8)], cobj=["mu11", "rb12", "rb16", "rb14"]),
    # 꿈나방 꽃밭: 커다란 꽃봉오리 · 고치 · 붉은 낙엽
    dict(k="fm", seed=53, base=[("mu", 0, 4), ("rb", 0, 4), ("mu", 0, 8)], p1=[("ra", 0, 7), ("rc", 0, 7), ("mu", 0, 4)], p2=[("mu", 0, 1), ("mu", 0, 4)], calm=(0.7, 0.88), objs=["mu", "rc"],
         big=N("rc", 15, 16, 15, 16) + N("rb", 15, 16) + N("rc", 12, 13, 14) + N("mu", 4, 6), med=N("mu", 15), sm=SM_RC + SM_MU, nbig=24, nmed=4, nsm=190,
         edge=edge_ring(N("mu", 0, 4, 6) + N("rc", 15, 16) + N("mu", 10, 12), topstep=96), light=light(COCOON), camp=[("mu", 0, 6), ("mu", 0, 8)], cobj=["mu11", "rc16", "rc13", "rc15"]),
    # 뿌리 절벽: 뿌리 얽힌 층진 언덕 (산처럼 높이가 있음)
    dict(k="fg", seed=54, base=[("rc", 0, 2), ("ra", 0, 2), ("mu", 0, 2)], p1=[("rb", 0, 5), ("rc", 0, 3), ("mu", 0, 0)], p2=[("mu", 0, 8), ("ra", 0, 0)], calm=(0.72, 0.95), objs=["mu", "rc"],
         big=N("mu", 10, 12, 10, 12) + N("mu", 5, 2, 7) + N("rc", 12, 14), med=N("mu", 15) + N("rc", 19, 20, 21, 59), sm=SM_RC + SM_MU, nbig=14, nmed=14, nsm=130,
         terr=dict(cliff=("rc", (400, 262, 530, 392), 0.95), drop=150, fog=(20, 34, 32), lip=20, stimg="rc3", stw=0.78,
                   lv=[[(x, 30, 230, 150) for x in range(-100, 2300, 260)] + [(1000, 500, 290, 215), (1190, 460, 190, 135), (1690, 1170, 270, 150),
                        (1820, 560, 170, 220), (860, 1225, 220, 120), (1360, 880, 150, 100)], [(1030, 415, 180, 115)]],
                   top=[[("mu", 0, 8), ("mu", 0, 0)], [("mu", 0, 4)]],
                   st=[(0, 980, 900), (0, 960), (0, 1640), (0, 1820, 1000), (0, 1360, 1050), (1, 1030)]), light=light(COCOON),
         camp=[("mu", 0, 6), ("mu", 0, 8)], cobj=["mu11", "rc14", "mu12", "mu14"]),
    # 별빛 거리: 무너진 마법사 도시의 밤 — 가운데 큰길을 따라 가로등, 분수 광장
    dict(k="wg", seed=61, floor=pave([("sr", 0, 0), ("sr", 0, 0), ("sr", 1, 3)], [("sr", 0, 1), ("sr", 0, 3)], S=130, p=0.12, flat=0.7, mul=1.05, inset=8),
         deco=[medal("sr", 0, 5, [(1190, 846)], 330, 0.8), medal("sr", 0, 2, [(1720, 856), (700, 380), (800, 1420)], 220, 0.6)], objs=["sr"],
         fix=[(1190, 880, "sr10")] + [(x, y, k) for x in (560, 800, 1560, 1880) for y, k in ((700, "sr3"), (1010, "sr3"))]
             + [(960, 420, "sr1"), (1420, 430, "sr2"), (940, 1330, "sr0"), (1440, 1330, "sr1"), (640, 560, "sr4"), (1690, 480, "sr6"), (640, 1240, "sr6"), (1720, 1260, "sr4"), (1190, 360, "sr9"), (1190, 1400, "sr11"),
                (1900, 640, "sr13"), (1920, 1180, "sr13"), (1200, 580, "sr5"), (1190, 1140, "sr7")],
         big=N("sr", 15, 16, 15, 16), med=N("sr", 39, 41, 43, 40, 37), sm=kind("sr", "S") + N("sr", 19, 42, 38), nbig=8, nmed=12, nsm=120,
         edge=edge_ring(N("sr", 15, 16, 8, 14), top=N("sr", 0, 1, 2, 4, 6, 8), topstep=150, step=130, ty=150), light=light(LAMP), camp=[("sr", 0, 0)], cobj=["sr20", "sr13", "sr41", "sr5"]),
    # 천구의 전당: 대리석 바닥 · 별 지도 · 기둥 두 줄 · 커다란 천구의와 망원경
    dict(k="wo", seed=62, floor=pave([("li", 0, 0)], [("li", 0, 2)], S=130, p=0.05, flat=0.62, mul=1.1),
         deco=[medal("li", 0, 5, [(1240, 800)], 330, 0.9), medal("li", 0, 5, [(730, 450), (730, 1230), (1750, 450), (1750, 1230)], 290, 0.75)], objs=["li"],
         fix=[(x, y, "li11") for x in (560, 780, 1000, 1480, 1700, 1920) for y in (640, 1090)] + [(1240, 820, "li6"), (900, 440, "li12"), (1580, 440, "li14"), (900, 1300, "li14"), (1580, 1300, "li12"),
              (1240, 460, "li5"), (1240, 1370, "li3"), (560, 400, "li20"), (1930, 420, "li27"), (560, 1310, "li27"), (1930, 1330, "li20")],
         big=N("li", 6, 12, 14), med=N("li", 20, 27, 28, 26), sm=kind("li", "S") + N("li", 23, 29), nbig=4, nmed=12, nsm=70,
         edge=edge_ring(N("li", 11, 0, 2, 4), top=SHELF, topstep=110, step=120, ty=160), light=light(BOOKL), camp=[("li", 0, 0)], cobj=["li26", "li7", "li28", "li17"]),
    # 타락한 서고: 나무 바닥 · 붉은 양탄자 · 줄지어 선 책장
    dict(k="wl", seed=63, floor=pave([("li", 0, 3)], [], S=130, flat=0.8, mul=0.92),
         deco=[rug([(520, 760, 1980, 900), (1130, 230, 1260, 760), (1130, 900, 1260, 1500)])], objs=["li"],
         fix=shelf_rows([(470, [(600, 4), (1420, 4)]), (690, [(660, 3), (1420, 4)]), (1130, [(600, 4), (1420, 4)]), (1390, [(660, 3), (1420, 4)])])
             + [(1040, 640, "li7"), (1350, 1290, "li7"), (1060, 1300, "li19"), (1350, 420, "li17"), (1050, 420, "li21"), (1345, 640, "li21")],
         big=N("li", 17, 18, 19), med=N("li", 43, 54, 30, 25, 26), sm=kind("li", "S") + N("li", 23, 29, 39, 48, 35, 33), nbig=5, nmed=10, nsm=90,
         edge=edge_ring(SHELF + N("li", 11, 17), top=SHELF, topstep=108, step=120, ty=160), light=light(BOOKL), camp=[("li", 0, 0)], cobj=["li26", "li7", "li21", "li19"]),
    # ===== 2026.12.27 다섯 곳 =====
    # 거꾸로 선 나무 초원 (버섯뿔 사슴): 밝은 이끼 풀밭 · 드문드문 선 나무(돌진을 받아 낼 자리) · 붉은 잎 자리
    dict(k="fd", seed=55, base=[("mu", 0, 8), ("mu", 0, 0), ("mu", 0, 8)], p1=[("mu", 0, 4), ("mu", 0, 8)], p2=[("mu", 0, 1)], calm=(0.68, 1.08), objs=["mu"],
         big=N("mu", 0, 4, 6, 0, 4, 6, 0, 4, 6, 10, 12, 13), med=N("mu", 15), sm=SM_MU, nbig=24, nmed=4, nsm=190,
         edge=edge_ring(N("mu", 0, 4, 6, 0, 4, 6, 10, 12), topstep=104, step=112), camp=[("mu", 0, 6), ("mu", 0, 8)], cobj=["mu11", "mu4", "mu12", "mu14"]),
    # 호박 고치 굴 (호박 전갈): 얽힌 뿌리 바닥 · 위에서 늘어진 뿌리 커튼 · 빛나는 고치
    dict(k="fa", seed=56, base=[("ra", 0, 2), ("mu", 0, 2), ("rc", 0, 2)], p1=[("ra", 0, 0), ("rc", 0, 0)], p2=[("ra", 0, 5), ("ra", 0, 1)], calm=(0.66, 0.86), objs=["ra", "rc"],
         big=N("ra", 12, 13, 14) + N("rc", 12, 13, 14) + N("ra", 0, 2, 3, 4), med=N("ra", 17, 18, 21) + N("rc", 19, 20, 21, 59), sm=[k for k in SM_RA + SM_RC if OBJ[k][0].width < 44] + N("ra", 24, 32, 34, 35, 39) * 3 + N("rc", 23, 31, 34, 38) * 3,
         nbig=22, nmed=12, nsm=170,
         edge=edge_ring(N("ra", 0, 2, 3, 4) + N("rc", 0, 1, 2, 4) + N("ra", 12, 14), top=N("ra", 8, 9, 10, 11) + N("rc", 8, 9, 10, 11), topstep=82, ty=150), light=light(COCOON),
         camp=None, cobj=["ra12", "rc14", "ra13", "rc12"]),
    # 떠다니는 서가 (움직이는 마도서): 금 간 별 바닥 · 바위째 떠오른 책장 · 쌓인 책
    dict(k="wb", seed=64, floor=pave([("li", 1, 3), ("li", 0, 0)], [("li", 1, 1)], S=130, p=0.1, flat=0.6, mul=1.0),
         deco=[rug([(620, 770, 1010, 880), (1470, 770, 1860, 880), (1185, 250, 1295, 560), (1185, 1090, 1295, 1420)]), medal("li", 0, 6, [(1240, 825)], 330, 0.92, hard=24), medal("li", 0, 6, [(222, 832)], 250, 0.75, hard=24)], objs=["li"],
         clear=[(620, 770, 1010, 880), (1470, 770, 1860, 880), (1185, 250, 1295, 560), (1185, 1090, 1295, 1420), (1080, 680, 1400, 980)],
         fix=[(x, y, k) for x, y, k in ((760, 560, "li3"), (980, 420, "li5"), (1500, 420, "li3"), (1730, 560, "li5"), (760, 1130, "li5"), (980, 1290, "li3"), (1500, 1290, "li5"), (1730, 1130, "li3"))]
             + [(1240, 640, "li19"), (1040, 700, "li18"), (1440, 1010, "li17"), (1040, 1010, "li19"), (1440, 700, "li18")],
         big=N("li", 17, 18, 19), med=N("li", 43, 54, 30, 25, 28, 41, 51), sm=kind("li", "S") + N("li", 23, 29, 39, 48, 35, 33) * 3, nbig=6, nmed=12, nsm=130,
         edge=edge_ring(N("li", 3, 5, 0, 2, 17, 19), top=N("li", 3, 5, 0, 4, 2), topstep=120, step=126, ty=165), light=light(BOOKL), camp=None, cobj=["li26", "li7", "li28", "li17"]),
    # 잉크 쏟아진 서고 (잉크 표범): 어두운 나무 바닥 · 검은 웅덩이 · 군데군데 빈 책장 줄
    dict(k="wi", seed=65, floor=pave([("li", 0, 3)], [], S=130, flat=0.8, mul=0.8), deco=[tone((0.92, 0.88, 1.06)), rug([(64, 650, 420, 1016)]), spill(15)], objs=["li"],
         fix=shelf_rows([(480, [(640, 2), (1130, 2), (1640, 2)]), (820, [(900, 2), (1400, 3)]), (1170, [(640, 2), (1130, 3), (1750, 1)])], seed=9)
             + [(520, 480, "li7"), (1010, 1420, "li19"), (1600, 1420, "li17"), (1890, 780, "li7"), (1280, 600, "li21"), (1010, 1010, "li21")],
         big=N("li", 17, 18, 19), med=N("li", 43, 54, 30, 25, 26, 49), sm=N("li", 23, 29, 39, 48, 35, 33, 36, 36, 37, 38, 34, 23, 29), nbig=5, nmed=10, nsm=100,
         edge=edge_ring(SHELF + N("li", 17, 19, 16), top=SHELF, topstep=108, step=124, ty=160), light=light(BOOKL), camp=None, cobj=["li26", "li7", "li21", "li18"]),
    # 멈춘 시계탑 전당 (모래시계 기사): 모랫빛 돌바닥 · 자정 오 분 전에 멈춘 큰 시계 · 톱니바퀴와 모래 더미
    dict(k="wk", seed=66, floor=pave([("sr", 0, 0), ("sr", 0, 0), ("sr", 1, 3)], [("sr", 0, 1)], S=130, p=0.1, flat=0.66, mul=1.0, inset=8),
         clear=[(950, 540, 1530, 1120)], deco=[tone((1.62, 1.3, 0.86)), medal("li", 0, 6, [(222, 832)], 250, 0.85, hard=24), clock(1240, 830, 270), strew([GEAR(0.9), GEAR(0.55), SAND(0.62), SAND(0.42)],
               [(0, 700, 470, 10), (1, 772, 520, 0), (0, 1790, 1240, 20), (1, 1716, 1290, 8), (1, 1800, 430, 0), (0, 690, 1300, 5), (2, 900, 640, 0), (3, 1560, 560, 0), (2, 1590, 1130, 0), (3, 860, 1090, 0), (3, 1240, 420, 0), (2, 1240, 1360, 0), (3, 1900, 860, 0), (3, 560, 780, 0)])],
         objs=["li", "sr"], fix=[(x, y, "li11") for x in (600, 860, 1620, 1880) for y in (600, 1160)] + [(1080, 380, "li11"), (1400, 380, "li11"), (1080, 1400, "li11"), (1400, 1400, "li11"), (740, 860, "li27"), (1740, 860, "li20")],
         big=N("sr", 15, 16), med=N("li", 20, 27, 26) + N("sr", 12), sm=N("sr", 21, 25, 26, 30, 31, 32, 34, 35, 36, 47, 49, 50) + N("li", 45, 50, 62, 23), nbig=4, nmed=9, nsm=100,
         edge=edge_ring(N("li", 11) + N("sr", 15, 16), top=N("li", 11), topstep=88, step=116, ty=160), light=light(BOOKL), camp=None, cobj=["li26", "li27", "sr15", "li20"]),
]


# ----- 입구 방 (build-df-hubs.py 틀): 숲 = 이끼 바닥 · 둘레 캄캄한 뿌리 구덩이 / 도서관 = 별 바닥 · 둘레 밤하늘 · 바깥 무너진 거리 -----
FL_BIG = N("mu", 0, 1, 3, 4, 6, 8, 10, 12) + N("rb", 12, 14, 15, 0, 4)
WL_BIG = N("sr", 0, 1, 2, 4, 6, 8, 9, 11, 15, 16)
# prettier-ignore
HUBS = [
    dict(k="fh", seed=71, stp=1.75, floor=[("mu", 0, 0), ("mu", 0, 8)], mid=[("mu", 0, 1), ("mu", 0, 4)], lane=[("mu", 0, 6)], out=[("mu", 0, 2), ("rb", 0, 0), ("rb", 0, 2)], outmul=(0.62, 0.68, 0.64),
         ring="pit", dark=[12, 24, 22], spark=[190, 110, 40], gt=0.8, gs=12, rune=(255, 160, 70), objs=["mu", "rb"], nopool={}, big=FL_BIG, med=N("mu", 2, 5, 7) + N("rb", 12, 16), sm=SM_MU, light=light(COCOON)),
    dict(k="wh", seed=74, stp=1.8, floor=[("li", 0, 0)], mid=None, center=("li", 0, 5), cs=1.9, lane=[("sr", 0, 0)], out=[("sr", 0, 0), ("sr", 1, 3)], outmul=(0.72, 0.72, 0.78),
         ring="pit", dark=[16, 18, 52], spark=[170, 190, 255], gt=0.93, gs=5, rune=(150, 180, 255), objs=["sr"], nopool={}, big=WL_BIG, med=N("sr", 3, 5, 7, 15), sm=kind("sr", "S"), light=light(LAMP)),
]


def hubs():
    sp = importlib.util.spec_from_file_location("hub", os.path.join(ROOT, "tools", "build-df-hubs.py"))
    hb = importlib.util.module_from_spec(sp)
    sp.loader.exec_module(hb)
    hb.bdf = bdf
    out = {}
    for Z in HUBS:
        out[Z["k"]] = hb.build(Z)
        if os.environ.get("ND_PREV"):
            im = Image.open(os.path.join(ROOT, "img", "dfh_%s_bg.webp" % Z["k"])).convert("RGB")
            for x, y, nm in out[Z["k"]]["o"]:
                o = OBJ[nm][0]
                im.paste(o, (x - o.width // 2, y + 6 - o.height), o)
            im.save(os.path.join(os.environ["ND_PREV"], "h_%s.png" % Z["k"]))
    return out


# ----- 보스 경기장 (build-df-arenas.py 틀): fb 세계수의 심장 = 이끼·붉은 잎 바닥, 둘레 뿌리 커튼 / wx 금서의 봉인고 = 별 지도 바닥, 둘레 책장 -----
# prettier-ignore
ARENAS = [
    dict(k="fb", seed=81, base=[("mu", 0, 2), ("rc", 0, 2), ("ra", 0, 2)], mid=[("mu", 0, 1), ("mu", 0, 4)], out=[("rb", 0, 0), ("rb", 0, 2), ("mu", 0, 2)], outmul=(0.46, 0.52, 0.5), objs=["mu", "ra", "rb", "rc"], nopool={},
         big=N("rb", 0, 2, 3, 4) + N("mu", 2, 5, 7, 2, 5, 7) + N("rc", 12, 14) + N("rb", 12, 14), sm=SM_RC + SM_RA, rings=((1.0, 0.15), (1.14, 0.17)), light=light(COCOON)),
    dict(k="wx", seed=83, base=[("li", 0, 0)], mid=[("li", 0, 0)], out=[("li", 0, 3)], outmul=(0.4, 0.36, 0.42), objs=["li"], nopool={}, medal=("li", 0, 5, 384, 0.8),
         big=SHELF + N("li", 11, 0, 1, 2, 4, 17), sm=kind("li", "S") + N("li", 23, 29), rings=((1.01, 0.135), (1.16, 0.15)), light=light(BOOKL)),
]


def arenas():
    sp = importlib.util.spec_from_file_location("ar", os.path.join(ROOT, "tools", "build-df-arenas.py"))
    ab = importlib.util.module_from_spec(sp)
    sp.loader.exec_module(ab)
    ab.bdf = bdf
    out = {}
    for Z in ARENAS:
        out[Z["k"]] = ab.build(Z)
        if os.environ.get("ND_PREV"):
            im = Image.open(os.path.join(ROOT, "img", "dfa_%s_bg.webp" % Z["k"])).convert("RGB")
            for x, y, nm in out[Z["k"]]["o"]:
                o = OBJ[nm][0]
                im.paste(o, (x - o.width // 2, y + 6 - o.height), o)
            im.save(os.path.join(os.environ["ND_PREV"], "a_%s.png" % Z["k"]))
    return out


def save(name, d):
    """js/nd-data.js의 한 줄(변수 하나)만 바꿔 씀: NDH_DATA = 입구 방, NDA_DATA = 보스 경기장"""
    fn = os.path.join(ROOT, "js", "nd-data.js")
    s = open(fn).read()
    ln = "// prettier-ignore\nvar %s = %s;\n" % (name, json.dumps(d, separators=(",", ":")))
    s = re.sub(r"// prettier-ignore\nvar %s = .*;\n" % name, "", s) + ln
    open(fn, "w").write(s)


def main():
    if sys.argv[1:] == ["hubs"]:
        d = hubs()
        for nm in sorted({o[2] for h in d.values() for o in h["o"]}):
            OBJ[nm][0].quantize(colors=256, method=Image.FASTOCTREE).save(os.path.join(ROOT, "img", "dfh_o_%s.png" % nm), optimize=True)
        return save("NDH_DATA", d)
    if sys.argv[1:] == ["arenas"]:
        d = arenas()
        for nm in sorted({o[2] for h in d.values() for o in h["o"]}):
            OBJ[nm][0].quantize(colors=256, method=Image.FASTOCTREE).save(os.path.join(ROOT, "img", "dfa_o_%s.png" % nm), optimize=True)
        return save("NDA_DATA", d)
    only = sys.argv[1:]
    fn = os.path.join(ROOT, "js", "nd-data.js")
    data = {}
    part = os.environ.get("ND_PART")  # 폴더: 구역 하나씩 동시에 만들 때 결과를 여기에. "merge"로 합침
    if only == ["merge"]:  # 폴더에 있는 구역만 새것으로 바꾸고 나머지는 지금 것 그대로
        data = json.loads(re.search(r"Object\.assign\(DF_DATA, (\{.*\})\);", open(fn).read()).group(1))
        for Z in ZONES:
            f = os.path.join(part, Z["k"] + ".json")
            if os.path.exists(f):
                data[Z["k"]] = json.load(open(f))
        part = None
        ZONES.clear()
        only = ["merge"]  # 이미 있는 장식 그림은 다시 안 씀
    if only and only != ["merge"] and not part and os.path.exists(fn):
        data = json.loads(re.search(r"Object\.assign\(DF_DATA, (\{.*\})\);", open(fn).read()).group(1))
    for Z in ZONES:
        if not only or Z["k"] in only:
            data[Z["k"]] = bdf.build(Z)
            if os.environ.get("ND_PREV"):  # 장식까지 얹은 미리보기
                im = Image.open(os.path.join(ROOT, "img", "df_%s_bg.webp" % Z["k"])).convert("RGB")
                for x, y, nm in data[Z["k"]]["o"]:
                    o = OBJ[nm][0]
                    im.paste(o, (x - o.width // 2, y + 6 - o.height), o)
                im.resize((ZW // 2, ZH // 2), Image.BOX).save(os.path.join(os.environ["ND_PREV"], "z_%s.png" % Z["k"]))
    if part:
        for k in only:
            json.dump(data[k], open(os.path.join(part, k + ".json"), "w"))
        return
    for nm in sorted({o[2] for d in data.values() for o in d["o"]}):
        f = os.path.join(ROOT, "img", "df_o_%s.png" % nm)
        if nm in OBJ and (not only or not os.path.exists(f)):
            OBJ[nm][0].quantize(colors=256, method=Image.FASTOCTREE).save(f, optimize=True)
    keep = re.findall(r"// prettier-ignore\nvar \w+ = .*;\n", open(fn).read()) if os.path.exists(fn) else []
    with open(fn, "w") as f:
        f.write("/* tools/build-new-dims.py가 만듦 — 직접 고치지 않음. 거꾸로 된 숲 · 별빛 도서관 사냥터 걸을 곳(8px 칸 비트) · 장식 자리 */\n")
        f.write("// prettier-ignore\nObject.assign(DF_DATA, " + json.dumps(data, separators=(",", ":")) + ");\n" + "".join(keep))


if __name__ == "__main__":
    main()
