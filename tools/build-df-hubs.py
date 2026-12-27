"""※ 2026.12.27부터 바닥 그림 · 장식은 tools/build-boss-rooms.py(js/boss-room.js)가 만듦. 이 파일은 걸을 곳 비트를 만들었던 기록으로만 남김.
산 · 바다 입구 방 (유저 2026.12.20 "차원 들어가면 바로 첫 번째 사냥터 말고 용암 지대처럼 사냥터 포탈만 있는 방,
 각 지형의 첫 번째 지형 스타일로, 용암 지대를 그대로 따와서 — 보스방 · 성화는 따오면 안 되고")
 용암 지대 아래쪽 제단 모양 그대로: 둥근 바닥(가운데 무늬) + 둘레 띠(용암 대신 산 = 깊은 낭떠러지, 바다 = 물) + 아래로 이어진 입구 길.
 둥근 바닥 둘레 여섯 자리에 룬 원판(차원문 자리, img/dimr_pad.png). 위쪽 드래곤 둥지 · 가운데 성화는 없음.
 바닥 타일 · 장식은 그 차원 첫 사냥터 시트(산 = 폐광 mi, 바다 = 산호초 해안 wr·ca). build-dim-fields.py의 시트 읽기·타일 깔기를 씀.
출력: img/dfh_<k>_bg.webp · img/dfh_o_<이름>.png · js/dfh-data.js (8px 칸 걸을 곳 비트 · 장식 [x, y, 이름])
python3 tools/build-df-hubs.py"""
from PIL import Image
import numpy as np
from scipy import ndimage
import os, json, base64, math, importlib.util

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("bdf", os.path.join(ROOT, "tools", "build-dim-fields.py"))
bdf = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bdf)

HW, HH, CELL = 1120, 1120, 8
CX, CY = 560, 500  # 둥근 바닥 가운데 (js/df-hub.js DFH_C와 같게)
R0, R1 = 300, 368  # 바닥 반지름 · 둘레 띠 바깥
WALK_R = 288  # 걸을 곳 반지름 (용암 지대 제단과 같음)
LANE = 48  # 입구 길 반쪽 폭 (용암 지대 96)
# 룬 원판 자리 = 용암 지대 제단과 같은 육각 (가운데 기준)
SLOTS = [(-118, -204), (118, -204), (235, 0), (118, 204), (-118, 204), (-235, 0)]
# prettier-ignore
# 하늘 시트 (build-sky-isles.py와 같은 원본): a = 반투명 연하늘 바탕(알파 245 미만은 바탕), b = 투명 바탕
bdf.SHEETS["sa"] = ("sky-tiles-a", 1.0, (0, 0, 470, 370), [], 244, 0)
bdf.GRID["sa"] = ([(17, 102), (105, 190), (193, 278), (281, 367), (372, 460)], [(17, 102), (106, 191), (194, 279)])
SKYSH = {}


def sky_obj(sh, box, sc):
    """하늘 시트에서 장식 하나 자르기 (가장 큰 덩어리 + 그 12% 넘는 조각)"""
    if sh not in SKYSH:
        im = Image.open(os.path.join(ROOT, "assets-src", "sky-tiles-%s-src.webp" % sh)).convert("RGBA")
        q = np.asarray(im).copy()
        q[..., 3] = np.where(q[..., 3] >= (245 if sh == "a" else 60), 255, 0)
        SKYSH[sh] = Image.fromarray(q)
    q = np.asarray(SKYSH[sh].crop(box)).copy()
    m = q[..., 3] > 0
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=1))
    if n > 1:
        sz = ndimage.sum(m, lab, range(1, n + 1))
        for i in range(1, n + 1):
            if sz[i - 1] < sz.max() * 0.12:
                m &= lab != i
    q[..., 3] = np.where(m, 255, 0)
    o = Image.fromarray(q)
    o = o.crop(o.getchannel("A").getbbox())
    o = o.resize((max(1, round(o.width * sc)), max(1, round(o.height * sc))), Image.NEAREST if sc >= 1 else Image.BOX)
    oa = np.asarray(o).copy()
    oa[..., 3] = np.where(oa[..., 3] >= 110, 255, 0)
    return Image.fromarray(oa)


