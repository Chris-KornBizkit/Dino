'use strict';
/* 만화풍 공룡. 주소에 ?toon=0 을 붙이면 예전 사실풍으로 비교할 수 있다.
   종마다 따로 만들지 않고 SP 의 값(몸집, 머리 모양, 장식, 무늬)으로 한 벌의 제작기가 모든 땅 위 공룡을 빚는다.
   몸 껍질의 점에는 색 대신 무늬까지의 거리(배, 줄무늬, 입안)를 담고, 경계는 화면에서 점마다 계산해 또렷하게 그린다. */
const Toon = {
  /** 천연색보다 살짝 가라앉힌 색. 너무 밝은 색은 빛에 날아가지 않게 누른다 */
  tone(h, k = .78, d = .96) { const c = C(h), l = c[0] * .3 + c[1] * .59 + c[2] * .11; return c.map(v => Math.min(.74, (l + (v - l) * k) * d + .012)); },
  /** 공 겉면의 한쪽만 덮는 둥근 조각: 눈동자와 눈꺼풀에 쓴다 */
  cap(g, c, ax, r, ang, col, k = LAY.smooth, rings = 4) {
    const A = vnorm(ax), U = vnorm(vcross([0, 1, .02], A)), V = vcross(A, U), n = Geo.q < 1 ? 10 : 22, pt = (i, j) => { const t = ang * i / rings, f = j / n * TAU, d = [0, 1, 2].map(q => A[q] * Math.cos(t) + (U[q] * Math.cos(f) + V[q] * Math.sin(f)) * Math.sin(t)); return [d.map((v, q) => c[q] + v * r), vnorm(d)]; }; col = C(col);
    for (let i = 0; i < rings; i++) for (let j = 0; j < n; j++) { const a = pt(i, j), b = pt(i + 1, j), d = pt(i + 1, j + 1), e = pt(i, j + 1); for (const q of i ? [a, b, d, a, d, e] : [a, b, d]) g.v(q[0], q[1], col, k); }
  },
  /** 큰 눈 하나. s: 왼쪽 -1 오른쪽 1, fierce: 0 동그란 눈 ~ 1 사나운 눈 */
  eye(g, E, r, s, iris, lid, fierce = 0, G = [.74, .1, .68], I = [.66, .06, .76], m = 1) {
    const cap = this.cap, ir = C(iris), v = q => [s * q[0], q[1], q[2]], i = v(I);
    cap(g, E, v(G), r, 1.9, '#f6f0e4', -.3, 7); cap(g, E, i, r * 1.012, .74 * m, mix(ir, '#1c0a06', .7), -.25); cap(g, E, i, r * 1.02, .65 * m, ir, -.35); cap(g, E, [i[0], i[1] - .22, i[2]], r * 1.026, .36 * m, mix(ir, '#ffe9a8', .45), -.4); cap(g, E, i, r * 1.036, .41 * m, '#150b0c', -.2);
    cap(g, E, [i[0] - .2, i[1] + .3, i[2]], r * 1.05, .15 * m * m, '#ffffff', -.9, 3); cap(g, E, [i[0] + .17, i[1] - .26, i[2]], r * 1.05, .075, '#ffffff', -.9, 2);
    if (lid) /* 윗눈꺼풀: 안쪽이 낮을수록 사나운 눈매가 된다 */ cap(g, E, [-s * lerp(.2, .5, fierce), .95, lerp(.1, .34, fierce)], r * 1.085, lerp(.78, .95, fierce), lid, LAY.smooth, 6);
  },
  /** 등과 방패에 붙는 납작하고 끝이 둥근 판. d: 자라는 쪽, T: 넓은 쪽 */
  plate(g, p, d, T, w, l, th, col, tip) { g.loft([[-.1, 1, 1], [.28, .98, 1], [.6, .76, .82], [.84, .46, .6], [.97, .2, .32], [1, .02, .03]].map(([t, a, b]) => [p[0] + d[0] * l * t, p[1] + d[1] * l * t, p[2] + d[2] * l * t, w * a, th * b]), 12, t => mix(col, tip, t * .75), 3, T); },
  cone(g, p, d, l, r, col, bend = 0) { g.loft([0, .3, .62, .88, 1].map((t, i) => [p[0] + d[0] * l * t, p[1] + d[1] * l * t + bend * t * t * l, p[2] + d[2] * l * t, r * [1, .84, .54, .24, .02][i], r * [1, .84, .54, .24, .02][i]]), 14, col, 3, Math.abs(d[0]) > .8 ? [0, 0, 1] : [1, 0, 0]); }
};
/** 머리 모양. K 크기, s 윗머리, j 아래턱, l 입선 [앞 높이, 휘는 정도, 앞 끝], e 눈 [옆, 위, 앞, 크기], n 콧구멍 [옆, 위, 앞] */
Toon.head = sp => {
  const T = sp.head, hl = lerp(1, sp.hl || 1, .55), Z = z => z > .1 ? .1 + (z - .1) * hl : z, map = a => a.map(p => [p[0], p[1], Z(p[2]), p[3], p[4]]);
  if (sp.grin) return { K: 1.16, s: map([[0, .08, -.12, .21, .22], [0, .15, .04, .275, .275], [0, .135, .2, .262, .235], [0, .115, .36, .245, .21], [0, .125, .5, .24, .205], [0, .115, .61, .19, .165], [0, .1, .67, .11, .1]]), j: map([[0, -.07, -.03, .19, .14], [0, -.125, .1, .235, .15], [0, -.15, .28, .23, .135], [0, -.15, .44, .215, .125], [0, -.13, .56, .165, .095]]), l: [-.045, .72 / hl / hl, Z(.56)], e: [.17, .262, .17, .162], n: [.085, .235, Z(.6)], teeth: 1, fierce: .16 };
  if (T === 'maw') { const hh = lerp(1, sp.hh || 1, .6); return { K: sp.big ? 1.1 : sp.s < .72 ? 1.32 : 1.2, s: map([[0, .08, -.12, .21, .22], [0, .14, .04, .27, .265], [0, .125, .2, .25, .22 * hh], [0, .09, .38, .225, .185 * hh], [0, .08, .54, .215, .175 * hh], [0, .065, .65, .15, .125 * hh]]), j: map([[0, -.07, -.03, .19, .14], [0, -.115, .1, .225, .14], [0, -.13, .28, .215, .12], [0, -.13, .44, .2, .108], [0, -.115, .57, .15, .08]]), l: [-.05, .4 / hl / hl, Z(.6)], e: [.165, .235, .12, sp.big ? .12 : .135], n: [.075, .17, Z(.6)], teeth: 1, fierce: sp.big ? .85 : sp.claw ? .5 : .1 }; }
  if (T === 'dome') return { K: 1.22, s: [[0, .06, -.12, .2, .21], [0, .1, .05, .25, .24], [0, .075, .2, .235, .2], [0, .035, .33, .19, .16], [0, .01, .43, .12, .11]], j: [[0, -.08, -.03, .18, .12], [0, -.115, .1, .205, .115], [0, -.125, .24, .175, .1], [0, -.12, .36, .12, .075]], l: [-.095, .6, .4], e: [.165, .12, .17, .125], n: [.07, .1, .42], fierce: .3 };
  if (T === 'duck') return { K: 1.18, s: [[0, .06, -.12, .2, .21], [0, .11, .04, .25, .24], [0, .09, .2, .225, .19], [0, .035, .37, .18, .13], [0, .0, .52, .215, .1], [0, -.015, .62, .16, .07]], j: [[0, -.07, -.03, .18, .13], [0, -.11, .1, .205, .125], [0, -.125, .26, .17, .095], [0, -.115, .44, .175, .07], [0, -.11, .56, .15, .05]], l: [-.075, .34, .58], e: [.165, .165, .13, .13], n: [.08, .1, .5], fierce: 0, bill: .44 };
  if (T === 'round') return { K: 1.62, s: [[0, .05, -.1, .16, .17], [0, .09, .04, .215, .205], [0, .075, .18, .21, .175], [0, .04, .3, .195, .145], [0, .025, .39, .13, .1]], j: [[0, -.06, -.03, .15, .11], [0, -.085, .09, .18, .11], [0, -.09, .22, .175, .095], [0, -.085, .33, .125, .07]], l: [-.055, .62, .37], e: [.15, .115, .13, .115], n: [.07, .13, .33], fierce: 0 };
  if (sp.b === 'flyer') return { K: 1.24, s: [[0, .04, -.1, .15, .16], [0, .08, .02, .195, .19], [0, .06, .16, .18, .155], [0, .02, .34, .115, .095], [0, -.01, .56, .08, .064], [0, -.03, .76, .052, .044], [0, -.045, .86, .022, .02]], j: [[0, -.05, -.03, .13, .1], [0, -.075, .08, .15, .09], [0, -.075, .28, .1, .06], [0, -.068, .5, .072, .046], [0, -.06, .7, .046, .032], [0, -.055, .79, .018, .016]], l: [-.045, .1, .8], e: [.125, .125, .1, .11], n: [.055, .08, .4], fierce: .1, bill: .25 };
  return { K: sp.small ? 1.5 : sp.armor ? 1.1 : sp.s < .82 ? 1.36 : 1.27, s: [[0, .06, -.12, .25, .25], [0, .1, .05, .32, .3], [0, .09, .2, .315, .285], [0, .035, .345, .275, .245], [0, -.01, .46, .22, .2], [0, -.035, .54, .14, .14]], j: [[0, -.1, -.03, .21, .14], [0, -.14, .1, .255, .15], [0, -.165, .25, .24, .14], [0, -.17, .39, .19, .115], [0, -.165, .49, .115, .085]], l: [-.15, .75, .52], e: [sp.small ? .222 : .2, .165, .215, .152], n: [.1, .075, .5], beak: 1, fierce: sp.horns ? .12 : 0 };
};

