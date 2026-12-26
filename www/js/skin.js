'use strict';
/* 이음새 없는 공룡. 만들어 둔 종(Skin.make)만 새 몸으로 그리고, 준비가 끝나기 전에는 옛 몸을 쓴다. 주소에 &body=0 을 붙이면 옛 몸으로 비교할 수 있다.
   몸 전체를 '표면까지의 거리' 식 하나로 정의해 한 장의 껍질로 뽑고, 각 점이 여러 뼈를 나누어 따라가게 한다(스키닝).
   뼈 이름·길이·동작은 models.js 의 것을 그대로 쓰므로 animate() 는 바뀌지 않는다.
   껍질 뽑기는 오래 걸리므로 function* 로 만들어 화면이 멈추지 않게 조금씩 나누어 돌린다.
   fine: 껍질의 거칠기. 1 이면 가장 촘촘하다 */
const Skin = { on: !/[?&]body=0/.test(location.search), fine: HQ.on ? 1 : 1.8, make: {}, tpl: new Map(), MAXB: 16, ms: 0, due: Infinity, run: 0, ready: false, slice: 0, toon: !HQ.on && !/[?&]toon=0/.test(location.search) };

/* ---- 거리 함수로 만드는 몸 ---- */
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
class Flesh {
  constructor(bones) { this.bones = bones; this.g = []; this.sub = []; }
  /** 뼈대 곡선 한 줄. pts: [x,y,z,가로 반지름,세로 반지름], w: 점마다 따르는 뼈 {이름: 비율}, k: 앞서 만든 몸과 섞이는 폭 */
  chain(name, pts, w, k, o = {}) {
    const sub = o.sub || 4, S = Geo.curve(pts, sub), W = w.map(q => { const v = new Float32Array(Skin.MAXB); for (const n in q) v[this.bones[n]] = q[n]; return v; }), at = i => { const t = i / sub, j = Math.min(W.length - 2, t | 0), f = smooth(0, 1, t - j); return W[j].map((v, q) => lerp(v, W[j + 1][q], f)); }, segs = [];
    for (let i = 0; i < S.length - 1; i++) {
      const a = S[i], b = S[i + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1e-5, T = d.map(v => v / L), X = vnorm([1 - T[0] * T[0], -T[0] * T[1], -T[0] * T[2]]), Y = vcross(T, X);
      segs.push({ a, b, T, X, Y, L, w0: at(i), w1: at(i + 1), t0: i / (S.length - 1), t1: (i + 1) / (S.length - 1), c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], R: L / 2 + Math.max(a[3], a[4], b[3], b[4]), name });
    } this.g.push({ name, k, segs, cut: o.cut }); return this;
  }
  blob(name, p, r, w, k) { return this.chain(name, [[p[0], p[1], p[2] - r[2] * .5, r[0] * .8, r[1] * .8], [p[0], p[1], p[2], r[0], r[1]], [p[0], p[1], p[2] + r[2] * .5, r[0] * .8, r[1] * .8]], [w, w, w], k, { sub: 2 }); }
  carve(p, r, k) { this.sub.push({ p, r, k }); return this; }
  static seg(s, x, y, z) {
    const a = s.a, dx = x - a[0], dy = y - a[1], dz = z - a[2], T = s.T, h = dx * T[0] + dy * T[1] + dz * T[2], t = h < 0 ? 0 : h > s.L ? 1 : h / s.L, b = s.b, rx = a[3] + (b[3] - a[3]) * t, ry = a[4] + (b[4] - a[4]) * t, e = h - t * s.L, X = s.X, Y = s.Y, u = (dx * X[0] + dy * X[1] + dz * X[2]) / rx, v = (dx * Y[0] + dy * Y[1] + dz * Y[2]) / ry, m = rx < ry ? rx : ry, w = e / m;
    Flesh.t = t; return (Math.sqrt(u * u + v * v + w * w) - 1) * m;
  }
  /** 가까운 조각만 추린 목록 */
  near(c, r, from = this.g) { const o = []; for (const g of from) { const s = g.segs.filter(q => { const x = q.c[0] - c[0], y = q.c[1] - c[1], z = q.c[2] - c[2], e = r + q.R; return x * x + y * y + z * z < e * e; }); if (s.length) o.push({ k: g.k, cut: g.cut, segs: s }); } return o; }
  dist(L, x, y, z) {
    let d = 1; for (const g of L) { let e = 1; for (const s of g.segs) e = smin(e, Flesh.seg(s, x, y, z), .012); const c = g.cut; if (c) e = -smin(-e, -(c.call ? c(x, y, z) : c[0] * x + c[1] * y + c[2] * z - c[3]), .014); d = smin(d, e, g.k); }
    for (const s of this.sub) { const q = Math.hypot(x - s.p[0], y - s.p[1], z - s.p[2]) - s.r; if (q < .05) d = -smin(-d, q, s.k); } return d;
  }
  /** 표면 뽑기: 표면 근처 칸만 계산하고, 칸마다 점 하나를 두어 이웃과 잇는다 */
  *surface(ax, ay, az) {
    const nx = ax.length, ny = ay.length, nz = az.length, F = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => i + nx * (j + ny * k), act = [], N = 4;
    const visit = (i, j, k, M, from) => {
      const i1 = Math.min(nx - 1, i + M), j1 = Math.min(ny - 1, j + M), k1 = Math.min(nz - 1, k + M), c = [(ax[i] + ax[i1]) / 2, (ay[j] + ay[j1]) / 2, (az[k] + az[k1]) / 2], r = Math.hypot(ax[i1] - ax[i], ay[j1] - ay[j], az[k1] - az[k]) / 2, L = this.near(c, r + .1, from); if (!L.length) return; const ie = Math.min(nx, i + M), je = Math.min(ny, j + M), ke = Math.min(nz, k + M);
      const d = this.dist(L, c[0], c[1], c[2]); if (Math.abs(d) > r + .035) { if (d < 0) for (let z = k; z < ke; z++) for (let y = j; y < je; y++) F.fill(-1, id(i, y, z), id(ie, y, z)); return; }
      if (M > N) { const h = M / 2; for (let z = k; z < ke; z += h) for (let y = j; y < je; y += h) for (let x = i; x < ie; x += h) visit(x, y, z, h, L); return; }
      for (let z = k; z < ke; z++) for (let y = j; y < je; y++) for (let x = i; x < ie; x++) F[id(x, y, z)] = this.dist(L, ax[x], ay[y], az[z]); act.push([i, j, k, L]);
    };
    const late = () => performance.now() > Skin.due; for (let k = 0; k < nz; k += 16) for (let j = 0; j < ny; j += 16) { for (let i = 0; i < nx; i += 16) visit(i, j, k, 16, this.g); if (late()) yield; }
    const cell = new Int32Array(nx * ny * nz).fill(-1), P = [], Q = [], own = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], v = new Float32Array(8);
    for (const [i0, j0, k0, L] of act) { if (late()) yield; for (let k = k0; k < Math.min(nz - 1, k0 + N); k++) for (let j = j0; j < Math.min(ny - 1, j0 + N); j++) for (let i = i0; i < Math.min(nx - 1, i0 + N); i++) {
      let m = 0; for (let q = 0; q < 8; q++) if ((v[q] = F[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]) < 0) m++; if (!m || m === 8) continue; let x = 0, y = 0, z = 0, n = 0;
      for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); n++; }
      cell[id(i, j, k)] = P.length; P.push([lerp(ax[i], ax[i + 1], x / n), lerp(ay[j], ay[j + 1], y / n), lerp(az[k], az[k + 1], z / n)]); own.push(L);
    } }
    for (const [i0, j0, k0] of act) { if (late()) yield; for (let k = Math.max(1, k0); k < Math.min(nz - 1, k0 + N); k++) for (let j = Math.max(1, j0); j < Math.min(ny - 1, j0 + N); j++) for (let i = Math.max(1, i0); i < Math.min(nx - 1, i0 + N); i++) {
      const s = F[id(i, j, k)] < 0; const put = (a, b, c, d) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; s ? Q.push([a, b, c, d]) : Q.push([a, d, c, b]); };
      if (F[id(i + 1, j, k)] < 0 !== s) put(cell[id(i, j, k)], cell[id(i, j - 1, k)], cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)]);
      if (F[id(i, j + 1, k)] < 0 !== s) put(cell[id(i, j, k)], cell[id(i, j, k - 1)], cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)]);
      if (F[id(i, j, k + 1)] < 0 !== s) put(cell[id(i, j, k)], cell[id(i - 1, j, k)], cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)]);
    } }
    /* 점을 실제 표면 위로 옮기고 매끈한 법선을 구한다 */
    const e = .004, K = [[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]], gr = (L, p) => { let x = 0, y = 0, z = 0, s = 0; for (const q of K) { const d = this.dist(L, p[0] + q[0] * e, p[1] + q[1] * e, p[2] + q[2] * e); x += q[0] * d; y += q[1] * d; z += q[2] * d; s += d; } return [x / (4 * e), y / (4 * e), z / (4 * e), s / 4]; };
    const Nn = [], fit = (p, i) => { const L = own[i]; for (let q = 0; q < 2; q++) { const g = gr(L, p), l = g[0] * g[0] + g[1] * g[1] + g[2] * g[2] + 1e-6, t = clamp(g[3] / l, -.012, .012); p[0] -= g[0] * t; p[1] -= g[1] * t; p[2] -= g[2] * t; } const g = gr(L, p); return vnorm([g[0], g[1], g[2]]); }; for (let i = 0; i < P.length; i++) { Nn.push(fit(P[i], i)); if (!(i & 63) && late()) yield; }
    /* 뼈 비율: 가까운 조각들의 비율을 섞은 뒤 이웃끼리 몇 번 고르게 한다 */
    const MB = Skin.MAXB, info = [], bind = (p, i) => {
      const o = new Float32Array(MB), D = []; let m = 1e9, best; for (const g of own[i]) for (const s of g.segs) { const d = Flesh.seg(s, p[0], p[1], p[2]); D.push([d, s, Flesh.t]); if (d < m) { m = d; best = D[D.length - 1]; } } let S = 0;
      for (const [d, s, t] of D) { const w = Math.exp(-(d - m) / .02); if (w < .01) continue; S += w; for (let b = 0; b < MB; b++) o[b] += w * lerp(s.w0[b], s.w1[b], t); } for (let b = 0; b < MB; b++) o[b] /= S; const s = best[1], t = best[2]; info.push({ name: s.name, t: lerp(s.t0, s.t1, t), cy: lerp(s.a[1], s.b[1], t), ry: lerp(s.a[4], s.b[4], t) }); return o;
    }; let W = []; for (let i = 0; i < P.length; i++) { W.push(bind(P[i], i)); if (!(i & 63) && late()) yield; }
    const n = P.length; let A = new Float32Array(n * MB), T = new Float32Array(n * MB); const deg = new Uint8Array(n).fill(1); W.forEach((w, i) => A.set(w, i * MB)); for (const q of Q) for (const a of q) deg[a]++;
    for (let r = 0; r < 5; r++) { if (late()) yield; T.set(A); for (const q of Q) for (let i = 0; i < 4; i++) { const a = q[i] * MB, b = q[(i + 1) & 3] * MB; for (let x = 0; x < MB; x++) T[a + x] += A[b + x]; } for (let i = 0; i < n; i++) for (let x = 0; x < MB; x++) T[i * MB + x] /= deg[i]; [A, T] = [T, A]; } W = P.map((_, i) => A.subarray(i * MB, i * MB + MB));
    return { P, N: Nn, W, Q, info };
  }
}
/** 부위에 따라 촘촘함이 다른 눈금 */
const ticks = (a, b, h) => { const o = [a]; while (a < b) { a += h(a); o.push(a); } return o; };

