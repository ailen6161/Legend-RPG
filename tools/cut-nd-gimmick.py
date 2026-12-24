"""새 차원 기믹 그림 자르기 (유저 그림 2026.12.24, 1536×1024, 5줄 × 6칸, 투명 바탕) → img/gm_<이름><칸>.png
 fr-gimmick-src: fl 치유 꽃 · hl 회복 폭발 · po 독 안개 · sw 뿌리 스위치 · mn 포자 지뢰
 lb-gimmick-src: rd 빨강(검) 마법진 · bl 파랑(별) · gd 금(왕관) · st 책 받침대 · dr 책장 문
 마법진·회복 폭발·독 안개는 바닥에 누운 것처럼 세로를 줄임(SQ). 크기는 줄마다 하나라 칸끼리 그대로 맞음"""
from PIL import Image
import numpy as np
from scipy import ndimage
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = 1536 / 900
# (파일, 줄 경계(900×600 기준), [(이름, 배율, 세로 비율, 기준 = b 발밑 / c 가운데)])
T = [
    ("fr-gimmick-src.webp", [0, 131, 250, 359, 458, 600], [("fl", 0.42, 1, "b"), ("hl", 0.9, 0.7, "c"), ("po", 0.85, 0.72, "c"), ("sw", 0.42, 1, "b"), ("mn", 0.36, 1, "b")]),
    ("lb-gimmick-src.webp", [0, 115, 226, 338, 446, 600], [("rd", 0.92, 0.6, "c"), ("bl", 0.92, 0.6, "c"), ("gd", 0.92, 0.6, "c"), ("st", 0.42, 1, "b"), ("dr", 0.5, 1, "b")]),
]
for fn, ys, rows in T:
    a = np.asarray(Image.open(os.path.join(ROOT, "assets-src", fn)).convert("RGBA")).copy()
    a[..., 3] = np.where(a[..., 3] < 14, 0, a[..., 3])
    m = ndimage.binary_dilation(a[..., 3] > 50, iterations=2)
    for y in ys[1:-1]:  # 위아래 줄이 빛 번짐으로 붙은 곳을 가름 (금 마법진 ↔ 펼친 책)
        m[int(y * F) - 1:int(y * F) + 1] = False
    lab, n = ndimage.label(m)
    c = ndimage.center_of_mass(np.ones_like(lab), lab, range(1, n + 1))
    for r, (nm, sc, sq, an) in enumerate(rows):
        cut = []
        for k in range(6):
            keep = [j + 1 for j, (cy, cx) in enumerate(c) if ys[r] * F <= cy < ys[r + 1] * F and k * 256 <= cx < (k + 1) * 256]
            q = a.copy()
            q[..., 3] = np.where(np.isin(lab, keep), q[..., 3], 0)
            cut.append((q, k, Image.fromarray(q, "RGBA").getchannel("A").getbbox()))
        # 줄 전체에서 같은 판 크기: 칸 가운데 기준 좌우 · 위아래 끝
        hw = max(max(k * 256 + 128 - b[0], b[2] - k * 256 - 128) for _, k, b in cut)
        y0, y1 = min(b[1] for *_, b in cut), max(b[3] for *_, b in cut)
        for q, k, b in cut:
            o = Image.fromarray(q, "RGBA").crop((k * 256 + 128 - hw, y0, k * 256 + 128 + hw, y1))
            w, h = round(o.width * sc), round(o.height * sc * sq)
            f = np.asarray(o).astype(np.float32)
            f[..., :3] *= f[..., 3:] / 255
            ch = [np.asarray(Image.fromarray(f[..., i], "F").resize((w, h), Image.BOX)) for i in range(4)]
            al = np.maximum(ch[3], 1e-3)
            Image.fromarray(np.dstack([np.clip(ch[i] * 255 / al, 0, 255) for i in range(3)] + [ch[3]]).astype(np.uint8), "RGBA").save(
                os.path.join(ROOT, "img", "gm_%s%d.png" % (nm, k)), optimize=True)
        print(nm, w, h, an)
