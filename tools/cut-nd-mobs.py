"""새 차원 몬스터 시트(유저 그림 2026.12.24)를 잘라 img/lv_<키>_<이름>.png 로 저장.
거꾸로 된 숲: fs 포자 슬라임 · fv 덩굴 암살자 · fm 꿈나방 · fg 뿌리 거인 / 별빛 도서관: wg 별빛 유령 · wo 천구의 골렘 · wl 타락한 사서 (wb 움직이는 마도서는 그림이 오면 추가)
시트 = 6줄 × 6칸 격자(1줄 걷기 · 2~4줄 공격 · 5줄 맞음 2 + 쓰러짐 4 · 6줄 이펙트), 오른쪽을 봄, 진짜 투명 바탕.
 - 칸 = 시트를 6 × 6으로 나눈 중심(CX0 + step × 칸) 근처의 덩어리들. 덩어리마다 가장 가까운 칸에 붙임(옆 칸 그림이 섞이지 않게).
 - 몸 그림은 **몸 가운데가 그림 가운데**가 되게 좌우를 채움(이펙트가 붙은 칸에서 몸이 옆으로 튀지 않게). 몸 가운데 = 몸 덩어리 왼쪽 끝 + (첫 칸 몸 폭 ÷ 2), 칸마다 고칠 값은 표의 dx(원본 픽셀).
 - 배율 = 첫 걷기 그림 높이 → H, 줄마다 몸이 작게 그려진 만큼(RS) 키움(모든 칸에서 몸 크기가 같게). 이펙트는 배율에 더 곱함.
python3 tools/cut-nd-mobs.py [키…]   (ND_PREV=파일.png 이면 미리보기: 빨간 줄 = 몸 가운데)"""
from PIL import Image, ImageDraw
import numpy as np
from scipy import ndimage
import os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WALK = {"m%d" % i: (1, i + 1) for i in range(6)}
DEAD = {"hurt": (5, 1), "hurt2": (5, 2), "d0": (5, 3), "d1": (5, 4), "d2": (5, 5), "d3": (5, 6)}
# 키: (시트, 첫 그림 높이, 몸 {이름: (줄, 칸[, dx])}, 이펙트 {이름: (줄, 칸, 배율)})
# prettier-ignore
M = {
    "fs": ("fr-m-spore", 60, dict(WALK, **DEAD, i0=(3, 1), i1=(4, 1), crouch=(2, 1), jump=(2, 3), fall=(2, 4), slam=(2, 5), land=(2, 6),
           puff=(3, 2), shout=(3, 3), spit=(3, 4), hold=(4, 3), throw=(4, 5)),
           {"proj": (6, 1, 0.8), "cloud": (6, 2, 1.1), "puddle": (6, 3, 1.15), "bubble": (6, 4, 0.8), "burst": (6, 5, 1.1), "dust": (6, 6, 1.1)}),
    "fv": ("fr-m-vine", 78, dict(WALK, **DEAD, i0=(4, 6), wind=(2, 1), slash=(2, 2), slash2=(2, 4), slash3=(2, 6), sink=(3, 1), vine=(3, 2), vine2=(3, 3), rise=(3, 4), rise2=(3, 5),
           aim=(4, 1), throw=(4, 2), throw2=(4, 4)),
           {"arc": (6, 1, 1.0), "proj": (6, 2, 0.75), "spike": (6, 3, 1.1), "trap": (6, 4, 1.1), "leaf": (6, 5, 1.0), "hit": (6, 6, 0.9)}),
    "fm": ("fr-m-moth", 72, dict(WALK, **DEAD, bite0=(2, 1), dash0=(2, 2), dash=(2, 4), bite=(2, 5), dust0=(3, 2), dust=(3, 4), dust2=(3, 5), wind0=(4, 2), wind=(4, 4), wind2=(4, 5)),
           {"proj": (6, 1, 0.9), "blade": (6, 2, 0.9), "whirl": (6, 3, 1.15), "ring": (6, 4, 1.25), "cloud": (6, 5, 1.1), "hit": (6, 6, 1.0)}),
    "fg": ("fr-m-rootgiant", 88, dict(WALK, **DEAD, raise0=(2, 1), wind=(2, 2), slam=(2, 4), slam2=(2, 5), root0=(3, 2), root=(3, 4), root2=(3, 5), hold=(4, 2), lift=(4, 3), throw=(4, 4), throw2=(4, 5)),
           {"ring": (6, 1, 1.2), "spike": (6, 2, 1.2), "rock": (6, 3, 0.85), "break": (6, 4, 1.0), "dust": (6, 5, 1.0), "leaf": (6, 6, 1.0)}),
    "wg": ("lb-m-ghost", 78, dict(WALK, **DEAD, swing0=(2, 1), swing=(2, 3), swing2=(2, 4), raise0=(3, 2), star=(3, 3), star2=(3, 4), fade=(4, 2), fade2=(4, 3), back=(4, 5)),
           {"stars": (6, 1, 1.0), "burst": (6, 2, 1.0), "ring": (6, 3, 1.15), "proj": (6, 4, 0.9), "puff": (6, 5, 1.0), "hit": (6, 6, 1.0)}),
    "wo": ("lb-m-golem", 88, dict(WALK, **DEAD, wind=(2, 2), punch0=(2, 3), punch=(2, 4), spin0=(3, 1), spin=(3, 4), spin2=(3, 5), hold=(4, 2), hold2=(4, 3), throw=(4, 4), throw2=(4, 5), i0=(4, 1)),
           {"blade": (6, 1, 1.2), "proj": (6, 2, 0.9), "boom": (6, 3, 1.1), "spike": (6, 4, 1.2), "gears": (6, 5, 1.1), "hit": (6, 6, 1.0)}),
    "wl": ("lb-m-librarian", 88, dict(WALK, **DEAD, stab0=(2, 2), stab=(2, 3), ink=(2, 6), write0=(3, 1), write=(3, 2), write2=(3, 4), book0=(4, 1), book=(4, 2), book2=(4, 3), slam0=(4, 4), slam=(4, 5), i0=(2, 1)),
           {"proj": (6, 1, 0.8), "stroke": (6, 2, 1.0), "burst": (6, 3, 1.1), "tome": (6, 4, 0.95), "ink": (6, 5, 1.1), "hit": (6, 6, 1.0)}),
}
# 칸마다 몸 가운데 고침 (원본 픽셀, + = 오른쪽)
# prettier-ignore
DX = {
    ("fv", "wind"): 22, ("fv", "slash"): 8, ("fv", "slash2"): 12, ("fv", "slash3"): 14, ("fv", "vine"): 34, ("fv", "vine2"): 30, ("fv", "rise"): 30, ("fv", "rise2"): 38,
    ("fs", "slam"): 44, ("fs", "land"): 34, ("fg", "slam"): 24, ("fg", "root0"): 14, ("fg", "root"): 28, ("fg", "root2"): 30,
    ("wg", "fade"): 6, ("wg", "fade2"): 6, ("wg", "swing2"): 26, ("wo", "spin"): 20, ("wo", "spin2"): 20, ("wo", "throw2"): 26,
    ("fm", "dash0"): 18, ("fm", "dash"): 18,
}
# 줄마다 몸이 작게 그려진 비율 (1줄 걷기 = 1, 머리 크기·서 있는 키로 잼) → 그만큼 키워서 모든 칸의 몸 크기를 같게. (키, 이름)은 칸 하나만 다른 것
# prettier-ignore
RS = {
    "fs": {2: 0.91, 3: 0.9, 4: 0.9, 5: 0.94}, "fv": {2: 0.89, 3: 0.94, 4: 0.82, 5: 0.87}, "fm": {2: 0.84, 3: 0.8, 4: 0.8, 5: 0.84},
    "fg": {2: 0.93, 3: 0.92, 4: 0.91, 5: 0.87}, "wg": {2: 0.94, 3: 0.92, 4: 0.89, 5: 0.91}, "wo": {2: 0.94, 3: 0.86, 4: 0.88, 5: 0.86},
    "wl": {2: 0.87, 3: 0.87, 4: 0.94, 5: 0.92}, ("fv", "throw"): 0.76, ("fv", "throw2"): 0.76,
}
TH = 90
TH_FX = 60