/** 깃털 한 장: 가운데 깃대에서 양쪽으로 살짝 접힌 얇은 판 */
function plume(g, p, dir, nrm, len, wid, col, droop = .12) {
  const D = vnorm(dir), S = vnorm(vcross(nrm, D)), U = vcross(D, S), n = Geo.q < 1 ? 3 : 7, R = [];
  for (let i = 0; i <= n; i++) { const t = 1 - Math.pow(1 - i / n, 1.5), w = wid * (t < .12 ? .25 + t * 4 : Math.pow(Math.max(0, 1 - Math.pow((t - .12) / .88, 2.6)), .5) * (.73 + .27 * Math.min(1, t * 2.4))), q = [0, 1, 2].map(k => p[k] + D[k] * len * t - U[k] * droop * len * t * t); R.push([q, w, t]); }
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) for (const f of [1, -1]) {
    const [a, wa, ta] = R[i], [b, wb, tb] = R[i + 1], N = vnorm([0, 1, 2].map(k => (U[k] + S[k] * s * .35) * f)), pt = (c, w, e) => [0, 1, 2].map(k => c[k] + S[k] * s * w * e - U[k] * w * .28 * e + U[k] * f * .0012), c = (t, e) => C(col(t, e)), v = [[pt(a, wa, 0), ta, 0], [pt(b, wb, 0), tb, 0], [pt(b, wb, 1), tb, 1], [pt(a, wa, 1), ta, 1]]; for (const j of [0, 1, 2, 0, 2, 3]) g.v(v[j][0], N, c(v[j][1], v[j][2]));
  }
}

