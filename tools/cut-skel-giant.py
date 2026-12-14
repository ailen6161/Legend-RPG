"""거대 스켈레톤 시트(assets-src/skel-giant-src.webp, 투명 바탕, 8칸×5줄)를 잘라 img/sg_<줄>_<칸>.png 로 저장.
줄: 0 가만히(0~6, 7번째는 뒷모습이라 안 씀) · 1 걷기 · 2 휘두르기(공격) · 3 포효·내려찍기(안 씀) · 4 맞음(0~1)·쓰러짐.
공격 줄은 휘두르는 궤적이 옆 칸까지 넘어와서 자동 칸 나누기가 안 됨 → 고정 칸(가로 8등분, 세로 ROWS)으로 자르고,
한 줄 안의 모든 칸을 같은 상자(줄 전체 합친 범위)로 잘라서 몸 위치가 흔들리지 않게 한다. 그림은 오른쪽을 봄.
크기: 0줄 0칸 몸 높이를 H px로 (모든 줄 같은 배율)."""
from PIL import Image
import numpy as np
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROWS = [(0, 210), (210, 392), (392, 606), (606, 820), (820, 1000)]
USE = {0: range(7), 1: range(8), 2: range(8), 4: range(2)}
H = 66


def main():
    im = Image.open(os.path.join(ROOT, "assets-src", "skel-giant-src.webp")).convert("RGBA")
    W = im.size[0]
    cw = W / 8
    al = np.asarray(im)[..., 3] > 100
    y0, y1 = ROWS[0]
    bb = Image.fromarray((al[y0:y1, 0:int(cw)] * 255).astype(np.uint8)).getbbox()
    scale = H / (bb[3] - bb[1])
    for r, cols in USE.items():
        y0, y1 = ROWS[r]
        U = None
        for c in cols:
            x0 = int(c * cw)
            b = Image.fromarray((al[y0:y1, x0:int((c + 1) * cw)] * 255).astype(np.uint8)).getbbox()
            if b:
                U = b if U is None else (min(U[0], b[0]), min(U[1], b[1]), max(U[2], b[2]), max(U[3], b[3]))
        for c in cols:
            x0 = int(c * cw)
            cell = im.crop((x0 + U[0], y0 + U[1], x0 + U[2], y0 + U[3]))
            w2, h2 = max(4, round(cell.size[0] * scale)), max(4, round(cell.size[1] * scale))
            s = cell.resize((w2, h2), Image.BOX)
            a = np.asarray(s).copy()
            a[..., 3] = np.where(a[..., 3] >= 120, 255, 0)
            Image.fromarray(a, "RGBA").save(os.path.join(ROOT, "img", "sg_%d_%d.png" % (r, c)))
        print(r, len(cols), (w2, h2))


main()
