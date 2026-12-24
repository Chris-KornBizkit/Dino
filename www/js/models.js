'use strict';
/* 모든 모델은 코드로 직접 디자인한 오리지널 형상이다 */
const TPL = new Map();
const horn = (g, p, d, len, r, col, bend = 0, k) => g.loft([0, .35, .7, 1].map(t => [p[0] + d[0] * len * t, p[1] + d[1] * len * t + bend * t * t * len, p[2] + d[2] * len * t, r * (1 - t) + .004, r * (1 - t) + .004]), 6, col, 2, Math.abs(d[0]) > .8 ? [0, 0, 1] : [1, 0, 0]);
/** 작고 깊은 파충류 눈: 어두운 눈두덩, 홍채, 세로 동공 */
const eyeAt = (g, x, y, z, r, iris, brow) => {
  r *= .66; for (const s of [-1, 1]) {
    g.ball([s * x, y, z], [r * .95, r * 1.25, r * 1.5], '#2a211b', 9); g.ball([s * (x + r * .42), y, z + r * .12], [r * .72, r * .82, r * .88], iris, 10, -.25); g.ball([s * (x + r * .86), y, z + r * .16], [r * .34, r * .62, r * .2], '#0b0908', 7); g.ball([s * (x + r * 1.1), y + r * .34, z + r * .34], r * .13, '#ffffff', 5, -1);
    g.loft([[s * (x - r * .1), y + r * .9, z - r * 1.8, r * .4, r * .3], [s * (x + r * .55), y + r * 1.1, z, r * .62, r * .42], [s * (x + r * .25), y + r * .5, z + r * 1.9, r * .3, r * .22]], 6, brow || '#3a2f26', 3);
  }
};
/** 등선(spine)의 t 지점 윗면 좌표 */
const topAt = (curve, z) => { for (let i = 0; i < curve.length - 1; i++) if (curve[i][2] <= z && curve[i + 1][2] >= z) { const t = (z - curve[i][2]) / (curve[i + 1][2] - curve[i][2] || 1); return lerp(curve[i][1], curve[i + 1][1], t) + lerp(curve[i][4], curve[i + 1][4], t); } return curve[0][1]; };
const leafPlate = (g, x, y, z, w, h, col, lean, k) => g.at(x, y, z, 0, 1, q => q.loft([[0, -h * .1, 0, .035, w * .3], [0, h * .3, 0, .06, w * .55], [0, h * .65, -h * .05, .045, w * .4], [0, h, -h * .12, .01, .02]], 8, t => mix(col, '#fff2c0', t * .35), 3), 0, lean);

