# 아이템 아이콘 시트(assets-src/items-sheet1~3.webp)를 잘라 img/ 아이콘으로 만든다.
# 사용: python3 tools/cut-items.py [미리보기.png]   (pip install pillow numpy scipy)
# 시트는 검은 배경 + 아이콘 아래 이름표 형식. 칸(x0,x1,y0,y1)은 이름표 위 아이콘 영역.
# 무기(kind 'w')는 게임에서 손잡이=왼쪽, 끝=오른쪽 가로 그림으로 그리므로 rot(도, 반시계)만큼 돌린다.
import sys
from pathlib import Path
from PIL import Image
import numpy as np
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
# (시트, x0, x1, y0, y1, 파일 이름, 종류, 회전, 크기)  종류: i=아이콘(최대 크기 48), w=무기(가로 길이)
C = [
 (1, 0, 322, 100, 374, "ic_goblin_leather", "i", 0, 40),
 (1, 322, 630, 100, 374, "ic_arrowhead", "i", 0, 40),
 (1, 630, 926, 100, 374, "ic_bowstring", "i", 0, 40),
 (1, 926, 1220, 100, 374, "ic_goblin_tooth", "i", 0, 40),
 (1, 1220, 1536, 100, 374, "ic_slime_core", "i", 0, 40),
 (1, 0, 406, 520, 790, "ic_slime_jelly", "i", 0, 40),
 (1, 406, 774, 520, 790, "ic_boots_slime", "i", 0, 44),
 (1, 774, 1140, 520, 790, "ic_ring_jelly", "i", 0, 44),
 (1, 1140, 1536, 520, 790, "ic_jelly_rainbow", "i", 0, 44),
 (2, 0, 256, 20, 252, "wp_sling", "w", -45, 30),
 (2, 256, 530, 20, 252, "ic_neck_shaman", "i", 0, 46),
 (2, 530, 752, 20, 252, "ic_boots_goblin", "i", 0, 44),
 (2, 752, 1022, 20, 252, "ic_coin_goblin", "i", 0, 40),
 (2, 1022, 1252, 20, 252, "ic_boots_skel", "i", 0, 44),
 (2, 1252, 1536, 20, 252, "wp_mace_grave", "w", -45, 40),
 (2, 0, 395, 340, 598, "ic_tomb_shard", "i", 0, 42),
 (2, 395, 736, 340, 598, "wp_bow_wraith", "w", -45, 44),
 (2, 736, 1105, 340, 598, "ic_hood_archer", "i", 0, 44),
 (2, 1105, 1536, 340, 598, "wp_hammer_granite", "w", -45, 40),
 (2, 0, 395, 680, 908, "ic_boots_moss", "i", 0, 46),
 (2, 395, 750, 680, 908, "wp_dagger_obsidian", "w", 135, 36),
 (2, 750, 1137, 680, 908, "wp_staff_rune", "w", -45, 44),
 (2, 1137, 1536, 680, 908, "ic_neck_rune", "i", 0, 46),
 (3, 0, 278, 0, 264, "ic_crown_jelly", "i", 0, 46),
 (3, 278, 527, 0, 264, "ic_helm_chief", "i", 0, 46),
 (3, 527, 787, 0, 264, "wp_staff_dead", "w", -45, 44),
 (3, 787, 1036, 0, 264, "ic_ring_lich", "i", 0, 44),
 (3, 1036, 1292, 0, 264, "ic_armor_guardian", "i", 0, 48),
 (3, 1292, 1536, 0, 264, "wp_jelly", "w", -45, 36),
 (3, 0, 264, 345, 572, "wp_goblin", "w", 135, 34),
 (3, 264, 548, 345, 572, "wp_bone", "w", 135, 42),
 (3, 548, 784, 345, 572, "wp_spirit", "w", 135, 36),
 (3, 784, 1027, 345, 572, "w_war1", "w", -45, 38),
 (3, 1027, 1281, 345, 572, "w_war2", "w", -45, 38),
 (3, 1281, 1536, 345, 572, "w_ass1", "w", -45, 32),
 (3, 0, 234, 680, 884, "w_ass2", "w", -45, 32),
 (3, 234, 447, 680, 884, "ic_hood_slime", "i", 0, 40),
 (3, 447, 642, 680, 884, "ic_helm_goblin", "i", 0, 40),
 (3, 642, 861, 680, 884, "ic_armor_goblin", "i", 0, 42),
 (3, 861, 1080, 680, 884, "ic_helm_skel", "i", 0, 42),
 (3, 1080, 1296, 680, 884, "ic_armor_skel", "i", 0, 44),
 (3, 1296, 1536, 680, 884, "ic_cloak_wraith", "i", 0, 44),
]
sheets = {n: np.array(Image.open(ROOT / f"assets-src/items-sheet{n}.webp").convert("RGBA")) for n in (1, 2, 3)}


