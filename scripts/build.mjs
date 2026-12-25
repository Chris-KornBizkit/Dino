// 배포물 만들기 → dist/
//   dist/moonfeather.html  파일 하나로 실행되는 게임(음악 포함)
//   dist/artifact/         claude.ai 아티팩트에 올릴 파일들(PWA 관련 줄 제거)
import { readFileSync, writeFileSync, mkdirSync, cpSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), W = path.join(R, 'www'), D = path.join(R, 'dist');
const rd = f => readFileSync(path.join(W, f), 'utf8'), safe = s => s.replaceAll('</script', '<\\/script');
mkdirSync(path.join(D, 'artifact'), { recursive: true });

const plain = rd('index.html').replace(/<link rel="(?:manifest|icon|apple-touch-icon)"[^>]*>|<script src="pwa\.js"><\/script>/g, '');
for (const d of ['js', 'css', 'audio', 'img', 'dino']) cpSync(path.join(W, d), path.join(D, 'artifact', d), { recursive: true });
writeFileSync(path.join(D, 'artifact', 'index.html'), plain);

const audio = readdirSync(path.join(W, 'audio')).sort().map(f => rd('audio/' + f)).join('');
const dino = readdirSync(path.join(W, 'dino')).sort().map(f => rd('dino/' + f)).join(''); // Blender 에서 구운 몸
const one = plain
  .replace(/(src|srcset)="(img\/[\w-]+\.webp)"/g, (_, a, f) => `${a}="data:image/webp;base64,${readFileSync(path.join(W, f)).toString('base64')}"`)
  .replace('</title>', () => `</title><link rel="icon" type="image/png" href="data:image/png;base64,${readFileSync(path.join(W, 'icons/favicon-32.png')).toString('base64')}">`)
  .replace('<link rel="stylesheet" href="css/style.css">', () => `<style>${rd('css/style.css')}</style>`)
  .replace(/<script src="(js\/\w+\.js)"><\/script>/g, (_, f) => `<script>${safe(rd(f))}</script>`)
  .replace('</body>', () => `<script>var AUD=window.AUD||{};${safe(audio)}${safe(dino)}</script>\n</body>`);
writeFileSync(path.join(D, 'moonfeather.html'), one);
console.log(`✓ dist/moonfeather.html (${(one.length / 1048576).toFixed(1)}MB), dist/artifact/`);
