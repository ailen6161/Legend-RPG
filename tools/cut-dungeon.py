"""파티 던전(js/dungeon.js) 그림: 모두 유저가 그린 시트에서 다시 자른 것.
 - 던전 보스 셋 = 사냥터 몬스터를 BIG배 크게 다시 자름 (늘린 게 아니라 원본에서 크게) → img/lv_<새 키>_*.png
     dr 용암 사신(lp) · dt 삼지창 기사(ot) · db 타락한 사서(wl)
 - 철문(별빛 거리 시트) = 틀 img/dg_gate.png + 창살 img/dg_bar.png (문이 열리면 창살이 올라감)
python3 tools/cut-dungeon.py"""
import os, re, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BIG = 1.75


def tool(fn):
    """자르는 도구를 불러오되 끝의 main() 실행은 빼고"""
    p = os.path.join(ROOT, "tools", fn)
    s = re.sub(r"\nmain\(\)\s*$", "\n", open(p, encoding="utf8").read())
    s = re.sub(r"\nif __name__ == .__main__.:\s*\n\s+main\(\)\s*$", "\n", s)
    G = {"__file__": p, "__name__": "tool"}
    exec(compile(s, p, "exec"), G)
    return G


def big(fn, old, new):
    G = tool(fn)
    v = list(G["M"][old])
    v[1] = round(v[1] * BIG)
    G["M"].clear()
    G["M"][new] = tuple(v)
    for nm in ("RS", "DX"):
        if nm in G:
            for k in list(G[nm]):
                if k == old:
                    G[nm][new] = G[nm][k]
                elif isinstance(k, tuple) and k[0] == old:
                    G[nm][(new, k[1])] = G[nm][k]
    G["main"]()


def gate():
    im = Image.open(os.path.join(ROOT, "assets-src", "lb-tiles-street-src.webp")).convert("RGBA").crop((1267, 612, 1523, 821))
    q = np.asarray(im).copy()
    q[..., 3] = np.where(q[..., 3] > 128, 255, 0)
    q[:, :22, 3] = 0  # 왼쪽 부서진 조각은 뺌
    # 가운데 아치 안(창살): 두 기둥 사이 x0~x1, 아치 위는 반원
    x0, x1, yt, yb = GATE
    yy, xx = np.mgrid[0 : q.shape[0], 0 : q.shape[1]]
    cx, rx = (x0 + x1) / 2, (x1 - x0) / 2
    arch = (xx >= x0) & (xx <= x1) & (yy <= yb) & ((yy >= yt + 28) | (((xx - cx) / rx) ** 2 + ((yy - yt - 28) / 28) ** 2 <= 1))
    bar, fr = q.copy(), q.copy()
    bar[..., 3] = np.where(arch, q[..., 3], 0)
    fr[..., 3] = np.where(arch, 0, q[..., 3])
    for nm, a in (("gate", fr), ("bar", bar)):
        o = Image.fromarray(a)
        o.save(os.path.join(ROOT, "img", "dg_%s.png" % nm), optimize=True)
        print(nm, o.size)


def crystal():
    """수정의 방 가운데 수정 (도서관 시트의 받침 달린 수정)"""
    from scipy import ndimage

    q = np.asarray(Image.open(os.path.join(ROOT, "assets-src", "lb-tiles-library-src.webp")).convert("RGBA").crop((1286, 790, 1352, 910))).copy()
    lab, n = ndimage.label(q[..., 3] > 128)
    k = np.bincount(lab[lab > 0]).argmax()
    q[..., 3] = np.where(lab == k, 255, 0)
    o = Image.fromarray(q)
    o = o.crop(o.getchannel("A").getbbox())
    o = o.resize((round(o.width * 1.6), round(o.height * 1.6)), Image.NEAREST)
    o.save(os.path.join(ROOT, "img", "dg_crys.png"), optimize=True)
    print("crys", o.size)


GATE = (113, 207, 64, 197)  # 창살 자리: 왼쪽 · 오른쪽 · 아치 꼭대기 · 아래

if __name__ == "__main__":
    a = sys.argv[1:]
    if not a or "gate" in a:
        gate()
    if not a or "crys" in a:
        crystal()
    if not a or "boss" in a:
        sys.argv = [sys.argv[0]]
        big("cut-lava-mobs.py", "lp", "dr")
        big("cut-dim-mobs.py", "ot", "dt")
        big("cut-nd-mobs.py", "wl", "db")
