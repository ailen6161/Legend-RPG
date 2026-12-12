"""pixelfx(https://github.com/patch-gg/pixelfx, MIT) 이펙트를 게임용 스프라이트 시트로 뽑는다.
pixelfx 저장소가 필요하다: git clone https://github.com/patch-gg/pixelfx ../pixelfx  (또는 PIXELFX=경로)
실행: python3 tools/build-pfx.py
결과: img/pfx_<이름>.webp (프레임 격자) + js/pfx-data.js (프레임 크기·개수·속도·기준점)
각 이펙트는 정해진 길이(maxT초)까지만 쓰고, 모든 프레임의 빈 테두리를 잘라 용량을 줄인다."""
import json, os, subprocess, sys, tempfile
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PFX = os.environ.get("PIXELFX") or next(
    (p for p in [os.path.join(ROOT, "..", "pixelfx"), os.path.join(ROOT, "..", "patch-gg", "pixelfx")]
     if os.path.exists(os.path.join(p, "tools", "render.mjs"))), None)
if not PFX:
    sys.exit("pixelfx 저장소를 찾을 수 없어요. PIXELFX=경로 로 알려 주세요.")

# 이름: (pixelfx id, 옵션, fps, 최대 길이(초), 게임에서 쓰는 곳)
FX = {
    "slash": ("melee/sword-slash", {}, 30, 0.5, "검사 기본 공격"),
    "dslash": ("melee/double-slash", {}, 30, 0.6, "암살자 기본 공격"),
    "spark": ("impacts/hit-spark", {}, 30, 0.45, "몬스터 피격"),
    "crit": ("impacts/crit-hit", {}, 30, 0.7, "치명타(2배 피해)"),
    "heal": ("holy/heal", {}, 20, 1.6, "힐러 스킬: 회복"),
    "blast": ("explosions/small-explosion", {}, 20, 1.6, "마법사 스킬: 화염 폭발"),
    "lvup": ("ui/level-up", {"text": ""}, 20, 2.6, "레벨 업"),
    "poof": ("spawn/poof", {}, 20, 1.2, "몬스터 처치"),
}

data = {}
tmp = tempfile.mkdtemp()
for name, (fid, opts, fps, maxT, use) in FX.items():
    cmd = ["node", "tools/render.mjs", fid, "--sheet", "--no-actor", "--fps", str(fps), "--out", tmp]
    if opts:
        cmd += ["--opts", json.dumps(opts)]
    subprocess.run(cmd, cwd=PFX, check=True, stdout=subprocess.DEVNULL)
    base = os.path.join(tmp, fid, fid.split("/")[1])
    meta = json.load(open(base + ".json"))
    sheet = Image.open(base + ".png").convert("RGBA")
    fw, fh = meta["meta"]["pixelfx"]["frameSize"]
    px, py = meta["meta"]["pixelfx"]["pivot"]
    n = min(len(meta["frames"]), int(maxT * fps) + 1)
    frames = [sheet.crop((f["frame"]["x"], f["frame"]["y"], f["frame"]["x"] + fw, f["frame"]["y"] + fh))
              for f in meta["frames"][:n]]
    # 모든 프레임에 공통인 빈 테두리 잘라내기
    box = None
    for f in frames:
        b = f.getbbox()
        if b:
            box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    box = box or (0, 0, 1, 1)
    w, h = box[2] - box[0], box[3] - box[1]
    cols = max(1, min(n, int((n * h / w) ** 0.5 + 0.999)))
    rows = (n + cols - 1) // cols
    out = Image.new("RGBA", (cols * w, rows * h), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        out.paste(f.crop(box), ((i % cols) * w, (i // cols) * h))
    out.save(os.path.join(ROOT, "img", "pfx_" + name + ".webp"), lossless=True, method=6)
    data[name] = {"src": "img/pfx_" + name + ".webp", "w": w, "h": h, "n": n, "cols": cols, "fps": fps, "px": px - box[0], "py": py - box[1], "id": fid}
    print(f"{name:7s} {fid:28s} {n:3d}프레임 {w}x{h}  ({use})")

with open(os.path.join(ROOT, "js", "pfx-data.js"), "w") as fp:
    fp.write('"use strict";\n/* tools/build-pfx.py가 만든 파일 — 직접 고치지 말 것.\n'
             "   pixelfx(MIT, https://github.com/patch-gg/pixelfx) 이펙트 시트 정보: w/h=프레임 크기, n=프레임 수, "
             "cols=열 수, px/py=기준점 */\n")
    fp.write("// prettier-ignore\nvar PFX_DATA = " + json.dumps(data, ensure_ascii=False) + ";\n")
