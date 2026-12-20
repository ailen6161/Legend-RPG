"""산 · 바다 보스 그림 자르기 (유저 그림 2026.12.20 "보스도 만들어 옴", 투명 바탕)
 assets-src/mtn-boss-icegiant-src.webp : 서리 수정 거인왕 (산 보스) — 윗줄 서기·걷기 6 · 둘째 줄 망치 들기·웅크림·회전·내려찍기·도약 · 셋째 줄 돌진·가시 분출·가시·얼음 방패·결정 소환 2 ·
                                         넷째 줄 포효·맞음·무릎 꿇음·쓰러짐 · 이펙트(가시 폭발·얼음 고리·가시 하나·회오리) · 맨 아래 얼음 곤봉·얼음 창·결정 조각
 assets-src/ocean-boss-kraken-src.webp : 크라켄 (바다 보스) — 윗줄 서기 4 + 포효 · 둘째 줄 서기 · 촉수 아치 · 소용돌이 속 · 소용돌이 · 물방울 촉수 · 물 벽 ·
                                         셋째 줄 먹물 · 그림자(잠수) · 똬리 촉수 · 솟는 촉수 2 · 물기둥 · 넷째 줄 가라앉기 3 · 물 가시 · 소용돌이 · 해일 ·
                                         다섯째 줄 새끼 문어(안 씀) · 비스듬한 촉수 내려치기 · 여섯째 줄 물방울·물 고리·물결·먹물·물 가시·물 폭발
 칸 = 시트 좌표 상자 → 그 상자 안에 가운데가 있는 덩어리만 (옆 칸 조각이 안 섞이게). 배율 SC.
 출력 img/<p>_<이름>.png + js/dfb-data.js (그림마다 발 자리 [ax, ay]: 몸 그림은 발밑 가운데, 이펙트는 아래 가운데)"""
from PIL import Image
import numpy as np
from scipy import ndimage
import os, json, importlib.util

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("czi", os.path.join(ROOT, "tools", "cut-zone-items.py"))
czi = importlib.util.module_from_spec(spec)
spec.loader.exec_module(czi)

# 이름: (상자 x0, y0, x1, y1, 발 y(시트 좌표, None = 맨 아래), 발 x(None = 상자 가운데))
# prettier-ignore
IG = dict(src="mtn-boss-icegiant-src.webp", p="ig", sc=1.0, f={
    "i0": (3, 6, 233, 199, None, 118), "i1": (221, 9, 412, 199, None, 316), "m0": (412, 8, 611, 209, 197, 512), "m1": (606, 10, 782, 199, None, 690),
    "m2": (785, 18, 945, 199, None, 868), "m3": (960, 19, 1124, 200, None, 1040),
    "raise": (26, 213, 160, 396, None, 92), "crouch": (163, 225, 344, 390, None, 252), "spin": (325, 218, 612, 391, 382, 462),
    "slam": (618, 217, 880, 391, 384, 748), "leap": (892, 221, 1124, 388, None, 1000), "dash": (3, 407, 242, 532, None, 150),
    "erupt": (236, 395, 437, 556, 545, 335), "shield": (616, 396, 788, 558, 528, 702), "summon": (788, 392, 955, 553, 543, 870),
    "summon2": (955, 390, 1123, 556, 545, 1040), "roar": (3, 556, 164, 705, None, 84), "hurt": (166, 565, 300, 706, 702, 232),
    "kneel": (309, 578, 442, 694, None, 375), "dead": (445, 620, 640, 695, None, 542),
    # 이펙트
    "spikes": (441, 404, 622, 556, None, None), "burst": (640, 562, 786, 692, None, None), "ring": (788, 572, 928, 685, None, None),
    "spike": (928, 562, 1004, 685, None, None), "tornado": (1000, 570, 1122, 706, None, None), "club": (309, 705, 431, 743, None, None),
    "spear": (434, 706, 574, 741, None, None), "shards": (614, 700, 713, 747, None, None), "cry": (900, 690, 952, 747, None, None),
})
# prettier-ignore
KR = dict(src="ocean-boss-kraken-src.webp", p="kr", sc=1.3, f={
    "i0": (6, 4, 224, 152, None, None), "i1": (222, 2, 454, 160, None, None), "i2": (452, 2, 660, 160, None, None),
    "i3": (664, 3, 895, 159, None, None), "roar": (895, 3, 1121, 161, None, None), "i4": (4, 154, 210, 303, None, None),
    "arch": (205, 160, 400, 310, None, None), "whirl": (401, 163, 624, 307, None, None), "splash": (904, 163, 1121, 302, None, None),
    "shadow": (233, 308, 471, 459, None, None), "sub0": (4, 450, 207, 550, None, None), "sub1": (208, 454, 338, 542, None, None),
    "sub2": (344, 471, 461, 543, None, None),
    # 이펙트
    "vortex": (616, 160, 797, 308, None, None), "drop": (799, 160, 902, 303, None, None), "ink": (4, 301, 231, 449, None, None),
    "coil": (476, 314, 630, 443, None, None), "tent": (645, 314, 807, 435, None, None), "tent2": (803, 320, 902, 439, None, None),
    "spout": (899, 303, 1121, 433, None, None), "spikes": (456, 444, 659, 551, None, None), "vortex2": (656, 435, 837, 553, None, None),
    "wave": (840, 432, 1121, 565, None, None), "slam0": (764, 548, 868, 632, None, None), "slam1": (848, 562, 942, 631, None, None),
    "slam2": (928, 574, 1008, 633, None, None), "slam3": (993, 565, 1050, 636, None, None), "ring": (92, 641, 172, 743, None, None),
    "ring2": (219, 641, 303, 741, None, None), "swirl": (296, 641, 398, 741, None, None), "wavelet": (466, 637, 565, 740, None, None),
    "ink2": (562, 632, 677, 744, None, None), "bubble": (681, 683, 754, 740, None, None), "spike": (758, 634, 820, 740, None, None),
    "burst": (865, 634, 996, 745, None, None), "burst2": (996, 640, 1125, 747, None, None),
})