function dinoTemplate(id) {
  if (TPL.has(id)) return TPL.get(id);
  const sp = SP[id], [c1, c2, c3] = sp.c.map((h, i) => { const c = C(h), l = c[0] * .3 + c[1] * .59 + c[2] * .11, k = i === 2 ? .82 : .6, d = i === 1 ? .72 : i ? .85 : .72; return c.map(v => (l + (v - l) * k) * d); }), bk = sp.bulk || 1, glow = sp.glow ? -.85 : 0;
  const skin = (t, a, p) => {
    if (a < -.42) return c2; const e = smooth(-.42, -.12, a); let c = mix(c2, c1, e);
    if (sp.pat === 'stripe' && a > .05 && Math.sin(p[2] * 13 + Math.abs(p[0]) * 3) > .38) c = mix(c, c3, .8);
    if (sp.pat === 'spot' && a > .05 && noise(p[0] * 7 + 20, p[2] * 7 + p[1] * 5) > .66) c = mix(c, c3, .7);
    if (sp.pat === 'saddle' && a > .35) c = mix(c, c3, .75 * smooth(.35, .75, a));
    if (sp.pat === 'crack' && Math.abs(noise(p[0] * 5 + 9, p[2] * 5 + p[1] * 4) - .5) < .045 && a > -.1) c = C(c3);
    return mix(c, '#ffffff', Math.max(0, a - .6) * .12);
  };
  const G = new Geo(), H = new Geo(), J = new Geo(), kids = []; let spine, neckEnd, bodyLeg = [], tpl, tall;
  const flyer = sp.b === 'flyer', quad = sp.b === 'quad';

  /* 몸통 */
  if (quad) {
    const y = sp.low ? .74 : .98, up = sp.neckUp || 0, w = .5 * bk, ar = sp.arch ? .2 : 0;
    spine = [[0, y - .1, -2.15, .03, .03], [0, y - .06, -1.6, .1, .1], [0, y + .02, -1.0, .23 * bk, .24 * bk], [0, y + .06 + ar, -.45, w * .95, w * .92], [0, y + .04 + ar, .1, w * (sp.low ? 1.25 : 1.06), w * (sp.low ? .85 : 1.02)], [0, y + .06, .58, w * .84, w * .82]];
    if (up) spine.push([0, y + .3 + up * .2, .92, .25, .27], [0, y + .5 + up * .62, 1.08, .17, .17], [0, y + .62 + up * .92, 1.2, .15, .15]);
    else spine.push([0, y + .1, .92, .3 * bk, .3 * bk], [0, y + .14, 1.08, .24, .24]);
    const e = spine[spine.length - 1]; neckEnd = [0, e[1], e[2]]; bodyLeg = [[w * .74, y - .05, .52, .17 * bk], [w * .74, y - .02, -.42, .19 * bk]]; tall = neckEnd[1] + .5;
  } else {
    const y = flyer ? .95 : 1.12 * (sp.leg || 1), nk = sp.neck || 1, w = (flyer ? .26 : .36) * bk;
    spine = [[0, y + .12, flyer ? -.95 : -2.1, .025, .025], [0, y + .06, flyer ? -.75 : -1.5, .08 * bk, .09 * bk], [0, y, flyer ? -.5 : -.85, .19 * bk, .22 * bk], [0, y, -.2, w, w * 1.08], [0, y + .1, .32, w * .95, w], [0, y + .32 * nk, .64, w * .66, w * .7], [0, y + .62 * nk, .82, w * .54, w * .56]];
    const e = spine[spine.length - 1]; neckEnd = [0, e[1], e[2]]; bodyLeg = [[w * .82, y - .04, -.16, .2 * bk]]; tall = neckEnd[1] + .5;
  }
  const cv = Geo.curve(spine, 5); G.loft(spine, 14, skin, 5);

  /* 등 장식 */
  if (sp.plates) for (let i = 0; i < 7; i++) {
    const z = .62 - i * .29, k = 1 - Math.abs(i - 2.6) / 5, y = topAt(cv, z), s = i % 2 ? 1 : -1;
    if (sp.plates === 'leaf') leafPlate(G, s * .1, y - .04, z, .5 * k, .62 * k, c3, -s * .22);
    else if (sp.plates === 'ice') G.at(s * .1, y - .06, z, i, 1, q => { q.cyl([0, 0, 0], [0, .62 * k, 0], .11, 0, c3, 5, -.35); q.cyl([.08, 0, .05], [.15, .34 * k, .08], .07, 0, '#e8fbff', 5, -.35); }, 0, -s * .25);
    else for (const u of [-1, 1]) horn(G, [u * .12, y - .05, z], [u * .35, .9, -.25], .58 * k, .085, t => mix(c3, '#ff6a2a', t), 0);
  }
  if (sp.sail) { const n = 15; let a = null; for (let i = 0; i <= n; i++) { const t = i / n, z = .62 - t * 1.75, y0 = topAt(cv, z) - .06, h = Math.sin(t * PI) * .95 * (1 + .06 * (i % 2)), b = [[0, y0, z], [0, y0 + h, z - .1]]; if (a) { const col = mix(c3, i % 3 ? c2 : c1, i % 3 ? .15 : .5); for (const s of [.025, -.025]) { const o = p => [p[0] + s, p[1], p[2]]; G.quad(o(a[0]), o(b[0]), o(b[1]), o(a[1]), col, glow * .6); } } a = b; if (i % 2 === 0 && h > .1) G.cyl(b[0], [0, y0 + h + .04, z - .1], .035, .012, c1, 5); } }
  if (sp.spikes) for (let i = 0; i < 8; i++) { const z = .6 - i * .25; horn(G, [0, topAt(cv, z) - .04, z], [0, .8, -.6], .22 - i * .012, .055, c3, 0); }
  if (sp.armor) {
    G.loft([[0, .74, -.95, .2, .2], [0, .86, -.55, .56 * bk, .42], [0, .9, 0, .74 * bk, .5], [0, .87, .5, .56 * bk, .42], [0, .8, .82, .3, .28]], 14, (t, a) => a > .05 ? mix(c1, c3, .45) : c1, 4);
    for (let i = 0; i < 5; i++) for (let j = -2; j <= 2; j++) { const z = .52 - i * .3, a = j * .5, k = 1 - Math.abs(i - 1.6) * .13; G.at(Math.sin(a) * .74 * bk * k, .86 + Math.cos(a) * .47 * k, z, 0, 1, q => q.cyl([0, -.05, 0], [0, .13, -.04], .1, .02, j % 2 ? c2 : c3, 6), 0, -a); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) horn(G, [s * .66 * bk, .74, .45 - i * .32], [s, .05, -.35], .3, .085, c2);
  }
  if (sp.club) { G.ball([0, .66, -2.2], [.3, .22, .3], c3, 10); G.ball([-.22, .66, -2.08], .18, c1, 8); G.ball([.22, .66, -2.08], .18, c1, 8); }
  if (sp.tailSpike) for (const s of [-1, 1]) for (const z of [-1.95, -1.65]) horn(G, [s * .03, .92, z], [s * .8, .5, -.3], .42, .055, '#f3ead2');
  if (sp.wool) for (let i = 0; i < 26; i++) { const t = i / 26, z = lerp(-.7, neckEnd[2] - .08, t), a = i * 2.4, y = topAt(cv, z), R0 = quad ? .5 * bk * (z > .6 ? .6 : 1) : .3 * bk; const f = Math.sin(a) * 1.1; G.ball([Math.sin(f) * R0 * .85, y - R0 * .9 + Math.cos(f) * R0 * .9, z], [.19, .17, .2], mix(c1, i % 3 ? '#ffffff' : c2, .3), 7); }
  if (sp.feather) { for (let i = 0; i < 9; i++) { const a = (i - 4) * .16; G.at(0, spine[0][1] - .02, -1.75, a, 1, q => q.loft([[0, 0, 0, .05, .02], [0, .03, -.35, .1, .018], [0, .02, -.72, .02, .01]], 6, t => t > .7 ? c3 : t > .5 ? c2 : c1, 3)); } }

  /* 머리 */
  const hs = (sp.small ? .7 : 1) * (quad && !sp.neckUp ? .96 : .94), T = sp.head, big = sp.big ? 1.16 : 1; let jawP = [0, -.09, .05];
  const beakC = mix(c3, '#2a201a', .3), dark = mix(c1, '#1a1210', .55);
  if (T === 'maw') {
    const L = .72 * (sp.hl || 1), W = .235 * big, h = .235 * big * (sp.hh || 1); jawP = [0, -h * .45, .02];
    H.loft([[0, 0, -.2, W * .8, h * .85], [0, .05, .06, W, h], [0, .05, L * .38, W * .82, h * .72], [0, .0, L * .76, W * .6, h * .5], [0, -.03, L * .97, W * .42, h * .33], [0, -.05, L + .03, .02, .02]], 12, (t, a, p) => a < -.55 ? '#8c3a3a' : skin(t, Math.max(a, -.1), p), 4);
    J.loft([[0, -.03, -.1, W * .7, h * .3], [0, -.06, L * .3, W * .72, h * .26], [0, -.05, L * .7, W * .52, h * .2], [0, -.02, L * .94, .02, .02]], 10, (t, a) => a > .4 ? '#c25a5a' : c2, 3);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const t = .34 + i * .115; H.cyl([s * W * lerp(.78, .42, i / 5), -h * lerp(.35, .28, i / 5), L * t], [s * W * lerp(.76, .4, i / 5), -h * lerp(.35, .28, i / 5) - .085 * big, L * t + .01], .026, 0, '#e6dcc0', 4); H.ball([s * W * .22, .04, L * .93], .022, dark, 5); }
    eyeAt(H, W * .78, h * .5, L * .2, .098 * (sp.big ? .9 : 1.12), glow ? '#ffb03a' : '#e2a52a', sp.brow ? dark : c1);
    if (glow) J.ball([0, .02, L * .25], [W * .45, .04, .16], c3, 7, -.9);
  } else if (T === 'duck') {
    H.loft([[0, 0, -.2, .18, .19], [0, .05, .06, .23, .23], [0, 0, .34, .17, .16], [0, -.05, .56, .2, .09], [0, -.07, .74, .23, .055], [0, -.08, .82, .08, .02]], 12, (t, a, p) => t > .6 ? beakC : skin(t, a, p), 4);
    J.loft([[0, -.04, -.05, .14, .06], [0, -.05, .4, .15, .045], [0, -.05, .7, .18, .03], [0, -.05, .76, .04, .01]], 10, t => t > .5 ? beakC : c2, 3); eyeAt(H, .18, .1, .13, .105, '#6b3a1c');
  } else if (T === 'dome') {
    H.loft([[0, 0, -.2, .2, .2], [0, .03, .06, .25, .24], [0, -.02, .32, .18, .16], [0, -.07, .5, .11, .09], [0, -.09, .56, .02, .02]], 12, skin, 4); H.ball([0, .25, .02], [.25, .24, .29], mix(c3, c2, .35), 12);
    for (let i = 0; i < 10; i++) { const a = lerp(-2.1, 2.1, i / 9); H.ball([Math.sin(a) * .26, .13, .02 - Math.cos(a) * .27], .05, c2, 6); } J.loft([[0, -.04, -.05, .15, .06], [0, -.05, .3, .12, .05], [0, -.03, .48, .02, .02]], 8, c2, 3); eyeAt(H, .2, .08, .18, .1, '#3d7a4a');
  } else if (T === 'round') {
    H.loft([[0, -.02, -.2, .15, .15], [0, .05, .03, .21, .2], [0, .02, .27, .18, .15], [0, -.02, .45, .15, .11], [0, -.04, .53, .03, .03]], 12, skin, 4); J.loft([[0, -.04, -.05, .12, .06], [0, -.05, .28, .14, .05], [0, -.03, .47, .03, .02]], 8, c2, 3); eyeAt(H, .165, .1, .13, .1, glow ? '#f5e39a' : '#4a3322'); H.ball([0, .2, .06], [.07, .07, .1], c3, 7, glow * .8);
  } else {
    H.loft([[0, 0, -.2, .23, .24], [0, .03, .06, .29, .28], [0, -.03, .34, .2, .2], [0, -.1, .56, .11, .14], [0, -.19, .67, .03, .05]], 12, (t, a, p) => t > .72 ? beakC : skin(t, a, p), 4);
    J.loft([[0, -.06, -.05, .17, .07], [0, -.09, .34, .13, .06], [0, -.1, .52, .03, .03]], 8, t => t > .6 ? beakC : c2, 3); eyeAt(H, .235, .1, .16, .11, '#4a2c1a');
  }
  if (sp.frill) {
    const F = sp.frill, n = 15; H.at(0, .16, -.1, 0, 1, q => { q.ball([0, .16 * F, 0], [.62 * F, .56 * F, .085], b => { const r = Math.hypot(b[0], b[1]); return r > .82 ? c3 : Math.abs(b[0]) > .32 && Math.abs(b[0]) < .66 && b[1] > -.1 && b[1] < .62 ? mix(c3, c2, .35) : c1; }, 20); for (let i = 0; i < n; i++) { const a = lerp(-2, 2, i / (n - 1)), p = [Math.sin(a) * .61 * F, .16 * F + Math.cos(a) * .55 * F, 0]; if (sp.frillSpike && i > 1 && i < 13 && i % 2 === 0) horn(q, p, [Math.sin(a), Math.cos(a), -.2], .42, .07, '#f3e6c4'); else horn(q, p, [Math.sin(a), Math.cos(a), -.1], .13 * F, .06 * F, '#cfc09a'); } }, -.42);
  }
  const ho = sp.horns || 0, hc = t => mix('#efe2c2', '#6b4a34', smooth(.55, 1, t));
  if (ho === 3) { for (const s of [-1, 1]) horn(H, [s * .15, .2, .1], [s * .22, .45, .8], .72, .075, hc, .12); horn(H, [0, .08, .42], [0, .8, .5], .24, .065, hc); }
  if (ho === 1) horn(H, [0, .06, .4], [0, .85, .42], .62, .1, hc);
  if (ho === 2) for (const s of [-1, 1]) horn(H, [s * .17, .2, -.02], [s * .75, .55, -.25], .5, .085, t => mix('#2a1c1c', c3, t), .35);
  if (sp.crest === 'tube') horn(H, [0, .17, .12], [0, .42, -.9], .85, .12, c3, .15);
  if (sp.crest === 'fan') H.ball([0, .28, -.04], [.045, .3, .28], b => b[1] > .5 ? c3 : c2, 12);
  if (sp.feather) for (let i = 0; i < 5; i++) H.at((i - 2) * .06, .18, -.1, (i - 2) * .22, 1, q => q.loft([[0, 0, 0, .03, .02], [0, .16, -.16, .055, .016], [0, .24, -.4, .01, .01]], 5, c3, 2));

  /* 다리 */
  const legMesh = (front, r, h) => {
    const g = new Geo(), foot = -h;
    if (quad) { g.loft([[0, .12, 0, r * 1.2, r * 1.35], [0, -h * .35, front ? .02 : -.03, r * 1.02, r * 1.08], [0, -h * .72, 0, r * .82, r * .84], [0, foot + .06, .02, r * .98, r * 1.02], [0, foot, .02, r * .9, r * .98]], 10, (t, a, p) => t > .82 ? mix(c1, c3, .5) : c1, 3); for (const i of [-1, 0, 1]) g.ball([i * r * .5, foot + .05, r * .92], [r * .24, .055, r * .2], '#efe5cc', 6); }
    else {
      const R0 = flyer ? .09 : r; g.loft([[0, .14, 0, R0 * .85, R0 * 1.25], [0, -h * .16, .08, R0 * .92, R0 * 1.3], [0, -h * .42, .16, R0 * .56, R0 * .62]], 10, c1, 4); g.loft([[0, -h * .38, .17, R0 * .56, R0 * .56], [0, -h * .56, .02, R0 * .42, R0 * .42], [0, -h * .72, -.12, R0 * .28, R0 * .28]], 8, c1, 3); g.loft([[0, -h * .7, -.13, R0 * .3, R0 * .3], [0, -h * .88, -.04, R0 * .24, R0 * .24], [0, foot + .04, .02, R0 * .34, R0 * .28]], 8, mix(c1, c3, .5), 3);
      for (const i of [-1, 0, 1]) { g.loft([[i * R0 * .15, foot + .05, 0, R0 * .2, .05], [i * R0 * .5, foot + .04, R0 * .95, R0 * .17, .045], [i * R0 * .6, foot + .02, R0 * 1.4, .01, .01]], 6, t => t > .7 ? '#f3ead2' : mix(c1, c3, .5), 2); } if (sp.claw) horn(g, [-.04, foot + .09, R0 * .45], [0, .75, .65], .17, .035, '#fff3d8');
    } return g.mesh();
  };
  bodyLeg.forEach(([x, y, z, r], i) => { const m = legMesh(i === 0, r, y); for (const s of [-1, 1]) kids.push(node(quad ? (i === 0 ? 'f' : 'b') + (s > 0 ? 'R' : 'L') : 'b' + (s > 0 ? 'R' : 'L'), m, [s * x, y, z])); });
  /* 앞발·날개 */
  if (!quad && !flyer) for (const s of [-1, 1]) { const g = new Geo(), k = (sp.feather || sp.claw ? 1.35 : sp.big ? .85 : 1); g.loft([[0, .04, 0, .07 * bk, .08 * bk], [s * .04, -.14 * k, .06, .055, .06], [s * .03, -.2 * k, .24 * k, .04, .042]], 8, c1, 3); for (const i of [-1, 1]) horn(g, [s * .03 + i * .025, -.2 * k, .23 * k], [i * .3, -.5, .8], .1, .02, '#fff3d8'); if (sp.feather) for (let i = 0; i < 7; i++) g.at(s * .05, -.1 - i * .015, .02 + i * .035, -s * .3 + i * .05 * s, 1, q => q.loft([[0, 0, 0, .02, .015], [s * .05, -.09, -.2, .015, .055], [s * .07, -.15, -.45 + i * .025, .008, .01]], 5, t => t > .6 ? c3 : c1, 2)); kids.push(node(s > 0 ? 'aR' : 'aL', g, [s * .27 * bk, spine[4][1], .42])); }
  if (flyer) for (const s of [-1, 1]) {
    const a = new Geo(), b = new Geo(), W = (g, x0, x1, za, zb, zc, zd, n) => { for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n, X = lerp(x0, x1, t), Y = lerp(x0, x1, u), f = v => lerp(za, zb, v), e = v => lerp(zc, zd, v) + Math.sin(v * PI) * .12; for (const y of [.012, -.012]) g.quad([s * X, y, f(t)], [s * Y, y, f(u)], [s * Y, y, e(u)], [s * X, y, e(t)], y > 0 ? mix(c1, c3, .12 + .1 * (i % 2)) : c2); } };
    a.loft([[0, 0, .1, .07, .07], [s * .5, .03, .22, .05, .05], [s * .95, 0, .12, .045, .045]], 7, c1, 3, [0, 0, 1]); W(a, 0, .95, .1, .12, -.62, -.5, 5); for (const i of [0, 1]) horn(a, [s * .93, 0, .14], [s * (.1 + i * .3), -.1, .9], .15, .025, '#fff3d8');
    b.loft([[0, 0, 0, .045, .045], [s * .6, .02, -.1, .035, .035], [s * 1.35, 0, -.55, .008, .008]], 7, c3, 3, [0, 0, 1]); W(b, 0, 1.35, 0, -.55, -.62, -.57, 6); kids.push(node(s > 0 ? 'wR' : 'wL', a, [s * .15, spine[4][1] + .1, .2], [node(s > 0 ? 'tR' : 'tL', b, [s * .95, 0, .12])]));
  }
  if (flyer) { const g = new Geo(); H.d.length = 0; J.d.length = 0; H.loft([[0, 0, -.14, .13, .13], [0, .04, .04, .17, .17], [0, 0, .28, .09, .09], [0, -.04, .72, .035, .04], [0, -.06, .98, .006, .006]], 10, (t, a, p) => t > .5 ? c3 : skin(t, a, p), 4); J.loft([[0, -.04, 0, .09, .05], [0, -.04, .3, .06, .03], [0, -.02, .82, .005, .005]], 8, t => t > .35 ? c3 : c2, 3); eyeAt(H, .125, .07, .1, .085, '#e2a52a'); jawP = [0, -.06, .03]; if (sp.crest === 'long') H.loft([[0, .1, .08, .05, .1], [0, .26, -.25, .045, .12], [0, .42, -.72, .01, .02]], 8, t => t > .5 ? c3 : c1, 4); else H.ball([0, .24, -.03], [.03, .2, .24], b => b[1] > .4 ? c3 : c1, 10); }
  const jaw = node('jaw', J, jawP); kids.push(node('head', H, neckEnd, [jaw]));
  if (!flyer) kids[kids.length - 1].hs = hs;
  tpl = node('root', null, [0, 0, 0], [node('body', G, [0, 0, 0], kids, true)]); tpl.h = tall * sp.s; tpl.seat = topAt(cv, flyer ? .05 : quad && sp.neckUp ? .35 : .12); tpl.hs = flyer ? 1 : hs; TPL.set(id, tpl); return tpl;
}
function newDino(id) { const t = dinoTemplate(id), m = spawnModel(t); m.sp = SP[id]; m.kind = SP[id].b; m.size = SP[id].s; m.h = t.h; m.seat = t.seat; const h = m.by.head; h.s[0] = h.s[1] = h.s[2] = t.hs; m.by.body.b = [0, 0, 0]; m.hit = 0; m.atk = 0; return m; }

