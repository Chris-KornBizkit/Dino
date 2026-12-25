'use strict';
/* 만화풍 공룡 시안. 주소에 ?toon=1 을 붙였을 때만 쓴다.
   몸 껍질의 점에는 색 대신 무늬까지의 거리(배, 줄무늬, 장식)를 담고, 경계는 화면에서 점마다 계산해 또렷하게 그린다. 셋째 값은 입안이다. */
if (Skin.toon) Skin.make[8] = function* (B, L, bones) {
  const lq = Geo.q < 1, m = lq ? 2.9 : 2, F = new Flesh(bones), H = { head: 1 }, J = { jaw: 1 }, b1 = { body: 1 }, K = 1.27, jp = [0, -.09, .05], SM = LAY.smooth;
  const body = '#8468d6', cream = '#ffe9bd', dark = '#4a3399', orange = '#ff8a2b', bone = '#f7e2b4', boneD = '#e0a95c';
  const at = (b, p) => { const q = B[b]; return [q[0] * p[0] + q[4] * p[1] + q[8] * p[2] + q[12], q[1] * p[0] + q[5] * p[1] + q[9] * p[2] + q[13], q[2] * p[0] + q[6] * p[1] + q[10] * p[2] + q[14], ...p.slice(3)]; };
  const hp = p => p.map(v => v * K), jq = p => [p[0] * K, p[1] * K - jp[1], p[2] * K - jp[2], ...p.slice(3).map(v => v * K)], hd = p => at('head', hp(p)), jw = p => at('jaw', jq(p));
  const back = (b, o) => { const i = Skin.inv(B[b]); return (x, y, z) => [(i[0] * x + i[4] * y + i[8] * z + i[12] + o[0]) / K, (i[1] * x + i[5] * y + i[9] * z + i[13] + o[1]) / K, (i[2] * x + i[6] * y + i[10] * z + i[14] + o[2]) / K]; }, toH = back('head', [0, 0, 0]), toJ = back('jaw', jp), Bh = vnorm(B.head.slice(4, 7)), Bj = vnorm(B.jaw.slice(4, 7));
  /* 몸통: 짧고 통통하게, 꼬리 끝은 살짝 들린다 */
  const spine = [[0, .93, -1.78, .035, .035], [0, .87, -1.56, .1, .105], [0, .88, -1.27, .19, .2], [0, .97, -.92, .345, .36], [0, 1.04, -.5, .52, .52], [0, 1.02, -.04, .605, .58], [0, 1.0, .36, .57, .555], [0, 1.06, .68, .45, .465], [0, 1.13, .92, .36, .38], [0, 1.15, 1.1, .3, .32]];
  F.chain('body', spine, [b1, b1, b1, b1, b1, b1, b1, { body: .92, head: .08 }, { body: .5, head: .5 }, H], .1, { sub: 5 });
  /* 다리: 짧은 기둥처럼 굵고 발끝이 넓다 */
  for (const l of L) {
    const { n, a, b, c } = l, front = l.s < 0, k = n + 'k', f = n + 'f', N = { [n]: 1 }, Q = { [k]: 1 }, T = { [f]: 1 }, w = front ? .95 : 1.05, foot = at(f, [0, -c, 0])[1];
    F.chain('leg', [at(n, [0, .16, 0, .2 * w, .27 * w]), at(n, [0, -a * .35, 0, .215 * w, .25 * w]), at(n, [0, -a, 0, .195 * w, .21 * w]), at(k, [0, -b * .5, 0, .19 * w, .197 * w]), at(k, [0, -b, 0, .2 * w, .207 * w]), at(f, [0, -c * .6, .025, .222 * w, .232 * w]), at(f, [0, -c * .98, .04, .235 * w, .25 * w])], [{ body: .5, [n]: .5 }, N, { [n]: .5, [k]: .5 }, Q, { [k]: .5, [f]: .5 }, T, T], .14, { cut: [0, -1, 0, -(foot + .004)] });
  }
  /* 머리: 입선은 뒤로 갈수록 올라가 웃는 입이 된다 */
  const zc = .1, line = z => -.15 + .75 * Math.pow(Math.max(0, .52 - z), 2), up = (x, y, z) => { const h = toH(x, y, z); return (lerp(-.6, line(h[2]), smooth(zc - .04, zc + .03, h[2])) - h[1]) * K; }, low = (x, y, z) => { const h = toJ(x, y, z); return (h[1] - lerp(.6, line(h[2]) - .012, smooth(zc - .04, zc + .03, h[2]))) * K; };
  F.chain('head', [[0, .06, -.12, .25, .25], [0, .1, .05, .32, .3], [0, .09, .2, .315, .285], [0, .035, .345, .275, .245], [0, -.01, .46, .22, .2], [0, -.035, .54, .14, .14]].map(hd), [{ body: .15, head: .85 }, H, H, H, H, H], .07, { cut: up });
  F.chain('jaw', [[0, -.1, -.03, .21, .14], [0, -.14, .1, .255, .15], [0, -.165, .25, .24, .14], [0, -.17, .39, .19, .115], [0, -.165, .49, .115, .085]].map(jw), [{ head: .6, jaw: .4 }, { head: .1, jaw: .9 }, J, J, J], .035, { cut: low });
  for (const s of [-1, 1]) {
    F.chain('head', [[s * .1, .3, .08, .1, .09], [s * .18, .32, .17, .075, .05], [s * .25, .3, .23, .04, .03]].map(hd), [H, H, H], .07); /* 눈두덩 */
    F.chain('head', [[s * .16, .24, .02, .11, .1], [s * .165, .33, .07, .1, .1]].map(hd), [H, H], .08); /* 뿔 밑동 */
  }
  F.chain('head', [[0, .13, .4, .1, .09], [0, .18, .45, .075, .07]].map(hd), [H, H], .07);
  /* 목덜미 방패 */
  const fr = { y: .4, w: .6, h: .5 }, fz = y => -.09 - (y - .1) * .34, rim = (q, k = 1) => { const y = fr.y + Math.cos(q) * fr.h * k; return [Math.sin(q) * fr.w * k, y, fz(y) + Math.abs(Math.sin(q)) * .05 * k]; };
  const rows = [-.02, .12, .28, .44, .6, .74, .85]; F.chain('frill', rows.map((y, i) => hd([0, y, fz(y), fr.w * Math.sqrt(Math.max(.02, 1 - Math.pow((y - fr.y) / fr.h, 2))) * .97, [.12, .085, .065, .06, .058, .056, .05][i]])), rows.map(() => H), .09);
  { const P = []; for (let i = 0; i <= 16; i++) P.push(hd([...rim(lerp(-2.45, 2.45, i / 16), .97), .066, .066])); F.chain('frill', P, P.map(() => H), .16, { sub: 2 }); }
  const S = yield* F.surface(ticks(-.95, .95, () => .0165 * m), ticks(-.11, 2.45, y => (y < .25 ? .016 : y > .82 && y < 1.3 ? .0125 : .0175) * m), ticks(-2, 2.2, z => (z > 1.2 ? .0125 : .02) * m));
  yield;
  /* 무늬: 0.5 를 넘는 쪽이 그 색이다. 부위가 바뀌는 곳에서도 이어지도록 위치만 보고 정한다 */
  const fld = d => clamp(.5 + d * 7, 0, 1), bars = [[.56, .075, .72], [.26, .09, 1], [-.07, .08, .78], [-.39, .09, 1.05], [-.71, .075, .85], [-.99, .065, 1.1], [-1.24, .055, 1], [-1.46, .045, 1.3]], cv = Geo.curve(spine, 5);
  const ring = z => { for (let i = 1; i < cv.length; i++) if (cv[i][2] >= z) { const a = cv[i - 1], b = cv[i], t = clamp((z - a[2]) / (b[2] - a[2]), 0, 1); return [lerp(a[1], b[1], t), lerp(a[4], b[4], t)]; } const e = cv[cv.length - 1]; return [e[1], e[4]]; };
  const skullD = h => (Math.hypot(h[0] / .4, (h[1] - .08) / .4) - 1) * .4;
  const legX = Math.abs(at(L[0].n, [0, 0, 0])[0]); S.C = []; for (let i = 0; i < S.P.length; i++) {
    const p = S.P[i], n = S.N[i], q = S.info[i], [cy, ry] = ring(p[2]), a = (p[1] - cy) / ry, h = toH(...p), x = Math.abs(h[0]); let be = 0, st = 0, mo = 0;
    if (q.name === 'frill') {
      const u = Math.hypot(h[0] / fr.w, (h[1] - fr.y) / fr.h), g = Math.atan2(h[0], h[1] - .12), v = Math.abs(((g / .38 + 20.5) % 1) - .5) * .38 * Math.hypot(h[0], h[1] - .12), front = n[2] > -.1;
      if (front) be = fld(Math.min((.72 - u) * .5, skullD(h) - .01)); st = fld(Math.min(.042 * smooth(front ? .72 : .4, 1, u) - v, (1.75 - Math.abs(g)) * .3, skullD(h) - .06));
    } else {
      const zt = smooth(-.12, .16, h[2]), db = [L[0], L[2]].reduce((d, l) => smin(d, Math.hypot(Math.min(0, Math.abs(p[0]) - legX), p[2] - l.z) - .24, .22), Math.min((-.4 - a) * ry + Math.sin(p[2] * 9) * .012, p[1] - .4)), dh = (h[2] > zc ? line(h[2]) : line(zc) - (zc - h[2]) * .9) - .005 - (q.name === 'jaw' ? toJ(...p)[1] : h[1]);
      be = fld(lerp(db, dh, zt)); let d = -1; if (h[2] < -.1) for (const [z, w, l] of bars) { const t = Math.max(0, 1 - a) / l; d = Math.max(d, w * (1 - t * t) - Math.abs(p[2] - z + t * .06 + Math.sin(t * 5 + z * 9) * .012)); }
      if (p[1] < .58 && p[2] < 1) for (const [y, w] of [[.44, .03], [.31, .026]]) d = Math.max(d, Math.min(w * (1 + n[0] * Math.sign(p[0])) - .014 - Math.abs(p[1] - y - Math.sin(p[2] * 6 + y * 9) * .012), (Math.abs(p[0]) - .42) * .5));
      if (h[2] > .15 && h[1] > .05) for (const [z, w] of [[.36, .11], [.28, .09]]) d = Math.max(d, .022 * (1 - x / w) - Math.abs(h[2] - z + x * .4) * .9); st = fld(d);
      /* 입안 */ if (q.name === 'jaw') { const j = toJ(...p); if (j[2] > zc + .1 && j[1] > line(j[2]) - .045) mo = smooth(-.1, .6, n[0] * Bj[0] + n[1] * Bj[1] + n[2] * Bj[2]); } else if (h[2] > zc + .09 && h[1] < line(h[2]) + .03) mo = smooth(.1, .9, -(n[0] * Bh[0] + n[1] * Bh[1] + n[2] * Bh[2]));
    }
    S.C.push([be, st, mo]); if (!(i & 63) && performance.now() > Skin.due) yield;
  }
  const X = {}, on = (b, fn) => { const g = X[b] || (X[b] = new Geo()); g.m = B[b]; g.k = SM; fn(g); };
  /** 공 겉면의 한쪽만 덮는 둥근 조각: 눈동자와 눈꺼풀에 쓴다 */
  const cap = (g, c, ax, r, ang, col, k = SM, sq = 1, rings = 5) => {
    const A = vnorm(ax), U = vnorm(vcross([0, 1, .02], A)), V = vcross(A, U), n = lq ? 14 : 28, pt = (i, j) => { const t = ang * i / rings, f = j / n * TAU, d = [0, 1, 2].map(q => A[q] * Math.cos(t) + (U[q] * Math.cos(f) * sq + V[q] * Math.sin(f)) * Math.sin(t)); return [d.map((v, q) => c[q] + v * r), vnorm(d)]; };
    for (let i = 0; i < rings; i++) for (let j = 0; j < n; j++) { const a = pt(i, j), b = pt(i + 1, j), d = pt(i + 1, j + 1), e = pt(i, j + 1); for (const q of i ? [a, b, d, a, d, e] : [a, b, d]) g.v(q[0], q[1], C(col), k); }
  };
  /* 입술: 껍질의 가장자리를 찾아 짙은 선을 두른다 */
  const D = p => F.dist(F.near(p, .12), ...p), hit = P => { let lo = 0, hi = 1; if (D(P(0)) > 0) return null; for (let i = 1; i <= 30; i++) if (D(P(i / 30)) > 0) { hi = i / 30; lo = (i - 1) / 30; break; } for (let i = 0; i < 12; i++) { const t = (lo + hi) / 2; if (D(P(t)) > 0) hi = t; else lo = t; } return P(lo); }, proj = (a, b) => hit(t => [0, 1, 2].map(k => lerp(a[k], b[k], t))) || a;
  const lip = (g, w, e, inv, off) => { const o = [], N = lq ? 20 : 44; for (let i = 0; i <= N; i++) { const q = lerp(-2.1, 2.1, i / N), p = hit(t => { const z = .2 + Math.cos(q) * t * .5; return w([Math.sin(q) * t * .5, line(z) + e, z]).slice(0, 3); }); if (!p) continue; const h = inv(...p); if (h[2] < zc + .035) continue; const r = .0125 * K * smooth(zc, zc + .12, h[2]); o.push([h[0] * K - off[0], h[1] * K - off[1], h[2] * K - off[2], r, r]); } if (o.length > 3) g.loft(o, 8, dark, 1, [0, 1, 0]); };
  on('head', g => lip(g, hd, .02, toH, [0, 0, 0])); on('jaw', g => lip(g, jw, -.034, toJ, jp)); yield;
  on('head', g => {
    const hc = (t) => t < .16 ? C(boneD) : t < .22 ? mix(boneD, bone, (t - .16) / .06) : C(bone);
    for (const s of [-1, 1]) g.loft([[s * .165, .34, .06, .098, .098], [s * .19, .44, .11, .092, .092], [s * .215, .54, .19, .078, .078], [s * .23, .625, .3, .058, .058], [s * .232, .68, .41, .034, .034], [s * .23, .7, .465, .016, .016], [s * .23, .703, .478, .002, .002]].map(hp), 20, hc, 5);
    g.loft([[0, .17, .42, .078, .078], [0, .25, .45, .066, .066], [0, .315, .49, .043, .043], [0, .348, .525, .02, .02], [0, .354, .533, .002, .002]].map(hp), 18, hc, 4);
    for (const s of [-1, 1]) {
      const E = hp([s * .2, .165, .215]), r = .158 * K, G = vnorm([s * .74, .1, .68]), I = vnorm([s * .66, .06, .76]);
      cap(g, E, G, r, 1.9, '#fffaf0', -.35, 1, 9); cap(g, E, I, r * 1.012, .72, '#5a2408', -.3); cap(g, E, I, r * 1.02, .64, '#f08a12', -.45); cap(g, E, vnorm([I[0], I[1] - .22, I[2]]), r * 1.026, .36, '#ffc53a', -.5); cap(g, E, I, r * 1.036, .41, '#1a0d12', -.3);
      cap(g, E, vnorm([I[0] - .2, I[1] + .3, I[2]]), r * 1.05, .15, '#ffffff', -1); cap(g, E, vnorm([I[0] + .17, I[1] - .26, I[2]]), r * 1.05, .075, '#ffffff', -1);
      /* 윗눈꺼풀: 안쪽이 살짝 낮아 씩씩한 눈매가 된다 */ cap(g, E, vnorm([-s * .22, .95, .12]), r * 1.085, .8, body, SM, 1, 7);
      /* 콧구멍 */ const no = toH(...proj(hd([s * .1, .075, .3]), hd([s * .16, .09, .75]))); g.ball(hp(no), [.017 * K, .026 * K, .015 * K], dark, 12, SM);
    }
    /* 부리 */ g.loft([[0, -.01, .49, .15, .115], [0, -.03, .56, .132, .115], [0, -.07, .625, .095, .095], [0, -.12, .66, .058, .062], [0, -.162, .67, .028, .03], [0, -.178, .67, .002, .002]].map(hp), 22, t => mix(boneD, bone, t * .5), 5);
    /* 방패 둘레의 주황 장식 */
    for (let i = 0; i < 13; i++) { const q = lerp(-2.15, 2.15, i / 12), p = rim(q, 1.0), d = vnorm([Math.sin(q) * fr.h, Math.cos(q) * fr.w, -.12]), T = vnorm([Math.cos(q), -Math.sin(q), 0]), w = .096; g.loft([[-.02, w, .056], [.06, w * .98, .056], [.13, w * .76, .046], [.18, w * .46, .034], [.21, w * .2, .018], [.216, .002, .002]].map(([l, a, b]) => hp([p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l, a, b])), 14, t => mix(orange, '#ffb84a', t * .7), 3, T); }
  });
  yield;
  on('jaw', g => { /* 혀 */ g.loft([[0, line(.2) - .03, .2, .1, .03], [0, line(.34) - .022, .34, .105, .034], [0, line(.41) - .012, .41, .08, .03], [0, line(.465) - .014, .465, .03, .015], [0, line(.47) - .014, .47, .002, .002]].map(jq), 14, '#ff7d84', 4); });
  for (const l of L) on(l.n + 'f', g => { const w = l.s < 0 ? .95 : 1.05; for (const i of [-1, 0, 1]) { const q = i * .72; g.ball([Math.sin(q) * .215 * w, -l.c + .062, .04 + Math.cos(q) * .23 * w], [.066, .066, .05], bone, 16, SM); } });
  return { S, X, seat: topAt(Geo.curve(spine, 5), .05), toon: [body, cream, dark, '#b8323f'] };
};
