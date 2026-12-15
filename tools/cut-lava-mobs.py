"""용암 사냥터 몬스터 5종 시트(assets-src/lava-m1~m5-*-src.webp, 어두운 바탕 + 이름표)를 잘라 img/lv_<몬스터>_<이름>.png 로 저장.
바탕: 가장자리 색과 가까운 칸을 투명하게. 칸 상자는 손으로 정한 표(F). 상자 왼쪽·오른쪽 끝에 걸친 작은 조각(옆 칸)은 지운다.
flip=1 이면 좌우 반전(모든 몸 그림이 오른쪽 또는 정면을 보게). 크기는 몬스터마다 첫 대기 그림 높이를 H로 맞춘 배율.
몬스터: ls 용암 슬라임 · lh 불꽃 늑대 · lr 용암 바위 짐승 · lm 용암 골렘 · lw 불꽃 가고일 · lp 용암 사신(m6, 투명 바탕 → 알파로 자름)."""
from PIL import Image
import numpy as np
from scipy import ndimage
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M = {
    "ls": ("m1-slime", 40, {
        "i0": (33, 98, 180, 224), "i1": (217, 110, 360, 224), "i2": (391, 97, 538, 219), "i3": (571, 107, 720, 218),
        "m0": (769, 110, 934, 223), "m1": (951, 119, 1129, 224), "m2": (1144, 125, 1329, 223), "m3": (1349, 121, 1496, 221),
        "wind": (171, 369, 295, 485), "air": (276, 327, 395, 429), "land": (376, 372, 635, 493), "cast": (946, 376, 1093, 482),
        "hurt": (225, 628, 368, 737), "proj": (795, 858, 886, 972), "d0": (46, 882, 165, 965), "d1": (212, 906, 390, 972)}),
    "lh": ("m2-hound", 48, {
        "i0": (22, 92, 186, 242, 1), "i1": (209, 79, 370, 241, 1), "i2": (387, 80, 558, 241, 1), "i3": (575, 90, 740, 241, 1),
        "m0": (769, 107, 955, 241), "m1": (963, 102, 1134, 241), "m2": (1140, 101, 1310, 241), "m3": (1323, 97, 1523, 241),
        "wind": (15, 362, 174, 481), "dash": (575, 351, 775, 480), "cast": (793, 369, 958, 489), "fire": (1105, 375, 1330, 480),
        "hurt": (27, 599, 186, 729), "d0": (23, 847, 172, 977), "d1": (401, 871, 650, 977)}),
    "lr": ("m3-beast", 56, {
        "i0": (24, 88, 175, 225), "i1": (196, 91, 339, 225), "i2": (358, 94, 508, 226), "i3": (525, 88, 671, 225),
        "m0": (779, 93, 933, 225), "m1": (938, 89, 1090, 224), "m2": (1095, 96, 1224, 224), "m3": (1226, 101, 1371, 224),
        "wind": (169, 359, 300, 474), "dash": (613, 348, 819, 478), "cast": (990, 372, 1113, 481), "erupt": (1119, 331, 1298, 486),
        "hurt": (16, 599, 163, 725), "d0": (819, 849, 1064, 984), "d1": (591, 844, 798, 981)}),
    "lm": ("m4-golem", 72, {
        "i0": (35, 51, 158, 177), "i1": (186, 46, 311, 177), "i2": (329, 43, 455, 177), "i3": (471, 39, 600, 177),
        "m0": (799, 59, 926, 177), "m1": (932, 53, 1050, 176), "m2": (1050, 53, 1172, 177), "m3": (1172, 53, 1292, 177),
        "wind": (1023, 217, 1145, 395), "land": (1141, 278, 1336, 402), "cast": (784, 474, 909, 588), "throw": (1251, 489, 1389, 588),
        "hurt": (31, 647, 147, 773), "proj": (922, 877, 1032, 968), "boom": (1322, 866, 1519, 986), "d0": (662, 830, 882, 986), "d1": (427, 878, 654, 985)}),
    "lw": ("m5-garg", 76, {
        "i0": (26, 65, 146, 192), "i1": (154, 43, 322, 195), "i2": (452, 33, 608, 195), "i3": (608, 33, 764, 195),
        "m0": (981, 53, 1117, 195), "m1": (1120, 53, 1225, 195), "m2": (1225, 53, 1330, 193), "m3": (1120, 53, 1225, 195),
        "cast": (806, 475, 950, 596), "breath": (1076, 455, 1200, 603), "fire": (1190, 455, 1355, 603),
        "air": (278, 445, 443, 582), "land": (442, 442, 611, 602),
        "hurt": (15, 657, 171, 788), "proj": (951, 876, 1010, 944), "d0": (694, 823, 899, 990), "d1": (416, 819, 668, 991)}),
    "lp": ("m6-reaper", 70, {
        "i0": (11, 55, 168, 223), "i1": (158, 51, 312, 223), "i2": (305, 53, 455, 223), "i3": (459, 59, 596, 223),
        "m0": (622, 65, 759, 223), "m1": (754, 59, 865, 223), "m2": (871, 57, 978, 223), "m3": (990, 61, 1107, 223),
        "swing": (149, 300, 380, 475), "wind": (792, 298, 953, 474), "land": (939, 295, 1143, 481),
        "dash0": (9, 555, 242, 714), "dash": (361, 560, 613, 715), "hurt": (774, 567, 922, 719),
        "proj": (1121, 842, 1252, 925), "boom": (1408, 821, 1523, 945), "burst": (213, 840, 381, 970),
        "d0": (9, 799, 207, 964), "d1": (393, 808, 569, 959)}),
}
ALPHA = {"m6-reaper"}  # 투명 바탕 시트: 알파로 몸을 찾음
LAB = None


