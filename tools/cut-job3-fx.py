#!/usr/bin/env python3
"""3차 전직 궁극기 그림: 캐릭터 시트 오른쪽 이펙트 · 아래 아이콘을 상자로 잘라 img/j3_*.webp 로 저장.
상자 안에서 가장 큰 덩어리(+ 붙은 빛)만 남김. 좌표는 각 시트 원래 크기 기준."""
import os
import numpy as np, cv2
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets-src", "char-%s-src.webp")
OUT = os.path.join(ROOT, "img")
# 이름: (시트, x, y, w, h, 큰 쪽 최대 px)
BOX = {
    "j3_ic_war": ("war", 405, 912, 118, 108, 64),
    "j3_ic_arc": ("arc", 680, 652, 80, 82, 64),
    "j3_ic_hea": ("hea", 388, 672, 86, 80, 64),
    "j3_ic_mag": ("mag", 294, 676, 74, 68, 64),
    "j3_ic_ass": ("ass", 15, 630, 108, 106, 64),
    "j3_war_pillar": ("war", 783, 600, 206, 180, 200),  # 바닥에 꽂힌 칼 + 붉은 원
    "j3_war_rock": ("war", 1040, 780, 280, 140, 220),  # 튀어 오르는 바위
    "j3_war_burst": ("war", 1320, 795, 206, 216, 200),  # 폭발
    "j3_mag_comet": ("mag", 708, 160, 112, 74, 120),  # 메테오(머리 오른쪽)
    "j3_mag_boom": ("mag", 948, 573, 168, 162, 170),  # 메테오 폭발
    "j3_mag_ring": ("mag", 803, 528, 145, 56, 150),  # 떨어질 자리
    "j3_mag_circle": ("mag", 566, 385, 166, 188, 170),  # 시전 마법진
    "j3_arc_arrow": ("arc", 866, 30, 125, 42, 90),  # 화살(촉 오른쪽)
    "j3_arc_ring": ("arc", 592, 276, 230, 160, 220),  # 시전 원
    "j3_hea_circle": ("hea", 578, 5, 218, 158, 220),  # 금빛 원
    "j3_hea_wing": ("hea", 779, 546, 173, 137, 150),  # 날개 (버프 표시)
    "j3_ass_smoke": ("ass", 772, 350, 197, 184, 180),  # 은신 연기
    "j3_ass_cloud": ("ass", 948, 222, 172, 150, 150),  # 연기 속 그림자
}


def cut(j, x, y, w, h, mx):
    a = np.array(Image.open(SRC % j).convert("RGBA"))[y : y + h, x : x + w].copy()
    m = (a[:, :, 3] > 30).astype(np.uint8)
    md = cv2.dilate(m, np.ones((9, 9), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(md, 8)
    if n > 1:
        big = 1 + int(np.argmax(st[1:, 4]))
        a[lab != big] = 0
    ys, xs = np.nonzero(a[:, :, 3] > 8)
    a = a[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    im = Image.fromarray(a, "RGBA")
    s = min(1, mx / max(im.size))
    if s < 1:
        im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    return im


def main():
    for k, (j, x, y, w, h, mx) in BOX.items():
        im = cut(j, x, y, w, h, mx)
        im.save(os.path.join(OUT, k + ".webp"), lossless=True)
        print(k, im.size)


if __name__ == "__main__":
    main()
