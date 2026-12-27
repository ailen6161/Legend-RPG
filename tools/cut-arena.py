"""결투장 그림: assets-src/arena-src.webp(유저가 준 결투장 전체 그림) → assets-src/arena-bg-src.webp,
assets-src/arena-tiles-src.webp(결투장 타일·장식 시트)에서 광장 입구 원판(검은 돌 · 교차한 칼) → img/arena_pad.png"""
from PIL import Image
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, *p)


def main():
    bg = Image.open(A("assets-src", "arena-src.webp")).convert("RGB")
    bg.save(A("assets-src", "arena-bg-src.webp"), quality=90, method=6)
    sh = Image.open(A("assets-src", "arena-tiles-src.webp")).convert("RGBA")
    pad = sh.crop((440, 465, 655, 680))
    bb = pad.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()
    pad = pad.crop(bb)
    w = 92
    pad = pad.resize((w, round(pad.height * w / pad.width)), Image.LANCZOS)
    pad.save(A("img", "arena_pad.png"))
    print("bg", bg.size, "pad", pad.size)


if __name__ == "__main__":
    main()