def cut(im, bg, box, al=None):
    x0, y0, x1, y1 = box[:4]
    a = np.asarray(im.crop((x0, y0, x1, y1))).astype(int)
    if al is not None:
        # 시트 전체에서 이어진 덩어리(조금 부풀려서) 중 이 상자 안에 가장 많은 것만: 옆 칸의 낫·불꽃 조각이 섞이지 않게
        lb = LAB[y0:y1, x0:x1]
        ids, cnt = np.unique(lb[lb > 0], return_counts=True)
        m = (al[y0:y1, x0:x1] > 40) & (lb == ids[cnt.argmax()])
    else:
        d = np.abs(a - bg).max(axis=2)
        m = d > 22
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=2))
    if n > 1:
        sz = ndimage.sum(m, lab, range(1, n + 1))
        big = sz.max()
        for i in range(1, n + 1):
            ys, xs = np.where(lab == i)
            edge = xs.min() == 0 or xs.max() == a.shape[1] - 1
            if (edge and sz[i - 1] < big * 0.35) or sz[i - 1] < 12:
                m &= lab != i
    al = np.where(m, 255, 0).astype(np.uint8)
    out = Image.fromarray(np.dstack([a.astype(np.uint8), al]), "RGBA")
    bb = out.getchannel("A").getbbox()
    out = out.crop(bb)
    if len(box) > 4 and box[4]:
        out = out.transpose(Image.FLIP_LEFT_RIGHT)
    return out


def main():
    for k, (sh, H, F) in M.items():
        src = Image.open(os.path.join(ROOT, "assets-src", "lava-%s-src.webp" % sh))
        al = np.asarray(src.convert("RGBA"))[..., 3] if sh in ALPHA else None
        global LAB
        if al is not None:
            LAB = ndimage.label(ndimage.binary_dilation(al > 40, iterations=5))[0]
        im = src.convert("RGB")
        a = np.asarray(im).astype(int)
        bg = np.median(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]), axis=0)
        sc = H / cut(im, bg, F["i0"], al).size[1]
        for name, box in F.items():
            c = cut(im, bg, box, al)
            w, h = max(2, round(c.size[0] * sc)), max(2, round(c.size[1] * sc))
            s = c.resize((w, h), Image.BOX)
            q = np.asarray(s).copy()
            q[..., 3] = np.where(q[..., 3] >= 110, 255, 0)
            Image.fromarray(q, "RGBA").save(os.path.join(ROOT, "img", "lv_%s_%s.png" % (k, name)))
        print(k, round(sc, 3), len(F))


main()
