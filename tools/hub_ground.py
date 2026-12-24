"""마을 광장 바깥 풀밭을 새로 깔고 나무·덤불을 통째로 다시 심는다 (build-hub-forks.py가 씀).
유저 2026.12.24 "이런 부분 나무 짤리고 부자연 스러움": 예전에는 갈림길 자리를 네모난 풀로 덮어서 나무가 잘리고 네모 자국이 남았다.
재료(assets-src/hub-parts/, assets-src/hubbg-orig.webp에서 떼어 냄):
  tiles.png    풀 타일 56px 3장 (밝은 풀 · 어두운 풀 · 풀숲)
  sprites.png  나무 · 빨간 열매 덤불 · 꽃 덤불 · 묘목 · 긴 풀 (투명 바탕), objs.json = 자리와 원본에서의 위치
  struct.png   풀이 아닌 곳(길·물·광장·말뚝)"""
from PIL import Image, ImageFilter
import json, os
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HP = lambda n: os.path.join(ROOT, "assets-src", "hub-parts", n)
C = 56


def _noise(rnd, h, w, s):
    """부드러운 얼룩 (값의 흩어짐 1)"""
    im = Image.fromarray(rnd.standard_normal((h // s + 4, w // s + 4)).astype(np.float32))
    a = np.asarray(im.resize(((w // s + 4) * s, (h // s + 4) * s), Image.BICUBIC))[s : s + h, s : s + w]
    return (a - a.mean()) / a.std()


def ground(w, h, seed=11):
    """네모 칸이 안 보이는 풀밭: 밝은 풀 바탕 + 물결 모양으로 번진 어두운 풀 · 풀숲. 경계는 2px 점으로 흩뜨림"""
    rnd = np.random.default_rng(seed)
    t = np.asarray(Image.open(HP("tiles.png")).convert("RGB")).astype(np.float32)
    T = [t[:, i * C : i * C + C] for i in range(3)]
    f = []
    for k in range(3):
        a = np.zeros((h + C, w + C, 3), np.float32)
        for y in range(0, h, C):
            for x in range(0, w, C):
                q = T[k]
                if rnd.random() < 0.5:
                    q = q[:, ::-1]
                a[y : y + C, x : x + C] = q
        f.append(a[:h, :w])
    lt, dk, tf = f
    # 풀숲 타일은 바탕색이 밝은 풀과 달라서 잎만 떼어 얹는다
    base = np.median(tf.reshape(-1, 3), 0)
    leaf = np.abs(tf - base).mean(2) > 11
    hh, ww = h // 2 + 1, w // 2 + 1
    up = lambda a: np.repeat(np.repeat(a, 2, 0), 2, 1)[:h, :w]
    n1 = _noise(rnd, hh, ww, 58) * 0.8 + _noise(rnd, hh, ww, 21) * 0.45 + _noise(rnd, hh, ww, 7) * 0.14
    dit = rnd.random((hh, ww)) * 0.22
    k = up(np.clip((n1 + dit - 0.42) / 0.5, 0, 1))
    k = np.round(k * 3) / 3  # 세 단계로만 어두워짐 (도트 느낌)
    out = lt + (dk - lt) * k[..., None]
    n2 = _noise(rnd, hh, ww, 34) + _noise(rnd, hh, ww, 9) * 0.35
    m = up(n2 + rnd.random((hh, ww)) * 0.1 > 0.95) & leaf
    out[m] = tf[m]
    return out


POSTS = [(830, 84), (970, 84), (88, 1085), (1708, 1085), (1708, 1224), (830, 1984), (970, 1984)]  # 길가 말뚝 (가운데 x, 위 y)


def posts(im, orig):
    """말뚝 7개를 깨끗한 하나(남쪽 길 오른쪽)로 다시 세움"""
    b = (957, 1980, 984, 2073)
    a = np.asarray(orig.crop(b)).astype(int)
    s = (a[..., 0] > a[..., 1] + 4) | (a.sum(2) < 150) | ((np.ptp(a, axis=2) < 26) & (np.arange(a.shape[0])[:, None] > 72))
    m = Image.fromarray((s * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
    c = orig.crop(b)
    for x, y in POSTS:
        im.paste(c, (x - 13, y - 4), m)


def objects():
    sh = np.asarray(Image.open(HP("sprites.png")).convert("RGBA"))
    J = json.load(open(HP("objs.json")))
    SP = {}
    L = []
    for k, v in J.items():
        x, y, w, h = v["box"]
        SP[k] = sh[y : y + h, x : x + w]
        L += [[k, a[0], a[1]] for a in v["at"]]
    return SP, L


# 나무 밑 그림자: (발에서 가로 반지름, 세로 반지름, 진하기)
SHA = {"tree": (28, 15, 0.3), "sap": (11, 6, 0.28), "red": (19, 7, 0.24), "flo": (19, 7, 0.24)}


def plant(im, keep_out, water, road):
    """나무·덤불을 y 순서로 심는다. keep_out(걸어 다니는 곳·새 길·원판)에 걸치면 가까운 빈자리로 통째로 옮기고, 없으면 뺀다"""
    H, W = keep_out.shape
    SP, L = objects()
    P = 80
    ko = np.pad(keep_out, P, constant_values=False)
    foot = np.zeros_like(ko)  # 다른 나무 밑동·덤불 자리
    size = {"tree": (30, 24), "sap": (16, 14), "red": (24, 20), "flo": (24, 20), "grs": (22, 16)}

    def hit(k, x, y):
        s = SP[k]
        a = s[..., 3] > 0
        if y < -P or x < -P or y + a.shape[0] > H + P or x + a.shape[1] > W + P:
            return True
        return bool((ko[y + P : y + P + a.shape[0], x + P : x + P + a.shape[1]] & a).any())

    def spot(k, x, y):
        s = SP[k]
        hw, hh = size[k]
        cx, cy = x + s.shape[1] // 2 + P, y + s.shape[0] + P
        return slice(max(0, cy - hh), cy + 6), slice(max(0, cx - hw), cx + hw)

    def near(k, x, y):
        """옮겨 심을 때: 다른 나무와 너무 붙으면 안 됨"""
        s = SP[k]
        fx, fy = x + s.shape[1] / 2, y + s.shape[0]
        for q, a, b in ok:
            if q == "grs":
                continue
            t = SP[q]
            two = k == "tree" and q == "tree"
            if abs(fx - a - t.shape[1] / 2) < (52 if two else 38) and abs(fy - b - t.shape[0]) < (84 if two else 44):
                return True
        return False

    ok = [o for o in L if not hit(*o)]
    bad = [o for o in L if hit(*o)]
    for o in ok:
        foot[spot(*o)] = True
    wat = np.pad(water, P, constant_values=False)
    ko |= np.pad(road, P, constant_values=False)  # 옮겨 심을 때는 원래 길도 피함
    n = 0
    for k, x, y in bad:
        if k == "grs":
            continue
        done = False
        for r in range(12, 190, 9):
            for i in range(24):
                a = i / 24 * 6.2832 + r
                xx, yy = int(x + np.cos(a) * r), int(y + np.sin(a) * r)
                if hit(k, xx, yy):
                    continue
                s = spot(k, xx, yy)
                if foot[s].any() or wat[s].any() or near(k, xx, yy):
                    continue
                foot[s] = True
                ok.append([k, xx, yy])
                done = True
                n += 1
                break
            if done:
                break
    print("나무·덤불", len(L), "· 그대로", len(L) - len(bad), "· 옮김", n, "· 뺌", len(bad) - n)
    out = np.pad(np.asarray(im).astype(np.float32), ((P, P), (P, P), (0, 0)))
    yy, xx = np.mgrid[: H + 2 * P, : W + 2 * P]
    ok.sort(key=lambda o: o[2] + SP[o[0]].shape[0])
    # 그림자는 나무보다 먼저 한꺼번에 (겹쳐도 더 진해지지 않게)
    dim = np.zeros(out.shape[:2], np.float32)
    for k, x, y in ok:
        if k in SHA:
            rx, ry, al = SHA[k]
            s = SP[k]
            cx, cy = x + s.shape[1] // 2 + P, y + s.shape[0] - (7 if k == "tree" else 4) + P
            q = slice(max(0, cy - ry), cy + ry + 1), slice(max(0, cx - rx), cx + rx + 1)
            e = ((xx[q] - cx) / rx) ** 2 + ((yy[q] - cy) / ry) ** 2
            dim[q] = np.maximum(dim[q], np.where(e < 0.72, al, np.where(e < 1, al * 0.6, 0)))
    dim[wat] = 0
    out = out * (1 - dim[..., None]) + np.array([30, 52, 44], np.float32) * dim[..., None]
    for k, x, y in ok:
        s = SP[k]
        a = s[..., 3] > 0
        q = out[y + P : y + P + s.shape[0], x + P : x + P + s.shape[1]]
        q[a] = s[..., :3][a]
    return Image.fromarray(out[P:-P, P:-P].round().clip(0, 255).astype(np.uint8))