/** 벨로카랍토르 */
Skin.make[5] = function* (B, L, bones, sp) {
  const pal = sp.c.map((h, i) => { const c = C(h), l = c[0] * .3 + c[1] * .59 + c[2] * .11, k = i === 2 ? .95 : .82; return c.map(v => (l + (v - l) * k) * (i === 1 ? .72 : i ? .85 : .7)); }), [c1, c2, c3] = pal, dk = c1.map(v => v * .3), horny = C('#37302a'), leg = mix('#6b6552', c1, .35);
  const at = (b, p) => { const m = B[b]; return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14], ...p.slice(3)]; }, F = new Flesh(bones), lq = Geo.q < 1;
  /* 몸통·꼬리·목 */
  const spine = [[0, 1.33, -2.38, .010, .010], [0, 1.31, -1.9, .032, .036], [0, 1.28, -1.45, .062, .072], [0, 1.25, -1.02, .105, .125], [0, 1.225, -.66, .155, .195], [0, 1.215, -.3, .21, .27], [0, 1.215, .04, .23, .305], [0, 1.27, .33, .215, .285], [0, 1.4, .55, .165, .215], [0, 1.57, .665, .118, .15], [0, 1.74, .725, .1, .118], [0, 1.87, .8, .1, .108]], b1 = { body: 1 };
  F.chain('body', spine, [b1, b1, b1, b1, b1, b1, b1, b1, b1, { body: .85, head: .15 }, { body: .45, head: .55 }, { head: 1 }], .05, { sub: 5 });
  /* 다리: 엉덩이에서 발끝까지 한 줄 */
  for (const s of [-1, 1]) {
    const n = s > 0 ? 'bR' : 'bL', q = L.find(l => l.n === n), k = n + 'k', f = n + 'f', t = n + 't', { a, b, c, rest } = q, x = v => -s * v, cs = Math.cos(rest) * c, sn = Math.sin(rest) * c;
    F.chain('leg', [at(n, [x(.125), .115, -.05, .07, .13]), at(n, [x(.085), -.02, 0, .118, .2]), at(n, [x(.06), -a * .42, .035, .112, .162]), at(n, [x(.05), -a * .8, .03, .078, .104]), at(n, [x(.05), -a, .01, .06, .074]), at(k, [x(.052), -b * .24, -.034, .062, .086]), at(k, [x(.056), -b * .56, -.022, .042, .054]), at(k, [x(.06), -b * .86, -.004, .032, .04]), at(k, [x(.062), -b, -.006, .036, .046]), at(f, [x(.062), -cs * .5, sn * .5, .029, .033]), at(f, [x(.062), -cs * .86, sn * .86, .038, .034])],
      [{ body: .8, [n]: .2 }, { body: .3, [n]: .7 }, { [n]: 1 }, { [n]: 1 }, { [n]: .5, [k]: .5 }, { [k]: 1 }, { [k]: 1 }, { [k]: 1 }, { [k]: .5, [f]: .5 }, { [f]: 1 }, { [f]: .6, [t]: .4 }], .085);
    const T = { [t]: 1 }, T0 = { [f]: .4, [t]: .6 }, X = x(.062), toe = (p, w) => F.chain('toe', p.map(v => at(t, [X + v[0], v[1], v[2], v[3], v[4]])), w, .02);
    toe([[0, .052, -.02, .034, .032], [0, .036, .075, .031, .03], [0, .031, .155, .028, .027], [0, .024, .235, .021, .02]], [T0, T, T, T]);
    toe([[s * .012, .05, -.02, .03, .03], [s * .05, .034, .055, .028, .028], [s * .09, .029, .115, .025, .025], [s * .122, .022, .175, .019, .018]], [T0, T, T, T]);
    toe([[-s * .014, .056, -.015, .028, .03], [-s * .046, .066, .045, .026, .027], [-s * .062, .1, .085, .024, .025], [-s * .066, .126, .105, .019, .02]], [T0, T, T, T]);
    toe([[0, .066, -.02, .018, .02], [-s * .02, .045, -.06, .015, .016], [-s * .028, .024, -.09, .011, .011]], [T0, T, T]);
  }
  /* 앞발 */
  for (const s of [-1, 1]) { const n = s > 0 ? 'aR' : 'aL', A = { [n]: 1 }; F.chain('arm', [[-.12, .02, -.06, .06, .085], [-.03, -.03, -.06, .06, .072], [.035, -.16, -.1, .041, .05], [.055, -.215, -.04, .034, .037], [.052, -.245, .08, .026, .028], [.045, -.262, .17, .03, .024]].map(p => at(n, [s * p[0], ...p.slice(1)])), [{ body: .85, [n]: .15 }, { body: .4, [n]: .6 }, A, A, A, A], .06); for (const i of [-1, 0, 1]) F.chain('hand', [[.045 + i * .012, -.262, .165, .014, .015], [.047 + i * .027, -.272, .205, .012, .013], [.049 + i * .036, -.292, .245, .009, .009]].map(p => at(n, [s * p[0], ...p.slice(1)])), [A, A, A], .014); }
  /* 머리: 위턱과 아래턱은 입선에서 평평하게 잘라 맞물리고, 턱관절에서만 이어진다 */
  const skull = [[0, -.03, -.13, .085, .1], [0, .025, -.03, .118, .132], [0, .06, .09, .124, .132], [0, .066, .21, .106, .112], [0, .048, .34, .08, .086], [0, .03, .48, .064, .068], [0, .012, .61, .049, .05], [0, -.002, .69, .026, .028]], H = { head: 1 }, J = { jaw: 1 }, jp = [0, -.10575, .02], line = z => -.046 + z * .04;
  const plane = (b, p, n) => { const a = at(b, p), e = at(b, [p[0] + n[0], p[1] + n[1], p[2] + n[2]]), d = vnorm([e[0] - a[0], e[1] - a[1], e[2] - a[2]]); return [...d, d[0] * a[0] + d[1] * a[1] + d[2] * a[2]]; };
  F.chain('head', skull.map(p => at('head', p)), skull.map((_, i) => i ? H : { body: .2, head: .8 }), .05, { cut: plane('head', [0, line(.3), .3], [0, -1, .04]) });
  F.chain('jaw', [[0, -.085, -.07, .084, .06], [0, -.085, .1, .088, .056], [0, -.074, .28, .069, .044], [0, -.056, .46, .053, .034], [0, -.042, .6, .038, .026], [0, -.034, .668, .02, .016]].map(p => at('jaw', [p[0], p[1] - jp[1], p[2] - jp[2], p[3], p[4]])), [{ head: .6, jaw: .4 }, J, J, J, J, J], .03, { cut: plane('jaw', [0, line(.3) - .002 - jp[1], .3 - jp[2]], [0, 1, -.04]) });
  const hx = z => { for (let i = 1; i < skull.length; i++) if (skull[i][2] >= z) { const a = skull[i - 1], b = skull[i], t = (z - a[2]) / (b[2] - a[2]); return lerp(a[3], b[3], t); } return .02; };
  for (const s of [-1, 1]) {
    F.chain('head', [[s * .062, .158, .04, .03, .02], [s * .104, .16, .14, .03, .02], [s * .09, .138, .245, .02, .015], [s * .055, .115, .34, .012, .01]].map(p => at('head', p)), [H, H, H, H], .03); F.blob('head', at('head', [s * .078, .0, -.005]).slice(0, 3), [.045, .07, .075], H, .05);
    F.carve(at('head', [s * .128, .108, .172]).slice(0, 3), .045, .014); F.carve(at('head', [s * .04, .034, .635]).slice(0, 3), .011, .008);
  }
  const m = lq ? 2.1 : Skin.fine, S = yield* F.surface(ticks(-.46, .46, () => .0135 * m), ticks(-.03, 2.17, y => (y < .16 || y > 1.7 ? .0105 : .018) * m), ticks(-2.42, 1.55, z => (z > .82 ? .0105 : z > -.27 && z < .1 ? .014 : z < -1.2 ? .026 : .018) * m));
  /* 색: 등은 짙고 배는 밝으며, 주황 줄무늬는 테두리가 어둡고 굵기가 고르지 않다 */
  const col = (p, n, q) => {
    const nz = fbm(p[2] * 6 + 30, p[1] * 6 + Math.abs(p[0]) * 5), a = (p[1] - q.cy) / q.ry; let c;
    const band = (st, k) => { st -= (1 - k) * .55; const v = smooth(0, .25, k); c = mix(c, dk, .75 * v * (smooth(.1, .32, st) - smooth(.42, .56, st))); c = mix(c, c3, .92 * v * smooth(.42, .54, st)); };
    if (q.name === 'body') { c = mix(c2, c1, smooth(-.62, -.02, a + (nz - .5) * .5)); c = mix(c, dk, .5 * smooth(.55, 1, a)); band(Math.sin(p[2] * 21 + (nz - .5) * 4.5 + a * 1.3 + Math.sin(p[2] * 5.3) * .8), smooth(-.4, .75, a)); }
    else if (q.name === 'leg') { const t = q.t; c = mix(mix(c2, c1, smooth(-.7, .1, n[0] * Math.sign(p[0]) + .25 + (nz - .5) * .4)), leg, smooth(.36, .56, t)); band(Math.sin(p[2] * 21 + p[1] * 9 + (nz - .5) * 4.5), (1 - smooth(.2, .5, t)) * smooth(-.2, .8, n[0] * Math.sign(p[0])) * .85); c = mix(c, dk, .45 * smooth(.5, .7, Math.sin(p[1] * 46 + nz * 5)) * smooth(.5, .7, t)); }
    else if (q.name === 'toe') c = mix(leg, horny, .35 + .4 * smooth(.3, 1, q.t));
    else if (q.name === 'arm' || q.name === 'hand') c = mix(c1, leg, smooth(.4, .95, q.name === 'hand' ? 1 : q.t));
    else {
      const h = hl(p), z = h[2], y = h[1]; if (q.name === 'jaw') c = mix(c2, c1, .1 + .25 * nz); else { c = mix(c2, c1, smooth(-.03, .045, y + (nz - .5) * .05)); c = mix(c, dk, .55 * smooth(.075, .13, y - z * .05) * smooth(.75, .3, z)); c = mix(c, c3, .9 * smooth(.036, .02, Math.abs(y - .055 - Math.max(0, .1 - z) * .2)) * smooth(.36, .1, z) * smooth(.06, .09, Math.abs(h[0]))); c = mix(c, dk, .6 * smooth(.5, .69, z)); }
      const ey = Math.hypot(Math.abs(h[0]) - .112, y - .108, z - .172); c = mix(c, '#15100d', smooth(.062, .044, ey)); if (Math.hypot(Math.abs(h[0]) - .04, y - .034, z - .635) < .0115) c = C('#120d0b');
      const up = at('head', [0, 1, 0]), o = at('head', [0, 0, 0]), dn = -(n[0] * (up[0] - o[0]) + n[1] * (up[1] - o[1]) + n[2] * (up[2] - o[2])); if (q.name === 'head' && z > .06 && dn > .6 && y < .0) c = mix(c, '#5e2626', smooth(.6, .9, dn)); if (q.name === 'jaw' && z > .02 && dn < -.45) c = mix(c, '#6e2d2c', smooth(.45, .8, -dn));
    } const k = .8 + .4 * nz; return [c[0] * k, c[1] * k, c[2] * k];
  };
  const hm = B.head, hs2 = hm[0] * hm[0] + hm[1] * hm[1] + hm[2] * hm[2], hl = p => { const x = p[0] - hm[12], y = p[1] - hm[13], z = p[2] - hm[14]; return [(hm[0] * x + hm[1] * y + hm[2] * z) / hs2, (hm[4] * x + hm[5] * y + hm[6] * z) / hs2, (hm[8] * x + hm[9] * y + hm[10] * z) / hs2]; };
  S.C = S.P.map((p, i) => col(p, S.N[i], S.info[i]));
  /* 한 뼈에만 붙는 단단한 것들: 눈·이빨·발톱·깃털 */
  const X = {}, on = (b, fn, k = 0) => { const g = X[b] || (X[b] = new Geo()); g.m = B[b]; g.k = k; fn(g); };
  on('head', g => { for (const s of [-1, 1]) {
    const e = [s * .083, .107, .172], G = vnorm([s * .9, .06, .4]), pt = r => [e[0] + G[0] * r, e[1] + G[1] * r, e[2] + G[2] * r]; g.ball(e, .0425, n => { const d = n[0] * G[0] + n[1] * G[1] + n[2] * G[2]; return d > .5 ? mix('#f0b52c', '#c8621a', smooth(.95, .5, d)) : '#15100d'; }, 22, -.1);
    const P = pt(.0385), S = vnorm(vcross([0, 1, 0], G)), ring = r => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => { const t = i / 12 * TAU, x = Math.cos(t) * .0052 * r, y = Math.sin(t) * .019 * r; return [P[0] + S[0] * x + G[0] * .0046, P[1] + y, P[2] + S[2] * x + G[2] * .0046 * (1 - r * .2)]; }); const a = ring(1), c = pt(.0438); for (let i = 0; i < 12; i++) for (const v of [c, a[i], a[(i + 1) % 12]]) g.v(v, G, C('#070504'), LAY.smooth); g.ball([c[0] + S[0] * .008, c[1] + .012, c[2] + S[2] * .008], .0042, '#ffffff', 6, -1);
    for (let i = 0; i < 11; i++) { const z = .19 + i * .044, l = [.03, .021, .034, .024, .036, .022, .031, .024, .026, .018, .018][i], x = hx(z) * .8; horn(g, [s * x, line(z) + .016, z], [s * .06, -1, -.12], l + .014, .0078 - i * .0002, '#d9cba6', 0); }
  } }, LAY.smooth);
  on('jaw', g => { for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = .23 + i * .045, l = .016 * (i % 2 ? .7 : 1); horn(g, [s * (hx(z) * .84 - .016), line(z) - .012 - jp[1], z - jp[2]], [s * .1, 1, -.1], l + .012, .0075, '#ddd0b0', 0); } g.k = LAY.smooth; g.loft([[0, line(.1) - .012, .1, .034, .012], [0, line(.28) - .002, .28, .03, .011], [0, line(.44) - .004, .44, .021, .008], [0, line(.53) - .004, .53, .004, .003]].map(p => [p[0], p[1] - jp[1], p[2] - jp[2], p[3], p[4]]), 10, '#8e3f40', 3); }, LAY.smooth);
  for (const s of [-1, 1]) { const n = s > 0 ? 'bR' : 'bL', x = -s * .062; on(n + 't', g => { horn(g, [x, .027, .235], [0, -.02, 1], .078, .0155, horny, -.2); horn(g, [x + s * .122, .025, .175], [s * .42, -.02, 1], .066, .0135, horny, -.2); horn(g, [x - s * .028, .026, -.088], [-s * .1, -.25, -1], .035, .009, horny, 0); g.loft([0, .2, .4, .6, .8, 1].map(t => { const a = lerp(1.35, -.95, t), r = .072; return [x - s * .067, .118 + (Math.sin(a) - Math.sin(1.9)) * r + .012, .108 + (Math.cos(a) - Math.cos(1.9)) * r - .018, .0135 * (1 - t) + .001, .02 * (1 - t) + .001]; }), 9, t => mix('#8b7a5c', '#2a231d', t), 2); }, LAY.smooth); }
  const qk = LAY.thatch, tipped = (a, b, c, i = 0) => (t, e) => mix(t > .88 ? c : t > .68 ? b : t > .6 ? dk : a, dk, (e ? .0 : .3) + (i % 2) * .16);
  for (const s of [-1, 1]) on(s > 0 ? 'aR' : 'aL', g => {
    for (const i of [-1, 0, 1]) { g.k = LAY.smooth; horn(g, [s * (.049 + i * .036), -.29, .24], [s * i * .25, -.55, .8], .06, .0085, horny, -.5); } g.k = qk;
    for (let r = 0; r < 2; r++) { const N = r ? 9 : 12; for (let i = 0; i < N; i++) { const t = i / (N - 1), p = t < .4 ? [lerp(.035, .055, t / .4), lerp(-.15, -.215, t / .4), lerp(-.11, -.04, t / .4)] : [.055, lerp(-.215, -.258, (t - .4) / .6), lerp(-.04, .165, (t - .4) / .6)]; plume(g, [s * (p[0] + .018 + r * .016), p[1] + .006, p[2] - .008], [s * lerp(.2, .42, t), lerp(-.3, -.62, t), -1], [s, .35, .1], (r ? .17 : lerp(.31, .4, Math.sin(t * PI * .8))) * lerp(1, .85, t), r ? .026 : .033, r ? (u => mix(c1, dk, .5 * u)) : tipped(c1, c3, c2, i), .1); } }
  }, qk);
  on('body', g => {
    const cy = z => { for (let i = 1; i < spine.length; i++) if (spine[i][2] >= z) { const a = spine[i - 1], b = spine[i], t = (z - a[2]) / (b[2] - a[2]); return a.map((v, k) => lerp(v, b[k], t)); } return spine[0]; };
    for (let i = 0; i < 15; i++) { const t = i / 14, z = lerp(-1.42, -2.36, t), c = cy(z); for (const s of [-1, 1]) for (const r of [0, 1]) { if (r && lq) continue; plume(g, [s * c[3] * .7, c[1] + r * .012, z], [s * lerp(.62, .14, t), .06, -1], [s * .15, 1, 0], lerp(.2, .43, smooth(0, .8, t)) * (r ? .5 : 1), r ? .026 : .036, r ? (u => mix(c1, dk, .45 * u)) : tipped(c1, c3, c2, i), .06); } }
    if (!lq) for (let i = 0; i < 17; i++) { const t = i / 16, j = lerp(7.3, 10.5, t), q = Math.min(spine.length - 2, j | 0), f = j - q, c = spine[q].map((v, k) => lerp(v, spine[q + 1][k], f)), d = vnorm([0, spine[q + 1][1] - spine[q][1], spine[q + 1][2] - spine[q][2]]); for (const x of [-1, -.5, 0, .5, 1]) { const a = x * .75 + (i % 2 ? .12 : -.12), up = [Math.sin(a), Math.cos(a) * d[2], -Math.cos(a) * d[1]]; plume(g, [c[0] + up[0] * c[3], c[1] + up[1] * c[4], c[2] + up[2] * c[4]], [up[0] * .62 - d[0], up[1] * .62 - d[1], up[2] * .62 - d[2]], up, (.11 + .05 * smooth(.0, .6, t)) * (.85 + .3 * hash2(i, x * 2 + 9)), .021, u => u > .62 ? mix(c3, c1, (i % 3) * .3) : mix(dk, c1, .2 + u * .5), .3); } }
  }, qk);
  on('head', g => { for (let r = 0; r < 3; r++) for (let i = 0; i < 5 + r; i++) { const x = (i / (4 + r) - .5) * 2; plume(g, [x * .062, .13 + .024 * (1 - x * x) - r * .03, .01 - r * .045], [x * .28, .62 - r * .2, -1], [x * .5, 1, .5], (.2 - .02 * r) * (1 - .25 * Math.abs(x)), .023, u => u > .55 ? c3 : mix(dk, c1, .5 + u), -.12); } }, qk);
  return { S, X, seat: topAt(Geo.curve(spine, 5), .12) };
};

