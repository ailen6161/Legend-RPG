"""※ 2026.12.27부터 바닥 그림 · 장식은 tools/build-boss-rooms.py(js/boss-room.js)가 만듦. 이 파일은 걸을 곳 비트를 만들었던 기록으로만 남김.
산 · 바다 보스 경기장 바닥 그림 + 걸을 곳 + 둘레 장식 (2026.12.20, 유저가 준 보스 그림에 맞춰)
 유저 시트의 타일·장식만 씀(build-dim-fields.py의 시트 읽기·타일 깔기를 그대로 가져다 씀, 새로 그린 그림 없음).
 경기장 = 넓은 타원 바닥(가운데 무늬 바닥) + 바깥 어두운 땅 + 타원 둘레를 따라 큰 장식(막힘). 아래 가운데는 들어오는 길이라 비움.
  mb 서리 거인왕의 빙하 (산: 눈 바닥 · 눈 덮인 바위·나무)   ob 크라켄의 심연 (바다: 가라앉은 신전 바닥 · 신전 기둥·협곡 바위)
출력: img/dfa_<k>_bg.webp · img/dfa_o_<이름>.png · js/dfa-data.js (8px 칸 걸을 곳 비트 · 장식 [x, y, 이름])
python3 tools/build-df-arenas.py"""
from PIL import Image
import numpy as np
from scipy import ndimage
import os, json, base64, math, importlib.util

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("bdf", os.path.join(ROOT, "tools", "build-dim-fields.py"))
bdf = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bdf)

AW, AH, CELL = 1800, 1400, 8
CX, CY, RX, RY = 900, 720, 720, 540  # 타원 바닥 (js/boss-df.js DFA_E와 같게)
GATE = (900, 1180)  # 들어오는 자리 (아래 가운데)
# prettier-ignore
ARENAS = [
    dict(k="mb", seed=31, base=[("nc", 0, 0), ("nc", 1, 0)], mid=[("nc", 0, 1)], out=[("ro", 0, 2), ("ro", 1, 2)],
         outmul=(0.42, 0.48, 0.6), objs=["na", "nb"], nopool={"na": [(0, 0, 800, 560), (800, 0, 1000, 130), (980, 40, 1125, 135)]}),
    dict(k="ob", seed=32, base=[("tp", 0, 0), ("tp", 0, 6), ("tp", 1, 6)], mid=[("tp", 0, 4), ("tp", 0, 5)], out=[("cn", 0, 0), ("cn", 1, 0)],
         outmul=(0.3, 0.4, 0.62), objs=["tp", "cn"], nopool={}),
]


def paste(canvas, im, x, y):
    x, y = int(round(x)), int(round(y))
    q = np.asarray(im).astype(float)
    x0, y0, x1, y1 = max(0, x), max(0, y), min(AW, x + im.width), min(AH, y + im.height)
    if x1 <= x0 or y1 <= y0:
        return
    s = q[y0 - y:y1 - y, x0 - x:x1 - x]
    a = s[..., 3:] / 255
    canvas[y0:y1, x0:x1] = canvas[y0:y1, x0:x1] * (1 - a) + s[..., :3] * a


