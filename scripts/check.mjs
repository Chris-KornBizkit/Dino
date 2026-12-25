// 자바스크립트 문법과 index.html·sw.js 의 파일 목록을 검사한다
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const W = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');
const rd = f => readFileSync(path.join(W, f), 'utf8');
let bad = 0; const fail = (...a) => { bad++; console.error('✗', ...a); };

for (const f of [...readdirSync(path.join(W, 'js')).map(f => 'js/' + f), 'sw.js', 'pwa.js']) {
  // www 는 모듈이 아닌 일반 스크립트이므로 commonjs 로 검사한다
  const r = spawnSync(process.execPath, ['--input-type=commonjs', '--check', '-'], { input: rd(f), encoding: 'utf8' });
  if (r.status) fail('문법 오류', f, '\n' + r.stderr);
}
const html = rd('index.html'), sw = rd('sw.js');
for (const [, u] of html.matchAll(/(?:src|srcset|href)="((?!https?:)[^"#]+)"/g)) if (!existsSync(path.join(W, u))) fail('index.html 이 가리키는 파일이 없음:', u);
for (const [, n] of html.matchAll(/src="js\/(\w+)\.js"/g)) if (!sw.includes(`'${n}'`)) fail('sw.js 캐시 목록에 빠짐:', n);
for (const n of (rd('js/skin.js').match(/Skin\.baked = new Set\(\[([\d, ]*)\]\)/) || ['', ''])[1].split(',').map(s => s.trim()).filter(Boolean)) { if (!existsSync(path.join(W, `dino/${n}.js`))) fail('구운 몸 파일이 없음:', n); if (!sw.includes(`'dino/${n}.js'`)) fail('sw.js 캐시 목록에 구운 몸이 빠짐:', n); }
for (const [, n] of rd('js/data.js').matchAll(/bk: '(\w+)'/g)) if (!existsSync(path.join(W, `dino/${n}.js`))) fail('주인공 몸 파일이 없음:', n);
/* 구운 몸: 점 하나가 몸의 반대편으로 튀면 가는 선이 삐져나온다 */ for (const f of readdirSync(path.join(W, 'dino'))) { const s = rd('dino/' + f), D = JSON.parse(s.slice(s.indexOf('={"') + 1).trim().replace(/;$/, '')), b = Buffer.from(D.bin, 'base64'); let n = 0; for (const [o, , io, t] of [D.hi, D.lo]) for (let i = 0; i < t; i++) { const v = [0, 1, 2].map(k => b.readUInt16LE(io + (i * 3 + k) * 2)); for (let k = 0; k < 3; k++) { const a = v.map(j => b.readUInt16LE(o + j * 20 + k * 2)); if (Math.max(...a) - Math.min(...a) > 42000) { n++; break; } } } if (n) fail('구운 몸에 튀는 면', n, f); }
/* 욱일기처럼 보이는 방사형 줄무늬는 쓰지 않는다 */ for (const f of ['css/style.css', 'index.html', ...readdirSync(path.join(W, 'js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f)]) if (/conic-gradient|createConicGradient/.test(rd(f))) fail('방사형 줄무늬 금지:', f);
console.log(bad ? `문제 ${bad}건` : '✓ 문법과 파일 목록 정상'); process.exit(bad ? 1 : 0);
