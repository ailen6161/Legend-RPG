#!/usr/bin/env python3
"""숨은 방 일곱 곳 (유저 2026.12.26 "이스터에그 몇개 만들어줘 — 서리 거미보면 동굴 디자인 있는데 거기 들어갈 수 있게 하고 보상을 준다던지 … 다른 곳에도").
  재료는 모두 이미 게임에 있는 유저 그림: 바닥 · 벽은 사냥터 시트(far_lib)나 만들어 둔 사냥터 바닥 그림에서 잘라 깔고, 세간은 게임에 쓰는 장식 그림 그대로.
  결과: img/sec_<방>.webp (800×640) · js/secret-data.js (걸을 곳 8px 칸 비트 · 앞뒤로 서는 장식 [x, y, 이름])
실행: python3 tools/build-secret.py [방 …]   (--pv 폴더: 게임 파일은 안 건드리고 미리보기)
  방 이름 = 들어가는 사냥터 키: nb 고블린 땅굴 · nc 잊힌 묘실 · ms 거미 여왕의 얼음굴 · op 가라앉은 보물 창고 · sn 하늘 비밀 정원 · fs 통나무 속 집 · wo 숨은 서재"""
import base64, json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import far_lib as L

W, H, C = 800, 640, 8
# far_lib은 2080×1664 사냥터용이라 크기만 방 크기로 바꿔 씀
L.W, L.H = W, H
L.YY, L.XX = np.mgrid[0:H, 0:W].astype(np.float32)
L.up2.__defaults__ = (W, H)
L.quilt.__defaults__ = (W, H) + L.quilt.__defaults__[2:]
import importlib.util

_s = importlib.util.spec_from_file_location("bff", L.A("tools", "build-far-fields.py"))
B = importlib.util.module_from_spec(_s)
sys.argv, _av = sys.argv[:1], sys.argv
_s.loader.exec_module(B)
sys.argv = _av
B.W, B.H, B.XX, B.YY = W, H, L.XX, L.YY
XX, YY = L.XX, L.YY
F = 92  # 뒤 벽 높이
CX, TOP, BOT = 400, 150, 548  # 방 가운데 · 바닥 위 끝(벽 윗선) · 아래 끝
CHEST = (400, 306)


def game(nm):
    """게임에 쓰는 그림"""
    for e in ("png", "webp"):
        p = L.A("img", nm + "." + e)
        if os.path.exists(p):
            return Image.open(p).convert("RGBA")
    raise ValueError("그림 없음 " + nm)


# js 이름 → 파일 이름 (앞쪽 사냥터 장식은 이름이 다름)
FD = lambda k: k if k.startswith(("df_", "sky_", "lv_", "dg_", "pc_")) else ("fd_o_" + k if os.path.exists(L.A("img", "fd_o_" + k + ".png")) else k)


def tex(img, box):
    return np.asarray(Image.open(L.A("img", img)).convert("RGB").crop(box)).astype(np.float32)