def build(Z):
    rs = np.random.RandomState(Z["seed"])
    for c in Z["objs"]:
        if c not in bdf.SRC:
            bdf.load_sheet(c)
    yy, xx = np.mgrid[0:AH, 0:AW]
    e = np.hypot((xx - CX) / RX, (yy - CY) / RY)  # 1 = 타원 끝
    nz = bdf.noise(rs, 48, AW, AH) * 0.035 + bdf.noise(rs, 12, AW, AH) * 0.012
    can = bdf.quilt(bdf.tiles(Z["base"]), rs, AW, AH)
    mid = bdf.quilt(bdf.tiles(Z["mid"]), rs, AW, AH)
    out = bdf.quilt(bdf.tiles(Z["out"]), rs, AW, AH) * np.array(Z["outmul"])
    # 가운데 무늬 바닥 (보스 자리)
    mm = np.clip((0.42 - (e + nz)) / 0.06, 0, 1)[..., None]
    can = can * (1 - mm) + mid * mm
    if Z.get("medal"):  # 가운데 큰 무늬 하나 (새 차원: 별 지도)
        code, mr, mc, S, ma = Z["medal"]
        t = np.asarray(bdf.tiles([(code, mr, mc)])[0].resize((S, S), Image.NEAREST)).astype(float)[..., :3]
        gy, gx = np.mgrid[0:S, 0:S]
        md = np.hypot(gx - S / 2 + 0.5, gy - S / 2 + 0.5) / (S / 2)
        k = (np.clip((0.95 - md) / 0.06, 0, 1) * ma)[..., None]
        sl = (slice(CY - S // 2, CY - S // 2 + S), slice(CX - S // 2, CX - S // 2 + S))
        can[sl] = can[sl] * (1 - k) + t * k
    # 바깥: 어두운 땅으로 흐리게
    om = np.clip(((e + nz) - 0.97) / 0.07, 0, 1)[..., None]
    can = can * (1 - om) + out * om
    walk = (e + nz) < 0.955
    placed = []
    pool = [k for k in bdf.OBJ if any(k.startswith(c) and k[len(c):].isdigit() for c in Z["objs"])]
    nop = Z["nopool"]
    pool = [k for k in pool if not any(k.startswith(c) and r[0] <= bdf.OBJ[k][3] <= r[2] and r[1] <= bdf.OBJ[k][4] <= r[3] for c, rr in nop.items() for r in rr)]
    BIG = [k for k in pool if bdf.OBJ[k][1] == "B"]
    SM = [k for k in pool if bdf.OBJ[k][1] in "SF"]
    BIG = Z.get("big") or BIG
    SM = Z.get("sm") or SM

    def block(nm, x, y):
        o = bdf.OBJ[nm][0]
        A = np.asarray(o)[..., 3] > 0
        h, w = A.shape
        fh = int(np.clip(h * 0.2, 8, 30))
        F = np.zeros_like(A)
        for c in np.where(A.any(0))[0]:
            bc = np.where(A[:, c])[0].max()
            F[max(0, bc - fh):bc + 1, c] = A[max(0, bc - fh):bc + 1, c]
        F = ndimage.binary_opening(F, iterations=1)
        ox, oy = int(x - w // 2), int(y + 6 - h)
        ys, xs = np.nonzero(F)
        ys, xs = ys + oy, xs + ox
        ok = (ys >= 0) & (ys < AH) & (xs >= 0) & (xs < AW)
        walk[ys[ok], xs[ok]] = False

    # 둘레: 타원 끝을 따라 큰 장식 두 겹 (아래 가운데 들어오는 길은 비움)
    for ring, step in Z.get("rings", ((1.0, 0.105), (1.13, 0.13))):
        a = rs.rand() * step
        while a < 6.283:
            x = CX + math.cos(a) * RX * ring + rs.randint(-14, 15)
            y = CY + math.sin(a) * RY * ring + rs.randint(-10, 11) + 40
            a += step * (0.8 + 0.4 * rs.rand())
            if abs(x - GATE[0]) < 190 and y > CY + 200:
                continue
            nm = BIG[rs.randint(len(BIG))]
            placed.append((int(x), int(y), nm))
            block(nm, int(x), int(y))
    # 바닥 작은 장식 (안쪽 가장자리 근처만, 가운데 싸움 자리는 깨끗하게)
    for i in range(70):
        a = rs.rand() * 6.283
        r = 0.72 + 0.22 * rs.rand()
        x, y = CX + math.cos(a) * RX * r, CY + math.sin(a) * RY * r
        if abs(x - GATE[0]) < 150 and y > CY + 250:
            continue
        o = bdf.OBJ[SM[rs.randint(len(SM))]][0]
        paste(can, o, x - o.width // 2, y - o.height)
    if Z.get("light"):
        can = Z["light"](can, placed)
    # 가장자리 어둡게
    can *= (0.55 + 0.45 * np.clip((1.25 - e) / 0.4, 0, 1))[..., None]
    Image.fromarray(np.clip(can, 0, 255).astype(np.uint8)).save(os.path.join(ROOT, "img", "dfa_%s_bg.webp" % Z["k"]), quality=88, method=6)
    wc = walk.reshape(AH // CELL, CELL, AW // CELL, CELL).mean((1, 3)) > 0.99
    lab, n = ndimage.label(wc)
    keep = lab == lab[GATE[1] // CELL, GATE[0] // CELL]
    print(Z["k"], "objs", len(placed), "walk", wc.sum(), "reach", keep.sum())
    bits = np.packbits(keep.flatten(), bitorder="little")
    return {"m": base64.b64encode(bits.tobytes()).decode(), "o": [[x, y, nm] for x, y, nm in sorted(placed, key=lambda p: p[1])]}


def main():
    data = {Z["k"]: build(Z) for Z in ARENAS}
    for nm in sorted({o[2] for d in data.values() for o in d["o"]}):
        bdf.OBJ[nm][0].quantize(colors=256, method=Image.FASTOCTREE).save(os.path.join(ROOT, "img", "dfa_o_%s.png" % nm), optimize=True)
    with open(os.path.join(ROOT, "js", "dfa-data.js"), "w") as f:
        f.write("/* tools/build-df-arenas.py가 만듦 — 직접 고치지 않음. 산·바다 보스 경기장 걸을 곳(8px 칸 비트) · 장식 자리 [x, y, 이름] */\n")
        f.write("// prettier-ignore\nvar DFA_DATA = " + json.dumps(data, separators=(",", ":")) + ";\n")


if __name__ == "__main__":
    main()
