"""궁수·힐러 그림(img/c_arc_*, c_hea_*)에서 그림에 붙어 있는 활·지팡이를 지워 img/c_<직업>_<프레임>_ns.png 로 저장.
   장착한 무기는 게임이 따로 그린다(core.js drawWeapon) → 무기가 두 개로 보이던 문제.
   지울 곳은 프레임마다 손으로 정한 표(CUT): ("box", x0, y0, x1, y1) 사각형 / ("seg", x0, y0, x1, y1, 반지름) 선.
   왼쪽 프레임은 오른쪽을 좌우 반전(원본도 그렇게 만들어져 있음). 저장소 루트에서 실행: python3 tools/cut-held-weapon.py"""
from PIL import Image

CUT = {
    "hea": {
        "front": [("box", 0, 0, 8, 10), ("seg", 5.5, 10, 5.5, 37, 1.7), ("box", 0, 0, 3, 37)],
        "front2": [("seg", 4.5, 20, 5, 32, 1.7), ("box", 0, 16, 3, 23)],
        "right": [("box", 20, 0, 28, 9), ("seg", 23.5, 9, 22.5, 37, 1.9)],
        "right_w2": [("box", 22, 0, 29, 8), ("seg", 25.5, 8, 23, 21, 2.1), ("seg", 22, 21, 20, 30, 1.4)],
        "back": [("box", 20, 0, 28, 10), ("seg", 24.5, 10, 24.5, 37, 1.9)],
        "back2": [("box", 20, 0, 28, 9), ("seg", 24, 9, 22.5, 37, 1.9), ("box", 25, 0, 29, 37)],
    },
    "arc": {
        "front": [("box", 22, 2, 27, 12)],
        "front2": [],
        "right": [("box", 19, 8, 29, 22), ("box", 0, 22, 3, 27)],
        "right_w2": [("box", 20, 9, 29, 21), ("box", 0, 16, 7, 21)],
        "back": [("box", 3, 2, 7, 13)],
        "back2": [],
    },
}


def inside(sh, x, y):
    if sh[0] == "box":
        return sh[1] <= x <= sh[3] and sh[2] <= y <= sh[4]
    _, x0, y0, x1, y1, r = sh
    dx, dy = x1 - x0, y1 - y0
    t = max(0, min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)))
    return (x - x0 - t * dx) ** 2 + (y - y0 - t * dy) ** 2 <= r * r


def tidy(im):
    """몸과 떨어진 작은 조각(12픽셀 미만) 지우기"""
    w, h = im.size
    px = im.load()
    op = lambda x, y: 0 <= x < w and 0 <= y < h and px[x, y][3] > 0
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
            if len(comp) < 12:
                for x, y in comp:
                    px[x, y] = (0, 0, 0, 0)


for job, frames in CUT.items():
    for k, shapes in frames.items():
        im = Image.open("img/c_%s_%s.png" % (job, k)).convert("RGBA")
        px = im.load()
        w, h = im.size
        for y in range(h):
            for x in range(w):
                if any(inside(s, x, y) for s in shapes):
                    px[x, y] = (0, 0, 0, 0)
        tidy(im)
        im.save("img/c_%s_%s_ns.png" % (job, k))
        if k.startswith("right"):
            im.transpose(Image.FLIP_LEFT_RIGHT).save("img/c_%s_%s_ns.png" % (job, k.replace("right", "left")))
print("ok")