class Room(L.Field):
    def __init__(s, k, seed):
        super().__init__(k, seed)
        s.soft[:] = False
        s.items = []
        s.solid = np.zeros((H, W), bool)
        s.glow = []

    def shape(s, nm):  # far_lib shape는 시트 이름용
        q = game(FD(nm))
        return q, np.asarray(q)[..., 3] > 0

    def hollow(s, fl, F_=F, lane=46):
        """fl < 0 인 곳이 방 (위 끝 F_만큼은 벽 면이 덮음). 아래 가운데로 나가는 길"""
        g = np.minimum(fl, s.box((CX - lane, BOT - 60, CX + lane, H + 40)) + s.n(16, 2))
        s.z[g > 0] = 1
        s.tidy(6, 400)

    def wall(s, S, side, rim=1.0, roof=(10, 10, 16), ao=20, depth=26):
        """벽 + 지붕(방 바깥)은 짙은 어둠으로"""
        s.cliffs(S, {1: F}, ao=ao, rimc=rim, sidec=side)
        r = (s.z == 1) & ~s.face
        d = L.up2(ndimage.distance_transform_edt(r[::2, ::2]) * 2)
        k = np.clip(d / depth, 0, 1)
        k = np.where(k < 1, np.round(k * 5 + s.n(5, 0.35)) / 5, 1)
        k = np.clip(k, 0, 1)[..., None]
        s.can[r] = (s.can * (1 - k) + np.array(roof, np.float32) * k)[r]
        s.no |= r

    def bake2(s, nm, x, y, k=1.0, flip=False, sh=True):
        """바닥 · 벽에 그려 넣음"""
        im = game(FD(nm))
        if flip:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        q = np.asarray(im).astype(np.float32)
        h, w = q.shape[:2]
        X, Y = int(x - w // 2), int(y - h)
        x0, y0, x1, y1 = max(0, X), max(0, Y), min(W, X + w), min(H, Y + h)
        c = q[y0 - Y : y1 - Y, x0 - X : x1 - X]
        a = (c[..., 3:] / 255) * k
        t = s.can[y0:y1, x0:x1]
        if sh:
            m = c[..., 3] > 120
            t[L.shift(m, 2, 3) & ~m] *= 0.72
        t[:] = t * (1 - a) + c[..., :3] * a

    def stand(s, nm, x, y, block=True, glow=None):
        """앞뒤로 서는 장식 (사람이 뒤로 가면 가려짐)"""
        q, a = s.shape(nm)
        s.items.append([int(x), int(y), FD(nm)])
        # 발밑 그늘
        w = q.width * 0.42
        e = ((XX - x) / max(w, 8)) ** 2 + ((YY - y) / max(w * 0.34, 5)) ** 2
        s.can[(e < 1) & (s.z == 0)] *= 0.74
        if block:
            F_, w, h = L.Field.foot_of(s, nm)
            ys, xs = np.nonzero(F_)
            ys, xs = ys + int(y + 6 - h), xs + int(x - w // 2)
            ok = (ys >= 0) & (ys < H) & (xs >= 0) & (xs < W)
            s.solid[ys[ok], xs[ok]] = True
        if glow:
            s.glow.append((x, y - q.height * glow[4], *glow[:4]))

    def light(s, x, y, R, col, a):
        d = np.sqrt((XX - x) ** 2 + ((YY - y) * 1.35) ** 2) / R
        w = np.clip(1 - d, 0, 1) ** 1.5 * a
        w = np.round(w * 14) / 14
        ok = (s.z == 0) | s.face
        s.can += (w * ok)[..., None] * np.array(col, np.float32)

    def door(s, col=(255, 236, 196), a=0.36):
        """나가는 길로 바깥 빛이 들어옴"""
        d = (H - YY) / 170
        half = 40 + (H - YY) * 0.34
        w = np.clip(1 - d, 0, 1) ** 1.2 * np.clip((half - np.abs(XX - CX)) / 26, 0, 1) * a
        w = np.round(w * 16) / 16
        s.can += (w * (s.z == 0))[..., None] * np.array(col, np.float32)

    def finish(s):
        for g in s.glow:
            s.light(*g)
        s.door()
        base = ~(s.no | s.face | s.solid)
        base[:, :10] = base[:, W - 10 :] = False
        # 상자 자리
        cx, cy = CHEST
        base[cy - 18 : cy + 10, cx - 34 : cx + 34] = False
        cell = base.reshape(H // C, C, W // C, C).mean((1, 3)) > 0.6
        lab, _ = ndimage.label(cell)
        k = lab == lab[(H - 60) // C, CX // C]
        assert lab[(H - 60) // C, CX // C] and k.sum() > 700, (s.k, "좁음", int(k.sum()))
        # 상자 앞과 문 사이가 이어지는지
        assert k[(cy + 30) // C, cx // C], (s.k, "상자 앞이 막힘")
        print(s.k, "걷는 칸", int(k.sum()), "장식", len(s.items))
        return {"m": base64.b64encode(np.packbits(k.ravel(), bitorder="little").tobytes()).decode(), "o": sorted(s.items, key=lambda q: q[1])}


BLUE, WARM = (90, 160, 255), (255, 176, 84)


def nb():
    """고블린 땅굴: 오두막 밑 흙굴. 훔친 물건이 가득"""
    s = Room("nb", 811)
    s.hollow(s.blob((CX, 350, 280, 200)) + s.rough(10, 8, 3))
    s.can[:] = s.mat(B.DIRT, tone=(0.66, 0.54, 0.5), lo=0.1, con=1.2)
    m = (s.blob((CX, 412, 150, 80)) + s.rough(8, 6, 3)) < 0
    s.lay(m & (s.z == 0), s.mat(B.DIRT, tone=(0.8, 0.66, 0.58), lo=0.05), edge=(60, 40, 34), rim=(150, 118, 92))
    s.specks((s.z == 0), 500, 1.2, 0.7)
    s.wall(L.strip(B.W_MI, s.rs, L=1200, F=F + 14, tone=(1.0, 0.84, 0.74)), (30, 22, 20), roof=(14, 10, 10))
    for x in (250, 552):
        s.stand("df_o_tnc30", x, 262)
        s.light(x, 224, 150, WARM, 0.34)
    s.stand("oc_crates", 206, 330)
    s.stand("df_o_tmi42", 178, 424)
    s.stand("df_o_tmi39", 604, 336)
    s.stand("oc_totem_big", 330, 276)
    s.stand("oc_totem_big", 474, 276)
    s.stand("oc_fire", 246, 470)
    s.light(246, 456, 150, WARM, 0.32)
    for x, y, nm in ((520, 452, "gy_bones0"), (312, 512, "gy_bones2"), (488, 520, "gy_sk0"), (330, 356, "gy_bones1")):
        s.bake2(nm, x, y)
    s.stand("df_o_tmi28", 582, 484)
    return s


def nc():
    """잊힌 묘실: 이끼 낀 돌바닥, 가운데 왕의 관 자리에 상자"""
    s = Room("nc", 812)
    s.hollow(s.box((150, TOP, 650, BOT - 20)) + s.n(12, 1.2))
    t = [tex("fd_nc_bg.webp", b) for b in ((640, 940, 800, 1060), (400, 900, 560, 1050), (700, 380, 900, 480))]
    st = tex("fd_nc_bg.webp", (560, 940, 900, 1060))
    q = L.quilt([st], s.rs, ps=72, ov=20)
    lv = np.round((s.n(150) * 0.5 + s.n(44, 0.4)) * 3) / 3
    s.can[:] = np.clip(q * (1 + lv[..., None] * 0.06), 0, 255)
    br = tex("fd_nc_bg.webp", (240, 0, 900, 33))
    g = np.concatenate([np.roll(np.concatenate([br, br], 1)[:, :1200], 40 * i, 1) for i in range(4)], 0)[: F + 14]
    s.wall(g * np.array([1.12, 1.12, 1.16]), (12, 14, 24), roof=(8, 9, 14), rim=1.0)
    for x in (262, 540):
        s.stand("tch", x, 266, False)
        s.light(x, 226, 150, BLUE, 0.3)
    for x, y in ((214, 338), (588, 338), (214, 448), (588, 448)):
        s.stand("ssar", x, y)
    for x, y, nm in ((330, 470, "gy_bones1"), (470, 420, "gy_bones0"), (300, 392, "gy_sk1"), (520, 512, "gy_bones2")):
        s.bake2(nm, x, y)
    for x, y in ((338, 270), (464, 270)):
        s.stand("rst", x, y)
        s.light(x, y - 24, 60, BLUE, 0.2)
    s.stand("gy_brz0", 196, 520)
    s.stand("gy_brz0", 606, 520)
    for x in (196, 606):
        s.light(x, 480, 150, BLUE, 0.28)
    return s


def ms():
    """거미 여왕의 얼음굴: 얼음벽 · 거미줄 · 알"""
    s = Room("ms", 813)
    s.hollow(s.blob((CX, 350, 290, 200), (250, 330, 150, 130), (560, 340, 150, 140)) + s.rough(12, 9, 3))
    B.snow_floor(s, (0.72, 0.8, 0.95), 0.7, 1.2)
    ice = s.mat(B.ICE, lo=0.07, con=0.9, tone=(0.74, 0.86, 0.96))
    m = (s.blob((CX, 410, 170, 80), (510, 450, 90, 50)) + s.rough(9, 7, 3)) < 0
    s.lay(m & (s.z == 0), ice, edge=(60, 100, 160), rim=(200, 222, 250))
    rock = L.strip(B.W_NA, s.rs, L=1200, F=F + 14, deep=[B.W_NA[2], B.W_NA[3], B.W_NA[5]], tone=(0.84, 0.94, 1.12))
    s.wall(rock, (30, 44, 88), roof=(12, 18, 40))
    for x, y, f in ((300, 236, 0), (520, 232, 1), (176, 300, 0), (640, 306, 1)):
        s.bake2("lv_ms_web", x, y, 0.75, f, False)
    for x, y in ((330, 470), (560, 400)):
        s.bake2("lv_ms_web", x, y, 0.32, 0, False)
    for x, y, nm in ((188, 372, "df_o_tna7"), (612, 372, "df_o_tnc43"), (236, 470, "df_o_tna55"), (592, 488, "df_o_tna21"), (286, 282, "df_o_tnc11"), (524, 282, "df_o_tnc9")):
        s.stand(nm, x, y)
        s.light(x, y - 24, 110, BLUE, 0.17)
    for x, y in ((330, 290), (348, 302), (470, 290), (454, 304), (640, 430), (180, 430)):
        s.stand("lv_ms_egg", x, y, False)
    s.light(CX, 270, 190, BLUE, 0.16)
    return s


def op():
    """가라앉은 보물 창고"""
    s = Room("op", 814)
    s.hollow(s.blob((CX, 350, 280, 200), (300, 380, 200, 150), (520, 370, 190, 150)) + s.rough(11, 8, 3))
    s.can[:] = s.mat(B.CA_SAND, lo=0.1, con=1.1, tone=(0.56, 0.7, 0.88))
    m = (s.blob((CX, 420, 200, 90)) + s.rough(12, 8, 3)) < 0
    s.lay(m & (s.z == 0), s.mat(B.CA_SAND, lo=0.05, con=0.9, tone=(0.74, 0.8, 0.86)), edge=(48, 62, 96), rim=(170, 190, 206))
    s.specks(s.z == 0, 500, 1.2, 0.7)
    s.wall(L.strip(B.W_RO, s.rs, L=1200, F=F + 14, deep=[B.W_RO[1], B.W_RO[3]], tone=(0.6, 0.74, 1.0)), (20, 28, 54), roof=(8, 14, 34))
    s.stand("df_o_twr64", 212, 350)
    s.stand("df_o_twr82", 590, 344)
    s.stand("df_o_tca36", 548, 482)
    s.stand("df_o_tca37", 596, 500)
    s.stand("df_o_tca35", 640, 440)
    s.stand("df_o_tdanch", 296, 288)
    for x, y, nm in ((184, 440, "df_o_twr75"), (248, 504, "df_o_twr37"), (486, 280, "df_o_twr34"), (540, 262, "df_o_twr33"), (246, 266, "df_o_twr36"), (656, 384, "df_o_twr0")):
        s.stand(nm, x, y, nm not in ("df_o_twr33", "df_o_twr36"))
    s.stand("df_o_twr83", 340, 276, False)
    s.light(340, 250, 150, WARM, 0.3)
    s.stand("df_o_twr83", 500, 512, False)
    s.light(500, 488, 130, WARM, 0.26)
    s.light(CX, 300, 200, (90, 200, 220), 0.16)
    return s


def sn():
    """하늘 비밀 정원: 담으로 둘러싸인 대리석 뜰"""
    s = Room("sn", 815)
    s.hollow(s.box((140, TOP, 660, BOT - 14)) + s.n(12, 1.0))
    g = s.mat(B.S_GRASS, lo=0.08, con=0.95, tone=(0.96, 1.0, 0.98))
    mb = B.marble(s)
    s.can[:] = g
    pm = (np.minimum(s.box((300, TOP, 500, H)), s.box((190, 372, 610, 452))) + s.n(10, 1.2)) < 0
    s.lay(pm & (s.z == 0), mb, edge=(120, 122, 150), rim=(206, 226, 200))
    s.blades(((s.z == 0) & ~pm) * 0.8, B.S_BLADE, (700, 900, 700, 300))
    wal = L.masonry(L.quilt([L.src(*c) for c in B.S_MARB], s.rs, w=1240, h=F + 30, ps=40, ov=12) * np.array([0.86, 0.88, 0.96]), s.rs, L=1200, F=F + 12, ch=18, bw=(34, 60), dark=(120, 124, 156))
    s.wall(wal, (96, 104, 140), roof=(150, 178, 220), depth=60)
    for x in (204, 292, 508, 596):
        s.stand("sky_o_tsb84", x, 262)
    s.stand("sky_o_tsb82", 232, 356)
    s.stand("sky_o_tsb82f", 568, 356)
    s.stand("sky_o_ttreep", 214, 520)
    s.stand("sky_o_tsb110", 566, 516)
    for i, (x, y) in enumerate(((256, 290), (338, 268), (462, 268), (548, 290), (170, 330), (630, 330), (170, 480), (640, 470), (300, 530), (500, 536), (246, 470))):
        s.stand("sky_o_t" + ["sb41", "sb29", "sb34", "sb47", "sb39", "sb72", "sb64"][i % 7], x, y, False)
    return s


def fs():
    """통나무 속 집: 뿌리로 엮은 벽, 호박 고치 등불"""
    s = Room("fs", 816)
    s.hollow(s.blob((CX, 350, 276, 200)) + s.rough(9, 7, 3))
    s.can[:] = L.quilt([tex("df_fg_bg.webp", (1180, 420, 1480, 560)), tex("df_fg_bg.webp", (1130, 1250, 1380, 1380))], s.rs, ps=60, ov=18) * 0.96
    m = (s.blob((CX, 412, 170, 92)) + s.rough(8, 7, 3)) < 0
    s.lay(m & (s.z == 0), L.quilt([tex("df_fg_bg.webp", (1760, 480, 1900, 640))], s.rs, ps=60, ov=18), edge=(20, 34, 26), rim=(80, 120, 70))
    a = tex("df_fg_bg.webp", (0, 140, 2080, 290))
    # 벽 윗선(풀 끝)에서 곧게 내려 잘라 띠로
    lum = a.sum(2)
    ln = np.zeros((F + 14, 1200, 3), np.float32)
    ln[:] = a[24 : 24 + F + 14, 200:1400]
    s.wall(ln * np.array([1.1, 1.0, 0.94]), (24, 18, 18), roof=(9, 12, 11))
    for x, y in ((256, 268), (548, 268), (196, 440), (606, 440)):
        s.stand("df_o_rc12" if x < 400 else "df_o_rc14", x, y)
        s.light(x, y - 40, 170, (255, 150, 50), 0.32)
    s.stand("df_o_mu1", 206, 344)
    s.stand("df_o_mu8", 602, 344)
    s.stand("df_o_mu3", 250, 520)
    s.stand("df_o_mu15", 560, 520)
    return s


def wo():
    """숨은 서재: 나무 마루, 빙 둘러선 책장, 촛불 탁자"""
    s = Room("wo", 817)
    s.hollow(s.box((140, TOP, 660, BOT - 14)) + s.n(12, 0.8))
    fl = tex("dg_bg.webp", (84, 210, 540, 560))
    q = np.concatenate([fl, fl[:, ::-1]], 1)
    q = np.concatenate([q, q], 0)[:H, :W]
    if q.shape[1] < W:
        q = np.concatenate([q, q], 1)[:, :W]
    s.can[:] = q
    s.can[:] = L.quilt([tex("dg_bg.webp", (560, 2620, 1080, 2760))], s.rs, ps=96, ov=22)
    rug = s.box((286, 352, 514, 470))
    rt = tex("dg_bg.webp", (245, 2838, 955, 2952))
    r2 = np.concatenate([rt[:, :114], rt[:, 596:]], 1)
    y0, x0 = 354, CX - r2.shape[1] // 2
    s.can[y0 : y0 + r2.shape[0], x0 : x0 + r2.shape[1]] = r2 * 1.15
    wal = np.zeros((F + 14, 1200, 3), np.float32) + np.array([30, 24, 34], np.float32)
    s.wall(wal, (16, 12, 18), roof=(8, 8, 14))
    for i, x in enumerate((184, 262, 340, 460, 538, 616)):
        s.stand("df_o_" + ["li2", "li0", "li4", "li1", "li0", "li2"][i], x, 262)
    s.stand("df_o_li7", 204, 452)
    s.light(204, 420, 190, WARM, 0.3)
    s.stand("df_o_li6", 604, 380)
    s.stand("df_o_li14", 610, 492)
    s.stand("df_o_li19", 256, 340)
    s.stand("df_o_li17", 186, 528)
    s.stand("df_o_li26", 540, 296, False)
    s.light(540, 270, 150, WARM, 0.28)
    s.stand("df_o_li28", 330, 300, False)
    s.light(330, 280, 110, (130, 150, 255), 0.26)
    for x, y in ((470, 510), (330, 520)):
        s.bake2("df_o_li54", x, y)
    return s


ROOMS = dict(nb=nb, nc=nc, ms=ms, op=op, sn=sn, fs=fs, wo=wo)


def one(k):
    s = ROOMS[k]()
    d = s.finish()
    return k, d, Image.fromarray(np.clip(s.can, 0, 255).astype(np.uint8))


if __name__ == "__main__":
    from multiprocessing import Pool

    pv = sys.argv[sys.argv.index("--pv") + 1] if "--pv" in sys.argv else None
    ks = [k for k in sys.argv[1:] if k in ROOMS] or list(ROOMS)
    js = L.A("js", "secret-data.js")
    D = {}
    if not pv and os.path.exists(js):
        t = open(js).read()
        D = json.loads(t[t.index("{") : t.rindex("}") + 1])
    with Pool(3) as p:
        for k, d, im in p.imap(one, ks):
            if pv:
                q = im.convert("RGBA")
                for x, y, nm in d["o"]:
                    o = game(FD(nm))
                    q.alpha_composite(o, (max(0, x - o.width // 2), max(0, y + 6 - o.height)))
                q.save(os.path.join(pv, "sec_" + k + ".png"))
            else:
                im.save(L.A("img", "sec_" + k + ".webp"), quality=90, method=6)
            D[k] = d
    if not pv:
        for i, n in enumerate(("pc_chest_gold", "pc_chest_open")):  # 상자 (닫힘 · 열림)를 방 크기에 맞게
            q = game(n)
            q = q.resize((78, round(q.height * 78 / q.width)), Image.LANCZOS)
            a = np.asarray(q).copy()
            a[..., 3] = np.where(a[..., 3] > 110, 255, 0)
            Image.fromarray(a).save(L.A("img", "sec_ch%d.png" % i), optimize=True)
        D = {k: D[k] for k in ROOMS if k in D}
        open(js, "w").write('"use strict";\n/* 숨은 방의 걸을 곳 · 장식: tools/build-secret.py가 만듦 (손으로 고치지 말 것) */\n// prettier-ignore\nvar SEC_DATA = ' + json.dumps(D, separators=(",", ":")) + ";\n")