# 하늘 입구 방 장식 (build-sky-isles.py OBJ 상자와 같은 칸): 이름 → (시트, 상자, 배율, 종류 B 큰 것 · M 중간 · S 바닥 작은 것)
# prettier-ignore
SKY_OBJ = {
    "sky_tg": ("b", (521, 0, 668, 189), 0.85, "B"), "sky_tp": ("b", (668, 0, 795, 160), 0.85, "B"), "sky_tw": ("b", (795, 4, 938, 157), 0.85, "B"),
    "sky_cp1": ("b", (8, 498, 56, 663), 0.72, "M"), "sky_cp2": ("b", (118, 498, 164, 663), 0.72, "M"), "sky_pil": ("b", (624, 257, 676, 430), 0.62, "M"),
    "sky_cry": ("a", (380, 500, 452, 613), 0.7, "M"), "sky_obel": ("a", (750, 390, 802, 509), 0.75, "M"), "sky_lamp": ("b", (587, 572, 621, 679), 0.7, "M"),
    "sky_f1": ("b", (657, 123, 709, 162), 1, "S"), "sky_f2": ("b", (768, 112, 825, 162), 1, "S"), "sky_f3": ("b", (562, 192, 615, 231), 1, "S"),
    "sky_f4": ("b", (724, 158, 771, 202), 1, "S"), "sky_f5": ("b", (851, 166, 909, 214), 1, "S"), "sky_f6": ("a", (116, 654, 165, 700), 1, "S"),
    "sky_c1": ("b", (1058, 620, 1120, 668), 1, "S"), "sky_c2": ("b", (950, 643, 987, 699), 1, "S"),
}

HUBS = [
    dict(k="mh", seed=41, floor=[("mi", 1, 3), ("mi", 0, 1)], mid=[("mi", 1, 4), ("mi", 0, 4)], lane=[("mi", 0, 0), ("mi", 1, 2)],
         out=[("mi", 0, 0), ("mi", 1, 2), ("mi", 0, 5)], outmul=(0.62, 0.58, 0.62), ring="pit", rune=(240, 180, 90), objs=["mi"],
         nopool={"mi": [(0, 225, 650, 720), (560, 230, 1040, 650)]}),
    dict(k="oh", seed=42, floor=[("wr", 0, 0), ("wr", 1, 0)], mid=[("wr", 0, 5), ("wr", 1, 5)], lane=[("wr", 0, 4), ("wr", 1, 4)],
         out=[("wr", 0, 3), ("wr", 1, 3)], outmul=(0.75, 0.8, 0.9), ring="water", rune=(120, 220, 255), water=[("wr", 0, 1), ("wr", 1, 1)], objs=["ca"], nopool={}),
    # 천공의 섬 (유저 2026.12.20 "천공의 섬도 산 바다랑 똑같이 포탈 방"): 하늘 시트 a 타일 — 대리석 바닥 · 가운데 금빛 룬 원 · 둘레 = 구름 아래 하늘(낭떠러지 대신) · 바깥 풀밭
    dict(k="sk", seed=43, floor=[("sa", 1, 1), ("sa", 1, 1), ("sa", 0, 1)], mid=None, lane=[("sa", 0, 1)], center=("sa", 0, 2),
         out=[("sa", 1, 3)], outmul=(0.8, 0.88, 0.86), ring="sky", rune=(120, 170, 255), rdark=0.72, water=[("sa", 0, 4), ("sa", 1, 4)], objs=[], nopool={},
         own=SKY_OBJ),
]


