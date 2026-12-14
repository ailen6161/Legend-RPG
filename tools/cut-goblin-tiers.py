"""칼 고블린(assets-src/goblin-knife-src.webp)·오크(assets-src/orc-src.webp) 시트(투명 바탕)를 잘라
img/gk_<줄>_<칸>.png, img/go_<줄>_<칸>.png 로 저장. 줄은 시트의 가로줄 순서(0부터), 칸은 왼쪽부터.
게임에서 쓰는 줄: 0 = 가만히(정면), 1 = 걷기(오른쪽 봄), 공격 = USE_ATK, 맞음 = USE_HURT.
크기: 첫 줄 첫 칸 높이를 H[종류] px로 (같은 시트는 같은 배율)."""
from PIL import Image
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHEETS = {"gk": ("goblin-knife-src.webp", 40, [0, 1, 3, 4]), "go": ("orc-src.webp", 54, [0, 1, 2, 3])}


def runs(a, th, gap):
    out, s = [], None
    for i, v in enumerate(a + [0]):
        if v >= th and s is None:
            s = i
        if v < th and s is not None:
            out.append([s, i])
            s = None
    m = []
    for r in out:
        if m and r[0] - m[-1][1] < gap:
            m[-1][1] = r[1]
        else:
            m.append(r)
    return m


def main():
    for k, (fn, H, use) in SHEETS.items():
        im = Image.open(os.path.join(ROOT, "assets-src", fn)).convert("RGBA")
        W, Hh = im.size
        A = im.split()[3].load()
        rows = [sum(1 for x in range(0, W, 2) if A[x, y] > 100) for y in range(Hh)]
        rws = [r for r in runs(rows, 2, 6) if r[1] - r[0] > 30]
        scale = None
        for ri in use:
            y0, y1 = rws[ri]
            cols = [sum(1 for y in range(y0, y1) if A[x, y] > 100) for x in range(W)]
            fr = [c for c in runs(cols, 1, 10) if c[1] - c[0] > 25]
            for i, (a, b) in enumerate(fr):
                c = im.crop((a, y0, b, y1))
                c = c.crop(c.getbbox())
                if scale is None:
                    scale = H / c.size[1]
                w2, h2 = max(4, round(c.size[0] * scale)), max(4, round(c.size[1] * scale))
                s = c.resize((w2, h2), Image.BOX)
                px = s.load()
                for yy in range(h2):
                    for xx in range(w2):
                        r, g, bb, al = px[xx, yy]
                        px[xx, yy] = (r, g, bb, 255) if al >= 120 else (0, 0, 0, 0)
                s.save(os.path.join(ROOT, "img", "%s_%d_%d.png" % (k, ri, i)))
            print(k, ri, len(fr))


main()