def cut(S):
    im = Image.open(os.path.join(ROOT, "assets-src", S["src"])).convert("RGBA")
    a = np.asarray(im)
    m = a[..., 3] > 40
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=2))
    objs = ndimage.find_objects(lab)
    cen = {i + 1: ((s[1].start + s[1].stop) / 2, (s[0].start + s[0].stop) / 2) for i, s in enumerate(objs)}
    anc = {}
    for nm, (x0, y0, x1, y1, fy, fx) in S["f"].items():
        keep = [k for k, (cx, cy) in cen.items() if x0 <= cx < x1 and y0 <= cy < y1]
        # 상자는 고르기만, 자르는 곳은 고른 덩어리들을 다 담는 사각형 (상자 밖으로 삐져나온 끝도 같이)
        x0 = min(x0, min(objs[k - 1][1].start for k in keep))
        x1 = max(x1, max(objs[k - 1][1].stop for k in keep))
        y0 = min(y0, min(objs[k - 1][0].start for k in keep))
        y1 = max(y1, max(objs[k - 1][0].stop for k in keep))
        sub = a[y0:y1, x0:x1].copy()
        sub[..., 3] = np.where(np.isin(lab[y0:y1, x0:x1], keep), sub[..., 3], 0)
        sub[..., 3] = np.where(sub[..., 3] < 12, 0, sub[..., 3])  # 아주 옅은 안개는 뺌
        o = Image.fromarray(sub, "RGBA")
        bb = o.getchannel("A").getbbox()
        o = o.crop(bb)
        ox, oy = x0 + bb[0], y0 + bb[1]
        ax = (fx if fx is not None else (x0 + x1) / 2) - ox
        ay = (fy if fy is not None else oy + o.height) - oy
        sc = S["sc"]
        if sc != 1:
            o = czi.shrink(o, round(o.width * sc), round(o.height * sc)) if sc < 1 else o.resize((round(o.width * sc), round(o.height * sc)), Image.NEAREST)
        o.save(os.path.join(ROOT, "img", "%s_%s.png" % (S["p"], nm)), optimize=True)
        anc[nm] = [round(ax * sc), round(ay * sc)]
    return anc


out = {S["p"]: cut(S) for S in (IG, KR)}
with open(os.path.join(ROOT, "js", "dfb-data.js"), "w") as f:
    f.write("/* tools/cut-df-bosses.py가 만듦 — 직접 고치지 않음. 산·바다 보스 그림마다 발 자리 [ax, ay] (그림 왼쪽 위 기준) */\n")
    f.write("// prettier-ignore\nvar DFB_ANC = " + json.dumps(out, separators=(",", ":"), ensure_ascii=False) + ";\n")
print({k: len(v) for k, v in out.items()})
