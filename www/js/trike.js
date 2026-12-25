'use strict';
/** 트리케라토스. 한 장의 껍질로 몸·다리·머리·목덜미 방패를 잇고, 뿔·부리·발톱·눈만 따로 붙인다 */
Skin.make[8] = function* (B, L, bones, sp) {
  const lq = Geo.q < 1, m = lq ? 2.75 : Skin.fine, F = new Flesh(bones), H = { head: 1 }, J = { jaw: 1 }, b1 = { body: 1 };
  const c1 = C('#5d5160'), c2 = C('#a3917c'), c3 = C('#a34632'), dk = C('#251f27'), sand = C('#c9b08a'), horny = C('#2e2925'), bone = C('#d2c09a');
  const at = (b, p) => { const m = B[b]; return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14], ...p.slice(3)]; };
  const plane = (b, p, n) => { const a = at(b, p), e = at(b, [p[0] + n[0], p[1] + n[1], p[2] + n[2]]), d = vnorm([e[0] - a[0], e[1] - a[1], e[2] - a[2]]); return [...d, d[0] * a[0] + d[1] * a[1] + d[2] * a[2]]; };
  /* 몸통: 엉덩이가 어깨보다 높고, 굵은 꼬리가 아래로 처진다 */
  const spine = [[0, .74, -2.12, .012, .012], [0, .775, -1.82, .045, .052], [0, .84, -1.5, .098, .115], [0, .93, -1.16, .18, .215], [0, 1.03, -.8, .32, .36], [0, 1.085, -.42, .46, .485], [0, 1.045, .02, .545, .53], [0, 1.02, .4, .5, .49], [0, 1.05, .7, .385, .405], [0, 1.1, .95, .29, .315], [0, 1.12, 1.16, .24, .26]];
  F.chain('body', spine, [b1, b1, b1, b1, b1, b1, b1, b1, { body: .92, head: .08 }, { body: .5, head: .5 }, H], .06, { sub: 5 });
  /* 다리: 어깨·엉덩이 근육에서 넓은 발까지 */
  for (const l of L) {
    const { n, a, b, c, s: dir } = l, front = dir < 0, s = n[1] === 'R' ? 1 : -1, k = n + 'k', f = n + 'f', x = v => -s * v, N = { [n]: 1 }, K = { [k]: 1 }, T = { [f]: 1 }, foot = at(f, [0, -c, 0])[1];
    const P = front ? [at(n, [x(.1), .24, -.06, .12, .21]), at(n, [x(.03), .06, -.02, .17, .25]), at(n, [x(0), -a * .42, -.01, .168, .2]), at(n, [0, -a, -.03, .13, .152]), at(k, [0, -b * .34, .005, .128, .136]), at(k, [0, -b * .8, .008, .108, .113]), at(k, [0, -b, .01, .122, .126]), at(f, [0, -c * .5, .02, .142, .15]), at(f, [0, -c * .98, .035, .165, .172])]
      : [at(n, [x(.13), .3, .02, .13, .26]), at(n, [x(.05), .1, .02, .195, .325]), at(n, [x(.02), -a * .4, .05, .195, .265]), at(n, [x(.005), -a * .92, .04, .148, .175]), at(k, [0, -b * .3, -.025, .134, .15]), at(k, [0, -b * .75, -.012, .116, .125]), at(k, [0, -b, .0, .126, .132]), at(f, [0, -c * .5, .012, .15, .156]), at(f, [0, -c * .98, .028, .172, .18])];
    F.chain('leg', P, [{ body: .85, [n]: .15 }, { body: .4, [n]: .6 }, N, { [n]: .5, [k]: .5 }, K, K, { [k]: .5, [f]: .5 }, T, T], .1, { cut: [0, -1, 0, -(foot + .004)] });
    const nT = front ? 4 : 4; for (let i = 0; i < nT; i++) { const q = lerp(-.95, .95, i / (nT - 1)), sx = Math.sin(q), cz = Math.cos(q); F.chain('toe', [[sx * .08, -c * .6, .02 + cz * .07, .056, .056], [sx * .135, -c * .76, .03 + cz * .135, .052, .046], [sx * .165, -c * .87, .032 + cz * .175, .04, .032]].map(p => at(f, p)), [T, T, T], .03); }
  }
  /* 머리: 위턱과 아래턱은 입선에서 잘라 맞물린다 */
  const jp = [0, -.09, .05], line = z => -.135 - z * .075, skull = [[0, .03, -.14, .22, .23], [0, .065, .04, .255, .245], [0, .05, .2, .222, .235], [0, .005, .36, .165, .205], [0, -.045, .51, .118, .168], [0, -.095, .64, .078, .125], [0, -.14, .735, .05, .09]], cutN = [0, -1, -.075];
  F.chain('head', skull.map(p => at('head', p)), skull.map((_, i) => i ? H : { body: .15, head: .85 }), .06, { cut: plane('head', [0, line(.3), .3], cutN) });
  F.chain('beak', [[0, -.06, .6, .07, .11], [0, -.1, .71, .05, .095], [0, -.165, .79, .03, .06], [0, -.245, .815, .016, .026], [0, -.29, .812, .006, .012]].map(p => at('head', p)), [H, H, H, H, H], .03);
  F.chain('jaw', [[0, -.15, -.03, .165, .1], [0, -.19, .12, .16, .105], [0, -.21, .32, .118, .085], [0, -.225, .5, .078, .068], [0, -.225, .64, .05, .05], [0, -.21, .735, .02, .026]].map(p => at('jaw', [p[0], p[1] - jp[1], p[2] - jp[2], p[3], p[4]])), [{ head: .6, jaw: .4 }, { head: .15, jaw: .85 }, J, J, J, J], .035, { cut: plane('jaw', [0, line(.3) - .004 - jp[1], .3 - jp[2]], [0, 1, .075]) });
  /* 목덜미 방패: 뒤로 살짝 누운 둥근 판. 테두리가 도톰하다 */
  const fr = { y: .47, z: -.215, w: .625, h: .47 }, fz = y => -.06 - (y - .1) * .36 + (y - .1) * (y - .1) * .1, rim = (q, k = 1) => { const y = fr.y + Math.cos(q) * fr.h * k; return [Math.sin(q) * fr.w * k, y, fz(y) - Math.abs(Math.sin(q)) * .1 * k]; };
  const rows = [.04, .14, .28, .42, .56, .7, .82, .905]; F.chain('frill', rows.map((y, i) => at('head', [0, y, fz(y), Math.max(.05, fr.w * Math.sqrt(Math.max(.0, 1 - Math.pow((y - fr.y) / fr.h, 2)))), [.13, .085, .06, .05, .047, .044, .042, .04][i]])), rows.map(() => H), .06);
  { const P = []; for (let i = 0; i <= 14; i++) { const p = rim(lerp(-2.3, 2.3, i / 14), .97); p[2] += Math.abs(p[0]) * .16; P.push(at('head', [...p, .04, .046])); } F.chain('rim', P, P.map(() => H), .05, { sub: 2 }); }
  for (const s of [-1, 1]) {
    F.chain('horn', [[s * .1, .17, .1, .12, .11], [s * .145, .275, .165, .088, .088], [s * .168, .36, .225, .07, .072]].map(p => at('head', p)), [H, H, H], .07);
    F.chain('head', [[s * .11, .2, .04, .06, .05], [s * .19, .185, .15, .05, .042], [s * .185, .15, .27, .036, .034], [s * .13, .09, .38, .025, .025]].map(p => at('head', p)), [H, H, H, H], .05);
    F.chain('cheek', [[s * .17, -.03, .1, .09, .1], [s * .255, -.12, .05, .055, .06], [s * .305, -.19, .02, .03, .032], [s * .33, -.235, .0, .01, .012]].map(p => at('head', p)), [H, H, H, H], .06);
    F.carve(at('head', [s * .27, .08, .205]).slice(0, 3), .062, .03); F.carve(at('head', [s * .118, -.01, .6]).slice(0, 3), .036, .024);
  }
  F.chain('head', [[0, .13, .44, .06, .08], [0, .19, .5, .055, .06], [0, .225, .53, .045, .046]].map(p => at('head', p)), [H, H, H], .06);
  const S = yield* F.surface(ticks(-.8, .8, x => (Math.abs(x) < .4 ? .0155 : .02) * m), ticks(-.11, 2.16, y => (y < .2 ? .014 : y > 1.55 ? .021 : y > .86 ? .0175 : .024) * m), ticks(-2.42, 2.06, z => (z > 1.05 ? .0135 : z > .75 ? .018 : z < -1 ? .04 : .03) * m));
  yield;
  const hm = B.head, hs2 = hm[0] * hm[0] + hm[1] * hm[1] + hm[2] * hm[2], hl = p => { const x = p[0] - hm[12], y = p[1] - hm[13], z = p[2] - hm[14]; return [(hm[0] * x + hm[1] * y + hm[2] * z) / hs2, (hm[4] * x + hm[5] * y + hm[6] * z) / hs2, (hm[8] * x + hm[9] * y + hm[10] * z) / hs2]; }, hd = [hm[4], hm[5], hm[6]].map(v => v / Math.sqrt(hs2)), hf = [hm[8], hm[9], hm[10]].map(v => v / Math.sqrt(hs2));
  /* 주름: 관절과 목, 옆구리의 접힌 살. 그림자와 결에만 쓴다 */
  const knee = L.map(l => [at(l.n + 'k', [0, 0, 0]), at(l.n + 'f', [0, 0, 0])]).flat();
  const fold = (p, q) => {
    let v = 0; const nz = fbm(p[2] * 5 + 9, p[1] * 5 + Math.abs(p[0]) * 4); if (q.name === 'leg' || q.name === 'body') for (const k of knee) { const d = Math.hypot(p[0] - k[0], p[2] - k[2]); if (d < .26) { const e = Math.exp(-Math.pow((p[1] - k[1]) / .1, 2)); v += e * (Math.sin((p[1] + (nz - .5) * .05) * 125) * .5 - .1); } }
    if (q.name === 'body') { const e = Math.exp(-Math.pow((p[2] - .84) / .13, 2)); v += e * (Math.sin((p[2] - p[1] * .35 + (nz - .5) * .09) * 82) * .5 - .1); const t = smooth(-.9, -1.3, p[2]); v += t * Math.sin((p[2] + (nz - .5) * .04) * 70) * .22; const g = Math.exp(-Math.pow((p[2] - .16) / .13, 2)) * smooth(1.25, .9, p[1]); v += g * Math.sin((p[2] + p[1] * .25 + (nz - .5) * .1) * 58) * .3; } return v;
  };
  const col = (p, n, q) => {
    const nz = fbm(p[2] * 5 + 30, p[1] * 5 + Math.abs(p[0]) * 4), n2 = fbm(p[2] * 15 + 7, p[1] * 15 + p[0] * 13), a = (p[1] - q.cy) / q.ry; let c;
    if (q.name === 'body') { c = mix(c2, c1, smooth(-.75, -.1, a + (nz - .5) * .6)); c = mix(c, dk, .55 * smooth(.35, .95, a + (nz - .5) * .4)); const st = Math.sin(p[2] * 9.5 + (nz - .5) * 5 + Math.sin(p[2] * 3.1)) * smooth(-.25, .5, a); c = mix(c, dk, .5 * smooth(.35, .8, st)); c = mix(c, mix(c3, c1, .45), .4 * smooth(.5, .9, -st) * smooth(.0, .6, a)); }
    else if (q.name === 'leg' || q.name === 'toe') { const o = n[0] * Math.sign(p[0]); c = mix(c2, c1, smooth(-.75, .15, o + (nz - .5) * .5)); c = mix(c, dk, .4 * smooth(.55, .95, Math.sin(p[1] * 15 + p[2] * 5 + (nz - .5) * 5)) * smooth(.3, .6, p[1])); c = mix(c, mix(dk, c2, .35), .75 * smooth(.3, .04, p[1])); }
    else {
      const h = hl(p), x = Math.abs(h[0]), y = h[1], z = h[2], back = n[0] * hf[0] + n[1] * hf[1] + n[2] * hf[2] < -.2; c = mix(c2, c1, smooth(-.16, .02, y + (nz - .5) * .12));
      const u = Math.hypot(h[0] / fr.w, (y - fr.y) / fr.h), up = smooth(.2, .34, y) * smooth(.05, -.03, z - x * .02);
      if (q.name === 'frill' || q.name === 'rim') { if (back) { c = mix(mix(c1, c2, .25), dk, .1 + .3 * nz); c = mix(c, c3, .45 * smooth(.72, .92, u)); } else {
        /* 방패 무늬: 테두리는 붉은 흙빛, 가운데 양쪽에 눈꼴무늬 */
        const e = Math.hypot((x - .3) / .17, (y - .53) / .2) + (nz - .5) * .3, ray = Math.sin(Math.atan2(h[0], y - .05) * 17 + (nz - .5) * 3); c = mix(c, mix(c1, sand, .25), .5 * up); c = mix(c, c3, .85 * up * smooth(.62, .84, u + (nz - .5) * .16)); c = mix(c, dk, .75 * up * smooth(1.28, 1.08, e)); c = mix(c, c3, .95 * up * smooth(1.02, .86, e)); c = mix(c, sand, .9 * up * smooth(.66, .5, e)); c = mix(c, dk, .85 * up * smooth(.34, .22, e)); c = mix(c, dk, .22 * up * smooth(.45, .95, ray)); } }
      else { c = mix(c, c3, .5 * smooth(.1, .2, y + (nz - .5) * .08) * smooth(.62, .35, z) * smooth(.3, .1, y - .1)); c = mix(c, dk, .5 * smooth(.09, .17, y) * smooth(.5, .2, z) * smooth(.09, .0, x)); if (q.name === 'horn') c = mix(c, mix(bone, c1, .45), smooth(.45, 1, q.t)); }
      /* 부리 */
      const bk = q.name === 'beak' ? 1 : smooth(.57, .66, z + (nz - .5) * .03); c = mix(c, mix('#4a4034', horny, smooth(.62, .8, z) * .7 + n2 * .3), bk);
      c = mix(c, '#17110e', .85 * smooth(.078, .05, Math.hypot(x - .232, y - .083, z - .205))); if (Math.hypot(x - .1, y + .01, z - .6) < .036) c = mix(c, '#120d0b', .85);
      const dn = -(n[0] * hd[0] + n[1] * hd[1] + n[2] * hd[2]); if (q.name === 'head' && z > .12 && dn > .6 && y < -.1) c = mix(c, '#5e2626', smooth(.6, .9, dn)); if (q.name === 'jaw' && z > .06 && dn < -.55) c = mix(c, '#6e2d2c', smooth(.55, .85, -dn));
    }
    const k = (.74 + .36 * nz + .22 * n2) * (1 + .42 * Math.min(0, fold(p, q) + .1)); return [c[0] * k, c[1] * k, c[2] * k];
  };
  S.C = []; const e = .004; for (let i = 0; i < S.P.length; i++) {
    const p = S.P[i], n = S.N[i], q = S.info[i]; S.C.push(col(p, n, q));
    if (!lq && (q.name === 'body' || q.name === 'leg')) { const f0 = fold(p, q); if (Math.abs(f0) > .01) { const g = [0, 1, 2].map(k => { const o = [p[0], p[1], p[2]]; o[k] += e; return (fold(o, q) - f0) / e; }), d = g[0] * n[0] + g[1] * n[1] + g[2] * n[2]; S.N[i] = vnorm(n.map((v, k) => v - (g[k] - n[k] * d) * .009)); } }
    if (!(i & 63) && performance.now() > Skin.due) yield;
  }
  /* 한 뼈에만 붙는 단단한 것들 */
  const X = {}, on = (b, fn, k = 0) => { const g = X[b] || (X[b] = new Geo()); g.m = B[b]; g.k = k; fn(g); };
  on('head', g => {
    /* 뿔: 밑동은 거칠고 어두운 결, 끝은 매끈한 뼈빛 */
    const hc = (t, a, p) => { const r = noise(p[0] * 46 + p[1] * 12, p[2] * 9 + p[1] * 5); return mix(mix(mix('#6a5742', bone, smooth(.04, .4, t)), '#4a3a2a', .5 * r * smooth(.75, .1, t)), '#2c241e', smooth(.74, 1, t) * .85); };
    for (const s of [-1, 1]) g.loft([[s * .152, .3, .175, .096, .096], [s * .186, .42, .265, .084, .084], [s * .218, .535, .39, .068, .068], [s * .238, .628, .54, .05, .05], [s * .242, .692, .69, .029, .029], [s * .235, .728, .82, .005, .005]], 16, hc, 5);
    g.loft([[0, .18, .5, .062, .072], [0, .255, .54, .05, .056], [0, .32, .59, .03, .033], [0, .37, .64, .004, .004]], 12, hc, 4);
    for (const s of [-1, 1]) {
      const E = [s * .213, .083, .205], G = vnorm([s * .95, .05, .3]), pt = r => [E[0] + G[0] * r, E[1] + G[1] * r, E[2] + G[2] * r]; g.ball(E, .043, n => { const d = n[0] * G[0] + n[1] * G[1] + n[2] * G[2]; return d > .62 ? mix('#b8742a', '#5e2e12', smooth(.95, .62, d)) : '#17110e'; }, 20, -.08);
      const P = pt(.0385), U = vnorm(vcross([0, 1, 0], G)), ring = [...Array(12)].map((_, i) => { const t = i / 12 * TAU; return [P[0] + U[0] * Math.cos(t) * .015 + G[0] * .0035, P[1] + Math.sin(t) * .013, P[2] + U[2] * Math.cos(t) * .015 + G[2] * .0035]; }), c = pt(.0445); for (let i = 0; i < 12; i++) for (const v of [c, ring[i], ring[(i + 1) % 12]]) g.v(v, G, C('#070504'), LAY.smooth); g.ball([c[0] + U[0] * .009, c[1] + .012, c[2] + U[2] * .009], .0045, '#ffffff', 6, -1);
      /* 눈꺼풀 */ g.k = LAY.scale; for (const [dy, r] of [[.036, .017], [-.036, .013]]) g.loft([-1, -.5, 0, .5, 1].map(u => [E[0] + U[0] * u * .052 + G[0] * (.03 - Math.abs(u) * .012), E[1] + dy * (1 - u * u * .75), E[2] + U[2] * u * .052 + G[2] * (.03 - Math.abs(u) * .012), r * (1 - Math.abs(u) * .5), r * (1 - Math.abs(u) * .5)]), 7, mix(c1, dk, .45), 2, [0, 1, 0]); g.k = LAY.smooth;
    }
    /* 부리: 비늘 없이 매끈하고 결이 있는 뿔질 */
    const bc = (t, a, p) => mix(mix('#5b4d3c', horny, smooth(.05, .75, t)), '#7a684e', .35 * noise(p[1] * 60, p[2] * 14 + p[0] * 40)); g.k = LAY.smooth; const lo2 = z => line(z) + .004;
    g.loft([[0, .02, .575, .098, .075], [0, -.03, .655, .083, .108], [0, -.085, .735, .062, .1], [0, -.15, .795, .04, .066], [0, -.228, .826, .024, .034], [0, -.296, .82, .005, .012]], 18, bc, 5);
    /* 방패 테두리의 뼈 돌기 */
    for (let i = 0; i < 19; i++) { const q = lerp(-2.2, 2.2, i / 18), p = rim(q, 1.0), d = vnorm([Math.sin(q) * fr.h, Math.cos(q) * fr.w, -.25]), w = i % 2 ? .05 : .062; p[2] += Math.abs(p[0]) * .16; const T = vnorm([Math.cos(q), -Math.sin(q), 0]); g.k = LAY.smooth; g.loft([[0, .062, .046], [.035, .056, .036], [.07, .034, .02], [.088, .004, .004]].map(([l, a, b]) => [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l, a * w / .055, b]), 9, t => mix(mix(c3, bone, .55), bone, t), 2, T); }
  }, LAY.smooth);
  yield;
  on('jaw', g => { const q = (p) => [p[0], p[1] - jp[1], p[2] - jp[2], p[3], p[4]]; g.loft([[0, -.243, .565, .06, .04], [0, -.24, .6, .083, .064], [0, -.236, .67, .066, .057], [0, -.222, .745, .038, .036], [0, -.204, .785, .006, .008]].map(q), 14, (t, a, p) => mix(mix('#5b4d3c', horny, smooth(0, .7, t)), '#7a684e', .3 * noise(p[1] * 60, p[2] * 14)), 4); g.loft([[0, line(.15) - .012 - jp[1], .15 - jp[2], .07, .016], [0, line(.36) - .006 - jp[1], .36 - jp[2], .055, .016], [0, line(.54) - .008 - jp[1], .54 - jp[2], .012, .006]], 9, '#8e3f40', 3); }, LAY.smooth);
  for (const l of L) { const c = l.c, front = l.s < 0; on(l.n + 'f', g => { for (let i = 0; i < 4; i++) { const q = lerp(-.95, .95, i / 3), sx = Math.sin(q), cz = Math.cos(q), o = [sx * .168, -c * .8, .034 + cz * .178]; g.loft([[o[0], o[1] + .012, o[2] - cz * .02, .04, .027], [o[0] + sx * .018, o[1] - .004, o[2] + cz * .02, .045, .03], [o[0] + sx * .036, o[1] - .02, o[2] + cz * .042, .036, .015], [o[0] + sx * .038, o[1] - .022, o[2] + cz * .046, .004, .003]], 9, t => mix('#6a5c4a', horny, t * .8), 3, [cz, 0, -sx]); } }, LAY.smooth); }
  yield;
  /* 등과 옆구리의 굵은 비늘 혹 */
  if (!lq) on('body', g => { const M = B.body, inv = Skin.inv(M), put = []; g.m = null; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (let t = 0; t < 5000 && put.length < 130; t++) { const i = rnd() * S.P.length | 0, p = S.P[i], n = S.N[i], q = S.info[i]; if (q.name !== 'body' || S.W[i][0] < .97 || n[1] < -.05 || p[2] < -1.35) continue; const r = .012 + rnd() * .02 * smooth(-1.4, -.3, p[2]); if (put.some(o => Math.hypot(o[0] - p[0], o[1] - p[1], o[2] - p[2]) < .055 + r + o[3])) continue; put.push([...p, r]); const U = vnorm(vcross(n, [.3, .2, 1])), V = vcross(n, U), cc = mix(S.C[i], sand, .16), cd = mix(S.C[i], dk, .3), w = (a, k, h) => [0, 1, 2].map(j => p[j] + (U[j] * Math.cos(a) + V[j] * Math.sin(a)) * r * k + n[j] * h * r), nn = (a, k) => vnorm([0, 1, 2].map(j => n[j] + (U[j] * Math.cos(a) + V[j] * Math.sin(a)) * k)); for (let j = 0; j < 7; j++) { const a = j / 7 * TAU, b = (j + 1) / 7 * TAU; for (const [q, k, h, u, c] of [[a, 1, -.1, 1.3, cd], [b, 1, -.1, 1.3, cd], [b, .5, .42, .5, cc], [a, 1, -.1, 1.3, cd], [b, .5, .42, .5, cc], [a, .5, .42, .5, cc], [a, .5, .42, .5, cc], [b, .5, .42, .5, cc], [0, 0, .55, 0, cc]]) g.v(w(q, k, h), nn(q, u), C(c), LAY.scale); } } }, LAY.scale);
  yield;
  return { S, X, seat: topAt(Geo.curve(spine, 5), .12) };
};
