// tools/build-skfx.py가 부르는 도우미: pixelfx(MIT) 이펙트를 빛 번짐 없이(light 0) 투명 시트로 뽑는다.
// node skfx-render.mjs <pixelfx 폴더> <나올 폴더> <할 일 목록.json>   할 일 = {name, id, fps, margin, opts, seed}
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
const [PFX, OUT, LIST] = process.argv.slice(2);
const L = await import(pathToFileURL(join(PFX, "tools/lib/fxlib.mjs")).href);
for (const j of JSON.parse(readFileSync(LIST, "utf8"))) {
  /* sub: 코드의 상수를 바꿔서 뽑기 (예: 불 고리의 눕힌 정도) — 옆에 잠깐 베껴 두고 지움 */
  let id = j.id;
  if (j.sub) {
    const src = join(PFX, "src/fx", id + ".js"), tmp = join(dirname(src), "_tmp-" + basename(src));
    let out = readFileSync(src, "utf8");
    for (const [a, b] of j.sub) {
      if (!out.includes(a)) throw new Error(id + ": 바꿀 곳이 없음 " + a);
      out = out.replace(a, b);
    }
    writeFileSync(tmp, out);
    id = dirname(id) + "/_tmp-" + basename(id);
  }
  const fx = await L.loadEffect(id);
  if (j.sub) unlinkSync(join(PFX, "src/fx", id + ".js"));
  const r = L.renderFrames(fx, { fps: j.fps, margin: j.margin || 0, actor: false, seed: j.seed, options: { light: 0, ...j.opts } });
  const s = L.spriteSheet(fx, r, j.name);
  writeFileSync(join(OUT, j.name + ".png"), s.png);
  const m = s.json.meta.pixelfx, o = j.margin || 0;
  writeFileSync(join(OUT, j.name + ".json"), JSON.stringify({ n: m.frames, w: r.w, h: r.h, cols: m.columns, px: m.pivot[0] + o, py: m.pivot[1] + o, fps: r.fps, id: j.id }));
}
