'use strict';
/* 턴제 전투. 순발력이 높을수록 차례가 자주 온다 */
const Battle = {
  on: false, bond: 0, fx: [], stop: 0, slow: 0, foc: null, le: null, units: [], waits: [], cam: { eye: [0, 5, 12], at: [0, 1, 0], fov: 1, shift: 0, sh: 13 }, shake: 0, zoom: 0,
  /** 충격파·참격·돌기둥 등 타격 연출용 메시 (한 번만 만든다) */
  meshes() {
    if (this.ms) return; const ring = new Geo(), n = 36; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, p = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r]; ring.quad(p(a, .78, .02), p(b, .78, .02), p(b, 1, .1), p(a, 1, .1), '#fff1d0', -1); }
    const arc = new Geo(); for (let i = 0; i < 22; i++) { const a = -1.5 + i / 22 * 3, b = a + 3 / 22, w = t => .3 * Math.cos(t * 1.03), p = (t, k) => [Math.sin(t) * (1 - k), Math.cos(t) * (1 - k) * .92, 0]; arc.quad(p(a, 0), p(b, 0), p(b, w(b)), p(a, w(a)), '#fff3dc', -1); }
    this.ms = { ring: ring.mesh(), arc: arc.mesh() };
    const M = fn => { const g = new Geo(); fn(g); return g.mesh(); }, SM = LAY.smooth; this.ms.arrow = M(g => { g.cyl([0, 0, -.45], [0, 0, .35], .013, .013, '#8a6a42', 6, SM); g.cyl([0, 0, .33], [0, 0, .5], .04, 0, '#d8dadc', 6, SM); for (let i = 0; i < 3; i++) { const a = i * 2.1; g.quad([0, 0, -.45], [Math.cos(a) * .06, Math.sin(a) * .06, -.47], [Math.cos(a) * .05, Math.sin(a) * .05, -.32], [0, 0, -.28], '#e6dcc0', SM); } }); this.ms.stone = M(g => Prop.rock(g, seeded(4), '#8f8a82', .14)); this.ms.orb = M(g => { g.ball([0, 0, 0], .13, '#c8fff0', 12, -1); g.ball([0, 0, -.12], [.09, .09, .2], '#5fd0b8', 10, -.9); }); this.ms.ball = M(g => { g.ball([0, 0, 0], .17, '#ffe0a0', 12, -1); g.ball([0, 0, -.14], [.15, .15, .28], '#ff7a28', 10, -1); }); this.ms.shard = M(g => { g.cyl([0, 0, -.35], [0, 0, .1], 0, .07, '#bfeafa', 5, -.5); g.cyl([0, 0, .1], [0, 0, .32], .07, 0, '#eefbff', 5, -.6); }); this.ms.bolt = M(g => { const r = seeded(6); let p = [0, 9, 0]; for (let i = 0; i < 11; i++) { const q = [i === 10 ? 0 : r(-.55, .55), 9 - (i + 1) * .82, i === 10 ? 0 : r(-.3, .3)]; g.cyl(p, q, .085, .07, '#fff8d0', 5, -1); if (i % 3 === 1) g.cyl(q, [q[0] + r(-1, 1), q[1] - .9, q[2] + r(-.5, .5)], .04, .005, '#ffe9a0', 4, -1); p = q; } });
    for (let i = 0; i < 5; i++) this.ms['boom' + i] = M(g => weaponGeo('boomerang', i)); for (const e in ELEM) { const g = new Geo(), r = seeded(9), c = { leaf: ['#5d7a2c', '#c0d060'], rock: ['#5f4a38', '#a08a6a'], fire: ['#ff5a1a', '#ffd070'], ice: ['#6fb8dc', '#e8faff'] }[e], k = e === 'fire' ? -1 : e === 'ice' ? -.45 : 0; for (let i = 0; i < 11; i++) { const a = r(TAU), d = r(.1, .75), h = r(.7, 1.7) * (1 - d * .45), x = Math.cos(a) * d, z = Math.sin(a) * d; g.cyl([x, -.3, z], [x * 1.7, h, z * 1.7], r(.12, .24), 0, mix(c[0], c[1], r(1)), 5, k); } this.ms[e] = g.mesh(); }
  },
  effect(k, p, s, life, ry = 0, rz = 0, up = false) { this.fx.push({ k, p: [...p], s, t: 0, l: life, ry, rz, up, m: M4.id(), o: { ph: 0, amp: 0, r: 0, g: 0, b: 0, a: 1 } }); if (this.fx.length > 30) this.fx.shift(); },
  gain(v) { this.bond = clamp(this.bond + v, 0, 100); UI.bond(this.bond); },
  wait(s) { return new Promise(r => this.waits.push({ t: s, r })); },
  /** 시간에 따라 fn(0~1)을 호출하는 연출 도우미 */
  tween(s, fn) { return new Promise(r => this.waits.push({ t: s, d: s, fn, r })); },
  unit(o) { return { buf: {}, burn: 0, stun: 0, guard: false, en: 2, ct: 0, pos: [0, 0, 0], home: [0, 0, 0], ry: 0, sc: 1, ...o }; },
  dinoUnit(d, foe, lord) { const st = dinoStat(d), s = SP[d.sp]; if (lord) { st.hp = Math.round(st.hp * 2.3); st.atk = Math.round(st.atk * 1.08); d.hp = st.hp; } return this.unit({ d, sp: d.sp, foe, lord, n: (lord ? '빛을 삼킨 ' : '') + dinoName(d), lv: d.lv, e: s.e, st, hp: Math.min(d.hp, st.hp), sk: dinoSkills(d), m: newDino(d.sp), sc: Math.min(s.s, 1.3) * (lord ? 1.35 : 1) * .92 }); },
  begin(foes, lord) {
    const p = Game.p, h = HERO[p.hero]; World.buildArena(); World.battle = true; this.on = true; this.lord = lord; this.done = null; this.t = 0; this.fled = false; this.tamed = []; this.fast = !!p.opt.fast; this.last = null; this.bond = 0; this.fx.length = 0; this.stop = this.slow = 0; this.foc = null; this.le = null; this.meshes(); FX.glow = World.id !== 'snow';
    const wp = weaponOf(p), wt = WTYPE[wp.k]; this.pj = []; const A = []; if (p.hp > 0) A.push(this.unit({ hero: true, n: p.name, lv: p.lv, e: 'leaf', st: heroStat(p), hp: p.hp, sk: heroSkills(p), m: newHuman(h.look, wp.k, wp.tier), wt, wp, sc: 1.05, cut: p.hero === 0 ? .9 : 1, crit: (p.hero === 1 ? .1 : 0) + (wt.crit || 0), eva: p.hero === 4 ? .08 : 0 }));
    for (const d of p.team.filter(d => d.hp > 0 && !d.rest).slice(0, 3)) A.push(this.dinoUnit(d, false)); const E = foes.map((d, i) => this.dinoUnit(d, true, lord && i === 0));
    /* 세로 화면에서는 좌우를 좁히고 앞뒤로 엇갈려 세워 모두 화면에 들어오게 한다 */
    const tall = R.W < R.H, /* 키 큰 우리 편을 바깥 자리로 보내 상대와 주인공을 가리지 않게 한다 */ hgt = u => u.hero ? 0 : (u.m.h || 1) * u.sc / (u.m.size || 1), row = (a, dir) => { const G = [, , [0, 1], [1, 0, 2], [1, 3, 0, 2]][a.length]; if (dir < 0 || !G) return a; const [h, ...T] = [...a].sort((p, q) => hgt(p) - hgt(q)), O = []; [h, ...T.reverse()].forEach((u, i) => { O[G[i]] = u; }); return O; }, lay = (a, z, dir) => row(a, dir).forEach((u, i) => { const x = (i - (a.length - 1) / 2) * (tall ? 1.3 : 1.7); u.home = [x, 0, z + (i % 2 ? (tall ? 1.9 : 1.1) : -.45) * dir]; u.pos = [...u.home]; u.ry = dir > 0 ? PI : 0; u.ct = rand(20) + 1000 / (12 + u.st.spd); });
    if (lord) { E.splice(1, 0, E.shift()); } lay(A, 2.5, 1); lay(E, -2.3, -1); this.units = [...A, ...E]; for (const u of this.units) u.pos[1] = arenaH(u.home[0], u.home[2]);
    for (const u of E) { p.dex[u.sp] = Math.max(p.dex[u.sp] || 0, 1); } UI.battleOpen(this); Snd.mood = (lord ? 'l_' : 'b_') + World.id; Snd.play('start'); this.tween(1, q => { for (const u of E) u.m.roar = Math.sin(q * PI) * .8; });
    this.run().catch(e => { console.error('[battle]', e); this.finish('flee'); });
  },
  alive(foe) { return this.units.filter(u => u.foe === foe && u.hp > 0 || !u.foe && !foe && u.hp > 0); },
  A() { return this.units.filter(u => !u.foe && u.hp > 0); }, E() { return this.units.filter(u => u.foe && u.hp > 0 && !u.gone); },
  live() { return this.units.filter(u => u.hp > 0 && !u.gone); },
  gap(u) { return 1000 / (12 + u.st.spd * (u.buf.spd ? u.buf.spd.v : 1)); },
  /** 앞으로의 차례를 미리 계산해 화면 위에 보여준다 */
  order(n = 5) { const a = this.live().map(u => ({ u, c: u.ct })), o = []; while (o.length < n && a.length) { let b = a[0]; for (const x of a) if (x.c < b.c) b = x; o.push(b.u); b.c += this.gap(b.u); } return o; },
  async run() {
    await this.wait(.9);
    while (this.A().length && this.E().length && !this.fled) {
      const u = this.order(1)[0], c = u.ct; for (const x of this.live()) x.ct -= c; UI.battleOrder(this.order());
      u.guard = false; u.en = Math.min(5, u.en + 1); for (const k in u.buf) if (--u.buf[k].t < 0) delete u.buf[k]; this.act = u; UI.battleTags();
      if (u.burn > 0) { u.burn--; FX.burst([u.pos[0], u.pos[1] + .8, u.pos[2]], '#ff7a2a', 10, 1.5, .2, 2); this.hurt(u, Math.max(1, Math.round(u.st.hp * .06)), { tag: '화상' }); await this.wait(.45); if (u.hp <= 0) { u.ct = this.gap(u); continue; } }
      if (u.stun > 0) { u.stun--; UI.pop(u, '움직일 수 없다', 'sub'); await this.wait(.6); u.ct = this.gap(u); continue; }
      const a = u.foe ? this.ai(u) : (Game.p.opt.auto ? (this.bond >= 100 ? { k: 'union', tg: this.E().reduce((a, b) => a.hp > b.hp ? a : b) } : this.ai(u)) : await UI.battleCommand(u)); await this.exec(u, a); this.act = null; u.ct = this.gap(u); await this.wait(.18);
    }
    await this.wait(.5); await this.finish(this.fled ? 'flee' : this.A().length ? 'win' : 'lose');
  },
  ai(u) {
    const foes = u.foe ? this.A() : this.E(), pals = u.foe ? this.E() : this.A(), can = u.sk.filter(k => SKILLS[k].cost <= u.en);
    const low = pals.reduce((a, b) => a + b.hp / b.st.hp, 0) / pals.length; for (const k of can) { const s = SKILLS[k]; if (s.heal && low < .62) return { k }; if (s.buff && u.en >= 4 && Math.random() < .4 && !Object.keys(s.buff).some(b => u.buf[b])) return { k }; }
    const atk = can.filter(k => SKILLS[k].pw && (SKILLS[k].t !== 'all' || foes.length > 1)); const tg = u.foe ? (Math.random() < .6 ? pick(foes) : foes.reduce((a, b) => a.hp < b.hp ? a : b)) : foes.reduce((a, b) => a.hp / elemMul(u.e, a.e) < b.hp / elemMul(u.e, b.e) ? a : b);
    if (atk.length && Math.random() < (u.foe ? .5 : .85)) return { k: pick(atk), tg }; return { k: 'atk', tg };
  },
  hurt(u, v, o = {}) { u.hp = Math.max(0, u.hp - v); u.m.hit = 1; UI.pop(u, (o.tag ? o.tag + ' ' : '') + v, o.crit ? 'crit' : u.foe ? '' : 'bad'); if (u.hp <= 0) { this.fall(u); if (u.foe && !this.E().length) this.slow = .7; } UI.battleTags(); },
  fall(u) { u.burn = u.stun = 0; u.buf = {}; this.tween(.7, t => u.m.dead = smooth(0, 1, t)).then(() => this.wait(.4)).then(() => this.tween(.6, t => u.m.o.a = u.foe ? 1 - t : 1)).then(() => { if (u.foe) u.gone = true; }); },
  heal(u, v) { const b = u.hp; u.hp = Math.min(u.st.hp, u.hp + Math.round(v)); FX.rise([u.pos[0], u.pos[1] + .2, u.pos[2]], '#8fe07a', 16); UI.pop(u, '+' + (u.hp - b), 'heal'); },
  async strike(u, t, pw, s = {}) {
    const d = calcDamage(u, t, pw * (s.tm || 1), s); if (d.miss && !s.sure) { UI.pop(t, '빗나감', 'sub'); Snd.play('miss'); return; }
    if (d.miss) d.v = Math.round(u.st.atk * pw); const c = ELEM[s.el || u.e].c, q = [t.pos[0], t.pos[1] + .8 * t.sc, t.pos[2]]; if (!s.far) this.effect('arc', q, .95 + t.sc * .45, .22, this.ang || 0, rand(-1.2, 1.2)); this.effect('ring', [t.pos[0], t.pos[1] + .06, t.pos[2]], 1.5 * t.sc, .4); if (s.pw && !s.hits) this.effect(s.el || u.e, t.pos, .8 + t.sc * .35, .6, rand(TAU), 0, true); this.stop = d.crit || s.tm > 1.2 ? .13 : .07; R.flash = d.crit ? .28 : .07; if (!u.foe) this.gain(s.tm > 1.2 ? 16 : s.tm > 1 ? 10 : 6); else this.gain(4); if (!t.foe && t.gd) d.v = Math.max(1, Math.round(d.v * t.gd)); FX.burst([t.pos[0], t.pos[1] + .9 * t.sc, t.pos[2]], d.crit ? '#fff2a8' : s.pw ? c : '#ffffff', d.crit ? 34 : 20, d.crit ? 6 : 4.2, .17); Snd.play(d.crit ? 'crit' : 'hit'); UI.buzz(d.crit ? 40 : t.foe ? 14 : 26); if (!t.hero && Math.random() < .5) Snd.play(t.sc > 1 ? 'growl' : 'chirp', .5); this.shake = Math.max(this.shake, d.crit ? .6 : .26); if (d.e > 1) UI.pop(t, '효과 굉장', 'sub', .35); this.hurt(t, d.v, d);
    if (t.hp > 0) { if (s.burn && Math.random() < s.burn) { t.burn = 3; UI.pop(t, '화상', 'sub', .5); } if (s.stun && Math.random() < s.stun * (t.lord ? .35 : 1)) { t.stun = 1; UI.pop(t, '기절', 'sub', .5); } if (s.slow && Math.random() < s.slow) { t.buf.spd = { v: .7, t: 3 }; UI.pop(t, '느려짐', 'sub', .5); } }
  },
  async exec(u, a) {
    const T = u.foe ? this.A() : this.E(), P = u.foe ? this.E() : this.A(); if (!T.length) return; let s = SKILLS[a.k]; if (a.tg && a.tg.hp <= 0) a.tg = T[0];
    if (a.k === 'atk' || (s && s.t === 'one')) {
      const t = a.tg || T[0]; if (s) { u.en -= s.cost; UI.banner(s.n, ELEM[s.el || u.e].c); Snd.play(s.far || s.el ? 'cast' : 'buff'); FX.rise(u.pos, ELEM[s.el || u.e].c, 14); if (!u.hero) this.tween(.5, q => { u.m.roar = Math.sin(q * PI); }).then(() => { u.m.roar = 0; }); await this.wait(.35); }
      const W = u.wt && !s ? u.wt : null, far = s ? s.far || (s.el ? 'magic' : u.wt && u.wt.far && a.k.startsWith('w_') ? u.wt.far : 0) : W && W.far; if (far) return this.shoot(u, t, a.k, s, W, far);
      const dx = t.pos[0] - u.home[0], dz = t.pos[2] - u.home[2], L = Math.hypot(dx, dz) || 1, k = Math.max(0, L - (.8 + .6 * (t.sc + u.sc) / 2)) / L, x1 = u.home[0] + dx * k, z1 = u.home[2] + dz * k, ry = u.ry, r1 = Math.atan2(dx, dz); u.mv = 1; this.foc = { u, t }; const tm = this.timing(u, t);
      await this.tween(.34, q => { u.pos[0] = lerp(u.home[0], x1, q * q); u.pos[2] = lerp(u.home[2], z1, q * q); u.ry = r1; }); u.mv = 0; const g = await tm, S = { ...(W ? { pierce: W.pierce, stun: W.stun } : s), tm: u.foe ? 1 : g, pw: s ? s.pw : 0 }, HN = s && s.hits || W && W.hits || 1; t.gd = u.foe ? g : 1;
      for (let i = 0; i < HN && t.hp > 0; i++) { const w = this.tween(HN > 1 ? .24 : .32, q => { u.m.atk = .3 + q * .7; }); await this.wait(HN > 1 ? .09 : .14); Snd.play(u.hero ? 'slash' : 'miss', .5); await this.strike(u, t, s ? s.pw : W ? W.pw : 1, S); await w; } u.m.atk = 0; t.gd = 0; u.mv = 1; this.foc = null;
      await this.tween(.26, q => { u.pos[0] = lerp(x1, u.home[0], q); u.pos[2] = lerp(z1, u.home[2], q); }); u.mv = 0; u.ry = ry;
    } else if (s) {
      u.en -= s.cost; UI.banner(s.n, ELEM[s.el || u.e].c); Snd.play(s.heal ? 'heal' : s.buff ? 'buff' : 'cast'); FX.rise(u.pos, ELEM[u.e].c, 24); await this.tween(.45, q => u.m.atk = q); u.m.atk = 0;
      if (s.t === 'all') { this.foc = { u, t: T[T.length >> 1], w: 1 }; const g = await this.timing(u, T[T.length >> 1]); for (const t of T) t.gd = u.foe ? g : 1; s = { ...s, tm: u.foe ? 1 : g }; s.far = 1; const col = C(ELEM[s.el || u.e].c).map(v => Math.pow(v, 1 / 2.2)); if (a.k === 'w_bow') this.rain('arrow', T, 22); if (a.k === 'm_ice') { Snd.play('ice'); this.rain('shard', T, 26); } if (a.k === 'w_boomerang') { Snd.play('boom'); this.sweep(u, T); } for (let i = 0; i < 46; i++) { const t = T[i % T.length], l = rand(.3, .55); FX.emit(u.pos[0], u.pos[1] + 1, u.pos[2], (t.pos[0] - u.pos[0] + rand(-1, 1)) / l, rand(-.5, 2.5), (t.pos[2] - u.pos[2] + rand(-1, 1)) / l, col, rand(.15, .4), l, -3); } await this.wait(.35); this.shake = .3; if (a.k === 'w_club' || a.k === 'quake') Snd.play('stomp', 1.4); for (let i = 0; i < (s.hits || 1); i++) { for (const t of T) if (t.hp > 0) await this.strike(u, t, s.pw, s); if (s.hits) await this.wait(.42); } await this.wait(.4); this.foc = null; for (const t of T) t.gd = 0; }
      else { const g = s.t === 'self' ? [u] : P; for (const t of g) { if (s.heal) this.heal(t, t.st.hp * s.heal); if (s.buff) for (const k in s.buff) { t.buf[k] = { v: s.buff[k], t: s.turns }; UI.pop(t, k === 'atk' ? '공격 상승' : '방어 상승', 'heal'); FX.rise(t.pos, k === 'atk' ? '#ffb03a' : '#7fb8ff', 12); } } await this.wait(.45); }
    } else if (a.k === 'guard') { u.guard = true; u.en = Math.min(5, u.en + 1); UI.pop(u, '방어', 'sub'); Snd.play('buff'); FX.rise(u.pos, '#9cc0dc', 10); await this.wait(.4); }
    else if (a.k === 'union') await this.union(u, a);
    else if (a.k === 'item') { const it = ITEMS[a.it]; if (it && Game.p.bag[a.it] > 0) { Game.p.bag[a.it]--; Snd.play('heal'); if (it.rev) { a.tg.hp = Math.round(a.tg.st.hp * it.rev); a.tg.m.dead = 0; a.tg.m.o.a = 1; a.tg.ct = this.gap(a.tg); UI.pop(a.tg, '일어났다!', 'heal'); } else this.heal(a.tg, it.heal); } await this.wait(.5); }
    else if (a.k === 'tame') await this.tame(u, a);
    else if (a.k === 'flee') { const sp = this.A().reduce((q, x) => q + x.st.spd, 0) / this.A().length, es = this.E().reduce((q, x) => q + x.st.spd, 0) / this.E().length; if (!this.lord && Math.random() < clamp(.6 + (sp - es) / 60, .35, .95)) { this.fled = true; UI.banner('무사히 도망쳤다', '#3f7a6a'); } else { UI.banner('도망칠 수 없다!', '#8a3b2a'); Snd.play('fail'); } await this.wait(.6); }
    UI.battleTags();
  },
  /** 날아가는 물체. path(q)는 0~1에 따른 위치, 바라보는 방향은 움직임에서 구한다 */
  fly(k, sec, path, o = {}) { const f = { k, path, q: 0, s: o.s || 1, spin: o.spin || 0, p: path(0), m: M4.id(), o: { ph: 0, amp: 0, r: 0, g: 0, b: 0, a: 1 }, tr: o.tr }; this.pj.push(f); return this.tween(sec, q => { f.q = q; }).then(() => { this.pj.splice(this.pj.indexOf(f), 1); }); },
  hand(u) { return [u.pos[0] + Math.sin(u.ry) * .5, u.pos[1] + 1.25 * u.sc, u.pos[2] + Math.cos(u.ry) * .5]; }, mid(t) { return [t.pos[0], t.pos[1] + .75 * t.sc, t.pos[2]]; },
  arc(A, B, h) { return q => [lerp(A[0], B[0], q), lerp(A[1], B[1], q) + Math.sin(q * PI) * h, lerp(A[2], B[2], q)]; },
  /** 활·돌팔매·부메랑·마법처럼 제자리에서 날려 보내는 공격 */
  async shoot(u, t, key, s, W, far) {
    const T = u.foe ? this.A() : this.E(), ry = u.ry, S0 = { ...(W ? { pierce: W.pierce, stun: W.stun } : s), far: 1, pw: s ? s.pw : 0 }, pw = s ? s.pw : W.pw, el = s && s.el; this.foc = { u, t, w: 1 }; u.ry = Math.atan2(t.pos[0] - u.pos[0], t.pos[2] - u.pos[2]); const tm = this.timing(u, t); this.tween(.3, q => { u.m.atk = q * .42; }); const g = await tm, S = { ...S0, tm: u.foe ? 1 : g }; for (const x of T) x.gd = u.foe ? g : 1;
    const n = s && s.hits || 1; for (let i = 0; i < n; i++) {
      if (t.hp <= 0) break; const w = this.tween(.36, q => { u.m.atk = .42 + q * .58; }); await this.wait(.09); const A = this.hand(u), B = this.mid(t);
      if (far === 'boom') { Snd.play('boom', .8); await this.sweep(u, W && W.sweep ? T : [t], async x => this.strike(u, x, pw, S)); }
      else if (key === 'm_bolt') { Snd.play('bolt'); for (let k = 0; k < 3; k++) { this.bolt(t); await this.wait(.07); } R.flash = .5; this.shake = .7; await this.strike(u, t, pw, S); }
      else { const k = { arrow: 'arrow', stone: 'stone', orb: 'orb', magic: el === 'fire' ? 'ball' : 'orb', fire: 'ball' }[far] || 'orb'; Snd.play(k === 'arrow' || k === 'stone' ? 'shoot' : k === 'ball' ? 'fire' : 'cast', .8); await this.fly(k, k === 'arrow' ? .17 : .3, this.arc(A, B, k === 'arrow' ? .15 : k === 'stone' ? .7 : .4), { s: k === 'ball' ? 1.5 : 1, spin: k === 'stone' ? 14 : 0, tr: k === 'ball' ? '#ff7a28' : k === 'orb' ? '#8fe0d0' : 0 }); if (k === 'ball') { FX.burst(B, '#ff8a2a', 34, 4.5, .3, 2); this.shake = .5; } await this.strike(u, t, pw, S); }
      await w; if (n > 1) u.m.atk = .42;
    } u.m.atk = 0; for (const x of T) x.gd = 0; await this.wait(.16); this.foc = null; u.ry = ry;
  },
  /** 부메랑: 적들을 훑고 손으로 되돌아온다 */
  async sweep(u, T, hit) { const A = this.hand(u), L = [...T].sort((a, b) => a.pos[0] - b.pos[0]), x0 = L[0].pos[0] - 1.2, x1 = L[L.length - 1].pos[0] + 1.2, z = L.reduce((a, b) => a + b.pos[2], 0) / L.length, P = [[...A], [x0, 1.1, z], [(x0 + x1) / 2, 1, z - .4], [x1, 1.1, z], [...A]].map(p => [...p, .1, .1]), cv = Geo.curve(P, 8), f = this.fly('boom', hit ? .8 : .95, q => { const i = q * (cv.length - 1), a = cv[i | 0], b = cv[Math.min(cv.length - 1, (i | 0) + 1)], k = i % 1; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }, { spin: 24, s: 1.5 }); if (hit) { await this.wait(.2); for (const t of L) { if (t.hp > 0) await hit(t); await this.wait(.4 / L.length); } } await f; },
  rain(k, T, n) { for (let i = 0; i < n; i++) { const t = T[i % T.length], x = t.pos[0] + rand(-.8, .8), z = t.pos[2] + rand(-.7, .7); this.wait(i * .022).then(() => this.fly(k, .26, q => [x + (1 - q) * 1.2, lerp(6.5, .15, q), z + (1 - q) * 1.6], { s: k === 'shard' ? rand(.7, 1.3) : 1 })); } },
  bolt(t) { const B = [t.pos[0], 0, t.pos[2]]; this.effect('bolt', B, 1, .16, rand(TAU)); this.effect('ring', [B[0], .08, B[2]], 2.4, .35); },
  /** 박자 고리: 맞춰 누르면 아군 공격은 강해지고, 적의 공격은 막아낸다 */
  timing(u, t) { if (Game.p.opt.auto || Game.p.opt.notime) return this.wait(.3).then(() => 1); return UI.ring(t, !!u.foe).then(q => { const v = u.foe ? [1, .72, .4][q] : [1, 1.15, 1.35][q]; if (u.foe && q) { t.m.guard = 1; setTimeout(() => { t.m.guard = 0; }, 700); if (q === 2) this.gain(12); } return v; }); },
  /** 합동 공격: 유대가 가득 차면 아군 모두가 한꺼번에 달려든다 */
  async union(u, a) {
    this.bond = 0; UI.bond(0); const P = this.A(); let t = a.tg; UI.banner('합동 공격', '#8f4a30'); Snd.play('crit'); R.flash = .4; this.foc = { u, t: u }; for (const x of P) FX.rise(x.pos, '#ffce7a', 26); await this.wait(.65);
    for (let r = 0; r < P.length; r++) { if (t.hp <= 0) t = this.E()[0]; if (!t) break; const x = P[r]; this.foc = { u: x, t }; const X = x.home[0], Z = x.home[2], tx = t.pos[0] - (t.pos[0] - X) * .2 + (r - 1.5) * .4, tz = t.pos[2] + 1.3; x.mv = 1; await this.tween(.17, q => { x.pos[0] = lerp(X, tx, q); x.pos[2] = lerp(Z, tz, q); x.pos[1] = Math.sin(q * PI) * .7; }); x.mv = 0; const w = this.tween(.24, q => x.m.atk = .35 + q * .65); await this.wait(.09); await this.strike(x, t, 1.55, { sure: 1, pw: 1, tm: 1.25 }); await w; x.m.atk = 0; this.tween(.25, q => { x.pos[0] = lerp(tx, X, q); x.pos[2] = lerp(tz, Z, q); }); }
    this.bond = 0; UI.bond(0); await this.wait(.4); this.foc = null;
  },
  async tame(u, a) {
    const t = a.tg, p = Game.p; if (!(p.bag[a.it] > 0)) return; this.foc = { u, t, w: 1 }; p.bag[a.it]--; const hpr = t.hp / t.st.hp, tm = await UI.tameBar(clamp(.5 - hpr * .3, .16, .5)); u.m.pipe = true; Snd.play('flute');
    await this.tween(1, q => { if (Math.random() < .35) FX.emit(lerp(u.pos[0], t.pos[0], q) + rand(-.2, .2), 1.3 + Math.sin(q * 9) * .35, lerp(u.pos[2], t.pos[2], q), 0, .5, 0, [1, .88, .5], .24, .7, 0); t.m.root.p[1] = Math.abs(Math.sin(q * 9)) * .14; }); u.m.pipe = false; this.foc = null;
    if (Math.random() < tameChance(t.sp, t.lv, hpr, p.lv, a.it, tm, (p.hero === 2 ? 1.25 : 1) * (u.wt && u.wt.tame || 1))) { t.hp = Math.max(1, t.hp); t.gone = true; FX.burst([t.pos[0], t.pos[1] + .8, t.pos[2]], '#ffe08a', 40, 3.5, .26, -1); Snd.play('tame'); t.m.o.a = 0; t.d.hp = t.hp; delete t.d.wild; this.tamed.push(t); const first = p.dex[t.sp] !== 2; p.dex[t.sp] = 2; p.stats.tame++; (p.team.length < 5 ? p.team : p.ranch).push(t.d); UI.banner(`${t.n}와 친구가 되었다!`, '#c98a2c'); await this.wait(1.1); if (first) UI.toast(`도감에 ${SP[t.sp].n} 등록`); }
    else { UI.pop(t, '고개를 돌렸다', 'sub'); Snd.play('fail'); await this.wait(.6); }
  },
  async finish(res) {
    if (this.done) return; this.done = res; this.foc = null; const p = Game.p, log = { res, gold: 0, ups: [], items: [], exp: 0, tamed: this.tamed.map(u => u.sp), beat: this.units.filter(u => u.foe && (u.hp <= 0 || this.tamed.includes(u))).map(u => u.sp) }, team = this.units.filter(u => !u.foe);
    for (const u of team) { if (u.hero) p.hp = u.hp; else u.d.hp = u.hp; }
    const beat = this.units.filter(u => u.foe && (u.hp <= 0 || this.tamed.includes(u)));
    if (res === 'win') {
      p.stats.win++; const maxL = Math.max(...beat.map(u => u.lv)); for (const u of beat) { log.gold += Math.round((7 + u.lv * 4) * rand(.8, 1.3) * (u.lord ? 14 : 1)); if (Math.random() < .22) log.items.push(pick(['berry', 'reed', 'berry', 'reed', u.lv > 14 ? 'honey' : 'berry'])); } p.gold += log.gold; for (const i of log.items) p.bag[i] = (p.bag[i] || 0) + 1;
      const give = (o, n, f) => { const b = f(), l = o.lv, x = beat.reduce((q, e) => q + expFor(e.lv, o.lv) * (e.lord ? 7 : 1), 0), up = gainExp(o, x); log.exp = Math.max(log.exp, x); if (up) { const a = f(); o.hp = o.hp > 0 || o === p ? a.hp : 0; log.ups.push({ n, l, to: o.lv, a, b, hero: o === p }); if (o === p) p.free += up * 2; } }; give(p, p.name, () => heroStat(p)); for (const u of team) if (!u.hero && u.hp > 0) give(u.d, dinoName(u.d), () => dinoStat(u.d));
      if (this.lord) { const i = this.lord.i; if (!p.lords[i]) { p.lords[i] = 1; const sp = this.lord.sp, d = makeDino(sp, Math.max(5, this.lord.lv - 8)); p.dex[sp] = 2; (p.team.length < 5 ? p.team : p.ranch).push(d); log.lord = SP[sp].n; log.li = i; } }
      if (p.hero === 3) { p.hp = Math.min(heroStat(p).hp, p.hp + heroStat(p).hp * .12 | 0); for (const d of p.team) if (d.hp > 0) d.hp = Math.min(dinoStat(d).hp, Math.round(d.hp + dinoStat(d).hp * .12)); } void maxL;
      Snd.play(log.ups.length ? 'up' : 'win'); for (const u of this.A()) u.cheer = 1;
    } else if (res === 'lose') { log.lost = Math.round(p.gold * .1); p.gold -= log.lost; Snd.play('fail'); }
    p.hp = Math.max(res === 'lose' ? 0 : 1, Math.round(p.hp)); await UI.battleResult(log); this.close(); Game.afterBattle(res, log);
  },
  close() { this.on = false; this.fx.length = 0; this.pj = []; FX.glow = false; World.battle = false; this.waits.length = 0; this.units = []; UI.battleClose(); },
  update(dt) {
    let D = dt * (this.fast ? 1.9 : 1); this.t += dt; if (this.slow > 0) { this.slow -= dt; D *= .3; } if (this.stop > 0) { this.stop -= dt; D = 0; }
    for (let i = 0; i < this.waits.length; i++) { const w = this.waits[i]; w.t -= D; if (w.fn) w.fn(clamp(1 - w.t / w.d, 0, 1)); if (w.t <= 0) { this.waits.splice(i--, 1); w.r(); } }
    for (const u of this.units) if (!u.foe && u.hp > 0) { /* 공격 장면을 가리는 동료는 잠시 흐려진다 */ const F = this.foc, hid = F && !F.u.foe && F.u !== F.t && u !== F.u && u !== F.t && Math.abs(u.home[0] - F.u.home[0]) < 6; u.m.o.a = lerp(u.m.o.a, hid ? .0 : 1, 1 - Math.exp(-dt * 9)); if (u.m.o.a > .985) u.m.o.a = 1; }
    for (const u of this.units) if (!u.gone) { animate(u.m, D, u.mv || 0); if (u.cheer) u.m.root.p[1] = Math.abs(Math.sin(this.t * 5 + u.home[0])) * .16; if (u.m.o.a > .03) drawModel(u.m, u.pos[0], u.pos[1], u.pos[2], u.ry, u.sc, true, !R.post); }
    for (let i = 0; i < this.fx.length; i++) { const f = this.fx[i], q = (f.t += D) / f.l; if (q >= 1) { this.fx.splice(i--, 1); continue; } const e = 1 - Math.pow(1 - q, 3), s = f.up ? f.s : f.s * (.35 + .65 * e), y = f.up ? f.s * (q < .25 ? q / .25 : 1) : s; f.o.a = q < .4 ? 1 : 1 - (q - .4) / .6; M4.compose(f.m, f.p[0], f.p[1], f.p[2], 0, f.ry, f.rz, s, y, s); R.draw(this.ms[f.k], f.m, f.o, 0, false); }
    for (const f of this.pj || []) { const p = f.path(f.q), d = [p[0] - f.p[0], p[1] - f.p[1], p[2] - f.p[2]]; if (Math.hypot(...d) > .001) { f.yw = Math.atan2(d[0], d[2]); f.pt = -Math.atan2(d[1], Math.hypot(d[0], d[2])); } f.p = p; if (f.k === 'boom') M4.compose(f.m, p[0], p[1], p[2], this.t * f.spin, 1.57, 1.57, f.s, f.s, f.s); else M4.compose(f.m, p[0], p[1], p[2], (f.pt || 0) + this.t * f.spin, f.yw || 0, 0, f.s, f.s, f.s); const u = this.units.find(u => u.wp); R.draw(this.ms[f.k === 'boom' ? 'boom' + (u ? u.wp.tier : 0) : f.k], f.m, f.o, 5, true); if (f.tr && D) FX.emit(p[0] + rand(-.06, .06), p[1] + rand(-.06, .06), p[2], 0, .3, 0, C(f.tr).map(v => Math.pow(v, 1 / 2.2)), .2, .35); }
    /* 연출 카메라: 평소에는 어깨 너머, 공격할 때는 두 대상 쪽으로 파고든다 */
    this.shake = Math.max(0, this.shake - dt * 1.9); const port = R.W < R.H, asp = R.W / R.H || .5, c = this.cam, n = Math.max(2, this.A().length, this.E().length); c.fov = port ? 1.02 : .72; const hf = Math.atan(Math.tan(c.fov / 2) * asp), dist = Math.max(port ? 8.6 : 9.6, (n * .92 + .55) / Math.tan(hf)) + (port ? 1.2 : .9), F = this.foc, in0 = 1 - smooth(0, 1, this.t); let ax = 0, ay = port ? .75 : 1.3, az = -.1, a = (port ? .15 : .34) + in0 * .8 + Math.sin(this.t * .2) * .05, el = (port ? .5 : .4) + in0 * .12, d = dist * (1 - in0 * .3);
    if (F) { const k = F.w ? .5 : .62; ax = lerp(F.u.pos[0], F.t.pos[0], k); az = lerp(F.u.pos[2], F.t.pos[2], k); ay = .85; a = F.u === F.t ? .35 : F.w && !F.u.foe && F.u.wt ? .42 : F.u.foe ? .95 : .72; if (ax > 0) a = -a; const z = Math.max(F.u.sc * (F.u.m.h || 1.5) / (F.u.m.size || 1), F.t.sc * (F.t.m.h || 1.5) / (F.t.m.size || 1)); ay = .55 + z * .22; el = .24; d = Math.max((F.w ? .82 : .66) * dist, port ? 4.9 + z * 1.4 : 4.6 + z); } else if (this.act && !this.act.foe && this.act.hp > 0) { a += this.act.pos[0] * -.03; }
    if (!F) { /* 싸우는 이들이 모두 화면 폭 안에 들도록 거리와 가운데를 구한다 */ const t = Math.tan(hf) * .97, /* 가로 화면에서는 오른쪽 명령 창에 가리지 않는 폭만 쓴다 */ tr = !port && $('#cmd').childElementCount ? t * .14 : t, sa = Math.sin(a), ca = Math.cos(a), ce = Math.cos(el); let A = 0, B = 0; for (const u of this.units) { if (u.gone || (u.foe && u.hp <= 0)) continue; const w = u.hero ? .5 : .5 + .5 * u.sc, x = u.home[0], z = u.home[2] + .1, ur = x * ca - z * sa, ub = (x * sa + z * ca) * ce; A = Math.max(A, ub + (ur + w) / tr); B = Math.max(B, ub + (w - ur) / t); } const c0 = (A - B) / (1 / tr + 1 / t); ax = c0 * ca; az = -.1 - c0 * sa; d = Math.max(A - c0 / tr, port ? 8 : 7.6) * (1 - in0 * .3); }
    const T = [ax + Math.sin(a) * Math.cos(el) * d, .5 + Math.sin(el) * d, az + Math.cos(a) * Math.cos(el) * d, ax, ay, az]; if (!this.le) this.le = T; const k = 1 - Math.exp(-dt * (F ? 7 : 4)); for (let i = 0; i < 6; i++) this.le[i] = lerp(this.le[i], T[i], k); const l = this.le, r = () => rand(-1, 1) * this.shake * .22; c.eye[0] = l[0]; c.eye[1] = l[1]; c.eye[2] = l[2]; c.at[0] = l[3] + r(); c.at[1] = l[4] + r(); c.at[2] = l[5]; this.ang = Math.atan2(l[0] - l[3], l[2] - l[5]); const busy = $('#cmd').childElementCount > 0; this.sh = lerp(this.sh ?? -.2, busy ? (port ? -.17 : -.1) : (port ? .02 : 0), 1 - Math.exp(-dt * 5)); c.shift = this.sh; return c;
  }
};
