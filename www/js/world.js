'use strict';
/* 지형·구역. 구역을 옮길 때 이전 구역의 GPU 버퍼를 모두 해제한다 */
const dist2 = (x, z, a, b) => Math.hypot(x - a, z - b);
const segD = (x, z, a, b, c, d) => { const vx = c - a, vz = d - b, t = clamp(((x - a) * vx + (z - b) * vz) / (vx * vx + vz * vz), 0, 1); return Math.hypot(x - a - vx * t, z - b - vz * t); };
const SHOPS = [
  { id: 'weapon', n: '무기 상점', who: '돌쇠', x: -15, z: 4, sign: 'sword', roof: ['#8f3f2e', '#a85a3c'], look: { skin: '#b87a50', hair: '#3a2a22', cloth: '#7d3b2a', fur: '#c9b48e', trim: '#d9a441', stub: 1, hs: 'short', w: 1.18 }, say: '날이 선 놈으로 골라 보게!' },
  { id: 'bank', n: '은행', who: '금나비', x: 15, z: 4, sign: 'coin', roof: ['#2f6d68', '#6fb3a0'], look: { skin: '#e9bd98', hair: '#d9a441', cloth: '#2f5f5a', fur: '#f5efe0', trim: '#f2c94c', iris: '#3f7a5a', f: 1, hs: 'bun', w: .92 }, say: '맡겨 두면 쓰러져도 잃지 않아요.' },
  { id: 'general', n: '잡화 상점', who: '도토리', x: -14, z: 19, sign: 'bag', roof: ['#9a6a22', '#e8b44c'], look: { skin: '#d9a070', hair: '#6b3f22', cloth: '#c98a2c', fur: '#efe0bd', trim: '#c9603a', iris: '#6b4020', f: 1, mark: '#c9603a', mk: 3, hs: 'bob', w: .94 }, say: '없는 것 빼고 다 있답니다!' },
  { id: 'hospital', n: '병원', who: '새하', x: 14, z: 19, sign: 'leaf', roof: ['#4b6fa0', '#9cc0dc'], look: { skin: '#f0c9a8', hair: '#f2ece0', cloth: '#eef2ee', fur: '#ffffff', trim: '#d9483b', iris: '#4a7fa8', f: 1, hs: 'braid', w: .9 }, say: '어디 아픈 곳 있나요?' },
  { id: 'ranch', n: '공룡 우리', who: '모루', x: 19, z: -13, sign: 'egg', roof: ['#5f7f36', '#b3cc66'], look: { skin: '#a56e48', hair: '#26201c', cloth: '#5f7f36', fur: '#d8c8a8', trim: '#e88f6a', stub: 1, hs: 'spiky', w: 1.05 }, say: '밥은 하루 세 번, 산책은 두 번!' }
];
const CHIEF = { id: 'chief', n: '촌장 해오름', who: '해오름', x: 2.6, z: -5.5, look: { skin: '#c99068', hair: '#eeeae0', cloth: '#5a4a7a', fur: '#f5efe0', trim: '#e39a35', hs: 'old', old: 1, cape: 1, w: 1.02 } };