def paste(canvas, im, x, y):
    x, y = int(round(x)), int(round(y))
    q = np.asarray(im).astype(float)
    x0, y0, x1, y1 = max(0, x), max(0, y), min(HW, x + im.width), min(HH, y + im.height)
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
    yy, xx = np.mgrid[0:HH, 0:HW]
    d = np.hypot(xx - CX, yy - CY)
    nz = bdf.noise(rs, 40, HW, HH) * 7 + bdf.noise(rs, 10, HW, HH) * 2
    floor = bdf.quilt(bdf.tiles(Z["floor"]), rs, HW, HH)
    for nm, (sh, box, sc, kind) in Z.get("own", {}).items():
        if nm not in bdf.OBJ:
            o = sky_obj(sh, box, sc)
            bdf.OBJ[nm] = (o, kind, o.width, 0, 0)
    mid = bdf.quilt(bdf.tiles(Z["mid"]), rs, HW, HH) if Z["mid"] else None
    lane = bdf.quilt(bdf.tiles(Z["lane"]), rs, HW, HH)
    out = bdf.quilt(bdf.tiles(Z["out"]), rs, HW, HH) * np.array(Z["outmul"])
    can = out.copy()
    # 둘레 띠 (용암 자리)
    band = (d + nz >= R0) & (d + nz < R1)
    t = np.clip((d - R0) / (R1 - R0), 0, 1)
    if Z["ring"] == "pit":  # 산: 바닥 없는 낭떠러지 — 안쪽 끝은 바위 면, 가운데로 갈수록 캄캄
        dark = np.array(Z.get("dark", [22, 18, 30]), float) * (0.55 + 0.45 * np.abs(t - 0.45)[..., None] * 2)
        can[band] = dark[band]
        face = band & (d + nz < R0 + 22)
        can[face] = (floor[face] * 0.45 + np.array([40, 34, 50]) * 0.55)
        glow = band & (bdf.noise(rs, Z.get("gs", 14), HW, HH) > Z.get("gt", 0.78))
        can[glow] = can[glow] * 0.5 + np.array(Z.get("spark", [150, 110, 60])) * 0.5  # 깊은 곳 광맥 불빛
    elif Z["ring"] == "sky":  # 하늘: 바닥 끝 아래로 뚫린 하늘 — 구름 타일 + 가운데로 갈수록 짙은 하늘색, 안쪽 끝은 대리석 절벽 면
        wc = bdf.quilt(bdf.tiles(Z["water"]), rs, HW, HH)
        deep = np.array([96, 140, 205], float) * (0.75 + 0.25 * np.abs(t - 0.5)[..., None] * 2)
        k = np.clip(0.35 + 0.5 * np.abs(t - 0.5)[..., None] * 2, 0, 1)
        sky = wc * k + deep * (1 - k)
        can[band] = sky[band]
        face = band & (d + nz < R0 + 26)
        can[face] = floor[face] * 0.55 + np.array([120, 110, 140]) * 0.45
        lip = band & (d + nz > R1 - 8)
        can[lip] = can[lip] * 0.4 + np.array([245, 248, 255]) * 0.6  # 바깥 끝 구름 테두리
    else:  # 바다: 물 띠 — 가장자리 물거품, 가운데 짙은 푸른 물
        wn = bdf.noise(rs, 26, HW, HH) * 0.5 + bdf.noise(rs, 7, HW, HH) * 0.2
        wc = bdf.quilt(bdf.tiles(Z["water"]), rs, HW, HH)
        can[band] = wc[band]
        foam = band & ((d + nz < R0 + 6) | (d + nz > R1 - 6))
        can[foam] = can[foam] * 0.4 + np.array([190, 230, 245]) * 0.6
    # 둥근 바닥 + 가운데 무늬
    disc = d + nz < R0
    can[disc] = floor[disc]
    if mid is not None:
        mm = np.clip((150 - (d + nz)) / 30, 0, 1)[..., None]
        can = np.where(disc[..., None], can * (1 - mm) + mid * mm, can)
    if Z.get("center"):  # 가운데 큰 무늬 하나 (원본 타일 칸을 정수배로 키워 찍음 — 두 번 늘리면 흐려짐)
        code, r, c = Z["center"]
        if code not in bdf.SRC:
            bdf.load_sheet(code)
        xs, ys = bdf.GRID[code]
        t = bdf.SRC[code].crop((xs[c][0] + 2, ys[r][0] + 2, xs[c][1] - 2, ys[r][1] - 2)).convert("RGB")
        cs = Z.get("cs", 3)
        ca = np.asarray(t.resize((round(t.width * cs), round(t.height * cs)), Image.NEAREST)).astype(float)
        hh, hw = ca.shape[0] // 2, ca.shape[1] // 2
        ly, lx = np.mgrid[0:ca.shape[0], 0:ca.shape[1]]
        cm = np.clip((hw - 2 - np.hypot(lx - hw + 0.5, ly - hh + 0.5)) / 6, 0, 1)[..., None]
        sub = can[CY - hh:CY - hh + ca.shape[0], CX - hw:CX - hw + ca.shape[1]]
        can[CY - hh:CY - hh + ca.shape[0], CX - hw:CX - hw + ca.shape[1]] = sub * (1 - cm) + ca * cm
    # 입구 길 (아래로, 띠 위는 다리)
    ln = (np.abs(xx - CX) < LANE + (nz * 0.3).astype(int)) & (yy > CY + R0 - 30)
    can[ln] = lane[ln]
    edge = ln & ~(np.abs(xx - CX) < LANE - 6)
    can[edge] *= 0.7
    br = ln & band
    can[br & (np.abs(xx - CX) > LANE - 10)] = np.array([70, 52, 34])  # 다리 난간
    # 룬 타일 자리 (용암 지대 제단의 네모 룬 타일처럼: 짙은 돌판 + 밝은 테두리 + 마름모 문양)
    rc = np.array(Z.get("rune", (240, 190, 110)), float)
    for sx, sy in SLOTS:
        x0, y0 = CX + sx - 40, CY + sy - 40
        sub = can[y0:y0 + 80, x0:x0 + 80]
        ly, lx = np.mgrid[0:80, 0:80]
        sub[:] = sub * Z.get("rdark", 0.55)
        bd = (np.minimum(np.minimum(lx, 79 - lx), np.minimum(ly, 79 - ly)) < 4)
        sub[bd] = sub[bd] * 0.4 + np.array([200, 190, 170]) * 0.35
        dm = np.abs(np.abs(lx - 39.5) + np.abs(ly - 39.5) - 26) < 2.2
        sub[dm] = sub[dm] * 0.3 + rc * 0.7
        cr = np.abs(np.hypot(lx - 39.5, ly - 39.5) - 10) < 1.6
        sub[cr] = sub[cr] * 0.3 + rc * 0.7
    # 가운데 둥근 무늬 테두리 (성화 자리 대신 빈 원)
    ring2 = np.abs(d - 150) < 3
    can[ring2 & disc] *= 0.7
    # 걸을 곳 = 바닥 원 + 입구 길
    walk = (d < WALK_R) | ((np.abs(xx - CX) < LANE - 4) & (yy > CY) & (yy < HH - 8))
    # 바깥 장식: 띠 바깥 둘레에 큰 장식 (입구 길 옆은 비움), 바닥 작은 장식
    pool = [k for k in bdf.OBJ if any(k.startswith(c) and k[len(c):].isdigit() for c in Z["objs"])]
    nop = Z["nopool"]
    if Z.get("own"):
        pool = list(Z["own"])
    pool = [k for k in pool if k in Z.get("own", {}) or not any(k.startswith(c) and r[0] <= bdf.OBJ[k][3] <= r[2] and r[1] <= bdf.OBJ[k][4] <= r[3] for c, rr in nop.items() for r in rr)]
    BIG = [k for k in pool if bdf.OBJ[k][1] == "B"]
    MED = [k for k in pool if bdf.OBJ[k][1] == "M"]
    SM = [k for k in pool if bdf.OBJ[k][1] in "SF"]
    BIG, MED, SM = Z.get("big", BIG), Z.get("med", MED), Z.get("sm", SM)
    placed = []
    for ring, step, P in ((R1 + 70, 0.2, BIG), (R1 + 200, 0.17, BIG + MED)):
        a = rs.rand() * step
        while a < 6.283:
            x = CX + math.cos(a) * ring + rs.randint(-16, 17)
            y = CY + math.sin(a) * ring * 0.95 + rs.randint(-12, 13)
            nm = P[rs.randint(len(P))] if "stp" in Z else None
            if nm:  # 새 차원: 간격 넓게 · 아래쪽은 그림 높이만큼 바깥으로 (룬 타일을 안 가리게)
                a += step * (Z["stp"] - 1) * (0.8 + 0.4 * rs.rand())
                y += int(max(0, math.sin(a) + 0.15) * bdf.OBJ[nm][0].height * 0.75)
            a += step * (0.8 + 0.4 * rs.rand())
            if abs(x - CX) < LANE + 110 and y > CY:
                continue
            if not (40 < x < HW - 40 and 60 < y < HH - 10):
                continue
            placed.append((int(x), int(y), nm or P[rs.randint(len(P))]))
    for i in range(60):
        x, y = rs.randint(30, HW - 30), rs.randint(40, HH - 20)
        dd = math.hypot(x - CX, y - CY)
        if dd < R1 + 30 or (abs(x - CX) < LANE + 30 and y > CY):
            continue
        o = bdf.OBJ[SM[rs.randint(len(SM))]][0]
        paste(can, o, x - o.width // 2, y - o.height)
    if Z.get("light"):
        can = Z["light"](can, placed)
    # 가장자리 어둡게 (용암 지대처럼 바깥은 어둑하게)
    vd = np.minimum(np.minimum(xx, HW - 1 - xx), np.minimum(yy, HH - 1 - yy)).astype(float)
    can *= (0.55 + 0.45 * np.clip(vd / 140, 0, 1))[..., None]
    Image.fromarray(np.clip(can, 0, 255).astype(np.uint8)).save(os.path.join(ROOT, "img", "dfh_%s_bg.webp" % Z["k"]), quality=88, method=6)
    wc = walk.reshape(HH // CELL, CELL, HW // CELL, CELL).mean((1, 3)) > 0.99
    print(Z["k"], "objs", len(placed), "walk", wc.sum())
    bits = np.packbits(wc.flatten(), bitorder="little")
    return {"m": base64.b64encode(bits.tobytes()).decode(), "o": [[x, y, nm] for x, y, nm in sorted(placed, key=lambda p: p[1])]}


def main():
    data = {Z["k"]: build(Z) for Z in HUBS}
    for nm in sorted({o[2] for d in data.values() for o in d["o"]}):
        bdf.OBJ[nm][0].quantize(colors=256, method=Image.FASTOCTREE).save(os.path.join(ROOT, "img", "dfh_o_%s.png" % nm), optimize=True)
    with open(os.path.join(ROOT, "js", "dfh-data.js"), "w") as f:
        f.write("/* tools/build-df-hubs.py가 만듦 — 직접 고치지 않음. 산·바다 입구 방 걸을 곳(8px 칸 비트) · 장식 자리 [x, y, 이름] */\n")
        f.write("// prettier-ignore\nvar DFH_DATA = " + json.dumps(data, separators=(",", ":")) + ";\n")


if __name__ == "__main__":  # build-new-dims.py가 build()만 빌려 씀
    main()
