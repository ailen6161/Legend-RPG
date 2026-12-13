"""여행 안내인 창 UI: assets-src/travel-ui-src.webp (5줄 × 간판·LORE·ENTER)를 잘라 img/ui_t_*.webp 생성.
저장소 루트에서 실행: python3 tools/cut-travel-ui.py"""
import numpy as np
from PIL import Image
from scipy import ndimage
im = Image.open('assets-src/travel-ui-src.webp').convert('RGBA')
A = np.array(im)
al = A[:, :, 3] > 20
lab, n = ndimage.label(al, structure=np.ones((3, 3)))
cs = ndimage.center_of_mass(al, lab, range(1, n + 1))
rows = [(0, 211), (211, 417), (417, 604), (604, 790), (790, 1024)]  # 행 경계(무게중심 기준)
keys = ['gob', 'skel', 'gol', 'sl', 'lava']
cols = [(0, 750, 's', 480), (750, 1070, 'l', 150), (1070, 1536, 'e', 110)]
for ri, (y0, y1) in enumerate(rows):
    for (x0, x1, kind, W) in cols:
        ids = [i + 1 for i, (cy, cx) in enumerate(cs) if y0 <= cy < y1 and x0 <= cx < x1]
        m = np.isin(lab, ids)
        ys, xs = np.where(m)
        bb = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
        B = A.copy()
        B[:, :, 3] = np.where(m, B[:, :, 3], 0)
        c = Image.fromarray(B).crop(bb)
        c = c.resize((W, round(c.size[1] * W / c.size[0])), Image.LANCZOS)
        name = 'img/ui_t_%s_%s.webp' % (kind, keys[ri])
        c.save(name, quality=92)
        print(name, c.size)
