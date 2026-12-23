#!/usr/bin/env python3
"""로딩 화면에서 달리는 내 캐릭터 (유저 2026.12.23 "자기 캐릭터가 달리는 모습을 거먼 픽셀로").
게임 캐릭터 그림(img/ch_<직업>_right*.png, 직업 없으면 leo_right*)을 검은 그림자로 바꿔 4칸 한 줄로 → tools/loading/run_<직업>.png
캐릭터 그림을 새로 자르면(cut-chars.py) 이것도 다시 돌리고 HTML을 다시 만들 것"""
from pathlib import Path
from PIL import Image

R = Path(__file__).resolve().parent.parent
W, H = 64, 56  # 한 칸 (발끝 = 아래에서 4칸 위)
for j in ("war", "arc", "hea", "ass", "mag", "nec", "grd", "none"):
    st = Image.new("RGBA", (W * 4, H))
    for i, k in enumerate(("right_w1", "right", "right_w2", "right")):
        im = Image.open(R / "img" / (("leo_" if j == "none" else "ch_%s_" % j) + k + ".png")).convert("RGBA")
        a = im.getchannel("A").point(lambda v: 255 if v > 100 else 0)
        s = Image.new("RGBA", im.size, (26, 14, 8, 255))
        s.putalpha(a)
        up = 2 if i % 2 else 0  # 발을 모을 때 살짝 뜸
        assert im.width <= W and im.height + 6 <= H, (j, im.size)
        st.alpha_composite(s, (i * W + (W - im.width) // 2, H - 4 - im.height - up))
    st.quantize(2).save(R / "tools/loading" / ("run_%s.png" % j), optimize=True)
