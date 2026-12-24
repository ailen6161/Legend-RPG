"""assets-src/hubbg-orig.webp에서 광장 재료를 떼어 낸 것(assets-src/hub-parts/) 가운데 struct.png(길·물·광장·말뚝)의 테두리를 다듬는다.
tiles.png · sprites.png · objs.json은 원본에서 되풀이되는 풀 타일 3가지와 나무 그림 5가지를 견주어 찾아(같은 그림 수십 장의 가운데값) 한 번 만들어 둔 것 — 다시 만들 일 없음."""
from PIL import Image
import numpy as np, os

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
o = np.asarray(Image.open(os.path.join(R, "assets-src", "hubbg-orig.webp")).convert("RGB")).astype(int)
p = os.path.join(R, "assets-src", "hub-parts", "struct.png")
m = np.asarray(Image.open(p).convert("L")) > 0
H, W = m.shape
from PIL import ImageFilter

d = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))) > 0
dark = (o.sum(2) < 235) & (o[..., 0] >= o[..., 1] - 8)
m = m | (d & dark)
Y, X = np.mgrid[:H, :W]
m |= (X - 900) ** 2 + (Y - 1160) ** 2 <= 574**2
Image.fromarray((m * 255).astype(np.uint8)).save(p)
