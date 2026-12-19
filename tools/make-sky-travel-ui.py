"""여행 안내인 창의 천공의 섬 간판·LORE·ENTER (img/ui_t_{s,l,e}_sky.webp).
골렘 유적 그림(ui_t_*_gol, tools/cut-travel-ui.py)을 바탕으로: 글자 지우기 → 돌은 흰 대리석빛, 덩굴은 하늘빛, 눈은 금빛 →
간판 글자 "SKY ISLANDS"(둥근모꼴) + 기둥 밑 구름.
저장소 루트에서 실행: python3 tools/make-sky-travel-ui.py  (fontTools·opencv 필요)"""
import colorsys, io

import cv2
import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont


def font(px):
    f = TTFont('fonts/DungGeunMo.woff2')
    f.flavor = None
    b = io.BytesIO()
    f.save(b)
    b.seek(0)
    return ImageFont.truetype(b, px)


def recolor(im):
    """돌(회색) → 밝은 푸른빛 대리석, 덩굴(초록) → 하늘·흰빛, 눈(주황) → 금빛, 수정(청록) → 더 밝게."""
    A = np.array(im).astype(np.float32) / 255
    out = A.copy()
    H, W = A.shape[:2]
    for y in range(H):
        for x in range(W):
            r, g, b, a = A[y, x]
            if a == 0:
                continue
            h, l, s = colorsys.rgb_to_hls(r, g, b)
            hd = h * 360
            if s > 0.25 and 70 <= hd < 160:  # 덩굴·잎 → 하늘빛 깃털
                h2, l2, s2 = 200 / 360, min(1, 0.38 + l * 0.95), s * 0.55
            elif s > 0.3 and 160 <= hd < 200:  # 청록 수정 → 밝은 하늘색
                h2, l2, s2 = 195 / 360, min(1, l * 1.15 + 0.05), min(1, s * 1.1)
            elif s > 0.35 and (hd < 50 or hd > 340):  # 주황·빨강 눈 → 금빛
                h2, l2, s2 = 45 / 360, min(1, l * 1.1 + 0.05), s
            else:  # 돌 → 대리석(밝게, 살짝 푸르게)
                h2, l2, s2 = 212 / 360, min(0.97, 0.3 + l * 1.0), min(0.3, s * 0.4 + 0.12)
            out[y, x, :3] = colorsys.hls_to_rgb(h2, l2, s2)
    return Image.fromarray((out * 255).clip(0, 255).astype(np.uint8))


def erase_text(im, box):
    """box 안의 살구색 글자(+ 어두운 테두리)를 cv2.inpaint로 지움."""
    A = np.array(im)
    r, g, b = A[:, :, 0].astype(int), A[:, :, 1].astype(int), A[:, :, 2].astype(int)
    m = ((r - b > 40) & (r > 120)).astype(np.uint8)
    x0, y0, x1, y1 = box
    keep = np.zeros_like(m)
    keep[y0:y1, x0:x1] = 1
    m = m * keep
    m = cv2.dilate(m, np.ones((3, 3), np.uint8), iterations=3)
    rgb = cv2.inpaint(A[:, :, :3].copy(), m * 255, 4, cv2.INPAINT_TELEA)
    A[:, :, :3] = rgb
    return Image.fromarray(A)


def text_img(s, px, fill_top, fill_bot, edge):
    f = font(px)
    bb = f.getbbox(s)
    w, h = bb[2] - bb[0] + 8, bb[3] - bb[1] + 8
    m = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(m)
    d.fontmode = '1'
    d.text((4 - bb[0], 4 - bb[1]), s, font=f, fill=255)
    M = np.array(m) > 0
    M = cv2.dilate(M.astype(np.uint8), np.ones((2, 2), np.uint8)) > 0  # 조금 굵게
    O = cv2.dilate(M.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0  # 테두리
    out = np.zeros((h, w, 4), np.uint8)
    out[O] = (*edge, 255)
    ys = np.arange(h)[:, None].repeat(w, 1)
    t = np.clip((ys - 4) / max(1, h - 8), 0, 1)
    for c in range(3):
        col = fill_top[c] * (1 - t) + fill_bot[c] * t
        out[:, :, c] = np.where(M, col, out[:, :, c])
    return Image.fromarray(out)


def cloud(w, h, seed):
    """픽셀 구름 덩어리 (반 크기로 그려 NEAREST로 키움)."""
    rng = np.random.default_rng(seed)
    w2, h2 = w // 2, h // 2
    im = Image.new('RGBA', (w2, h2), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    blobs = []
    n = 5
    for i in range(n):
        cx = w2 * (0.15 + 0.7 * i / (n - 1)) + rng.uniform(-2, 2)
        r = h2 * rng.uniform(0.28, 0.42) * (1.25 if 0 < i < n - 1 else 0.9)
        blobs.append((cx, h2 - r - 1, r))
    for cx, cy, r in blobs:  # 그림자
        d.ellipse((cx - r, cy - r + 2, cx + r, cy + r + 2), fill=(150, 185, 225, 255))
    for cx, cy, r in blobs:
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(236, 246, 255, 255))
    for cx, cy, r in blobs:  # 밝은 윗면
        d.ellipse((cx - r * 0.6, cy - r * 0.85, cx + r * 0.35, cy - r * 0.1), fill=(255, 255, 255, 255))
    return im.resize((w2 * 2, h2 * 2), Image.NEAREST)


# 간판
s = Image.open('img/ui_t_s_gol.webp').convert('RGBA')
s = erase_text(s, (80, 52, 400, 108))
s = recolor(s)
ta = text_img('SKY', 48, (255, 255, 255), (150, 205, 255), (28, 46, 92))
tb = text_img('ISLANDS', 48, (255, 255, 255), (150, 205, 255), (28, 46, 92))
t = Image.new('RGBA', (ta.size[0] + tb.size[0] + 6, max(ta.size[1], tb.size[1])), (0, 0, 0, 0))
t.alpha_composite(ta, (0, 0))
t.alpha_composite(tb, (ta.size[0] + 6, 0))
t = t.resize((min(310, t.size[0]), round(t.size[1] * min(310, t.size[0]) / t.size[0])), Image.NEAREST)
s.alpha_composite(t, ((s.size[0] - t.size[0]) // 2, 80 - t.size[1] // 2))
c = Image.new('RGBA', s.size, (0, 0, 0, 0))
c.alpha_composite(cloud(110, 44, 1), (-12, s.size[1] - 44))
c.alpha_composite(cloud(110, 44, 2), (s.size[0] - 98, s.size[1] - 44))
s.alpha_composite(c)
s.save('img/ui_t_s_sky.webp', quality=92)
# LORE · ENTER (글자는 그대로, 색만)
for k in 'le':
    im = recolor(Image.open('img/ui_t_%s_gol.webp' % k).convert('RGBA'))
    im.save('img/ui_t_%s_sky.webp' % k, quality=92)
print('ok')
