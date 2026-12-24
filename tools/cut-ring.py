"""스킬 버튼 테두리: 유저가 그린 공격 버튼(img/ui_atk.png)의 둥근 쇠 테두리만 잘라 가운데를 빈 바탕으로 채움.
→ img/u3_ring.png (Q 쇠) · _e (E 하늘) · _r (R 금) · _n (네크로 보라)   실행: python3 tools/cut-ring.py"""
import colorsys, math
from PIL import Image

src = Image.open("img/ui_atk.png").convert("RGBA")
W, H = src.size
cx, cy = (W - 1) / 2, (H - 1) / 2
px = src.load()
# 안쪽 바탕: 같은 반지름에서 칼이 아닌(회색 바탕) 점들의 가운데 값
rows = {}
for y in range(H):
    for x in range(W):
        r = int(math.hypot(x - cx, y - cy))
        p = px[x, y]
        if r < 61 and p[3] == 255 and 30 < sum(p[:3]) / 3 < 72 and max(p[:3]) - min(p[:3]) < 26:
            rows.setdefault(r, []).append(p[:3])
base = {r: tuple(sorted(c[i] for c in v)[len(v) // 2] for i in range(3)) for r, v in rows.items()}
last = (54, 60, 67)
out = Image.new("RGBA", (W, H))
o = out.load()
for r in range(0, 61):
    base[r] = last = base.get(r, last)
for y in range(H):
    for x in range(W):
        r = math.hypot(x - cx, y - cy)
        if r < 58:
            o[x, y] = base[int(r)] + (255,)
        elif r < 78.5:
            p = px[x, y]
            o[x, y] = p[:3] + (255 if p[3] > 120 else 0,)


def tint(hue, sat):
    im = out.copy()
    q = im.load()
    for y in range(H):
        for x in range(W):
            if math.hypot(x - cx, y - cy) < 59 or not q[x, y][3]:
                continue
            h, l, s = colorsys.rgb_to_hls(*[v / 255 for v in q[x, y][:3]])
            q[x, y] = tuple(int(v * 255) for v in colorsys.hls_to_rgb(hue, l, sat)) + (255,)
    return im


for name, im in [("", out), ("_e", tint(0.53, 0.42)), ("_r", tint(0.115, 0.6)), ("_n", tint(0.75, 0.38))]:
    im.save(f"img/u3_ring{name}.png", optimize=True)
