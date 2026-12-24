"""새 차원 보스 그림 자르기 (유저 그림 2026.12.24, 투명 바탕)
 fr-boss-worldtree-src(1500×1000, 4×4칸): 세계수의 그림자 — 서기 4 · 할퀴기 4 · 주문 4 · 맞음→무너짐 4 → img/tb_*
 lb-boss-guardian-src(1500×1000, 4×4칸): 금서의 수호자 — 서기 4 · 사슬 휘두르기 4 · 책 펼치기 4 · 맞음→무너짐 4 → img/bk_*
 *-fx-src(5줄 × 6칸): 세계수 = 뿌리 r · 할퀴기 s · 낙엽 w · 불씨 e · 심장 h(4) + 빛 고리 ring / 금서 = 사슬 n · 종이 p · 봉인 l · 별똥별 m · 빛기둥 b
 칸은 덩어리의 가운데로 고름(칸 밖으로 나온 팔도 같이). 발 자리: 몸은 아래 표의 몸 가운데 x · 발 y, 이펙트는 아래 가운데
 출력: img + js/ndb-data.js (DFB_ANC에 더함)"""
from PIL import Image
import numpy as np
from scipy import ndimage
import os, json

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BODY = ["i0", "i1", "i2", "i3", "a0", "a1", "a2", "a3", "c0", "c1", "c2", "c3", "d0", "d1", "d2", "d3"]
# cx = 몸 가운데 x (칸마다, 1500 시트), fy = 줄마다 발 y
# prettier-ignore
S = {
    "tb": dict(src="fr-boss-worldtree-src.webp", ys=[0, 245, 480, 718, 1000], sc=0.98, fy=[219, 463, 703, 930],
               cx=[196, 571, 946, 1321, 196, 581, 966, 1365, 194, 574, 948, 1319, 197, 577, 946, 1319]),
    "bk": dict(src="lb-boss-guardian-src.webp", ys=[0, 243, 478, 705, 1000], sc=0.92, fy=[224, 465, 695, 905],
               cx=[154, 531, 907, 1284, 156, 531, 909, 1284, 156, 534, 909, 1287, 156, 535, 912, 1290]),
}
# prettier-ignore
FX = {
    "tb": dict(src="fr-boss-worldtree-fx-src.webp", ys=[0, 175, 313, 446, 588, 800], k="rsweh", sc=0.9),
    "bk": dict(src="lb-boss-guardian-fx-src.webp", ys=[0, 164, 320, 471, 594, 800], k="nplmb", sc=1.2),
}
anc = {}


def comps(im):
    a = np.asarray(im).copy()
    a[..., 3] = np.where(a[..., 3] < 14, 0, a[..., 3])
    lab, n = ndimage.label(ndimage.binary_dilation(a[..., 3] > 50, iterations=2))
    ob = ndimage.find_objects(lab)
    c = ndimage.center_of_mass(np.ones_like(lab), lab, range(1, n + 1))
    return a, lab, ob, c


def pick(a, lab, ob, keep):
    x0, x1 = min(ob[k][1].start for k in keep), max(ob[k][1].stop for k in keep)
    y0, y1 = min(ob[k][0].start for k in keep), max(ob[k][0].stop for k in keep)
    q = a[y0:y1, x0:x1].copy()
    q[..., 3] = np.where(np.isin(lab[y0:y1, x0:x1], [k + 1 for k in keep]), q[..., 3], 0)
    return Image.fromarray(q, "RGBA"), x0, y0


def put(p, nm, o, sc, ax, ay):
    bb = o.getchannel("A").getbbox()
    o = o.crop(bb)
    ax, ay = ax - bb[0], ay - bb[1]
    w, h = round(o.width * sc), round(o.height * sc)
    # 투명 가장자리가 검게 번지지 않게 곱한 색으로 줄임
    q = np.asarray(o).astype(np.float32)
    q[..., :3] *= q[..., 3:] / 255
    ch = [np.asarray(Image.fromarray(q[..., i], "F").resize((w, h), Image.BOX if sc < 0.75 else Image.BILINEAR if sc < 1 else Image.NEAREST)) for i in range(4)]
    al = np.maximum(ch[3], 1e-3)
    r = np.dstack([np.clip(ch[i] * 255 / al, 0, 255) for i in range(3)] + [ch[3]]).astype(np.uint8)
    Image.fromarray(r, "RGBA").save(os.path.join(ROOT, "img", "%s_%s.png" % (p, nm)), optimize=True)
    anc.setdefault(p, {})[nm] = [round(ax * sc), round(ay * sc)]


for p, D in S.items():
    im = Image.open(os.path.join(ROOT, "assets-src", D["src"])).convert("RGBA")
    a, lab, ob, c = comps(im)
    for i, nm in enumerate(BODY):
        r, k = divmod(i, 4)
        keep = [j for j, (cy, cx) in enumerate(c) if D["ys"][r] <= cy < D["ys"][r + 1] and k * 375 <= cx < (k + 1) * 375]
        o, x0, y0 = pick(a, lab, ob, keep)
        put(p, nm, o, D["sc"], D["cx"][i] - x0, D["fy"][r] - y0)
for p, D in FX.items():
    im = Image.open(os.path.join(ROOT, "assets-src", D["src"])).convert("RGBA")
    a, lab, ob, c = comps(im)
    f = im.width / 1200
    for r, kk in enumerate(D["k"]):
        for k in range(6):
            keep = [j for j, (cy, cx) in enumerate(c) if D["ys"][r] * f <= cy < D["ys"][r + 1] * f and k * 200 * f <= cx < (k + 1) * 200 * f]
            if p == "tb" and r == 4 and k >= 4:
                if k == 5:
                    continue
                keep = [j for j, (cy, cx) in enumerate(c) if D["ys"][r] * f <= cy and cx >= 795 * f]
            o, x0, y0 = pick(a, lab, ob, keep)
            nm = "ring" if (p == "tb" and r == 4 and k == 4) else "%s%d" % (kk, k)
            # 칸 가운데를 x 중심으로 (프레임마다 흔들리지 않게)
            cx = (k * 200 + 100) * f if nm != "ring" else x0 + o.width / 2
            put(p, nm, o, D["sc"], cx - x0, o.height)
with open(os.path.join(ROOT, "js", "ndb-data.js"), "w") as fo:
    fo.write("/* tools/cut-nd-bosses.py가 만듦 — 직접 고치지 않음. 숲·도서관 보스 그림마다 발 자리 [ax, ay] */\n// prettier-ignore\n")
    fo.write("var NDB_ANC = " + json.dumps(anc, separators=(",", ":")) + ";\n")
print({k: len(v) for k, v in anc.items()})