def cells(im):
    """(줄, 칸) → 그 칸에 속한 픽셀 표(전체 크기 라벨 배열 lab, 칸별 라벨 목록)"""
    A = np.asarray(im)[..., 3]
    H, W = A.shape
    m = A > TH_FX
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=1))
    sl = ndimage.find_objects(lab)
    sz = ndimage.sum(m, lab, range(1, n + 1))
    # 큰 덩어리로 줄·칸 중심 찾기
    big = [(i, (sl[i][0].start + sl[i][0].stop) / 2, (sl[i][1].start + sl[i][1].stop) / 2) for i in range(n) if sz[i] > (W / 6) * (H / 6) * 0.06]
    ys, xs = np.array([b[1] for b in big]), np.array([b[2] for b in big])
    cy = km(ys, 6, H)
    cx = km(xs, 6, W)
    out = {}
    for i in range(n):
        if sz[i] < 6:
            continue
        y, x = (sl[i][0].start + sl[i][0].stop) / 2, (sl[i][1].start + sl[i][1].stop) / 2
        r, c = int(np.abs(cy - y).argmin()) + 1, int(np.abs(cx - x).argmin()) + 1
        out.setdefault((r, c), []).append(i + 1)
    return lab, out, sz, cx, cy


def km(v, k, L):
    c = np.array([L / k * (i + 0.5) for i in range(k)])
    for _ in range(30):
        w = np.abs(v[:, None] - c[None]).argmin(1)
        c = np.array([v[w == i].mean() if (w == i).any() else c[i] for i in range(k)])
    return c


