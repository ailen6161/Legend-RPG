"""활 그림(img/w_arc1~5.png)에서 시위와 활대 사이의 하얀 바탕을 투명하게 만든다 (유저 요청).
   하얀(밝고 무채색) 픽셀이 15개 이상 이어진 덩어리만 지운다 → 보석 반짝임 같은 작은 흰 점은 남김.
   저장소 루트에서 한 번 실행: python3 tools/clean-bows.py"""
from PIL import Image

for i in range(1, 6):
    f = "img/w_arc%d.png" % i
    im = Image.open(f).convert("RGBA")
    w, h = im.size
    px = im.load()

    def wh(x, y):
        r, g, b, a = px[x, y]
        return a > 20 and min(r, g, b) > 150 and max(r, g, b) - min(r, g, b) < 60

    seen = set()
    n = 0
    for sy in range(h):
        for sx in range(w):
            if (sx, sy) in seen or not wh(sx, sy):
                continue
            comp, st = [], [(sx, sy)]
            seen.add((sx, sy))
            while st:
                x, y = st.pop()
                comp.append((x, y))
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    q = (x + dx, y + dy)
                    if 0 <= q[0] < w and 0 <= q[1] < h and q not in seen and wh(*q):
                        seen.add(q)
                        st.append(q)
            if len(comp) >= 15:
                for x, y in comp:
                    px[x, y] = (0, 0, 0, 0)
                n += len(comp)
    im.save(f)
    print(f, "지움", n)