/** 공룡·사람 공용 절차적 애니메이션. mv: 이동 정도 0~1, atk: 공격 동작 0~1, dead: 쓰러짐 0~1 */
function animate(m, dt, mv = 0, spd = 1) {
  const b = m.by, t = m.t += dt * (1 + mv * .4) * spd, w = Math.sin(t * 9) * mv, a = m.atk || 0, br = Math.sin(t * 2.1), dead = m.dead || 0, A = Math.sin(a * PI);
  m.mvs = lerp(m.mvs || 0, mv, Math.min(1, dt * 10));
  if (m.kind === 'human') {
    const v = m.mvs, p = t * 8.6, s = Math.sin(p) * v; b.lL.r[0] = -s * .72; b.lR.r[0] = s * .72; b.kL.r[0] = Math.max(0, Math.sin(p + 1.9)) * 1.15 * v + .04; b.kR.r[0] = Math.max(0, Math.sin(p + 1.9 + PI)) * 1.15 * v + .04;
    b.aL.r[0] = s * .62 + br * .025; b.aR.r[0] = -s * .5 - br * .025; b.aL.r[2] = -.13 - br * .012; b.aR.r[2] = .13 + br * .012; b.eL.r[0] = -.28 - v * .75; b.eR.r[0] = -.32 - v * .5; b.lL.r[2] = -.035; b.lR.r[2] = .035;
    b.body.p[1] = Math.abs(Math.cos(p)) * .035 * v - A * .06; b.head.r[0] = br * .015 - A * .12 - v * .06; b.head.r[1] = Math.sin(t * .6) * .16 * (1 - v); b.body.r[0] = v * .13 + A * .3; b.body.r[1] = s * .1;
    if (a) { const k = a < .4 ? -a / .4 : lerp(-1, 1.1, (a - .4) / .6); b.aR.r[0] = k < 0 ? k * 2.6 : -2.6 + k * 2.9; b.eR.r[0] = -.9 + a * .8; b.body.r[1] = k * -.55; b.lL.r[0] = -.5 * A; b.lR.r[0] = .45 * A; b.kL.r[0] = .5 * A; }
    if (m.guard) { b.aL.r[0] = -1.2; b.eL.r[0] = -1.1; b.aR.r[0] = -1; b.eR.r[0] = -1.3; b.kL.r[0] = b.kR.r[0] = .4; b.lL.r[0] = b.lR.r[0] = -.25; b.body.p[1] = -.05; }
    if (m.pipe) { b.aR.r[0] = -1.1 + br * .05; b.aL.r[0] = -1.1 - br * .05; b.eR.r[0] = b.eL.r[0] = -1.5; b.aR.r[2] = -.25; b.aL.r[2] = .25; }
    if (m.sit) { b.lL.r[0] = b.lR.r[0] = -1.25; b.lL.r[2] = -.55; b.lR.r[2] = .55; b.kL.r[0] = b.kR.r[0] = 1.35; b.aL.r[0] = -.75; b.aR.r[0] = -.7; b.eL.r[0] = b.eR.r[0] = -.7; b.body.r[0] = .1 + v * .12; b.body.r[1] = 0; b.body.p[1] = 0; }
  } else {
    m.o.ph = t * (2.2 + mv * 5); m.o.amp = .1 + mv * .05;
    if (m.kind === 'quad') { b.fL.r[0] = w * .55; b.bR.r[0] = w * .55; b.fR.r[0] = -w * .55; b.bL.r[0] = -w * .55; b.body.p[1] = Math.abs(w) * .05 + br * .008; }
    else if (m.kind === 'biped') { b.bL.r[0] = w * .75; b.bR.r[0] = -w * .75; b.aL.r[0] = br * .12 - w * .3; b.aR.r[0] = -br * .12 + w * .3; b.body.p[1] = Math.abs(w) * .09 + br * .012; b.body.r[2] = w * .04; }
    else { const f = Math.sin(t * 6.5), g = Math.sin(t * 6.5 - .9); b.wL.r[2] = -f * .55 - .1; b.wR.r[2] = f * .55 + .1; b.tL.r[2] = -g * .5 + .15; b.tR.r[2] = g * .5 - .15; b.body.p[1] = .75 - f * .12; b.bL.r[0] = b.bR.r[0] = .9; }
    b.head.r[0] = br * .05 + w * .05 - A * .35; b.head.r[1] = Math.sin(t * .7) * .28 * (1 - mv); b.jaw.r[0] = .04 + Math.max(0, Math.sin(t * .5) - .94) * 5 + A * .65; b.body.r[0] = -A * .16;
  }
  if (m.hit > 0) { m.hit = Math.max(0, m.hit - dt * 3.2); const k = m.hit; m.o.r = k * 1.2; m.o.g = k * .9; m.o.b = k * .8; b.root.p[2] = -k * .3; b.root.r[0] = -k * .22; } else if (m.o.r) { m.o.r = m.o.g = m.o.b = 0; b.root.p[2] = 0; b.root.r[0] = 0; }
  b.root.r[2] = dead * 1.45; b.root.p[1] = dead * .2; if (dead && m.kind === 'flyer') b.body.p[1] *= 1 - dead;
}

