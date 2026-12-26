"""광장 돌다리 네 개 (유저 2026.12.26 "광장에서 사냥터로 가는 다리 개선 좀"). build-hub.py가 부름.
  난간 · 기둥 = 유저 하늘섬 시트(sky-tiles-b-src)의 돌난간 · 공 달린 기둥을 광장 돌 색으로, 바닥 = 광장 십자 돌길과 같은 돌판.
  동 · 서 다리: 가운데가 살짝 솟은 아치(옆면에 물길) + 앞뒤 난간은 따로 세움(ho_brr) → 캐릭터가 앞 난간 뒤로 지나감.
  남 · 북 다리: 옆 난간 윗면은 바닥 그림에, 기둥(ho_brp)은 따로.
  걸을 곳(ZONES h의 walk)은 예전 그대로. 발끝은 P.y + 12에 그려지므로 앞 난간은 걸을 곳 끝보다 26 아래."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets-src", "sky-tiles-b-src.webp")
RAMP = np.array([[40, 32, 28], [84, 72, 60], [126, 112, 92], [156, 140, 114], [180, 163, 133], [203, 187, 155], [222, 208, 177]], np.float32)
Q = 0.56  # 유저 시트 → 게임 크기 (난간이 높으면 다리 앞쪽에 선 캐릭터가 모자만 보임)
HUMP = 3  # 아치 가운데가 솟은 높이
WX0, WX1 = 324, 436  # 서쪽 다리 (동쪽은 뒤집어서 1800 - x)
TOP, BOT, FACE = 1112, 1234, 25  # 바닥 위 · 아래 끝, 옆면 높이
NS = ((580, 700), (1622, 1742))  # 북 · 남 다리 위아래 끝
LX, RX, CAP = 838, 952, 10  # 옆 난간 왼쪽 자리 · 너비


def stone(im):
    """밝기만 남겨 광장 돌 색으로 (흰 대리석의 보라 · 노랑 얼룩 없앰)"""
    a = np.asarray(im).astype(np.float32)
    v = np.clip((a[..., :3].mean(2) - 60) / 180, 0, 1) * (len(RAMP) - 1)
    i = np.minimum(v.astype(int), len(RAMP) - 2)
    f = np.round((v - i) * 2) / 2
    c = RAMP[i] * (1 - f[..., None]) + RAMP[i + 1] * f[..., None]
    return np.dstack([c, np.where(a[..., 3] > 130, 255, 0)]).astype(np.uint8)


def cut(b, q=Q, no=None):
    im = Image.open(SRC).convert("RGBA")
    if no:
        im.paste((0, 0, 0, 0), no)  # 옆 그림 조각 지우기
    im = im.crop(b)
    return stone(im.resize((round(im.width * q), round(im.height * q)), Image.LANCZOS))


def biggest(a):
    """옆 그림 조각을 빼고 가장 큰 덩어리만"""
    l, n = ndimage.label(a[..., 3] > 0)
    m = l == 1 + int(np.argmax(ndimage.sum(l > 0, l, range(1, n + 1))))
    a = np.where(m[..., None], a, 0)
    y, x = np.nonzero(m)
    return np.pad(a[y.min() : y.max() + 1, x.min() : x.max() + 1], ((0, 0), (1, 1), (0, 0)))


def outline(a, col=(46, 37, 32)):
    """바깥 테두리 한 줄"""
    m = a[..., 3] > 0
    p = np.pad(m, 1)
    e = m & ~(p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:])
    a = a.copy()
    a[e, :3] = col
    return a


def hump(x, w):
    return int(round(HUMP * (1 - ((x + 0.5 - w / 2) / (w / 2)) ** 2)))


def rail(w):
    """긴 난간: 윗돌(이음매 있는 것) + 작은 기둥을 되풀이, 가운데가 솟음"""
    top, unit, bot = cut((904, 595, 976, 610)), cut((917, 609, 933, 628)), cut((904, 627, 976, 636))
    h = top.shape[0] + unit.shape[0] + bot.shape[0]
    o = np.zeros((h + HUMP, w, 4), np.uint8)
    for x in range(w):
        t, u = x % (2 * top.shape[1]), x % unit.shape[1]
        t = t if t < top.shape[1] else 2 * top.shape[1] - 1 - t
        c = np.concatenate([top[:, t], unit[:, u], bot[:, t]])
        c[: top.shape[0], 3] = c[-bot.shape[0] :, 3] = 255
        y = HUMP - hump(x, w)
        o[y : y + h, x] = c
    return outline(o)


def sprites(save):
    """따로 세우는 것 → img/ho_brr.png(난간) · ho_brp.png(기둥). 자리 목록도 돌려줌 [x, y, 이름, 내려 그리는 칸]"""
    save("brr", rail(WX1 - WX0))
    save("brp", outline(biggest(cut((602, 501, 628, 567), 0.54, (596, 490, 606, 529)))))
    o = []
    for f in (lambda x: x, lambda x: 1800 - x):
        o += [[f((WX0 + WX1) // 2), y - 14, "brr", 14] for y in (TOP + 5, BOT)]
        o += [[f(x), y - 13, "brp", 14] for x in (WX0, WX1) for y in (TOP + 5, BOT)]
    for a, b in NS:
        o += [[x, y - 12, "brp", 12] for x in (LX + CAP // 2, RX + CAP // 2) for y in (a + 6, (a + b) // 2 + 3, b)]
    return o


def boxes(pad=0):
    """다리와 난간이 차지하는 네모 (여기엔 꽃 · 갈대를 안 심음)"""
    L = [(WX0 - 8, TOP - 32, WX1 + 8, BOT + FACE), (1800 - WX1 - 8, TOP - 32, 1800 - WX0 + 8, BOT + FACE)]
    L += [(LX - 2, a - 34, RX + CAP + 2, b + 2) for a, b in NS]
    return [(x0 - pad, y0 - pad, x1 + pad, y1 + pad) for x0, y0, x1, y1 in L]


def paint(can, B, land, tex, grain, joint):
    """바닥 그림에 다리를 그림. B = build-hub 모듈의 함수 묶음(slabs · tone · shade). → 다리 자리 · 아치 물길"""
    H, W = land.shape
    YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
    br, hole = np.zeros((H, W), bool), np.zeros((H, W), bool)
    lay = np.zeros((H, W, 3), np.float32)
    warm = [(228, 196, 146), (218, 184, 134), (234, 204, 158), (210, 174, 124)]
    rim = [(196, 184, 156), (184, 172, 146), (206, 194, 166)]

    def deck(m, x0, y0, x1, y1, v):
        i, d = B["slabs"](x0, y0, x1, y1, 32, 22.6 if not v else 19, v)
        B["shade"](lay, m, d, B["tone"](i, warm, 0.035), tex + grain * 0.8, joint, rough=0.28)

    # --- 동 · 서
    for e in (0, 1):
        x0, x1 = (WX0, WX1) if not e else (1800 - WX1, 1800 - WX0)
        w = x1 - x0
        m = (XX >= x0) & (XX < x1) & (YY >= TOP - 1) & (YY < BOT)
        deck(m, x0, TOP - 1, x1, BOT, 0)
        # 양 끝 턱돌
        for a in (x0, x1 - 11):
            q = m & (XX >= a) & (XX < a + 11)
            i, d = B["slabs"](a, TOP - 1, a + 11, BOT, 22, 11, 1)
            B["shade"](lay, q, d, B["tone"](i, rim, 0.03), tex + grain * 0.6, joint, rough=0.25)
        # 옆면: 돌벽 + 아치
        dep = YY - BOT
        f = (XX >= x0) & (XX < x1) & (dep >= 0) & (dep < FACE)
        row = np.floor(dep / 9)
        u = XX - x0 + row * 10
        c = np.floor(u / 20)
        d = np.minimum(np.minimum(u - c * 20, (c + 1) * 20 - u), np.minimum(dep - row * 9, (row + 1) * 9 - dep) + 0.4)
        idd = ((c.astype(int) * 37 + row.astype(int) * 101) % 997 + 1) * f
        B["shade"](lay, f, d, B["tone"](np.abs(idd), [(142, 131, 113), (128, 118, 102), (152, 140, 120)], 0.05) * (1 - np.clip(dep, 0, 30) * 0.011)[..., None], tex, np.full((H, W, 3), (62, 54, 46), np.float32), 0.2)
        cx, ry, rx = (x0 + x1) / 2, FACE - 6, 33
        r = np.hypot((XX + 0.5 - cx) / rx, (BOT + FACE - YY) / ry)
        ring = f & (r < 1.24)
        an = np.degrees(np.arctan2((BOT + FACE - YY) / ry, (XX + 0.5 - cx) / rx))
        k = np.floor(an / 20)
        lay[ring] = (np.array([176, 163, 138], np.float32) * (1 + ((k.astype(int) * 7) % 3 - 1) * 0.05)[..., None])[ring]
        lay[ring & (np.minimum(an - k * 20, (k + 1) * 20 - an) * r * 0.45 < 0.6)] = (84, 73, 60)
        lay[f & (abs(r - 1.24) < 0.03)] = (74, 64, 53)
        o = f & (r < 1)
        a = m | (f & ~land)
        a &= ~o
        o &= ~land
        # 가운데를 솟게: 세로줄마다 위로
        for x in range(x0, x1):
            s = hump(x - x0, w)
            y0, y1 = TOP - 2, BOT + FACE
            for M in (a, o):
                col = M[y0:y1, x].copy()
                M[y0 - s : y1 - s, x] = col
                if s:
                    M[y1 - s : y1, x] = col[-1]  # 물에 잠긴 밑동은 그대로 이어짐
            col = lay[y0:y1, x].copy()
            lay[y0 - s : y1 - s, x] = col
            if s:
                lay[y1 - s : y1, x] = col[-1]
        br |= a
        hole |= o
        # 바닥 앞 끝(난간 밑)과 뒤 끝의 그늘
        for x in range(x0, x1):
            s = hump(x - x0, w)
            lay[BOT - s - 2 : BOT - s, x] *= 0.62
            lay[TOP - s - 1 : TOP - s, x] *= 0.62
            lay[TOP + 5 - s : TOP + 8 - s, x] *= 0.8
    # --- 남 · 북
    for a, b in NS:
        m = (XX >= LX + CAP - 2) & (XX < RX + 2) & (YY >= a) & (YY < b)
        deck(m, LX + CAP - 2, a, RX + 2, b, 1)
        for y in (a, b - 11):
            q = m & (YY >= y) & (YY < y + 11)
            i, d = B["slabs"](LX + CAP - 2, y, RX + 2, y + 11, 22, 11, 0)
            B["shade"](lay, q, d, B["tone"](i, rim, 0.03), tex + grain * 0.6, joint, rough=0.25)
        # 가운데가 높아 보이게: 끝으로 갈수록 한 단씩 어둡게
        t = np.abs(YY - (a + b) / 2) / ((b - a) / 2)
        lay[m] *= (1.03 - np.floor(np.clip(t, 0, 0.999) * 4) * 0.03)[m][:, None]
        br |= m
        for x0 in (LX, RX):
            up = 17
            # 윗면: 해 드는 왼쪽 모서리 밝게 · 오른쪽 어둡게 · 돌 이음매
            tone1 = np.array([0, 1.12, 1.04, 1, 1, 0.98, 0.96, 0.9, 0.78, 0])
            for y in range(a + 6 - up, b - up):
                q = (y - a + (7 if x0 == RX else 0)) % 17
                c = np.array([196, 180, 149]) * (0.95 + 0.05 * (((y - a) // 17 * 5) % 3)) * (1 + 0.14 * tex[y, x0 : x0 + CAP])[:, None]
                lay[y, x0 : x0 + CAP] = c * tone1[:, None] * (0.6 if q == 0 else 1.07 if q == 1 else 1)
                lay[y, [x0, x0 + CAP - 1]] = (62, 52, 44)
                br[y, x0 : x0 + CAP] = True
            # 난간 남쪽 끝면
            lay[b - up : b, x0 : x0 + CAP] = (120, 108, 90)
            br[b - up : b, x0 : x0 + CAP] = True
            # 난간이 바닥에 지는 그늘 (안쪽 3칸)
            s = slice(LX + CAP, LX + CAP + 3) if x0 == LX else slice(RX - 3, RX)
            lay[a:b, s] *= 0.84
    can[br] = lay[br]
    return br, hole