/** Blender 에서 구운 몸(www/dino/번호.js)이 있는 종. 받지 못하면 제작기로 빚은 몸을 쓴다 */
Skin.baked = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30]);
Skin.load = id => new Promise((ok, no) => { if (window.DINO && DINO[id]) return ok(); const s = document.createElement('script'); s.src = `dino/${id}.js`; s.onload = ok; s.onerror = no; document.head.append(s); }).then(() => Promise.all(['col', 'nrm'].map(k => { const i = new Image(); i.src = DINO[id][k]; return i.decode().then(() => i); })));
Skin.tex = im => im.map(i => { const gl = R.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.activeTexture(gl.TEXTURE0); return t; });
/* 점 하나는 20바이트: 자리 6, 결 방향 4, 그림 자리 4, 뼈 3, 비율 3 */
Skin.part = function* (raw, D, [o, n, io, t], X, bones, tex) { const v = new DataView(raw), S = { P: [], N: [], C: [], W: [], Q: [], I: new Uint16Array(raw, io, t * 3) }, [lo, hi] = D.box; for (let i = 0; i < n; i++) { const p = o + i * 20, w = new Float32Array(D.bones.length); S.P.push([0, 1, 2].map(k => lo[k] + v.getUint16(p + k * 2, true) / 65535 * (hi[k] - lo[k]))); S.N.push([0, 1, 2].map(k => v.getInt8(p + 6 + k) / 127)); S.C.push([v.getUint16(p + 10, true) / 65535, v.getUint16(p + 12, true) / 65535, 0]); for (let k = 0; k < 3; k++) w[v.getUint8(p + 14 + k)] += v.getUint8(p + 17 + k) / 255; S.W.push(w); if (!(i & 255) && performance.now() > Skin.due) yield; } const m = yield* Skin.mesh({ S, X, seat: D.seat, toon: Array(4).fill(C(D.line)) }, bones); m.tex = tex; return m; };
Skin.bake = function* (id, B, bones) {
  let im, bad; Skin.load(id).then(r => im = r, e => bad = e || 1); while (!im && !bad) yield; if (bad) { console.warn('구운 몸을 받지 못함', id, bad); return null; }
  const D = DINO[id], raw = Uint8Array.from(atob(D.bin), c => c.charCodeAt(0)).buffer; yield;
  const tex = Skin.tex(im); yield;
  const X = {}, g = X.head = new Geo(); g.m = B.head; g.k = LAY.smooth; for (const s of [-1, 1]) Toon.eye(g, [s * D.eye[0], D.eye[1], D.eye[2]], D.eye[3], s, D.iris || '#e8811c', D.lid, D.fierce ?? -.25, [.7, .06, .72], [.56, .05, .83], 1.14);
  /* 이빨과 발톱 */ const bone = C('#fff6e0'), root = C('#f0d9ae'); for (const [b, x, y, z, u, v, w, l, r, k] of D.cones) { const g = X[b] || (X[b] = new Geo()), m = g.m; g.m = null; g.k = LAY.smooth; Toon.cone(g, [x - u * l * .25, y - v * l * .25, z - w * l * .25], [u, v, w], l * 1.25, r, t => mix(root, bone, smooth(.12, .5, t)), k); g.m = m; }
  const part = q => Skin.part(raw, D, q, X, bones, tex);
  const hi = yield* part(D.hi), lo = yield* part(D.lo); hi.lo = lo; return { hi, lo };
};
/** 뼈의 기준 자세를 정하고 껍질을 만든다. 서 있는 자세를 기준으로 삼아 평소 모습이 가장 덜 일그러진다 */
Skin.build = function* (id) {
  const T = dinoTemplate(id), quad = SP[id].b === 'quad', B = {}, bones = { body: 0 }, go = (n, pm) => { const r = [0, 0, 0], s = n.name === 'head' ? T.hs : 1; if (n.name === 'jaw') r[0] = .5; if (n.name === 'aL' || n.name === 'aR') r[0] = -.1; const l = T.legs.find(q => q.n === n.name.slice(0, 2)); if (l && Skin.pose[n.name]) r[0] = Skin.pose[n.name]; const w = M4.mul(M4.id(), pm, M4.compose(M4.id(), ...n.p, ...r, s, s, s)); B[n.name] = w; if (n.name !== 'root' && !(n.name in bones)) bones[n.name] = Object.keys(bones).length; for (const k of n.kids) go(k, w); if (l && n.name === l.n + 'f' && !quad) { const p = [0, -l.c * Math.cos(l.rest), l.c * Math.sin(l.rest)]; B[l.n + 't'] = M4.mul(M4.id(), w, M4.compose(M4.id(), ...p, 0, 0, 0, 1, 1, 1)); bones[l.n + 't'] = Object.keys(bones).length; } };
  Skin.pose = {}; for (const l of T.legs) { const o = [0, 1, 2].map(() => ({ r: [0, 0, 0] })); solveLeg(...o, l.y, 0, 0, l.a, l.b, l.c, l.rest, l.s, l.rest); Skin.pose[l.n] = o[0].r[0]; Skin.pose[l.n + 'k'] = o[1].r[0]; Skin.pose[l.n + 'f'] = o[2].r[0]; }
  go(T, M4.id()); if (Skin.toon && Skin.baked.has(id)) { const j = B.jaw; B.jaw = M4.compose(M4.id(), j[12], j[13], j[14], .36, 0, 0, T.hs, T.hs, T.hs); const k = yield* Skin.bake(id, B, bones); /* 가만히 있을 때도 입을 살짝 벌리고 웃게 한다 */ B.jaw = M4.compose(M4.id(), j[12], j[13], j[14], .36 - (window.DINO && DINO[id]?.jo || .15), 0, 0, T.hs, T.hs, T.hs); if (k) return { ...k, bones: Object.keys(bones), inv: Object.keys(bones).map(n => Skin.inv(B[n])), toe: !quad && T.legs.length > 0 }; B.jaw = j; } const inv = Object.entries(bones).map(([n]) => Skin.inv(B[n])), Bj = M4.mul(M4.id(), B.jaw, M4.compose(M4.id(), 0, 0, 0, Skin.toon ? .13 : -.055, 0, 0, 1, 1, 1)), mk = function* (q) { const g = Skin.make[id](B, T.legs, bones, SP[id]); for (;;) { const o = Geo.q; let r; Geo.q = q; try { r = g.next(); } finally { Geo.q = o; } if (r.done) { const M = yield* Skin.mesh(r.value, bones); return M; }; yield; } }; B.jaw = Bj;
  const hi = yield* mk(1); yield; const lo = yield* mk(.5); hi.lo = lo; /* 그림자는 가벼운 껍질로 그린다 */ return { hi, lo, bones: Object.keys(bones), inv, toe: !quad && T.legs.length > 0 };
};
/** 새 몸을 쓰는 종인가. 만화풍은 모든 종, 사실풍은 트리케라토스와 고화질 전투의 벨로카랍토르(5)만 있다 */
Skin.has = id => !!Skin.make[id] && (Skin.toon || id !== 5 || HQ.on);
/** 만들 종의 차례표. 만화풍은 화면에 나올 종만 그때그때 만들고, 예전 방식은 처음에 모두 만든다 */
Skin.q = [];
Skin.rk = new Map(); Skin.lazy = false;
Skin.want = id => {
  if (Skin.tpl.has(id) || Skin.now === id) return; const p = Game.p, r = Skin.lazy ? 2 : Battle.on || p && p.team && p.team.some(d => d.sp === id) ? 0 : 1; /* 우리 편과 전투에 나온 종, 들판의 종, 도감 그림 순서로 만든다 */
  if (Skin.q.includes(id)) { if (r >= Skin.rk.get(id)) return; } else Skin.q.push(id); Skin.rk.set(id, r); Skin.q.sort((a, b) => (Skin.rk.get(a) ?? 1) - (Skin.rk.get(b) ?? 1)); if (!Skin.busy) Skin.work();
};
/** 구운 몸 하나는 그림이 커서(약 11MB) 안 쓰면 메모리에서 치운다. 다시 필요하면 받아 둔 파일로 만든다 */
Skin.drop = id => { const T = Skin.tpl.get(id); if (!T || !T.hi.tex) return; for (const t of T.hi.tex) R.gl.deleteTexture(t); for (const m of [T.hi, T.lo]) { for (const b of m.xb) R.gl.deleteBuffer(b); R.free(m); } Skin.tpl.delete(id); };
/** 이 지역과 우리 편에 없는 종을 치운다 */
Skin.trim = (use = []) => { const Z = World.Z, p = Game.p, on = new Set([...use, ...SP.filter(s => s.z === Z.id).map(s => s.id), ...(Z.lord ? [Z.lord.sp] : []), ...(p ? p.team.map(d => d.sp) : [])]); for (const id of [...Skin.tpl.keys()]) if (!on.has(id)) Skin.drop(id); };
/** 새 몸이 다 되면 화면에 떠 있던 옛 초상화도 바꾼다 */
Skin.fresh = id => { for (const k of [id, 'b' + id]) { const o = thumbs.get(k); if (!o) continue; thumbs.delete(k); const L = [...document.images].filter(i => i.src === o); if (L.length) { const u = thumb(id, k !== id); for (const i of L) i.src = u; } } };
Skin.prepare = function () { const old = [...Skin.tpl.keys(), ...Skin.q]; if (Skin.now !== undefined) old.push(Skin.now); Skin.run++; Skin.busy = false; Skin.now = undefined; Skin.tpl.clear(); Skin.ready = false; Skin.ms = 0; Skin.q = Skin.toon ? old : Object.keys(Skin.make).map(Number).filter(Skin.has); Skin.work(); };
/** 한 번에 몇 밀리초씩만 일하고 화면에 자리를 내준다 */
Skin.work = function () {
  const run = Skin.run; Skin.busy = true; Skin.ready = false; let g;
  const go = () => { if (run !== Skin.run || !Skin.on) return; const t = performance.now(); Skin.due = t + 7; try { if (!g) { if (!Skin.q.length) { Skin.busy = false; Skin.now = undefined; Skin.ready = true; return; } g = Skin.build(Skin.now = Skin.q.shift()); } const r = g.next(); if (r.done) { const id = Skin.now; Skin.tpl.set(id, r.value); g = null; Skin.now = undefined; Skin.fresh(id); } } catch (e) { console.warn('새 몸을 만들지 못함', Skin.now, e); delete Skin.make[Skin.now]; g = null; } const d = performance.now() - t; Skin.ms += d; Skin.slice = Math.max(Skin.slice, d); setTimeout(go, 4); }; setTimeout(go, Skin.toon ? 0 : 60);
};
/** 회전·이동·고른 배율만 있는 행렬의 역행렬 */
Skin.inv = m => { const s = 1 / (m[0] * m[0] + m[1] * m[1] + m[2] * m[2]), o = M4.id(); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 4 + j] = m[j * 4 + i] * s; for (let j = 0; j < 3; j++) o[12 + j] = -(o[j] * m[12] + o[4 + j] * m[13] + o[8 + j] * m[14]); return o; };
Skin.mesh = function* ({ S, X, seat, toon }, bones) {
  const gl = R.gl, nS = S.P.length; let n = nS; for (const b in X) n += X[b].d.length / 10; const D = new Float32Array(n * 10), A = new Uint8Array(n * 8), I = new Uint32Array(S.Q.length * 6 + (S.I ? S.I.length : 0) + n - nS); let o = 0, i = 0;
  for (let v = 0; v < nS; v++) { if (!(v & 255) && performance.now() > Skin.due) yield; D.set(S.P[v], v * 10); D.set(S.N[v], v * 10 + 3); D.set(S.C[v], v * 10 + 6); const w = S.W[v], t = [...w.keys()].filter(b => b && w[b] > .004).sort((a, b) => w[b] - w[a]).slice(0, 3), z = [w[0], ...t.map(b => w[b])], s = z.reduce((a, b) => a + b, 0) || 1; let left = 255; for (let q = 1; q < 4; q++) { A[v * 8 + q] = t[q - 1] || 0; const e = Math.round((z[q] || 0) / s * 255); A[v * 8 + 4 + q] = e; left -= e; } if (left < 0) { A[v * 8 + 5] += left; left = 0; } A[v * 8 + 4] = left; }
  for (const [a, b, c, d] of S.Q) { I.set([a, b, c, a, c, d], i); i += 6; } if (S.I) { I.set(S.I, i); i += S.I.length; } o = nS;
  for (const b in X) { const d = X[b].d, c = d.length / 10; D.set(d, o * 10); for (let v = 0; v < c; v++) { const q = (o + v) * 8; if (b === 'body') A[q + 4] = 255; else { A[q + 1] = bones[b]; A[q + 5] = 255; } I[i++] = o + v; } o += c; }
  /* 테두리는 뒷면만 그려 만들므로 모든 면의 방향을 바깥으로 맞춘다 */
  if (toon) for (let t = 0; t < I.length; t += 3) { const a = I[t] * 10, b = I[t + 1] * 10, c = I[t + 2] * 10, u = [0, 1, 2].map(k => D[b + k] - D[a + k]), v = [0, 1, 2].map(k => D[c + k] - D[a + k]), x = vcross(u, v); if (x[0] * (D[a + 3] + D[b + 3] + D[c + 3]) + x[1] * (D[a + 4] + D[b + 4] + D[c + 4]) + x[2] * (D[a + 5] + D[b + 5] + D[c + 5]) < 0) { const w = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = w; } if (!(t % 3072) && performance.now() > Skin.due) yield; }
  yield; const m = R.mesh(D); gl.bindVertexArray(m.a); const b = gl.createBuffer(), e = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, A, gl.STATIC_DRAW); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, false, 8, 0); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, 8, 4); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.bindVertexArray(null); m.x = I.length; m.xb = [b, e]; m.seat = seat; if (toon) m.toon = new Float32Array(toon.flatMap(c => [...C(c)])); return m;
};

