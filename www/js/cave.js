'use strict';
/* 달그늘 굴: 층마다 상대가 강해지고 다섯 층마다 굴지기가 지킨다. 들판 남쪽의 굴 입구로 들어간다
   한 층의 상대를 모두 이기면 안쪽 문을 막은 수정이 걷히고 다음 층으로 내려간다. 지면 굴 밖으로 나올 뿐 조개를 잃지 않는다
   다섯 층마다 기운이 바뀌므로 알맞은 기운의 공룡을 데려가면 쉽다. 숫자는 data.js 의 CAVE 에 있다
   저장: p.cave 끝낸 가장 깊은 층. 굴 안에서는 저장하지 않고 입구 앞에 선 것으로 기록한다 */
const Cave = {
  n: 1, pick: 1, gate: { x: 26, z: -61.4 }, at: [26, -51, 0], open: false, plug: null,
  boss: n => n % CAVE.boss === 0,
  part: n => (n - 1) / CAVE.boss | 0,
  el: n => CAVE.el[Cave.part(n) % CAVE.el.length],
  lv: n => Math.min(MAXLV, Math.round(CAVE.lv[0] + (n - 1) * CAVE.lv[1])),
  /** 레벨이 끝까지 오른 뒤에는 층마다 조금씩 더 세진다 */
  up: n => 1 + Math.max(0, n - Cave.cap) * CAVE.up,
  get cap() { return 1 + Math.ceil((MAXLV - CAVE.lv[0]) / CAVE.lv[1]); },
  foeOf: e => Object.keys(ELEM).find(k => ELEM[k].beats === e),
  /** 그 층에 나오는 공룡. 얕은 층에는 들판의 작은 공룡이 많다 */
  pool(n) { const e = this.el(n), L = SP.filter(s => s.e === e && ![9, 19, 29].includes(s.id)); return n <= CAVE.boss ? L.filter(s => s.z === 'field') : L; },
  /** 층마다 늘 같은 상대가 나오도록 층 번호로 뽑는다 */
  rnd(n, k = 0) { return seeded(9100 + n * 31 + k); },
  /* ---- 굴 만들기 ---- */
  set(n) {
    this.n = n; const Z = ZONES.cave, r = this.rnd(n), c = ELEM[this.el(n)].c, lv = this.lv(n); Z.n = `달그늘 굴 ${n}층`; Z.seed = 300 + n * 7; Z.lv = [lv, lv]; Z.w = [r(4, 8), r(.09, .15), r(TAU), r(90)];
    const t = C(c).map(v => Math.pow(v, 1 / 2.2)), T = (a, k) => a.map((v, i) => v * (1 - k) + t[i] * k * 1.1); Z.env = { gl: [1, 1], sun: [-.35, .8, .45], lc: T([1, .98, 1.26], .16), sky: T([.33, .36, .56], .16), gr: T([.14, .12, .2], .2), fog: T([.045, .05, .11], .08), fr: [15, 56], top: [.025, .025, .06], cl: 0 }; Z.amb = { n: 80, c: T([.8, .85, 1], .55), fall: -.12, wind: .12, s: .06, al: .85, glow: 1 };
    const g = mix('#5b5870', c, .16); Z.gc = [g, mix('#6f6a86', c, .14), mix('#8d86a0', c, .1), '#403c54']; Z.gp = mix('#8a839c', c, .1); Z.gs = '#4a455f'; Z.cr = [c, mix(c, '#ffffff', .35), '#a9b8f0'];
  },
  /** 바위로 두른 굴 문. 앞쪽은 +z */
  mouth(g, r, rock, c) {
    for (const [w, h] of [[3.1, 1.5], [2.5, 2.1], [1.5, 2.6]]) g.box([0, h / 2, -.7 - h * .02], [w, h, .3], '#090a12', LAY.smooth); g.box([0, .03, .1], [2.5, .06, 1.6], '#2b2838', LAY.smooth);
    for (let i = 0; i < 9; i++) { const a = PI * i / 8, x = Math.cos(a) * 1.95, y = .35 + Math.sin(a) * 2.35; g.at(x, y, r(-.15, .15), r(TAU), r(.62, .82) + (i === 4 ? .15 : 0), q => Prop.rock(q, r, rock, 1.05)); }
    for (const s of [-1, 1]) { g.at(s * 2.9, .1, -.5, r(TAU), 1.25, q => Prop.rock(q, r, rock, 1.1)); g.at(s * 2.5, 0, 1, r(TAU), .62, q => Prop.crystal(q, r, c)); } g.at(0, 1.5, -2.9, r(TAU), 2.9, q => Prop.rock(q, r, rock, 1.05)); g.ball([0, 2.72, .72], [.2, .2, .12], '#fff0b0', 10, -.9);
  },
  /** 상대의 자리. 굴 한가운데 구불구불한 길 위에 선다 */
  mid: z => { const Z = ZONES.cave, w = Z.w || [5, .1, 0, 0]; return Math.sin(z * w[1] + w[2]) * w[0] * smooth(-17, -8, z) * smooth(13, 5, z); },
  fill() {
    const n = this.n, r = this.rnd(n, 1), L = this.pool(n), lv = this.lv(n), add = (sp, z, lord) => { const m = newDino(sp), x = this.mid(z); Game.wild.push({ sp, lv, m, x, z, y: groundH(World.Z, x, z), ry: 0, t: 0, st: 0, cv: 1, home: 1, lord, s: lord ? m.size * 1.6 : SP[sp].s * 1.3 }); };
    this.open = false; if (this.boss(n)) { /* 나는 공룡과 작은 공룡은 몸이 빨라 차례가 너무 자주 돌아오므로 굴지기로 쓰지 않는다 */ const B = L.filter(s => s.b !== 'flyer' && (s.s >= .9 || n <= CAVE.boss)).sort((a, b) => b.s - a.s).slice(0, 3), s = B[this.part(n) / CAVE.el.length % B.length | 0]; add(s.id, -9, { i: CAVE.lord[this.el(n)], sp: s.id, lv, cave: 1 }); } else for (const z of [2, -10]) add(pick2(r, L).id, z);
    Snd.pre = this.boss(n) ? 'l_cave' : 'b_cave';
  },
  foes(w) {
    const n = this.n, L = this.pool(n), up = this.up(n), E = CAVE.ease[this.el(n)] || [1, 1], k = w.lord ? 2 : n < 4 ? 1 : n < 12 ? 2 : 3, o = [makeDino(w.sp, w.lv, { up: w.lord ? E[0] * (1 + (up - 1) * E[1]) : up })]; for (let i = 0; i < k; i++) o.push(makeDino(pick(L).id, Math.max(1, w.lv - (w.lord ? 4 : 1 + (i & 1))), { up })); return o;
  },
  /* ---- 오가기 ---- */
  /** 문을 눌렀을 때: 들판의 입구에서는 층을 고르고, 굴 안에서는 다음 층으로 간다 */
  into(e) { if (e.to !== 'cave') return Game.go(e.to, Room.zone(e.to).spawn); Game.route = null; if (World.Z.cave) return this.open && this.go(this.n + 1); this.pick = this.starts().pop(); this.sheet(); },
  starts() { const o = []; for (let n = 1; n <= Math.min(CAVE.max, Game.p.cave + 1); n += CAVE.boss) o.push(n); return o; },
  go(n) { this.set(clamp(n, 1, CAVE.max)); return Game.go('cave', ZONES.cave.spawn); },
  /** 앞에 남은 상대에게, 다 이겼으면 열린 문으로 걸어간다 */
  next() { const w = Game.wild.reduce((a, b) => !a || b.z > a.z ? b : a, null); if (w) return Game.walkTo(w.x, w.z, { w }); const e = World.doors[0]; if (e) Game.walkTo(e.x, e.z, { door: e.to }); else { const q = World.Z.exits[0]; Game.walkTo(q.x, q.z); } },
  after(res) {
    if (res !== 'win' || !World.Z.cave || Game.wild.length) return; const p = Game.p, n = this.n, first = n > p.cave; this.open = true; if (n < CAVE.max) World.doors.push({ to: 'cave', n: `${n + 1}층으로`, x: 0, z: -18.6, a: 0, far: 60 }); Snd.play('up'); FX.burst([0, 2, -19], ZONES.cave.cr[0], 60, 5, .22);
    if (first) { p.cave = n; const t = Game.give(this.prize(n)); if (this.boss(n)) this.won = t; else UI.toast(`${n}층을 처음 끝냈습니다. ${t}`); } else UI.toast(n < CAVE.max ? '안쪽 문이 열렸습니다' : '가장 깊은 곳입니다');
  },
  /** 처음 끝낸 층에서만 받는 보상 */
  prize(n) {
    const lv = this.lv(n); if (!this.boss(n)) return { gold: lv * CAVE.gold[0], ...[{ berry: 3 }, { reed: 3 }, { honey: 2 }, { silver: 1 }, { dust: 2 }][(n + this.part(n)) % 5] };
    const o = { gold: lv * CAVE.gold[1], dust: 4 + this.part(n), silver: 2 }; if (n % (CAVE.boss * 2) === 0) o.egg = this.rare(n); return o;
  },
  /** 열 층마다 주는 알의 종. 드문 종부터 차례로 나온다 */
  rare(n) { const L = SP.filter(s => s.w <= 4 && s.w > 1.5).sort((a, b) => b.w - a.w || a.id - b.id); return L[(n / (CAVE.boss * 2) - 1) % L.length].id; },
  what: o => Object.keys(o).map(k => k === 'gold' ? `조개 ${num(o[k])}` : k === 'egg' ? `${SP[o[k]].n}의 알` : `${ITEMS[k].n} ${o[k]}`).join(', '),
  /* ---- 화면 ---- */
  sheet(keep) {
    const p = Game.p, L = this.starts(), n = this.pick, e = this.el(n), k = this.foeOf(e), top = p.cave, B = n + CAVE.boss - 1, mine = [p, ...p.team.filter(d => !d.rest)].map(d => d.lv), low = Math.max(...mine) < this.lv(n) - 2, have = p.team.some(d => !d.rest && SP[d.sp].e === k), nb = Math.ceil((top + 1) / CAVE.boss) * CAVE.boss;
    UI.sheet('달그늘 굴', `<p class="hint">내려갈수록 상대가 강해집니다. 다섯 층마다 굴지기가 길을 막고, 이기면 그다음 층부터 다시 시작할 수 있습니다. 지면 굴 밖으로 나올 뿐 조개를 잃지 않습니다.</p><div class="pg"><span>가장 깊이 간 곳 <b>${top ? top + '층' : '아직 없음'}</b></span>${bar(top % CAVE.boss, CAVE.boss, 'x')}</div><h3>시작할 층</h3><div class="chips cvs">${L.map(v => `<button data-a="cvN" data-v="${v}" class="${v === n ? 'on' : ''}" aria-pressed="${v === n}">${v}층</button>`).join('')}</div><div class="row"><span><b>${n}층부터 ${B}층</b><small>상대 Lv ${this.lv(n)}~${this.lv(B)}${this.up(B) > 1 ? ` · 힘 ${Math.round(this.up(B) * 100)}%` : ''}<br>${ELEM[e].n} 기운 공룡이 삽니다. ${ELEM[k].n} 기운이 강합니다${have ? '' : ' (지금 함께 있는 공룡 중에는 없음)'}</small></span>${elemTag(e)}</div>${nb <= CAVE.max ? `<div class="row"><span><b>${nb}층 굴지기의 보상</b><small>${this.what(this.prize(nb))}</small></span></div>` : ''}${low ? '<p class="hint">지금 레벨로는 어려울 수 있습니다. 자동사냥으로 레벨을 올린 뒤에 와도 좋습니다.</p>' : ''}<div class="btns"><button data-a="cvGo" class="pri">들어가기</button><button data-a="closeSheet">나중에</button></div>`, { keep });
  },
  card() { const n = Game.wild.length; $('#quest').innerHTML = `${ic(this.boss(this.n) ? 'crown' : 'flag')}<span><b>달그늘 굴 ${this.n}층</b><small>${n ? this.boss(this.n) ? '굴지기를 이기면 길이 열립니다' : `남은 상대 ${n}` : this.n < CAVE.max ? '안쪽 문이 열렸습니다' : '가장 깊은 곳'}</small></span>`; },
  tick(dt) {
    if (!this.open && this.plug) { const q = Math.sin(Game.t * 1.6) * .02 + 1; M4.compose(this.pm, 0, groundH(World.Z, 0, -19.4), -19.4, 0, 0, 0, q, q, q); R.draw(this.plug, this.pm, null, 0, false); if (Math.random() < dt * 8) FX.emit(rand(-1.2, 1.2), rand(.4, 2), -18.9, 0, .5, 0, this.gl, .1, 1.1); } else if (this.open && this.n < CAVE.max && Math.random() < dt * 14) FX.emit(rand(-1, 1), rand(.1, 1.8), -19, 0, rand(.3, .8), .5, this.gl, rand(.08, .16), 1.2);
    if (this.won) { const t = this.won; this.won = ''; UI.sheet(`${this.n}층을 끝냈습니다`, `<div class="big">${ic('crown')}</div><p class="mid">굴지기가 길을 비켜 주었습니다.</p><div class="row"><span><b>처음 끝낸 보상</b><small>${t}</small></span></div><p class="hint">이제 ${Math.min(this.n + 1, CAVE.max)}층부터 시작할 수 있습니다.</p><div class="btns"><button data-a="closeSheet" class="pri">계속</button></div>`); }
  }
};
ZONES.cave = {
  n: '달그늘 굴', half: 30, cave: 1, jars: 2, spawn: [0, 12.5, PI], exits: [{ to: 'field', x: 0, z: 19.5, at: Cave.at, n: '굴 밖으로', c: '#8cc152' }],
  path(x, z) { return Math.max(Math.abs(x - Cave.mid(z)) - 3.2, Math.abs(z) - 19) + (noise(x * .3, z * .3) - .5) * .8; },
  h(x, z) { const w = this.w[3], p = this.path(x, z), k = smooth(.42, .66, fbm(x * .085 + w, z * .085 + w)) * 6 + .5; return (fbm(x * .16 + w, z * .16) - .5) * .7 * smooth(-1, 2, p) + k * smooth(2.2, 7, p); }
};
Cave.set(1);
/* 들판: 입구 자리를 고르게 하고 큰길에서 갈림길을 낸다 */
{
  const F = ZONES.field, G = Cave.gate, h = F.h, path = F.path; F.path = function (x, z) { return Math.min(path.call(this, x, z), segD(x, z + Math.sin(x * .25) * .8, 1, -47, G.x, -55) - 1.2, segD(x, z, G.x, -55, G.x, G.z) - 1.5); };
  F.h = function (x, z) { return lerp(.7, h.call(this, x, z), smooth(4.5, 12, segD(x, z, G.x, -53, G.x, G.z))); }; F.mouth = G;
  const fld = World.field; World.field = function (Z, put, scatter, r) { fld.call(this, Z, put, scatter, r); put(G.x, G.z, 0, 1.15, g => Cave.mouth(g, r, '#8a8378', '#8fdcf2')); for (const s of [-1, 1]) this.cols.push({ x: G.x + s * 2.6, z: G.z, r: 1.25 }); this.cols.push({ x: G.x, z: G.z - 2.6, r: 2.4 }); this.doors.push({ to: 'cave', n: '달그늘 굴', x: G.x, z: G.z + 1.7, a: 0, far: 34 }); };
}
World.cave = function (Z, put, scatter, r) {
  const rock = '#6d6884', cap = Z.gs, cs = Z.cr; put(0, -20.4, 0, 1.1, g => Cave.mouth(g, r, rock, cs[1])); for (const s of [-1, 1]) this.cols.push({ x: s * 2.6, z: -20.4, r: 1.2 }); this.cols.push({ x: 0, z: -23, r: 2.6 });
  scatter(46, 1.4, (x, z) => { if (Math.abs(z) > 24 || Math.abs(x) > 24) return false; put(x, z, r(TAU), r(.8, 2), g => Prop.rock(g, r, pick2(r, [rock, '#7b7590', '#5d5874']), .9), 1); }); scatter(30, .7, (x, z) => { if (Math.abs(x) > 25 || Math.abs(z) > 25) return false; put(x, z, r(TAU), r(.7, 1.6), g => Prop.crystal(g, r, pick2(r, cs)), .6); });
  /* 땅에서 솟은 돌기둥 */ scatter(26, 1.2, (x, z) => { const h = r(1.6, 4.4); put(x, z, r(TAU), 1, g => { g.k = LAY.rock; g.loft([[0, -.4, 0, .75, .7], [r(-.05, .05), h * .3, 0, .46, .44], [r(-.1, .1), h * .7, r(-.1, .1), .24, .22], [0, h, 0, .03, .03]], 9, rock, 3); g.k = 0; }, .75); });
  scatter(90, .1, (x, z) => put(x, z, r(TAU), r(.35, .8), g => Prop.mush(g, r, pick2(r, [cs[0], cs[1], '#b9a4e0'])), 0, true)); scatter(200, .1, (x, z) => put(x, z, r(TAU), r(.12, .3), g => Prop.rock(g, r, rock, .5), 0, true));
  const g = new Geo(); for (const [x, s, a] of [[-1.05, .8, .2], [-.35, 1.15, -.1], [.4, 1.25, .15], [1.1, .85, -.2]]) g.at(x, 0, Math.abs(x) * -.2, a, s, q => Prop.crystal(q, r, cs[0])); Cave.plug = g.mesh(); Cave.pm = M4.id(); Cave.gl = C(cs[1]).map(v => Math.pow(v, 1 / 2.2));
};
{
  const dis = World.dispose; World.dispose = function () { if (Cave.plug) { R.free(Cave.plug); Cave.plug = null; } return dis.call(this); };
  /* 굴 속 전투장: 큰 바위 벽과 빛나는 수정 */
  const ar = World.buildArena; World.buildArena = function () {
    const Z = this.Z; if (!Z.cave) return ar.call(this); if (this.arena) return; const r = seeded(Z.seed + 5), g = new Geo(), t = this.terrain(Z, 44, 44, arenaH), rock = ['#6d6884', '#7b7590', '#5d5874'], P = (x, z, s, f) => g.at(x, arenaH(x, z), z, r(TAU), s, f);
    for (let i = 0; i < 26; i++) { const a = -PI * (i + .5) / 26 + r(-.05, .05), d = r(15, 21); P(Math.cos(a) * d, Math.sin(a) * d, r(1.8, 3.6), q => Prop.rock(q, r, pick2(r, rock), 1.1)); } for (let i = 0; i < 22; i++) { const a = -PI * r(-.08, 1.08), d = r(9.5, 15); P(Math.cos(a) * d, Math.sin(a) * d, r(.7, 1.9), q => Prop.crystal(q, r, pick2(r, Z.cr))); } for (let i = 0; i < 14; i++) { const a = r(TAU), d = r(9, 13), h = r(1.5, 4); P(Math.cos(a) * d, Math.sin(a) * d, 1, q => { q.k = LAY.rock; q.loft([[0, -.4, 0, .7, .66], [0, h * .3, 0, .42, .4], [.06, h * .7, 0, .2, .2], [0, h, 0, .03, .03]], 9, rock[0], 3); q.k = 0; }); }
    for (let i = 0; i < 90; i++) { const a = r(TAU), d = 3 + Math.sqrt(r()) * 12; P(Math.cos(a) * d, Math.sin(a) * d, i % 3 ? r(.12, .3) : r(.4, .8), q => i % 3 ? Prop.rock(q, r, rock[1], .5) : Prop.mush(q, r, pick2(r, Z.cr))); } t.push({ m: g.mesh(), k: 0, x: 0, z: 0, r: 999, s: true }); this.arena = t;
  };
}
Object.assign(UI.acts, { cvN: v => { Cave.pick = +v; Cave.sheet(true); }, cvGo: () => { UI.close(); Cave.go(Cave.pick); } });
