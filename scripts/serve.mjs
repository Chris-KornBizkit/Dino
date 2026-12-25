// 개발용 서버. 설치할 것 없이 `npm run dev` 로 켠다. 이 PC에서만 접속된다.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon' };
const WWW = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'www');

export function serve(port, dir = WWW) {
  const root = path.resolve(dir);
  const s = http.createServer(async (q, r) => {
    try {
      let p = path.resolve(root, '.' + decodeURIComponent(new URL(q.url, 'http://x').pathname));
      if (p !== root && !p.startsWith(root + path.sep)) { r.writeHead(403).end(); return; }
      if ((await stat(p)).isDirectory()) p = path.join(p, 'index.html');
      const b = await readFile(p);
      r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(b);
    } catch { r.writeHead(404).end(); }
  });
  return new Promise((ok, no) => { s.once('error', no); s.listen(port, '127.0.0.1', () => ok(s)); });
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  // 저장 기록은 주소와 포트마다 따로 남으므로 포트를 5173으로 고정한다
  serve(5173).then(() => console.log('게임 주소: http://localhost:5173   (끄기: Ctrl+C)'))
    .catch(e => { console.error(e.code === 'EADDRINUSE' ? '5173 포트를 이미 쓰고 있습니다. 켜 둔 서버가 있는지 확인하세요.' : e); process.exit(1); });
}