def cutout(n, x0, x1, y0, y1):
    A = sheets[n][y0:y1, x0:x1].copy()
    bright = A[:, :, :3].max(2)
    bg = bright <= 30
    # 가장자리와 이어진 어두운 부분 = 배경
    lab, _ = ndimage.label(bg)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    out = np.isin(lab, list(edge))
    # 안쪽에 갇힌 아주 어두운 큰 구멍(반지 안쪽 등)도 배경
    for i, s in enumerate(ndimage.find_objects(lab)):
        if i + 1 in edge or s is None:
            continue
        reg = lab[s] == i + 1
        if reg.sum() > 400 and bright[s][reg].mean() < 14:
            out[s] |= reg
    fg = ~out
    # 이름표가 섞이지 않게: 가장 큰 덩어리 + 그 근처(반짝이 등)만
    l2, k = ndimage.label(ndimage.binary_dilation(fg, iterations=3))
    sizes = ndimage.sum(fg, l2, range(1, k + 1))
    big = int(np.argmax(sizes)) + 1
    bs = ndimage.find_objects(l2)[big - 1]
    keep = np.zeros_like(fg)
    for j, s in enumerate(ndimage.find_objects(l2)):
        near = not (s[0].start > bs[0].stop + 30 or s[0].stop < bs[0].start - 30 or s[1].start > bs[1].stop + 30 or s[1].stop < bs[1].start - 30)
        if (j + 1 == big) or (near and sizes[j] >= 20):
            keep |= l2 == j + 1
    keep &= fg
    A[:, :, 3] = np.where(keep, 255, 0)
    ys, xs = np.nonzero(keep)
    return Image.fromarray(A[ys.min():ys.max() + 1, xs.min():xs.max() + 1])


def finish(im, kind, rot, size):
    if rot:
        im = im.rotate(rot, resample=Image.BICUBIC, expand=True)
        a = np.array(im); ys, xs = np.nonzero(a[:, :, 3] > 60)
        im = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    if kind == "w":
        s = size / im.width
    else:
        s = size / max(im.width, im.height)
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    a = np.array(im); a[:, :, 3] = np.where(a[:, :, 3] >= 110, 255, 0)
    return Image.fromarray(a)


out = []
for n, x0, x1, y0, y1, name, kind, rot, size in C:
    im = finish(cutout(n, x0, x1, y0, y1), kind, rot, size)
    im.save(ROOT / f"img/{name}.png")
    out.append((name, im))
print(len(out), "개 저장")
if len(sys.argv) > 1:
    cols = 8; cw, ch = 150, 120
    pv = Image.new("RGBA", (cols * cw, ((len(out) + cols - 1) // cols) * ch), (50, 44, 40, 255))
    for i, (nm, im) in enumerate(out):
        big = im.resize((im.width * 2, im.height * 2), Image.NEAREST)
        x = (i % cols) * cw + cw // 2 - big.width // 2; y = (i // cols) * ch + 55 - big.height // 2
        pv.alpha_composite(big, (x, max(0, y)))
    pv.save(sys.argv[1])
