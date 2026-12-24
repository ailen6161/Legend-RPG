"""파티 던전 '금지된 서고' 지도 (유저가 그린 별빛 도서관 타일·장식만 씀) → img/dg_bg.webp
방 4개가 아래에서 위로 이어짐. 방과 방 사이 = 책장 벽 + 가운데 철문(js/dungeon.js가 따로 그림).
0 열람실(나무 바닥 · 양탄자) · 1 별 지도의 방(대리석) · 2 수정의 방(가운데 별 무늬) · 3 봉인된 서고(어두운 나무 바닥 · 석상)
크기·자리는 js/dungeon.js의 DG_W · DG_H · dgRoom과 같아야 함.
python3 tools/build-dungeon.py"""
import importlib.util, os
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sp = importlib.util.spec_from_file_location("nd", os.path.join(ROOT, "tools", "build-new-dims.py"))
nd = importlib.util.module_from_spec(sp)
sp.loader.exec_module(nd)
bdf = nd.bdf
W, H, X0, X1, RH, PITCH, CX = 1200, 3260, 80, 1120, 610, 800, 600
nd.ZW, nd.ZH = W, H
for c in ("li", "sr"):
    if c not in bdf.SRC:
        bdf.load_sheet(c)
OBJ = bdf.OBJ


# js/dungeon.js DG_DECO의 촛대·탁자 자리 (방, x, 방 위쪽에서 y, 불빛 반지름)
LIGHT = [(0, 175, 130, 180), (0, 1025, 130, 180), (0, 374, 34, 130), (0, 826, 34, 130), (1, 374, 34, 130), (1, 826, 34, 130)]
LIGHT += [(2, 374, 34, 130), (2, 826, 34, 130), (2, 130, 80, 150), (2, 1070, 80, 150), (2, 130, 590, 150), (2, 1070, 590, 150)]
LIGHT += [(3, 126, 330, 150), (3, 1074, 330, 150), (3, 126, 590, 150), (3, 1074, 590, 150)]


def room(i):
    y0 = H - 60 - RH - i * PITCH
    return y0, y0 + RH