def grab(q, lab, ids, th):
    m = np.isin(lab, ids) & (q[..., 3] > th)
    ys, xs = np.where(m)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    o = q[y0:y1, x0:x1].copy()
    o[..., 3] = np.where(m[y0:y1, x0:x1], 255, 0)
    return Image.fromarray(o), x0, y0


def shrink(im, s):
    w, h = max(2, round(im.width * s)), max(2, round(im.height * s))
    a = np.asarray(im).astype(float)
    al = a[..., 3:] / 255
    pm = Image.fromarray(np.uint8(np.clip(np.concatenate([a[..., :3] * al, a[..., 3:]], 2), 0, 255)))
    o = np.asarray(pm.resize((w, h), Image.BOX)).astype(float)
    oa = np.maximum(o[..., 3:] / 255, 1e-3)
    o[..., :3] = np.clip(o[..., :3] / oa, 0, 255)
    o[..., 3] = np.where(o[..., 3] >= 118, 255, 0)
    return Image.fromarray(np.uint8(o))


def main():
    only = [a for a in sys.argv[1:]]
    prev = []
    for k, (sh, H, B, F) in M.items():
        if only and k not in only:
            continue
        im = Image.open(os.path.join(ROOT, "assets-src", sh + "-src.webp")).convert("RGBA")
        q = np.asarray(im)
        lab, C, sz, cx, cy = cells(im)

        def body(rc):
            ids = C[rc]
            b = max(ids, key=lambda i: sz[i - 1])
            ys, xs = np.where(lab == b)
            return xs.min(), xs.max(), b

        x0, x1, b0 = body((1, 1))
        bw = x1 - x0
        o0, _, _ = grab(q, lab, C[(1, 1)], TH)
        s = H / o0.height
        for nm, v in B.items():
            o, ox, oy = grab(q, lab, C[v[:2]], TH)
            bx0, bx1, _ = body(v[:2])
            mid = bx0 + bw / 2 * RS.get((k, nm), RS[k].get(v[0], 1)) + DX.get((k, nm), 0) - ox  # 자른 그림 안에서 몸 가운데
            half = int(np.ceil(max(mid, o.width - mid)))
            can = Image.new("RGBA", (half * 2, o.height), (0, 0, 0, 0))
            can.paste(o, (int(round(half - mid)), 0))
            r = shrink(can, s / RS.get((k, nm), RS[k].get(v[0], 1)))
            r.quantize(colors=256, method=Image.FASTOCTREE).save(os.path.join(ROOT, "img", "lv_%s_%s.png" % (k, nm)), optimize=True)
            prev.append((k, nm, r, 1))
        for nm, (r_, c_, m) in F.items():
            o, _, _ = grab(q, lab, C[(r_, c_)], TH_FX)
            r = shrink(o, s * m)
            r.quantize(colors=256, method=Image.FASTOCTREE).save(os.path.join(ROOT, "img", "lv_%s_%s.png" % (k, nm)), optimize=True)
            prev.append((k, nm, r, 0))
        print(k, "배율 %.3f" % s, "몸 폭", round(bw * s), len(B) + len(F), "장")
    if os.environ.get("ND_PREV"):
        cw, ch, per = 170, 118, 11
        n = 0
        rows = []
        last = None
        for p in prev:
            if p[0] != last:
                n = (n + per - 1) // per * per
                last = p[0]
            rows.append((n, p))
            n += 1
        P = Image.new("RGB", (cw * per, ch * ((n + per - 1) // per)), (46, 66, 58))
        d = ImageDraw.Draw(P)
        for i, (k, nm, r, b) in rows:
            x, y = (i % per) * cw, i // per * ch
            P.paste(r, (x + cw // 2 - r.width // 2, y + ch - 4 - r.height), r)
            if b:
                d.line([(x + cw // 2, y + 12), (x + cw // 2, y + ch)], fill=(255, 60, 60))
            d.text((x + 2, y), k + " " + nm, fill=(255, 255, 160))
        P.save(os.environ["ND_PREV"])


main()
