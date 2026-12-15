"""결투장 대기실 그림: assets-src/arena-tiles-src.webp(유저가 준 결투장 타일·장식 시트) 조각을 붙여 img/arena_lobby.webp를 만든다.
유저 요청 "결투장 전체 쓰고 기다리는 거는 따로 만들어줘" → 결투는 결투장 그림 전체에서, 기다리는 곳은 이 대기실.
조각 위치(SRC)는 시트 속 상자. 장식 충돌 상자는 js/duel.js의 DW_SOLID와 맞춰 둔다(아래 SOLID를 출력)."""
from PIL import Image
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, *p)

W, H = 1088, 768  # 대기실 크기 (월드 px)
FX0, FY0, FX1, FY1 = 64, 160, 1024, 736  # 바닥 (96px 타일 10×6)
S = 0.5  # 장식 배율

SRC = {
    "tile": (655, 28, 848, 230),  # 금 십자 바닥
    "tile2": (240, 29, 436, 233),  # 마름모 바닥
    "rug": (656, 253, 848, 453),  # 가운데 파란 백합 깔개
    "dark": (656, 471, 849, 672),  # 양옆 벽 (어두운 돌)
    "wall": (1310, 27, 1509, 110),  # 위쪽 돌담
    "rail": (891, 28, 1082, 112),  # 아래쪽 난간
    "statue": (1273, 336, 1381, 563),
    "statue2": (1406, 336, 1507, 565),
    "bench": (28, 681, 246, 822),
    "bench2": (514, 687, 737, 829),
    "stairs": (45, 836, 275, 992),
    "bstand": (1329, 599, 1407, 782),
    "fire": (908, 734, 959, 836),
    "bn_blue": (951, 229, 1019, 379),
    "bn_lion": (1095, 226, 1158, 379),
    "bn_black": (1177, 235, 1234, 371),
    "bn_white": (1249, 228, 1300, 371),
    "crates": (539, 882, 782, 1000),
    "dummy": (1148, 865, 1213, 998),
    "sign": (1058, 866, 1135, 997),
    "rope": (1151, 651, 1307, 738),
    "rope2": (894, 665, 1008, 725),
}


def piece(sh, k, sc=S):
    p = sh.crop(SRC[k])
    bb = p.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()
    p = p.crop(bb)
    return p.resize((max(1, round(p.width * sc)), max(1, round(p.height * sc))), Image.LANCZOS)


SOLID = []


def put(img, p, x, y, solid=None):
    """p의 아래 가운데를 (x, y)에. solid = (왼, 위, 오른, 아래) 여백 비율로 충돌 상자"""
    l, t = round(x - p.width / 2), round(y - p.height)
    img.alpha_composite(p, (l, t))
    if solid:
        a, b, c, d = solid
        SOLID.append((l + round(p.width * a), t + round(p.height * b), round(p.width * (1 - a - c)), round(p.height * (1 - b - d))))


def main():
    sh = Image.open(A("assets-src", "arena-tiles-src.webp")).convert("RGBA")
    img = Image.new("RGBA", (W, H), (28, 24, 20, 255))
    tile = piece(sh, "tile", 1).resize((96, 96), Image.LANCZOS)
    tile2 = piece(sh, "tile2", 1).resize((96, 96), Image.LANCZOS)
    for ty in range((FY1 - FY0) // 96):
        for tx in range((FX1 - FX0) // 96):
            img.alpha_composite(tile if (tx + ty) % 2 == 0 else tile2, (FX0 + tx * 96, FY0 + ty * 96))
    rug = piece(sh, "rug", 1).resize((192, 192), Image.LANCZOS)
    img.alpha_composite(rug, ((W - 192) // 2, FY0 + 96 + 48))
    # 양옆 벽: 어두운 돌 64px
    dark = piece(sh, "dark", 1).resize((64, 64), Image.LANCZOS)
    for y in range(64, H, 64):
        img.alpha_composite(dark, (0, y))
        img.alpha_composite(dark, (W - 64, y))
    # 위쪽 돌담 두 줄 + 깃발
    wall = piece(sh, "wall", 0.5)
    x = FX0 - 20
    while x < FX1 + 20:
        img.alpha_composite(wall, (x, FY0 - wall.height * 2))
        img.alpha_composite(wall, (x, FY0 - wall.height))
        x += wall.width - 6
    for i, k in enumerate(["bn_lion", "bn_blue", "bn_black", "bn_white", "bn_blue", "bn_lion"]):
        bx = [150, 300, 420, 668, 788, 938][i]
        put(img, piece(sh, k, 0.42), bx, FY0 - 6)
    # 위 가운데: 결투장 들어가는 계단 (결투가 시작되면 자동으로 들어감)
    put(img, piece(sh, "stairs", 0.62), W // 2, FY0 + 64, (0.02, 0.05, 0.02, 0.0))
    put(img, piece(sh, "bstand", 0.5), W // 2 - 100, FY0 + 60, (0.3, 0.8, 0.3, 0.0))
    put(img, piece(sh, "bstand", 0.5), W // 2 + 100, FY0 + 60, (0.3, 0.8, 0.3, 0.0))
    # 구석 석상 · 화로
    put(img, piece(sh, "statue", 0.55), FX0 + 52, FY0 + 92, (0.12, 0.62, 0.12, 0.0))
    put(img, piece(sh, "statue2", 0.55), FX1 - 52, FY0 + 92, (0.12, 0.62, 0.12, 0.0))
    for fx in (FX0 + 150, FX1 - 150, FX0 + 300, FX1 - 300):
        put(img, piece(sh, "fire", 0.5), fx, FY0 + 34, (0.15, 0.55, 0.15, 0.0))
    # 양옆 관람석(앉아서 기다리는 곳)
    for y in (FY0 + 250, FY0 + 430):
        put(img, piece(sh, "bench", 0.5), FX0 + 62, y, (0.04, 0.3, 0.04, 0.05))
        put(img, piece(sh, "bench2", 0.5), FX1 - 62, y, (0.04, 0.3, 0.04, 0.05))
    # 아래 왼쪽 상자·허수아비, 아래 오른쪽 줄 울타리·안내판
    put(img, piece(sh, "crates", 0.45), FX0 + 220, FY1 - 18, (0.05, 0.35, 0.05, 0.05))
    put(img, piece(sh, "dummy", 0.5), FX0 + 330, FY1 - 30, (0.25, 0.7, 0.25, 0.0))
    put(img, piece(sh, "rope", 0.5), FX1 - 230, FY1 - 26, (0.03, 0.6, 0.03, 0.0))
    put(img, piece(sh, "sign", 0.5), FX1 - 330, FY1 - 30, (0.3, 0.75, 0.3, 0.0))
    # 아래 난간 (가운데는 광장으로 나가는 길로 비움)
    rail = piece(sh, "rail", 0.5)
    x = FX0 - 10
    while x < FX1 + 10:
        if not (W // 2 - 110 < x + rail.width / 2 < W // 2 + 110):
            img.alpha_composite(rail, (x, FY1 - rail.height + 30))
        x += rail.width - 6
    img.convert("RGB").save(A("img", "arena_lobby.webp"), quality=90, method=6)
    print("size", img.size)
    print("DW_SOLID", [list(s) for s in SOLID])


if __name__ == "__main__":
    main()