/* ---- 사람: 약 7등신 비율 ---- */
function humanTemplate(L, wp) {
  const key = 'h' + JSON.stringify([L, wp]); if (TPL.has(key)) return TPL.get(key);
  const mute = (h, k = .62, d = .62) => { const c = C(h), l = c[0] * .3 + c[1] * .59 + c[2] * .11; return c.map(v => (l + (v - l) * k) * d); };
  const W = L.w || 1, B = new Geo(), H = new Geo(), sk = mute(L.skin, .85, .62), sd = mix(sk, '#4a1f14', .35), cl = mute(L.cloth), cd = mix(cl, '#0f0c0a', .45), fu = mute(L.fur, .8, .55), tr = mute(L.trim, .85, .7), lea = C('#4a3020'), hr = mute(L.hair, .8, .7), hd = mix(hr, '#000000', .4);
  /* 몸통: 허리가 잘록한 가죽 상의와 앞뒤로 갈라진 치마 */
  B.loft([[0, .86, 0, .155 * W, .115 * W], [0, .98, 0, .14 * W, .1 * W], [0, 1.12, .005, .165 * W, .115 * W], [0, 1.28, .01, .195 * W, .125 * W], [0, 1.39, 0, .165 * W, .1 * W], [0, 1.44, 0, .075, .07]], 16, (t, a, p) => Math.abs(p[0] + (p[1] - 1.1) * .45) < .035 && a > 0 ? tr : p[1] > 1.36 ? sk : cl, 4);
  B.loft([[0, 1.42, -.005, .055, .058], [0, 1.52, .005, .05, .053]], 10, sk, 2);
  for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * TAU, c = Math.cos(a), d = Math.sin(a), l = i % 2 ? .3 : .24; B.at(c * .15 * W, .92, d * .112 * W, -a + PI / 2, 1, g => g.loft([[0, .02, 0, .062 * W, .016], [0, -l * .6, .035, .07 * W, .015], [0, -l, .05, .05 * W, .01], [0, -l - .045, .052, .008, .004]], 7, t => t > .72 ? fu : i % 2 ? cl : cd, 3)); }
  B.loft([[0, .895, 0, .163 * W, .122 * W], [0, .945, 0, .158 * W, .118 * W]], 16, lea, 1); B.ball([0, .92, .122 * W], [.04, .034, .014], tr, 8); B.ball([.12 * W, .86, .08], [.045, .055, .035], lea, 7); 
  /* 어깨 모피 */
  for (let i = 0; i < 46; i++) { const a = i * 2.4, u = (i % 23) / 23, x = Math.cos(a) * (.2 - u * .09) * W, z = Math.sin(a) * (.135 - u * .05) - .012; if (z > .06 && Math.abs(x) < .05) continue; B.at(x, 1.33 + u * .1, z, -a + PI / 2, 1, g => g.loft([[0, .02, 0, .042, .024], [0, -.035, .035, .034, .018], [0, -.095, .045, .004, .003]], 5, t => mix(fu, '#1a1410', .35 * (1 - t)), 2)); }
  if (wp === 'club' || wp === 'spear') B.at(-.215 * W, 1.41, 0, 0, 1, g => { g.ball([0, 0, 0], [.095, .055, .1], lea, 9); for (const z of [-.05, 0, .05]) horn(g, [-.04, .03, z], [-.65, .75, 0], .1, .02, '#d8caa4'); }, 0, .3);
  if (wp === 'sling') { B.cyl([-.1, 1.0, -.17], [-.17, 1.42, -.17], .05, .06, lea, 8); for (let i = 0; i < 3; i++) B.cyl([-.18 + i * .02, 1.4, -.17], [-.2 + i * .025, 1.56, -.18], .007, .007, tr, 4); }
  /* 머리 */
  H.loft([[0, .0, .022, .035, .035], [0, .035, .02, .066, .074], [0, .1, .008, .083, .094], [0, .17, -.004, .088, .104], [0, .23, -.01, .072, .086], [0, .262, -.012, .01, .01]], 16, (t, a, p) => sk, 4, [1, 0, 0]);
  H.loft([[0, .155, .098, .011, .008], [0, .12, .117, .016, .013], [0, .098, .108, .013, .01]], 7, mix(sk, sd, .18), 3); H.loft([[-.027, .066, .087, .004, .004], [0, .067, .098, .008, .007], [.027, .066, .087, .004, .004]], 6, mix(sd, '#8a3a30', .3), 3, [0, 1, 0]);
  for (const s of [-1, 1]) { H.ball([s * .036, .143, .087], [.0175, .0095, .012], '#d9d2c4', 8); H.ball([s * .036, .143, .0945], [.0085, .009, .006], L.iris || '#3b2412', 7); H.loft([[s * .017, .154, .1, .004, .005], [s * .036, .156, .1, .005, .006], [s * .056, .151, .088, .003, .004]], 5, hd, 2, [0, 1, 0]); H.loft([[s * .014, .165, .105, .004, .005], [s * .038, .174, .102, .005, .0065], [s * .064, .166, .084, .003, .004]], 5, L.old ? mix(hr, '#fff', .2) : hd, 3, [0, 1, 0]); H.ball([s * .087, .13, -.005], [.012, .026, .018], sd, 7); H.at(s * .058, .108, .068, s * .6, 1, g => g.box([0, 0, .012], [.026, .006, .004], tr)); }
  /* 머리카락은 가닥을 겹쳐 쌓는다 */
  const lock = (a, y, l, w, out = .02, c) => { const x = Math.sin(a), z = Math.cos(a), r = .094; H.loft([[x * r * .3, .284, z * r * .3 - .018, w * .7, .012], [x * r * .78, .255, z * r * .82 - .016, w, .017], [x * r * 1.02, y + .02, z * r * 1.1 - .01, w, .02], [x * (r + out), y - l * .55, z * (r + out) - .012, w * .85, .017], [x * (r + out * .7), y - l, z * (r + out * .7) - .015, .005, .004]], 6, c || (Math.sin(a * 7) > 0 ? hr : mix(hr, hd, .45)), 3, [z, 0, -x]); };
  H.ball([0, .182, -.018], [.095, .108, .106], mix(hr, hd, .5), 14); const hs = L.hs, long = { tail: .06, bob: .16, braid: .1, spiky: .05, short: .05, old: .14, bun: .04 }[hs] ?? .06;
  for (let i = 0; i < 17; i++) { const a = lerp(.75, TAU - .75, i / 16); lock(a, .16, long + (i % 3) * .018, .03); } for (let i = 0; i < 6; i++) lock(lerp(-.7, .7, i / 5), .222, .028 + (i % 2) * .016, .021, .012); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; lock(a, .215, .06, .034, .008); }
  const tie = (y, z, n, l, w) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .02; H.loft([[x * .3, y, z, .016, .016], [x, y + .02, z - .06, w, w], [x * 1.4, y - l * .5, z - .085, w * .9, w * .8], [x * .6, y - l, z - .05, .004, .004]], 6, i % 2 ? hr : hd, 4); } H.ball([0, y, z - .008], [.026, .026, .02], tr, 7); };
  if (hs === 'tail') tie(.2, -.1, 5, .36, .028); if (hs === 'bun') { H.ball([0, .235, -.1], [.05, .045, .045], hr, 9); H.cyl([-.085, .25, -.1], [.085, .22, -.1], .006, .004, '#d8caa4', 5); }
  if (hs === 'braid') for (const s of [-1, 1]) for (let i = 0; i < 7; i++) H.ball([s * (.088 + i * .003), .07 - i * .034, .035 + i * .008], [.02 - i * .0015, .022, .02 - i * .0015], i === 6 ? tr : i % 2 ? hr : hd, 6);
  if (hs === 'spiky') { for (let i = 0; i < 12; i++) { const a = i * 2.4; horn(H, [Math.sin(a) * .05, .22, Math.cos(a) * .05 - .02], [Math.sin(a) * .7, .75, Math.cos(a) * .45 - .5], .085, .024, i % 2 ? hr : hd); } H.loft([[0, .188, -.012, .097, .112], [0, .206, -.012, .094, .108]], 16, tr, 1); }
  if (hs === 'bob' || hs === 'old') for (const s of [0, 1, 2]) H.loft([[.07 + s * .008, .18, -.03, .006, .012], [.125 + s * .012, .26 - s * .03, -.07, .004, .018], [.17 + s * .012, .33 - s * .06, -.12, .001, .004]], 5, s % 2 ? tr : C('#b9b09a'), 3, [0, 0, 1]);
  if (hs === 'short' || hs === 'old') { const l = hs === 'old' ? .19 : .045; for (let i = 0; i < 9; i++) { const a = lerp(-1.25, 1.25, i / 8); H.loft([[Math.sin(a) * .07, .068, Math.cos(a) * .078 + .01, .018, .012], [Math.sin(a) * .066, .03, Math.cos(a) * .085 + .015, .02, .015], [Math.sin(a) * .03, .015 - l * (1 - Math.abs(a) * .4), Math.cos(a) * .06 + .03, .004, .004]], 6, i % 2 ? hr : hd, 3); } }
  /* 팔다리: 팔꿈치와 무릎이 따로 움직인다 */
  const up = s => new Geo().loft([[0, .02, 0, .05 * W, .054 * W], [s * .012, -.08, 0, .053 * W, .057 * W], [s * .014, -.18, 0, .044 * W, .047 * W], [s * .014, -.27, 0, .037 * W, .039 * W]], 10, (t, a, p) => p[1] > -.07 ? cl : sk, 3), fore = s => { const g = new Geo().loft([[0, .01, 0, .037 * W, .039 * W], [0, -.07, .004, .042 * W, .043 * W], [0, -.2, .008, .028, .03], [0, -.24, .01, .026, .031]], 10, sk, 3); g.loft([[0, -.09, .004, .045 * W, .047 * W], [0, -.2, .008, .036, .038]], 10, (t, a, p) => Math.sin(p[1] * 110) > .55 ? tr : lea, 4); g.ball([0, -.275, .014], [.026, .04, .034], sk, 8); g.ball([s * -.016, -.262, .042], [.011, .024, .013], sk, 6); return g; };
  const thigh = () => new Geo().loft([[0, .04, 0, .078 * W, .086 * W], [0, -.14, .006, .07 * W, .076 * W], [0, -.38, .004, .048, .053]], 10, (t, a, p) => p[1] > -.2 ? cd : sk, 4), shin = () => { const g = new Geo().loft([[0, .01, 0, .048, .053], [0, -.11, -.012, .054, .06], [0, -.32, .0, .036, .04], [0, -.4, .002, .036, .042]], 10, (t, a, p) => Math.abs(Math.sin(p[1] * 34 + p[0] * 12)) > .93 ? tr : lea, 5); g.loft([[0, -.4, -.05, .032, .03], [0, -.415, .02, .042, .04], [0, -.43, .1, .042, .026], [0, -.436, .145, .016, .012]], 9, mix(lea, '#0e0a08', .3), 3); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; g.at(Math.cos(a) * .048, -.035, Math.sin(a) * .053, -a + PI / 2, 1, q => q.loft([[0, .02, 0, .023, .012], [0, -.02, .015, .022, .012], [0, -.062, .018, .003, .003]], 5, fu, 2)); } return g; };
  const w = wp ? [Object.assign(node('wp', weaponGeo(wp, { trim: L.trim }), [0, -.285, .03]), { r: { club: [-.5, 0, 0], spear: [-1.25, 0, 0], staff: [-1.35, 0, 0], flute: [-.3, 0, 0], sling: [-.4, 0, 0] }[wp] })] : [];
  const arm = s => node(s < 0 ? 'aL' : 'aR', up(s), [s * .205 * W, 1.375, 0], [node(s < 0 ? 'eL' : 'eR', fore(s), [s * .014, -.27, 0], s > 0 ? w : [])]), leg = s => node(s < 0 ? 'lL' : 'lR', thigh(), [s * .085 * W, .85, 0], [node(s < 0 ? 'kL' : 'kR', shin(), [0, -.4, .004])]);
  const t = node('root', null, [0, 0, 0], [node('body', B, [0, 0, 0], [node('head', H, [0, 1.485, 0]), arm(-1), arm(1)]), leg(-1), leg(1)]); t.h = 1.78; TPL.set(key, t); return t;
}
function weaponGeo(w, L) {
  const g = new Geo(), wood = '#7a4f2c', st = '#8f9396';
  if (w === 'club') { g.loft([[0, -.02, -.22, .028, .028], [0, 0, .1, .035, .035], [0, 0, .5, .1, .1], [0, 0, .72, .125, .125], [0, 0, .82, .06, .06]], 9, wood, 3, [1, 0, 0]); for (let i = 0; i < 8; i++) { const a = i * 2.4; g.cyl([Math.cos(a) * .09, Math.sin(a) * .09, .5 + (i % 4) * .08], [Math.cos(a) * .2, Math.sin(a) * .2, .5 + (i % 4) * .08], .03, 0, '#f3ead2', 5); } }
  if (w === 'spear') { g.cyl([0, 0, -.65], [0, 0, .85], .022, .022, wood, 7); g.loft([[0, 0, .82, .03, .025], [0, 0, .95, .09, .03], [0, 0, 1.25, .005, .005]], 6, st, 2); g.ball([0, 0, .83], .045, L.trim, 7); for (const s of [-1, 1]) g.at(s * .03, 0, .78, s * .5, 1, q => q.loft([[0, 0, 0, .02, .01], [0, -.05, -.12, .035, .01], [0, -.1, -.24, .005, .005]], 5, '#fff', 2)); }
  if (w === 'flute') { g.cyl([0, 0, -.18], [0, 0, .58], .032, .04, '#f3ead2', 8); for (let i = 0; i < 4; i++) g.ball([0, .036, .08 + i * .1], .014, '#3a2418', 5); g.ball([0, 0, .5], .055, L.trim, 7); g.ball([0, -.08, .5], .035, '#ffffff', 6); }
  if (w === 'staff') { g.loft([[0, 0, -.6, .02, .02], [.01, 0, 0, .026, .026], [-.01, .01, .6, .03, .03], [0, .1, .82, .028, .028], [0, .2, .7, .02, .02]], 7, wood, 3); g.ball([0, .1, .72], .075, L.trim, 8, -.5); for (let i = 0; i < 4; i++) g.at(0, .02, .55 - i * .1, i * 1.8, 1, q => q.ball([.08, 0, 0], [.07, .015, .035], '#5fa04a', 6)); }
  if (w === 'sling') { g.cyl([0, 0, -.08], [0, 0, .2], .03, .03, wood, 7); for (const s of [-1, 1]) { g.cyl([0, 0, .18], [s * .13, 0, .38], .026, .022, wood, 6); g.cyl([s * .13, 0, .37], [0, -.03, .1], .008, .008, '#e8d9b8', 4); } g.ball([0, -.03, .1], .045, st, 7); }
  return g;
}
function newHuman(L, wp) { const t = humanTemplate(L, wp), m = spawnModel(t); m.kind = 'human'; m.size = 1; m.h = 1.78; m.atk = 0; m.hit = 0; return m; }

