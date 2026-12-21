#!/usr/bin/env python3
"""네크로맨서 시트(assets-src/char-nec-src.webp, 유저 그림 2026.12.21) 오른쪽 스킬 아이콘·이펙트를 잘라 img/nec_*.webp 로.
상자 = 1125×750 시트 좌표, 상자 안에서 알파가 있는 곳만 남겨 꼭 맞게 자름."""
import os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOX = {
    "ic_q": (748, 34, 104, 106),  # 파란 불꽃 해골 = 스켈레톤 소환
    "ic_e": (854, 34, 105, 106),  # 화살표 해골 = 스켈레톤 강화
    "ic_r": (962, 34, 105, 106),  # 큰 해골 = 거대 해골 소환
    "mark": (903, 153, 95, 104),  # 빨간 해골 원 = 공격 대상 표시
    "buff": (999, 153, 104, 104),  # 푸른 원 = 강화 중 발밑
    "pillar": (1000, 256, 103, 92),  # 보라 기둥 = 소환
    "puddle": (708, 264, 92, 80),  # 해골 웅덩이 = 소환 바닥
    "seal": (805, 349, 98, 98),  # 육망성 마법진
    "slam": (903, 349, 102, 98),  # 검보라 불길 = 거대 해골 내려찍기
    "giant": (694, 566, 204, 181),  # 큰 해골 분출 = 거대 해골 등장
    "burst": (903, 556, 186, 191),  # 보라 분출
}


def main():
    im = np.array(Image.open(os.path.join(ROOT, "assets-src", "char-nec-src.webp")).convert("RGBA"))
    for k, (x, y, w, h) in BOX.items():
        s = im[y : y + h, x : x + w]
        ys, xs = np.where(s[:, :, 3] > 20)
        s = s[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
        Image.fromarray(s, "RGBA").save(os.path.join(ROOT, "img", "nec_%s.webp" % k), lossless=True)
        print(k, s.shape[1], s.shape[0])


main()
