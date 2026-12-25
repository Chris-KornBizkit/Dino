// 앱 서명 열쇠 만들기(처음 한 번만). 사용: node scripts/make-key.mjs [폴더]
//   이 열쇠로 서명한 새 버전만 기존 앱에 덮어 설치된다. 잃어버리면 앱을 지우고 새로 설치해야 하며 기록도 사라진다.
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), dir = path.resolve(process.argv[2] || path.join(repo, '..', 'moonfeather-key'));
const die = m => { console.error('✗ ' + m); process.exit(1); };
if (dir === repo || dir.startsWith(repo + path.sep)) die('저장소 안에는 만들지 않습니다. 다른 폴더를 적어 주세요.');
if (existsSync(path.join(dir, 'moonfeather.p12'))) die('이미 열쇠가 있습니다. 덮어쓰지 않았습니다: ' + dir);
const git = spawnSync('git', ['--exec-path'], { encoding: 'utf8' }).stdout?.trim() || '', root = path.resolve(git, '..', '..', '..');
const ssl = ['openssl', ...['ucrt64', 'mingw64', 'clangarm64', 'usr'].map(d => path.join(root, d, 'bin', 'openssl.exe'))].find(c => spawnSync(c, ['version']).status === 0) || die('openssl 을 찾지 못했습니다. Git 을 설치해 주세요.');
const pw = randomBytes(24).toString('hex'), f = n => path.join(dir, n), env = { ...process.env, MF_PW: pw, OPENSSL_CONF: f('tmp.cnf') };
const run = a => { const r = spawnSync(ssl, a, { env, encoding: 'utf8' }); if (r.status !== 0) throw new Error(r.stderr || String(r.error)); };
mkdirSync(dir, { recursive: true });
// openssl 마다 설정 파일 위치가 다르고 없는 경우도 있어 필요한 만큼만 직접 적어 준다
writeFileSync(f('tmp.cnf'), '[req]\ndistinguished_name=dn\nx509_extensions=ext\nprompt=no\n[dn]\nCN=moonfeather\n[ext]\nbasicConstraints=critical,CA:FALSE\nsubjectKeyIdentifier=hash\n');
try {
  run(['req', '-x509', '-newkey', 'rsa:4096', '-sha256', '-days', '18250', '-nodes', '-config', f('tmp.cnf'), '-keyout', f('tmp.key'), '-out', f('tmp.crt')]);
  run(['pkcs12', '-export', '-name', 'moonfeather', '-inkey', f('tmp.key'), '-in', f('tmp.crt'), '-passout', 'env:MF_PW', '-out', f('moonfeather.p12')]);
} catch (e) { console.error('✗ 열쇠를 만들지 못했습니다\n' + e.message); process.exitCode = 1; } finally { for (const n of ['tmp.key', 'tmp.crt', 'tmp.cnf']) rmSync(f(n), { force: true }); }
if (process.exitCode) process.exit();
writeFileSync(f('KEYSTORE_BASE64.txt'), readFileSync(f('moonfeather.p12')).toString('base64')); writeFileSync(f('KEYSTORE_PASSWORD.txt'), pw);
console.log(`✓ 만들었습니다: ${dir}\n  이 폴더를 다른 곳(USB 등)에 꼭 복사해 두고, 다른 사람에게 보내지 마세요.`);