Toon.make = id => function* (B, L, bones) {
  const sp = SP[id], quad = sp.b === 'quad', lq = Geo.q < 1, m = lq ? 3.8 : 2.5, F = new Flesh(bones), H = { head: 1 }, J = { jaw: 1 }, b1 = { body: 1 }, SM = LAY.smooth, hd0 = Toon.head(sp), { K } = hd0, fly = sp.b === 'flyer', bk = Math.pow(sp.bulk || 1, .8);
  const c1 = Toon.tone(sp.c[0]), c2 = mix(Toon.tone(sp.c[1]), '#efdfbe', .3).map(v => Math.min(.72, v)), c3 = Toon.tone(sp.c[2]), plain = sp.pat === 'none', dk = plain ? mix(c1, '#1a1028', .5) : sp.glow ? c3.map(v => v * 1.5) : mix(c3, c1, .12), bone = C('#eedcb4'), boneD = C('#cf9f62'), acc = sp.acc ? Toon.tone(sp.acc, 1, 1) : id === 8 ? C('#d98a48') : plain || sp.pat === 'spot' ? c3 : mix(c3, '#f0b060', .25), accT = mix(acc, sp.grin ? '#ffc46a' : '#f4dca4', .5);
  const at = (b, p) => { const q = B[b]; return [q[0] * p[0] + q[4] * p[1] + q[8] * p[2] + q[12], q[1] * p[0] + q[5] * p[1] + q[9] * p[2] + q[13], q[2] * p[0] + q[6] * p[1] + q[10] * p[2] + q[14], ...p.slice(3)]; };
  const iH = Skin.inv(B.head), jt = B.jaw.slice(12, 15), jp = [0, 1, 2].map(k => iH[k] * jt[0] + iH[4 + k] * jt[1] + iH[8 + k] * jt[2] + iH[12 + k]);
  const hs = Math.hypot(B.head[0], B.head[1], B.head[2]) / .9, hp = p => p.map(v => v * K), jq = p => [p[0] * K, p[1] * K - jp[1], p[2] * K - jp[2], ...p.slice(3).map(v => v * K)], /* 머리 뼈의 배율은 두께에도 곱한다 */ sr = p => p.map((v, i) => i > 2 ? v * hs : v), hd = p => sr(at('head', hp(p))), jw = p => sr(at('jaw', jq(p)));
  const back = (b, o) => { const i = Skin.inv(B[b]); return (x, y, z) => [(i[0] * x + i[4] * y + i[8] * z + i[12] + o[0]) / K, (i[1] * x + i[5] * y + i[9] * z + i[13] + o[1]) / K, (i[2] * x + i[6] * y + i[10] * z + i[14] + o[2]) / K]; }, toH = back('head', [0, 0, 0]), toJ = back('jaw', jp), Bh = vnorm(B.head.slice(4, 7)), Bj = vnorm(B.jaw.slice(4, 7)), ks = K * Math.hypot(B.head[0], B.head[1], B.head[2]) / 1.22, nk = [B.head[12], B.head[13], B.head[14]];

  /* 몸통: 짧고 통통하게, 꼬리 끝은 살짝 들린다 */
  let spine, sw; if (quad) {
    const y = sp.low ? .74 : .98, w = (sp.low ? 1.16 : 1) * bk * (sp.neckUp ? .92 : 1) / 1.095, h = (sp.low ? .8 : 1) * bk / 1.095, ar = sp.arch ? .13 : 0, u = sp.neckUp;
    spine = [[0, y - .05, -1.78, .035, .035], [0, y - .11, -1.56, .1, .105], [0, y - .1, -1.27, .19 * w, .2 * h], [0, y - .01 + ar * .4, -.92, .345 * w, .36 * h], [0, y + .06 + ar, -.5, .52 * w, .52 * h], [0, y + .04 + ar, -.04, .605 * w, .58 * h], [0, y + .02 + ar * .5, .36, .57 * w, .555 * h]]; sw = [b1, b1, b1, b1, b1, b1, b1];
    if (u) { spine.push([0, y + .16, .72, .4 * w, .42 * h], [0, lerp(y, nk[1], .5), .98, .27, .28], [0, lerp(y, nk[1], .78), 1.12, .215, .22], [0, nk[1] + .03, nk[2] + .01, .2, .2]); sw.push(b1, b1, { body: .85, head: .15 }, { body: .25, head: .75 }); }
    else { const n = sp.small ? .82 : sp.armor ? .8 : 1; spine.push([0, y + .08, .68, .45 * w, .465 * h], [0, y + .15, .92, .36 * w * n, .38 * h * n], [0, y + .17, 1.1, .3 * n, .32 * n]); sw.push({ body: .92, head: .08 }, { body: .5, head: .5 }, H); }
  } else if (fly) {
    const y = .95; spine = [[0, y + .17, -.94, .03, .03], [0, y + .1, -.74, .085, .08], [0, y + .02, -.46, .19, .19], [0, y, -.1, .27, .28], [0, y + .07, .24, .26, .27], [0, lerp(y, nk[1], .45), .5, .195, .2], [0, lerp(y, nk[1], .8), .7, .165, .165], [0, nk[1], .81, .155, .155]]; sw = [b1, b1, b1, b1, b1, b1, { body: .75, head: .25 }, { body: .2, head: .8 }];
  } else {
    const y = 1.12 * (sp.leg || 1), w = bk;
    spine = [[0, y + .2, -1.74, .03, .03], [0, y + .1, -1.46, .085, .09], [0, y + .02, -1.12, .165 * w, .175 * w], [0, y - .03, -.74, .265 * w, .285 * w], [0, y - .05, -.3, .355 * w, .385 * w], [0, y, .08, .37 * w, .405 * w], [0, lerp(y, nk[1], .34), .4, .31 * w, .335 * w], [0, lerp(y, nk[1], .68), .62, .245 * w, .26 * w], [0, nk[1], nk[2] - .01, .215 * w, .22 * w]]; sw = [b1, b1, b1, b1, b1, b1, b1, { body: .75, head: .25 }, { body: .2, head: .8 }];
  }
  F.chain('body', spine, sw, .1, { sub: 5 });
  /* 다리: 네발은 짧은 기둥, 두발은 굵은 허벅지와 큰 발 */
  for (const l of L) {
    const { n, a, b, c } = l, front = l.s < 0, s = n[1] === 'R' ? 1 : -1, k = n + 'k', f = n + 'f', t = n + 't', N = { [n]: 1 }, Q = { [k]: 1 }, T = { [f]: 1 };
    if (quad) { const w = (front ? .95 : 1.05) * bk / 1.095 * (sp.neckUp ? .9 : 1), foot = at(f, [0, -c, 0])[1], e = sp.low ? .8 : 1; F.chain('leg', [at(n, [0, .16 * e, 0, .2 * w, .27 * w]), at(n, [0, -a * .35, 0, .215 * w, .25 * w]), at(n, [0, -a, 0, .195 * w, .21 * w]), at(k, [0, -b * .5, 0, .19 * w, .197 * w]), at(k, [0, -b, 0, .2 * w, .207 * w]), at(f, [0, -c * .6, .025, .222 * w, .232 * w]), at(f, [0, -c * .98, .04, .235 * w, .25 * w])], [{ body: .5, [n]: .5 }, N, { [n]: .5, [k]: .5 }, Q, { [k]: .5, [f]: .5 }, T, T], .14, { cut: [0, -1, 0, -(foot + .004)] }); }
    else {
      const w = bk, cs = Math.cos(l.rest) * c, sn = Math.sin(l.rest) * c, TT = { [t]: 1 }, foot = at(t, [0, 0, 0])[1]; F.chain('leg', [at(n, [-s * .1, .12, -.03, .13 * w, .2 * w]), at(n, [-s * .02, -a * .35, .03, .165 * w, .215 * w]), at(n, [0, -a * .85, .02, .125 * w, .15 * w]), at(k, [0, -b * .3, -.02, .1 * w, .112 * w]), at(k, [0, -b * .95, 0, .083 * w, .09 * w]), at(f, [0, -cs * .5, sn * .5, .085 * w, .09 * w]), at(f, [0, -cs * .86, sn * .86, .1 * w, .1 * w])], [{ body: .7, [n]: .3 }, N, { [n]: .7, [k]: .3 }, Q, { [k]: .5, [f]: .5 }, T, { [f]: .6, [t]: .4 }], .1);
      for (const i of [-1, 0, 1]) F.chain('toe', [[i * .03, .075, -.05, .075, .07], [i * .062, .062, .06, .072, .06], [i * .092, .05, .16 - Math.abs(i) * .02, .056, .048]].map(p => at(t, p.map((v, q) => q === 1 ? v : v * w))), [{ [f]: .4, [t]: .6 }, TT, TT], .05, { cut: [0, -1, 0, -(foot + .003)] });
    }
  }
  if (fly) for (const s of [-1, 1]) { const n = s > 0 ? 'wR' : 'wL', t = s > 0 ? 'tR' : 'tL', A = { [n]: 1 }, T = { [t]: 1 }; F.chain('arm', [[-.02, -.02, .02, .12, .1], [.25, .02, .1, .085, .08], [.6, .025, .15, .065, .06], [.93, .0, .13, .06, .055]].map(p => at(n, [s * p[0], ...p.slice(1)])), [{ body: .6, [n]: .4 }, A, A, { [n]: .5, [t]: .5 }], .08); F.chain('arm', [[0, 0, .01, .06, .055], [.5, .015, -.06, .046, .042], [1, .01, -.26, .034, .032], [1.3, 0, -.46, .018, .018]].map(p => at(t, [s * p[0], ...p.slice(1)])), [{ [n]: .5, [t]: .5 }, T, T, T], .05); }
  if (!quad && !fly) for (const s of [-1, 1]) { const n = s > 0 ? 'aR' : 'aL', A = { [n]: 1 }, w = sp.big ? .95 : sp.claw || sp.feather ? 1.2 : 1; F.chain('arm', [[-.1, .02, -.05, .08, .095], [.0, -.05, -.02, .07, .078], [.03, -.13, .03, .058, .062], [.03, -.17, .11, .052, .052], [.02, -.18, .17, .046, .04]].map(p => at(n, [s * p[0], ...p.slice(1).map(v => v * w)])), [{ body: .8, [n]: .2 }, { body: .3, [n]: .7 }, A, A, A], .06); }

  /* 머리: 입선은 뒤로 갈수록 올라가 웃는 입이 된다 */
  const zc = .1, [ly, lk, lf] = hd0.l, line = z => ly + lk * Math.pow(Math.max(0, lf - z), 2), up = (x, y, z) => { const h = toH(x, y, z); return clamp((lerp(-.6, line(h[2]), smooth(zc - .04, zc + .03, h[2])) - h[1]) * K, -.1, .1); /* 값이 가파르면 표면을 건너뛰어 틈이 생긴다 */ }, low = (x, y, z) => { const h = toJ(x, y, z); return clamp((h[1] - lerp(.6, line(h[2]) - .012, smooth(zc - .04, zc + .03, h[2]))) * K, -.1, .1); };
  F.chain('head', hd0.s.map(hd), hd0.s.map((_, i) => i ? H : { body: .15, head: .85 }), .07 * ks, { cut: up });
  F.chain('jaw', hd0.j.map(jw), hd0.j.map((_, i) => i ? i === 1 ? { head: .1, jaw: .9 } : J : { head: .6, jaw: .4 }), .035, { cut: low });
  const [ex, ey, ez, er] = hd0.e, HN = sp.horns || 0;
  for (const s of [-1, 1]) { F.chain('head', [[s * ex * .5, ey + er * .9, ez - er * .9, er * .65, er * .58], [s * ex * .92, ey + er * 1.04, ez - er * .3, er * .5, er * .34], [s * (ex + er * .34), ey + er * .9, ez + er * .1, er * .27, er * .2]].map(hd), [H, H, H], .07 * ks); if (HN === 3) F.chain('head', [[s * .16, .24, .02, .11, .1], [s * .165, .33, .07, .1, .1]].map(hd), [H, H], .08); if (hd0.teeth) F.chain('head', [[s * .06, hd0.n[1] - .05, hd0.n[2] - .1, .07, .05], [s * .072, hd0.n[1] - .012, hd0.n[2] - .02, .05, .036]].map(hd), [H, H], .06); }
  if (HN === 3 || HN === 1) F.chain('head', [[0, .13, .4, .1, .09], [0, .18, .45, .075, .07]].map(hd), [H, H], .07);
  if (sp.head === 'dome') F.chain('dome', [[0, .22, -.06, .19, .17], [0, .3, .02, .185, .17], [0, .27, .1, .15, .12]].map(hd), [H, H, H], .035);
  /* 목덜미 방패 */
  const fs = sp.frill ? lerp(.58, 1, clamp((sp.frill - .5) / .5, 0, 1)) : 0, fr = { y: lerp(.26, .4, fs), w: .6 * fs, h: .5 * fs }, fz = y => -.09 - (y - .1) * .34, rim = (q, k = 1) => { const y = fr.y + Math.cos(q) * fr.h * k; return [Math.sin(q) * fr.w * k, y, fz(y) + Math.abs(Math.sin(q)) * .05 * k]; };
  if (fs) {
    F.chain('frill', [-.84, -.56, -.24, .08, .4, .68, .9].map((t, i) => { const y = fr.y + fr.h * t; return hd([0, y, fz(y), fr.w * Math.sqrt(Math.max(.02, 1 - t * t)) * .97, [.12, .085, .065, .06, .058, .056, .05][i]]); }), Array(7).fill(H), .09);
    const P = []; for (let i = 0; i <= 16; i++) P.push(hd([...rim(lerp(-2.45, 2.45, i / 16), .97), .066, .066])); F.chain('frill', P, P.map(() => H), .16, { sub: 2 });
  }
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const g of F.g) for (const s of g.segs) for (const p of [s.a, s.b]) { const r = Math.max(p[3], p[4]) + .06 + .05 * m; /* 바깥 두 칸은 비워 두어야 껍질이 닫힌다 */ for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k] - r); hi[k] = Math.max(hi[k], p[k] + r); } }
  const hy = nk[1], hz = nk[2]; const S = yield* F.surface(ticks(lo[0], hi[0], () => .0165 * m), ticks(lo[1], hi[1], y => (y < .2 ? .015 : y > hy - .3 && y < hy + .16 ? .0135 : .018) * m), ticks(lo[2], hi[2], z => (z > hz + .1 ? .0135 : .021) * m));
  yield;

  /* 무늬: 0.5 를 넘는 쪽이 그 색이다. 부위가 바뀌는 곳에서도 이어지도록 등뼈에서의 위치(길이 s, 위아래 a)만 보고 정한다 */
  const fld = d => clamp(.5 + d * 7, 0, 1), cv = Geo.curve(spine, 5), acl = [0]; for (let i = 1; i < cv.length; i++) acl.push(acl[i - 1] + Math.hypot(cv[i][1] - cv[i - 1][1], cv[i][2] - cv[i - 1][2])); const LS = acl[acl.length - 1];
  const near = (y, z) => { let bd = 1e9, bi = 1, bt = 0; for (let i = 1; i < cv.length; i++) { const a = cv[i - 1], b = cv[i], dy = b[1] - a[1], dz = b[2] - a[2], l = dy * dy + dz * dz || 1e-6, t = clamp(((y - a[1]) * dy + (z - a[2]) * dz) / l, 0, 1), e = Math.hypot(a[1] + dy * t - y, a[2] + dz * t - z) / (a[4] + .1); if (e < bd) { bd = e; bi = i; bt = t; } } return [bi, bt]; };
  const spot = s => { let i = 1; while (i < cv.length - 1 && acl[i] < s) i++; const a = cv[i - 1], b = cv[i], t = clamp((s - acl[i - 1]) / (acl[i] - acl[i - 1] || 1), 0, 1), l = Math.hypot(b[1] - a[1], b[2] - a[2]) || 1, T = [0, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; return { c: a.map((v, k) => lerp(v, b[k], t)), T, U: [0, T[2], -T[1]] }; };
  const pat = plain ? sp.armor ? 'shell' : 'stripe' : sp.pat, bars = []; for (let s = .26, i = 0; s < LS - .22; s += .3 + (i % 3) * .02, i++) bars.push([s, lerp(.045, .085, smooth(0, .9, s)) * (pat === 'crack' ? .55 : 1), i % 2 ? .78 : 1.08, id * 1.7 + i * 2.3]);
  const dots = []; if (pat === 'spot') for (let i = 0; i * .27 + .4 < LS - .2; i++) for (const j of i % 2 ? [-1.05, 0, 1.05] : [-.52, .52, -1.5, 1.5]) dots.push([.4 + i * .27 + .04 * Math.sin(i * 7 + j * 3), j, (.075 + .035 * Math.sin(i * 5 + j * 9)) * (i < 2 ? .7 : 1)]);
  const arms = !sp.grin ? null : ['aL', 'aR'].map((n, i) => [[-.1, .02, -.05, .08], [.0, -.05, -.02, .07], [.03, -.13, .03, .06], [.02, -.18, .17, .046]].map(p => at(n, [(i ? 1 : -1) * p[0], ...p.slice(1)])));
  const legX = fly ? 9 : Math.abs(at(L[0].n, [0, 0, 0])[0]), lz = fly ? [] : quad ? [L[0].z, L[2].z] : [L[0].z], legR = quad ? .24 : .2 * bk, skullD = h => (Math.hypot(h[0] / .4, (h[1] - .08) / .4) - 1) * .4;
  S.C = []; for (let i = 0; i < S.P.length; i++) {
    const p = S.P[i], n = S.N[i], q = S.info[i], h = toH(...p), x = Math.abs(h[0]); let be = 0, st = 0, mo = 0;
    if (q.name === 'frill') {
      const u = Math.hypot(h[0] / fr.w, (h[1] - fr.y) / fr.h), oy = fr.y - fr.h * .56, g = Math.atan2(h[0], h[1] - oy), R0 = Math.hypot(h[0], h[1] - oy), v = Math.abs(((g / .38 + 20.5) % 1) - .5) * .38 * R0, front = n[2] > -.1;
      if (front) be = fld(Math.min((.72 - u) * .5 * fs, skullD(h) - .01)); st = fld(Math.min(.042 * fs * smooth(front ? .72 : .4, 1, u) - v, (1.75 - Math.abs(g)) * .3, skullD(h) - .06));
    } else if (q.name === 'dome') { be = fld((h[1] - .27) * .9); }
    else {
      const [bi, bt] = near(p[1], p[2]), A = cv[bi - 1], Z = cv[bi], ll = acl[bi] - acl[bi - 1] || 1, ty = (Z[1] - A[1]) / ll, tz = (Z[2] - A[2]) / ll, ry = lerp(A[4], Z[4], bt), s = lerp(acl[bi - 1], acl[bi], bt), a = ((p[1] - lerp(A[1], Z[1], bt)) * tz - (p[2] - lerp(A[2], Z[2], bt)) * ty) / ry;
      const zt = smooth(-.12, .16, h[2]), db = lz.reduce((d, z) => smin(d, Math.hypot(Math.min(0, Math.abs(p[0]) - legX), p[2] - z) - legR + Math.max(0, p[1] - (quad ? 1.3 : 1.35)) * 2, .22), Math.min((-.38 - a) * ry + Math.sin(s * 9) * .012, p[1] - (fly ? 0 : quad ? sp.low ? .2 : .4 : .62))), dh = (h[2] > zc ? line(h[2]) : line(zc) - (zc - h[2]) * .9) - .005 - (q.name === 'jaw' ? toJ(...p)[1] : h[1]);
      if (arms) { let e = 9; const s = p[0] > 0 ? 1 : 0, A = arms[s]; for (let i = 1; i < A.length; i++) { const a = A[i - 1], b = A[i], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = clamp(((p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1] + (p[2] - a[2]) * u[2]) / (u[0] * u[0] + u[1] * u[1] + u[2] * u[2]), 0, 1); e = Math.min(e, Math.hypot(p[0] - a[0] - u[0] * t, p[1] - a[1] - u[1] * t, p[2] - a[2] - u[2] * t) - lerp(a[3], b[3], t) - .05); } be = fld(lerp(Math.min(db, e), dh, zt)); } else be = fld(lerp(db, dh, zt)); if (q.name === 'arm') be = 0; let d = -1; const onHead = h[2] > -.1 && (h[1] > -.25 || !sp.neckUp);
      if (!onHead && q.name !== 'arm' && q.name !== 'toe') {
        if (pat === 'stripe' || pat === 'crack') { const z = pat === 'crack' ? 2.6 : 1; for (const [b, w, l, r] of bars) { if (Math.abs(s - b) > .3) continue; const t = Math.max(0, 1 - a) / l; d = Math.max(d, w * (1 - t * t) - Math.abs(s - b + t * .06 + Math.sin(t * 5 * z + r) * .012 * z)); } }
        if (pat === 'spot') { const th = Math.atan2(p[0], a * ry); for (const [b, j, r] of dots) { if (Math.abs(s - b) > .2) continue; d = Math.max(d, r - Math.hypot(s - b, (th - j) * ry * .9)); } }
        if (pat === 'saddle') d = (a - .42 - .16 * Math.sin(s * 11 + id)) * ry * .7; if (pat === 'shell') d = Math.min((a - .1) * ry, (s - .5) * .6, (LS - .42 - s) * .6);
      }
      if (quad && p[1] < .58 * (sp.low ? .7 : 1) && p[2] < 1 && pat !== 'saddle') for (const [y, w] of [[.44, .03], [.31, .026]]) d = Math.max(d, Math.min(w * (1 + n[0] * Math.sign(p[0])) - .014 - Math.abs(p[1] - y * (sp.low ? .75 : 1) - Math.sin(p[2] * 6 + y * 9) * .012), (Math.abs(p[0]) - legX) * .5 + .005));
      if (!quad && q.name === 'leg' && pat !== 'saddle' && p[1] < .6) for (const [y, w] of [[.5, .026], [.39, .022]]) d = Math.max(d, Math.min(w * (1 + n[0] * Math.sign(p[0])) - .012 - Math.abs(p[1] - y), (Math.abs(p[0]) - legX) * .5 + .005));
      /* 콧등과 머리 */ if (q.name === 'head') { const z0 = hd0.teeth ? ez + er * 1.5 : ez + er * .95; if (h[1] > .03 && pat !== 'saddle' && pat !== 'shell' && !hd0.bill) for (const [z, w] of [[z0, .11], [z0 - .08, .09]]) d = Math.max(d, .022 * (1 - x / w) - Math.abs(h[2] - z + x * .4) * .9); if (hd0.bill) d = Math.max(d, (h[2] - hd0.bill) * .8); if (pat === 'saddle') d = Math.max(d, Math.min(h[1] - ey - er * 1.05 + x * .15, .28 - h[2])); }
      if (q.name === 'jaw' && hd0.bill) d = Math.max(d, (toJ(...p)[2] - hd0.bill) * .8); st = fld(d);
      /* 입안 */ if (q.name === 'jaw') { const j = toJ(...p); if (j[2] > zc + .1 && j[1] > line(j[2]) - .045) { mo = smooth(-.1, .6, n[0] * Bj[0] + n[1] * Bj[1] + n[2] * Bj[2]); } } else if (h[2] > zc + .09 && h[1] < line(h[2]) + .03) mo = smooth(.1, .9, -(n[0] * Bh[0] + n[1] * Bh[1] + n[2] * Bh[2]));
    }
    S.C.push([be, st, mo]); if (!(i & 63) && performance.now() > Skin.due) yield;
  }

  const X = {}, on = (b, fn) => { const g = X[b] || (X[b] = new Geo()); g.m = B[b]; g.k = SM; fn(g); }, { plate, cone } = Toon;
  /* 입술: 껍질의 가장자리를 찾아 짙은 선을 두른다 */
  const D = p => F.dist(F.near(p, .12), ...p), hit = P => { let a = 0, b = 1; if (D(P(0)) > 0) return null; for (let i = 1; i <= 30; i++) if (D(P(i / 30)) > 0) { b = i / 30; a = (i - 1) / 30; break; } for (let i = 0; i < 10; i++) { const t = (a + b) / 2; if (D(P(t)) > 0) b = t; else a = t; } return P(a); }, proj = (a, b) => hit(t => [0, 1, 2].map(k => lerp(a[k], b[k], t))) || a;
  const edge = (w, e, q, inv) => { const p = hit(t => { const z = .22 + Math.cos(q) * t * .85; return w([Math.sin(q) * t * .5, line(z) + e, z]).slice(0, 3); }); return p && inv(...p); }, lipC = mix(c1, '#1a0c18', .55);
  const lip = (g, w, e, inv, off) => { const o = [], N = lq ? 20 : 44; for (let i = 0; i <= N; i++) { const h = edge(w, e, lerp(-2.1, 2.1, i / N), inv); if (!h || h[2] < zc + .035) continue; const r = .0125 * K * smooth(zc, zc + .12, h[2]); o.push([h[0] * K - off[0], h[1] * K - off[1], h[2] * K - off[2], r, r]); } if (o.length > 3) g.loft(o, 8, lipC, 1, [0, 1, 0]); };
  on('head', g => lip(g, hd, .02, toH, [0, 0, 0])); on('jaw', g => lip(g, jw, -.034, toJ, jp)); yield;
  if (hd0.teeth) { const Q = sp.big ? [.16, .42, .7, 1.02, 1.36] : [.2, .52, .88, 1.24]; for (const s of [-1, 1]) for (const [i, q] of Q.entries()) { const a = edge(hd, .012, s * q, toH), b = i < 3 && edge(jw, -.02, s * (q + .15), toJ); if (a) on('head', g => cone(g, hp([a[0] * .93, a[1] + .006, a[2] * .985]), [0, -1, .06], (i === 1 ? .068 : .052) * K, .0235 * K, bone)); if (b) on('jaw', g => cone(g, jq([b[0] * .9, b[1] - .006, b[2] * .975]), [0, 1, .04], .04 * K, .019 * K, bone)); } }
  on('head', g => {
    if (sp.plates === 'crest') plate(g, hp([0, .37, -.02]), vnorm([0, 1, -.35]), vnorm([0, .35, 1]), .13 * K, .25 * K, .05 * K, acc, accT);
    const hc = t => t < .16 ? boneD : t < .22 ? mix(boneD, bone, (t - .16) / .06) : bone, iris = sp.grin ? '#e8811c' : sp.glow ? '#ffc53a' : sp.e === 'ice' ? '#4a9ec4' : sp.e === 'leaf' && !sp.big && !quad ? '#e8b32c' : sp.e === 'leaf' ? '#6f9a34' : '#e08a22';
    if (HN === 3) for (const s of [-1, 1]) g.loft([[s * .165, .34, .06, .098, .098], [s * .19, .44, .11, .092, .092], [s * .215, .54, .19, .078, .078], [s * .23, .625, .3, .058, .058], [s * .232, .68, .41, .034, .034], [s * .23, .7, .465, .016, .016], [s * .23, .703, .478, .002, .002]].map(hp), 18, hc, 4);
    if (HN === 3) g.loft([[0, .17, .42, .078, .078], [0, .25, .45, .066, .066], [0, .315, .49, .043, .043], [0, .348, .525, .02, .02], [0, .354, .533, .002, .002]].map(hp), 16, hc, 3);
    if (HN === 1) g.loft([[0, .16, .41, .095, .095], [0, .29, .46, .083, .083], [0, .42, .5, .062, .062], [0, .52, .52, .036, .036], [0, .57, .525, .015, .015], [0, .575, .525, .002, .002]].map(hp), 18, hc, 4);
    if (HN === 2) for (const s of [-1, 1]) g.loft([[s * .13, .36, -.02, .06, .06], [s * .19, .45, -.04, .053, .053], [s * .235, .55, -.05, .038, .038], [s * .245, .63, -.03, .018, .018], [s * .243, .65, -.02, .002, .002]].map(hp), 14, t => mix(mix(c1, '#120a0c', .5), acc, t), 4);
    for (const s of [-1, 1]) { Toon.eye(g, hp([s * ex, ey, ez]), er * K, s, iris, c1, hd0.fierce); const no = toH(...proj(hd([s * hd0.n[0], hd0.n[1], .25]), hd([s * hd0.n[0] * 1.5, hd0.n[1] + .02, 1.1]))); g.ball(hp(no), [.016 * K, .024 * K, .014 * K], lipC, 12, SM); }
    if (hd0.beak) g.loft([[0, -.01, .49, .15, .115], [0, -.03, .56, .132, .115], [0, -.07, .625, .095, .095], [0, -.12, .66, .058, .062], [0, -.162, .67, .028, .03], [0, -.178, .67, .002, .002]].map(hp), 20, t => mix(boneD, bone, t * .5), 4);
    if (fs) { const n = sp.frillSpike ? 9 : fs < .8 ? 11 : 13; for (let i = 0; i < n; i++) { const q = lerp(-2.15, 2.15, i / (n - 1)), p = rim(q), d = vnorm([Math.sin(q) * fr.h, Math.cos(q) * fr.w, -.12]); if (sp.frillSpike && Math.abs(q) < 1.7) cone(g, hp([p[0] - d[0] * .02, p[1] - d[1] * .02, p[2]]), d, (.3 - Math.abs(q) * .06) * K, .062 * K, hc); else plate(g, hp(p), d, vnorm([Math.cos(q), -Math.sin(q), 0]), .096 * fs * K, .216 * fs * K, .056 * K, acc, accT); } }
    if (sp.head === 'dome') for (let i = 0; i < 9; i++) { const q = lerp(-2.3, 2.3, i / 8) + PI, p = toH(...proj(hd([0, .2, -.04]), hd([Math.sin(q) * .5, .19, -.04 + Math.cos(q) * .5]))); g.ball(hp(p), .034 * K, bone, 10); }
    if (sp.crest === 'tube') g.loft([[0, .24, .16, .06, .07], [0, .36, .06, .068, .085], [0, .47, -.12, .066, .085], [0, .55, -.34, .055, .07], [0, .58, -.5, .035, .045], [0, .58, -.55, .003, .003]].map(hp), 16, t => t > .8 ? accT : acc, 4);
    if (sp.crest === 'long') g.loft([[0, .2, .1, .05, .07], [0, .33, -.06, .056, .085], [0, .43, -.28, .046, .07], [0, .49, -.48, .025, .035], [0, .5, -.55, .002, .002]].map(hp), 14, t => t > .75 ? accT : acc, 4); if (sp.crest === 'fan' || fly && sp.crest !== 'long') plate(g, hp([0, .28, .0]), vnorm([0, 1, -.25]), [0, .24, .97], .2 * K, .36 * K, .05 * K, acc, accT);
    if (sp.feather) for (const [i, d, l] of [[0, [0, .8, -.6], .34], [1, [0, .55, -.84], .32], [2, [0, .95, -.25], .26]]) plate(g, hp([0, .33 - i * .01, [-.02, -.09, .05][i]]), vnorm(d), vnorm([0, d[2] * -1, d[1]]), .085 * K, l * 1.25 * K, .03 * K, acc, accT);
  });
  yield;
  on('jaw', g => { const zz = t => lerp(.18, lf - .04, t); g.loft([[0, line(zz(0)) - .03, zz(0), .1, .03], [0, line(zz(.45)) - .022, zz(.45), .11, .034], [0, line(zz(.8)) - .012, zz(.8), .085, .03], [0, line(zz(.98)) - .014, zz(.98), .03, .015], [0, line(zz(1)) - .014, zz(1), .002, .002]].map(jq), 14, '#e07e80', 3); });
  /* 발톱 */ for (const l of L) if (quad) on(l.n + 'f', g => { const w = (l.s < 0 ? .95 : 1.05) * bk / 1.095 * (sp.neckUp ? .9 : 1); for (const i of [-1, 0, 1]) { const q = i * .72; g.ball([Math.sin(q) * .215 * w, -l.c + .062, .04 + Math.cos(q) * .23 * w], [.066 * w, .062 * w, .05 * w], bone, 14, SM); } }); else on(l.n + 't', g => { const s = l.n[1] === 'R' ? 1 : -1; for (const i of [-1, 0, 1]) cone(g, [i * .094 * bk, .05 * bk, (.185 - Math.abs(i) * .02) * bk], vnorm([i * .3, -.18, 1]), .1 * bk, .04 * bk, bone); if (sp.claw) g.loft([[-s * .075, .1, .03, .034, .034], [-s * .085, .17, .075, .03, .03], [-s * .085, .215, .14, .018, .018], [-s * .085, .2, .19, .002, .002]].map(p => p.map(v => v * bk)), 10, bone, 3); });
  if (fly) for (const s of [-1, 1]) {
    /* 날개막: 앞쪽 뼈대에 달린 얇은 막. 뒤 끝은 장식색 */ const mb = (g, P) => g.loft(P.map(([x, z0, z1, y = 0]) => [s * x, y, (z0 + z1) / 2, (z0 - z1) / 2, .016]), lq ? 10 : 20, (t, a, p) => { const i = Math.min(P.length - 2, t * (P.length - 1) | 0), f = t * (P.length - 1) - i, z0 = lerp(P[i][1], P[i + 1][1], f), z1 = lerp(P[i][2], P[i + 1][2], f), u = (z0 - p[2]) / (z0 - z1 || 1); return u > .74 ? acc : u > .69 ? lipC : mix(c1, c2, .3); }, 4, [0, 0, 1]);
    on(s > 0 ? 'wR' : 'wL', g => { const m0 = g.m; g.m = m0; mb(g, [[.02, .06, -.52], [.25, .1, -.62], [.5, .14, -.5], [.75, .15, -.56], [.97, .13, -.46]]); }); on(s > 0 ? 'tR' : 'tL', g => { mb(g, [[-.03, .02, -.58], [.3, -.03, -.62], [.62, -.1, -.52], [.95, -.24, -.55], [1.22, -.42, -.55], [1.3, -.46, -.5]]); for (const i of [0, 1]) cone(g, [s * .01, .01, .05 - i * .01], vnorm([s * (.15 + i * .4), -.1, .9]), .13, .026, bone); });
    on(s > 0 ? 'bR' : 'bL', g => { g.loft([[0, .06, 0, .085, .1], [0, -.08, .03, .07, .08], [0, -.2, -.01, .045, .05], [0, -.3, 0, .05, .05]], 12, c1, 3); for (const i of [-1, 0, 1]) cone(g, [i * .03, -.32, .02], vnorm([i * .4, -.5, .8]), .1, .032, bone); });
  }
  if (!quad && !fly) for (const s of [-1, 1]) on(s > 0 ? 'aR' : 'aL', g => { const w = sp.big ? .95 : sp.claw || sp.feather ? 1.2 : 1; for (const i of [-1, 1]) cone(g, [s * .02 + i * .022 * w, -.185 * w, .19 * w], vnorm([i * .25, -.55, .8]), .075 * w, .021 * w, bone); if (sp.feather) for (const [i, l] of [.3, .27, .2].entries()) plate(g, [s * .06, -.09 - i * .035, .0 + i * .05], vnorm([s * .5, -.35 - i * .1, -.8]), vnorm([0, .8, -.4]), .065, l * 1.25, .022, i % 2 ? c1 : acc, accT); });
  yield;
  /* 등 장식 */
  on('body', g => {
    g.m = null; const top = (s, sink = .03) => { const o = spot(s), p = o.c; return { p: [0, p[1] + o.U[1] * (p[4] - sink), p[2] + o.U[2] * (p[4] - sink)], U: o.U, T: o.T, o }; }, side = (o, th, k = 1) => { const c = o.c, d = [Math.sin(th), Math.cos(th) * o.U[1], Math.cos(th) * o.U[2]]; return [[c[0] + d[0] * c[3] * k, c[1] + d[1] * c[4] * k, c[2] + d[2] * c[4] * k], d]; };
    if (sp.plates === 'leaf' || sp.plates === 'ice') for (let i = 0; i < 8; i++) { const s = lerp(.42, LS - .3, i / 7), t = top(s, .05), k = Math.sin(lerp(.28, 2.75, i / 7)), x = (i % 2 ? .07 : -.07); plate(g, [x, t.p[1], t.p[2]], vnorm([x * 1.6, t.U[1], t.U[2] - .12]), t.T, .2 * k + .04, .5 * k + .06, .042, acc, accT); }
    if (sp.plates === 'crest') { const n = 9; for (let i = 0; i < n; i++) { const t = top(lerp(.34, LS - .1, i / (n - 1)), .05), k = Math.sin(lerp(.36, 2.2, i / (n - 1))); plate(g, t.p, vnorm([0, t.U[1], t.U[2] - .45]), t.T, .165 * k + .015, .36 * k + .05, .05, acc, accT); } }
    if (sp.plates === 'spike') for (let i = 0; i < 7; i++) { const t = top(lerp(.4, LS - .34, i / 6), .05), k = Math.sin(lerp(.4, 2.6, i / 6)); for (const x of [-1, 1]) cone(g, [x * .1, t.p[1] - .02, t.p[2]], vnorm([x * .38, 1, -.2]), .34 * k + .1, .07 * k + .02, u => mix(c1, acc, smooth(.0, .5, u))); }
    if (sp.sail) { const P = []; for (let i = 0; i <= 14; i++) { const u = i / 14, s = lerp(LS - .32, .75, u), t = top(s, .06), h = Math.pow(Math.sin(u * PI), .7) * .72 * (1 + (i % 2) * .05) + .02; P.push([0, t.p[1] + h / 2, t.p[2], .034, h / 2 + .02]); } g.loft(P, 18, (t, a) => a > .72 ? accT : (t * 14 + .5 | 0) % 2 ? acc : mix(acc, c1, .4), 2); }
    if (sp.spikes || sp.big && !sp.sail && !sp.plates) { const n = sp.big ? 9 : 8; for (let i = 0; i < n; i++) { const t = top(lerp(.3, LS - .16, i / (n - 1)), .035), k = .55 + .45 * Math.sin(lerp(.2, 2.7, i / (n - 1))); plate(g, t.p, vnorm([0, t.U[1], t.U[2] - .25]), t.T, .1 * k, .2 * k, .038, acc, accT); } }
    if (sp.armor) { for (let i = 0; i < 6; i++) for (const j of i % 2 ? [-1.1, -.55, 0, .55, 1.1] : [-.82, -.27, .27, .82]) { const o = spot(lerp(.62, LS - .5, i / 5)), [p, d] = side(o, j, .985); cone(g, p, d, .1, .078, u => mix(boneD, bone, smooth(0, .5, u))); } for (const x of [-1, 1]) for (let i = 0; i < 5; i++) { const o = spot(lerp(.55, LS - .5, i / 4)), [p] = side(o, x * 1.5, .97); cone(g, p, vnorm([x, .05, -.3]), .22, .075, bone); } }
    if (sp.club) { const o = spot(.06).c; g.ball([0, o[1], o[2] - .06], [.2, .15, .2], acc, 18); for (const x of [-1, 1]) g.ball([x * .16, o[1], o[2] - .0], [.13, .115, .14], mix(acc, c1, .25), 14); }
    if (sp.tailSpike) for (const x of [-1, 1]) for (const s of [.16, .42]) { const o = spot(s), [p] = side(o, x * .9, .7); cone(g, p, vnorm([x * .85, .5, -.35]), .32, .045, bone); }
    if (sp.wool) { const wc = mix(c1, c2, .5); for (let i = 0; i < (lq ? 30 : 60); i++) { const u = (i + .5) / (lq ? 30 : 60), s = lerp(.55, LS - .12, u), th = ((i * 2.4) % 2.9) - 1.45, [p, d] = side(spot(s), th, .95), dir = vnorm([d[0] * .75, d[1] * .6 - .2, d[2] * .6 - .75]); cone(g, p, dir, .21, .115, t => mix(wc, i % 3 ? c2 : wc, t)); } }
    if (sp.feather) for (const [i, a] of [-.55, -.28, 0, .28, .55].entries()) { const o = spot(.12).c; plate(g, [0, o[1], o[2]], vnorm([Math.sin(a), .12, -Math.cos(a)]), vnorm([Math.cos(a), 0, Math.sin(a)]), .06, .36, .018, i % 2 ? c1 : acc, accT); }
  });
  return { S, X, seat: topAt(cv, quad && sp.neckUp ? .3 : .05), toon: [c1, c2, dk, C('#a3363c')] };
};
if (Skin.toon) { for (const i of SP.keys()) Skin.make[i] = Toon.make(i); }
