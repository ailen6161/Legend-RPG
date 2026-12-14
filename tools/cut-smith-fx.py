"""대장간 강화 연출 그림 자르기.
원본 assets-src/smith-fx-src.png (밝은 배경 + 회색 테두리 상자 4개)에서
망치 · 불꽃 · "강화 성공" · "강화 실패"를 잘라 배경을 투명하게 만든 뒤 img/sm_*.webp로 저장한다.
실행: python3 tools/cut-smith-fx.py
"""
from collections import deque
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "assets-src" / "smith-fx-src.png"
# 상자 안쪽(테두리 제외) 좌표: 이름, (왼, 위, 오른, 아래)
BOX = [
    ("sm_hammer", (308, 50, 677, 434)),
    ("sm_spark", (730, 50, 1122, 434)),
    ("sm_ok", (50, 496, 675, 716)),
    ("sm_fail", (730, 496, 1357, 716)),
]
# 원본 오른쪽 아래의 흐린 워터마크 자국: 이름 → 원본 좌표 사각형 (지움)
ERASE = {"sm_fail": [(1250, 600, 1300, 690)]}
TOL = 26  # 배경색과 이만큼 가까우면 배경
BG = (244, 243, 239)  # 원본 배경색


def clear_bg(im):
    """가장자리에서 이어진 밝은 배경만 지운다 (그림 안쪽의 밝은 빛은 남김)."""
    im = im.convert("RGBA")
    w, h = im.size
    px = im.load()
    bg = BG

    def near(c):
        # 배경(밝은 미색) 또는 상자 테두리(밝은 회갈색, 채도 낮음)
        if sum(abs(c[i] - bg[i]) for i in range(3)) <= TOL:
            return True
        return min(c[:3]) > 150 and max(c[:3]) - min(c[:3]) < 28

    seen = bytearray(w * h)
    q = deque()
    for x in range(w):
        q.append((x, 0))
        q.append((x, h - 1))
    for y in range(h):
        q.append((0, y))
        q.append((w - 1, y))
    while q:
        x, y = q.popleft()
        i = y * w + x
        if seen[i]:
            continue
        seen[i] = 1
        if not near(px[x, y]):
            continue
        px[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx]:
                q.append((nx, ny))
    # 남은 테두리 회색 줄(상자 선) 정리: 배경과 비슷한 회색이 가장자리 4px 안에 있으면 지움
    for y in range(h):
        for x in range(w):
            if (x < 4 or y < 4 or x >= w - 4 or y >= h - 4) and px[x, y][3]:
                c = px[x, y]
                if max(c[:3]) - min(c[:3]) < 20 and c[0] > 150:
                    px[x, y] = (0, 0, 0, 0)
    return im.crop(im.getbbox())


def main():
    src = Image.open(SRC)
    for name, box in BOX:
        part = src.convert("RGBA").crop(box)
        for ex in ERASE.get(name, []):
            l, t, r, b = ex[0] - box[0], ex[1] - box[1], ex[2] - box[0], ex[3] - box[1]
            part.paste(BG + (255,), (l, t, r, b))
        out = clear_bg(part)
        dst = ROOT / "img" / (name + ".webp")
        out.save(dst, "WEBP", lossless=True)
        print(dst.relative_to(ROOT), out.size)


if __name__ == "__main__":
    main()
