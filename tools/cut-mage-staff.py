"""마법사 걷기·서기 그림(img/c_mag_*.png)에서 그림에 붙은 지팡이를 지워 img/c_mag_*_ns.png 로 저장.
   지운 자리(지팡이 선)에는 게임이 장착한 무기 그림을 그린다 (core.js drawWeapon, MAG_ST 표).
   저장소 루트에서 실행: python3 tools/cut-mage-staff.py  → MAG_ST 값(프레임별 [아래 x, 아래 y, 위 x, 위 y])을 출력"""
from PIL import Image
import json

FR = ["front", "front2", "right", "right_w1", "right_w2", "left", "left_w1", "left_w2", "back", "back2"]
out = {}
for k in FR:
    im = Image.open("img/c_mag_%s.png" % k).convert("RGBA")
    flip = k.startswith("left")
    if flip:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    w, h = im.size
    px = im.load()
    op = lambda x, y: 0 <= x < w and 0 <= y < h and px[x, y][3] > 0
    # 아래쪽(30~47줄)에서 몸과 떨어진 오른쪽 끝 짧은 덩어리 = 지팡이 자루
    pts = []
    for y in range(28, 48):
        x = w - 1
        while x >= 0 and not op(x, y):
            x -= 1
        if x < 0:
            continue
        x1 = x
        while x >= 0 and op(x, y):
            x -= 1
        if x1 - x <= 3 and not op(x, y):
            pts.append((y, (x + 1 + x1) / 2))
    n = len(pts)
    my = sum(p[0] for p in pts) / n
    mx = sum(p[1] for p in pts) / n
    a = sum((p[0] - my) * (p[1] - mx) for p in pts) / max(1e-6, sum((p[0] - my) ** 2 for p in pts))
    lx = lambda y: mx + a * (y - my)
    bot = max(p[0] for p in pts)
    top = min(p[0] for p in pts)
    while top > 0 and any(op(round(lx(top - 1)) + d, top - 1) for d in (-3, -2, -1, 0, 1, 2, 3)):
        top -= 1
    for y in range(h):
        if y < top - 1 or y > bot + 1:
            continue
        r = 3.5 if y <= top + 6 else 1.6
        for x in range(w):
            if abs(x - lx(y)) <= r:
                px[x, y] = (0, 0, 0, 0)
    # 남은 작은 조각(몸과 안 붙은 점) 지우기
    seen = set()
    for sy in range(h):
        for sx in range(w):
            if (sx, sy) in seen or not op(sx, sy):
                continue
            comp, st = [], [(sx, sy)]
            seen.add((sx, sy))
            while st:
                x, y = st.pop()
                comp.append((x, y))
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        q = (x + dx, y + dy)
                        if q not in seen and op(*q):
                            seen.add(q)
                            st.append(q)
            if len(comp) < 30:
                for x, y in comp:
                    px[x, y] = (0, 0, 0, 0)
    bx, tx = lx(bot), lx(top)
    if flip:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
        bx, tx = w - 1 - bx, w - 1 - tx
    im.save("img/c_mag_%s_ns.png" % k)
    out[k] = [round(bx, 1), bot, round(tx, 1), top]
print(json.dumps(out))
