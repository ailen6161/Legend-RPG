#!/usr/bin/env python3
"""새 캐릭터 시트(assets-src/char-<직업>-src.webp, 유저 그림 2026.12.20)에서 걷기 프레임을 잘라
img/ch_<직업>_<프레임>.png 로 저장한다.
시트 왼쪽 = 캐릭터 프레임(알파 덩어리), 오른쪽 = 스킬 이펙트(3차 전직용, 여기서는 안 씀).
덩어리 번호는 위→아래 줄, 왼→오 순서 (DEBUG=폴더 를 주면 번호 붙은 미리보기 저장).
마법사·암살자 시트에는 뒷모습이 없어 앞모습을 같이 씀."""
import os, sys
import numpy as np, cv2
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets-src", "char-%s-src.webp")
OUT = os.path.join(ROOT, "img")
XMAX = {"war": 800, "arc": 600, "hea": 600, "mag": 600, "ass": 780, "nec": 690, "grd": 9999}  # 프레임 영역 오른쪽 끝(1125/1536 시트 기준)
K = 0.44  # 게임 픽셀 / 1125 시트 픽셀 → 키 약 40~45px
# 프레임: 덩어리 번호, 음수면 좌우 반전 (side = 오른쪽을 보는 그림이면 right, 왼쪽이면 left)
F = {
    "war": dict(front=0, front2=2, back=6, back2=8, right=12, right_w1=13, right_w2=15),
    "arc": dict(front=0, front2=2, back=7, back2=9, right=12, right_w1=13, right_w2=15),
    "hea": dict(front=0, front2=2, back=5, back2=11, right=12, right_w1=13, right_w2=15),
    "mag": dict(front=0, front2=2, back=0, back2=2, right=7, right_w1=13, right_w2=15),
    "ass": dict(front=0, front2=2, back=0, back2=2, left=22, left_w1=23, left_w2=25),
    "nec": dict(front=0, front2=1, back=2, back2=3, right=4, right_w1=10, right_w2=12),  # 네크로맨서 (유저 그림 2026.12.21, 옆모습은 오른쪽을 봄 — 처음 left로 잡아 문워크)
    # 수호기사 (유저 그림 2026.12.22, 4칸×3줄): front3·back3 = 반대쪽 발
    "grd": dict(front=0, front2=2, front3=3, back=4, back2=6, back3=7, right=8, right_w1=10, right_w2=11),
}
KJ = {"grd": 48 / 253 * 1536 / 1125}  # 시트에 크게 그려진 직업의 배율 (앞모습 253px → 48px, 묶은 머리 포함)
# 직업마다 모든 프레임의 키(px): 시트에 자세마다 크기가 다르게 그려져 있어서(검사 옆모습 38 · 앞모습 44 등) 움직이면 몸이 커졌다 작아졌음
# (유저 2026.12.21 네크로맨서, 2026.12.23 "검사도 … 다른 직업도 그런 게 있는지 봐줘")
HT = {"war": 44, "arc": 42, "hea": 39, "ass": 41, "mag": 45, "nec": 45, "grd": 49}
OPP = {"right": "left", "left": "right"}


def blobs(j):
    im = Image.open(SRC % j).convert("RGBA")
    a = np.array(im)
    m = (a[:, :, 3] > 140).astype(np.uint8)
    m[:, XMAX[j]:] = 0
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    bs = [(i, tuple(st[i][:4])) for i in range(1, n) if st[i][4] > 800]
    bs.sort(key=lambda b: (b[1][1] // 60, b[1][0]))
    return im, a, lab, bs


def cut(im, a, lab, b, ht=0, kk=K):
    li, (x, y, w, h) = b
    sub = a[y : y + h, x : x + w].copy()
    k = cv2.dilate((lab[y : y + h, x : x + w] == li).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    sub[~k] = 0
    s = ht / h if ht else kk * 1125 / im.size[0]
    W, H = max(1, round(w * s)), max(1, round(h * s))
    f = sub.astype(np.float32)
    pre = np.dstack([f[:, :, :3] * f[:, :, 3:] / 255, f[:, :, 3]]).astype(np.uint8)
    sm = np.array(Image.fromarray(pre, "RGBA").resize((W, H), Image.BOX)).astype(np.float32)
    al = sm[:, :, 3]
    rgb = np.where(al[:, :, None] > 0, sm[:, :, :3] * 255 / np.maximum(al[:, :, None], 1), 0)
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.where(al > 110, 255, 0)]).astype(np.uint8), "RGBA")


def head(t):
    """머리(위 40%) 가운데가 그림 가운데에서 얼마나 벗어났나"""
    a = np.array(t)[: int(t.size[1] * 0.4), :, 3] > 0
    x = np.where(a.any(0))[0]
    return (x[0] + x[-1] + 1) / 2 - t.size[0] / 2


def steady(t, base):
    """걷는 프레임의 머리가 선 자세(base)와 같은 자리에 오게 한쪽을 투명하게 늘림 (게임은 그림 가운데를 맞춤)"""
    d = int(round(2 * (head(base) - head(t))))
    if not d:
        return t
    o = Image.new("RGBA", (t.size[0] + abs(d), t.size[1]))
    o.paste(t, (max(0, d), 0))
    return o


def main():
    dbg = os.environ.get("DEBUG")
    for j in sys.argv[1:] or list(F):
        im, a, lab, bs = blobs(j)
        out = {}
        for k, i in F[j].items():
            out[k] = cut(im, a, lab, bs[i], HT.get(j, 0), KJ.get(j, K))
        for k in list(out):
            base = k.split("_")[0].rstrip("23")
            if base != k:
                out[k] = steady(out[k], out[base])
        for k in list(out):
            side = k.split("_")[0]
            if side in OPP:
                out[OPP[side] + k[len(side):]] = out[k].transpose(Image.FLIP_LEFT_RIGHT)
        for k, t in out.items():
            t.save(os.path.join(OUT, "ch_%s_%s.png" % (j, k)))
        print(j, {k: t.size for k, t in out.items() if k in ("front", "right", "back")})
        if dbg:
            pv = Image.new("RGBA", (len(bs) * 50, 60), (90, 120, 90, 255))
            d = ImageDraw.Draw(pv)
            for n, b in enumerate(bs):
                t = cut(im, a, lab, b)
                pv.alpha_composite(t, (n * 50, 58 - t.size[1]))
                d.text((n * 50, 0), str(n), fill=(255, 255, 0, 255))
            pv.save(os.path.join(dbg, "ch_%s.png" % j))


if __name__ == "__main__":
    main()
