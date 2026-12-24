"""도감 창 그림 자르기 (js/dex.js): 유저 도서관 시트(assets-src/lb-tiles-library-src.webp)에서
- img/dx_cover.png  : 금테 붉은 양탄자 타일 = 책 표지 (border-image 9조각)
- img/dx_btn.png    : 책 더미 + 능력치 버튼(asset6)의 틀 = 메뉴 버튼
새로 그린 그림 없음. 다시 만들기: python3 tools/cut-dex.py
"""
import os
from collections import deque

from PIL import Image

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = Image.open(R + "/assets-src/lb-tiles-library-src.webp").convert("RGBA")


def trim(im, th=40):
    a = im.getchannel("A").point(lambda v: 255 if v > th else 0)
    return im.crop(a.getbbox())


def hard(im, th=128):
    """옅은 테두리(잘못 지워진 배경)를 버리고 또렷하게"""
    im = im.copy()
    im.putalpha(im.getchannel("A").point(lambda v: 255 if v >= th else 0))
    return im


def big(im):
    """가장 큰 덩어리만 (둘레에 떨어진 조각 버림)"""
    a = im.getchannel("A").load()
    w, h = im.size
    seen, best = set(), []
    for y in range(h):
        for x in range(w):
            if a[x, y] and (x, y) not in seen:
                q, c = deque([(x, y)]), []
                seen.add((x, y))
                while q:
                    p = q.popleft()
                    c.append(p)
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        n = (p[0] + dx, p[1] + dy)
                        if 0 <= n[0] < w and 0 <= n[1] < h and n not in seen and a[n]:
                            seen.add(n)
                            q.append(n)
                if len(c) > len(best):
                    best = c
    o = Image.new("RGBA", im.size)
    s, d = im.load(), o.load()
    for p in best:
        d[p] = s[p]
    return trim(o)


# 책 표지
c = trim(hard(S.crop((700, 8, 858, 176))))
w, h = c.size
c = c.crop((round(w * 0.147), round(h * 0.106), round(w * 0.862), round(h * 0.945)))
c.putalpha(255)
c.save(R + "/img/dx_cover.png", optimize=True)

# 메뉴 버튼: 능력치 버튼 틀의 가운데를 남색으로 채우고 책 더미를 얹음
f = Image.open(R + "/img/asset6.png").convert("RGBA")
px = f.load()
for y in range(11, 101):
    for x in range(11, 96):
        r, g, u, _ = px[x, y]
        if (x < 17 or x > 89) and (y < 17 or y > 94) and not (g > r and g > u):
            continue  # 금 모서리
        k = 1 - (abs(x - 53) / 53 + abs(y - 56) / 56) * 0.35
        px[x, y] = (int(44 * k), int(52 * k), int(92 * k), 255)
b = big(hard(S.crop((1090, 590, 1250, 770)), 200))
b.thumbnail((74, 78), Image.LANCZOS)
f.alpha_composite(hard(b, 110), ((f.width - b.width) // 2, 12 + (88 - b.height) // 2))
f.save(R + "/img/dx_btn.png", optimize=True)
print(c.size, b.size)
