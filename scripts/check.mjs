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
/* 욱일기처럼 보이는 방사형 줄무늬는 쓰지 않는다 */ for (const f of ['css/style.css', 'index.html', ...readdirSync(path.join(W, 'js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f)]) if (/conic-gradient|createConicGradient/.test(rd(f))) fail('방사형 줄무늬 금지:', f);
console.log(bad ? `문제 ${bad}건` : '✓ 문법과 파일 목록 정상'); process.exit(bad ? 1 : 0);
