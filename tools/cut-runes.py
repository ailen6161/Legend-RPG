"""스킬 룬 자르기: assets-src/rune-src.webp (6칸 × 5줄) → img/ic_rn_<종류><등급>.png (48px, 돌판 크기 모두 같음)"""
from PIL import Image
import numpy as np, os
from scipy import ndimage as ND
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
im = Image.open(R + "/assets-src/rune-src.webp").convert("RGBA")
A = np.array(im)[..., 3]
KS = ["pw", "wv", "cd", "tw", "hp", "lt"]  # 검 · 원 · 모래시계 · 세 갈래 · 하트 · 번개
CX, CY, S = [], [], 172
for c in range(6):  # 회색 줄(둘레 빛이 없음)로 가로 가운데
    x0 = int(c * 176 + 34); s = A[0:140, x0:x0 + 176] > 128
    xs = np.where(s.any(0))[0]; CX.append(x0 + (xs[0] + xs[-1]) / 2)
for y in (76, 213, 351, 489, 639): CY.append(y)
for r in range(5):
    for c in range(6):
        x, y = round(CX[c] - S / 2), round(CY[r] - S / 2)
        t = im.crop((x, y, x + S, y + S)); a = np.array(t).astype(float)
        yy, xx = np.mgrid[0:S, 0:S]
        a[..., 3] *= np.clip((86 - np.hypot(xx - S / 2, yy - S / 2)) / 8, 0, 1)  # 옆 룬 불꽃이 들어오지 않게
        a[..., 3] *= np.clip((72 - abs(yy - S / 2)) / 5, 0, 1)  # 위아래 줄 룬 끝이 들어오지 않게
        a[..., :3] *= a[..., 3:] / 255
        b = np.stack([np.array(Image.fromarray(a[..., k].astype("f4")).resize((48, 48), Image.BOX)) for k in range(4)], -1)
        al = b[..., 3:]; b[..., :3] = np.where(al > 4, b[..., :3] * 255 / np.maximum(al, 1), 0); b[..., 3] = np.where(al[..., 0] > 40, np.minimum(255, al[..., 0] * 1.15), 0)
        Image.fromarray(np.clip(b, 0, 255).astype("u1")).quantize(64, method=2).convert("RGBA").save(f"{R}/img/ic_rn_{KS[c]}{r + 1}.png", optimize=True)