if (Skin.on) {
  /* 셰이더: 뼈 행렬을 섞는 부분만 끼워 넣는다 */
  const prog = R.prog, cut = (s, a, b) => { if (!s.includes(a)) throw new Error('셰이더에서 끼울 자리를 찾지 못함: ' + a); return s.replace(a, b); };
  R.prog = function (v, f, d) {
    const v0 = v, f0 = f; if (!Skin.on) return prog.call(this, v, f, d);
    if (v === VS || v === DVS) { v = cut(v, 'uniform highp mat4 M;', `layout(location=3)in vec4 bi;layout(location=4)in vec4 bw;uniform highp mat4 J[${Skin.MAXB}];uniform highp int SN;uniform highp mat4 M;`); v = cut(v, 'float k=max(0.,-q.z-.35);', 'float k=max(0.,-q.z-.35);highp mat4 Z=M;if(SN>0){k*=bw.x;Z=J[int(bi.x)]*bw.x+J[int(bi.y)]*bw.y+J[int(bi.z)]*bw.z+J[int(bi.w)]*bw.w;}'); v = cut(v, 'vec4 W=M*vec4(q,1.);', 'vec4 W=Z*vec4(q,1.);'); v = cut(v, 'nn=mat3(M)*n;', 'nn=mat3(Z)*n;'); if (Skin.toon && v0 === VS) { v = cut(v, 'uniform highp int SN;', 'uniform highp int SN;out highp mat3 ZM;uniform highp float OL;'); v = cut(v, 'nn=mat3(Z)*n;', 'nn=mat3(Z)*n;ZM=mat3(Z);'); v = cut(v, 'gl_Position=VP*W;', 'vec4 G=VP*W;if(OL>0.){G=VP*vec4(W.xyz+normalize(nn)*OL*G.w,1.);/* 먹선을 살짝 뒤로 물려 맞닿은 면 위로 번지지 않게 한다 */G.z+=.005/G.w;}gl_Position=G;'); } }
    if (f === FS || f === HQ_FS) { f = cut(f, 'uniform vec4 F;', 'uniform vec4 F;uniform highp int SN;'); if (f.includes('tri(lp*2.5,n,5.,.8)')) f = cut(f, 'tri(lp*2.5,n,5.,.8)', 'tri(lp*(SN>0?3.9:2.5),n,5.,SN>0?.6:.8)'); if (f.includes('float k=l==5?1.15:')) f = cut(f, 'float k=l==5?1.15:', 'float k=l==5?(SN>0?1.75:1.15):'); f = cut(f, 'N=normalize(mat3(M)*n);', 'N=SN>0?normalize(normalize(nn)+mat3(M)*(n-ll)):normalize(mat3(M)*n);'); if (Skin.toon && f0 === FS) f = toonFS(f, cut); } try { return prog.call(this, v, f, d); } catch (e) { /* 이 기기에서 안 되면 옛 몸으로 */ if (!Skin.on || v === v0) throw e; Skin.on = false; console.warn(e); return prog.call(this, v0, f0); }
  };
  /* 만화풍 빛: 밝은 쪽과 그늘을 두 단계로 나누고, 무늬 경계를 화면에서 또렷하게 자른다 */
  const toonFS = (f, cut) => {
    f = cut(f, 'uniform highp int SN;', 'uniform highp int SN,TN,TX;in highp mat3 ZM;uniform sampler2D CT,NT;uniform vec4 FA;uniform highp float OL;uniform vec3 PC[4];uniform float CS;const vec2 SO[8]=vec2[8](vec2(.9,.35),vec2(-.35,.9),vec2(-.9,-.35),vec2(.35,-.9),vec2(1.5,1.9),vec2(-1.9,1.5),vec2(-1.5,-1.9),vec2(1.9,-1.5));float ed(float v){float e=max(fwidth(v)*.8,.02);return smoothstep(.5-e,.5+e,v);}');
    f = cut(f, 'void main(){', TWorld.lib + 'void main(){float ik=1.,gw=0.;'); f = cut(f, 'if(ly>=20){', 'if(OL>0.&&(ly>=20||cc.a<-.8))discard;' + TWorld.alb + 'else if(ly>=20){'); f = cut(f, 'float f=smoothstep(FR.x,FR.y,D),z=exp(-max(w.y-1.,0.)*.09);f=max(f,smoothstep(8.,FR.y,D)*.45*z)*.93;', 'float f=smoothstep(FR.x,FR.y,D)*.94;if(K>3&&FR.x<800.)ik=F.a<.99?0.:smoothstep(15.,20.,D);ik*=1.-f;'); f = cut(f, 'vec3(1./2.2)),1.);}', 'vec3(1./2.2)),ik);}');
    f = cut(f, 'else if(K==6){vec2 f=vec2(lp.x/.17+.5,', 'else if(TN>0&&K!=6){/* Blender 에서 구운 몸: 색과 결을 그림에서 읽는다 */if(TX>0&&ly==9&&cc.a==0.){a=pow(texture(CT,cc.rg).rgb,vec3(2.2));vec4 nt=texture(NT,cc.rg);N=normalize(ZM*(nt.xyz*2.-1.));if(TX==1)gw=(1.-nt.a)*1.25;/* 용암, 오로라처럼 스스로 빛나는 정도 */if(TX>1&&nt.a>.7){/* 주인공의 눈과 입 */vec2 f=(lp.xy-FA.xy)/FA.zw+.5;if(f.x>0.&&f.x<1.&&f.y>0.&&f.y<1.){vec4 t=texture(FT,vec2((f.x+(BK>.5?1.:0.))*.5,1.-f.y));t*=smoothstep(.7,.95,nt.a);a=pow(pow(a,vec3(1./2.2))*(1.-t.a)+t.rgb,vec3(2.2));}}}else if(SN==2&&ly==9&&cc.a==0.){a=mix(PC[0],PC[1],ed(cc.r));a=mix(a,PC[2],ed(cc.g));a=mix(a,PC[3],ed(cc.b));a*=.94+.12*ns(lp.xy*9.+lp.z*7.);}}else if(K==6){vec2 f=vec2(lp.x/(TN>0?.22:.17)+.5,');
    /* 그림자: 여덟 번 훑어 가장자리를 부드럽게 하고, 들판에는 흘러가는 구름 그늘을 얹는다 */
    f = cut(f, 'float e=.9/1400.;s=0.;q.z-=.0016;s+=texture(S,q+vec3(e,e,0));s+=texture(S,q+vec3(-e,e,0));s+=texture(S,q+vec3(e,-e,0));s+=texture(S,q+vec3(-e,-e,0));s*=.25;', 's=0.;q.z-=.0016;for(int i=0;i<8;i++)s+=texture(S,q+vec3(SO[i]/1500.,0.));s*=.125;');
    f = cut(f, 'float d=dot(N,L),df=', 'if(CS>0.){vec2 e=w.xz*.115+vec2(T*.05,T*.027);float cs=sin(e.x+1.7*sin(e.y*.7))+sin(e.y*1.13+1.3*sin(e.x*.6+2.))+.4*sin(e.x*2.7-e.y*2.1);s*=1.-.42*CS*smoothstep(.55,1.05,cs);}float d=dot(N,L),df=');
    return cut(f, 'if(K==1){c+=LC*pow', `if(TN>0){float li=(TX>0?mix(smoothstep(-.1,.24,d),smoothstep(-.45,1.,d),.62):smoothstep(-.1,.24,d))*mix(.16,1.,smoothstep(.1,.9,s)),up=N.y*.5+.5,tb=li*(1.-li)*4.;if(K==6)li=mix(.6,1.,li);vec3 A=mix(SK*.62+GR*.72,SK*1.08+GR*.3,up);if(K!=6)a*=.84+.26*up;if(TX>0){c=a*(A*1.02+LC*vec3(1.1,1.,.84)*(li*.44+.12*max(d,0.)*s));/* 그늘은 탁해지지 않고 제 색이 짙어진다 */c=mix(c*mix(vec3(1.),a/max(max(a.r,max(a.g,a.b)),.05)*1.12,.55),c,clamp(li*1.25,0.,1.));}else c=a*(A*1.12+LC*(li*.36+.1*max(d,0.)*s));
/* 빛과 그늘이 만나는 곳은 살짝 붉고 진하게 */c*=mix(vec3(1.),vec3(1.07,.97,.92),tb*(K==6?.4:.8));
float r2=1.-max(dot(N,V),0.);c+=(SK*.4+LC*.08)*a*smoothstep(.55,.95,r2)*(.3+.7*up);/* 해를 받는 쪽 가장자리에 밝은 테 */c+=LC*(a*.5+.03)*smoothstep(.62,.74,r2)*smoothstep(.05,.45,d+max(dot(-V,L),0.)*.6)*s*(K==6?.12:.42);
if(K==7){float hb=dot(N,vec3(0.,.86,.5))-.8+.03*sin(atan(lp.x,lp.z)*22.);c+=(a*1.5+.02)*LC*.2*(.35+.65*li)*smoothstep(.09,.04,abs(hb));}else if(SN==2)c+=LC*(a*.5+.04)*.2*smoothstep(.86,.93,dot(N,H))*s;if(gw>.02)c=mix(c,a*(1.9+.35*sin(T*2.2+w.y*2.)),clamp(gw,0.,1.));if(OL>0.)c=a*a*.12+vec3(.012,.006,.008);}${TWorld.lit}
if(K==1&&TN>9){c+=LC*pow`);
  };
  /* 만화풍은 땅·물·사물·사람·공룡·먹선을 저마다의 프로그램으로 칠한다. 한 프로그램에 모두 담으면
     그래픽 칩이 쓰지 않는 갈래까지 계산해 느려진다. 그리는 식은 같으므로 결과는 달라지지 않는다 */
  const SNU = 'uniform highp int SN;', FSN = 'uniform highp int SN,TN,TX;', FOL = 'uniform highp float OL;', KU = 'uniform highp int K;', still = k => [[KU, `const int K=${k};`], [FSN, 'const int SN=0,TN=0,TX=0;'], [SNU, 'const int SN=0;'], [FOL, 'const float OL=0.;']], body = [FOL, 'const float OL=0.;'], hull = [FOL + 'uniform vec3 PC[4];', 'const float OL=1.;uniform vec3 PC[4];'], TN1 = [FSN, SNU + 'const int TN=1,TX=0;'];
  const shades = R.shades; R.shades = function () {
    if (!Skin.on || !Skin.toon) return shades.call(this); const V = {}, mk = (k, d) => { const p = V[k] = this.prog(VS, FS, d); /* 쓰지 않더라도 자리를 정해 두어야 다른 그림과 부딪치지 않는다 */ if (p) { const g = this.gl; g.useProgram(p.p); for (const [n, i] of [['CT', 8], ['NT', 9]]) { const l = g.getUniformLocation(p.p, n); if (l) g.uniform1i(l, i); } } };
    /* 땅과 물은 비치지도 뚫리지도 않으니 점을 버리는 구문을 빼, 가려진 곳을 칩이 미리 건너뛰게 한다 */ const solid = l => [['if(F.a<.99&&h(floor(gl_FragCoord.xy/2.))>F.a)discard;', ''], ['flat in int ly;', `const int ly=${l};`]]; mk('prop', still(0)); mk('water', [...still(1), ...solid(9)]); mk('ground', [...still(2), ...solid(0)]); mk('man', [TN1, body]); for (const x of [0, 1, 2]) mk(['dino', 'bake', 'folk'][x], [[KU, 'const int K=4;'], [FSN, `const int SN=2,TN=1,TX=${x};`], [SNU, 'const int SN=2;'], body]);
    mk('ink', [TN1, hull]); if (!Skin.on) return shades.call(this); this.vars = V;
  };
  const face = (gl, p, u, o) => { p.lf = o; gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, o.ft || R.TF); gl.activeTexture(gl.TEXTURE0); gl.uniform1f(u.BK, o.bk || 0); }, INK = [];
  /** 종류별 프로그램으로 그린다. 먹선은 몸을 다 그린 뒤에 그려, 몸에 가려진 곳은 칠하지 않는다 */
  const paint = function (gl) {
    const V = this.vars, E = this.eye, W = this.V, tx = 1 / this.P[0], hx = Math.hypot(1, tx); let ni = 0;
    for (let pass = 0; pass < 2; pass++) { const n = pass ? ni : this.n; if (pass) { gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); }
      for (let i = 0; i < n; i++) {
        const it = pass ? INK[i] : this.items[i], o = it.o, k = it.k, ms = it.mesh, x = ms.x, m = it.m; /* 화면 옆이나 뒤에 있는 사람과 공룡은 칠하지 않는다. 그림자는 따로 그리므로 남는다 */ if (!pass && k > 3) { const r = (ms.r * 1.3 + .3) * Math.hypot(m[0], m[1], m[2]), z = -(W[2] * m[12] + W[6] * m[13] + W[10] * m[14] + W[14]), sx = Math.abs(W[0] * m[12] + W[4] * m[13] + W[8] * m[14] + W[12]); if (z < -r || sx - z * tx > r * hx) continue; }
        const S = x ? ms.toon ? 2 : 1 : 0, p = pass ? V.ink : k > 3 ? S === 2 && k === 4 ? ms.tex ? ms.face ? V.folk : V.bake : V.dino : V.man : k === 2 ? V.ground : k === 1 ? V.water : V.prop, fresh = p.no !== this.no, u = this.shade(p);
        if (fresh && k === 2) { gl.uniform3fv(u.GP, C(World.Z.gp || World.Z.gc[2])); gl.uniform3fv(u.GS, C(World.Z.gs || World.Z.gc[3])); }
        if (p.lk !== k) gl.uniform1i(u.K, p.lk = k); if (p.sn !== S) gl.uniform1i(u.SN, p.sn = S); gl.uniformMatrix4fv(u.M, false, it.m); if (x) gl.uniformMatrix4fv(u['J[0]'], false, it.pal); gl.uniform4f(u.B, o.ph, it.bend ? o.amp : 0, 0, 0); gl.uniform4f(u.F, o.r, o.g, o.b, o.a);
        if (k === 6 && p.lf !== o) face(gl, p, u, o); if (S === 2) gl.uniform3fv(u['PC[0]'], ms.toon); if (ms.face && !pass) { if (p.lf !== o) face(gl, p, u, o); gl.uniform4fv(u.FA, ms.face); } if (ms.tex && !pass) { for (let q = 0; q < 2; q++) { gl.activeTexture(gl.TEXTURE8 + q); gl.bindTexture(gl.TEXTURE_2D, ms.tex[q]); } gl.activeTexture(gl.TEXTURE0); }
        if (pass) gl.uniform1f(u.OL, x ? .0019 : .0014); else if (k > 3 && Math.abs(it.m[12] - E[0]) + Math.abs(it.m[14] - E[2]) < 20) INK[ni++] = it;
        gl.bindVertexArray(ms.a); if (x) gl.drawElements(gl.TRIANGLES, x, gl.UNSIGNED_INT, 0); else gl.drawArrays(gl.TRIANGLES, 0, ms.n);
      }
    } gl.disable(gl.CULL_FACE); INK.length = 0;
  };
  R.list = function (u, depth) {
    const gl = this.gl; if (!u) return paint.call(this, gl); let lk = -1, sn = -1;
    for (let i = 0; i < this.n; i++) {
      const it = this.items[i], o = it.o, ms = depth && it.pal && it.mesh.lo || it.mesh, x = ms.x; if (depth && !it.s) continue; if (it.k !== lk) gl.uniform1i(u.K, lk = it.k); const S = x ? 1 : 0; if (S !== sn) gl.uniform1i(u.SN, sn = S); gl.uniformMatrix4fv(u.M, false, it.m); if (x) gl.uniformMatrix4fv(u['J[0]'], false, it.pal); gl.uniform4f(u.B, o.ph, it.bend ? o.amp : 0, 0, 0); if (!depth) gl.uniform4f(u.F, o.r, o.g, o.b, o.a);
      if (!depth && it.k === 6 && this.lf !== o) { this.lf = o; gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, o.ft || this.TF); gl.activeTexture(gl.TEXTURE0); gl.uniform1f(u.BK, o.bk || 0); } gl.bindVertexArray(ms.a); if (x) gl.drawElements(gl.TRIANGLES, x, gl.UNSIGNED_INT, 0); else gl.drawArrays(gl.TRIANGLES, 0, ms.n);
    }
  };
  const setup = R.setup; R.setup = function () { setup.call(this); Skin.prepare(); };
  /** 준비된 껍질을 모델에 입힌다 */
  const wear = (m, T) => {
    if (T.toe && !m.by[m.legs[0].n + 't']) for (const l of m.legs) { const n = { mesh: null, lo: null, p: [0, -l.c * Math.cos(l.rest), l.c * Math.sin(l.rest)], r: [0, 0, 0], s: [1, 1, 1], m: M4.id(), w: M4.id(), kids: [] }; m.by[l.n + 'f'].kids.push(n); m.by[l.n + 't'] = n; }
    const pal = new Float32Array(16 * Skin.MAXB); m.sk = { T, pal, n: T.bones.map(b => m.by[b]), v: T.bones.map((_, i) => pal.subarray(i * 16, i * 16 + 16)) }; m.seat = T.hi.seat;
  };
  const born = newDino, draw = drawModel; newDino = function (id) { const m = born(id); if (Skin.has(id)) { m.skid = id; const T = Skin.tpl.get(id); if (T) wear(m, T); else Skin.want(id); } return m; };
  drawModel = function (m, x, y, z, ry, s, shadow = true, lo = false) {
    if (m.skid === undefined || !Skin.on) return draw(m, x, y, z, ry, s, shadow, lo); const T = Skin.tpl.get(m.skid); if (!T) { if (Skin.has(m.skid)) Skin.want(m.skid); /* 들판에서는 새 몸이 될 때까지 잠깐 숨긴다 */ if (Skin.toon && Skin.has(m.skid) && !Skin.lazy && !Battle.on && !Game.ride && Game.st === 'play') return; return draw(m, x, y, z, ry, s, shadow, lo); } if (!m.sk || m.sk.T !== T) wear(m, T); const k = m.sk;
    /* 보통 화면의 전투에서 멀리 선 공룡과 낮은 화질은 가벼운 껍질로 */ if (!HQ.on && !lo) { const e = Battle.cam.eye; lo = !R.post || World.battle && Math.hypot(x - e[0], z - e[2]) > (Skin.toon ? 5 : 7.5) || Skin.toon && !World.battle && !Skin.lazy && R.eye && Math.hypot(x - R.eye[0], z - R.eye[2]) > 7; }
    /* 발목이 젖혀져도 발가락은 땅에 붙어 있게 한다 */ if (T.toe) for (const l of m.legs) { const b = m.by; b[l.n + 't'].r[0] = -(b[l.n].r[0] + b[l.n + 'k'].r[0] + b[l.n + 'f'].r[0] + b.body.r[0]) * .8; }
    const n0 = R.n; draw(m, x, y, z, ry, s, shadow, lo); R.n = n0; for (let i = 0; i < k.n.length; i++) M4.mul(k.v[i], k.n[i].w, T.inv[i]); R.draw(lo ? T.lo : T.hi, m.by.body.w, m.o, 4, shadow); const it = R.items[R.n - 1]; it.bend = true; it.pal = k.pal;
  };
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 'b' && HQ.on && !/INPUT|TEXTAREA/.test(e.target.tagName)) { Skin.on = !Skin.on; UI.toast(Skin.on ? '새 몸' : '옛 몸'); } });
}