/* ---- 자연물 ---- */
const Prop = {
  /** 잎사귀 조각을 껍질 모양으로 흩뿌려 덤불을 만든다 */
  leaves(g, r, c, rad, n, a, b, sz = .34) { a = C(a); b = C(b); for (let i = 0; i < n; i++) { const t = r(TAU), y = r(-.75, 1), q = Math.sqrt(Math.max(0, 1 - y * y)), k = r(.72, 1.08), N = [q * Math.cos(t), y, q * Math.sin(t)], p = [c[0] + N[0] * rad[0] * k, c[1] + N[1] * rad[1] * k, c[2] + N[2] * rad[2] * k], u = r(TAU), S = vnorm([Math.cos(u) + N[1] * .3, r(-.6, .3), Math.sin(u)]), W = vnorm(vcross(S, [r(-1, 1), 1, r(-1, 1)])), s = sz * r(.6, 1.25), m = mix(a, b, clamp(y * .45 + .4 + r(-.2, .25), 0, 1)), v = (x, z) => g.v([p[0] + S[0] * x + W[0] * z, p[1] + S[1] * x + W[1] * z, p[2] + S[2] * x + W[2] * z], N, m, .5); v(-s, 0); v(0, s * .42); v(s, 0); v(-s, 0); v(s, 0); v(0, -s * .42); } },
  tree(g, r, a = '#2f4a1e', b = '#8a9a3c', h = 1) { const bk = (t, u, p) => mix('#3d2c20', '#6b5341', noise(p[0] * 9 + p[1], p[1] * 2.5 + p[2] * 9)); const lean = r(-.3, .3), T = [lean, 2.5 * h, r(-.2, .2)]; g.loft([[0, -.3, 0, .36, .34], [0, .25, 0, .2, .2], [lean * .3, 1.3 * h, 0, .15, .15], [...T, .1, .1]], 8, bk, 3); for (let i = 0; i < 4; i++) { const t = i * 1.57 + r(.8), d = r(.75, 1.15), y = 2.5 * h + r(-.1, .7), c = [T[0] + Math.cos(t) * d, y, T[2] + Math.sin(t) * d]; g.loft([[T[0] * .7, 1.9 * h, T[2] * .7, .07, .07], [c[0] * .8, y - .25, c[2] * .8, .035, .035]], 5, bk, 1); g.ball(c, [.62, .42, .62], mix(a, '#000000', .35), 6, .25); Prop.leaves(g, r, c, [.95, .62, .95], 62, a, b); } const c = [T[0], 3.35 * h, T[2]]; g.ball(c, [.65, .45, .65], mix(a, '#000000', .3), 6, .25); Prop.leaves(g, r, c, [1, .62, 1], 70, a, b); },
  fern(g, r, a = '#4d8f45', b = '#a5cf5e') { g.loft([[0, -.3, 0, .24, .24], [r(-.2, .2), 1.4, 0, .17, .17], [r(-.3, .3), 2.9, .1, .13, .13]], 7, t => Math.sin(t * 40) > 0 ? '#7d5a3a' : '#694829', 6); for (let i = 0; i < 9; i++) { const t = i / 9 * TAU; g.at(0, 2.9, .1, t, 1, q => { for (let k = 0; k < 5; k++) { const u = k / 5, v = (k + 1) / 5, f = w => [0, Math.sin(w * 2.3) * .55 - w * w * .7, w * 1.7], W = w => .22 * Math.sin(Math.min(1, w * 1.1 + .12) * PI) + .02, A = f(u), B = f(v); q.quad([-W(u), A[1] - .05, A[2]], [0, A[1], A[2]], [0, B[1], B[2]], [-W(v), B[1] - .05, B[2]], mix(a, b, u), u * .9); q.quad([0, A[1], A[2]], [W(u), A[1] - .05, A[2]], [W(v), B[1] - .05, B[2]], [0, B[1], B[2]], mix(b, a, u * .6), u * .9); } }); } },
  pine(g, r, a = '#1c3326', b = '#4a6640', snow) { const H = r(.95, 1.35), top = 4.6 * H; g.cyl([0, -.3, 0], [0, top * .9, 0], .19, .03, '#3d2c20', 7); for (let l = 0; l < 9; l++) { const f = l / 9, y = .75 + f * (top - .9), R0 = 1.4 * (1 - f) + .16, n = 11 - (l * .6 | 0); for (let i = 0; i < n; i++) { const t = (i + l * .5 + r(.35)) / n * TAU, c = Math.cos(t), s = Math.sin(t), q = R0 * r(.82, 1.12), w = R0 * .3 + .05, col = mix(a, b, clamp(f * .6 + r(.35), 0, 1)), dr = .34 + (1 - f) * .22, N = vnorm([c, .75, s]), v = (p, k, K) => g.v(p, N, k, K); const P = [c * .05, y + .24, s * .05], A = [c * q * .62 - s * w, y - dr * .35, s * q * .62 + c * w], B = [c * q * .62 + s * w, y - dr * .35, s * q * .62 - c * w], E = [c * q, y - dr, s * q]; for (const x of [P, A, E, P, E, B]) v(x, x === E ? mix(col, b, .5) : x === P ? mix(col, '#000000', .3) : col, x === E ? .16 : .05); if (snow) { const U = x => [x[0] * .9, x[1] + .06, x[2] * .9], sc = C('#c9d6e2'); for (const x of [P, A, E, P, E, B]) v(U(x), sc, .05); } } } },
  rock(g, r, c = '#8f8a82', s = 1, cap) { const o = r(99); g.ball([0, .25 * s, 0], v => 1, c, 8); g.d.length -= 0; },
  flower(g, r, col) { g.cyl([0, 0, 0], [0, .3, 0], .014, .01, '#4f8a3a', 4, .3); for (let i = 0; i < 5; i++) { const t = i / 5 * TAU; g.ball([Math.cos(t) * .065, .31, Math.sin(t) * .065], [.05, .02, .05], col, 5, .3); } g.ball([0, .325, 0], .032, '#fff1a8', 5, .3); },
  tuft(g, r, a, b, h = .42) { const A = C(a), B = C(b), n = [0, 1, 0]; for (let i = 0; i < 9; i++) { const t = r(TAU), x = r(-.3, .3), z = r(-.3, .3), l = r(.55, 1.25) * h, dx = Math.cos(t) * .028, dz = Math.sin(t) * .028, k = r(.75, 1.15), a2 = A, b2 = [B[0] * k, B[1] * k, B[2] * k]; g.v([x - dx, -.04, z - dz], n, a2, .001); g.v([x + dx, -.04, z + dz], n, a2, .001); g.v([x + r(-.18, .18), l, z + r(-.18, .18)], n, b2, .9); } },
  bones(g) { for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const k = Math.sin((i + 1) / 7 * PI); g.loft([[0, 2.1 * k + .3, i * .8, .1, .1], [s * 1.1 * k, 1.9 * k, i * .8, .09, .09], [s * 1.45 * k, .9 * k, i * .8 + .05, .08, .08], [s * 1.1 * k, -.2, i * .8 + .1, .05, .05]], 6, '#efe6cf', 3); } g.loft([[0, .2, -1.4, .08, .08], [0, 1.6, .2, .16, .16], [0, 2.4, 2, .17, .17], [0, 1.7, 4.2, .14, .14], [0, .1, 6, .05, .05]], 7, '#e5dabf', 4); },
  crystal(g, r, c = '#8fdcf2') { for (let i = 0; i < 5; i++) { const t = r(TAU), d = i ? .38 : 0, h = i ? r(.5, 1.1) : 1.9, x = Math.cos(t) * d, z = Math.sin(t) * d; g.cyl([x, -.1, z], [x * 1.6, h * .75, z * 1.6], .2, .16, c, 6, -.3); g.cyl([x * 1.6, h * .75, z * 1.6], [x * 1.9, h, z * 1.9], .16, 0, '#eafcff', 6, -.45); } },
  mush(g, r, c = '#d9573f') { g.loft([[0, -.05, 0, .1, .1], [0, .35, 0, .07, .07]], 7, '#f3ead2', 2); g.loft([[0, .3, 0, .26, .26], [0, .42, 0, .23, .23], [0, .55, 0, .02, .02]], 9, c, 3); for (let i = 0; i < 5; i++) { const t = i / 5 * TAU; g.ball([Math.cos(t) * .17, .44, Math.sin(t) * .17], .035, '#fff', 5); } },
  fence(g, n = 1) { for (let i = 0; i <= n; i++) g.cyl([i * 1.4, -.2, 0], [i * 1.4, .85, 0], .085, .055, '#9a7148', 6); for (const y of [.32, .62]) g.cyl([-.1, y, 0], [n * 1.4 + .1, y + .03, .03], .042, .042, '#b98d5c', 5); },
  lamp(g) { g.cyl([0, -.1, 0], [0, 1.7, 0], .06, .045, '#6e4a30', 6); g.cyl([0, 1.62, 0], [.4, 1.72, 0], .03, .025, '#6e4a30', 5); g.ball([.4, 1.45, 0], [.15, .18, .15], '#ffb04a', 9, -1); g.cyl([.4, 1.6, 0], [.4, 1.74, 0], .17, .02, '#4a3428', 7); }
};
Prop.rock = (g, r, c = '#8f8a82', s = 1, cap) => { const o = r(99) | 0, P = (i, j) => { const a = i / 5 * PI - PI / 2, b = j / 7 * TAU, k = s * (.75 + hash2(o + i * 7, (j % 7) * 13 + o) * .45), q = Math.cos(a); return i === 0 ? [0, -.3 * s, 0] : i === 5 ? [0, s * .8, 0] : [q * Math.cos(b) * k, Math.sin(a) * k * .8, q * Math.sin(b) * k]; }; for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) { const a = P(i, j), b = P(i, j + 1), d = P(i + 1, j + 1), e = P(i + 1, j), cc = mix(c, i > 2 ? '#ffffff' : '#2a2420', i > 2 ? .1 : .12), cp = cap && i >= 3 ? C(cap) : cc; if (i) g.tri(a, d, b, cc); g.tri(a, e, d, cp); } };

