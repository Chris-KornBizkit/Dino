'use strict';
/* 주인공들. Blender 로 빚어 구운 몸(www/dino/이름.js)에 뼈를 이어 움직이고, 눈과 입은 여기서 그려 얼굴에 입힌다.
   몸짓은 models.js 의 사람 동작을 그대로 쓴다. 받지 못하면 toonman.js 의 옛 모습으로 나온다 */
const Folk = { tpl: new Map(), faces: new Map(), wait: new Map(),
  /** 이름의 몸을 받아 준비한다. 여러 번 불러도 한 번만 받는다 */
  load(id) {
    if (!id || !Skin.toon || !Skin.on) return Promise.resolve(); if (!this.wait.has(id)) this.wait.set(id, Skin.load(id).then(im => { this.make(id, im); this.swap(id); }).catch(e => { console.warn('주인공 몸을 받지 못함', id, e); this.wait.delete(id); })); return this.wait.get(id);
  },
  make(id, im) {
    const D = DINO[id], bones = {}; D.bones.forEach((b, i) => bones[b] = i); const tex = Skin.tex(im), raw = Uint8Array.from(atob(D.bin), c => c.charCodeAt(0)).buffer;
    const run = g => { for (;;) { const r = g.next(); if (r.done) return r.value; } }, part = q => run(Skin.part(raw, D, q, {}, bones, tex)), hi = part(D.hi), lo = part(D.lo), f = D.hs; hi.lo = lo; hi.face = lo.face = [0, D.K.hd + D.K.h - .62 + .165 * f, .42 * f, .42 * f];
    this.tpl.set(id, { id, tex, D, hi, lo, bones: D.bones, inv: D.inv.map(m => new Float32Array(m)), K: { ...D.K, pv: D.K.h + .02, sit: D.K.h, out: .24 } });
  },
  /** 몸이 준비되면 이미 서 있던 옛 모습과 초상화를 바꾼다 */
  swap(id) { for (const k of [...thumbs.keys()]) if (/^[hB]\d/.test(k)) thumbs.delete(k); if (Game.p && HERO[Game.p.hero].look.bk === id && Game.st === 'play') { Game.wearing = ''; Game.dress(); UI.hud(); } if (Game.st === 'select') Game.heroes(); },
  /** 고르지 않은 주인공의 그림과 모양을 메모리에서 치운다 */
  keep(id) { for (const [k, T] of [...this.tpl]) if (k !== id) { for (const m of [T.hi, T.lo]) { for (const b of m.xb) R.gl.deleteBuffer(b); R.free(m); } for (const t of T.tex) R.gl.deleteTexture(t); const f = this.faces.get(k); if (f) R.gl.deleteTexture(f); this.faces.delete(k); this.tpl.delete(k); this.wait.delete(k); } },
  WR: { club: [-.5, 0, 0], sword: [-.55, 0, 0], axe: [-.5, 0, 0], twin: [-.5, 0, 0], boomerang: [-.2, 0, .3], spear: [-1.25, 0, 0], staff: [-1.38, 0, 0], flute: [-.35, 0, 0], sling: [-.4, 0, 0] },
  /** 뼈대: 보이지 않는 마디에 무기만 달려 있다 */
  frame(L, T, wp, tier) {
    const K = T.K, dy = K.h - .62, n = (a, p, k = []) => node(a, null, p, k), hp = [0, -K.fa - .035, .014], long = wp === 'spear' || wp === 'staff', W = (a, r) => Object.assign(long ? node(a, null, hp, [node('wg', weaponGeo(wp, tier), [0, .22, 0])]) : node(a, weaponGeo(wp, tier), hp), { r }), kn = T.D.knot.map(v => v * T.D.hs);
    const w1 = wp && wp !== 'bow' ? [W('wp', this.WR[wp])] : [], w2 = wp === 'bow' ? [W('wp2', [-1.45, 0, 0])] : wp === 'twin' ? [W('wp2', [-.5, 0, 0])] : [], arm = (s, S) => n('a' + S, [s * K.sw, K.sh + dy, 0], [n('e' + S, [0, -K.ua, 0], s > 0 ? w1 : w2)]), leg = (s, S) => n('l' + S, [s * K.lx, K.h, 0], [n('k' + S, [0, -K.a, .002], [n('t' + S, [0, -K.b, 0])])]);
    return n('root', [0, 0, 0], [n('body', [0, 0, 0], [n('head', [0, K.hd + dy, .008], [n('pony', kn)]), n('cape', [0, K.cy + dy, K.cz]), arm(-1, 'L'), arm(1, 'R'), ...[0, 1, 2, 3].map(i => n('f' + i, [0, K.h, 0]))]), leg(-1, 'L'), leg(1, 'R')]);
  },
  /** 얼굴 그림: 왼쪽 칸은 뜬 눈, 오른쪽 칸은 감은 눈. 바탕은 비워 두어 구운 살결이 비친다 */
  face(id, L) {
    if (this.faces.has(id)) return this.faces.get(id); const S = 640, F = L.face, cv = document.createElement('canvas'); cv.width = S * 2; cv.height = S; const x = cv.getContext('2d'), U = S / .42, css = (c, a = 1) => `rgba(${C(c).map(v => Math.round(Math.pow(clamp(v, 0, 1), 1 / 2.2) * 255)).join()},${a})`, line = F.line || '#2b130c', brow = F.brow || L.hair, sk = C(L.skin), X = v => S / 2 + v * U, Y = v => S / 2 - v * U;
    for (const shut of [0, 1]) {
      x.save(); x.translate(shut * S, 0); x.beginPath(); x.rect(0, 0, S, S); x.clip(); x.lineCap = x.lineJoin = 'round';
      const G = (cx, cy, r, c, a, sy = 1) => { x.save(); x.translate(cx, cy); x.scale(1, sy); const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, css(c, a)); g.addColorStop(.5, css(c, a * .62)); g.addColorStop(1, css(c, 0)); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); x.restore(); };
      for (const s of [-1, 1]) {
        /* 볼의 붉은 기와 눈두덩 그늘 */ G(X(s * .112), Y(-.052), 74, F.blush || '#e8583c', F.ba ?? .5, .62); G(X(s * F.ex), Y(F.ey + .012), F.ew * U * 1.5, mix(sk, '#8a2f1a', .7), .3, .95);
        x.save(); x.translate(X(s * F.ex), Y(F.ey)); x.scale(s, 1); x.rotate(-(F.tilt || 0)); const w = F.ew * U, h = F.eh * U;
        /* 눈매: 바깥쪽 위가 살짝 들린 둥근 네모 */ const lid = () => { x.moveTo(-w, h * .22); x.bezierCurveTo(-w * .98, -h * .72, -w * .42, -h * 1.02, w * .08, -h); x.bezierCurveTo(w * .62, -h * .98, w * .98, -h * .5, w, h * .02); }, shape = () => { x.beginPath(); lid(); x.bezierCurveTo(w * .98, h * .66, w * .55, h * .98, 0, h); x.bezierCurveTo(-w * .55, h * .99, -w * .95, h * .72, -w, h * .22); x.closePath(); };
        if (!shut) {
          shape(); x.save(); x.clip(); x.fillStyle = '#fffaf0'; x.fillRect(-w * 1.2, -h * 1.2, w * 2.4, h * 2.4); const ir = C(F.iris), rx = w * (F.ir || .66), ry = Math.min(h * .93, rx * 1.4), cx = -w * .06 + (F.look || 0) * s, cy = -h * .02; let g = x.createRadialGradient(cx, cy + ry * .45, ry * .1, cx, cy, ry * 1.08);
          x.fillStyle = css(mix(ir, '#0c0403', .82)); x.beginPath(); x.ellipse(cx, cy, rx + 5, ry + 5, 0, 0, TAU); x.fill(); g.addColorStop(0, css(mix(ir, '#ffd88a', .62))); g.addColorStop(.45, css(mix(ir, '#ff9a3a', .16))); g.addColorStop(1, css(mix(ir, '#1a0806', .5))); x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, TAU); x.fill();
          /* 홍채 결 */ x.save(); x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, TAU); x.clip(); x.strokeStyle = css(mix(ir, '#ffe6b0', .7), .28); x.lineWidth = 3; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + .1; x.beginPath(); x.moveTo(cx + Math.cos(a) * rx * .5, cy + Math.sin(a) * ry * .5); x.lineTo(cx + Math.cos(a) * rx * .88, cy + Math.sin(a) * ry * .88); x.stroke(); } const t = x.createLinearGradient(0, cy - ry, 0, cy + ry * .3); t.addColorStop(0, 'rgba(18,6,4,.78)'); t.addColorStop(1, 'rgba(18,6,4,0)'); x.fillStyle = t; x.fillRect(cx - rx, cy - ry, rx * 2, ry * 2); x.restore();
          x.fillStyle = '#120605'; x.beginPath(); x.ellipse(cx, cy, rx * .5, ry * .52, 0, 0, TAU); x.fill();
          /* 눈꺼풀 그늘과 반짝임 */ g = x.createLinearGradient(0, -h, 0, -h * .15); g.addColorStop(0, 'rgba(70,28,30,.55)'); g.addColorStop(1, 'rgba(70,28,30,0)'); x.fillStyle = g; x.fillRect(-w * 1.2, -h * 1.1, w * 2.4, h); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(cx - rx * .34 * s, cy - ry * .4, rx * .34, ry * .27, -.3 * s, 0, TAU); x.fill(); x.globalAlpha = .9; x.beginPath(); x.ellipse(cx + rx * .4 * s, cy + ry * .42, rx * .15, ry * .12, 0, 0, TAU); x.fill(); x.globalAlpha = 1; x.restore();
          /* 속눈썹: 가운데가 두꺼운 먹선 */ x.fillStyle = x.strokeStyle = css(line); const k = F.lash || 1; x.beginPath(); x.moveTo(-w - 3, h * .3); x.bezierCurveTo(-w * 1.02, -h * .8, -w * .44, -h * 1.05 - 9 * k, w * .1, -h - 9 * k); x.bezierCurveTo(w * .7, -h - 8 * k, w * 1.06, -h * .56, w + 9 * k, -h * .02); x.bezierCurveTo(w * .92, -h * .34, w * .6, -h * .82, w * .06, -h * .86); x.bezierCurveTo(-w * .4, -h * .88, -w * .84, -h * .6, -w - 3, h * .3); x.fill();
          if (F.wing) for (const [a, b, l] of [[.99, -.1, 1], [.84, -.52, .85], [.6, -.8, .6]]) { x.lineWidth = 9; x.beginPath(); x.moveTo(w * a, h * b); x.quadraticCurveTo(w * a + 10 * l, h * b - 3, w * a + 20 * l * F.wing, h * b - 17 * l * F.wing); x.stroke(); }
          x.lineWidth = 4.5; x.strokeStyle = css(mix(sk, '#5a1d10', .72)); x.beginPath(); x.moveTo(w * .84, h * .62); x.bezierCurveTo(w * .5, h * 1.08, -w * .3, h * 1.12, -w * .72, h * .8); x.stroke(); x.lineWidth = 5; x.strokeStyle = css(mix(sk, '#6a2414', .62), .8); x.beginPath(); x.moveTo(-w * .7, -h * 1.12 - 6); x.quadraticCurveTo(w * .1, -h * 1.42 - 6, w * .9, -h * .92 - 4); x.stroke();
        } else { x.strokeStyle = css(line); x.lineWidth = 12; x.beginPath(); x.moveTo(-w, h * .1); x.quadraticCurveTo(0, h * .82, w, h * .06); x.stroke(); if (F.wing) { x.lineWidth = 7; x.beginPath(); x.moveTo(w * .8, h * .3); x.lineTo(w + 12, h * .42); x.stroke(); } }
        x.restore();
        /* 눈썹: 안쪽이 굵고 바깥으로 가늘어진다 */ x.save(); x.translate(X(s * F.ex), Y(F.ey + F.by)); x.scale(s, 1); x.rotate(F.br ?? -.12); const bw = F.bw * U, bt = F.bt * U; x.fillStyle = css(brow); x.beginPath(); x.moveTo(-bw, bt * .35); x.quadraticCurveTo(-bw * 1.04, -bt * .6, -bw * .8, -bt * .62); x.quadraticCurveTo(bw * .2, -bt * 1.75, bw, -bt * .1); x.quadraticCurveTo(bw * .2, -bt * .35, -bw * .82, bt * .62); x.closePath(); x.fill(); x.restore();
        /* 주근깨와 무늬 */ if (F.freck) for (const [a, b, r] of [[.092, -.03, 4.4], [.108, -.045, 5], [.125, -.032, 4.2], [.1, -.06, 3.8], [.118, -.062, 4.4], [.137, -.049, 3.8], [.081, -.047, 3.6]]) { x.fillStyle = css('#a8431f', .72); x.beginPath(); x.arc(X(s * a), Y(b), r, 0, TAU); x.fill(); }
        if (L.mark) { x.strokeStyle = x.fillStyle = css(L.mark, .92); x.lineWidth = 11; if (L.mk === 1) for (const d of [0, 1]) { x.beginPath(); x.moveTo(X(s * (.098 - d * .002)), Y(-.044 - d * .019)); x.lineTo(X(s * (.142 - d * .012)), Y(-.036 - d * .023)); x.stroke(); } if (L.mk === 2) { x.beginPath(); x.moveTo(X(s * .105), Y(-.03)); x.lineTo(X(s * .1), Y(-.078)); x.stroke(); } if (L.mk === 3) for (const d of [0, 1, 2]) { x.beginPath(); x.arc(X(s * (.092 + d * .019)), Y(-.05 + (d === 1 ? .009 : 0)), 7, 0, TAU); x.fill(); } }
      }
      if (L.mark && L.mk === 4) { x.fillStyle = css(L.mark, .95); for (const d of [0, 1, 2]) { x.beginPath(); x.ellipse(X(0), Y(.062 + d * .02), 8 - d, 11 - d * 1.4, 0, 0, TAU); x.fill(); } }
      /* 코: 끝의 그늘과 밝은 점 */ G(X(0), Y(-.046), 24, mix(sk, '#b0402a', .65), .6, .5); G(X(-.004), Y(-.028), 13, '#fff2dc', .7);
      const my = Y(F.my), mw = F.mw * U, mh = F.mh * U; x.strokeStyle = css(line); x.lineWidth = 7;
      if (mh > 12) { /* 활짝 웃는 입 */ const m = () => { x.beginPath(); x.moveTo(X(0) - mw, my - 6); x.bezierCurveTo(X(0) - mw * .5, my + 7, X(0) + mw * .5, my + 7, X(0) + mw, my - 6); x.bezierCurveTo(X(0) + mw * .92, my + mh * .82, X(0) + mw * .45, my + mh, X(0), my + mh); x.bezierCurveTo(X(0) - mw * .45, my + mh, X(0) - mw * .92, my + mh * .82, X(0) - mw, my - 6); x.closePath(); }; m(); x.save(); x.clip(); x.fillStyle = css('#6d1d1a'); x.fillRect(0, 0, S, S); x.fillStyle = css('#e4685e'); x.beginPath(); x.ellipse(X(0), my + mh * 1.02, mw * .62, mh * .42, 0, 0, TAU); x.fill(); x.fillStyle = '#fffdf4'; x.beginPath(); x.moveTo(X(0) - mw, my - 14); x.lineTo(X(0) + mw, my - 14); x.lineTo(X(0) + mw * .86, my + mh * .2); x.quadraticCurveTo(X(0), my + mh * .36, X(0) - mw * .86, my + mh * .2); x.fill(); x.restore(); m(); x.stroke(); x.lineWidth = 6; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(X(0) + s * (mw - 1), my - 5); x.quadraticCurveTo(X(0) + s * (mw + 7), my - 9, X(0) + s * (mw + 8), my - 15); x.stroke(); } }
      else { if (F.lip) { x.fillStyle = css(F.lip, .85); x.beginPath(); x.moveTo(X(0) - mw * .72, my - 1); x.quadraticCurveTo(X(0) - mw * .28, my - 13, X(0), my - 7); x.quadraticCurveTo(X(0) + mw * .28, my - 13, X(0) + mw * .72, my - 1); x.quadraticCurveTo(X(0), my + 27, X(0) - mw * .72, my - 1); x.fill(); G(X(0), my + 11, 15, '#ffffff', .4, .4); } x.lineWidth = 6.5; x.beginPath(); x.moveTo(X(0) - mw, my - 6); x.quadraticCurveTo(X(0), my + 11, X(0) + mw, my - 6); x.stroke(); }
      G(X(0), my + mh + 20, 30, mix(sk, '#a03a22', .6), .32, .32); x.restore();
    }
    const gl = R.gl; gl.activeTexture(gl.TEXTURE4); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const t = R.tex2(cv, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.activeTexture(gl.TEXTURE0); cv.width = cv.height = 1; this.faces.set(id, t); return t;
  }
};
if (Skin.toon) {
  const born = newHuman, draw = drawModel; newHuman = function (L, wp, tier = 0) {
    const T = L.bk && Skin.on && Folk.tpl.get(L.bk); if (!T) { if (L.bk) Folk.load(L.bk); return born(L, wp, tier); }
    const k = 'F' + [L.bk, wp, tier]; if (!TPL.has(k)) TPL.set(k, lodBuild(() => Folk.frame(L, T, wp, tier))); const m = spawnModel(TPL.get(k)); m.kind = 'human'; m.size = 1; m.h = T.D.h; m.atk = m.hit = 0; m.wp = wp; m.cp = true; m.K = T.K; m.nb = rand(1, 4); m.o.ft = Folk.face(L.bk, L); m.folk = T; for (const q of ['wp', 'wp2']) if (m.by[q]) m.by[q].s = [.86, .86, .86];
    const pal = new Float32Array(16 * Skin.MAXB); m.fk = { pal, n: T.bones.map(b => m.by[b]), v: T.bones.map((_, i) => pal.subarray(i * 16, i * 16 + 16)) }; return m;
  };
  drawModel = function (m, x, y, z, ry, s, shadow = true, lo = false) {
    draw(m, x, y, z, ry, s, shadow, lo); if (!m.folk) return; const T = m.folk, k = m.fk; for (let i = 0; i < k.n.length; i++) M4.mul(k.v[i], k.n[i].w, T.inv[i]); R.draw(lo || !R.post ? T.lo : T.hi, m.by.body.w, m.o, 4, shadow); R.items[R.n - 1].pal = k.pal;
  };
}
