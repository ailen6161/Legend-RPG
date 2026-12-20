"""새 산 사냥터 3곳 장비·재료 그림 (유저 그림 2026.12.20, assets-src/items-z26-mtn3-src.webp, 투명 바탕)
 세 묶음(왼쪽부터 바위 멧돼지 mw · 산양 수인 mk · 서리 거미 ms), 맨 위 간판 그림 셋은 안 씀(유저 "위에 3개는 쓰지마").
 둘째 줄: 대검 · 단검 · 지팡이 · (지팡이 하나 더, 홀을 없애서 안 씀) · 활 / 셋째 줄: 투구 · 갑옷 · 장화 · 반지 · 목걸이 / 넷째 줄: 재료 1~3
 자르기·저장은 cut-df-items.py 함수를 그대로 씀. 미리보기: DF_PREV=파일.png"""
import os, importlib.util
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("cdi", os.path.join(ROOT, "tools", "cut-df-items.py"))
cdi = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cdi)

KEYS = ["mw", "mk", "ms"]


def main():
    im = cdi.load("items-z26-mtn3-src.webp")
    prev = []
    for gi, k in enumerate(KEYS):
        bs, lab = cdi.blobs(im, 1 if k == "ms" else 2)  # 서리 거미 반지·목걸이는 2px 불리면 붙음
        bs = [b for b in bs if (b[1] + b[3]) / 2 > 320]  # 간판 줄 빼기
        g = [b for b in bs if gi * 512 <= (b[0] + b[2]) / 2 < (gi + 1) * 512]
        row = lambda y0, y1: sorted([b for b in g if y0 <= (b[1] + b[3]) / 2 < y1], key=lambda b: b[0])
        W, A, M = row(320, 585), row(585, 770), row(770, 1000)
        assert (len(W), len(A), len(M)) == (5, 5, 3), (k, len(W), len(A), len(M))
        for nm, b, kind in zip(["sword", "dagger", "staff", None, "bow"], W, ["bl", "bl", "bl", None, "bow"]):
            if nm:
                prev.append(cdi.save_weapon(cdi.piece(im, lab, b), k + "_" + nm, kind))
        for nm, b in zip(["head", "body", "feet", "ring", "neck"], A):
            prev.append(cdi.save_icon(cdi.piece(im, lab, b), "ic_" + k + "_" + nm))
        for j, b in enumerate(M):
            prev.append(cdi.save_icon(cdi.piece(im, lab, b), "ic_" + k + "_m" + str(j + 1)))
    if os.environ.get("DF_PREV"):
        S = 72
        sheet = Image.new("RGBA", (S * 12, S * 3), (205, 180, 140, 255))
        for i, p in enumerate(prev):
            q = min(S / p.width, S / p.height, 1.6)
            pp = p.resize((max(1, int(p.width * q)), max(1, int(p.height * q))), Image.NEAREST)
            sheet.alpha_composite(pp, ((i % 12) * S + (S - pp.width) // 2, (i // 12) * S + (S - pp.height) // 2))
        sheet.save(os.environ["DF_PREV"])
    print("ok", len(prev))


if __name__ == "__main__":
    main()
