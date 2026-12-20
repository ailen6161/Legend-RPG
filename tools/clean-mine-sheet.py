"""폐광 타일 시트(assets-src/mine-tiles-src.webp, 유저 그림) 바탕 지우기 → assets-src/mine-tiles-clean-src.webp
시트의 알파는 덩어리 둘레를 흐릿하게 감싼 모양이라 그대로 못 씀. 바위도 바탕처럼 어두운 보라라서 색만으로도 안 됨.
 → 알파가 낮은 곳(확실한 바탕)을 씨앗으로, 바탕 색에 가깝고(18) 매끈한(경사 30 아래) 곳으로만 퍼져 나감.
    물건은 어두운 테두리가 둘러 있어 거기서 멈춤."""
import numpy as np, os
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
im = Image.open(os.path.join(ROOT, "assets-src", "mine-tiles-src.webp")).convert("RGBA")
flat = Image.new("RGBA", im.size, (58, 48, 64, 255))
flat.alpha_composite(im)
C = np.asarray(flat)[..., :3].astype(float)
A = np.asarray(im)[..., 3]
seed = A < 150
w = ndimage.gaussian_filter(seed.astype(float), 25) + 1e-6
est = np.dstack([ndimage.gaussian_filter(C[..., c] * seed, 25) / w for c in range(3)])
near = np.sqrt(((C - est) ** 2).sum(2)) < 18
L = C.mean(2)
G = np.hypot(ndimage.sobel(L, 1), ndimage.sobel(L, 0))
near &= ndimage.uniform_filter((G < 30).astype(float), 3) > 0.6
lab, n = ndimage.label(near)
keep = np.unique(lab[seed & near])
bg = np.isin(lab, keep[keep > 0]) | (A < 40)
fg = ndimage.binary_fill_holes(ndimage.binary_opening(~bg, iterations=1))
q = np.asarray(flat).copy()
q[..., 3] = np.where(fg, 255, 0)
Image.fromarray(q).save(os.path.join(ROOT, "assets-src", "mine-tiles-clean-src.webp"), lossless=True)
print("ok")
