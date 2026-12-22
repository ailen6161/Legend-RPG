#!/usr/bin/env python3
"""수호기사 시트(assets-src/fx-grd-src.webp, 유저 그림 2026.12.22) 스킬 아이콘·이펙트를 잘라 img/grd_*.webp 로.
상자 = 1536×1024 시트 좌표(x, y, w, h) + 저장할 너비. 옅은 얼룩(알파 24 아래)은 지움."""
import os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOX = {
    "ic_q": (405, 8, 195, 195, 104),  # 포효하는 사자 = 도발
    "ic_e": (672, 8, 195, 195, 104),  # 방패 = 방패 막기
    "ic_r": (936, 8, 195, 195, 104),  # 성 = 수호의 성역
    "bash": (76, 232, 365, 227, 180),  # 방패 치기 (오른쪽)
    "ring": (469, 249, 327, 211, 327),  # 도발 바닥 원
    "mad": (890, 271, 140, 142, 48),  # 도발당한 표시
    "bar": (1126, 228, 269, 242, 180),  # 방패 막기
    "bar2": (138, 467, 321, 264, 214),  # 가득 찬 방패 막기
    "boom": (539, 472, 428, 264, 428),  # 막기 끝 폭발
    "shard": (1012, 472, 378, 256, 252),  # 방패 조각
    "seal": (82, 765, 405, 250, 405),  # 성역 바닥
    "dome": (538, 768, 462, 237, 462),  # 성역 돔
    "pillar": (1085, 729, 310, 275, 310),  # 빛 기둥
}


def main():
    im = np.array(Image.open(os.path.join(ROOT, "assets-src", "fx-grd-src.webp")).convert("RGBA"))
    for k, (x, y, w, h, W) in BOX.items():
        s = im[y : y + h, x : x + w].copy()
        s[s[:, :, 3] < 24] = 0
        ys, xs = np.where(s[:, :, 3] > 60)
        s = s[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
        t = Image.fromarray(s, "RGBA")
        r = W / w if not k.startswith("ic_") else W / s.shape[1]
        if r != 1:
            t = t.resize((round(t.width * r), round(t.height * r)), Image.LANCZOS)
        t.save(os.path.join(ROOT, "img", "grd_%s.webp" % k), quality=90, method=6)
        print(k, t.size)


main()
