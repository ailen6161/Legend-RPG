"""산 · 바다 · 하늘섬 사냥터 새 지형의 공용 도구 (tools/build-far-fields.py가 씀, 유저 2026.12.26 "그 뒷 사냥터 리모델링 해줘 하늘 섬이랑 산, 바다 지형 같은거").
  유저 시트에서 장식을 원래 도트 크기 그대로 잘라 이름을 붙임: <시트><번호> (위 → 아래 차례로 찾은 덩어리)."""
import importlib.util, os
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, *p)
_s = importlib.util.spec_from_file_location("bdf", A("tools", "build-dim-fields.py"))
BD = importlib.util.module_from_spec(_s)
_s.loader.exec_module(BD)

# 코드: (파일, 타일 칸(장식에서 뺌), 알파 기준, 바탕 지우기)
# prettier-ignore
SH = {
    "fa": ("mtn-tiles-fall", (0, 0, 580, 162), 60, 0), "fo": ("mtn-tiles-forest", (0, 0, 515, 168), 110, 0), "ro": ("mtn-tiles-rock", (0, 0, 545, 152), 60, 0),
    "le": ("mtn-tiles-ledge", (0, 0, 0, 0), 60, 0), "na": ("mtn-tiles-snow-a", (0, 0, 0, 0), 60, 0), "nb": ("mtn-tiles-snow-b", (1125, 100, 1515, 305), 60, 0),
    "nc": ("mtn-tiles-snow-c", (730, 5, 1070, 155), 60, 0), "gr": ("mtn-tiles-griff", (0, 0, 360, 245), 60, 0), "mi": ("mine-tiles-clean", (0, 0, 800, 222), 60, 0),
    "ca": ("sea-tiles-coast", (0, 0, 465, 225), 60, 0), "wr": ("sea-tiles-wreck", (0, 0, 680, 175), 60, 0), "jf": ("sea-tiles-jelly", (0, 0, 600, 175), 110, 0),
    "ru": ("sea-tiles-ruins", (0, 0, 600, 175), 60, 1), "we": ("sea-tiles-weed", (0, 0, 435, 130), 110, 0), "cn": ("sea-tiles-canyon", (0, 0, 535, 155), 60, 1),
    "tp": ("sea-tiles-temple", (0, 0, 545, 140), 60, 1), "sb": ("sky-tiles-b", (0, 0, 0, 0), 90, 0),
}
_raw, _cut, _obj = {}, {}, {}


def raw(code):
    if code not in _raw:
        _raw[code] = Image.open(A("assets-src", SH[code][0] + "-src.webp")).convert("RGBA")
    return _raw[code]


def objs(code):
    """시트의 덩어리들 → [(그림, 시트 상자)]"""
    if code in _obj:
        return _obj[code]
    fn, tile, th, rm = SH[code]
    im = raw(code)
    q = np.asarray(BD.bg_remove(im) if rm else im).copy()
    m = q[..., 3] > th
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=1))
    out = []
    for i, s in enumerate(ndimage.find_objects(lab)):
        b = (s[1].start, s[0].start, s[1].stop, s[0].stop)
        mm = m[s] & (lab[s] == i + 1)
        if mm.sum() < 70 or BD.inside(b, tile):
            continue
        sub = q[s].copy()
        sub[..., 3] = np.where(mm, 255, 0)
        o = Image.fromarray(sub)
        bb = o.getbbox()
        out.append((o.crop(bb), (b[0] + bb[0], b[1] + bb[1], b[0] + bb[2], b[1] + bb[3])))
    _obj[code] = out
    return out


def spr(nm):
    """이름 → 그림 (예: fa12)"""
    return objs(nm[:2])[int(nm[2:])][0]


# ---------- 지형 하나 ----------
W, H, C = 2080, 1664, 8
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
CAMP = (26, 520, 429, 1144)  # 야영지 네모 (js/dim-fields.js CAMPS)


def up2(a, w=W, h=H):
    return np.asarray(Image.fromarray(a.astype(np.float32)).resize((w, h), Image.BILINEAR))


def curve(pts, step=3.0):
    """점들을 지나는 부드러운 줄 (Catmull-Rom)"""
    p = np.array(pts, float)
    if len(p) == 2:
        p = np.array([p[0], p.mean(0), p[1]])
    q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1], q[i], q[i + 1], q[i + 2]
        n = max(2, int(np.hypot(*(c - b)) / step))
        t = np.linspace(0, 1, n, endpoint=False)[:, None]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    out.append(p[-1:])
    return np.vstack(out)


def shift(m, dx, dy):
    """dx 오른쪽 · dy 아래로 민 것 (빈자리는 0)"""
    o = np.zeros_like(m)
    h, w = m.shape[:2]
    o[max(0, dy) : h + min(0, dy), max(0, dx) : w + min(0, dx)] = m[max(0, -dy) : h + min(0, -dy), max(0, -dx) : w + min(0, -dx)]
    return o