/* ---- 올빼미 마을 건물 ---- */
const Build = {
  /** 마을의 상징: 올빼미 얼굴을 한 거대한 나무 */
  owlTree(g, r) {
    const bark = (t, a, p) => { const an = Math.atan2(p[0], p[2]), n = noise(an * 9 + Math.sin(p[1]) * .8, p[1] * .8); return mix('#2c2019', '#6f5644', clamp(n * 1.3 - .1, 0, 1)); };
    g.loft([[0, -.6, 0, 4.4, 4.2], [0, .8, 0, 3, 2.8], [0, 3.2, 0, 2.45, 2.25], [0, 6.2, 0, 2.6, 2.35], [0, 8.6, 0, 2.2, 2.05], [0, 10.4, 0, 1.2, 1.2], [0, 12, 0, .3, .3]], 30, bark, 6);
    for (let i = 0; i < 13; i++) { const t = i / 13 * TAU + .3; if (Math.abs(angDiff(t, PI / 2)) < .36) continue; const l = 4.6 + (i % 3) * .9; g.loft([[Math.cos(t) * 2.1, 2 + (i % 2) * .6, Math.sin(t) * 2.1, .5, .75], [Math.cos(t) * 3.4, .6, Math.sin(t) * 3.4, .42, .5], [Math.cos(t + .16) * l, .02, Math.sin(t + .16) * l, .26, .24], [Math.cos(t + .3) * (l + 1.5), -.35, Math.sin(t + .3) * (l + 1.5), .08, .08]], 8, bark, 4, [-Math.sin(t), 0, Math.cos(t)]); }
    /* 세월에 닳은 올빼미 얼굴: 깊은 눈구멍 속에서 호박빛이 새어 나온다 */
    for (const s of [-1, 1]) {
      g.at(s * .95, 7.15, 1.92, s * .3, 1, q => { q.ball([0, 0, .02], [.95, .92, .3], (n) => mix('#4d3a2c', '#7a6049', Math.sin(Math.atan2(n[1], n[0]) * 14) > 0 ? .7 : .2), 24); q.ball([0, -.05, .2], [.6, .5, .2], '#120c08', 16); q.ball([0, -.08, .3], [.4, .3, .13], '#ffa22e', 14, -.95); q.ball([0, -.08, .4], [.1, .23, .06], '#1a0d04', 8); });
      g.loft([[s * .18, 7.25, 2.62, .16, .12], [s * .95, 7.72, 2.62, .34, .26], [s * 1.85, 8.35, 1.75, .3, .24], [s * 2.6, 9.3, .9, .05, .05]], 9, bark, 5);
      g.loft([[s * .9, 9.2, .5, .5, .45], [s * 1.6, 10.6, .4, .32, .3], [s * 2, 12.1, .1, .05, .05]], 9, bark, 4);
      g.loft([[s * 1.6, 9.2, -.4, .5, .5], [s * 3.6, 11, -1, .34, .34], [s * 5.4, 11.7, -1.4, .14, .14]], 8, bark, 4, [0, 0, 1]);
      g.loft([[s * 2.05, 6.2, .6, .4, .55], [s * 2.6, 4.2, .75, .45, 1], [s * 2.6, 2.3, .8, .3, .8], [s * 2.4, 1.1, .8, .06, .15]], 10, bark, 5);
    }
    g.loft([[0, 7.05, 2.3, .22, .26], [0, 6.65, 2.75, .2, .24], [0, 6, 2.62, .04, .05]], 8, '#2b211b', 4);
    g.loft([[-1, -.1, 2.75, .16, .2], [-.95, 1.5, 2.72, .15, .2], [0, 2.55, 2.75, .16, .2], [.95, 1.5, 2.72, .15, .2], [1, -.1, 2.75, .16, .2]], 8, '#54402f', 5, [0, 0, 1]); g.ball([0, 1, 2.35], [.85, 1.35, .55], '#0f0a07', 16); g.ball([0, .9, 2.62], [.5, .8, .3], '#ff9a3a', 12, -.45);
    for (let i = 0; i < 30; i++) { const t = r(TAU), d = r(1, 6.2), y = r(11.2, 14.4) - d * .22, c = [Math.cos(t) * d, y, Math.sin(t) * d * .85 - 1.6], s = r(1.2, 1.9); g.ball(c, [s * .8, s * .5, s * .8], '#162312', 7, .2); Prop.leaves(g, r, c, [s * 1.15, s * .72, s * 1.15], 85, '#26401c', '#8f9440', .46); }
    for (let i = 0; i < 12; i++) { const t = i * .52, d = 3 + (i % 3); g.cyl([Math.cos(t) * d, 10.6, Math.sin(t) * d * .8 - .8], [Math.cos(t) * d, 8.4 - i % 4 * .7, Math.sin(t) * d * .8 - .8], .018, .018, '#2b211b', 4); g.ball([Math.cos(t) * d, 8.25 - i % 4 * .7, Math.sin(t) * d * .8 - .8], [.13, .18, .13], '#ffb554', 7, -1); }
    for (let i = 0; i < 40; i++) { const t = r(TAU), y = r(.2, 5.5), R0 = y < 1 ? 3 : 2.45; g.ball([Math.cos(t) * R0, y, Math.sin(t) * R0 * .92], [r(.15, .5), r(.08, .25), r(.15, .5)], '#4a5a26', 6); }
  },
  /** 돌담·통나무·이엉으로 지은 선사 시대 집 */
  hut(g, r, roof, roof2, sign, big = 1) {
    const B = big, log = (t, a, p) => mix('#3a281b', '#6d5038', noise(p[0] * 8 + p[1] * 2, p[2] * 8 + p[1])), th = i => mix(mix('#5c4a2c', '#9a8050', r(.9)), roof, .16);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 20; i++) { const t = (i + k * .5) / 20 * TAU; if (k && Math.abs(angDiff(t, PI / 2)) < .34) continue; g.at(Math.cos(t) * (2.4 - k * .06) * B, .1 + k * .42, Math.sin(t) * (2.4 - k * .06) * B, -t, 1, q => Prop.rock(q, r, ['#77716a', '#8a8175', '#655f5a'][r(3) | 0], r(.36, .46))); }
    g.loft([[0, .4, 0, 2.2 * B, 2.2 * B], [0, 1.4, 0, 2.12 * B, 2.12 * B], [0, 2.5, 0, 2 * B, 2 * B]], 22, (t, a, p) => mix('#7d6a50', '#a89472', noise(p[0] * 4, p[1] * 5 + p[2] * 3)), 3);
    for (let i = 0; i < 10; i++) { const t = i / 10 * TAU + PI / 2 + .314; g.loft([[Math.cos(t) * 2.3 * B, -.1, Math.sin(t) * 2.3 * B, .13, .13], [Math.cos(t) * 2.22 * B, 1.3, Math.sin(t) * 2.22 * B, .11, .11], [Math.cos(t) * 2.3 * B, 2.75, Math.sin(t) * 2.3 * B, .1, .1]], 6, log, 2); }
    g.cyl([0, 2.3, 0], [0, 5, 0], 2.7 * B, .15, '#4a3a24', 18);
    for (let k = 0; k < 8; k++) { const f = k / 8, R0 = lerp(3.05, .42, f) * B, y = lerp(2.05, 4.75, f), n = Math.round(lerp(40, 11, f)); for (let i = 0; i < n; i++) { const t = (i + r(.7)) / n * TAU; g.at(Math.cos(t) * R0, y, Math.sin(t) * R0, -t + PI / 2, 1, q => { const c = th(), l = r(.38, .58), w = r(.15, .24); q.quad([-w, .5, -.42], [w, .5, -.42], [w * r(.4, 1), -l * .5, r(.02, .16)], [-w * r(.4, 1), -l * .62, r(.02, .16)], c); }); } }
    g.loft([[0, 2.42, 0, 2.78 * B, 2.78 * B], [0, 2.52, 0, 2.7 * B, 2.7 * B]], 22, mix(roof, '#1c140e', .35), 1);
    for (const s of [-1, 1]) g.loft([[s * .1, 4.4, 0, .09, .09], [s * -.55, 5.5, 0, .07, .07], [s * -.75, 6.4, .1, .015, .015]], 6, '#b7a67e', 4);
    for (const s of [-1, 1]) g.loft([[s * .85, -.1, 2.35 * B, .14, .14], [s * .8, 1.2, 2.5 * B, .12, .12], [s * .55, 2.3, 2.65 * B, .09, .09], [0, 2.75, 2.6 * B, .05, .05]], 7, '#b7a67e', 4);
    g.ball([0, .95, 2.02 * B], [.68, 1.15, .25], '#120d09', 14); g.at(-.42, 1.05, 2.3 * B, .2, 1, q => { for (let i = 0; i < 5; i++) q.quad([-.24 + i * .1, .95, 0], [-.13 + i * .1, .95, 0], [-.12 + i * .1, -.95 + r(.2), .06], [-.25 + i * .1, -.95 + r(.2), .06], mix(roof, '#3a281b', .35 + r(.3))); }); g.ball([.2, .8, 2.18 * B], [.25, .6, .12], '#ff9c42', 9, -.4);
    for (const s of [-1, 1]) g.at(s * 1.45 * B, 1.55, 1.52 * B, s * .76, 1, q => { q.box([0, 0, 0], [.62, .62, .14], '#3a281b'); q.box([0, 0, .06], [.46, .46, .06], '#ffb04a', -.75); for (const x of [-.12, .1]) q.cyl([x, -.26, .11], [x + .03, .26, .11], .022, .022, '#2e2016', 5); });
    g.at(2.5 * B, 0, 2.3 * B, -.35, 1, q => { q.loft([[0, -.2, 0, .1, .1], [.03, 1.5, 0, .08, .08], [0, 2.9, 0, .06, .06]], 7, log, 3); q.cyl([.1, 2.62, 0], [-1.2, 2.7, 0], .055, .045, '#4d3826', 6); for (const x of [-.25, -.95]) q.cyl([x, 2.66, 0], [x, 2.3, 0], .012, .012, '#8a7a58', 4); q.at(-.6, 1.78, 0, 0, 1, z => { z.box([0, 0, 0], [1.05, 1.08, .09], '#4d3826'); z.box([0, 0, .02], [.94, .97, .09], '#7d6245'); Sign[sign](z); }); q.ball([.02, 2.98, 0], [.1, .14, .1], '#ffb554', 7, -1); });
    for (let i = 0; i < 3; i++) g.loft([[-2.5 * B - i * .42, -.05, 1.6 - i * .35, .2, .2], [-2.5 * B - i * .42, .3, 1.6 - i * .35, .27, .27], [-2.5 * B - i * .42, .62, 1.6 - i * .35, .15, .15], [-2.5 * B - i * .42, .7, 1.6 - i * .35, .18, .18]], 9, ['#8a5038', '#6f4a34', '#9a6a48'][i], 3);
  },
  gate(g, r) {
    const log = (t, a, p) => mix('#33241a', '#6a4f3a', noise(p[0] * 7 + p[1] * 2, p[2] * 7 + p[1]));
    for (const s of [-1, 1]) g.at(s * 3.4, 0, 0, 0, 1, q => { q.loft([[0, -.4, 0, .75, .75], [0, 1.4, 0, .6, .6], [0, 4.6, 0, .5, .5], [0, 5, 0, .1, .1]], 12, log, 4); q.at(0, 3.6, .42, 0, 1, z => { for (const u of [-1, 1]) { z.ball([u * .22, .1, .05], [.22, .2, .14], '#120c08', 10); z.ball([u * .22, .08, .14], [.12, .1, .06], '#ffa22e', 9, -.95); z.loft([[u * .04, .16, .2, .06, .05], [u * .28, .36, .18, .09, .07], [u * .55, .75, 0, .02, .02]], 6, '#54402f', 3); } z.loft([[0, .02, .14, .07, .08], [0, -.18, .24, .05, .07], [0, -.4, .18, .01, .01]], 6, '#2b211b', 3); }); for (let k = 0; k < 3; k++) q.loft([[0, 1 + k * .22, 0, .66, .66], [0, 1.08 + k * .22, 0, .66, .66]], 12, k === 1 ? '#8f4a30' : '#8a7a58', 1); for (let i = 0; i < 9; i++) q.at(r(-.9, .9), .05, r(-.9, .9), r(TAU), 1, z => Prop.rock(z, r, '#736d66', r(.25, .5))); });
    g.loft([[-4.3, 4.5, 0, .2, .2], [0, 4.85, 0, .24, .24], [4.3, 4.5, 0, .2, .2]], 8, log, 4, [0, 0, 1]); g.loft([[-3.6, 5.3, 0, .12, .12], [0, 5.75, 0, .16, .16], [3.6, 5.3, 0, .12, .12]], 7, log, 4, [0, 0, 1]);
    for (const s of [-1, 1]) g.loft([[s * .3, 5.2, .1, .16, .16], [s * 1.6, 5.7, .4, .13, .13], [s * 2.5, 7.1, .3, .02, .02]], 7, '#b7a67e', 5); for (let i = -3; i <= 3; i++) g.at(i * .62, 4.6, .15, 0, 1, q => q.quad([-.2, 0, 0], [.2, 0, 0], [.03, -.75 - (i & 1) * .25, .05], [-.05, -.8 - (i & 1) * .25, .05], i & 1 ? '#8f4a30' : '#7d6a50', .15));
    for (const s of [-1, 1]) { g.cyl([s * 2.3, 4.7, .1], [s * 2.3, 3.9, .1], .018, .018, '#2b211b', 4); g.ball([s * 2.3, 3.7, .1], [.17, .23, .17], '#ffb554', 8, -1); }
  },
  well(g, r) { for (let i = 0; i < 12; i++) { const t = i / 12 * TAU; g.at(Math.cos(t) * 1.15, .3, Math.sin(t) * 1.15, -t, 1, q => Prop.rock(q, r, '#a09a90', .42)); } g.cyl([0, .1, 0], [0, .55, 0], 1.05, 1.05, '#4fa6b8', 16); for (const s of [-1, 1]) g.cyl([s * 1.15, 0, 0], [s * 1.15, 2.2, 0], .09, .08, '#74492f', 6); g.cyl([-1.3, 2.15, 0], [1.3, 2.15, 0], .08, .08, '#74492f', 6); g.cyl([0, 2.1, 0], [0, 3, 0], 1.7, .05, '#5c4a2c', 10); g.cyl([0, 2.1, 0], [0, 1.3, 0], .02, .02, '#d8c8a8', 4); g.cyl([0, 1.05, 0], [0, 1.35, 0], .18, .22, '#a8703f', 8); },
  stall(g, r, c) { for (const x of [-1, 1]) for (const z of [-.6, .6]) g.cyl([x * 1.1, 0, z], [x * 1.1, 1.9, z], .05, .05, '#74492f', 5); for (let i = 0; i < 6; i++) g.quad([-1.35 + i * .45, 1.8, .95], [-.9 + i * .45, 1.8, .95], [-.9 + i * .45, 2.25, -.8], [-1.35 + i * .45, 2.25, -.8], i % 2 ? '#a8977a' : mix(c, '#3a281b', .4)); g.box([0, .7, .3], [2.3, .12, .8], '#b98d5c'); g.box([0, .35, .3], [2.1, .6, .6], '#8a5c38'); for (let i = 0; i < 12; i++) g.ball([-.95 + (i % 6) * .38, .84, .15 + (i / 6 | 0) * .3], .12, ['#8f3a2c', '#b08a3c', '#5f7a3a'][i % 3], 7); },
  portal(g, r, c) { for (const s of [-1, 1]) { g.at(s * 1.9, 0, 0, 0, 1, q => { for (let i = 0; i < 4; i++) q.at(r(-.08, .08), .3 + i * .62, r(-.08, .08), r(TAU), 1, z => Prop.rock(z, r, i % 2 ? '#8f8a82' : '#a59e93', .62 - i * .09)); q.ball([0, 2.75, 0], [.2, .24, .2], c, 9, -1); }); } }
};
const Sign = {
  sword(g) { g.at(0, 0, .1, 0, 1, q => { q.cyl([0, -.4, 0], [0, .15, 0], .045, .045, '#7a4f2c', 6); q.loft([[-.3, .18, 0, .14, .05], [0, .2, 0, .1, .07], [.33, .18, 0, .2, .04]], 8, '#6d7478', 3, [0, 1, 0]); }, 0, -.5); },
  coin(g) { for (let i = 0; i < 3; i++) g.at([-.16, .17, 0][i], [-.12, -.14, .16][i], .1 + i * .02, 0, 1, q => { q.ball([0, 0, 0], [.23, .23, .05], '#e9a92f', 14); q.ball([0, 0, .03], [.14, .14, .04], '#ffd870', 10); }); },
  bag(g) { g.ball([0, -.08, .1], [.29, .28, .1], '#a8703f', 12); g.cyl([0, .14, .1], [0, .34, .1], .1, .2, '#c58b55', 9); g.cyl([0, .13, .1], [0, .19, .1], .12, .12, '#d9573f', 9); },
  leaf(g) { g.ball([0, 0, .06], [.42, .42, .05], '#ffffff', 16); g.box([0, 0, .13], [.15, .5, .06], '#d9483b'); g.box([0, 0, .13], [.5, .15, .06], '#d9483b'); },
  egg(g) { g.ball([0, -.02, .1], [.27, .36, .1], b => Math.sin(b[1] * 9 + Math.sin(b[0] * 9)) > .4 ? '#e88f6a' : '#fff4dc', 16); }
};

Prop.jar = g => { g.loft([[0, -.05, 0, .14, .14], [0, .16, 0, .24, .24], [0, .36, 0, .18, .18], [0, .44, 0, .12, .12], [0, .5, 0, .15, .15]], 12, (t, a, p) => Math.abs(p[1] - .22) < .035 ? '#d8b468' : '#7a4630', 3); g.ball([0, .52, 0], [.1, .06, .1], '#ffd27a', 8, -1); };