def main():
    rs = np.random.RandomState(20261224)
    wood = nd.pave([("li", 0, 3)], [], S=130, flat=0.8, mul=0.95)({}, rs)
    marb = nd.pave([("li", 0, 0)], [("li", 0, 2)], S=130, p=0.05, flat=0.62, mul=0.98)({}, rs)
    can = np.zeros((H, W, 3)) + [11, 14, 30]
    # 바닥
    for i in range(4):
        y0, y1 = room(i)
        src = marb if i in (1, 2) else wood
        can[y0:y1, X0:X1] = src[y0:y1, X0:X1] * (0.78 if i == 3 else 1)
        if i < 3:  # 문 지나는 길
            can[y0 - PITCH + RH : y0, CX - 62 : CX + 62] = wood[y0 - PITCH + RH : y0, CX - 62 : CX + 62] * 0.7
    Z = {}
    mid = [sum(room(i)) // 2 for i in range(4)]
    y = [room(i) for i in range(4)]
    can = nd.rug([(CX - 60, y[0][0] - 190, CX + 60, y[0][1] - 30), (240, mid[0] - 60, 960, mid[0] + 60)])(Z, rs, can)
    can = nd.rug([(CX - 60, y[1][0] - 190, CX + 60, y[1][0] + 60), (CX - 60, y[2][0] - 190, CX + 60, y[2][0] + 60)])(Z, rs, can)
    can = nd.rug([(CX - 60, y[3][0], CX + 60, y[3][1])])(Z, rs, can)
    can = nd.medal("li", 0, 5, [(CX, mid[1])], 250, 0.85)(Z, rs, can)
    can = nd.medal("li", 0, 5, [(CX, mid[2])], 300, 0.92)(Z, rs, can)
    can = nd.medal("li", 0, 5, [(CX, mid[3] - 20)], 280, 0.9)(Z, rs, can)
    # 바닥 가장자리 그늘 (벽 아래 · 옆 · 아래 난간)
    for i in range(4):
        y0, y1 = y[i]
        for k in range(46):
            can[y0 + k, X0:X1] *= 0.52 + 0.48 * k / 46
        for k in range(26):
            f = 0.6 + 0.4 * k / 26
            can[y0:y1, X0 + k] *= f
            can[y0:y1, X1 - 1 - k] *= f
        # 아래 난간: 밝은 돌 턱 6 + 어두운 벽 16
        gap = (CX - 62, CX + 62) if i else (0, 0)
        lip = marb[y1 : y1 + 6, X0:X1] * 0.75
        for a, b in ((X0, gap[0] or X1), (gap[1] or X1, X1)):
            can[y1 : y1 + 6, a:b] = lip[:, a - X0 : b - X0]
            can[y1 + 6 : y1 + 24, a:b] = np.array([30, 26, 38])
            can[y1 + 24 : y1 + 30, a:b] = np.array([18, 18, 30])
    im = Image.fromarray(np.clip(can, 0, 255).astype(np.uint8))
    glows = []

    def put(nm, x, yb, f=1.0):
        o = OBJ[nm][0]
        if f != 1:
            a = np.asarray(o).copy()
            a[..., :3] = (a[..., :3] * f).astype(np.uint8)
            o = Image.fromarray(a)
        # 발밑 그늘
        sh = Image.new("L", im.size, 0)
        w, h = o.width, max(10, o.width // 6)
        yy, xx = np.mgrid[0:h, 0:w]
        e = ((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2 <= 1
        sh.paste(Image.fromarray((e * 90).astype(np.uint8)), (x - w // 2, yb - h // 2 - 2))
        im.paste((6, 6, 14), (0, 0), sh)
        im.paste(o, (x - o.width // 2, yb - o.height), o)

    pick = nd.rnd_row(nd.N("li", 0, 1, 2, 4), 7)
    for i in range(4):
        y0, y1 = y[i]
        # 뒤쪽 벽 = 책장 줄 (가운데는 철문 자리)
        L = [X0 + 52 + k * 106 for k in range(10)]
        for x in L:
            if i < 3 and abs(x - CX) < 175:
                continue
            if i == 3 and abs(x - CX) < 60:
                continue
            put(pick(), x, y0 + 12, 0.8 if i < 3 else 0.62)
        if i < 3:
            put("li11", 430, y0 + 14, 0.8), put("li11", 758, y0 + 14, 0.8)
    # 3 봉인된 서고: 계단만 바닥 그림에. 기둥 · 탁자 · 촛대 · 석상 같은 키 큰 장식은 js/dungeon.js DG_DECO가 앞뒤를 맞춰 그림
    put("li15", CX, y[3][0] + 14, 0.8)
    for i, x, yb, r in LIGHT:
        glows.append((x, y[i][0] + yb - 40, r))
    # 흩어진 종이 (안 막힘)
    sm = nd.N("li", 23, 29, 33, 39, 48, 35)
    for i in range(4):
        y0, y1 = y[i]
        n = 0
        while n < (10 if i in (0, 3) else 4):
            x, yy = rs.randint(X0 + 60, X1 - 60), rs.randint(y0 + 90, y1 - 20)
            if abs(x - CX) < 230 and abs(yy - mid[i]) < 170:
                continue
            o = OBJ[sm[rs.randint(len(sm))]][0]
            im.paste(o, (x - o.width // 2, yy - o.height), o)
            n += 1
    # 불빛
    a = np.asarray(im).astype(float)
    yy, xx = np.mgrid[0:H, 0:W]
    add = np.zeros((H, W, 3))
    for gx, gy, r in glows:
        c = np.array([130, 140, 255]) if r < 0 else np.array([255, 185, 90])
        r = abs(r)
        s = (slice(max(0, int(gy - r)), min(H, int(gy + r))), slice(max(0, int(gx - r)), min(W, int(gx + r))))
        d = np.hypot(xx[s] - gx, (yy[s] - gy) * 1.3) / r
        add[s] += (np.clip(1 - d, 0, 1) ** 2 * 0.3)[..., None] * c
    inroom = np.zeros((H, W))
    for y0, y1 in y:
        inroom[max(0, y0 - 190) : y1 + 6, X0 - 14 : X1 + 14] = 1
    inroom = ndimage.gaussian_filter(inroom, 5)[..., None]
    a = a * (0.93 + 0) + add * inroom
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(ROOT, "img", "dg_bg.webp"), quality=86, method=6)
    print("dg_bg", (W, H), os.path.getsize(os.path.join(ROOT, "img", "dg_bg.webp")) // 1024, "KB")


if __name__ == "__main__":
    main()
