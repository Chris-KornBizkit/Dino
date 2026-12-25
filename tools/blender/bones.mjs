// 공룡마다 기준 자세의 뼈 자리와 몸 수치를 뽑아 tools/blender/bones/번호.json 에 둔다. dino.py 가 읽는다.
//   node tools/blender/bones.mjs [번호,번호…]
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';
import { serve } from '../../scripts/serve.mjs';
const dir = new URL('./bones/', import.meta.url); mkdirSync(dir, { recursive: true });
const srv = await serve(0), br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await br.newPage();
await p.addInitScript(() => { window.__manual = 1; window.__noguide = 1; }); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => !document.querySelector('#title').hidden, null, { timeout: 60000 });
const want = process.argv[2] ? process.argv[2].split(',').map(Number) : await p.evaluate(() => SP.map((_, i) => i));
for (const id of want) {
  const r = await p.evaluate(id => { let R; const keep = Skin.make[id], mesh = Skin.mesh, was = Skin.baked.has(id); Skin.baked.delete(id);
    Skin.make[id] = (B, L, bones, sp) => { const g = keep(B, L, bones, sp); R = R || { B: Object.fromEntries(Object.entries(B).map(([k, m]) => [k, [...m]])), order: Object.keys(bones), legs: L.map(l => ({ n: l.n, a: l.a, b: l.b, c: l.c, z: l.z, s: l.s, rest: l.rest })), sp: SP[id], head: Toon.head(SP[id]) }; return g; };
    Skin.mesh = function* (q) { R.seat = R.seat ?? q.seat; return { a: 1 }; };
    try { const g = Skin.build(id); for (;;) { Skin.due = Infinity; if (g.next().done) break; } } finally { Skin.make[id] = keep; Skin.mesh = mesh; if (was) Skin.baked.add(id); } return R; }, id);
  writeFileSync(new URL(id + '.json', dir), JSON.stringify(r)); console.log(id, r.sp.n, r.order.length, r.seat.toFixed(2));
}
await br.close(); srv.close();
