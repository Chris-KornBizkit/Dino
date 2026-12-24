'use strict';
/* 모든 모델은 코드로 직접 디자인한 오리지널 형상이다 */
const TPL = new Map();
const horn = (g, p, d, len, r, col, bend = 0, k) => g.loft([0, .35, .7, 1].map(t => [p[0] + d[0] * len * t, p[1] + d[1] * len * t + bend * t * t * len, p[2] + d[2] * len * t, r * (1 - t) + .004, r * (1 - t) + .004]), 6, col, 2, Math.abs(d[0]) > .8 ? [0, 0, 1] : [1, 0, 0]);
const eyeAt = (g, x, y, z, r, iris, brow) => {
  for (const s of [-1, 1]) {
    g.ball([s * x, y, z], [r * .7, r, r], '#fdfbf2', 10); g.ball([s * (x + r * .38), y, z + r * .2], [r * .5, r * .76, r * .72], iris, 9);
    g.ball([s * (x + r * .56), y, z + r * .27], [r * .42, r * .52, r * .48], '#14110f', 8); g.ball([s * (x + r * .9), y + r * .3, z + r * .45], r * .17, '#ffffff', 6, -1);
    if (brow) g.loft([[s * (x + r * .1), y + r * 1.25, z - r * .9, r * .3, r * .25], [s * (x + r * .5), y + r * .95, z + r * .3, r * .4, r * .3], [s * (x + r * .2), y + r * .5, z + r * 1.4, r * .2, r * .15]], 6, brow, 3);
  }
};
/** 등선(spine)의 t 지점 윗면 좌표 */
const topAt = (curve, z) => { for (let i = 0; i < curve.length - 1; i++) if (curve[i][2] <= z && curve[i + 1][2] >= z) { const t = (z - curve[i][2]) / (curve[i + 1][2] - curve[i][2] || 1); return lerp(curve[i][1], curve[i + 1][1], t) + lerp(curve[i][4], curve[i + 1][4], t); } return curve[0][1]; };
const leafPlate = (g, x, y, z, w, h, col, lean, k) => g.at(x, y, z, 0, 1, q => q.loft([[0, -h * .1, 0, .035, w * .3], [0, h * .3, 0, .06, w * .55], [0, h * .65, -h * .05, .045, w * .4], [0, h, -h * .12, .01, .02]], 8, t => mix(col, '#fff2c0', t * .35), 3), 0, lean);

function dinoTemplate(id) {
  if (TPL.has(id)) return TPL.get(id);
  const sp = SP[id], [c1, c2, c3] = sp.c, bk = sp.bulk || 1, glow = sp.glow ? -.85 : 0;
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
  const hs = (sp.small ? .7 : 1) * (quad && !sp.neckUp ? 1.08 : 1), T = sp.head, big = sp.big ? 1.16 : 1; let jawP = [0, -.09, .05];
  const beakC = mix(c3, '#2a201a', .3), dark = mix(c1, '#1a1210', .55);
  if (T === 'maw') {
    const L = .72 * (sp.hl || 1), W = .235 * big, h = .235 * big * (sp.hh || 1); jawP = [0, -h * .45, .02];
    H.loft([[0, 0, -.2, W * .8, h * .85], [0, .05, .06, W, h], [0, .05, L * .38, W * .82, h * .72], [0, .0, L * .76, W * .6, h * .5], [0, -.03, L * .97, W * .42, h * .33], [0, -.05, L + .03, .02, .02]], 12, (t, a, p) => a < -.55 ? '#8c3a3a' : skin(t, Math.max(a, -.1), p), 4);
    J.loft([[0, -.03, -.1, W * .7, h * .3], [0, -.06, L * .3, W * .72, h * .26], [0, -.05, L * .7, W * .52, h * .2], [0, -.02, L * .94, .02, .02]], 10, (t, a) => a > .4 ? '#c25a5a' : c2, 3);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const t = .34 + i * .115; H.cyl([s * W * lerp(.78, .42, i / 5), -h * lerp(.35, .28, i / 5), L * t], [s * W * lerp(.76, .4, i / 5), -h * lerp(.35, .28, i / 5) - .085 * big, L * t + .01], .026, 0, '#fffbe9', 4); H.ball([s * W * .22, .04, L * .93], .022, dark, 5); }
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
    const F = sp.frill, n = 15; H.at(0, .16, -.1, 0, 1, q => { q.ball([0, .16 * F, 0], [.62 * F, .56 * F, .085], b => { const r = Math.hypot(b[0], b[1]); return r > .82 ? c3 : Math.abs(b[0]) > .32 && Math.abs(b[0]) < .66 && b[1] > -.1 && b[1] < .62 ? mix(c3, c2, .35) : c1; }, 20); for (let i = 0; i < n; i++) { const a = lerp(-2, 2, i / (n - 1)), p = [Math.sin(a) * .61 * F, .16 * F + Math.cos(a) * .55 * F, 0]; if (sp.frillSpike && i > 1 && i < 13 && i % 2 === 0) horn(q, p, [Math.sin(a), Math.cos(a), -.2], .42, .07, '#f3e6c4'); else q.ball(p, .055 * F + .015, c2, 6); } }, -.42);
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
  tpl = node('root', null, [0, 0, 0], [node('body', G, [0, 0, 0], kids, true)]); tpl.h = tall * sp.s; tpl.hs = flyer ? 1 : hs; TPL.set(id, tpl); return tpl;
}
function newDino(id) { const t = dinoTemplate(id), m = spawnModel(t); m.sp = SP[id]; m.kind = SP[id].b; m.size = SP[id].s; m.h = t.h; const h = m.by.head; h.s[0] = h.s[1] = h.s[2] = t.hs; m.by.body.b = [0, 0, 0]; m.hit = 0; m.atk = 0; return m; }

