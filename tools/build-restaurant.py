"""음식점 배경을 플레이어 크기에 맞게 만든다.
원본 assets-src/restbg-orig.webp(1152x832, 가구가 그림에 포함)를 0.55배(634x458)로 줄이고,
바 뒤에 그려져 있던 주인 머리는 지운다(주인은 img/rest_owner.png로 따로 그려 바 위로 보이게 함).
실행: python3 tools/build-restaurant.py"""
from PIL import Image
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = Image.open(os.path.join(ROOT, "assets-src/restbg-orig.webp")).convert("RGB")
# 주인 머리(548~600, 219~248)를 바로 위 바닥 무늬로 덮음
patch = src.crop((546, 189, 602, 219))
src.paste(patch, (546, 219))
small = src.resize((634, 458), Image.LANCZOS)  # 원본의 0.55배 (0.5배는 너무 작다는 피드백)
small.save(os.path.join(ROOT, "img/restbg.webp"), quality=92)

# 주인: brak_front에서 지팡이 윗부분을 지우고 사용 (아래쪽은 바에 가려짐)
o = Image.open(os.path.join(ROOT, "img/brak_front.png")).convert("RGBA")
px = o.load()
for y in range(0, 16):
    for x in range(0, 10):
        px[x, y] = (0, 0, 0, 0)
o.save(os.path.join(ROOT, "img/rest_owner.png"))
print("restbg.webp 634x458, rest_owner.png 저장")
