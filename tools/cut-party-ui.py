#!/usr/bin/env python3
"""유저가 그려 준 파티창 디자인 시트(assets-src/party-ui-src.webp, 투명 바탕)를 잘라 img/pt_*.webp 로 저장.

- 그림 속 예시 글자·내용(검색, 빈 목록 그림, 초대 버튼, 파티원 줄, 1/5)은 지우고(inpaint) 창 틀만 남긴다 → 글자는 HTML로.
- 초대 버튼 회색(끔) 그림을 금빛으로 바꿔 켜짐 그림도 만든다.
- '파티 설정' 버튼(문 그림)은 글자를 지워 '파티 나가기' 버튼으로 쓴다.
사용: python3 tools/cut-party-ui.py   (opencv-python-headless 필요)
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = np.array(Image.open(ROOT / "assets-src/party-ui-src.webp").convert("RGBA"))
OUT = ROOT / "img"


def erase(img, rects, mode="detect", th=26, grow=5):
    """rects 안의 내용을 지운다. detect = 주변 바탕(큰 메디안)과 색이 다른 곳만, rect = 사각형 전체."""
    rgb = np.ascontiguousarray(img[:, :, :3])
    mask = np.zeros(rgb.shape[:2], np.uint8)
    for x0, y0, x1, y1 in rects:
        if mode == "rect":
            mask[y0:y1, x0:x1] = 255
            continue
        sub = rgb[y0:y1, x0:x1]
        bg = cv2.medianBlur(sub, 61)
        d = np.abs(sub.astype(int) - bg.astype(int)).sum(2)
        m = (d > th).astype(np.uint8) * 255
        m = cv2.dilate(m, np.ones((grow, grow), np.uint8))
        mask[y0:y1, x0:x1] = np.maximum(mask[y0:y1, x0:x1], m)
    out = cv2.inpaint(rgb, mask, 9, cv2.INPAINT_TELEA)
    res = img.copy()
    res[:, :, :3] = out
    return res


def smooth(img, rects):
    """사각형을 네 변 색으로 부드럽게 채운다(Coons 보간). 양피지처럼 은은한 바탕에서 큰 그림을 지울 때."""
    res = img.copy()
    for x0, y0, x1, y1 in rects:
        a = img.astype(float)
        T, B = a[y0, x0:x1, :3], a[y1 - 1, x0:x1, :3]
        L, R = a[y0:y1, x0, :3], a[y0:y1, x1 - 1, :3]
        h, w = y1 - y0, x1 - x0
        v = np.linspace(0, 1, h)[:, None, None]
        u = np.linspace(0, 1, w)[None, :, None]
        c00, c10, c01, c11 = a[y0, x0, :3], a[y0, x1 - 1, :3], a[y1 - 1, x0, :3], a[y1 - 1, x1 - 1, :3]
        f = (1 - v) * T[None] + v * B[None] + (1 - u) * L[:, None] + u * R[:, None]
        f -= (1 - u) * (1 - v) * c00 + u * (1 - v) * c10 + (1 - u) * v * c01 + u * v * c11
        res[y0:y1, x0:x1, :3] = f.clip(0, 255).astype(np.uint8)
    return res


def unbg(a, tol=40):
    """가장자리에서 이어진 바탕색(양피지)을 투명하게."""
    a = a.copy()
    h, w = a.shape[:2]
    rgb = np.ascontiguousarray(a[:, :, :3])
    mask = np.zeros((h + 2, w + 2), np.uint8)
    flags = 4 | cv2.FLOODFILL_MASK_ONLY | cv2.FLOODFILL_FIXED_RANGE | (255 << 8)
    for x, y in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        cv2.floodFill(rgb, mask, (x, y), 0, (tol,) * 3, (tol,) * 3, flags)
    a[mask[1:-1, 1:-1] > 0, 3] = 0
    return a


def ink(a, col):
    """양피지 위 옅은 그림 → 한 색 + 진하기만큼 불투명."""
    rgb = a[:, :, :3].astype(float)
    bg = np.median(np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]]), 0)
    d = np.abs(rgb - bg).sum(2)
    out = np.zeros_like(a)
    out[:, :, :3] = col
    out[:, :, 3] = (d / d.max() * 255 * 1.15).clip(0, 255).astype(np.uint8)
    return out


def crop(img, x0, y0, x1, y1):
    return img[y0:y1, x0:x1]


def save(a, name, scale=0.75):
    im = Image.fromarray(a)
    if scale != 1:
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    im.save(OUT / name, quality=92, method=6)
    print(name, im.size)


# 큰 창 (시트 7..713 × 2..889)
main = SRC.copy()
main = erase(main, [(85, 172, 588, 224)])  # 검색 글자
main = smooth(main, [(205, 395, 545, 600)])  # 빈 목록 그림 + 글자
main = smooth(main, [(394, 760, 667, 856)])  # 초대 버튼
save(crop(main, 7, 2, 713, 889), "pt_main.webp")

# 파티원 창 (738..1194 × 138..849)
mem = SRC.copy()
mem = smooth(mem, [(1064, 192, 1130, 230)])  # 1/5
mem = erase(mem, [(775, 270, 1160, 570)])  # 파티원 줄
save(crop(mem, 738, 138, 1194, 849), "pt_mem.webp")

# 초대 버튼: 끔(회색) · 켬(금빛)
inv = unbg(crop(SRC, 398, 766, 666, 852))
save(inv, "pt_inv_off.webp")
on = inv.copy()
hsv = cv2.cvtColor(np.ascontiguousarray(on[:, :, :3]), cv2.COLOR_RGB2HSV)
grey = hsv[:, :, 1] < 60
lum = hsv[:, :, 2].astype(float) / 255
# 어두운 갈색 → 주황 → 밝은 금빛 (밝은 글자·사람 그림은 거의 흰색으로 남김)
stops = np.array([[40, 20, 8], [150, 80, 20], [226, 150, 50], [255, 214, 120], [255, 246, 220]], float)
pos = np.clip(lum, 0, 1) * (len(stops) - 1)
i0 = np.floor(pos).astype(int).clip(0, len(stops) - 2)
f = (pos - i0)[..., None]
col = stops[i0] * (1 - f) + stops[i0 + 1] * f
rgb = on[:, :, :3].astype(float)
rgb[grey] = col[grey]
on[:, :, :3] = rgb.clip(0, 255).astype(np.uint8)
save(on, "pt_inv_on.webp")

# 닫기 버튼 (오른쪽 줄: 빨강 · 진한 빨강(누름) )
save(crop(SRC, 1225, 140, 1308, 223), "pt_x.webp")
save(crop(SRC, 1226, 241, 1307, 319), "pt_x_h.webp")
# 빈 목록 그림(사람 셋 + 월계수), 파티장 별, 빈 자리 사람
save(ink(crop(SRC, 250, 405, 495, 535), (150, 110, 70)), "pt_empty.webp")
save(unbg(crop(SRC, 788, 282, 830, 320)), "pt_star.webp")
save(ink(crop(SRC, 798, 346, 836, 390), (150, 110, 70)), "pt_slot.webp")
# 파티 버튼(육각 사람 그림). 왕관·깃발·긴 띠·탭 버튼 등 나머지 조각은 아직 안 씀
save(crop(SRC, 751, 896, 841, 1006), "pt_btn.webp")
# 파티 나가기 버튼 = '파티 설정' 버튼(문 그림)에서 글자를 지움
lv = erase(SRC.copy(), [(598, 935, 700, 978)], th=40)
save(crop(lv, 503, 914, 737, 1000), "pt_leave.webp")
