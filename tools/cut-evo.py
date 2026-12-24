#!/usr/bin/env python3
"""직업 진화 캐릭터 (유저 그림 2026.12.24 assets-src/evo-<직업>-char-src.webp, 4칸 × 3줄: 앞 · 뒤 · 오른쪽 옆, 칸 = 서기 · 숨쉬기 · 걷기 · 걷기)
→ img/ch_<직업>e_<프레임>.png (프레임 이름은 cut-chars.py와 같음 + front3 · back3 = 반대쪽 발).
유저 "좀 너무 성숙해짐. 게임에 넣을 때 몸 좀만 줄여서 좀 귀엽게" → 턱(CHIN) 아래만 세로 VS · 가로 HS로 줄이고 머리는 그대로, 그 다음 모든 자세를 같은 키(HT)로."""
import os, sys
import numpy as np, cv2
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHIN = {"war": .46, "grd": .47, "arc": .47, "mag": .5, "hea": .5, "ass": .49, "nec": .545}
HT = {"war": 46, "grd": 50, "arc": 45, "mag": 48, "hea": 47, "ass": 44, "nec": 50}  # 원래 직업보다 1~5px 큼(모자 · 왕관 · 불꽃)
VS, HS = .74, .84
FR = ["front", None, "front2", "front3", "back", None, "back2", "back3", "right", None, "right_w1", "right_w2"]


def chibi(t, chin):
    a = np.array(t).astype(np.float32)
    a[..., :3] *= a[..., 3:] / 255
    H, W = a.shape[:2]
    c = int(H * chin)
    H2 = c + int(round((H - c) * VS))
    al = a[..., 3] > 100
    cols = np.where(al[c - 6 : c + 6].any(0))[0]
    cx = (cols[0] + cols[-1]) / 2
    foot = np.where(al[int(H * .96) :].any(0))[0]
    fx = (foot[0] + foot[-1]) / 2
    yy, xx = np.mgrid[0:H2, 0:W].astype(np.float32)
    k = np.clip((yy - c) / (H2 * .2), 0, 1)
    k = k * k * (3 - 2 * k)
    s = 1 - (1 - HS) * k  # 턱 아래로 서서히 가늘게 (이음매가 안 보이게)
    mid = cx * .5 + fx * .5
    sx = mid + (xx - mid) / s
    sy = np.where(yy < c, yy, c + (yy - c) / VS)
    o = cv2.remap(a, sx.astype("f4"), sy.astype("f4"), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    return o


def small(o, ht):
    ys, xs = np.where(o[..., 3] > 100)
    o = o[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    H, W = o.shape[:2]
    w = max(1, round(W * ht / H))
    b = cv2.resize(o, (w, ht), interpolation=cv2.INTER_AREA)
    al = b[..., 3:]
    rgb = np.where(al > 1, b[..., :3] * 255 / np.maximum(al, 1), 0)
    im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.where(al[..., 0] > 105, 255, 0)]).astype("u1"), "RGBA")
    # 줄이면서 흐려진 눈 · 무늬를 조금 또렷하게
    sh = np.array(im.convert("RGB").filter(ImageFilter.UnsharpMask(1.0, 70, 2)))
    return Image.fromarray(np.dstack([sh, np.array(im)[..., 3]]), "RGBA")


def head(t):
    x = np.where((np.array(t)[: int(t.size[1] * .4), :, 3] > 0).any(0))[0]
    return (x[0] + x[-1] + 1) / 2 - t.size[0] / 2


def shift(t, d):
    """머리가 d만큼 오른쪽에 오게 한쪽을 투명하게 늘림 (게임은 그림 가운데를 맞춤)"""
    d = int(round(2 * d))
    if not d:
        return t
    o = Image.new("RGBA", (t.size[0] + abs(d), t.size[1]))
    o.paste(t, (max(0, d), 0))
    return o


for j in sys.argv[1:] or list(CHIN):
    im = Image.open("%s/assets-src/evo-%s-char-src.webp" % (ROOT, j)).convert("RGBA")
    a = np.array(im)
    n, lab, st, _ = cv2.connectedComponentsWithStats((a[..., 3] > 140).astype("u1"), 8)
    bs = [(i, tuple(st[i][:4])) for i in range(1, n) if st[i][4] > 3000]
    bs.sort(key=lambda b: ((b[1][1] + b[1][3] // 2) // (im.size[1] // 3), b[1][0]))
    assert len(bs) == 12, (j, len(bs))
    out = {}
    for f, (i, (x, y, w, h)) in zip(FR, bs):
        if not f:
            continue
        sub = a[y : y + h, x : x + w].copy()
        sub[cv2.dilate((lab[y : y + h, x : x + w] == i).astype("u1"), np.ones((5, 5), "u1")) == 0] = 0
        out[f] = small(chibi(Image.fromarray(sub), CHIN[j]), HT[j])
    for f in out:  # 선 자세의 머리는 그림 가운데로, 걷는 자세는 선 자세와 같은 자리로
        b = f.split("_")[0].rstrip("23")
        out[f] = shift(out[f], -head(out[f]) * (.5 if b == "right" else 1))
    for f in [k for k in out if k.startswith("right")]:
        out["left" + f[5:]] = out[f].transpose(Image.FLIP_LEFT_RIGHT)
    for f, t in out.items():
        t.save("%s/img/ch_%se_%s.png" % (ROOT, j, f), optimize=True)
    print(j, {k: t.size for k, t in out.items() if k in ("front", "back", "right", "right_w2")})
