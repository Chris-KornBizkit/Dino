'use strict';
/* 턴제 전투. 순발력이 높을수록 차례가 자주 온다 */
const Battle = {
  on: false, units: [], waits: [], cam: { eye: [0, 5, 12], at: [0, 1, 0], fov: 1, shift: 0, sh: 13 }, shake: 0, zoom: 0,
  wait(s) { return new Promise(r => this.waits.push({ t: s, r })); },
  /** 시간에 따라 fn(0~1)을 호출하는 연출 도우미 */
  tween(s, fn) { return new Promise(r => this.waits.push({ t: s, d: s, fn, r })); },
  unit(o) { return { buf: {}, burn: 0, stun: 0, guard: false, en: 2, ct: 0, pos: [0, 0, 0], home: [0, 0, 0], ry: 0, sc: 1, ...o }; },
  dinoUnit(d, foe, lord) { const st = dinoStat(d), s = SP[d.sp]; if (lord) { st.hp = Math.round(st.hp * 2.3); st.atk = Math.round(st.atk * 1.08); d.hp = st.hp; } return this.unit({ d, sp: d.sp, foe, lord, n: (lord ? '빛을 삼킨 ' : '') + dinoName(d), lv: d.lv, e: s.e, st, hp: Math.min(d.hp, st.hp), sk: dinoSkills(d), m: newDino(d.sp), sc: Math.min(s.s, 1.3) * (lord ? 1.35 : 1) * .92 }); },
  begin(foes, lord) {
    const p = Game.p, h = HERO[p.hero]; World.buildArena(); World.battle = true; this.on = true; this.lord = lord; this.done = null; this.t = 0; this.fled = false; this.tamed = []; this.fast = !!p.opt.fast; this.last = null;
    const A = []; if (p.hp > 0) A.push(this.unit({ hero: true, n: p.name, lv: p.lv, e: 'leaf', st: heroStat(p), hp: p.hp, sk: heroSkills(p), m: newHuman(h.look, h.wp), sc: 1.05, cut: p.hero === 0 ? .9 : 1, crit: p.hero === 1 ? .1 : 0, eva: p.hero === 4 ? .08 : 0 }));
    for (const d of p.team.filter(d => d.hp > 0).slice(0, 3)) A.push(this.dinoUnit(d, false)); const E = foes.map((d, i) => this.dinoUnit(d, true, lord && i === 0));
    const lay = (a, z, dir) => a.forEach((u, i) => { const x = (i - (a.length - 1) / 2) * 1.85; u.home = [x, 0, z + (i % 2 ? 1.1 : -.45) * dir]; u.pos = [...u.home]; u.ry = dir > 0 ? PI : 0; u.ct = rand(20) + 1000 / (12 + u.st.spd); });
    if (lord) { E.splice(1, 0, E.shift()); } lay(A, 3.1, 1); lay(E, -2.9, -1); this.units = [...A, ...E]; for (const u of this.units) u.pos[1] = arenaH(u.home[0], u.home[2]);
    for (const u of E) { p.dex[u.sp] = Math.max(p.dex[u.sp] || 0, 1); } UI.battleOpen(this); Snd.mood = 'battle'; Snd.play('start');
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
      const a = u.foe ? this.ai(u) : (Game.p.opt.auto ? this.ai(u) : await UI.battleCommand(u)); await this.exec(u, a); this.act = null; u.ct = this.gap(u); await this.wait(.18);
    }
    await this.wait(.5); await this.finish(this.fled ? 'flee' : this.A().length ? 'win' : 'lose');
  },
  ai(u) {
    const foes = u.foe ? this.A() : this.E(), pals = u.foe ? this.E() : this.A(), can = u.sk.filter(k => SKILLS[k].cost <= u.en);
    const low = pals.reduce((a, b) => a + b.hp / b.st.hp, 0) / pals.length; for (const k of can) { const s = SKILLS[k]; if (s.heal && low < .62) return { k }; if (s.buff && u.en >= 4 && Math.random() < .4 && !Object.keys(s.buff).some(b => u.buf[b])) return { k }; }
    const atk = can.filter(k => SKILLS[k].pw && (SKILLS[k].t !== 'all' || foes.length > 1)); const tg = u.foe ? (Math.random() < .6 ? pick(foes) : foes.reduce((a, b) => a.hp < b.hp ? a : b)) : foes.reduce((a, b) => a.hp / elemMul(u.e, a.e) < b.hp / elemMul(u.e, b.e) ? a : b);
    if (atk.length && Math.random() < (u.foe ? .5 : .85)) return { k: pick(atk), tg }; return { k: 'atk', tg };
  },
  hurt(u, v, o = {}) { u.hp = Math.max(0, u.hp - v); u.m.hit = 1; UI.pop(u, (o.tag ? o.tag + ' ' : '') + v, o.crit ? 'crit' : u.foe ? '' : 'bad'); if (u.hp <= 0) this.fall(u); UI.battleTags(); },
  fall(u) { u.burn = u.stun = 0; u.buf = {}; this.tween(.7, t => u.m.dead = smooth(0, 1, t)).then(() => this.wait(.4)).then(() => this.tween(.6, t => u.m.o.a = u.foe ? 1 - t : 1)).then(() => { if (u.foe) u.gone = true; }); },
  heal(u, v) { const b = u.hp; u.hp = Math.min(u.st.hp, u.hp + Math.round(v)); FX.rise([u.pos[0], u.pos[1] + .2, u.pos[2]], '#8fe07a', 16); UI.pop(u, '+' + (u.hp - b), 'heal'); },
  async strike(u, t, pw, s = {}) {
    const d = calcDamage(u, t, pw); if (d.miss) { UI.pop(t, '빗나감', 'sub'); Snd.play('miss'); return; }
    const c = ELEM[u.e].c; FX.burst([t.pos[0], t.pos[1] + .9 * t.sc, t.pos[2]], d.crit ? '#fff2a8' : s.pw ? c : '#ffffff', d.crit ? 26 : 14, d.crit ? 4.5 : 3, .22); Snd.play(d.crit ? 'crit' : 'hit'); this.shake = Math.max(this.shake, d.crit ? .4 : .16); if (d.e > 1) UI.pop(t, '효과 굉장', 'sub', .35); this.hurt(t, d.v, d);
    if (t.hp > 0) { if (s.burn && Math.random() < s.burn) { t.burn = 3; UI.pop(t, '화상', 'sub', .5); } if (s.stun && Math.random() < s.stun * (t.lord ? .35 : 1)) { t.stun = 1; UI.pop(t, '기절', 'sub', .5); } if (s.slow && Math.random() < s.slow) { t.buf.spd = { v: .7, t: 3 }; UI.pop(t, '느려짐', 'sub', .5); } }
  },
  async exec(u, a) {
    const T = u.foe ? this.A() : this.E(), P = u.foe ? this.E() : this.A(); if (!T.length) return; const s = SKILLS[a.k]; if (a.tg && a.tg.hp <= 0) a.tg = T[0];
    if (a.k === 'atk' || (s && s.t === 'one')) {
      const t = a.tg || T[0]; if (s) { u.en -= s.cost; UI.banner(s.n, ELEM[u.e].c); Snd.play('skill'); FX.rise(u.pos, ELEM[u.e].c, 14); await this.wait(.35); }
      const dx = t.pos[0] - u.home[0], dz = t.pos[2] - u.home[2], L = Math.hypot(dx, dz), k = Math.max(0, L - (.75 + .55 * (t.sc + u.sc) / 2)) / L, x1 = u.home[0] + dx * k, z1 = u.home[2] + dz * k, ry = u.ry, r1 = Math.atan2(dx, dz); u.mv = 1;
      await this.tween(.3, q => { u.pos[0] = lerp(u.home[0], x1, q); u.pos[2] = lerp(u.home[2], z1, q); u.pos[1] = Math.sin(q * PI) * .25; u.ry = r1; }); u.mv = 0;
      for (let i = 0; i < (s && s.hits || 1) && t.hp > 0; i++) { const w = this.tween(.34, q => { u.m.atk = q; }); await this.wait(.19); await this.strike(u, t, s ? s.pw : 1, s); await w; } u.m.atk = 0; u.mv = 1;
      await this.tween(.26, q => { u.pos[0] = lerp(x1, u.home[0], q); u.pos[2] = lerp(z1, u.home[2], q); }); u.mv = 0; u.ry = ry;
    } else if (s) {
      u.en -= s.cost; UI.banner(s.n, ELEM[u.e].c); Snd.play(s.heal ? 'heal' : s.buff ? 'buff' : 'skill'); FX.rise(u.pos, ELEM[u.e].c, 24); await this.tween(.45, q => u.m.atk = q); u.m.atk = 0;
      if (s.t === 'all') { const col = C(ELEM[u.e].c).map(v => Math.pow(v, 1 / 2.2)); for (let i = 0; i < 46; i++) { const t = T[i % T.length], l = rand(.3, .55); FX.emit(u.pos[0], u.pos[1] + 1, u.pos[2], (t.pos[0] - u.pos[0] + rand(-1, 1)) / l, rand(-.5, 2.5), (t.pos[2] - u.pos[2] + rand(-1, 1)) / l, col, rand(.15, .4), l, -3); } await this.wait(.35); this.shake = .3; for (const t of T) await this.strike(u, t, s.pw, s); await this.wait(.35); }
      else { const g = s.t === 'self' ? [u] : P; for (const t of g) { if (s.heal) this.heal(t, t.st.hp * s.heal); if (s.buff) for (const k in s.buff) { t.buf[k] = { v: s.buff[k], t: s.turns }; UI.pop(t, k === 'atk' ? '공격 상승' : '방어 상승', 'heal'); FX.rise(t.pos, k === 'atk' ? '#ffb03a' : '#7fb8ff', 12); } } await this.wait(.45); }
    } else if (a.k === 'guard') { u.guard = true; u.en = Math.min(5, u.en + 1); UI.pop(u, '방어', 'sub'); Snd.play('buff'); FX.rise(u.pos, '#9cc0dc', 10); await this.wait(.4); }
    else if (a.k === 'item') { const it = ITEMS[a.it]; if (it && Game.p.bag[a.it] > 0) { Game.p.bag[a.it]--; Snd.play('heal'); if (it.rev) { a.tg.hp = Math.round(a.tg.st.hp * it.rev); a.tg.m.dead = 0; a.tg.m.o.a = 1; a.tg.ct = this.gap(a.tg); UI.pop(a.tg, '일어났다!', 'heal'); } else this.heal(a.tg, it.heal); } await this.wait(.5); }
    else if (a.k === 'tame') await this.tame(u, a);
    else if (a.k === 'flee') { const sp = this.A().reduce((q, x) => q + x.st.spd, 0) / this.A().length, es = this.E().reduce((q, x) => q + x.st.spd, 0) / this.E().length; if (!this.lord && Math.random() < clamp(.6 + (sp - es) / 60, .35, .95)) { this.fled = true; UI.banner('무사히 도망쳤다', '#3f7a6a'); } else { UI.banner('도망칠 수 없다!', '#8a3b2a'); Snd.play('fail'); } await this.wait(.6); }
    UI.battleTags();
  },
  async tame(u, a) {
    const t = a.tg, p = Game.p; if (!(p.bag[a.it] > 0)) return; p.bag[a.it]--; const hpr = t.hp / t.st.hp, tm = await UI.tameBar(clamp(.5 - hpr * .3, .16, .5)); u.m.pipe = true; Snd.play('flute');
    await this.tween(1, q => { if (Math.random() < .35) FX.emit(lerp(u.pos[0], t.pos[0], q) + rand(-.2, .2), 1.3 + Math.sin(q * 9) * .35, lerp(u.pos[2], t.pos[2], q), 0, .5, 0, [1, .88, .5], .24, .7, 0); t.m.root.p[1] = Math.abs(Math.sin(q * 9)) * .14; }); u.m.pipe = false;
    if (Math.random() < tameChance(t.sp, t.lv, hpr, p.lv, a.it, tm, p.hero === 2 ? 1.25 : 1)) { t.hp = Math.max(1, t.hp); t.gone = true; FX.burst([t.pos[0], t.pos[1] + .8, t.pos[2]], '#ffe08a', 40, 3.5, .26, -1); Snd.play('tame'); t.m.o.a = 0; t.d.hp = t.hp; delete t.d.wild; this.tamed.push(t); const first = p.dex[t.sp] !== 2; p.dex[t.sp] = 2; p.stats.tame++; (p.team.length < 5 ? p.team : p.ranch).push(t.d); UI.banner(`${t.n}와 친구가 되었다!`, '#c98a2c'); await this.wait(1.1); if (first) UI.toast(`도감에 ${SP[t.sp].n} 등록`); }
    else { UI.pop(t, '고개를 돌렸다', 'sub'); Snd.play('fail'); await this.wait(.6); }
  },
  async finish(res) {
    if (this.done) return; this.done = res; const p = Game.p, log = { res, gold: 0, ups: [], items: [], exp: 0 }, team = this.units.filter(u => !u.foe);
    for (const u of team) { if (u.hero) p.hp = u.hp; else u.d.hp = u.hp; }
    const beat = this.units.filter(u => u.foe && (u.hp <= 0 || this.tamed.includes(u)));
    if (res === 'win') {
      p.stats.win++; const maxL = Math.max(...beat.map(u => u.lv)); for (const u of beat) { log.gold += Math.round((7 + u.lv * 4) * rand(.8, 1.3) * (u.lord ? 14 : 1)); if (Math.random() < .22) log.items.push(pick(['berry', 'reed', 'berry', 'reed', u.lv > 14 ? 'honey' : 'berry'])); } p.gold += log.gold; for (const i of log.items) p.bag[i] = (p.bag[i] || 0) + 1;
      const give = (o, n, f) => { const b = f(), l = o.lv, x = beat.reduce((q, e) => q + expFor(e.lv, o.lv) * (e.lord ? 7 : 1), 0), up = gainExp(o, x); log.exp = Math.max(log.exp, x); if (up) { const a = f(); o.hp = o.hp > 0 || o === p ? a.hp : 0; log.ups.push({ n, l, to: o.lv, a, b, hero: o === p }); if (o === p) p.free += up * 2; } }; give(p, p.name, () => heroStat(p)); for (const u of team) if (!u.hero && u.hp > 0) give(u.d, dinoName(u.d), () => dinoStat(u.d));
      if (this.lord) { const i = this.lord.i; if (!p.lords[i]) { p.lords[i] = 1; const sp = this.lord.sp, d = makeDino(sp, Math.max(5, this.lord.lv - 8)); p.dex[sp] = 2; (p.team.length < 5 ? p.team : p.ranch).push(d); log.lord = SP[sp].n; } }
      if (p.hero === 3) { p.hp = Math.min(heroStat(p).hp, p.hp + heroStat(p).hp * .12 | 0); for (const d of p.team) if (d.hp > 0) d.hp = Math.min(dinoStat(d).hp, Math.round(d.hp + dinoStat(d).hp * .12)); } void maxL;
      Snd.play(log.ups.length ? 'up' : 'win'); for (const u of this.A()) u.cheer = 1;
    } else if (res === 'lose') { log.lost = Math.round(p.gold * .1); p.gold -= log.lost; Snd.play('fail'); }
    p.hp = Math.max(res === 'lose' ? 0 : 1, Math.round(p.hp)); await UI.battleResult(log); this.close(); Game.afterBattle(res, log);
  },
  close() { this.on = false; World.battle = false; this.waits.length = 0; this.units = []; UI.battleClose(); },
  update(dt) {
    const D = dt * (this.fast ? 1.9 : 1); this.t += dt; for (let i = 0; i < this.waits.length; i++) { const w = this.waits[i]; w.t -= D; if (w.fn) w.fn(clamp(1 - w.t / w.d, 0, 1)); if (w.t <= 0) { this.waits.splice(i--, 1); w.r(); } }
    for (const u of this.units) if (!u.gone) { animate(u.m, D, u.mv || 0); if (u.cheer) u.m.root.p[1] = Math.abs(Math.sin(this.t * 7 + u.home[0])) * .22; if (u.m.o.a > .03) drawModel(u.m, u.pos[0], u.pos[1], u.pos[2], u.ry, u.sc); }
    this.shake = Math.max(0, this.shake - dt * 1.4); const asp = R.W / R.H || .5, c = this.cam, n = Math.max(3, ...[0, 1].map(f => this.units.filter(u => !!u.foe === !!f).length)); c.fov = asp < 1 ? 1 : .72; const half = n * .95 + .9, hf = Math.atan(Math.tan(c.fov / 2) * asp), dist = Math.max(asp < 1 ? 11 : 12.5, half / Math.tan(hf)) + 1.6, in0 = smooth(0, 1.1, this.t), a = .2 + (1 - in0) * .9 + Math.sin(this.t * .17) * .05, el = asp < 1 ? .5 : .36;
    c.at[0] = rand(-1, 1) * this.shake * .25; c.at[1] = .55 + rand(-1, 1) * this.shake * .25; c.at[2] = .2; c.eye[0] = Math.sin(a) * Math.cos(el) * dist; c.eye[1] = .6 + Math.sin(el) * dist; c.eye[2] = Math.cos(a) * Math.cos(el) * dist; c.shift = asp < 1 ? -.2 : -.12; return c;
  }
};