/** 공룡·사람 공용 절차적 애니메이션. mv: 이동 정도 0~1, atk: 공격 동작 0~1, dead: 쓰러짐 0~1 */
function animate(m, dt, mv = 0, spd = 1) {
  const b = m.by, t = m.t += dt * (1 + mv * .4) * spd, w = Math.sin(t * 9) * mv, a = m.atk || 0, br = Math.sin(t * 2.1), dead = m.dead || 0, A = Math.sin(a * PI);
  m.mvs = lerp(m.mvs || 0, mv, Math.min(1, dt * 10));
  if (m.kind === 'human') {
    const s = Math.sin(t * 9.5) * m.mvs; b.lL.r[0] = s * .85; b.lR.r[0] = -s * .85; b.aL.r[0] = -s * .7 + br * .03; b.aR.r[0] = s * .55 - .12 - br * .03; b.aL.r[2] = -.12 - br * .015; b.aR.r[2] = .14 + br * .015;
    b.body.p[1] = Math.abs(Math.sin(t * 9.5)) * .05 * m.mvs + br * .008; b.head.r[0] = br * .02 - A * .15; b.head.r[1] = Math.sin(t * .6) * .12 * (1 - m.mvs); b.body.r[0] = m.mvs * .09 + A * .25;
    if (a) { const k = a < .4 ? a / .4 * -1 : lerp(-1, 1.1, (a - .4) / .6); b.aR.r[0] = k < 0 ? k * 2.5 : -2.5 + k * 3.1; b.body.r[1] = k * -.35; } else b.body.r[1] = 0;
    if (m.pipe) { b.aR.r[0] = -1.75 + br * .06; b.aL.r[0] = -1.6 - br * .06; b.aR.r[2] = -.5; b.aL.r[2] = .5; }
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

/* ---- 사람 ---- */
function humanTemplate(L, wp) {
  const key = 'h' + JSON.stringify([L, wp]); if (TPL.has(key)) return TPL.get(key);
  const W = L.w || 1, body = new Geo(), H = new Geo(), sk = L.skin, dk = mix(sk, '#6b2f1c', .28);
  body.loft([[0, .4, 0, .27 * W, .21 * W], [0, .55, 0, .25 * W, .2 * W], [0, .78, 0, .23 * W, .185 * W], [0, .95, 0, .2 * W, .16 * W], [0, 1.02, 0, .09, .09]].map(p => [p[0], p[1], p[2], p[3], p[4]]), 14, (t, a, p) => p[1] < .47 ? L.fur : p[1] > .6 && p[1] < .66 ? L.trim : L.cloth, 4);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; body.ball([Math.cos(a) * .2 * W, .955, Math.sin(a) * .16 * W], [.075, .06, .075], L.fur, 7); body.ball([Math.cos(a) * .265 * W, .4, Math.sin(a) * .205 * W], [.07, .055, .06], L.fur, 6); }
  body.ball([0, .63, .19 * W], [.05, .05, .03], '#fff4d6', 7); for (const s of [-1, 1]) body.cyl([s * .09, .92, .15 * W], [s * .06, .82, .19 * W], .022, 0, '#fff4d6', 5);
  H.ball([0, .24, 0], [.285, .275, .265], sk, 16); for (const s of [-1, 1]) { H.ball([s * .28, .21, -.01], [.045, .07, .05], sk, 7); H.ball([s * .105, .225, .235], [.045, .062, .035], '#fffdf6', 9); H.ball([s * .102, .222, .255], [.036, .053, .022], L.iris || '#3a2415', 9); H.ball([s * .092, .245, .274], [.012, .015, .007], '#ffffff', 5, -1); H.ball([s * .165, .15, .222], [.042, .022, .02], mix(sk, '#e0483a', .35), 6); H.at(s * .105, .315, .238, 0, 1, q => q.box([0, 0, 0], [.085, .017, .02], L.old ? '#e8e4dc' : mix(L.hair, '#1a1210', .3)), -.25, s * .1); }
  H.ball([0, .175, .268], [.022, .018, .02], dk, 6); H.loft([[-.055, .128, .247, .008, .008], [0, .104, .254, .013, .011], [.055, .128, .247, .008, .008]], 6, '#8c3a32', 3, [0, 1, 0]);
  const hr = L.hair, h2 = mix(hr, '#ffffff', .035); H.loft([[0, .56, -.02, .02, .02], [0, .53, -.03, .17, .16], [0, .43, -.04, .285, .27], [0, .32, -.075, .31, .245], [0, .2, -.13, .29, .18], [0, .1, -.14, .22, .13]], 16, (t, a) => t < .22 ? h2 : hr, 3);
  for (let i = 0; i < 5; i++) { const x = (i - 2) * .1; H.loft([[x * .8, .47, .16, .075, .06], [x * 1.15, .405, .235, .062, .04], [x * 1.3 + .02, .335, .262, .012, .01]], 6, i % 2 ? hr : h2, 2); }
  const hs = L.hs;
  if (hs === 'tail') { H.ball([0, .46, -.27], .075, L.trim, 8); H.loft([[0, .47, -.28, .06, .06], [0, .42, -.46, .13, .12], [0, .12, -.52, .11, .1], [0, -.15, -.44, .01, .01]], 9, hr, 4); }
  if (hs === 'bob') { for (const s of [-1, 1]) H.loft([[s * .24, .34, .03, .07, .13], [s * .285, .15, .05, .075, .13], [s * .25, -.02, .07, .03, .06]], 8, hr, 3); H.loft([[0, .2, -.17, .26, .13], [0, .02, -.17, .23, .12], [0, -.05, -.15, .1, .08]], 10, hr, 3); H.cyl([.2, .48, .08], [.36, .72, -.02], .05, .008, L.trim, 5); H.cyl([.2, .48, .02], [.42, .62, -.1], .045, .008, '#ffffff', 5); }
  if (hs === 'braid') for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) H.ball([s * (.27 + i * .008), .16 - i * .085, .06 + i * .012], [.066 - i * .006, .06, .062 - i * .006], i % 2 ? h2 : hr, 7); H.ball([s * .305, -.26, .11], .035, L.trim, 6); } if (hs === 'braid') for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; H.ball([.17 + Math.cos(a) * .05, .5 + Math.sin(a) * .05, .13], .032, L.trim, 6); }
  if (hs === 'spiky') for (let i = 0; i < 11; i++) { const a = i * 2.4, r = .1 + (i % 3) * .08; horn(H, [Math.cos(a) * r, .45, Math.sin(a) * r - .06], [Math.cos(a) * .8, .8, Math.sin(a) * .7 - .3], .24, .085, i % 2 ? hr : h2); } if (hs === 'spiky') H.loft(Array.from({ length: 9 }, (_, i) => { const a = lerp(-1.5, 1.5, i / 8); return [Math.sin(a) * .295, .37, Math.cos(a) * .275 - .01, .025, .035]; }), 6, L.trim, 2, [0, 1, 0]);
  if (hs === 'short') { H.loft([[0, .02, .17, .15, .06], [0, -.02, .16, .1, .07], [0, -.09, .15, .02, .02]], 9, hr, 3); for (const s of [-1, 1]) horn(H, [s * .2, .47, -.03], [s * .75, .6, 0], .24, .06, '#efe2c2', .5); }
  if (hs === 'old') { H.loft([[0, .1, .2, .2, .09], [0, -.06, .2, .17, .1], [0, -.3, .19, .02, .02]], 10, hr, 4); for (const s of [-1, 1]) horn(H, [s * .15, .5, .02], [s * .5, .85, -.1], .26, .08, L.trim); }
  if (hs === 'bun') { H.ball([0, .57, -.09], [.15, .13, .14], hr, 9); H.cyl([-.22, .62, -.09], [.22, .54, -.09], .018, .018, '#fff4d6', 5); }
  const arm = s => { const g = new Geo(); g.loft([[0, .02, 0, .072 * W, .075 * W], [s * .035, -.14, 0, .068 * W, .068 * W], [s * .05, -.21, 0, .072 * W, .072 * W]], 8, L.cloth, 3); g.loft([[s * .05, -.2, 0, .052, .052], [s * .06, -.34, .02, .046, .046]], 8, sk, 3); g.ball([s * .062, -.38, .025], [.055, .062, .058], sk, 8); g.cyl([s * .055, -.285, .012], [s * .058, -.325, .018], .06, .06, L.trim, 8); return g; };
  const leg = () => { const g = new Geo(); g.loft([[0, .02, 0, .1, .1], [0, -.2, .01, .075, .075]], 8, sk, 3); g.loft([[0, -.17, .01, .09, .09], [0, -.33, .01, .082, .085], [0, -.4, .05, .085, .12], [0, -.42, .05, .08, .115]], 9, mix(L.cloth, '#3a2418', .55), 3); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.ball([Math.cos(a) * .085, -.17, Math.sin(a) * .085], .042, L.fur, 5); } return g; };
  const kids = [node('head', H, [0, 1.0, 0]), node('aL', arm(-1), [-.24 * W, .92, 0]), node('aR', arm(1), [.24 * W, .92, 0], wp ? [node('wp', weaponGeo(wp, L), [.062, -.38, .05])] : [])];
  const t = node('root', null, [0, 0, 0], [node('body', body, [0, 0, 0], kids), node('lL', leg(), [-.11 * W, .43, 0]), node('lR', leg(), [.11 * W, .43, 0])]); t.h = 1.65; TPL.set(key, t); return t;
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
function newHuman(L, wp) { const t = humanTemplate(L, wp), m = spawnModel(t); m.kind = 'human'; m.size = 1; m.h = 1.65; m.atk = 0; m.hit = 0; return m; }