def crisp(a, n):
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    return np.asarray(im.quantize(n, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")).astype(np.float32)


def seam(e):
    """세로로 내려가는 제일 덜 티 나는 이음새. e (h, w) → 줄마다 자리"""
    h, w = e.shape
    c = e.copy()
    for y in range(1, h):
        p = c[y - 1]
        m = p.copy()
        m[1:] = np.minimum(m[1:], p[:-1])
        m[:-1] = np.minimum(m[:-1], p[1:])
        c[y] += m
    o = np.zeros(h, int)
    o[-1] = int(c[-1].argmin())
    for y in range(h - 2, -1, -1):
        a, b = max(0, o[y + 1] - 1), min(w, o[y + 1] + 2)
        o[y] = a + int(c[y, a:b].argmin())
    return o


def quilt(srcs, rs, w=W, h=H, ps=44, ov=14, cand=26, flip=False):
    """유저 타일 안쪽을 조각내어 이음새가 안 보이게 깖 (겹치는 곳에서 제일 비슷한 줄을 따라 자름). srcs = [배열 h×w×3]"""
    pool = []
    ar = np.array([s.shape[0] * s.shape[1] for s in srcs], float)
    for _ in range(420):
        s = srcs[rs.choice(len(srcs), p=ar / ar.sum())]
        y, x = rs.randint(0, s.shape[0] - ps + 1), rs.randint(0, s.shape[1] - ps + 1)
        p = s[y : y + ps, x : x + ps]
        pool.append(p[:, ::-1] if flip and rs.rand() < 0.5 else p)
    pool = np.stack(pool).astype(np.float32)
    st = ps - ov
    out = np.zeros((h + ps + st, w + ps + st, 3), np.float32)
    for y in range(0, h, st):
        for x in range(0, w, st):
            c = pool[rs.randint(len(pool), size=cand)]
            t = out[y : y + ps, x : x + ps]
            e = np.zeros(cand, np.float32)
            if x:
                e += ((c[:, :, :ov] - t[:, :ov]) ** 2).sum((1, 2, 3))
            if y:
                e += ((c[:, :ov] - t[:ov]) ** 2).sum((1, 2, 3))
            p = c[np.argsort(e)[rs.randint(3)]] if x or y else c[0]
            m = np.ones((ps, ps), bool)
            if x:
                cut = seam(((p[:, :ov] - t[:, :ov]) ** 2).sum(2))
                m[:, :ov] &= np.arange(ov)[None] >= cut[:, None]
            if y:
                cut = seam(((p[:ov] - t[:ov]) ** 2).sum(2).T)
                m[:ov] &= np.arange(ov)[:, None] >= cut[None]
            t[m] = p[m]
    return out[:h, :w]


def src(code, box):
    return np.asarray(raw(code).crop(box).convert("RGB")).astype(np.float32)


class Field:
    def __init__(s, k, seed):
        s.k, s.rs = k, np.random.RandomState(seed)
        s.z = np.zeros((H, W), np.int8)  # -1 물 · 낭떠러지, 0 바닥, 1 · 2 고원
        s.can = np.zeros((H, W, 3), np.float32)
        s.al = np.full((H, W), 255, np.float32)
        s.face = np.zeros((H, W), bool)  # 절벽 면
        s.stair = np.zeros((H, W), bool)
        s.stl = []  # 계단 (x, 반폭, y0, y1)
        s.no = np.zeros((H, W), bool)  # 못 걷는 곳
        s.soft = np.zeros((H, W), bool)  # 장식을 안 놓을 곳 (길 · 싸움터)
        s.obj = []  # [x, y, 이름]
        s.used = []
        s.foot = {}
        x0, y0, x1, y1 = CAMP
        s.soft[y0 - 10 : y1 + 30, x0 : x1 + 120] = True

    # ----- 무늬 -----
    def n(s, cell, a=1.0):
        gh, gw = int(H / cell) + 4, int(W / cell) + 4
        g = Image.fromarray(s.rs.normal(0, 1, (gh, gw)).astype(np.float32))
        o = np.asarray(g.resize((int(gw * cell), int(gh * cell)), Image.BICUBIC))
        j, i = s.rs.randint(0, int(cell) + 1, 2)
        o = o[j : j + H, i : i + W]
        return o * (a / 0.62)

    def dist(s, *lines):
        """줄까지의 거리"""
        m = np.ones((H // 2, W // 2), bool)
        for pts in lines:
            p = (curve(pts) / 2).astype(int)
            ok = (p[:, 0] >= 0) & (p[:, 0] < W // 2) & (p[:, 1] >= 0) & (p[:, 1] < H // 2)
            m[p[ok, 1], p[ok, 0]] = False
        return up2(ndimage.distance_transform_edt(m) * 2)

    def blob(s, *e):
        """둥근 덩어리들: 안쪽이 음수인 거리 비슷한 값. e = (cx, cy, rx, ry)"""
        o = np.full((H, W), 1e6, np.float32)
        for cx, cy, rx, ry in e:
            r = np.hypot((XX - cx) / rx, (YY - cy) / ry)
            o = np.minimum(o, (r - 1) * min(rx, ry))
        return o

    def poly(s, pts):
        from PIL import ImageDraw

        im = Image.new("L", (W, H))
        ImageDraw.Draw(im).polygon([tuple(p) for p in curve(list(pts) + [pts[0]], 6)], fill=1)
        m = np.asarray(im) > 0
        q = m[::2, ::2]
        return up2((ndimage.distance_transform_edt(~q) - ndimage.distance_transform_edt(q)) * 2)

    def box(s, *r):
        """네모(x0, y0, x1, y1)들까지의 거리 (안쪽 음수)"""
        o = np.full((H, W), 1e4, np.float32)
        for x0, y0, x1, y1 in r:
            o = np.minimum(o, np.maximum(np.maximum(x0 - XX, XX - x1), np.maximum(y0 - YY, YY - y1)))
        return o

    def rough(s, big=14, mid=6, fine=2.2):
        return s.n(90, big) + s.n(30, mid) + s.n(9, fine)

    # ----- 바닥 재료 -----
    def mat(s, srcs, tone=(1, 1, 1), con=1.0, lo=0.05, col=36, flat=26, ps=44, bright=None, cell=150):
        """srcs = [(시트, 상자)…]. 큰 얼룩은 빼고(flat) 결만 남긴 뒤 넓게 번지는 밝고 어두움을 조금 얹음"""
        ps = min([ps] + [min(b[2] - b[0], b[3] - b[1]) for _, b in srcs])
        A_ = [src(c, b) for c, b in srcs]
        mean = np.concatenate([a.reshape(-1, 3) for a in A_]).mean(0)
        A_ = [a - ndimage.gaussian_filter(a, (flat, flat, 0), mode="nearest") + mean for a in A_] if flat else A_
        q = quilt(A_, s.rs, ps=ps, ov=max(8, ps // 3))
        q = mean + (q - mean) * con
        if bright is not None:
            q = q * (bright / q.mean())
        lv = np.clip(s.n(cell) * 0.6 + s.n(cell / 3.3) * 0.4 + s.n(9) * 0.12, -1.6, 1.6)
        q = q * (1 + np.round(lv * 3) / 3 * lo)[..., None] * np.array(tone, np.float32)
        return crisp(q, col)

    def lay(s, mask, tex, edge=None, rim=None):
        """mask에 tex를 깖. edge = 윗선 그늘 색(둘레 바닥이 살짝 높아 보이게) · rim = 아랫선 밝은 색"""
        s.can[mask] = tex[mask]
        if edge is not None:
            e = np.array(edge, np.float32)
            for k, a in ((1, 0.8), (2, 0.55), (4, 0.25)):
                u = mask & ~shift(mask, 0, k)
                s.can[u] = s.can[u] * (1 - a) + e * a
            u = mask & ~(shift(mask, 1, 0) & shift(mask, -1, 0))
            s.can[u] = s.can[u] * 0.6 + e * 0.4
        if rim is not None:
            u = ~mask & shift(mask, 0, 1) & (s.z >= 0)
            s.can[u] = s.can[u] * 0.5 + np.array(rim, np.float32) * 0.5

    def blades(s, dens, cols, cnt, ln=(2, 6)):
        """풀잎: 도트 한 줄. dens 0~1 자리마다 날 확률"""
        for col, c in zip(cols, cnt):
            y, x = s.rs.randint(8, H - 2, c * 3), s.rs.randint(2, W - 3, c * 3)
            ok = s.rs.rand(c * 3) < dens[y, x]
            y, x = y[ok][:c], x[ok][:c]
            le = s.rs.choice([-1, 0, 0, 1], len(y))
            L = s.rs.randint(ln[0], ln[1], len(y))
            for k in range(ln[1]):
                q = L > k
                yy, xx = y[q] - k, x[q] + np.where(k >= 2, le[q], 0)
                s.can[yy, xx] = s.can[yy, xx] * 0.3 + np.array(col, np.float32) * (0.72 + 0.11 * k) * 0.7

    def specks(s, mask, cnt, lite=1.22, dark=0.7):
        """잔돌: 2~4도트, 왼쪽 위가 밝음"""
        y, x = s.rs.randint(6, H - 6, cnt), s.rs.randint(6, W - 6, cnt)
        ok = mask[y, x] & mask[y + 3, x + 3]
        for yy, xx, r in zip(y[ok], x[ok], s.rs.randint(1, 4, ok.sum())):
            q = s.can[yy : yy + r, xx : xx + r + 1]
            c = q.mean((0, 1))
            q[:] = c * lite
            s.can[yy + r, xx : xx + r + 1] = c * dark
            s.can[yy : yy + r, xx + r + 1 if xx + r + 1 < W else xx] = c * (dark + 0.12)

    # ----- 높이 -----
    def tidy(s, r=7, small=1500):
        """높이 모양에서 가는 기둥 · 작은 섬 · 작은 구멍을 없앰"""
        z = s.z[::2, ::2]
        yy, xx = np.mgrid[-r : r + 1, -r : r + 1]
        k = xx * xx + yy * yy <= r * r
        out = np.full_like(z, -1)
        for l in (0, 1, 2):
            T = np.pad(z >= l, r * 3, mode="edge")
            if not T.any() or T.all():
                out[(z >= l) & (out >= l - 1)] = l
                continue
            T = ndimage.binary_dilation(ndimage.binary_erosion(T, k, border_value=1), k)
            T = ndimage.binary_erosion(ndimage.binary_dilation(T, k), k, border_value=1)[r * 3 : -r * 3, r * 3 : -r * 3]
            for v in (True, False):
                lab, n = ndimage.label(T == v)
                sz = np.bincount(lab.ravel())
                sm = np.isin(lab, 1 + np.nonzero(sz[1:] < small)[0])
                T = np.where(sm, not v, T)
            out[T & (out >= l - 1)] = l
        q = up2((out + 1).astype(np.float32), W, H)
        s.z = (np.round(q) - 1).astype(np.int8)

    def cliffs(s, wall, F, lip=None, foot=0.72, low=None, fade=None, ao=16, rimc=1.12, sidec=(34, 30, 40), jag=0):
        """s.z대로 절벽을 그림. wall = strip()의 (면 그림) · F {층: 높이} · low {-1: 높이} · fade 낭떠러지 끝 색"""
        rs = s.rs
        for l in (2, 1):
            if l in F and l == 2:  # 위층이 아래층 끝에 바로 붙으면 아래층을 넓힘
                t = s.z >= 2
                s.z[shift(t, 0, F[2] + 40) & (s.z < 1)] = 1
        for l in (0, 1, 2):
            f = F.get(l)
            if not f:
                continue
            T = s.z >= l
            if not (~T).any() or not T.any():
                continue
            yi = np.where(T, YY, -1e4)
            last = np.maximum.accumulate(yi, 0)
            d = (YY - last).astype(int)
            wob = np.round(np.interp(np.arange(W), np.arange(0, W + 9, 9), rs.normal(0, 3.2, W // 9 + 2)))
            if jag and l == 0:  # 떠 있는 섬: 바위 끝이 뾰족뾰족하게 늘어짐
                x = np.arange(W)
                q = np.zeros(W)
                for c, a in ((74, 0.5), (31, 0.34), (13, 0.16)):
                    p = np.arange(0, W + c, c) + rs.randint(-c // 4, c // 4 + 1, len(np.arange(0, W + c, c)))
                    q += a * np.interp(x, p, np.where(np.arange(len(p)) % 2, 1, 0) * rs.uniform(0.6, 1, len(p)))
                wob = np.round(-f * jag * (1 - q / max(q.max(), 0.01)) + wob * 0.6)
            m = ~T & (d <= f + wob[None]) & (last > 0) & (s.z == (l - 1 if l else -1))
            if l >= 1:
                m = ~T & (d <= f + wob[None]) & (last > 0)
            m &= ~s.stair
            for L_, a, b, y0, y1, st in getattr(s, "_st", []):  # 계단 바로 밑으로 삐져나온 면
                if L_ == l:
                    m[y1 - 2 : y1 + 60, max(0, a - 3) : b + 3] = False
            S = wall[l] if isinstance(wall, dict) else wall
            u = (XX.astype(int) + 331 * l) % S.shape[1]
            dd = np.clip(d - 1, 0, S.shape[0] - 1)
            c = S[dd, u]
            k = d / max(f, 1)
            sh = 1.04 - (1 - foot) * k
            c = c * sh[..., None]
            if l == 0 and fade is not None:
                q = np.clip((k - 0.35) / 0.65, 0, 1)
                q = np.floor(q * 6 + s.n(5, 0.35)) / 6
                q = np.clip(q, 0, 1)[..., None]
                if isinstance(fade, dict):  # {"a": 1, "c": 색} 끝이 구름 속으로 사라짐
                    c = c * (1 - q * 0.7) + np.array(fade["c"], np.float32) * q * 0.7
                    s.al = np.where(m, 255 * (1 - q[..., 0]), s.al)
                else:
                    c = c * (1 - q) + np.array(fade, np.float32) * q
            s.can[m] = c[m]
            s.face |= m
            low_ = ~T & ~m & ~s.stair
            # 면 아래 그늘 · 오른쪽 옆 그늘
            near = np.zeros((H, W), np.float32)
            body = T | m
            for i in range(1, ao + 1):
                near = np.maximum(near, (shift(body, 0, i) & ~body) * (1 - i / (ao + 1)))
            for i in range(1, 13):
                near = np.maximum(near, (shift(T, i, i // 2) & ~body) * (0.75 - i / 17))
            near = np.clip(near, 0, 1) * (low_ | (s.z < l))
            if l > 0:
                s.can *= (1 - 0.42 * np.round(near * 5) / 5)[..., None]
            # 윗면 끝: 아래 끝은 밝게, 위 · 옆 끝은 어두운 선
            lipm = T & shift(~T, 0, -1) & ~s.stair
            for i, a in ((0, 1.0), (1, 0.6), (2, 0.3)):
                q = shift(lipm, 0, -i) & T
                s.can[q] *= 1 + (rimc - 1) * a
            if l > 0:  # 옆 · 뒤 끝: 얇은 바위 턱 + 어두운 선
                rm = np.zeros((H, W), bool)
                for q in (T, ndimage.binary_dilation(T, iterations=2)):
                    rm |= shift(q, 2, 0) | shift(q, -2, 0)
                rm = (rm | shift(T, 0, -2)) & ~T & ~s.face & ~s.stair & (s.z == l - 1)
                tx = S[np.clip(6 + (YY.astype(int) % 23), 0, S.shape[0] - 1), u]
                s.can[rm] = (tx * 0.92)[rm]
                q = T & ~ndimage.binary_erosion(T, iterations=2) & ~lipm
                s.can[q] *= 1.13
                o = ndimage.binary_dilation(rm | T, iterations=1) & ~T & ~rm & ~s.face & ~s.stair
                s.can[o] = s.can[o] * 0.35 + np.array(sidec, np.float32) * 0.65
            else:
                side = T & (shift(~T, 1, 0) | shift(~T, -1, 0) | shift(~T, 0, 1)) & ~s.stair
                s.can[side] = s.can[side] * 0.45 + np.array(sidec, np.float32) * 0.55
            # 못 걷는 테두리 띠
            out = ndimage.distance_transform_edt(T[::2, ::2]) * 2
            inn = ndimage.distance_transform_edt(~T[::2, ::2]) * 2
            ring = up2(np.minimum(np.where(T[::2, ::2], out, 1e3), 1e3)) < 5
            ring |= (up2(np.where(~T[::2, ::2], inn, 1e3)) < 5) & ~T
            s.no |= ring & ~s.stair & ((s.z >= l) | (s.z == l - 1))
        s.no |= s.face

    def fringe(s, l, cols, cnt=1.0, ln=(2, 7)):
        """고원 끝에서 늘어진 풀잎"""
        T = s.z >= l
        y, x = np.nonzero(T & shift(~T, 0, -1) & ~s.stair)
        for yy, xx in zip(y, x):
            if s.rs.rand() > 0.55 * cnt:
                continue
            c = np.array(cols[s.rs.randint(len(cols))], np.float32)
            for k in range(s.rs.randint(*ln)):
                if yy + k < H:
                    s.can[yy + k, xx] = c * (1.08 - 0.07 * k)

    def steps(s, l, x, w, F, yhint=None, up=8, dn=4, st=17):
        """계단: 층 l 끝(x에서)에 폭 w. cliffs() 앞에 부르고, 뒤에 draw_steps()"""
        T = s.z >= l
        a, b = int(x - w / 2), int(x + w / 2)
        ys = []
        for q in (x - w // 3, x, x + w // 3):
            c = np.nonzero(T[:, int(q)] & ~shift(T, 0, -1)[:, int(q)])[0]
            if yhint is not None and len(c):
                c = c[np.abs(c - yhint).argsort()[:1]]
            if len(c):
                ys.append(int(c[-1]))
        yc = int(np.median(ys))  # 계단 자리의 끝을 곧게
        for q in range(max(0, a - 14), min(W, b + 14)):
            col = s.z[max(0, yc - 110) : yc + 110, q]
            i = np.arange(len(col)) + max(0, yc - 110)
            col[(i <= yc) & (col < l) & (i > yc - 60)] = l
            col[(i > yc) & (col >= l)] = l - 1
        y0, y1 = yc - up, yc + F + dn
        s.stl.append((x, w / 2, y0, y1, l))
        s._st = getattr(s, "_st", []) + [(l, a, b, y0, y1, st)]
        s.stair[y0:y1, a:b] = True

    def draw_steps(s, tread, wall, rocks=(), dark=(36, 32, 40), lite=1.06, k=0.46):
        """디딤판 = 바닥 재료, 챌판 = 절벽 바위, 양옆 = 굴러 내린 돌"""
        for l, a, b, y0, y1, st in getattr(s, "_st", []):
            n = max(3, round((y1 - y0) / st))
            hs = (y1 - y0) / n
            S = wall[l] if isinstance(wall, dict) else wall
            xs = np.arange(a - 8, b + 8)
            jl = np.interp(np.arange(n + 1), np.arange(0, n + 3, 2), s.rs.randint(-4, 5, len(np.arange(0, n + 3, 2))))
            jr = np.interp(np.arange(n + 1), np.arange(0, n + 3, 2), s.rs.randint(-4, 5, len(np.arange(0, n + 3, 2))))
            for i in range(n):
                ya, yb = int(y0 + i * hs), int(y0 + (i + 1) * hs)
                w = np.round(np.interp(xs, np.arange(xs[0], xs[-1] + 26, 13), s.rs.normal(0, 0.9, len(np.arange(xs[0], xs[-1] + 26, 13))))).astype(int)
                r = max(4, round((yb - ya) * k))
                for x, wj in zip(xs, w):
                    if not (a + jl[i] <= x < b + jr[i]) or not 0 <= x < W:
                        continue
                    ym = yb - r + wj
                    s.can[ya : yb, x] = tread[ya : yb, x] * lite * (1.05 - 0.13 * i / n)
                    if i:  # 윗단 챌판이 드리운 그늘
                        s.can[ya : ya + 4, x] *= np.array([0.66, 0.78, 0.88, 0.95], np.float32)[: yb - ya, None]
                    q = S[14 + (i * 7) % 20 : 14 + (i * 7) % 20 + max(1, yb - ym), (x + i * 97) % S.shape[1]]
                    s.can[ym : ym + len(q), x] = q * 0.98
                    s.can[ym, x] = np.minimum(255, q[0] * 1.32)
                    s.can[yb - 1, x] = np.array(dark, np.float32)
                if i:
                    s.can[ya:yb, max(0, int(a + jl[i])) - 1] = dark
                    s.can[ya:yb, min(W - 1, int(b + jr[i]))] = dark
            for i in range(10):
                q = 0.66 + 0.036 * i
                s.can[y0 + 8 : y1 - 2, a + 4 + i] *= q
            if rocks:
                for x in (a - 2, b + 2):
                    y = y0 + 22
                    while y < y1 + 12:
                        s.bake(rocks[s.rs.randint(len(rocks))], x + s.rs.randint(-6, 7), y, sh=False)
                        y += s.rs.randint(11, 19)

    # ----- 물 -----
    def water(s, deep, shal=None, bank=16, bed=None, deepc=(10, 34, 66), foam=(224, 244, 246), litc=(96, 196, 206), edge=9, far=None):
        """deep = 못 걷는 깊은 물(z=-1) · shal = 걸어서 건너는 얕은 물. 물 자리는 반투명으로 남겨 게임에서 움직이는 물을 밑에 깖"""
        n6, n3, wb = s.n(6), s.n(3), s.n(21, 1.6) + s.n(7, 0.7)
        wet = deep.copy() if shal is None else deep | shal
        solid = ~wet | s.face
        void = wet & ~s.face
        near = up2(ndimage.distance_transform_edt(void[::2, ::2]) * 2)
        dn = np.zeros((H, W), np.float32)
        for i in range(1, 15):
            dn = np.maximum(dn, shift(solid, 0, i) * void * (1 - i / 16))
        if bed is not None:
            s.can[void] = bed[void]
        s.can[void & deep] = np.array(deepc, np.float32)
        s.al[void & deep] = (24 + np.round(dn * 4) / 4 * 118 + np.clip((near - 26) / 40, 0, 1) * 46)[void & deep]
        if shal is not None:
            q = void & shal & ~deep
            s.can[q] *= 0.94
            s.al[q] = np.clip(182 - np.round(near[q] / 6) * 12, 122, 182)
        if far is not None:  # (색이 바뀌는 길이, 얕은 끝 진하기, 깊은 곳 진하기): 바다처럼 서서히 깊어짐
            ln, a0, a1 = far
            sh = void & ~deep
            ds = up2(ndimage.distance_transform_edt(deep[::2, ::2] | ~wet[::2, ::2]) * 2) + s.n(12, 2.5)
            k = np.round(np.clip(ds / ln, 0, 1) * 9) / 9
            q = void & deep
            b = (bed if bed is not None else s.can) * 0.62
            s.can[q] = (b * (1 - k[..., None]) + np.array(deepc, np.float32) * k[..., None])[q]
            s.al[q] = (a0 + (a1 - a0) * k)[q]
            q = sh
            dd = up2(ndimage.distance_transform_edt(sh[::2, ::2]) * 2)
            tn = np.clip(near / 90, 0, 1) if deep.any() else np.zeros((H, W), np.float32)
            tn = np.round(tn * 8 + s.n(8, 0.3)) / 8
            s.al[q] = (196 - np.clip(tn, 0, 1) * (196 - a0))[q]
            s.can[q] *= (1 - 0.34 * np.clip(tn, 0, 1))[q][:, None]
        e = void & deep & (near < edge + wb * 2) & (dn < 0.3)
        s.can[e] = np.array(litc, np.float32)
        s.al[e] = 62
        f = void & (near < 2.4) & (n6 + n3 * 0.5 > -0.5)
        s.can[f] = np.array(foam, np.float32)
        s.al[f] = 205
        f = void & (near > 5 + wb) & (near < 6.3 + wb) & (n6 + n3 * 0.4 > 0.25)
        s.can[f] = np.array(foam, np.float32) * 0.94
        s.al[f] = 110
        s.no |= deep

    def fall(s, x, w, y0, y1, foam=(236, 248, 250)):
        """폭포: 절벽을 뚫어 게임에서 흘러내리는 물줄기가 보이게. y0 위 끝 · y1 물에 닿는 곳"""
        x0, x1, y0, y1 = int(x - w / 2), int(x + w / 2), int(y0), int(y1)
        wl = np.round(np.interp(np.arange(y0, y1), np.arange(y0, y1 + 12, 6), s.rs.normal(0, 1.3, len(np.arange(y0, y1 + 12, 6))))).astype(int)
        wr = np.round(np.interp(np.arange(y0, y1), np.arange(y0, y1 + 12, 6), s.rs.normal(0, 1.3, len(np.arange(y0, y1 + 12, 6))))).astype(int)
        for i, y in enumerate(range(y0, y1)):
            a, b = x0 + wl[i], x1 + wr[i]
            s.al[y, a:b] = 0
            s.can[y, a:b] = (20, 60, 104)
            s.al[y, a : a + 3] = (170, 110, 50)
            s.al[y, b - 3 : b] = (50, 110, 170)
            s.face[y, a:b] = False
        s.no[y0 - 8 : y1, x0 - 4 : x1 + 4] = True
        for i in range(7):  # 떨어지는 턱: 밝은 줄
            s.can[y0 + i, x0 + 2 : x1 - 2] = foam
            s.al[y0 + i, x0 + 2 : x1 - 2] = np.where(s.rs.rand(x1 - x0 - 4) < 0.75 - i * 0.1, 190 - i * 22, 0)
        # 튀는 물거품
        for _ in range(int(w * 11)):
            q = np.clip(s.rs.normal(0, 1), -1.7, 1.7)
            px, py = int(x + q * w * 0.36), int(y1 + s.rs.normal(-3, 7) * np.sqrt(max(0, 1 - (q / 1.75) ** 2)))
            if 0 <= px < W - 3 and 0 <= py < H - 2:
                r = s.rs.randint(1, 4)
                s.can[py : py + 2, px : px + r] = foam
                s.al[py : py + 2, px : px + r] = np.maximum(s.al[py : py + 2, px : px + r], 215)
        s.falls = getattr(s, "falls", []) + [[x0 - 4, y0, x1 - x0 + 8, y1 - y0 + 4]]

    def abyss(s, col=(30, 40, 70), a=120, side=26, sidea=150):
        """낭떠러지 바닥(z=-1, 벽 밑): 밑에 깔린 강 · 구름이 비침. 양옆은 그늘"""
        v = (s.z == -1) & ~s.face
        T = s.z >= 0
        d = up2(ndimage.distance_transform_edt(~T[::2, ::2]) * 2)
        k = np.clip(1 - d / side, 0, 1)
        k = np.round(k * 6 + s.n(5, 0.25)) / 6
        s.can[v] = np.array(col, np.float32)
        s.al[v] = np.clip(a + np.clip(k, 0, 1) * sidea, 0, 255)[v]
        s.no |= s.z == -1

    def puffs(s, names, n, dy=(-26, 20), over=0.75):
        """섬 밑 바위 끝에 걸린 구름"""
        T = s.z >= 0
        xs = np.nonzero(s.face.any(0))[0]
        k = 0
        for _ in range(n * 8):
            if k >= n:
                break
            x = int(xs[s.rs.randint(len(xs))])
            col = s.face[:, x] & ~shift(s.face, 0, -1)[:, x] & (s.z[:, x] == -1)
            ys = np.nonzero(col)[0]
            if not len(ys):
                continue
            y = int(ys[s.rs.randint(len(ys))]) + s.rs.randint(*dy)
            q = np.asarray(sprite(names[s.rs.randint(len(names))])).astype(np.float32)
            h, w = q.shape[:2]
            X, Y = x - w // 2, y - h // 2
            if X < 0 or Y < 0 or X + w > W or Y + h > H:
                continue
            t = np.s_[Y : Y + h, X : X + w]
            a = (q[..., 3] > 0) & ~T[t]
            if a.sum() < (q[..., 3] > 0).sum() * over:
                continue
            s.can[t][a] = q[a][:, :3]
            s.al[t][a] = 255
            k += 1

    def plankway(s, nm, x, y, half, dy=0):
        """다리 그림(가로)을 바닥에 얹고 가운데 띠를 걸을 수 있게. x, y = 디딤판 가운데"""
        q = np.asarray(sprite(nm)).astype(np.float32)
        h, w = q.shape[:2]
        X, Y = int(x - w // 2), int(y - h // 2 - dy)
        m = q[..., 3] > 0
        t = s.can[Y : Y + h, X : X + w]
        t[m] = q[..., :3][m]
        s.al[Y : Y + h, X : X + w][m] = 255
        if not hasattr(s, "plank"):
            s.plank = np.zeros((H, W), bool)
        s.plank[y - half : y + half, X - 6 : X + w + 6] = True
        s.no[y - half : y + half, X - 6 : X + w + 6] = False
        s.soft[y - 90 : y + 90, X - 90 : X + w + 90] = True

    def rail(s, pts, w=42, gap=15, on=None):
        """광차 길: 침목과 쇠줄 (색은 폐광 시트에서)"""
        c = curve(pts, 1.0)
        d = np.gradient(c, axis=0)
        d /= np.maximum(np.hypot(d[:, 0], d[:, 1])[:, None], 1e-6)
        nx = np.stack([-d[:, 1], d[:, 0]], 1)
        seg = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(c, axis=0).T))])

        def dot(x, y, col, k=1.0):
            x, y = int(round(x)), int(round(y))
            if 0 <= x < W and 0 <= y < H and (on is None or on[y, x]):
                s.can[y, x] = np.array(col, np.float32) * k if k != 1 or col is not None else s.can[y, x]

        near = np.zeros((H, W), bool)
        p = c.astype(int)
        ok = (p[:, 0] >= 0) & (p[:, 0] < W) & (p[:, 1] >= 0) & (p[:, 1] < H)
        near[p[ok, 1], p[ok, 0]] = True
        sh = ndimage.binary_dilation(near, iterations=int(w * 0.6))
        s.can[sh & (on if on is not None else True)] *= 0.86
        t = 0
        while t < seg[-1]:
            i = int(np.searchsorted(seg, t))
            i = min(i, len(c) - 1)
            k = 0.88 + s.rs.rand() * 0.24
            L = w / 2 + s.rs.randint(-2, 3)
            for u in np.arange(-L, L + 0.5, 0.5):
                for v in np.arange(-4, 4.5, 0.5):
                    x, y = c[i] + nx[i] * u + d[i] * v
                    e = abs(v) > 3.3 or abs(u) > L - 1
                    dot(x, y, (44, 30, 32) if e else ((134, 94, 64) if v < -1 else (104, 72, 52)), k if not e else 1)
            t += gap
        for o in (-w * 0.32, w * 0.32):
            for i in range(0, len(c)):
                x, y = c[i] + nx[i] * o
                dot(x, y - 1, (190, 194, 208))
                dot(x, y, (142, 142, 160))
                dot(x, y + 1, (96, 92, 112))
                dot(x, y + 2, (44, 38, 52))

    # ----- 장식 -----
    def shape(s, nm):
        q = sprite(nm)
        a = np.asarray(q)[..., 3] > 0
        return q, a

    def foot_of(s, nm):
        """막는 자리: 그림 밑동 모양 그대로 (열마다 맨 아래에서 위로 얇은 띠)"""
        q, a = s.shape(nm)
        h, w = a.shape
        fh = int(np.clip(h * 0.2, 8, 26))
        F = np.zeros_like(a)
        for c in np.nonzero(a.any(0))[0]:
            b = np.nonzero(a[:, c])[0].max()
            if b < h - 1 - max(18, h * 0.3):
                continue  # 공중에 뜬 가지 · 잎
            F[max(0, b - fh) : b + 1, c] = a[max(0, b - fh) : b + 1, c]
        F = ndimage.binary_erosion(F, iterations=2) | (F & ndimage.binary_erosion(F, structure=np.ones((1, 5)), iterations=1))
        F = ndimage.binary_opening(F, iterations=1)
        return F, w, h

    def fits(s, nm, x, y, gap=0, on=None, wild=False):
        F, w, h = s.foot_of(nm)
        ys, xs = np.nonzero(F)
        if not len(ys):
            ys, xs = np.array([h - 3]), np.array([w // 2])
        ys, xs = ys + int(y + 6 - h), xs + int(x - w // 2)
        if ys.min() < 0 or xs.min() < 0 or ys.max() >= H or xs.max() >= W:
            ok = (ys >= 0) & (ys < H) & (xs >= 0) & (xs < W)
            ys, xs = ys[ok], xs[ok]
            if len(ys) < 6:
                return False
        if (s.no[ys, xs].any() and not wild) or s.face[ys, xs].any() or ((s.al[ys, xs] < 200).any() and wild != 2) or s.stair[ys, xs].any():
            return False
        if on is not None and not on[ys, xs].all():
            return False
        r = max(w * 0.36, 12) + gap
        for ux, uy, ur in s.used:
            if (x - ux) ** 2 + ((y - uy) * 1.5) ** 2 < (r + ur) ** 2:
                return False
        for sx, sw, y0, y1, l in s.stl:  # 계단 앞뒤는 비움
            if abs(x - sx) < sw + w / 2 + 20 and y0 - 70 < y < y1 + max(90, h):
                return False
        return True

    def put(s, nm, x, y, hard=True, r=None):
        q, a = s.shape(nm)
        s.obj.append([int(x), int(y), nm])
        s.used.append((x, y, r if r is not None else max(q.width * 0.36, 12)))
        if hard:
            F, w, h = s.foot_of(nm)
            ys, xs = np.nonzero(F)
            ys, xs = ys + int(y + 6 - h), xs + int(x - w // 2)
            ok = (ys >= 0) & (ys < H) & (xs >= 0) & (xs < W)
            s.foot[len(s.obj) - 1] = (ys[ok], xs[ok])

    def grove(s, dens, names, n, gap=4, on=None, soft=(), tries=60, wild=False):
        """무리 지어 세우기. dens(0~1) 높은 곳부터 자주. names = [이름…] (여러 번 쓰면 자주)"""
        p = np.clip(dens, 0, 1) * (1 if wild else ~s.soft)
        c = p[4::8, 4::8]
        f = c.ravel().astype(np.float64)
        if f.sum() <= 0:
            return 0
        f /= f.sum()
        k = 0
        pick = s.rs.choice(len(f), size=n * tries, p=f)
        for i in pick:
            if k >= n:
                break
            y, x = i // c.shape[1] * 8 + s.rs.randint(8), i % c.shape[1] * 8 + s.rs.randint(8)
            nm = names[s.rs.randint(len(names))]
            if s.fits(nm, x, y, gap, on, wild):
                s.put(nm, x, y, nm not in soft)
                k += 1
        return k

    def bake(s, nm, x, y, clip=None, sh=True):
        """바닥에 그려 넣음 (밟고 지나감). x 가운데 · y 바닥"""
        q = np.asarray(sprite(nm)).astype(np.float32)
        h, w = q.shape[:2]
        X, Y = int(x - w // 2), int(y - h)
        x0, y0, x1, y1 = max(0, X), max(0, Y), min(W, X + w), min(H, Y + h)
        if x1 <= x0 or y1 <= y0:
            return
        c = q[y0 - Y : y1 - Y, x0 - X : x1 - X]
        m = c[..., 3] > 100
        if clip is not None:
            m &= clip[y0:y1, x0:x1]
        t = s.can[y0:y1, x0:x1]
        if sh:
            q2 = shift(m, 2, 2) & ~m
            t[q2] *= 0.74
        t[m] = c[..., :3][m]

    def sow(s, dens, names, n, on=None, gap=16):
        """작은 꽃 · 풀 · 돌을 바닥에 뿌림"""
        c = np.clip(dens, 0, 1)[2::4, 2::4]
        f = c.ravel().astype(np.float64)
        f /= f.sum()
        L, k = [], 0
        ban = s.no | s.stair | (s.al < 250)
        for i in s.rs.choice(len(f), size=n * 6, p=f):
            y, x = i // c.shape[1] * 4 + s.rs.randint(4), i % c.shape[1] * 4 + s.rs.randint(4)
            nm = names[s.rs.randint(len(names))]
            w = sprite(nm).width // 2 + 2
            if ban[max(0, y - 6) : y + 3, max(0, x - w) : x + w].any() or any((x - a) ** 2 + (y - b) ** 2 < gap * gap for a, b in L[-400:]):
                continue
            L.append((x, y))
            k += 1
            if k >= n:
                break
        for x, y in sorted(L, key=lambda p: p[1]):
            s.bake(names[s.rs.randint(len(names))], x, y)

    # ----- 마무리 -----
    def finish(s, start=(143, 832), dark=0.6, band=100, hgt=True):
        rs = s.rs
        k = s.k
        base = ~(s.no | (s.face & ~s.stair))
        base[:40] = False
        base[H - 16 :] = False
        base[:, :10] = False
        base[:, W - 14 :] = False
        base |= s.stair
        if hasattr(s, 'plank'):
            base |= s.plank
        cm = lambda a: a.reshape(H // C, C, W // C, C).mean((1, 3))
        bc = cm(base.astype(np.float32))
        gone = set()
        oc = np.zeros((H // C, W // C), np.float32)
        cell = {}
        for i, (ys, xs) in s.foot.items():
            m = np.zeros((H // C, W // C), np.float32)
            np.add.at(m, (ys // C, xs // C), 1 / C / C)
            cell[i] = m
            oc += m
        ok0 = bc > 0.62

        def cells(o):
            wc = ok0 & (o < 0.2)
            lab, _ = ndimage.label(wc)
            q = lab == lab[start[1] // C, start[0] // C]
            e = ndimage.binary_erosion(q, np.ones((2, 4), bool))
            l2, _ = ndimage.label(e)
            room = l2 == l2[start[1] // C, start[0] // C]
            return q, int(room.sum()), room

        keep, r0, room = cells(oc)
        assert keep[start[1] // C, start[0] // C] and keep.sum() > 2000, (k, "야영지가 막힘", keep.sum())
        # 넉넉히(가로 4칸 × 세로 2칸) 지나갈 자리를 끊는 장식은 뺌 (제 자리만큼 느는 것은 빼고 셈)
        while len(gone) < 14:
            lost = ok0 & ~ndimage.binary_dilation(room, np.ones((3, 5), bool))
            best = None
            for i, m in cell.items():
                if i in gone or not m.any():
                    continue
                own = ndimage.binary_dilation(m >= 0.2, np.ones((3, 7), bool))
                if (lost & ndimage.binary_dilation(own, iterations=2) & ~own).sum() < 6:
                    continue
                r = cells(oc - m)
                g = r[1] - r0 - own.sum()
                if g > 40 and (best is None or g > best[1]):
                    best = (i, g, r)
            if best is None:
                break
            i, g, (keep, r0, room) = best
            oc -= cell[i]
            gone.add(i)
            print(k, "좁은 목 장식 뺌", s.obj[i], "+%d" % g)
        keep = BD.close_pockets(k, keep, start)
        s.keep = keep
        obj = [o for i, o in enumerate(s.obj) if i not in gone]
        vd = np.minimum(np.minimum(XX, W - 1 - XX), np.minimum(YY, H - 1 - YY))
        s.can *= (dark + (1 - dark) * np.clip(vd / band, 0, 1))[..., None]
        import base64

        d = {}
        if hgt and (s.z > 0).any():
            Hm = np.clip(s.z, 0, 2).astype(np.uint8)
            for x, hw, y0, y1, l in s.stl:
                Hm[y0 - 30 : y1 + 12, max(0, int(x - hw - 12)) : int(x + hw + 12)] = 3
            hc = Hm[C // 2 :: C, C // 2 :: C].ravel()
            hc = np.concatenate([hc, np.zeros((-len(hc)) % 4, np.uint8)]).reshape(-1, 4)
            d["h"] = base64.b64encode((hc[:, 0] | (hc[:, 1] << 2) | (hc[:, 2] << 4) | (hc[:, 3] << 6)).astype(np.uint8).tobytes()).decode()
        d["m"] = base64.b64encode(np.packbits(keep.ravel(), bitorder="little").tobytes()).decode()
        d["o"] = [[int(x), int(y), "t" + nm] for x, y, nm in sorted(obj, key=lambda p: p[1])]
        if getattr(s, "falls", None):
            d["f"] = s.falls
        u = s.al < 250
        if getattr(s, "pool", None) is not None:  # 하늘섬: 구름바다는 화면 전체, 물은 16px 칸 (130×104)
            q = (s.pool & (s.al < 250)).reshape(H // 16, 16, W // 16, 16).any((1, 3)).ravel()
            d["w"] = base64.b64encode(np.packbits(q, bitorder="little").tobytes()).decode()
        if u.any():  # 밑이 비치는 64px 칸 (물 · 구름)
            uu = np.zeros((26 * 64, 33 * 64), bool)
            uu[:H, :W] = u
            q = uu.reshape(26, 64, 33, 64).any((1, 3)).ravel()
            d["u"] = base64.b64encode(np.packbits(q, bitorder="little").tobytes()).decode()
        print(k, "장식", len(obj), "걷는 칸", int(keep.sum()), "/", int((bc > 0.62).sum()), "넉넉한 칸", r0)
        return d

    def image(s):
        a = np.dstack([np.clip(s.can, 0, 255), np.clip(s.al, 0, 255)]).astype(np.uint8)
        im = Image.fromarray(a, "RGBA")
        return im if (s.al < 255).any() else im.convert("RGB")


# ---------- 절벽 면 띠 ----------
def masonry(q, rs, L=1500, F=60, ch=13, bw=(20, 42), dark=(34, 28, 58)):
    """돌판 무늬 q로 쌓은 벽돌 단 (신전의 단 · 섬 신전 벽)"""
    out = q[: F + 12, :L].astype(np.float32).copy()
    dk = np.array(dark, np.float32)
    y = 0
    while y < F + 12:
        h = ch + rs.randint(-1, 2)
        x = -rs.randint(0, 20)
        while x < L:
            w = rs.randint(*bw)
            a, b = max(0, x), min(L, x + w)
            if b > a:
                p = out[y : y + h, a:b]
                p *= 0.9 + rs.rand() * 0.2
                p[0] = p[0] * 1.16 + 6
                p[-1] = p[-1] * 0.4 + dk * 0.6
                p[:, -1] = p[:, -1] * 0.45 + dk * 0.55
                p[1:, 0] *= 1.08
            x += w
        y += h
    return out


def strip(parts, rs, L=1500, F=90, deep=None, ov=16, tone=(1, 1, 1), con=1.0, up=0):
    """유저 절벽 그림에서 곧은 면들을 이어 붙인 띠. parts = [(시트, x0, x1, [(x, y) 윗선…], 높이)]. deep = 아래로 이어 붙일 조각(기본은 같은 조각들의 속)
    → (F, L, 3)"""

    def cols(p, a, h):
        code, x0, x1, lip, f = p
        A_ = np.asarray(raw(code)).astype(np.float32)
        xs = np.arange(x0, x1)
        ly = np.round(np.interp(xs, [q[0] for q in lip], [q[1] for q in lip])).astype(int)
        o = np.zeros((h, len(xs), 3), np.float32)
        for i, (x, y) in enumerate(zip(xs, ly)):
            o[:, i] = A_[np.clip(np.arange(y + a, y + a + h), 0, A_.shape[0] - 1), x, :3]
        return o

    def chain(get, h):
        out = np.zeros((h, L + 400, 3), np.float32)
        x, last = 0, -1
        while x < L + ov:
            i = rs.randint(len(get))
            if i == last and len(get) > 1:
                continue
            last = i
            p = get[i]
            if p.shape[1] > 60 and rs.rand() < 0.5:  # 조각의 일부만 써서 되풀이가 덜 보이게
                w = rs.randint(50, p.shape[1] + 1)
                j = rs.randint(0, p.shape[1] - w + 1)
                p = p[:, j : j + w]
            w = p.shape[1]
            m = np.ones((h, w), bool)
            if x:
                c = seam(((p[:, :ov] - out[:, x : x + ov]) ** 2).sum(2))
                m[:, :ov] = np.arange(ov)[None] >= c[:, None]
            out[:, x : x + w][m] = p[m]
            x += w - ov
        # 끝과 처음을 이음
        a, b = out[:, L : L + ov], out[:, :ov]
        c = seam(((a - b) ** 2).sum(2))
        m = np.arange(ov)[None] < c[:, None]
        q = out[:, :L].copy()
        q[:, :ov][m] = a[m]
        return q

    h1 = min(F, min(p[4] for p in parts))
    top = chain([cols(p, -up, h1) for p in parts], h1)
    while top.shape[0] < F:
        dp = [p for p in (deep or parts) if p[4] >= 34]
        h2 = min(p[4] for p in dp) - 14
        low = chain([cols(p, 14, h2) for p in dp], h2)
        o2 = 12
        a, b = top[-o2:], low[:o2]
        c = seam(((a - b) ** 2).sum(2).T)
        m = np.arange(o2)[:, None] >= c[None]
        a[m] = b[m]
        top = np.concatenate([top[:-o2], a, low[o2:]])
    q = top[:F]
    mean = q.mean((0, 1))
    return np.clip((mean + (q - mean) * con) * np.array(tone, np.float32), 0, 255)


# ---------- 따로 자른 조각 (겹쳐 붙은 그림 · 큰 풍경의 한 부분) ----------
PIECE = {}  # 이름: (시트, 상자, 지울 것 함수)
_pc = {}


def sprite(nm):
    if nm in _pc:
        return _pc[nm]
    if nm.endswith("f") and nm not in PIECE:
        q = sprite(nm[:-1]).transpose(Image.FLIP_LEFT_RIGHT)
    elif nm in PIECE:
        code, box, fn = PIECE[nm]
        im = sprite(box) if code == "=" else raw(code).crop(box)
        q = np.asarray(im).copy()
        if fn:
            q = fn(q)
        a = q[..., 3] > 200
        lab, n = ndimage.label(ndimage.binary_dilation(a, iterations=1))
        if n > 1:
            sz = ndimage.sum(a, lab, range(1, n + 1))
            a &= np.isin(lab, 1 + np.nonzero(sz > max(sz) * 0.04)[0])
        q[..., 3] = np.where(a, 255, 0)
        q = Image.fromarray(q)
        q = q.crop(q.getbbox())
    else:
        q = spr(nm)
    _pc[nm] = q
    return q