const ZONES = {
  village: {
    n: '우르하라', half: 46, seed: 7, town: 1, env: { gl: [0, 8], sun: [.75, .42, .42], lc: [2.2, 1.45, .8], sky: [.3, .36, .5], gr: [.17, .13, .1], fog: [.78, .52, .34], fr: [30, 120], top: [.13, .24, .42], cl: .8 }, amb: { n: 60, c: [1, .86, .5], fall: .15, wind: .3, s: .075, glow: 1 }, spawn: [0, 24, PI],
    exits: [{ to: 'field', x: 0, z: 39, at: [0, -57, 0], n: '바람결 들판', c: '#8cc152' }], gc: ['#7d7c42', '#a3904f', '#b98a62', '#7a6244'],
    h(x, z) { const d = Math.hypot(x, z + 2), e = smooth(25, 42, d) * (1 - smooth(13, 7, Math.abs(x)) * smooth(10, 20, z)); return e * (4 + fbm(x * .08 + 5, z * .08) * 6) + (fbm(x * .3, z * .3) - .5) * .18 * smooth(-.4, 2.5, this.path(x, z)); },
    path(x, z) { /* 바둑판 모양 벽돌길: 큰길, 광장, 가게 앞길 */ const b = (x0, z0, x1, z1) => Math.max(x0 - x, x - x1, z0 - z, z - z1); return Math.min(b(-2.8, -7, 2.8, 50), b(-7.6, 1.6, 7.6, 16.4), b(-11.5, 1.8, 11.5, 5.6), b(-11, 17.2, 11, 21), b(9.4, -8.8, 12.4, 4), b(9.4, -8.8, 22, -6)); }
  },
  field: {
    n: '바람결 들판', half: 72, seed: 21, lv: [1, 12], env: { gl: [0, 1], sun: [.7, .5, .3], lc: [2.05, 1.6, 1.05], sky: [.32, .42, .56], gr: [.16, .16, .1], fog: [.6, .66, .62], fr: [34, 122], top: [.12, .28, .5], cl: .9 }, amb: { n: 70, c: [1, .97, .85], fall: .25, wind: 1.1, s: .06, al: .8 }, spawn: [0, -57, 0],
    exits: [{ to: 'village', x: 0, z: -64, at: [0, 31, PI], n: '우르하라', c: '#ffc861' }, { to: 'mount', x: 63, z: 8, at: [-55, 0, PI / 2], n: '붉은턱 산지', c: '#e2572b', lv: 10 }, { to: 'snow', x: -63, z: 14, at: [55, 0, -PI / 2], n: '흰숨 설원', c: '#8fdcf2', lv: 22 }], gc: ['#54762f', '#7f9040', '#9a8159', '#5c5840'], lord: { sp: 9, lv: 14, x: 2, z: 57 }, pond: [-22, -16, 12],
    h(x, z) { let h = fbm(x * .035 + 3, z * .035) * 7 - 2.4 + fbm(x * .12, z * .12) * .9; h *= smooth(6, 20, dist2(x, z, 0, -62)); h = lerp(h, .9, smooth(10, 4, this.path(x, z)) * .75); const p = this.pond; h = lerp(-1.7, h, smooth(p[2] - 5, p[2] + 5, dist2(x, z, p[0], p[1]))); return h; },
    path(x, z) { const w = Math.sin(z * .09) * 3; return Math.min(segD(x - w, z, 0, -72, 0, 57), segD(x, z + Math.sin(x * .1) * 2, 0, 6, 72, 8), segD(x, z + Math.sin(x * .1) * 2, 0, 6, -72, 14)) - 1.7; }
  },
  mount: {
    n: '붉은턱 산지', half: 72, seed: 55, lv: [10, 25], env: { gl: [1, 1], sun: [-.5, .55, .45], lc: [2.2, 1.3, .7], sky: [.32, .31, .42], gr: [.2, .12, .08], fog: [.72, .42, .27], fr: [28, 112], top: [.15, .2, .36], cl: .7 }, amb: { n: 70, c: [1, .72, .4], fall: -.2, wind: 1.5, s: .05, al: .7 }, spawn: [-55, 0, PI / 2],
    exits: [{ to: 'field', x: -64, z: 0, at: [55, 8, -PI / 2], n: '바람결 들판', c: '#8cc152' }], gc: ['#86573a', '#a37550', '#b08a62', '#5c3a2c'], lord: { sp: 19, lv: 26, x: 55, z: -24 },
    h(x, z) { const n = fbm(x * .04 + 11, z * .04 + 2), st = Math.floor(n * 7) / 7 + smooth(.55, 1, n * 7 % 1) / 7; let h = st * 13 - 4.5; h = lerp(h, 1.2, smooth(9, 2.5, this.path(x, z))); h = lerp(h, 1.2, smooth(15, 8, dist2(x, z, 55, -24))); return h; },
    path(x, z) { return Math.min(segD(x, z + Math.sin(x * .11) * 4, -72, 0, 20, 4), segD(x, z, 20, 4, 55, -24), segD(x + Math.sin(z * .1) * 3, z, 0, 0, 8, 55), segD(x, z, -20, 0, -26, -52), segD(x, z, 8, 45, 52, 40), segD(x, z, 52, 40, 55, -24)) - 3; }
  },
  snow: {
    n: '흰숨 설원', half: 72, seed: 88, lv: [22, 40], env: { gl: [3, 3], sun: [-.4, .5, -.55], lc: [1.5, 1.2, 1.02], sky: [.3, .42, .66], gr: [.18, .24, .34], fog: [.52, .63, .76], fr: [22, 95], top: [.13, .25, .48], cl: .8 }, amb: { n: 260, c: [1, 1, 1], fall: 1.3, wind: .9, s: .09, al: .9 }, spawn: [55, 0, -PI / 2],
    exits: [{ to: 'field', x: 64, z: 0, at: [-55, 14, PI / 2], n: '바람결 들판', c: '#8cc152' }], gc: ['#8fa3b8', '#a9b9c8', '#7f95ab', '#5f7488'], lord: { sp: 29, lv: 40, x: -55, z: 12 }, pond: [4, 26, 17], ice: 1,
    h(x, z) { let h = fbm(x * .03 + 7, z * .03 + 8) * 9 - 3.2 + fbm(x * .1, z * .1) * .8; h = lerp(h, 1, smooth(9, 3, this.path(x, z)) * .8); const p = this.pond; return lerp(-.35, h, smooth(p[2] - 4, p[2] + 6, dist2(x, z, p[0], p[1]))); },
    path(x, z) { return Math.min(segD(x, z + Math.sin(x * .08) * 5, 72, 0, -55, 12), segD(x, z, 10, -2, -10, -55)) - 1.8; }
  }
};
/** 구역 가장자리를 산으로 둘러싼다 (출구 쪽은 열어 둠) */
function groundH(Z, x, z) {
  let h = Z.h(x, z); const e = Math.max(Math.abs(x), Math.abs(z)) - Z.half + 9;
  if (e > 0 && !Z.town) { let o = 1; if (!Z.cave) for (const q of Z.exits) o = Math.min(o, smooth(4, 11, Math.abs(q.x) > Math.abs(q.z) ? Math.abs(z - q.z) : Math.abs(x - q.x))); h += smooth(0, 15, e) * (7 + noise(x * .13, z * .13) * 9) * o; } return h;
}
const nearer = (a, b) => a.d - b.d;
const World = {
  Z: null, id: '', chunks: [], cols: [], extra: [], doors: [], smoke: [], gems: {},
  dispose() { for (const c of this.chunks) R.free(c.m); this.chunks.length = 0; this.cols.length = 0; this.doors.length = this.smoke.length = 0; this.fires = null; this.arena = this.disposeArena(); if (this.water) R.free(this.water); this.water = null; if (this.jar) { R.free(this.jar); this.jar = null; } for (const k in this.gems) R.free(this.gems[k]); this.gems = {}; },
  disposeArena() { if (this.arena) for (const m of this.arena) R.free(m.m); return null; },
  terrain(Z, half, n, hf) {
    const g = [], st = half * 2 / n, H = new Float32Array((n + 3) * (n + 3)), I = (i, j) => (j + 1) * (n + 3) + i + 1; for (let j = -1; j <= n + 1; j++) for (let i = -1; i <= n + 1; i++) H[I(i, j)] = hf(-half + i * st, -half + j * st);
    const V = (i, j) => { const x = -half + i * st, z = -half + j * st, h = H[I(i, j)], nn = vnorm([H[I(i - 1, j)] - H[I(i + 1, j)], 2 * st, H[I(i, j - 1)] - H[I(i, j + 1)]]), c = Z.gc; let k = mix(c[0], c[1], clamp(fbm(x * .11 + 3, z * .11) * 1.7 - .35, 0, 1)); k = mix(k, c[3], smooth(.9, .66, nn[1])); if (Z.id === 'mount') k = mix(k, '#6a3626', (Math.sin(h * 3.2) > .3 ? .35 : 0)); const p = hf === arenaH ? 9 : Z.path(x, z); k = mix(k, c[2], smooth(1.2, -.7, p + noise(x, z) - .5) * .9); if (Z.pond && h < -.35 && !Z.ice) k = mix(k, '#c9b483', .8); if (Skin.toon) { k = mix(c[0], c[1], smooth(.3, .7, fbm(x * .05 + 3, z * .05))); if (Z.pond && !Z.ice) k = mix(k, Z.sand, smooth(.25, -.25, h) * smooth(6, 1, dist2(x, z, Z.pond[0], Z.pond[1]) - Z.pond[2])); } return [x, h, z, ...nn, ...k, hf === arenaH ? 0 : clamp(smooth(1.6, -1, p), 0, 1)]; };
    const row = Array.from({ length: n + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => V(i, j))), B = 5, bs = Math.ceil(n / B), out = [];
    for (let a = 0; a < B; a++) for (let b = 0; b < B; b++) { const d = []; for (let j = a * bs; j < Math.min(n, (a + 1) * bs); j++) for (let i = b * bs; i < Math.min(n, (b + 1) * bs); i++) { const p = row[j][i], q = row[j][i + 1], r = row[j + 1][i + 1], s = row[j + 1][i]; if ((i + j) & 1) d.push(...p, ...r, ...q, ...p, ...s, ...r); else d.push(...p, ...s, ...q, ...q, ...s, ...r); } if (d.length) out.push({ m: R.mesh(new Float32Array(d)), k: 2, x: -half + (b + .5) * bs * st, z: -half + (a + .5) * bs * st, r: bs * st * .75, s: true }); } return out;
  },
  load(id) {
    this.dispose(); const Z = this.Z = ZONES[id] || Room.zone(id); Z.id = this.id = id; Object.assign(R.env, Z.env); FX.amb = { ...Z.amb, at: [0, 0, 0] };
    const N = 9, W = Z.half + 14, grid = Array.from({ length: N * N }, () => new Geo()), tall = Array.from({ length: N * N }, () => new Geo()), cell = (x, z) => clamp((x + W) / (2 * W) * N | 0, 0, N - 1) + N * clamp((z + W) / (2 * W) * N | 0, 0, N - 1), r = seeded(Z.seed);
    this.chunks = Z.room ? [] : this.terrain(Z, W, Z.town ? 76 : 100, (x, z) => groundH(Z, x, z));
    /* 들어서는 자리와 그 뒤의 카메라 자리를 나무나 바위가 막으면 옆으로 비켜 세운다 */
    const doors = Z.town || Z.room ? [] : [Z.spawn, ...Object.values(ZONES).flatMap(o => o === Z ? [] : o.exits.filter(e => e.to === Z.id).map(e => e.at))];
    const put = (x, z, ry, s, f, col = 0, small = false, dy = 0) => { if (col) for (const [ex, ez, a] of doors) { const S = Math.sin(a), C = Math.cos(a), dx = x - ex, dz = z - ez, q = dx * S + dz * C, l = dx * C - dz * S; if (q > -8.5 && q < 2.5 && Math.abs(l) < 4.4) { const m = (l < 0 ? -4.4 : 4.4) - l; x += C * m; z -= S * m; } } (small ? grid : tall)[cell(x, z)].at(x, groundH(Z, x, z) + dy, z, ry, s, g => f(g, r)); if (col) this.cols.push({ x, z, r: col }); };
    const free = (x, z, m) => { if (Z.path(x, z) < m) return false; for (const e of Z.exits) if (dist2(x, z, e.x, e.z) < 7) return false; if (Z.pond && dist2(x, z, Z.pond[0], Z.pond[1]) < Z.pond[2] + 1) return false; if (Z.mouth && dist2(x, z, Z.mouth.x, Z.mouth.z) < 6.5) return false; if (Z.lord && dist2(x, z, Z.lord.x, Z.lord.z) < 9) return false; return true; };
    const scatter = (n, m, f) => { for (let i = 0, k = 0; k < n && i < n * 4; i++) { const x = r(-Z.half + 1, Z.half - 1), z = r(-Z.half + 1, Z.half - 1); if (free(x, z, m) && f(x, z) !== false) k++; } };
    if (!Z.room) for (const e of Z.exits) { const f = Math.abs(e.x) > Math.abs(e.z); if (Z.town) { put(e.x, e.z - 5, PI, 1, g => City.gate(g, r)); for (const s of [-1, 1]) this.cols.push({ x: e.x + s * 3.4, z: e.z - 5, r: 1.2 }); } else { put(e.x, e.z, f ? PI / 2 : 0, 1, g => Build.portal(g, r, e.c)); for (const s of [-1, 1]) this.cols.push({ x: e.x + (f ? 0 : s * 1.9), z: e.z + (f ? s * 1.9 : 0), r: .7 }); } }
    Z.room ? Room.build(Z, put, r) : this[id](Z, put, scatter, r); if (Z.lord) for (let i = 0; i < 7; i++) { const t = i / 7 * TAU + .3, x = Z.lord.x + Math.cos(t) * 7.5, z = Z.lord.z + Math.sin(t) * 7.5; if (Z.path(x, z) > 0) put(x, z, -t + PI / 2, 1, g => { Prop.rock(g, r, '#77808a', .8); g.ball([0, .95, 0], [.16, .3, .16], '#fff0b0', 7, -1); }, .7); }
    [[grid, false], [tall, true]].forEach(([a, s]) => a.forEach((g, i) => { if (g.d.length) this.chunks.push({ m: g.mesh(), k: 0, x: -W + (i % N + .5) * 2 * W / N, z: -W + ((i / N | 0) + .5) * 2 * W / N, r: W / N * 1.5 + 3, s, g: !s }); g.d = null; }));
    if (Z.pond && Skin.toon) this.water = TWorld.water(Z.pond[0], Z.pond[1], Z.pond[2] + 5, Z.ice ? .02 : -.45, (x, z) => groundH(Z, x, z), 44); else if (Z.pond) { const g = new Geo(), n = 14, c = C(Z.ice ? '#a9d6e8' : '#2f8ca6'), [px, pz, q] = Z.pond, s = (q + 5) * 2 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = px - q - 5 + i * s, z = pz - q - 5 + j * s, y = Z.ice ? .02 : -.45; g.quad([x, y, z], [x, y, z + s], [x + s, y, z + s], [x + s, y, z], c, 0); } this.water = g.mesh(); }
    this.buildNav(); this.jars(r);
    /* 미니맵 바탕 */
    const S = 64, cv = document.createElement('canvas'); cv.width = cv.height = S; const cx = cv.getContext('2d'), im = cx.createImageData(S, S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = (i / S * 2 - 1) * Z.half, z = (j / S * 2 - 1) * Z.half, h = groundH(Z, x, z), l = clamp((h - groundH(Z, x - 1.5, z - 1.5)) * .16 + 1, .65, 1.25); let c = Z.path(x, z) < .3 ? C(Z.gc[2]) : C(Z.gc[0]); if (Z.pond && dist2(x, z, Z.pond[0], Z.pond[1]) < Z.pond[2] - 1) c = C('#4fa6b8'); const o = (j * S + i) * 4; for (let k = 0; k < 3; k++) im.data[o + k] = Math.pow(c[k], 1 / 2.2) * 255 * l; im.data[o + 3] = 255; } cx.putImageData(im, 0, 0); this.map = cv;
  },
  village(Z, put, scatter, r) {
    const Q = PI / 2, col = (x, z, q) => this.cols.push({ x, z, r: q }), clear = (x, z, m) => !this.cols.some(c => dist2(x, z, c.x, c.z) < c.r + m);
    /* 달지기나무와 계단식 신전 */
    put(0, -13, 0, 1, g => City.dais(g)); put(0, -13, 0, .94, g => Build.owlTree(g, r), 0, false, .72); col(0, -13, 6.75);
    put(0, -33, 0, 1, g => City.ziggurat(g)); for (let x = -9; x <= 9; x += 3) for (const z of [-24.6, -28, -31, -34, -37, -40]) col(x, z, 2.4); Room.door('in_tree', '달지기나무 속', 0, -5.7, 0); Room.door('in_temple', '달의 신전', 0, -21.4, 0);
    /* 가게는 네 문명의 집. 큰길을 바라보게 90도 단위로 놓는다 */
    for (const s of SHOPS) { const a = s.id === 'ranch' ? 0 : s.x < 0 ? Q : -Q; s.a = a; s.nx = s.x + Math.sin(a) * 3.6 + Math.cos(a) * 1.35; s.nz = s.z + Math.cos(a) * 3.6 - Math.sin(a) * 1.35; put(s.x, s.z, a, 1.08, g => { Skin.toon && s.id === 'general' ? City.shop(g, r, s) : City[SHOPB[s.id]](g, r, s.id === 'general' ? RED : s, s); City.sign(g, 2.6, 2.75, s.sign, s.roof[0]); }); col(s.x, s.z, 2.85); if (s.id === 'weapon' && City.vent) this.smoke.push([s.x - 1.45, groundH(Z, s.x, s.z) + 5.4, s.z - 1.78]); Room.door('in_' + s.id, s.n, s.x + Math.sin(a) * 3.4, s.z + Math.cos(a) * 3.4, a); }
    for (const [i, H] of [[-22, -11, Q, MUD], [-26, 12, Q, RED], [-25, 1, Q, MUD], [-25, 23, Q, MUD], [25.5, 11, -Q, RED], [25, 0, -Q, MUD], [24, 24, -Q, MUD], [-14, 28, PI, RED], [13.5, 28.5, PI, MUD]].entries()) { const [x, z, a, c] = H; put(x, z, a, r(.88, 1), g => Skin.toon ? City.home(g, r, i) : City.house(g, r, c), 2.6); const v = City.vent && City.vent(i), h = groundH(Z, x, z); if (v) this.smoke.push([x + Math.cos(a) * v[0] + Math.sin(a) * v[2], h + v[1], z - Math.sin(a) * v[0] + Math.cos(a) * v[2]]); Room.door('in_h' + i, FOLK[i].n, x + Math.sin(a) * 3.15, z + Math.cos(a) * 3.15, a); }
    /* 광장 못과 네 물길 */
    put(0, 9, 0, 1, g => City.bath(g), 3.05); const w = new Geo(), n = 8, c = C('#2f9fb4'); for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { const q = 5 / n, x = -2.5 + i * q, z = 6.5 + k * q, y = groundH(Z, 0, 9) + .26; w.quad([x, y, z], [x, y, z + q], [x + q, y, z + q], [x + q, y, z], c, 0); } this.water = Skin.toon ? TWorld.water(0, 9, 2.5, groundH(Z, 0, 9) + .26, (x, z) => groundH(Z, 0, 9) + (Math.max(Math.abs(x), Math.abs(z - 9)) > 2.2 ? .2 : -.6), 20) : w.mesh();
    for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) { const d = 4.15 + i, x = [0, d, 0, -d][k], z = 9 + [d, 0, -d, 0][k]; if (k === 2 && z < -5.8) continue; put(x, z, k & 1 ? Q : 0, 1, g => City.drain(g), 0, true, groundH(Z, 0, 9) - groundH(Z, x, z)); }
    put(-8.2, 13.6, Q, 1, g => City.stall(g, r, '#b8452f'), 1.4); put(8.2, 13.6, -Q, 1, g => City.stall(g, r, LAPIS), 1.4);
    /* 성문 안쪽의 수호상, 나무 앞의 오벨리스크, 화로와 깃발 */
    for (const s of [-1, 1]) { put(s * 4.4, 28, 0, 1, g => City.guard(g, r), .9); col(s * 4.4, 27, .9); col(s * 4.4, 29, .9); put(s * 7.6, -7.2, 0, 1, g => City.obelisk(g), .8); }
    this.fires = [[-5.6, 23, .1]]; put(-5.6, 23, .4, 1, g => Prop.fire(g, r), .9); for (const [x, z] of [[-3.4, 31.4], [3.4, 31.4], [-5, -4.6], [5.6, -4.6], [-4, 17.6], [4, 17.6], [-8.4, 3.4], [8.4, 3.4]]) { put(x, z, r(TAU), 1, g => City.brazier(g), .4); this.fires.push([x, z, 1.15]); }
    for (const [x, z, a, q] of [[-4.2, 22.4, 0, LAPIS], [4.2, 22.4, PI, '#b8452f'], [-9.6, -3.6, .3, GOLD], [9.6, -3.6, PI - .3, TURQ]]) put(x, z, a, 1.15, g => Prop.banner(g, r, q), .25);
    for (const [x, z, a] of [[-5.9, 25, Q], [-7.2, 22.2, .3], [5.9, 21.8, Q], [-6.2, 4, 0], [6.2, 4, 0]]) put(x, z, a, 1, g => City.bench(g), .7);
    /* 공룡 우리 */
    for (const [x, z, a] of [[23, -21, 0], [23, -14, Q], [30, -14, Q], [23, -14, 0]]) put(x, z, a, 1, g => City.pen(g, 7)); col(26.5, -17.5, 5); put(27, -16, 0, 1, g => { for (let i = 0; i < 3; i++) g.ball([i * .55, .3, (i % 2) * .4], [.25, .34, .25], b => Math.sin(b[1] * 9 + b[0] * 6) > .3 ? ['#e88f6a', '#6fa9a0', '#8a7ab8'][i] : '#fff4dc', 12); g.mat('thatch', () => g.loft([[0, .02, 0, .1, .1], [.5, .02, .1, 1.1, .75]], 6, '#c9a14e', 1)); });
    for (const s of SHOPS) for (const k of [2.35, 3.5]) { const a = s.a + k, x = s.x + Math.sin(a) * 3.6, z = s.z + Math.cos(a) * 3.6; put(x, z, r(TAU), r(.9, 1.15), g => City.pots(g, r), .5); }
    /* 성벽: 땅 높이를 따라 계단처럼 오르내린다 */
    const wall = (x, z, ax) => { let h = -9; for (const k of [-1.7, 0, 1.7]) h = Math.max(h, groundH(Z, ax ? x : x + k, ax ? z + k : z)); const g0 = groundH(Z, x, z), t = Math.ceil((h + 2.9) / .6) * .6 - g0; put(x, z, 0, 1, g => City.wall(g, 3.52, 1.3, t, ax)); col(x, z, 1.5); }, tw = (x, z) => { const h = groundH(Z, x, z); put(x, z, 0, 1, g => City.tower(g, Math.ceil((h + 4.6) / .6) * .6 - h), 1.9); };
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) wall(s * (6.8 + i * 3.5), 34, 0); for (let i = 0; i < 20; i++) for (const s of [-1, 1]) wall(s * 36, 32.3 - i * 3.5, 1); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) wall(s * (12.3 + i * 3.5), -36, 0); for (const s of [-1, 1]) for (const [x, z] of [[36, 34], [36, 11.3], [36, -13], [36, -36], [20.8, 34]]) tw(s * x, z);
    for (const [x, z] of [[-9.6, 11.2], [9.6, 11.2], [-9.4, 23.6], [9.4, 23.6], [-10.8, -1.6], [10.8, -2.4], [-13.4, -15], [13, -17], [-20, 9], [20.5, 8.6], [-19.5, 24], [19.6, 19], [-6.8, 31.3], [6.8, 31.3], [-13, -24], [13.5, -26], [30, 6], [-30.5, -5]]) if (clear(x, z, .6)) put(x, z, r(TAU), 1, g => City.palm(g, r), .5);
    scatter(40, .8, (x, z) => { if (!clear(x, z, .6)) return false; put(x, z, r(TAU), r(.7, 1.15), g => r() < .5 ? Prop.bush(g, r, '#4f6a34', '#a3a052') : Prop.low(g, r, '#5a7636', '#b0a858'), 0, true); });
    scatter(30, 2.4, (x, z) => { if (Math.hypot(x, z + 2) < 24 || !clear(x, z, 1.8)) return false; put(x, z, r(TAU), r(.9, 1.35), g => r() < .7 ? City.palm(g, r) : Prop.tree(g, r, '#48582c', '#a09a50'), .5); });
    scatter(900, .5, (x, z) => { if (!clear(x, z, .2)) return false; put(x, z, 0, 1, g => Prop.tuft(g, r, '#6a6a34', '#c0a860', .4), 0, true); }); scatter(80, .5, (x, z) => { if (!clear(x, z, .2)) return false; put(x, z, 0, r(.9, 1.4), g => Prop.flower(g, r, ['#f3f0e2', '#f2b84c', '#e06a5a', '#7a8ad8'][r(4) | 0]), 0, true); });
    scatter(18, 1, (x, z) => { if (!clear(x, z, .8)) return false; put(x, z, r(TAU), r(.5, 1), g => Prop.rock(g, r, '#a8906c', .6), .4); });
  },
  field(Z, put, scatter, r) {
    scatter(80, 2.5, (x, z) => { if (fbm(x * .05, z * .05 + 9) < .46) return false; put(x, z, r(TAU), r(1, 1.75), g => r() < .62 ? Prop.tree(g, r) : Prop.fern(g, r), .55); }); scatter(38, 2, (x, z) => put(x, z, r(TAU), r(.6, 1.7), g => Prop.rock(g, r, '#7a756c', .8, '#5c6a34'), .8)); const solid = (x, z, a, k, f, R0) => { if (Z.path(x, z) > R0) put(x, z, a, k, f, R0); };
    for (const [x, z, k] of [[-46, -40, 1.6], [48, -34, 1.7], [-50, 44, 1.8], [44, 42, 1.6], [30, 30, 1.2], [-14, 46, 1.2]]) solid(x, z, r(TAU), k, g => Prop.cliff(g, r, '#7a756c', '#5c6a34'), 2.9 * k);
    for (const [x, z, a] of [[17, -40, .4], [-30, 24, 1.2]]) { put(x, z, a, 1.15, g => Prop.ruin(g, r, '#5c6a34')); for (const q of [-1, 1]) this.cols.push({ x: x + q * 1.55 * Math.cos(a), z: z - q * 1.55 * Math.sin(a), r: .75 }); } solid(35, 22, .3, 1.2, g => Prop.nest(g, r), 1.1); solid(-40, 2, 1, 1.2, g => Prop.nest(g, r), 1.1); scatter(16, 2, (x, z) => put(x, z, r(TAU), r(.9, 1.3), g => Prop.log(g, r), 1.05)); scatter(170, .8, (x, z) => put(x, z, r(TAU), r(.8, 1.5), g => r() < .55 ? Prop.bush(g, r) : Prop.low(g, r), 0, true));
    put(24, -28, .7, 1.4, g => Prop.bones(g)); for (let i = 0; i < 7; i++) this.cols.push({ x: 24 + Math.sin(.7) * i * 1, z: -28 + Math.cos(.7) * i * 1, r: .5 }); put(-34, 34, 2.2, 1.1, g => Prop.bones(g));
    scatter(3000, .2, (x, z) => put(x, z, 0, r(1, 1.9), g => Prop.tuft(g, r, '#40592a', '#9aa450', .5), 0, true)); scatter(330, .4, (x, z) => { const k = noise(x * .06, z * .06); put(x, z, 0, r(.9, 1.5), g => Prop.flower(g, r, k > .6 ? '#f7f2e4' : k > .45 ? '#f2b84c' : '#e0705a'), 0, true); }); scatter(30, 1, (x, z) => put(x, z, r(TAU), r(.6, 1.2), g => Prop.mush(g, r, r() < .5 ? '#d9573f' : '#c98a3a'), 0, true));
    for (let i = 0; i < 46; i++) { const t = r(TAU), d = Z.pond[2] + r(-2.2, .6), x = Z.pond[0] + Math.cos(t) * d, z = Z.pond[1] + Math.sin(t) * d; put(x, z, 0, 1, g => { for (let k = 0; k < 4; k++) { const a = r(-.25, .25), b = r(-.25, .25); g.cyl([a, -.2, b], [a * 1.4, r(1, 1.5), b * 1.4], Skin.toon ? .034 : .022, .015, '#6f9a45', 4, .6); g.cyl([a * 1.4, 1.1, b * 1.4], [a * 1.45, 1.4, b * 1.45], .05, .05, '#8a5c38', 5, .7); } }, 0, true); }
  },
  mount(Z, put, scatter, r) {
    scatter(75, 1.5, (x, z) => put(x, z, r(TAU), r(1, 2.8), g => Prop.rock(g, r, pick2(r, Skin.toon ? ['#a3664a', '#b57d58', '#8a4d38'] : ['#7d4a34', '#8f6246', '#643626']), .85), 1.1)); scatter(52, 1.6, (x, z) => put(x, z, r(TAU), r(.9, 1.5), g => Prop.pine(g, r, '#2c3522', '#6f6a34'), .5)); scatter(14, 2, (x, z) => put(x, z, r(TAU), r(1.2, 2.1), g => { for (let i = 0; i < 5; i++) g.at(r(-.12, .12), Skin.toon ? [0, 1.15, 2.15, 2.95, 3.55][i] : i * 1.05, r(-.12, .12), r(TAU), 1, q => Prop.rock(q, r, i % 2 ? '#c98f5a' : '#a85f3f', 1.15 - i * .16)); }, 1.6));
    for (const [x, z, k] of [[-46, -34, 2], [-10, -34, 1.7], [30, -46, 1.9], [30, 24, 1.6], [-34, 34, 2], [60, 18, 1.7], [-52, 22, 1.5]]) if (Z.path(x, z) > 2.9 * k) put(x, z, r(TAU), k, g => Prop.cliff(g, r, '#8a5840'), 2.9 * k);
    for (const [x, z, a] of [[-34, -1.5, PI / 2], [6, 34, 0]]) { put(x, z, a, 1.7, g => Prop.arch(g, r, Skin.toon ? '#a9694a' : '#8a5840')); for (const q of [-1, 1]) this.cols.push({ x: x + q * 4.4 * Math.cos(a), z: z - q * 4.4 * Math.sin(a), r: 1.7 }); } scatter(10, 1.6, (x, z) => put(x, z, r(TAU), 1.1, g => Prop.log(g, r), 1.1)); scatter(6, 2, (x, z) => put(x, z, r(TAU), 1.15, g => Prop.nest(g, r), 1.1)); scatter(80, .8, (x, z) => put(x, z, r(TAU), r(.7, 1.2), g => Prop.bush(g, r, '#5a4a26', '#b09048'), 0, true));
    scatter(1300, .3, (x, z) => put(x, z, 0, r(.8, 1.3), g => Prop.tuft(g, r, '#6f4a2c', '#c4a060', .46), 0, true)); scatter(60, .6, (x, z) => put(x, z, r(TAU), r(.7, 1.3), g => { for (let i = 0; i < 3; i++) g.at(r(-.25, .25), 0, r(-.25, .25), 0, 1, q => { q.ball([0, .3, 0], [.18, .36, .18], '#6d8b4a', 8); q.ball([0, .66, 0], .07, '#e0587a', 6); }); }, 0, true));
    scatter(16, .8, (x, z) => put(x, z, 0, r(.8, 1.3), g => { g.cyl([0, -.2, 0], [0, .55, 0], .8, .35, '#5a3428', 9); g.cyl([0, .5, 0], [0, .57, 0], .3, .3, '#ff7a2a', 9, -1); }, .8)); put(20, 24, 1.1, 1.5, g => Prop.bones(g));
  },
  snow(Z, put, scatter, r) {
    scatter(105, 2.4, (x, z) => put(x, z, r(TAU), r(1, 1.9), g => Prop.pine(g, r, '#1c3a36', '#48685c', 1), .55)); scatter(42, 2, (x, z) => put(x, z, r(TAU), r(.7, 2), g => Prop.rock(g, r, '#566270', .8, '#c3d3e2'), .9)); for (const [x, z, k] of [[40, -34, 1.8], [-30, -44, 1.9], [-40, 44, 1.8], [44, 40, 1.6], [-8, -20, 1.3]]) if (Z.path(x, z) > 2.9 * k) put(x, z, r(TAU), k, g => Prop.cliff(g, r, '#5f6c7a', '#d5e0ea'), 2.9 * k);
    for (const [x, z, a] of [[26, 2.6, PI / 2], [-26, 5, PI / 2]]) { put(x, z, a, 1.7, g => Prop.arch(g, r, '#8fb8d0', '#e4eef5')); for (const q of [-1, 1]) this.cols.push({ x: x + q * 4.4 * Math.cos(a), z: z - q * 4.4 * Math.sin(a), r: 1.7 }); } put(-22, 30, .7, 1.15, g => Prop.ruin(g, r, '#d5e0ea')); for (const q of [-1, 1]) this.cols.push({ x: -22 + q * 1.55 * Math.cos(.7), z: 30 - q * 1.55 * Math.sin(.7), r: .75 }); scatter(14, 1.8, (x, z) => put(x, z, r(TAU), 1.1, g => Prop.log(g, r, '#dfe8f0'), 1.1));
    scatter(26, 1.6, (x, z) => put(x, z, r(TAU), r(.9, 1.7), g => Prop.crystal(g, r, pick2(r, ['#8fdcf2', '#a9b8f0', '#9fe8d8'])), .7)); scatter(380, .3, (x, z) => put(x, z, 0, r(.7, 1.1), g => Prop.tuft(g, r, '#7d93a6', '#cbd8e0', .36), 0, true)); scatter(40, .5, (x, z) => put(x, z, r(TAU), r(.6, 1.4), g => { g.k = LAY.snow; g.ball([0, .02, 0], [1, .34, .8], '#b9c7d4', 12); g.k = 0; }, 0, true)); put(-20, -26, .4, 1.4, g => Prop.bones(g));
  },
  /** 현재 구역 분위기의 전투장 */
  buildArena() {
    if (this.arena) return; const Z = this.Z, r = seeded(Z.seed + 5), g = new Geo(), t = this.terrain(Z, 44, 44, arenaH), big = { field: (q) => r() < .6 ? Prop.tree(q, r) : Prop.fern(q, r), mount: q => r() < .5 ? Prop.rock(q, r, '#a85f3f', 1.3) : Prop.pine(q, r, '#2c3522', '#6f6a34'), snow: q => r() < .7 ? Prop.pine(q, r, '#1c3a36', '#48685c', 1) : Prop.crystal(q, r) }[Z.id];
    for (let i = 0; i < 46; i++) { const a = r(TAU), d = r(13, 30), x = Math.cos(a) * d, z = Math.sin(a) * d; if (z > 8) continue; g.at(x, arenaH(x, z), z, r(TAU), r(1.1, 1.9), big); } const c = { field: ['#40592a', '#9aa450'], mount: ['#6f4a2c', '#c4a060'], snow: ['#9fb6c4', '#e6f0f5'] }[Z.id];
    for (let i = 0; i < 9; i++) { const a = -PI * (.08 + i / 9 * .84) + r(-.1, .1), d = r(15, 20), x = Math.cos(a) * d, z = Math.sin(a) * d; g.at(x, arenaH(x, z), z, r(TAU), r(.9, 1.4), q => i % 3 === 1 && Z.id !== 'mount' ? Prop.ruin(q, r, Z.id === 'snow' ? '#d5e0ea' : '#5c6a34') : Prop.cliff(q, r, { field: '#7a756c', mount: '#8a5840', snow: '#5f6c7a' }[Z.id], { field: '#5c6a34', snow: '#d5e0ea' }[Z.id])); }
    for (let i = 0; i < 26; i++) { const a = r(TAU), d = r(8, 14), x = Math.cos(a) * d, z = Math.sin(a) * d; g.at(x, arenaH(x, z), z, r(TAU), r(.8, 1.3), q => Z.id === 'snow' ? Prop.rock(q, r, '#566270', .4, '#d5e0ea') : Z.id === 'mount' ? Prop.bush(q, r, '#5a4a26', '#b09048') : Prop.bush(q, r)); }
    for (let i = 0; i < 420; i++) { const a = r(TAU), d = 3 + Math.sqrt(r()) * 13, x = Math.cos(a) * d, z = Math.sin(a) * d; g.at(x, arenaH(x, z), z, 0, 1, q => Z.id === 'field' && r() < .2 ? Prop.flower(q, r, pick2(r, ['#f7f2e4', '#f2b84c', '#e0705a'])) : Prop.tuft(q, r, c[0], c[1], .36)); } t.push({ m: g.mesh(), k: 0, x: 0, z: 0, r: 999, s: true }); this.arena = t;
  },
  draw(cam) {
    const e = cam.eye, fx = cam.at[0] - e[0], fz = cam.at[2] - e[2], l = Math.hypot(fx, fz) || 1, ux = fx / l, uz = fz / l, far = this.Z.env.fr[1] + 2, tan = Math.tan(cam.fov / 2) * Math.max(.75, (R.W / R.H) || 1) * 1.12, gd = R.post ? 48 : 30, V = this.vis || (this.vis = []); let n = 0;
    /* 시야 밖·먼 풀숲은 그리지 않는다 */
    for (const c of this.battle ? this.arena : this.chunks) { /* 카메라가 밖에 있는 벽은 숨긴다 */ if (c.w && e[0] * c.w[0] + e[2] * c.w[1] > c.w[2] - .1) continue; const dx = c.x - e[0], dz = c.z - e[2], d = Math.hypot(dx, dz), z = dx * ux + dz * uz, x = Math.abs(dx * uz - dz * ux); if (c.r < 900 && (d - c.r > (c.g ? gd : far) || z < -c.r || (d > c.r && x > z * tan + c.r * 1.25))) continue; /* 가까운 것부터, 땅은 맨 나중에 그려 가려질 곳을 칠하지 않는다 */ c.d = c.k === 2 ? 1e4 + d : c.r > 900 ? 9e3 : d - c.r; c.sh = c.s && d - c.r < (R.post ? 24 : 14); V[n++] = c; }
    V.length = n; V.sort(nearer); for (let i = 0; i < n; i++) R.draw(V[i].m, IDM, null, V[i].k, V[i].sh); V.length = 0;
    if (this.water && !this.battle) R.draw(this.water, IDM, null, 1, false);
  },
  /* ---- 길찾기: 2m 격자에서 최단 경로를 구한다 ---- */
  buildNav() {
    const Z = this.Z, n = this.nn = Math.ceil(Z.half * 2 / 1.5), N = this.nav = new Uint8Array(n * n), H = new Float32Array(n * n), P = i => -Z.half + (i + .5) * 1.5; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const h = H[j * n + i] = groundH(Z, P(i), P(j)); N[j * n + i] = h > -.85 && Math.max(Math.abs(P(i)), Math.abs(P(j))) < Z.half - 1.8 ? 1 : 0; }
    for (const c of this.cols) { const q = c.r + .85, a = Math.floor((c.x - q + Z.half) / 1.5), b = Math.ceil((c.x + q + Z.half) / 1.5), d = Math.floor((c.z - q + Z.half) / 1.5), e = Math.ceil((c.z + q + Z.half) / 1.5); for (let j = Math.max(0, d); j <= Math.min(n - 1, e); j++) for (let i = Math.max(0, a); i <= Math.min(n - 1, b); i++) if (dist2(P(i), P(j), c.x, c.z) < q) N[j * n + i] = 0; }
    this.navH = H; this.navP = P; const s = this.near(Z.spawn[0], Z.spawn[1], 8), RQ = this.reach = new Uint8Array(n * n), st = []; if (s >= 0) { RQ[s] = 1; st.push(s); }
    while (st.length) { const c = st.pop(), x = c % n, z = c / n | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = x + a, j = z + b, k = j * n + i; if (i < 0 || j < 0 || i >= n || j >= n || RQ[k] || !N[k] || Math.abs(H[k] - H[c]) / 1.5 > .95) continue; RQ[k] = 1; st.push(k); } }
  },
  cell(x, z) { const n = this.nn, h = this.Z.half; return clamp(Math.floor((z + h) / 1.5), 0, n - 1) * n + clamp(Math.floor((x + h) / 1.5), 0, n - 1); },
  /** 출입구에서 걸어서 갈 수 있고 둘레에 여유가 있는 자리인가 */
  open(x, z) { const n = this.nn, c = this.cell(x, z); if (!this.reach[c]) return false; let k = 0; for (const d of [1, -1, n, -n, n + 1, n - 1, 1 - n, -n - 1]) if (this.reach[c + d]) k++; return k >= 7; },
  near(x, z, R0 = 4, reach) { const n = this.nn, N = reach ? this.reach : this.nav, P = this.navP, c = this.cell(x, z), i0 = c % n, j0 = c / n | 0; let b = -1, bd = 1e9; for (let j = Math.max(0, j0 - R0); j <= Math.min(n - 1, j0 + R0); j++) for (let i = Math.max(0, i0 - R0); i <= Math.min(n - 1, i0 + R0); i++) if (N[j * n + i]) { const d = dist2(P(i), P(j), x, z); if (d < bd) { bd = d; b = j * n + i; } } return b; },
  /** 어딘가에 끼었을 때 가장 가까운 안전한 자리로 옮긴다 */
  rescue(o) { const c = this.near(o.x, o.z, 14, true); if (c < 0) return false; o.x = this.navP(c % this.nn); o.z = this.navP(c / this.nn | 0); o.y = groundH(this.Z, o.x, o.z); return true;
  },
  path(ax, az, bx, bz) {
    const n = this.nn, N = this.nav, H = this.navH, P = this.navP, Z = this.Z, ix = v => clamp(Math.floor((v + Z.half) / 1.5), 0, n - 1), near = (x, z) => { let b = -1, bd = 1e9; const i0 = ix(x), j0 = ix(z); for (let j = Math.max(0, j0 - 4); j <= Math.min(n - 1, j0 + 4); j++) for (let i = Math.max(0, i0 - 4); i <= Math.min(n - 1, i0 + 4); i++) if (N[j * n + i]) { const d = dist2(P(i), P(j), x, z); if (d < bd) { bd = d; b = j * n + i; } } return b; };
    const s = near(ax, az), g = near(bx, bz); if (s < 0 || g < 0) return null; const G = new Float32Array(n * n).fill(1e9), F = new Int32Array(n * n).fill(-1), Q = [[0, s]], gx = g % n, gz = g / n | 0; G[s] = 0; let it = 0;
    const push = (f, c) => { let i = Q.length; Q.push([f, c]); while (i) { const p = i - 1 >> 1; if (Q[p][0] <= f) break; [Q[i], Q[p]] = [Q[p], Q[i]]; i = p; } }, pop = () => { const t = Q[0], l = Q.pop(); if (Q.length) { Q[0] = l; let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= Q.length) break; if (c + 1 < Q.length && Q[c + 1][0] < Q[c][0]) c++; if (Q[c][0] >= Q[i][0]) break; [Q[i], Q[c]] = [Q[c], Q[i]]; i = c; } } return t; };
    while (Q.length && it++ < 40000) { const c = pop()[1]; if (c === g) break; const x = c % n, z = c / n | 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b) continue; const i = x + a, j = z + b, k = j * n + i; if (i < 0 || j < 0 || i >= n || j >= n || !N[k] || (a && b && (!N[z * n + i] || !N[j * n + x]))) continue; const w = Math.hypot(a, b), up = (H[k] - H[c]) / (w * 1.5); if (up > 1.15) continue; const v = G[c] + w + Math.abs(up) * .7; if (v < G[k]) { G[k] = v; F[k] = c; push(v + Math.hypot(i - gx, j - gz), k); } } }
    if (F[g] < 0 && g !== s) return null; const o = [[bx, bz]]; for (let c = g, k = 0; c !== s && c >= 0; c = F[c], k++) if (k) o.push([P(c % n), P(c / n | 0)]); return o.reverse();
  },
  jars(r) { this.loot = []; if (this.Z.town) return; const g = new Geo(); Prop.jar(g); this.jar = g.mesh(); const Z = this.Z; for (let k = 0, i = 0; k < (Z.jars || 14) && i < 400; i++) { const x = r(-Z.half + 12, Z.half - 12), z = r(-Z.half + 12, Z.half - 12); if (!this.open(x, z) || Z.path(x, z) < 2) continue; k++; this.loot.push({ x, z, y: groundH(Z, x, z), t: 0, m: M4.compose(M4.id(), x, groundH(Z, x, z), z, 0, r(TAU), 0, 1.25, 1.25, 1.25) }); } },
  /** 충돌을 반영해 이동한다 */
  walk(o, dx, dz, rad = .4) {
    const Z = this.Z, L = Z.half - 1.5; let x = clamp(o.x + dx, -L, L), z = clamp(o.z + dz, -L, L);
    for (const c of this.cols) { const a = x - c.x, b = z - c.z, m = c.r + rad, d = a * a + b * b; if (d < m * m) { const q = Math.sqrt(d) || .01; x = c.x + a / q * m; z = c.z + b / q * m; } }
    const h = groundH(Z, x, z), ok = (a, b, k) => k > -.95 && (k - o.y) / (Math.hypot(a - o.x, b - o.z) + .0001) < 1.7; const st = Math.hypot(x - o.x, z - o.z);
    if (st < .0005) return 0; if (ok(x, z, h)) { o.x = x; o.z = z; } else { const hx = groundH(Z, x, o.z), hz = groundH(Z, o.x, z); if (Math.abs(x - o.x) > .001 && ok(x, o.z, hx)) o.x = x; else if (Math.abs(z - o.z) > .001 && ok(o.x, z, hz)) o.z = z; else return 0; } o.y = groundH(Z, o.x, o.z); return st;
  }
};
const IDM = M4.id(); const pick2 = (r, a) => a[r(a.length) | 0];
function arenaH(x, z) { const d = Math.hypot(x, z); return smooth(11, 34, d) * (fbm(x * .07 + 2, z * .07) * 9 + 1) * (z > 6 ? .25 : 1) + (noise(x * .4, z * .4) - .5) * .12; }