/* ---- 자연물 ---- */
const Prop = {
  tree(g, r, a = '#5b9a3c', b = '#8cc152', h = 1) { g.loft([[0, -.3, 0, .3, .3], [0, .5, 0, .18, .18], [r(-.15, .15), 1.7 * h, 0, .13, .13], [0, 2.6 * h, 0, .05, .05]], 7, '#6e4a30', 2, [1, 0, 0]); const n = 5; for (let i = 0; i < n; i++) { const t = i / n * TAU + r(1), d = i ? .75 : 0, y = 2.6 * h + r(-.25, .5) + (i ? 0 : .6), s = r(.75, 1.1); g.ball([Math.cos(t) * d, y, Math.sin(t) * d], [s, s * .82, s], v => mix(a, b, clamp(v[1] * .6 + .45, 0, 1)), 8, .35); } },
  fern(g, r, a = '#4d8f45', b = '#a5cf5e') { g.loft([[0, -.3, 0, .24, .24], [r(-.2, .2), 1.4, 0, .17, .17], [r(-.3, .3), 2.9, .1, .13, .13]], 7, t => Math.sin(t * 40) > 0 ? '#7d5a3a' : '#694829', 6); for (let i = 0; i < 9; i++) { const t = i / 9 * TAU; g.at(0, 2.9, .1, t, 1, q => { for (let k = 0; k < 5; k++) { const u = k / 5, v = (k + 1) / 5, f = w => [0, Math.sin(w * 2.3) * .55 - w * w * .7, w * 1.7], W = w => .22 * Math.sin(Math.min(1, w * 1.1 + .12) * PI) + .02, A = f(u), B = f(v); q.quad([-W(u), A[1] - .05, A[2]], [0, A[1], A[2]], [0, B[1], B[2]], [-W(v), B[1] - .05, B[2]], mix(a, b, u), u * .9); q.quad([0, A[1], A[2]], [W(u), A[1] - .05, A[2]], [W(v), B[1] - .05, B[2]], [0, B[1], B[2]], mix(b, a, u * .6), u * .9); } }); } },
  pine(g, r, a = '#2f5d4a', b = '#5a8d5e', snow) { g.cyl([0, -.3, 0], [0, 1.2, 0], .2, .14, '#5b3f2c', 7); const H = r(.9, 1.3); for (let i = 0; i < 4; i++) { const y = .8 + i * .75 * H, R0 = 1.25 - i * .27; g.cyl([0, y, 0], [r(-.05, .05), y + 1.15 * H, 0], R0, .02, mix(a, b, i / 4), 9, .08); if (snow) g.cyl([0, y + .32 * H, 0], [0, y + 1.2 * H, 0], R0 * .78, .01, '#f3f8fc', 9, .08); } },
  rock(g, r, c = '#8f8a82', s = 1, cap) { const o = r(99); g.ball([0, .25 * s, 0], v => 1, c, 8); g.d.length -= 0; },
  flower(g, r, col) { g.cyl([0, 0, 0], [0, .3, 0], .014, .01, '#4f8a3a', 4, .3); for (let i = 0; i < 5; i++) { const t = i / 5 * TAU; g.ball([Math.cos(t) * .065, .31, Math.sin(t) * .065], [.05, .02, .05], col, 5, .3); } g.ball([0, .325, 0], .032, '#fff1a8', 5, .3); },
  tuft(g, r, a, b, h = .42) { for (let i = 0; i < 4; i++) { const t = r(TAU), x = r(-.14, .14), z = r(-.14, .14), l = r(.6, 1.1) * h, dx = Math.cos(t) * .045, dz = Math.sin(t) * .045, n = [0, 1, 0], A = C(a), B = C(b); g.v([x - dx, -.03, z - dz], n, A, .001); g.v([x + dx, -.03, z + dz], n, A, .001); g.v([x + r(-.13, .13), l, z + r(-.13, .13)], n, B, .8); } },
  bones(g) { for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const k = Math.sin((i + 1) / 7 * PI); g.loft([[0, 2.1 * k + .3, i * .8, .1, .1], [s * 1.1 * k, 1.9 * k, i * .8, .09, .09], [s * 1.45 * k, .9 * k, i * .8 + .05, .08, .08], [s * 1.1 * k, -.2, i * .8 + .1, .05, .05]], 6, '#efe6cf', 3); } g.loft([[0, .2, -1.4, .08, .08], [0, 1.6, .2, .16, .16], [0, 2.4, 2, .17, .17], [0, 1.7, 4.2, .14, .14], [0, .1, 6, .05, .05]], 7, '#e5dabf', 4); },
  crystal(g, r, c = '#8fdcf2') { for (let i = 0; i < 5; i++) { const t = r(TAU), d = i ? .38 : 0, h = i ? r(.5, 1.1) : 1.9, x = Math.cos(t) * d, z = Math.sin(t) * d; g.cyl([x, -.1, z], [x * 1.6, h * .75, z * 1.6], .2, .16, c, 6, -.3); g.cyl([x * 1.6, h * .75, z * 1.6], [x * 1.9, h, z * 1.9], .16, 0, '#eafcff', 6, -.45); } },
  mush(g, r, c = '#d9573f') { g.loft([[0, -.05, 0, .1, .1], [0, .35, 0, .07, .07]], 7, '#f3ead2', 2); g.loft([[0, .3, 0, .26, .26], [0, .42, 0, .23, .23], [0, .55, 0, .02, .02]], 9, c, 3); for (let i = 0; i < 5; i++) { const t = i / 5 * TAU; g.ball([Math.cos(t) * .17, .44, Math.sin(t) * .17], .035, '#fff', 5); } },
  fence(g, n = 1) { for (let i = 0; i <= n; i++) g.cyl([i * 1.4, -.2, 0], [i * 1.4, .85, 0], .085, .055, '#9a7148', 6); for (const y of [.32, .62]) g.cyl([-.1, y, 0], [n * 1.4 + .1, y + .03, .03], .042, .042, '#b98d5c', 5); },
  lamp(g) { g.cyl([0, -.1, 0], [0, 1.7, 0], .06, .045, '#6e4a30', 6); g.cyl([0, 1.62, 0], [.4, 1.72, 0], .03, .025, '#6e4a30', 5); g.ball([.4, 1.45, 0], [.15, .18, .15], '#ffc861', 9, -1); g.cyl([.4, 1.6, 0], [.4, 1.74, 0], .17, .02, '#4a3428', 7); }
};
Prop.rock = (g, r, c = '#8f8a82', s = 1, cap) => { const o = r(99) | 0, P = (i, j) => { const a = i / 5 * PI - PI / 2, b = j / 7 * TAU, k = s * (.75 + hash2(o + i * 7, (j % 7) * 13 + o) * .45), q = Math.cos(a); return i === 0 ? [0, -.3 * s, 0] : i === 5 ? [0, s * .8, 0] : [q * Math.cos(b) * k, Math.sin(a) * k * .8, q * Math.sin(b) * k]; }; for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) { const a = P(i, j), b = P(i, j + 1), d = P(i + 1, j + 1), e = P(i + 1, j), cc = mix(c, i > 2 ? '#ffffff' : '#2a2420', i > 2 ? .1 : .12), cp = cap && i >= 3 ? C(cap) : cc; if (i) g.tri(a, d, b, cc); g.tri(a, e, d, cp); } };

/* ---- 올빼미 마을 건물 ---- */
const Build = {
  /** 마을의 상징: 올빼미 얼굴을 한 거대한 나무 */
  owlTree(g, r) {
    const bark = (t, a, p) => { const n = Math.sin(Math.atan2(p[0], p[2]) * 17 + Math.sin(p[1] * 1.5) * 1.2); return mix('#6b4a35', n > .3 ? '#8a6446' : '#573a2a', .6); };
    g.loft([[0, -.6, 0, 4.2, 4], [0, .8, 0, 3, 2.8], [0, 3.2, 0, 2.55, 2.35], [0, 6.2, 0, 2.7, 2.45], [0, 8.6, 0, 2.35, 2.2], [0, 10.2, 0, 1.3, 1.3], [0, 11, 0, .1, .1]], 26, bark, 5);
    for (let i = 0; i < 9; i++) { const t = i / 9 * TAU + .35; if (Math.abs(angDiff(t, PI / 2)) < .42) continue; g.loft([[Math.cos(t) * 2.3, 1.7, Math.sin(t) * 2.3, .6, .7], [Math.cos(t) * 3.7, .55, Math.sin(t) * 3.7, .48, .5], [Math.cos(t + .1) * 5.6, -.25, Math.sin(t + .1) * 5.6, .16, .16]], 8, '#684832', 4, [-Math.sin(t), 0, Math.cos(t)]); }
    for (const s of [-1, 1]) {
      g.loft([[s * 2.1, 6.4, .5, .5, .6], [s * 2.95, 4.4, .75, .75, 1.2], [s * 2.9, 2.3, .7, .5, 1], [s * 2.5, .9, .5, .1, .2]], 10, (t, a, p) => Math.sin(p[1] * 6 + p[2] * 3) > .2 ? '#7d583e' : '#5d4030', 5);
      g.at(s * 1.02, 7.3, 2.02, s * .24, 1, q => { q.ball([0, 0, 0], [1.16, 1.2, .34], b => { const a = Math.atan2(b[1], b[0]); return Math.hypot(b[0], b[1]) > .8 ? '#a98058' : Math.sin(a * 18) > 0 ? '#d9bd8c' : '#c9a873'; }, 24); q.ball([0, 0, .2], [.72, .74, .27], '#ffc34a', 20, -.95); q.ball([0, 0, .36], [.4, .43, .17], '#2a1a12', 16); q.ball([s * -.15 + .1, .2, .5], [.12, .13, .06], '#ffffff', 8, -1); });
      g.loft([[s * .9, 9.1, .9, .6, .55], [s * 1.75, 10.5, .8, .46, .42], [s * 2.35, 12.1, .6, .04, .04]], 9, '#7d583e', 4); g.loft([[s * .25, 8.05, 2.35, .16, .13], [s * 1.2, 8.75, 2.35, .24, .17], [s * 2.3, 9.1, 1.6, .05, .05]], 8, '#4d3326', 4);
    }
    g.loft([[0, 7.35, 2.2, .3, .3], [0, 7.0, 2.75, .27, .3], [0, 6.35, 2.75, .05, .06]], 9, '#e8a33c', 4);
    for (let i = 0; i < 4; i++) for (let j = -2; j <= 2; j++) g.at(j * .62 + (i % 2) * .3 - .15, 5.6 - i * .62, 2.33 - Math.abs(j) * .17, j * .14, 1, q => q.loft([[0, .2, 0, .25, .06], [0, -.1, .06, .24, .06], [0, -.35, .03, .02, .02]], 7, i % 2 ? '#c9a873' : '#b48d60', 3));
    g.ball([0, 1, 2.62], [.95, 1.35, .5], '#3a2619', 16); g.ball([0, 1, 2.86], [.75, 1.12, .4], '#ffb84d', 14, -.55);
    for (let i = 0; i < 26; i++) { const t = r(TAU), d = r(1.6, 5.4), y = r(9.6, 13) - d * .12, f = Math.sin(t) > .3 && d > 2.2 ? 2.2 : 0, s = r(1.3, 2.2); g.ball([Math.cos(t) * d, y + f, Math.sin(t) * d - 1.6], [s, s * .72, s], v => mix('#3f7a45', '#a8c957', clamp(v[1] * .55 + .4, 0, 1)), 9, .25); }
    for (let i = 0; i < 7; i++) { const t = i * .9 + .5, d = 3.9; g.cyl([Math.cos(t) * d, 9.7, Math.sin(t) * d - 1], [Math.cos(t) * d, 8.2 - i % 3 * .6, Math.sin(t) * d - 1], .015, .015, '#4d3326', 4); g.ball([Math.cos(t) * d, 8 - i % 3 * .6, Math.sin(t) * d - 1], [.2, .25, .2], '#ffcf6b', 8, -1); }
  },
  /** 올빼미 귀깃 지붕을 얹은 둥근 집 */
  hut(g, r, roof, roof2, sign, big = 1) {
    const wall = '#e9dcc0', wood = '#74492f';
    for (let i = 0; i < 18; i++) { const t = i / 18 * TAU; g.at(Math.cos(t) * 2.38 * big, .12, Math.sin(t) * 2.38 * big, -t, 1, q => Prop.rock(q, r, i % 2 ? '#9b948a' : '#857d74', .42)); }
    g.loft([[0, -.2, 0, 2.3 * big, 2.3 * big], [0, 1, 0, 2.22 * big, 2.22 * big], [0, 2.25, 0, 2.05 * big, 2.05 * big]], 22, (t, a, p) => noise(p[0] * 3, p[1] * 4 + p[2] * 2) > .62 ? mix(wall, '#b99f78', .4) : wall, 4, [1, 0, 0]);
    for (let i = 0; i < 7; i++) { const t = i / 7 * TAU + .45 + PI / 2; g.cyl([Math.cos(t) * 2.24 * big, -.1, Math.sin(t) * 2.24 * big], [Math.cos(t) * 2.06 * big, 2.3, Math.sin(t) * 2.06 * big], .1, .09, wood, 6); }
    for (let k = 0; k < 5; k++) { const y = 1.95 + k * .56, R0 = (2.95 - k * .56) * big, n = 22 - k * 3; for (let i = 0; i < n; i++) { const t = (i + k * .5) / n * TAU; g.at(Math.cos(t) * R0 * .82, y + .18, Math.sin(t) * R0 * .82, -t + PI / 2, 1, q => q.loft([[0, .42, -.4, .36, .06], [0, .05, .05, .4, .09], [0, -.24, .38, .2, .05], [0, -.32, .46, .03, .02]], 6, (u, a) => mix(roof, roof2, clamp(u * .7 + (i % 3) * .14, 0, 1)), 2)); } }
    g.cyl([0, 2, 0], [0, 4.75, 0], 2.55 * big, .25, roof, 18);
    for (const s of [-1, 1]) g.loft([[s * .55 * big, 4.0, .25, .5, .42], [s * 1.0 * big, 4.8, .2, .34, .28], [s * 1.4 * big, 5.75, 0, .03, .03]], 8, t => mix(roof, roof2, t), 4);
    for (const s of [-1, 1]) g.at(s * .8 * big, 3.12, 1.78 * big, s * .18, 1, q => { q.ball([0, 0, 0], [.5, .5, .2], '#f1e4c6', 16); q.ball([0, 0, .1], [.36, .36, .16], '#ffc85c', 14, -.9); q.ball([0, 0, .2], [.15, .17, .1], '#3a2418', 10); }, -.42);
    g.at(0, 2.75, 2.12 * big, 0, 1, q => q.loft([[0, .2, -.15, .17, .15], [0, 0, .12, .15, .15], [0, -.32, .16, .02, .02]], 8, '#e39a35', 3));
    g.ball([0, .78, 2.12 * big], [.72, 1.12, .2], wood, 16); g.ball([0, .76, 2.2 * big], [.56, .95, .19], '#a8703f', 14); g.ball([.3, .75, 2.42 * big], .06, '#f2c94c', 6);
    for (const s of [-1, 1]) { g.at(s * 1.42 * big, 1.25, 1.62 * big, s * .72, 1, q => { q.ball([0, 0, 0], [.4, .4, .1], wood, 14); q.ball([0, 0, .06], [.3, .3, .09], '#ffd682', 12, -.7); q.box([0, 0, .15], [.05, .58, .03], wood); q.box([0, 0, .15], [.58, .05, .03], wood); }); }
    g.at(2.55 * big, 0, 2.2 * big, -.35, 1, q => { q.cyl([0, -.2, 0], [0, 2.7, 0], .09, .07, wood, 7); q.cyl([0, 2.45, 0], [-1.15, 2.5, 0], .055, .045, wood, 6); q.cyl([-.62, 2.46, 0], [-.62, 2.3, 0], .02, .02, '#d8c8a8', 4); q.at(-.62, 1.7, 0, 0, 1, z => { z.ball([0, 0, 0], [.62, .62, .09], '#f6ecd2', 18); z.ball([0, 0, 0], [.67, .67, .06], wood, 18); Sign[sign](z); }); });
    g.box([0, .02, 2.75 * big], [1.5, .2, .8], '#a9a095');
  },
  gate(g, r) {
    for (const s of [-1, 1]) g.at(s * 3.4, 0, 0, 0, 1, q => {
      q.loft([[0, -.4, 0, 1.05, 1.05], [0, 1.4, 0, .85, .85], [0, 3.1, 0, .95, .9], [0, 4.1, 0, .72, .7], [0, 4.6, 0, .1, .1]], 14, (t, a, p) => Math.sin(p[1] * 7) > .5 ? '#7a5a42' : '#8f6c4e', 4); for (const u of [-1, 1]) { q.ball([u * .36, 3.25, .72], [.37, .38, .2], '#e9d8b0', 14); q.ball([u * .36, 3.25, .84], [.23, .24, .14], '#ffc34a', 12, -1); q.ball([u * .36, 3.25, .94], [.11, .12, .07], '#2a1a12', 8); q.loft([[u * .35, 4, .1, .24, .22], [u * .7, 4.7, 0, .16, .14], [u * .9, 5.3, -.1, .02, .02]], 7, '#6b4c38', 3); q.loft([[u * .8, 2.7, .1, .2, .3], [u * 1.08, 1.7, .15, .24, .42], [u * .9, .6, .1, .06, .1]], 8, '#6b4c38', 3); }
      q.loft([[0, 3.12, .85, .1, .1], [0, 2.92, 1.05, .09, .1], [0, 2.68, 1.03, .01, .01]], 7, '#e39a35', 3);
    });
    g.loft([[-3.2, 4.2, 0, .24, .24], [-1.5, 5, 0, .27, .27], [1.5, 5, 0, .27, .27], [3.2, 4.2, 0, .24, .24]], 9, '#7a4f2c', 4, [0, 0, 1]); g.box([0, 4.55, .12], [2.9, .95, .16], '#e9dcc0'); g.box([0, 4.55, .06], [3.15, 1.2, .14], '#74492f');
    for (let i = -2; i <= 2; i++) g.at(i * .52, 4.55, .22, 0, 1, q => { q.ball([0, 0, 0], [.17, .17, .04], i % 2 ? '#c9713a' : '#3f7a6a', 10); });
    for (const s of [-1, 1]) { g.cyl([s * 1.9, 4.85, 0], [s * 1.9, 3.85, 0], .02, .02, '#4d3326', 4); g.ball([s * 1.9, 3.65, 0], [.24, .29, .24], '#ffcf6b', 9, -1); }
  },
  well(g, r) { for (let i = 0; i < 12; i++) { const t = i / 12 * TAU; g.at(Math.cos(t) * 1.15, .3, Math.sin(t) * 1.15, -t, 1, q => Prop.rock(q, r, '#a09a90', .42)); } g.cyl([0, .1, 0], [0, .55, 0], 1.05, 1.05, '#4fa6b8', 16); for (const s of [-1, 1]) g.cyl([s * 1.15, 0, 0], [s * 1.15, 2.2, 0], .09, .08, '#74492f', 6); g.cyl([-1.3, 2.15, 0], [1.3, 2.15, 0], .08, .08, '#74492f', 6); g.cyl([0, 2.1, 0], [0, 3, 0], 1.7, .05, '#3f7a6a', 10); g.cyl([0, 2.1, 0], [0, 1.3, 0], .02, .02, '#d8c8a8', 4); g.cyl([0, 1.05, 0], [0, 1.35, 0], .18, .22, '#a8703f', 8); },
  stall(g, r, c) { for (const x of [-1, 1]) for (const z of [-.6, .6]) g.cyl([x * 1.1, 0, z], [x * 1.1, 1.9, z], .05, .05, '#74492f', 5); for (let i = 0; i < 6; i++) g.quad([-1.35 + i * .45, 1.8, .95], [-.9 + i * .45, 1.8, .95], [-.9 + i * .45, 2.25, -.8], [-1.35 + i * .45, 2.25, -.8], i % 2 ? '#f6ecd2' : c); g.box([0, .7, .3], [2.3, .12, .8], '#b98d5c'); g.box([0, .35, .3], [2.1, .6, .6], '#8a5c38'); for (let i = 0; i < 12; i++) g.ball([-.95 + (i % 6) * .38, .84, .15 + (i / 6 | 0) * .3], .12, ['#d9573f', '#f2c14e', '#7fae4c'][i % 3], 7); },
  portal(g, r, c) { for (const s of [-1, 1]) { g.at(s * 1.9, 0, 0, 0, 1, q => { for (let i = 0; i < 4; i++) q.at(r(-.08, .08), .3 + i * .62, r(-.08, .08), r(TAU), 1, z => Prop.rock(z, r, i % 2 ? '#8f8a82' : '#a59e93', .62 - i * .09)); q.ball([0, 2.75, 0], [.2, .24, .2], c, 9, -1); }); } }
};
const Sign = {
  sword(g) { g.at(0, 0, .1, 0, 1, q => { q.cyl([0, -.4, 0], [0, .15, 0], .045, .045, '#7a4f2c', 6); q.loft([[-.3, .18, 0, .14, .05], [0, .2, 0, .1, .07], [.33, .18, 0, .2, .04]], 8, '#6d7478', 3, [0, 1, 0]); }, 0, -.5); },
  coin(g) { for (let i = 0; i < 3; i++) g.at([-.16, .17, 0][i], [-.12, -.14, .16][i], .1 + i * .02, 0, 1, q => { q.ball([0, 0, 0], [.23, .23, .05], '#e9a92f', 14); q.ball([0, 0, .03], [.14, .14, .04], '#ffd870', 10); }); },
  bag(g) { g.ball([0, -.08, .1], [.29, .28, .1], '#a8703f', 12); g.cyl([0, .14, .1], [0, .34, .1], .1, .2, '#c58b55', 9); g.cyl([0, .13, .1], [0, .19, .1], .12, .12, '#d9573f', 9); },
  leaf(g) { g.ball([0, 0, .06], [.42, .42, .05], '#ffffff', 16); g.box([0, 0, .13], [.15, .5, .06], '#d9483b'); g.box([0, 0, .13], [.5, .15, .06], '#d9483b'); },
  egg(g) { g.ball([0, -.02, .1], [.27, .36, .1], b => Math.sin(b[1] * 9 + Math.sin(b[0] * 9)) > .4 ? '#e88f6a' : '#fff4dc', 16); }
};
